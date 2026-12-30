"""
LangGraph Agent - Navigation agent with CopilotKit AGUI support.
Provides bidirectional state sync for voice navigation commands.
"""
import os
import asyncio
import uuid
from typing import Any, Dict, List, Optional, TypedDict, Annotated
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from langgraph.graph import StateGraph, END
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from dotenv import load_dotenv
import requests
import json

load_dotenv()

app = FastAPI(title="LangGraph Navigation Agent")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
MODEL_NAME = os.getenv("OLLAMA_CHAT_MODEL", "gpt-oss:120b").replace(" ", "")
BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://host.docker.internal:11434/v1")
EMBED_MODEL = os.getenv("OLLAMA_EMBED_MODEL", "qwen3-embedding:0.6b")

# Simple state for the navigation agent
class NavigationState(TypedDict):
    messages: Annotated[List[Dict], lambda x, y: x + y]
    current_url: Optional[str]
    navigation_history: List[Dict]
    kb_context: List[str]

# Initialize the navigation agent graph
def create_navigation_graph() -> StateGraph:
    """Create a simple navigation agent graph."""
    
    def navigation_agent(state: NavigationState) -> NavigationState:
        """Process navigation request through LLM."""
        messages = state.get("messages", [])
        if not messages:
            return state
        
        # Convert state messages to LangChain format
        lc_messages = []
        for msg in messages:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            if role == "user":
                lc_messages.append(HumanMessage(content=content))
            elif role == "assistant":
                lc_messages.append(AIMessage(content=content))
            elif role == "system":
                lc_messages.append(SystemMessage(content=content))
        
        try:
            # Call LLM directly (no tool calling for basic navigation)
            llm = ChatOpenAI(
                model=MODEL_NAME,
                base_url=BASE_URL,
                api_key="ollama",
                model_kwargs={"num_ctx": 8192}
            )
            response = llm.invoke(lc_messages)
            
            # Parse response as JSON if possible (for structured navigation commands)
            response_content = response.content
            try:
                # Try to parse as JSON for structured output
                parsed = json.loads(response_content) if isinstance(response_content, str) else {}
                if isinstance(parsed, dict):
                    return {
                        "messages": [{"role": "assistant", "content": response_content}],
                        "current_url": parsed.get("url"),
                        "navigation_history": state.get("navigation_history", []) + [{"action": "navigate", "url": parsed.get("url")}],
                        "kb_context": state.get("kb_context", [])
                    }
            except (json.JSONDecodeError, TypeError):
                pass
            
            # Return text response
            return {
                "messages": [{"role": "assistant", "content": response_content}],
                "current_url": state.get("current_url"),
                "navigation_history": state.get("navigation_history", []),
                "kb_context": state.get("kb_context", [])
            }
        except Exception as e:
            print(f"LLM error: {e}")
            return {
                "messages": [{"role": "assistant", "content": "Error: Could not process request."}],
                "current_url": state.get("current_url"),
                "navigation_history": state.get("navigation_history", []),
                "kb_context": state.get("kb_context", [])
            }
    
    # Build the graph
    graph_builder = StateGraph(NavigationState)
    graph_builder.add_node("agent", navigation_agent)
    graph_builder.set_entry_point("agent")
    graph_builder.add_edge("agent", END)
    
    return graph_builder

# Compile the graph
navigation_graph = create_navigation_graph()
compiled_graph = navigation_graph.compile()

# In-memory state storage (use Redis in production)
agent_states: Dict[str, NavigationState] = {}


@app.get("/")
def read_root():
    return {"status": "healthy", "service": "langgraph-navigation-agent", "model": MODEL_NAME}


@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


@app.get("/ready")
def readiness_check():
    """Readiness check - verify Ollama is reachable."""
    try:
        requests.get(f"{BASE_URL}/api/version", timeout=5)
        return {"status": "ready"}
    except Exception as e:
        return {"status": "degraded", "details": f"Ollama unreachable: {e}"}


@app.post("/copilotkit/run")
async def copilotkit_run(request: Dict[str, Any]):
    """
    AGUI-compatible endpoint for running navigation.
    Accepts messages and returns response with state delta.
    """
    messages = request.get("messages", [])
    state_id = request.get("state_id", str(uuid.uuid4()))
    
    # Get or create state
    if state_id not in agent_states:
        agent_states[state_id] = {
            "messages": [],
            "current_url": None,
            "navigation_history": [],
            "kb_context": []
        }
    
    state = agent_states[state_id]
    
    # Add user message to state
    for msg in messages:
        if msg.get("role") == "user":
            state["messages"].append(msg)
    
    # Run the graph
    try:
        result = compiled_graph.invoke(state)
        agent_states[state_id] = result
        
        # Extract the last assistant message
        assistant_messages = [m for m in result.get("messages", []) if m.get("role") == "assistant"]
        response_content = assistant_messages[-1].get("content", "") if assistant_messages else "No response."
        
        return {
            "response": response_content,
            "state_id": state_id,
            "state_delta": {
                "current_url": result.get("current_url"),
                "navigation_history": result.get("navigation_history", [])[-10:]  # Last 10 actions
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/copilotkit/state")
async def copilotkit_state(request: Dict[str, Any]):
    """
    AGUI endpoint for getting/setting agent state.
    """
    action = request.get("action", "get")
    state_id = request.get("state_id")
    
    if action == "get":
        if state_id and state_id in agent_states:
            return {"state": agent_states[state_id]}
        return {"state": None}
    
    elif action == "set":
        if state_id:
            agent_states[state_id] = request.get("state", {})
            return {"status": "ok"}
        raise HTTPException(status_code=400, detail="state_id required")
    
    raise HTTPException(status_code=400, detail="Unknown action")


@app.post("/api/kb/upload")
async def upload_kb(file_data: bytes):
    """Upload knowledge base file (placeholder - implement with Qdrant)."""
    # TODO: Implement actual file upload and embedding
    return {"status": "received", "size": len(file_data)}


@app.get("/api/kb/search")
async def search_kb(query: str, limit: int = 5):
    """Search knowledge base (placeholder - implement with Qdrant)."""
    # TODO: Implement actual RAG search
    return {"query": query, "results": []}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
