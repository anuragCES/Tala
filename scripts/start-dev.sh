#!/bin/bash
# Start development environment for testing

set -e

echo "🚀 Starting Development Environment"
echo "=================================="

# Check for Ollama
echo "📦 Checking Ollama..."
if curl -s http://host.docker.internal:11434/api/version > /dev/null 2>&1; then
    echo "✓ Ollama is running"
else
    echo "⚠ Ollama not detected on host.docker.internal:11434"
    echo "  Make sure Ollama is running and accessible"
fi

# Start the services
echo "📦 Starting Docker services..."
cd "$(dirname "$0")/../skydive-voice-agent/infra"
docker-compose up -d

echo ""
echo "⏳ Waiting for services to be ready..."
sleep 10

# Health checks
echo ""
echo "🏥 Checking service health..."

check_service() {
    local name=$1
    local url=$2
    local max_attempts=30
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s "$url" > /dev/null 2>&1; then
            echo "✓ $name is ready"
            return 0
        fi
        echo -n "."
        sleep 2
        attempt=$((attempt + 1))
    done
    
    echo "✗ $name failed to start"
    return 1
}

check_service "Qdrant" "http://localhost:6333/cluster" || true
check_service "Speaches" "http://localhost:8000/health" || true
check_service "LangGraph Agent" "http://localhost:8001/health" || true

echo ""
echo "=================================="
echo "🎉 Development environment ready!"
echo ""
echo "Sample app:    http://localhost:8080"
echo "LangGraph API: http://localhost:8001"
echo "Qdrant UI:     http://localhost:6333"
echo "LiveKit:       http://localhost:7880"
echo ""
echo "To run tests:"
echo "  python3 ../test-agent.py"
echo ""
echo "To stop:"
echo "  docker-compose down"
