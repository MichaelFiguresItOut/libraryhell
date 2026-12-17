"""Static server for the Library, with a Ctrl-Q exit hook.

Serves this directory like `python -m http.server 8787`, but a request to
/__exit shuts the server down: the in-game Ctrl-Q key asks for it (via
navigator.sendBeacon, a POST, so it survives the page unload) so the whole
session ends (server process gone; the browser tab is closed by the page's
window.close()). Run with an optional port argument, default 8787.
"""
import os
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class Handler(SimpleHTTPRequestHandler):
    def _exit(self):
        if self.path.split('?')[0] == '/__exit':
            self.send_response(200)
            self.send_header('Content-Type', 'text/plain')
            self.send_header('Connection', 'close')
            self.end_headers()
            self.wfile.write(b'bye')
            threading.Timer(0.1, lambda: os._exit(0)).start()
            return True
        return False

    def do_GET(self):
        if not self._exit():
            super().do_GET()

    def do_POST(self):
        if not self._exit():
            self.send_error(501, 'Unsupported method')


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8787
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    ThreadingHTTPServer(('0.0.0.0', port), Handler).serve_forever()