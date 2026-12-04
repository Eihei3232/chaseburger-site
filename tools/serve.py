#!/usr/bin/env python3
"""Local preview server that behaves like the production Caddy config.

Same security headers (including the strict Content-Security-Policy, so a
stray inline style or script shows up here first), 404.html for missing
paths, and an optional --data folder that replaces site/data/ (to try the
repo menu with sample repositories).

    python3 tools/serve.py                 # http://127.0.0.1:8796/
    python3 tools/serve.py --port 8800 --data tools/fixtures
"""
import argparse
import functools
import http.server
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
HEADERS = {
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; "
                               "font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'none'; "
                               "frame-ancestors 'self'; object-src 'none'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    data_dir = None
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".woff2": "font/woff2", ".svg": "image/svg+xml", ".json": "application/json",
                      ".js": "text/javascript", ".txt": "text/plain; charset=utf-8"}

    def translate_path(self, path):
        clean = path.split("?", 1)[0].split("#", 1)[0]
        if self.data_dir and clean.startswith("/data/"):
            return str(self.data_dir / clean[len("/data/"):])
        return super().translate_path(path)

    def end_headers(self):
        for k, v in HEADERS.items():
            self.send_header(k, v)
        if self.path.startswith("/data/"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        page = SITE / "404.html"
        if code == 404 and page.exists():
            body = page.read_bytes()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
            return
        super().send_error(code, message, explain)

    def log_message(self, fmt, *args):
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8796)
    ap.add_argument("--data", type=pathlib.Path)
    args = ap.parse_args()
    Handler.data_dir = args.data.resolve() if args.data else None
    server = http.server.ThreadingHTTPServer(("127.0.0.1", args.port), functools.partial(Handler, directory=str(SITE)))
    print(f"serving {SITE} on http://127.0.0.1:{args.port}/")
    server.serve_forever()


if __name__ == "__main__":
    main()
