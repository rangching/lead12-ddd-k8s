"""管考更新服務（示意）：/healthz 回報活著嗎，/readyz 回報能接請求嗎。

POST /fault/hang 會模擬程式卡住：行程還在，但 /healthz 開始回 503。
"""
import json
import os
import signal
import socket
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

state = {"hang": False}


class Handler(BaseHTTPRequestHandler):
    def reply(self, code: int, body: dict) -> None:
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:
        code = 503 if state["hang"] else 200
        if self.path in ("/healthz", "/readyz"):
            self.reply(code, {"ok": code == 200})
        else:
            # 密碼由執行環境提供，這裡只回報有沒有拿到，不印出內容
            self.reply(code, {"host": socket.gethostname(), "has_password": "DB_PASSWORD" in os.environ})

    def do_POST(self) -> None:
        if self.path == "/fault/hang":
            state["hang"] = True
        self.reply(200, state)

    def log_message(self, *args) -> None:
        pass


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))  # 收到停止通知就結束，不用等到被強制關閉
    ThreadingHTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
