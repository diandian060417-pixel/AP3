"""No packages needed: start a local static server and open the project."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import threading
import webbrowser

root = Path(__file__).resolve().parent
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
for port in range(8000, 8021):
    try:
        server = ThreadingHTTPServer(('127.0.0.1', port), handler)
        break
    except OSError:
        continue
else:
    raise SystemExit('Ports 8000-8020 are busy. Please stop another local server.')
url = f'http://127.0.0.1:{server.server_port}/'
print(f'Light Atelier: {url}\nKeep this window open. Press Ctrl+C to stop.')
threading.Timer(0.7, lambda: webbrowser.open(url)).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()

