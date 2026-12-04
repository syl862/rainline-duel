"""Browser audit of the actual game page. Run from the game directory."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = os.getenv("GAME_URL", Path("index.html").resolve().as_uri() + "?debug=1")
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("GAME_BROWSER") or None)
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL)
    page.locator("#cpu-mode").click()
    page.locator("#start-match").click()
    page.keyboard.press("Enter")
    page.wait_for_function("window.__game?.snapshot().now > 0")
    state = lambda: page.evaluate("__game.snapshot()")
    before = state()
    page.keyboard.down("KeyL")
    page.wait_for_timeout(70)
    page.keyboard.press("Escape")
    page.keyboard.up("KeyL")
    paused = state()
    page.wait_for_timeout(200)
    assert paused["now"] == state()["now"], "pause advances simulation"
    page.keyboard.press("Escape")
    page.wait_for_timeout(180)
    resumed = state()
    report = {"build": before["build"], "hp": before["players"][0]["maxHP"],
              "cePauseSpentHP": paused["players"][0]["hp"] - resumed["players"][0]["hp"],
              "errors": errors}
    print(json.dumps(report), flush=True)
    if os.getenv("AUDIT_BASELINE") != "1":
        assert report["hp"] == 250
        assert report["cePauseSpentHP"] == 0
        assert not errors


    script = page.locator('script[src^="app.js?v="]').get_attribute("src")
    assert resumed["build"] == script.split("=", 1)[1]
    assert set(resumed["roster"]) == {"pulse","prism","shear","edge"}
    page.keyboard.press("F3")
    page.locator("#debug-panel").wait_for(state="hidden")
    page.keyboard.press("F3")
    page.locator("#debug-panel").wait_for(state="visible")
    def wait_game(seconds):
        target = state()["now"] + seconds
        page.wait_for_function("(target) => __game.snapshot().now >= target || __game.snapshot().phase !== 'fight'",
                               arg=target, timeout=90000)
    def launch(fighter, personality, player="pulse"):
        page.goto(URL)
        page.locator("#cpu-mode").click()
        page.locator(f'#player-one-roster [data-fighter="{player}"]').click()
        page.locator(f'#player-two-roster [data-fighter="{fighter}"]').click()
        page.locator("#start-match").click()
        page.keyboard.press("Enter")
        page.evaluate("p => {__game.test.personality(p);__game.test.seed(730)}", personality)
        page.wait_for_function("__game.snapshot().now > 0")
    def collect(seconds, attacking=False):
        start = state()["now"]
        events = {}
        last = state()
        while last["now"] < start + seconds and last["phase"] == "fight":
            if attacking:
                a,b=last["players"]
                key = "KeyD" if a["x"] < b["x"] else "KeyA"
                if last["distance"] > 78: page.keyboard.down(key)
                page.keyboard.press("KeyJ")
                page.wait_for_timeout(200)
                page.keyboard.up(key)
            else:
                page.wait_for_timeout(230)
            last = state()
            for e in last["events"]:
                if e["at"] >= start:
                    events[(e["at"],e["type"],e.get("player"),e.get("move"))] = e
        return {"seconds":round(last["now"]-start,2),
                "actions":sum(e["type"]=="action" and e.get("player")==1 for e in events.values()),
                "hits":sum(e["type"]=="hit" and e.get("player")==1 for e in events.values()),
                "blocks":sum(e["type"]=="block" and e.get("target")==1 for e in events.values()),
                "playerHP":last["players"][0]["hp"],"fps":last["fps"]}
    if os.getenv("AUDIT_MATRIX", "1") == "1":
        for fighter, personality in [("pulse","aggressive"),("prism","careful"),("edge","punish"),("shear","aggressive")]:
            launch(fighter,personality)
            idle=collect(20)
            launch(fighter,personality)
            pressure=collect(20,True)
            print(json.dumps({"fighter":fighter,"personality":personality,"idle":idle,"pressure":pressure}),flush=True)
            assert idle["actions"] >= 10 and idle["hits"] > 0, idle
            assert pressure["hits"] >= 3, pressure
        launch("edge","careful")
        result=[]
        for r in range(3):
            page.wait_for_function("__game.snapshot().phase !== 'fight'",timeout=140000)
            page.locator("#overlay").wait_for(state="visible")
            snapshot=state()
            result.append({"round":r+1,"wins":snapshot["wins"],"time":snapshot["time"]})
            if snapshot["phase"]=="match": break
            page.locator("#overlay-actions button").first.click()
        print(json.dumps({"fullMatch":result,"errors":errors}),flush=True)
        assert state()["phase"] == "match"
        assert max(state()["wins"]) == 2
        assert not errors


    if os.getenv("AUDIT_CAMPAIGN", "1") == "1":
        page.goto(URL)
        page.locator("#train-mode").click()
        page.locator("#start-match").click()
        page.keyboard.press("Enter")
        cars = []
        for car in range(1,6):
            if car==5: page.keyboard.press("Enter")
            page.wait_for_function("__game.snapshot().now > .1")
            hp = state()["players"][1]["maxHP"]
            assert hp == (375 if car == 5 else 250)
            page.evaluate("() => {__game.test.place(0,{x:500});__game.test.place(1,{x:552});__game.test.setHealth(1,1)}")
            for _ in range(20):
                if state()["phase"] != "fight":
                    break
                page.evaluate("() => {__game.test.place(0,{x:500,y:0});__game.test.place(1,{x:545,y:0})}")
                page.keyboard.press("KeyJ")
                page.wait_for_timeout(160)
            assert state()["phase"] == "match", state()
            page.locator("#overlay").wait_for(state="visible")
            cars.append({"car":car,"opponentMaxHP":hp,"wins":state()["wins"]})
            page.locator("#overlay-actions button").first.click()
        assert state()["screen"] == "title"
        print(json.dumps({"campaign":cars,"errors":errors}),flush=True)


    if os.getenv("AUDIT_KANPO") == "1":
        for enabled in (True, False):
            page.goto(URL)
            page.evaluate("enabled => Fight.CONFIG.features.kanpo = enabled", enabled)
            page.clock.install()
            page.locator("#local-mode").click()
            page.locator('#player-one-roster [data-fighter="pulse"]').click()
            page.locator("#start-match").click()
            page.keyboard.press("Enter")
            page.clock.run_for(950)
            page.keyboard.down("ShiftRight")
            for repeat in range(3):
                page.evaluate("()=>{__game.test.place(0,{x:490});__game.test.place(1,{x:545})}")
                page.keyboard.press("KeyJ")
                page.clock.run_for(160)
                triggered=any(event["type"]=="guard-read" for event in state()["events"])
                assert triggered == (enabled and repeat==2), state()
                if triggered:
                    assert 0 < state()["players"][0]["stun"] <= .5
                page.clock.run_for(410)
            assert state()["players"][0]["stun"]==0
            page.keyboard.up("ShiftRight")
            for round_index in range(2):
                page.evaluate("()=>{__game.test.place(0,{x:490});__game.test.place(1,{x:545});__game.test.setHealth(1,1)}")
                page.keyboard.press("KeyJ")
                page.clock.run_for(900)
                assert state()["wins"][0]==round_index+1, state()
                if round_index==0:
                    page.locator("#overlay-actions button").first.click()
                    page.clock.run_for(950)
            assert state()["phase"]=="match"
            assert not errors
            print(json.dumps({"kanpo":enabled,"finalScore":state()["wins"],"errors":errors}),flush=True)

