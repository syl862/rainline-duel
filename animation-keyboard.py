import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright

url = Path("index.html").resolve().as_uri()
output = Path(os.environ.get("ANIM_OUTPUT","animation-evidence/keyboard"))
output.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={"width":1280,"height":800})
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(url)
    start_time=datetime.now(timezone.utc)
    page.clock.install(time=start_time)
    page.clock.pause_at(start_time+timedelta(seconds=1))
    page.locator("#local-mode").click()
    page.locator('#player-one-roster [data-fighter="prism"]').click()
    page.locator('#player-two-roster [data-fighter="pulse"]').click()
    page.locator("#start-match").click()
    page.keyboard.press("Enter")
    state=lambda:page.evaluate("__game.snapshot()")
    page.clock.run_for(1000)
    samples=[]
    for cycle in range(9):
        positions=[450,560] if cycle%2==0 else [650,540]
        page.evaluate("([a,b])=>{__game.test.place(0,{x:a,y:0});__game.test.place(1,{x:b,y:0})}",positions)
        start=state()["now"]
        last_actions=[]
        travel=[]
        for index, delay in enumerate((225,225,510),1):
            page.keyboard.press("KeyJ")
            for elapsed in range(0,delay,15):
                page.clock.run_for(15)
                snap=state()
                player=snap["players"][0]
                travel.append(player["x"])
                if player["action"] and player["action"] not in last_actions:
                    last_actions.append(player["action"])
                if cycle in (0,1,8) and elapsed in (30,90,165) and player["action"]==f"prism{index}":
                    page.locator("#stage").screenshot(path=output/f"{cycle:02d}-{index}-{elapsed:03d}.png",timeout=7000)
        snap=state()
        hits=[e["move"] for e in snap["events"] if e["at"]>=start and e.get("player")==0 and e["type"]=="hit"]
        record={"cycle":cycle,"facing":1 if cycle%2==0 else -1,"start":start,
                "end":snap["now"],"started":last_actions,"hits":hits,
                "largestStep":max(abs(b-a) for a,b in zip(travel,travel[1:]))}
        samples.append(record)
        print(json.dumps(record),flush=True)
        assert last_actions==["prism1","prism2","prism3"],record
        assert hits==last_actions,record
        page.clock.run_for(250)
    assert not errors,errors
    (output/"keyboard.json").write_text(json.dumps(samples,indent=2),encoding="utf-8")
