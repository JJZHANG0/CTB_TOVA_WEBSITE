"""Local preview of the built TOVA site, including byte-range MP3 playback."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from functools import partial
import mimetypes
import os
import re
import webbrowser

ROOT = Path(__file__).resolve().parents[1] / "dist"


class Preview(SimpleHTTPRequestHandler):
    def send_head(self):
        path = Path(self.translate_path(self.path)).resolve()
        if ROOT not in path.parents and path != ROOT:
            return self.send_error(403)
        if path.is_dir():
            path = path / "index.html"
        if not path.is_file():
            if "." in Path(urlsplit(self.path).path).name:
                return self.send_error(404)
            path = ROOT / "404.html"
        length = path.stat().st_size
        start, end = 0, length - 1
        requested = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        if requested:
            start = int(requested[1])
            end = min(int(requested[2] or end), end)
            if start > end:
                return self.send_error(416)
        self.send_response(206 if requested else 200)
        if requested:
            self.send_header("Content-Range", f"bytes {start}-{end}/{length}")
        self.send_header("Content-Type", mimetypes.guess_type(str(path))[0] or "application/octet-stream")
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        file = path.open("rb")
        file.seek(start)
        self.remaining = end - start + 1
        return file

    def copyfile(self, source, outputfile):
        try:
            while self.remaining:
                block = source.read(min(self.remaining, 65536))
                if not block:
                    break
                outputfile.write(block)
                self.remaining -= len(block)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    if not (ROOT / "index.html").is_file():
        raise SystemExit("未找到 dist/index.html，请先执行 npm run build。")
    with ThreadingHTTPServer(("127.0.0.1", int(os.environ.get("TOVA_PORT", 0))),
                             partial(Preview, directory=str(ROOT))) as server:
        address = f"http://127.0.0.1:{server.server_port}/"
        print("TOVA 本机预览　" + address + "\n保持窗口打开，按 Control + C 结束预览。", flush=True)
        if not os.environ.get("TOVA_NO_OPEN"):
            webbrowser.open(address)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
