# Gap Analysis: Current State vs. Full Product

## Executive Summary

| Component | Status | Gap |
|-----------|--------|-----|
| **M1: Ollama Discovery** | ✅ Complete | None |
| **M2: Containerized Infrastructure** | ⚠️ Partial | Need token-minting endpoint |
| **M3: LangGraph Agent + RAG** | ⚠️ Partial | CopilotKit integration incomplete |
| **M4: LiveKit Voice Agent Worker** | ❌ Not Started | Core voice worker missing |
| **M5: Installable npm Package** | ❌ Not Started | Frontend framework not built |
| **M6: Demo React App** | ❌ Not Started | No standalone demo |

---

## Detailed Gap Analysis

### ✅ Milestone 1: Ollama Discovery & Environment Binding

**Current State:**
- Ollama running at localhost:11434
- Models available: gpt-oss:120b, qwen4:latest, qwen3.5:122b, qwen3-embedding:0.6b, deepseek-r1:70b
- E2E agent successfully uploads/queries KB

**Verified:**
- Embedding model: 1024 dims ✓
- Chat models with tool support available ✓

---

### ⚠️ Milestone 2: Containerized Infrastructure

**Current State (INCOMPLETE):**
```yaml
# Has: LiveKit, Speaches, Qdrant
# Missing: Token-minting endpoint for LiveKit JWT
```

**Gaps:**
- Token endpoint not implemented
- Docker Compose needs proper networking
- CUDA vs CPU selection not configurable

---

### ⚠️ Milestone 3: LangGraph Agent + RAG

**Current State (INCOMPLETE):**
- Has: Basic FastAPI + LangGraph endpoint
- Has: KB upload to Qdrant
- Missing: Proper CopilotKitMiddleware AG-UI endpoint
- Missing: System message preservation
- Missing: Tool schema integration

**Critical Issue:** CopilotKit integration not properly wired for:
- useCopilotReadable state sync
- useCopilotAction tool execution
- AG-UI protocol messages

---

### ❌ Milestone 4: LiveKit Voice Agent Worker

**Current State:**
- Skeleton main.py exists (cleaned from duplicate imports)
- Dockerfile created
- requirements.txt created

**Missing:**
- Silero VAD integration
- Semantic turn detection
- Speaches STT/TTS wiring
- Qdrant RAG search
- LiveKit RPC for UI actions
- Barge-in handling

---

### ❌ Milestone 5: Installable npm Package

**Current State:** NOT CREATED

**Must Build:**
- @voice-web/react-agent package
- VoiceAgentProvider component
- VoiceWidget component (side-panel/orb)
- useVoiceScreen hook
- useVoiceAction hook
- Animated highlight engine
- CSS styles
- TypeScript definitions

---

### ❌ Milestone 6: Standalone Demo React App

**Current State:** NOT CREATED

**Must Build:**
- Separate React app (demo-app/)
- Multi-screen UI (/dashboard, /invoice, /settings)
- Integration with voice-web package
- Sample knowledge base document

---

## Recommended Execution Order

### Phase 1: Complete Backend (2-3 days)
1. Fix LangGraph CopilotKit integration (proper AG-UI protocol)
2. Implement LiveKit token-minting endpoint
3. Build LiveKit Voice Agent Worker

### Phase 2: Build Frontend Package (2-3 days)
4. Create @voice-web/react-agent npm package
5. Build VoiceWidget with animations
6. Implement hooks (useVoiceScreen, useVoiceAction)

### Phase 3: Demo App (1-2 days)
7. Create demo-app/ React application
8. Wire up voice controls
9. Test end-to-end voice flow

---

## Immediate Next Step

**Recommendation:** Start with Milestone 4 (LiveKit Voice Agent Worker) as it's the core innovation, then build the frontend package to consume it.
