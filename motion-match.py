"""Play real keyboard-only matches against the CPU and collect round statistics."""
import json
import os
from itertools import cycle
from playwright.sync_api import sync_playwright
from importlib import import_module

checks=import_module("movement-keyboard")
FIGHTERS=("pulse","prism","shear","edge")
KEYS=("KeyW","KeyD","KeyA","KeyI","KeyS")

def play_match(page, fighter, opponent):
    checks.open_match(page,"cpu",fighter,opponent)
    rows=[]
    for round_index in range(3):
        events={}
        def collect():
            state=checks.state(page)
            for event in state["events"]:
                events[(event["at"],event["type"],event.get("player"),event.get("move"))]=event
            return state
        for n in range(245):
            s=collect()
            if s["phase"]!="fight":break
            a,b=s["players"]
            forward="KeyD" if a["x"]<b["x"] else "KeyA"
            if n%7==3 and s["distance"]<=240:
                page.keyboard.down(forward)
                page.keyboard.down("KeyW")
                page.clock.run_for(170)
                page.keyboard.press("KeyJ")
                page.clock.run_for(270)
            else:
                if not a.get("action") and a["ce"]>=100 and n%5==1:
                    page.keyboard.press("KeyX")
                elif n%6==4:
                    if n%12==4:page.keyboard.down("KeyS")
                    page.keyboard.press("KeyU")
                elif n%6==2:
                    page.keyboard.down("KeyI")
                elif s["distance"]>140:
                    page.keyboard.down(forward)
                else:
                    page.keyboard.press("KeyJ")
                page.clock.run_for(420)
            for key in KEYS:page.keyboard.up(key)
        page.clock.run_for(1300)
        end=collect()
        player=[e for e in events.values() if e.get("player")==0]
        rows.append({"round":round_index+1,"seconds":round(75-end["time"],2),"score":end["wins"],
                     "jumps":sum(e["type"]=="jump" for e in player),
                     "airHits":sum(e["type"]=="hit" and str(e.get("move","")).endswith("Air") for e in player),
                     "skills":sum(e["type"]=="action" and e.get("category") in ("U","↑U","↓U") for e in player)})
        if end["phase"]=="match":break
        assert end["phase"]=="round",end
        page.locator("#overlay-actions button").first.click()
        page.clock.run_for(950)
    assert checks.state(page)["phase"]=="match"
    return rows

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        errors=[]
        count=int(os.getenv("MATCH_COUNT","4"))
        rivals=cycle(FIGHTERS[1:]+FIGHTERS[:1])
        for fighter in FIGHTERS[:count]:
            opponent=next(rivals)
            page=browser.new_page(viewport={"width":1100,"height":740})
            page.on("pageerror",lambda error:errors.append(str(error)))
            page.on("console",lambda msg:errors.append(msg.text) if msg.type=="error" else None)
            rows=play_match(page,fighter,opponent)
            print(json.dumps({"player":fighter,"cpu":opponent,"rounds":rows},ensure_ascii=True),flush=True)
            if os.getenv("MATCH_CAPTURE") and fighter==FIGHTERS[0]:
                page.keyboard.press("F3")
                page.screenshot(path=os.environ["MATCH_CAPTURE"])
            page.close()
        assert not errors,errors
