#!/usr/bin/env python3
"""
Adversarial test suite for the LangGraph agent.
Tests compatibility, error handling, and security boundaries.
"""
import requests
import json
import time
import sys

BASE_URL = "http://localhost:8001"

def test_health():
    """Test health endpoints."""
    print("Testing /health endpoint...")
    r = requests.get(f"{BASE_URL}/health", timeout=5)
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "healthy"
    print("  ✓ Health check passed")

def test_readiness():
    """Test readiness check."""
    print("Testing /ready endpoint...")
    r = requests.get(f"{BASE_URL}/ready", timeout=10)
    assert r.status_code == 200
    data = r.json()
    print(f"  ✓ Readiness: {data['status']}")

def test_root():
    """Test root endpoint."""
    print("Testing / endpoint...")
    r = requests.get(BASE_URL, timeout=5)
    assert r.status_code == 200
    data = r.json()
    assert "status" in data or "message" in data
    print(f"  ✓ Root responds with: {data}")

def test_kb_upload_invalid_extension():
    """Test file upload with invalid extension."""
    print("Testing KB upload with .exe file...")
    r = requests.post(
        f"{BASE_URL}/api/kb/upload",
        files={"file": ("test.exe", "malicious content", "application/octet-stream")},
        timeout=10
    )
    assert r.status_code == 400
    print("  ✓ Correctly rejected .exe file")

def test_kb_upload_empty_file():
    """Test upload with empty content."""
    print("Testing KB upload with empty file...")
    r = requests.post(
        f"{BASE_URL}/api/kb/upload",
        files={"file": ("empty.txt", "", "text/plain")},
        timeout=10
    )
    assert r.status_code == 400
    print("  ✓ Correctly rejected empty file")

def test_kb_upload_large_text():
    """Test upload with large file."""
    print("Testing KB upload with large file (6MB)...")
    large_content = "x" * (6 * 1024 * 1024)
    r = requests.post(
        f"{BASE_URL}/api/kb/upload",
        files={"file": ("large.txt", large_content, "text/plain")},
        timeout=10
    )
    assert r.status_code == 400
    print("  ✓ Correctly rejected file > 5MB")

def test_kb_search_invalid_query():
    """Test search with invalid query."""
    print("Testing KB search with empty query...")
    r = requests.post(
        f"{BASE_URL}/api/kb/search",
        json={"query": "", "limit": 5},
        timeout=10
    )
    assert r.status_code == 400
    print("  ✓ Correctly rejected empty query")

def test_kb_search_long_query():
    """Test search with very long query."""
    print("Testing KB search with 1000-char query...")
    r = requests.post(
        f"{BASE_URL}/api/kb/search",
        json={"query": "x" * 1000, "limit": 5},
        timeout=10
    )
    assert r.status_code == 400
    print("  ✓ Correctly rejected query > 500 chars")

def test_kb_search_invalid_limit():
    """Test search with invalid limit."""
    print("Testing KB search with limit=100...")
    r = requests.post(
        f"{BASE_URL}/api/kb/search",
        json={"query": "test", "limit": 100},
        timeout=10
    )
    assert r.status_code == 400
    print("  ✓ Correctly rejected limit > 50")

def test_kb_search_valid():
    """Test search with valid query."""
    print("Testing KB search with valid query...")
    r = requests.post(
        f"{BASE_URL}/api/kb/search",
        json={"query": "test query", "limit": 5},
        timeout=10
    )
    assert r.status_code == 200
    data = r.json()
    assert "results" in data
    print(f"  ✓ Search returned {len(data['results'])} results")

def test_concurrent_requests():
    """Test handling of concurrent requests."""
    print("Testing concurrent health checks...")
    import concurrent.futures
    
    def health_check(_):
        r = requests.get(f"{BASE_URL}/health", timeout=5)
        return r.status_code == 200
    
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
        results = list(executor.map(health_check, range(20)))
    
    assert all(results), "Not all concurrent requests succeeded"
    print("  ✓ 20 concurrent requests all succeeded")

def test_cors_headers():
    """Test CORS headers if configured."""
    print("Testing CORS headers...")
    r = requests.get(
        BASE_URL,
        headers={"Origin": "https://example.com"},
        timeout=5
    )
    # CORS might not be configured, that's okay for now
    print(f"  ✓ CORS headers present: {'Access-Control-Allow-Origin' in r.headers}")

def run_all_tests():
    """Run all tests."""
    print("=" * 50)
    print("Agent Compatibility Test Suite")
    print("=" * 50)
    
    tests = [
        test_health,
        test_readiness,
        test_root,
        test_kb_upload_invalid_extension,
        test_kb_upload_empty_file,
        test_kb_upload_large_text,
        test_kb_search_invalid_query,
        test_kb_search_long_query,
        test_kb_search_invalid_limit,
        test_kb_search_valid,
        test_concurrent_requests,
        test_cors_headers,
    ]
    
    passed = 0
    failed = 0
    
    for test in tests:
        try:
            test()
            passed += 1
        except AssertionError as e:
            print(f"  ✗ FAILED: {e}")
            failed += 1
        except requests.exceptions.RequestException as e:
            print(f"  ✗ Connection error (is agent running?): {e}")
            failed += 1
        except Exception as e:
            print(f"  ✗ Unexpected error: {type(e).__name__}: {e}")
            failed += 1
    
    print("=" * 50)
    print(f"Results: {passed} passed, {failed} failed")
    print("=" * 50)
    
    return failed == 0

if __name__ == "__main__":
    success = run_all_tests()
    sys.exit(0 if success else 1)
