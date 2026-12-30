import os
from fastapi import FastAPI
from copilotkit import CopilotKitMiddleware, CopilotKitSettings
from copilotkit.langgraph import CopilotKitGraph
from langgraph.graph import StateGraph, MessagesState
from langchain_openai import ChatOpenAI
from dotenv import load_dotenv
load_dotenv()    # take environment variables from .env.
app = FastAPI()

# Get model and base URL from environment
model_name = os.getenv("OLLAMA_CHAT_MODEL", "gpt-oss:120b")
base_url = os.getenv("OLLAMA_BASE_URL", "http://host.docker.internal:11434/v1")

# Initialize the LangGraph model with Ollama
llm = ChatOpenAI(
    model=model_name,
    base_url=base_url,
    api_key="ollama",    # dummy key for Ollama
    # We set num_ctx to 8192 as per requirement
    model_kwargs={"num_ctx": 8192}
)

# Define the state graph
graph = StateGraph(MessagesState)

# Define a simple agent node that uses the LLM
def agent_node(state):
    # Here we would normally call the LLM with the state's messages
    # For now, we just return the state (we'll implement later)
    return state
graph.add_node("agent", agent_node)
graph.set_entry_point("agent")
graph.set_finish_point("agent")

# Compile the graph
compiled_graph = graph.compile()

# Wrap the graph with CopilotKit
copilotkit_graph = CopilotKitGraph(compiled_graph)

# Add CopilotKitMiddleware to the FastAPI app
app.add_middleware(
    CopilotKitMiddleware,
    settings=CopilotKitSettings(
        url="/copilotkit",
        graph=copililotkit_graph,
    ),
)

@app.get("/")
def read_root():
    return {"message": "LangGraph CopilotKit Agent is running"}

# Endpoint for knowledge base upload (to be implemented)
@app.post("/api/kb/upload")
async def upload_kb():
    # Placeholder for KB upload
    return {"status": "not implemented"}
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
