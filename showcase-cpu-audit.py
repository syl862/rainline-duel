import json
from pathlib import Path
from playwright.sync_api import sync_playwright

def start(page, difficulty):
    page.goto(Path("index.html").resolve().as_uri())
    page.clock.install()
    page.locator("#cpu-mode").click()
    page.locator(f'input[value="{difficulty}"]').check()
    page.locator('#player-one-roster [data-fighter="pulse"]').click()
    page.locator('#player-two-roster [data-fighter="shear"]').click()
    page.locator("#start-match").click()
    page.keyboard.press("Enter")
    page.evaluate("()=>{__game.test.seed(730);__game.test.personality('aggressive')}")
    page.clock.run_for(1000)

def retrieve(page, events):
    snapshot=page.evaluate("__game.snapshot()")
    for event in snapshot["events"]:
        if event.get("player")==1:
            events[(event["at"],event["type"],event.get("move"))]=event
    return snapshot

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for difficulty in ("easy","normal","hard"):
        page=browser.new_page(viewport={"width":900,"height":550})
        page_errors=[]
        page.on("pageerror",lambda error: page_errors.append(str(error)))
        start(page,difficulty)
        events={}
        last=retrieve(page,events)
        for i in range(20):
            if last["phase"]!="fight":
                break
            page.clock.run_for(1000)
            last=retrieve(page,events)
        actions=[e for e in events.values() if e["type"]=="action"]
        attacks=[e for e in actions if e.get("category") in ("J","→J","↓J","↑J","U","↑U","↓U")]
        counts={move:sum(e.get("category")==move for e in attacks) for move in ("J","→J","↓J","↑J","U","↑U","↓U")}
        print(json.dumps({"difficulty":difficulty,"seconds":last["now"],"actions":len(actions),"categories":counts,
                          "directionShare":sum(counts[k] for k in ("→J","↓J","↑J","↑U","↓U"))/max(len(attacks),1),
                          "playerHP":last["players"][0]["hp"],"fps":last["fps"],"errors":page_errors}),flush=True)
        page.close()

    page=browser.new_page(viewport={"width":1000,"height":620})
    start(page,"normal")
    events={}
    for i in range(20):
        if page.evaluate("__game.snapshot().phase")=="round":
            page.locator("#overlay-actions button").first.click()
            page.clock.run_for(950)
        if page.evaluate("__game.snapshot().phase")=="match":
            break
        page.evaluate("()=>{__game.test.place(0,{x:455,y:0});__game.test.place(1,{x:518,y:0})}")
        page.keyboard.press("KeyW")
        page.clock.run_for(1000)
        last=retrieve(page,events)
    ups=[e for e in events.values() if e["type"]=="action" and e.get("category") in ("↑J","↑U")]
    print(json.dumps({"condition":"scripted jump-ins","attempted":i+1,"antiAir":len(ups),"latestPhase":last["phase"]}),flush=True)
    page.screenshot(path=Path("showcase-directions-local.png"))
