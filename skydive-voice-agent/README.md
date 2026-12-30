# Skydive Voice Agent

A voice-enabled AI assistant built with LiveKit, LangGraph, and CopilotKit.

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   LiveKit   │◄───►│ voice-agent │◄───►│  speaches   │
│  (WebRTC)   │     │  (Worker)   │     │  (STT/TTS)  │
└─────────────┘     └─────────────┘     └─────────────┘
                           │
                           ▼
                   ┌─────────────┐     ┌─────────────┐
                   │ langgraph   │◄───►│   qdrant    │
                   │   agent     │     │  (Vector DB)│
                   └─────────────┘     └─────────────┘
```

### Services

| Service | Port | Purpose |
|---------|------|---------|
| livekit | 7880/7443 | WebRTC signaling/media server |
| speaches | 8000 | Speech-to-text & text-to-speech |
| langgraph-agent | 8001 | LLM agent with CopilotKit integration |
| voice-agent | - | LiveKit worker (internal) |
| qdrant | 6333 | Vector database for RAG |

## Quick Start

```bash
# Ensure Ollama is running locally with models
ollama pull gpt-oss:120b
ollama pull qwen3-embedding:0.6b

# Start all services
cd infra
docker-compose up --build

# Check health
curl http://localhost:8001/health
```

## Environment Variables

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| OLLAMA_CHAT_MODEL | gpt-oss:120b | Yes | Chat model name |
| OLLAMA_EMBED_MODEL | qwen3-embedding:0.6b | Yes | Embedding model name |
| OLLAMA_BASE_URL | http://host.docker.internal:11434/v1 | Yes | Ollama server URL |
| AGENT_API_KEY | (none) | No | Auth token for agent API |
| QDRANT_URL | http://qdrant:6333 | No | Qdrant server URL |
| SPEACHES_BASE_URL | http://speaches:8000/v1 | No | Speaches service URL |

## API Endpoints

### LangGraph Agent

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/` | Service info |
| GET | `/health` | Liveness probe |
| GET | `/ready` | Readiness probe |
| GET | `/copilotkit` | CopilotKit integration |
| POST | `/api/kb/upload` | Upload file to knowledge base |
| POST | `/api/kb/search` | Search knowledge base |

### Knowledge Base Upload

```bash
curl -X POST http://localhost:8001/api/kb/upload \
  -F "file=@document.txt"
```

### Knowledge Base Search

```bash
curl -X POST http://localhost:8001/api/kb/search \
  -H "Content-Type: application/json" \
  -d '{"query": "your question here", "limit": 5}'
```

## Security Features

- **Input validation**: File type whitelisting, size limits
- **URL validation**: SSRF protection on external service URLs
- **Rate limiting**: Message history limits in agent
- **Error handling**: Generic error messages (no stack traces exposed)
- **Authentication**: Optional Bearer token via `AGENT_API_KEY`

## Development

```bash
# Build specific service
docker-compose build langgraph-agent

# Run in detached mode
docker-compose up -d

# View logs
docker-compose logs -f langgraph-agent

# Access shell
docker-compose exec langgraph-agent /bin/bash
```

## Prerequisites

- Docker with Docker Compose
- Ollama running with configured models
- ~16GB RAM for gpt-oss:120b (adjust model or add swap if needed)
