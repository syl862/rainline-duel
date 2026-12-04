"""Export browser-rendered sheets for the finishers and record silhouette metrics."""
import base64
import json
import os
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

class QuietServer(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

root=Path(os.getenv("ANIM_ROOT",".")).resolve()
out=Path(os.environ["ANIM_OUTPUT"])
out.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(("127.0.0.1",0),partial(QuietServer,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    page=pw.chromium.launch().new_page(viewport={"width":1100,"height":740})
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(f"http://127.0.0.1:{server.server_port}/index.html?anim=1")
    page.wait_for_function("window.__animation?.ready()")
    metrics=[]
    for id in ("pulse","shear","prism","edge"):
        for key in page.evaluate("id=>__animation.entries(id).filter(k=>/3$|Turn$|AirDash$/.test(k))",id):
            row=page.evaluate("([id,key])=>__animation.metrics(id,key)",[id,key])
            metrics.append(row)
            image=page.evaluate("([id,key])=>__animation.sheet(id,key)",[id,key])
            (out/f"{key}.png").write_bytes(base64.b64decode(image.split(",",1)[1]))
    (out/"metrics.json").write_text(json.dumps(metrics,indent=2,ensure_ascii=False),encoding="utf-8")
    for row in metrics:
        print(json.dumps(row,ensure_ascii=True),flush=True)
    assert not errors,errors
