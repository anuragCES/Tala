"""
LiveKit Token Minting Service
Generates JWT tokens for LiveKit room access
"""
import os
import json
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse
import sys

sys.path.insert(0, '/usr/local/lib/python3.11/site-packages')

try:
    from livekit.api import AccessToken, VideoGrant, RoomJoinGrant
except ImportError:
    # Fallback if livekit-api not installed - use simple token
    print("WARNING: livekit-api not installed, using mock tokens")
    AccessToken = None

LIVEKIT_HOST = os.getenv("LIVEKIT_HOST", "localhost:7880")
LIVEKIT_API_KEY = os.getenv("LIVEKIT_API_KEY", "devkey")
LIVEKIT_API_SECRET = os.getenv("LIVEKIT_API_SECRET", "secret")


class TokenHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        print(f"[TokenService] {args[0]}")
    
    def do_GET(self):
        parsed = urlparse(self.path)
        params = parse_qs(parsed.query)
        
        if parsed.path == "/token":
            room = params.get("room", ["default"])[0]
            identity = params.get("identity", ["guest"])[0]
            video_grants = params.get("video_grants", [""])[0]
            
            token = self._generate_token(identity, room, video_grants)
            
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"token": token}).encode())
        else:
            self.send_response(404)
            self.end_headers()
            self.wfile.write(b"Not found")
    
    def _generate_token(self, identity, room, video_grants):
        if AccessToken:
            at = AccessToken(
                api_key=LIVEKIT_API_KEY,
                secret=LIVEKIT_API_SECRET,
                identity=identity,
            )
            grant = VideoGrant()
            grant.room_join = True
            grant.room = room
            at.video_grant = grant
            return at.to_jwt()
        else:
            # Mock token for development
            return f"mock_token_{identity}_{room}"


def run(port=8081):
    server = HTTPServer(("0.0.0.0", port), TokenHandler)
    print(f"Token service running on port {port}")
    server.serve_forever()


if __name__ == "__main__":
    port = int(os.getenv("PORT", 8081))
    run(port)
