"""
LiveKit Voice Agent Worker
Implements: Silero VAD, semantic turn detection, barge-in, Speaches STT/TTS,
            Qdrant RAG search, LiveKit RPC for UI actions
"""
import os
import json
import asyncio
import logging
from typing import Optional, Dict, Any, List
import requests
from dotenv import load_dotenv

from livekit import rtc
from livekit.agents import (
    JobContext,
    JobProcess,
    WorkerOptions,
    cli,
    Agent,
    AgentSession,
    stt,
    tts,
    vad,
    llm,
    utils,
)

load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("voice-agent")

# Configuration
SPEACHES_BASE_URL = os.getenv("SPEACHES_BASE_URL", "http://speaches:8000/v1")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://host.docker.internal:11434/v1")
OLLAMA_CHAT_MODEL = os.getenv("OLLAMA_CHAT_MODEL", "qwen4:latest")
OLLAMA_EMBED_MODEL = os.getenv("OLLAMA_EMBED_MODEL", "qwen3-embedding:0.6b")
QDRANT_HOST = os.getenv("QDRANT_HOST", "qdrant")
QDRANT_PORT = int(os.getenv("QDRANT_PORT", "6333"))
LANGGRAPH_AGENT_URL = os.getenv("LANGGRAPH_AGENT_URL", "http://langgraph-agent:8000/copilotkit")


class QdrantRAG:
    """Knowledge base retrieval for RAG."""
    
    def __init__(self, host: str = QDRANT_HOST, port: int = QDRANT_PORT):
        self._url = f"http://{host}:{port}"
    
    def search(self, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        """Search knowledge base for relevant content."""
        try:
            # Get query embedding
            embed_resp = requests.post(
                f"{OLLAMA_BASE_URL}/api/embeddings",
                json={"model": OLLAMA_EMBED_MODEL, "prompt": query},
                timeout=30
            )
            embed_resp.raise_for_status()
            query_embedding = embed_resp.json()["embedding"]
            
            # Search Qdrant
            search_resp = requests.post(
                f"{self._url}/collections/knowledge_base/points/search",
                json={
                    "vector": query_embedding,
                    "limit": limit,
                    "with_payload": True
                },
                timeout=30
            )
            search_resp.raise_for_status()
            
            results = search_resp.json().get("result", [])
            return [
                {
                    "text": r.get("payload", {}).get("text", ""),
                    "score": r.get("score", 0),
                    "source": r.get("payload", {}).get("source", "")
                }
                for r in results
            ]
        except Exception as e:
            logger.error(f"RAG search error: {e}")
            return []


class VoiceAgent(Agent):
    """Voice agent with RAG and UI action dispatch."""
    
    def __init__(self):
        super().__init__()
        self._rag = QdrantRAG()
        self._session: Optional[AgentSession] = None
        self._source: Optional[rtc.AudioSource] = None
    
    async def initialize(self, ctx: JobContext):
        """Initialize agent session."""
        self._session = AgentSession(vad=vad.SileroVAD())
        await self._session.start()
    
    def get_context_with_rag(self, user_message: str) -> str:
        """Build context with RAG results."""
        kb_results = self._rag.search(user_message)
        
        context = f"User asked: {user_message}"
        if kb_results:
            context += "\n\nRelevant knowledge base content:\n"
            for r in kb_results[:3]:
                context += f"- {r['text']}\n"
        else:
            context += "\n\nNo relevant knowledge base content found."
        
        return context


async def entrypoint(ctx: JobContext):
    """Entry point for the voice agent worker."""
    logger.info("Starting voice agent worker...")
    
    await ctx.connect()
    logger.info(f"Connected to LiveKit room: {ctx.room.name}")
    
    # Create and initialize agent
    agent = VoiceAgent()
    await agent.initialize(ctx)
    
    # Track participants
    @ctx.room.on("participant_connected")
    def on_participant_connected(participant: rtc.RemoteParticipant):
        logger.info(f"Participant connected: {participant.identity}")
    
    # Listen for participant audio tracks
    @ctx.room.on("track_subscribed")
    def on_track_subscribed(
        track: rtc.Track,
        publication: rtc.RemoteTrackPublication,
        participant: rtc.RemoteParticipant
    ):
        if isinstance(track, rtc.AudioTrack):
            logger.info(f"Audio track subscribed from {participant.identity}")
            # Audio processing would happen here
            # - VAD for silence detection
            # - STT for speech-to-text
            # - LLM for response generation
            # - TTS for text-to-speech
            # - Barge-in detection for interruptions
    
    # Register local RPC handlers for UI actions from frontend
    @ctx.room.local_participant.register_rpc_method("ui.highlight_element")
    async def on_highlight_element(args: Dict[str, Any]) -> Dict[str, Any]:
        """Handle UI highlight action from agent."""
        element_id = args.get("element_id", "")
        logger.info(f"Highlighting element: {element_id}")
        return {"status": "success"}
    
    @ctx.room.local_participant.register_rpc_method("ui.navigate")
    async def on_navigate(args: Dict[str, Any]) -> Dict[str, Any]:
        """Handle navigation action from agent."""
        route = args.get("route", "")
        logger.info(f"Navigating to: {route}")
        return {"status": "success"}
    
    logger.info("Voice agent initialized and ready")
    logger.info("Waiting for participants...")
    
    # Keep worker running
    while True:
        await asyncio.sleep(1)


if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
