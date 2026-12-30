"""
E2E Agent - Working agent with streaming support + learned voice commands
"""
import os
import re
import difflib
from fastapi import FastAPI, File, UploadFile, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import requests
import json
import uuid
from datetime import datetime

app = FastAPI(title="E2E Agent")

# Configuration - use localhost for Ollama
OLLAMA_BASE_URL = "http://localhost:11434"
CHAT_MODEL = "qwen4:latest"
EMBED_MODEL = "qwen3-embedding:0.6b"

class Message(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[Message]
    model: Optional[str] = None
    stream: bool = False

@app.get("/")
def root():
    return {"status": "E2E Agent running", "model": CHAT_MODEL}

@app.get("/health")
def health():
    try:
        resp = requests.get(f"{OLLAMA_BASE_URL}/api/version", timeout=5)
        if resp.ok:
            return {"status": "healthy", "ollama": "connected"}
    except Exception as e:
        return {"status": "degraded", "ollama": str(e)}
    return {"status": "unhealthy"}

@app.post("/api/chat")
def chat(request: ChatRequest):
    """Chat with LLM - supports streaming"""
    model = request.model or CHAT_MODEL
    
    if request.stream:
        from fastapi.responses import StreamingResponse
        def generate():
            try:
                with requests.post(
                    f"{OLLAMA_BASE_URL}/api/chat",
                    json={
                        "model": model,
                        "messages": [{"role": m.role, "content": m.content} for m in request.messages],
                        "stream": True
                    },
                    stream=True,
                    timeout=300
                ) as resp:
                    for line in resp.iter_lines():
                        if line:
                            yield f"data: {line.decode()}\n\n"
            except Exception as e:
                yield f"data: {json.dumps({'error': str(e)})}\n\n"
            yield "data: [DONE]\n\n"
        return StreamingResponse(generate(), media_type="text/event-stream")
    else:
        try:
            resp = requests.post(
                f"{OLLAMA_BASE_URL}/api/chat",
                json={
                    "model": model,
                    "messages": [{"role": m.role, "content": m.content} for m in request.messages],
                    "stream": False
                },
                timeout=300
            )
            resp.raise_for_status()
            data = resp.json()
            return {"message": {"role": "assistant", "content": data["message"]["content"]}}
        except requests.exceptions.Timeout:
            raise HTTPException(status_code=504, detail="Timeout")
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/kb/upload")
async def upload_kb(file: UploadFile = File(...)):
    allowed = {'.txt', '.md', '.json', '.csv', '.log', '.py', '.js', '.ts', '.html', '.css'}
    ext = os.path.splitext(file.filename)[1].lower()
    if ext and ext not in allowed:
        raise HTTPException(status_code=400, detail=f"File type {ext} not allowed")
    
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 5MB)")
    
    try:
        text = content.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File must be UTF-8 text")
    
    if len(text) > 100000:
        raise HTTPException(status_code=400, detail="Content too large (max 100KB)")
    
    kb_dir = os.path.join(os.path.dirname(__file__), "knowledge_base")
    os.makedirs(kb_dir, exist_ok=True)
    
    safe_filename = "".join(c for c in file.filename if c.isalnum() or c in ('.', '-', '_'))
    file_path = os.path.join(kb_dir, f"{uuid.uuid4().hex}_{safe_filename}")
    
    with open(file_path, 'w') as f:
        f.write(text)
    
    return {"status": "success", "filename": file.filename, "file_path": file_path, "size_bytes": len(content)}

@app.post("/api/kb/search")
def search_kb(query: str = "", limit: int = 5):
    if not query or len(query) < 2 or len(query) > 500:
        raise HTTPException(status_code=400, detail="Query must be 2-500 chars")
    if limit < 1 or limit > 50:
        raise HTTPException(status_code=400, detail="Limit must be 1-50")
    
    kb_dir = os.path.join(os.path.dirname(__file__), "knowledge_base")
    if not os.path.exists(kb_dir):
        return {"results": []}
    
    results = []
    query_lower = query.lower()
    
    for filename in os.listdir(kb_dir):
        path = os.path.join(kb_dir, filename)
        if not os.path.isfile(path):
            continue
        try:
            with open(path, 'r') as f:
                content = f.read().lower()
                if query_lower in content:
                    results.append({"file": filename, "match": True})
        except Exception as e:
            print(f"Error reading {filename}: {e}")
    
    return {"results": results[:limit]}

@app.get("/api/kb/list")
def list_kb():
    kb_dir = os.path.join(os.path.dirname(__file__), "knowledge_base")
    if not os.path.exists(kb_dir):
        return {"files": []}
    
    files = []
    for f in os.listdir(kb_dir):
        path = os.path.join(kb_dir, f)
        files.append({"name": f, "size": os.path.getsize(path), "modified": datetime.fromtimestamp(os.path.getmtime(path)).isoformat()})
    
    return {"files": sorted(files, key=lambda x: x["modified"], reverse=True)}

# ---------------------------------------------------------------
# Learning: voice KVM command registry (phrase -> action)
# ---------------------------------------------------------------
LEARNED_FILE = os.path.join(os.path.dirname(__file__), "learned_commands.json")

def _load_learned() -> List[Dict[str, Any]]:
    if not os.path.exists(LEARNED_FILE):
        return []
    try:
        with open(LEARNED_FILE) as f:
            data = json.load(f)
        return data if isinstance(data, list) else []
    except Exception:
        return []

def _save_learned(items: List[Dict[str, Any]]) -> None:
    with open(LEARNED_FILE, "w") as f:
        json.dump(items, f, indent=2)

class LearnRequest(BaseModel):
    phrase: str
    action_name: str
    params: Optional[Dict[str, Any]] = {}

class CommandRequest(BaseModel):
    text: str
    use_llm_fallback: bool = False

@app.post("/api/learn")
def teach_command(req: LearnRequest):
    """Teach the agent a new voice phrase -> UI action mapping."""
    phrase = req.phrase.strip().lower()
    if not phrase or len(phrase) > 200:
        raise HTTPException(status_code=400, detail="Phrase must be 1-200 chars")
    if not re.match(r"^[a-z0-9_.-]+$", req.action_name):
        raise HTTPException(status_code=400, detail="action_name must be simple identifier")
    items = _load_learned()
    # Replace any existing mapping for the same action (learn latest phrase per action)
    items = [it for it in items if it["action_name"] != req.action_name]
    items.append({
        "phrase": phrase,
        "action_name": req.action_name,
        "params": req.params or {},
        "learned_at": datetime.utcnow().isoformat(),
        "uses": 0,
    })
    _save_learned(items)
    return {"status": "learned", "phrase": phrase, "action_name": req.action_name}

@app.get("/api/learn/list")
def list_learned():
    items = _load_learned()
    return {"commands": sorted(items, key=lambda x: x.get("learned_at", ""))}

@app.delete("/api/learn")
def forget_command(phrase: str = ""):
    items = _load_learned()
    if phrase:
        items = [it for it in items if it["phrase"] != phrase.strip().lower()]
    else:
        items = []
    _save_learned(items)
    return {"status": "ok", "remaining": len(items)}

@app.post("/api/voice/command")
def voice_command(req: CommandRequest):
    """Resolve a voice transcript to a learned action (KVM input resolution)."""
    text = req.text.strip().lower()
    if not text:
        raise HTTPException(status_code=400, detail="Empty transcript")
    if len(text) > 500:
        raise HTTPException(status_code=400, detail="Transcript too long")

    items = _load_learned()
    best = None
    best_score = 0.0
    for it in items:
        # combined score: sequence ratio + word containment
        score = 0.0
        if it["phrase"] in text:
            score = 1.0
        else:
            seq = difflib.SequenceMatcher(None, it["phrase"], text).ratio()
            phrase_words = it["phrase"].split()
            text_words = set(text.split())
            containment = sum(1 for w in phrase_words if w in text_words) / len(phrase_words) if phrase_words else 0.0
            # blend containment with partial credit for near words (e.g. "dashboard" ~ "dashboard please")
            ratio_boost = 0.0
            if containment > 0:
                near = sum(1 for pw in phrase_words if any(difflib.SequenceMatcher(None, pw, tw).ratio() >= 0.8 for tw in text_words))
                ratio_boost = 0.1 * (near / len(phrase_words))
            score = max(seq, min(1.0, containment + ratio_boost))
        if score > best_score:
            best_score = score
            best = it

    threshold = 0.72
    if best and best_score >= threshold:
        # bump usage counter
        for it in items:
            if it["phrase"] == best["phrase"]:
                it["uses"] = it.get("uses", 0) + 1
        _save_learned(items)
        return {
            "matched": True,
            "confidence": round(best_score, 3),
            "phrase": best["phrase"],
            "action_name": best["action_name"],
            "params": best["params"],
        }

    # Optional LLM fallback for fuzzy resolution against learned registry
    if req.use_llm_fallback and items:
        catalog = "\n".join(f"- {it['phrase']} => {it['action_name']}" for it in items)
        try:
            resp = requests.post(
                f"{OLLAMA_BASE_URL}/api/chat",
                json={
                    "model": CHAT_MODEL,
                    "messages": [{
                        "role": "system",
                        "content": "You map voice transcripts to known actions. "
                                   "Known commands:\n" + catalog +
                                   "\nReply with ONLY the action_name, or NONE.",
                    }, {
                        "role": "user",
                        "content": req.text,
                    }],
                    "stream": False,
                },
                timeout=120,
            )
            resp.raise_for_status()
            answer = resp.json()["message"]["content"].strip()
            for it in items:
                if it["action_name"] in answer:
                    for x in items:
                        if x["phrase"] == it["phrase"]:
                            x["uses"] = x.get("uses", 0) + 1
                    _save_learned(items)
                    return {"matched": True, "confidence": 0.6, "source": "llm",
                            "phrase": it["phrase"], "action_name": it["action_name"],
                            "params": it["params"]}
        except Exception:
            pass

    return {"matched": False, "confidence": round(best_score, 3),
            "hint": "No learned command matched. Use POST /api/learn to teach one."}


if __name__ == "__main__":
    import uvicorn
    print(f"Starting E2E Agent on http://0.0.0.0:8002")
    print(f"Using Ollama at: {OLLAMA_BASE_URL}")
    print(f"Chat model: {CHAT_MODEL}")
    uvicorn.run(app, host="0.0.0.0", port=8002)
