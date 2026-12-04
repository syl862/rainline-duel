"""Compare CPU inactivity with and without the stance commands on the same build."""
import json
from collections import defaultdict
from importlib import import_module
from statistics import mean
from playwright.sync_api import sync_playwright

game=import_module("movement-keyboard")
ROSTER=("pulse","prism","shear","edge")

def sample(page, fighter, enabled):
    game.open_match(page,"cpu","pulse",fighter)
    page.evaluate("enabled=>Fight.CONFIG.features.stanceMoves=enabled",enabled)
    window=0
    longest=0
    previous=game.state(page)
    for tick in range(160):
        if tick%13==5:
            page.keyboard.down("KeyS")
            page.keyboard.press("KeyJ")
            page.keyboard.up("KeyS")
        if tick%19==8:
            page.keyboard.down("KeyW")
            page.keyboard.press("KeyU")
            page.keyboard.up("KeyW")
        page.clock.run_for(100)
        now=game.state(page)
        if now["phase"]!="fight":break
        old,new=previous["players"][1],now["players"][1]
        active=new["action"] or new["guard"] or new["state"] not in ("idle","crouch")
        moving=abs(new["x"]-old["x"])>1 or abs(new["y"]-old["y"])>1
        if active or moving or now["timeScale"]==0:
            window=0
        else:
            window+=.10
            longest=max(window,longest)
        previous=now
    return round(longest,2)

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={"width":860,"height":560})
    rows=defaultdict(dict)
    for fighter in ROSTER:
        for enabled in (False,True):
            rows[fighter]["on" if enabled else "off"]=sample(page,fighter,enabled)
        print(json.dumps({"fighter":fighter,**rows[fighter]}),flush=True)
    print(json.dumps({"offMean":mean(row["off"] for row in rows.values()),
                      "onMean":mean(row["on"] for row in rows.values())}),flush=True)
