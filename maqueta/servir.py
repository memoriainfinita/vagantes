# Sirve la maqueta solo en este equipo: python servir.py -> http://127.0.0.1:4178
import functools
import http.server
import pathlib

Handler = http.server.SimpleHTTPRequestHandler
Handler.extensions_map[".mjs"] = "text/javascript"
carpeta = str(pathlib.Path(__file__).parent)
http.server.ThreadingHTTPServer(("127.0.0.1", 4178), functools.partial(Handler, directory=carpeta)).serve_forever()
