#!/usr/bin/env python3
"""Simple server to serve the sample app."""
from http.server import HTTPServer, SimpleHTTPRequestHandler
import os

class CORSHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()
    
    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

if __name__ == '__main__':
    os.chdir(os.path.dirname(__file__))
    port = 8080
    server = HTTPServer(('0.0.0.0', port), CORSHandler)
    print(f"Sample app server running at http://localhost:{port}")
    print("Press Ctrl+C to stop")
    server.serve_forever()
