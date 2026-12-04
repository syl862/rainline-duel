import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

def open_match(page, mode, player, opponent):
    page.goto(Path("index.html").resolve().as_uri()+"?debug=1")
    page.clock.install()
    page.locator(f"#{mode}-mode").click()
    page.locator(f'#player-one-roster [data-fighter="{player}"]').click()
    page.locator(f'#player-two-roster [data-fighter="{opponent}"]').click()
    page.locator("#start-match").click()
    page.keyboard.press("Enter")
    page.clock.run_for(950)

def state(page):
    return page.evaluate("__game.snapshot()")

def action(page, direction, key):
    legacy=direction in ("KeyS","KeyW") and page.evaluate("!!Fight.CONFIG.features.stanceMoves")
    if legacy:
        page.keyboard.down("KeyQ")
    if direction:
        page.keyboard.down(direction)
    page.keyboard.press(key)
    if direction:
        page.keyboard.up(direction)
    if legacy:
        page.keyboard.up("KeyQ")
    page.clock.run_for(45)
    return state(page)["players"][0]["action"]

def finish_fixture(page, fighter):
    page.evaluate("__game.test.setHealth(1,1)")
    gap=56 if fighter=="pulse" else 100
    for _ in range(35):
        if state(page)["phase"]!="fight":
            break
        page.evaluate("gap=>{__game.test.place(0,{x:500,y:0});__game.test.place(1,{x:500+gap,y:0})}",gap)
        page.keyboard.press("KeyJ")
        page.clock.run_for(145)

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        rows = []
        for direction in ("KeyD","KeyS","KeyW"):
            open_match(page,"local","pulse","edge")
            rows.append((direction, action(page,direction,"KeyJ")))
        print(json.dumps({"directional": rows, "pageErrors": errors}),flush=True)
        assert rows == [("KeyD","pulseDirForward"),("KeyS","pulseDirDown"),("KeyW","pulseDirUp")]
        assert not errors

        for p1,p2 in zip(("prism","pulse","edge","shear"),("pulse","edge","shear","prism")):
            open_match(page,"cpu",p1,p2)
            page.evaluate("__game.test.seed(730)")
            page.clock.run_for(4000)
            first = state(page)
            assert first["cpuActions"]>0,first
            for r in range(2):
                finish_fixture(page,p1)
                page.clock.run_for(1250)
                assert state(page)["wins"][0]==r+1,state(page)
                if r==0:
                    page.locator("#overlay-actions button").first.click()
                    page.clock.run_for(950)
            print(json.dumps({"player":p1,"cpu":p2,"cpuActionsAt4s":first["cpuActions"],"result":state(page)["wins"]}),flush=True)
        assert not errors

        if os.getenv("TEST_RATING") == "1":
            for name in ("win","loss","off"):
                open_match(page,"cpu","pulse","edge")
                if name=="off":
                    page.evaluate("Fight.CONFIG.features.rating=false")
                    page.locator("#home-button").click()
                    page.locator("#cpu-mode").click()
                    page.locator("#start-match").click()
                    page.keyboard.press("Enter")
                    page.clock.run_for(950)
                for r in range(2):
                    if name=="loss":
                        page.evaluate("__game.test.setHealth(0,0)")
                    else:
                        finish_fixture(page,"pulse")
                    page.clock.run_for(1450)
                    if r==0:
                        page.locator("#overlay-actions button").first.click()
                        page.clock.run_for(950)
                assert state(page)["phase"]=="match",state(page)
                assert state(page)["timeScale"]==1
                assert page.locator(".rating-stamp").count()==int(name=="win"),name
                if name=="loss":
                    assert page.locator("#overlay-title").inner_text()=="败北"
                print(json.dumps({"rating":name,"score":state(page)["wins"],"stamp":page.locator(".rating-stamp").all_inner_texts()}),flush=True)
            assert not errors

        if os.getenv("TEST_SKILLS")=="1":
            for fighter in ("pulse","prism","shear","edge"):
                for direction,suffix in (("KeyS","Down"),("KeyW","Up")):
                    open_match(page,"local",fighter,"edge")
                    page.evaluate("__game.test.place(0,{meter:100})")
                    chosen=action(page,direction,"KeyU")
                    print(json.dumps({"fighter":fighter,"skill":suffix,"action":chosen}),flush=True)
                    assert chosen == fighter+"Skill"+suffix,(fighter,suffix,chosen)
                    assert state(page)["players"][0]["ce"]==80

        if os.getenv("TEST_TOGGLES")=="1":
            page.goto(Path("index.html").resolve().as_uri())
            names=page.evaluate("Object.keys(Fight.CONFIG.features)")
            for option in [*names,"all"]:
                page.goto(Path("index.html").resolve().as_uri())
                page.clock.install()
                page.evaluate("option=>{for(const key of Object.keys(Fight.CONFIG.features)) if(option==='all'||key===option) Fight.CONFIG.features[key]=false}",option)
                page.locator("#cpu-mode").click()
                page.locator("#start-match").click()
                page.keyboard.press("Enter")
                page.clock.run_for(950)
                for r in range(2):
                    page.evaluate("()=>{__game.test.setHealth(1,1);__game.test.place(0,{x:500,y:0});__game.test.place(1,{x:555,y:0})}")
                    for _ in range(12):
                        if state(page)["phase"]!="fight":
                            break
                        page.keyboard.press("KeyJ")
                        page.clock.run_for(160)
                    page.clock.run_for(1300)
                    assert state(page)["wins"][0]==r+1,(option,state(page))
                    if r==0:
                        page.locator("#overlay-actions button").first.click()
                        page.clock.run_for(950)
                assert state(page)["phase"]=="match"
                print(json.dumps({"disabled":option,"result":state(page)["wins"]}),flush=True)
            assert not errors
