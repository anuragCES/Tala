# Tala

Voice agent project workspace.

## Project Structure

- `/skydive-voice-agent` - Main voice agent application

  Built with LiveKit, LangGraph, and CopilotKit for real-time voice interactions.

  See [skydive-voice-agent/README.md](skydive-voice-agent/README.md) for details.

## Getting Started

```bash
cd skydive-voice-agent/infra
docker-compose up --build
```

## Prerequisites

- Docker with Compose
- Ollama running with models:
  - `gpt-oss:120b` (or set OLLAMA_CHAT_MODEL)
  - `qwen3-embedding:0.6b` (or set OLLAMA_EMBED_MODEL)
