#!/usr/bin/env python3
"""Serve just the broker site and its assets on the approved local preview origin."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
PORT = 4187
PAGES = {"/": "index.html", **{f"/{code}/": f"{code}/index.html" for code in ("am", "om", "so")}}
ASSETS = {
    "/broker/styles.css": "text/css",
    "/broker/site.js": "text/javascript",
    "/broker/assets/inter-variable.woff2": "font/woff2",
    "/assets/noto-sans-ethiopic.woff": "font/woff",
    "/broker/assets/contours.svg": "image/svg+xml",
    "/broker/assets/favicon.svg": "image/svg+xml",
    "/broker/assets/sharedtrucks-broker-horizontal.svg": "image/svg+xml",
    "/broker/assets/sharedtrucks-broker-stacked.svg": "image/svg+xml",
}


class Preview(BaseHTTPRequestHandler):
    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        if self.headers.get("Host") not in {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}:
            self.send_error(403)
            return
        path = urlsplit(self.path).path
        if path.endswith("/index.html"):
            path = path[:-len("index.html")]
        if path + "/" in PAGES:
            self.send_response(302)
            self.send_header("Location", path + "/")
            self.end_headers()
            return
        if path in PAGES:
            mime = "text/html"
            data = (ROOT / PAGES[path]).read_bytes().replace(
                b"https://cargochatter.com/", b"http://localhost:3000/"
            )
        elif path in ASSETS:
            mime = ASSETS[path]
            data = (ROOT / path[1:]).read_bytes()
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if self.command == "GET":
            self.wfile.write(data)


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", PORT), Preview) as server:
        print(f"Previewing SharedTrucks at http://localhost:{PORT}/", flush=True)
        server.serve_forever()
