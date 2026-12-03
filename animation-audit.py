import base64
import csv
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright

def export(page, output):
    page.goto(LOCAL_URL + "?anim=1")
    page.wait_for_function("window.__animation?.ready()")
    rows = []
    for role in ("prism", "pulse", "edge", "shear"):
        directory = output / role
        directory.mkdir(parents=True, exist_ok=True)
        for action in page.evaluate("id => __animation.entries(id)", role):
            args = [role, action]
            rows.append(page.evaluate("([id,key]) => __animation.metrics(id,key)", args))
            image = page.evaluate("([id,key]) => __animation.sheet(id,key)", args)
            (directory / (action + ".png")).write_bytes(base64.b64decode(image.split(",",1)[1]))
    (output / "metrics.json").write_text(json.dumps(rows,indent=2),encoding="utf-8")
    with (output / "metrics.csv").open("w",encoding="utf-8-sig",newline="") as stream:
        writer=csv.DictWriter(stream,fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    for row in rows:
        if row["action"] in {"prism1","prism2","prism3","pulse1","pulse2","pulse3"}:
            print(json.dumps(row),flush=True)
    print(f"Exported {len(rows)} action sheets to {output}",flush=True)

if __name__ == "__main__":
    class QuietServer(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1",0), QuietServer)
    LOCAL_URL = f"http://127.0.0.1:{server.server_port}/index.html"
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width":1280,"height":820})
        export(page,Path(os.environ.get("ANIM_OUTPUT","animation-evidence/after")))
