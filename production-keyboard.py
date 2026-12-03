import json
import os
from pathlib import Path
from datetime import datetime,timedelta,timezone
from playwright.sync_api import sync_playwright

URL=os.getenv("GAME_URL",Path("index.html").resolve().as_uri()+"?debug=1")
ROSTER=("pulse","prism","shear","edge")

def snapshot(page):
    return page.evaluate("__game.snapshot()")

def fixed_clock(page):
    now=datetime.now(timezone.utc)
    page.clock.install(time=now)
    page.clock.pause_at(now+timedelta(seconds=.8))

def start(page, mode, a, b):
    page.goto(URL)
    fixed_clock(page)
    page.locator(f"#{mode}-mode").click()
    page.locator(f'#player-one-roster [data-fighter="{a}"]').click()
    page.locator(f'#player-two-roster [data-fighter="{b}"]').click()
    page.locator("#start-match").click()
    page.clock.run_for(60)

def finish(page):
    for round_index in range(2):
        page.clock.run_for(950)
        page.evaluate("()=>{__game.test.place(0,{x:500,y:0});__game.test.place(1,{x:552,y:0});__game.test.setHealth(1,1)}")
        for _ in range(35):
            if snapshot(page)["phase"]!="fight": break
            page.evaluate("()=>{const id=__game.snapshot().players[0].id;__game.test.place(0,{x:500,y:0});__game.test.place(1,{x:id==='pulse'?556:600,y:0})}")
            page.keyboard.press("KeyJ")
            page.clock.run_for(145)
        page.clock.run_for(1350)
        assert snapshot(page)["wins"][0]==round_index+1,snapshot(page)
        if round_index==0:
            page.locator("#overlay-actions button").first.click()
            assert not snapshot(page)["intro"]
    return snapshot(page)["wins"]

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={"width":1050,"height":680})
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    for a in ROSTER:
        for b in ROSTER:
            start(page,"local",a,b)
            intro=snapshot(page)["intro"]
            assert intro and len(intro["lines"])==2 and all(intro["lines"])
            assert snapshot(page)["time"]==75
            if a==b=="pulse":
                page.keyboard.press("Escape")
                held=snapshot(page)["intro"]["elapsed"]
                page.clock.run_for(500)
                assert snapshot(page)["paused"]
                assert snapshot(page)["intro"]["elapsed"]==held
                page.keyboard.press("Escape")
                page.clock.run_for(80)
            page.keyboard.press("KeyJ")
            page.clock.run_for(80)
            assert snapshot(page)["intro"] is None
            assert snapshot(page)["players"][0]["action"] is None
    print(json.dumps({"introPairs":16,"pauseAndSkip":True}),flush=True)
    for a,b in zip(ROSTER,ROSTER[1:]+ROSTER[:1]):
        start(page,"cpu",a,b)
        page.keyboard.press("Enter")
        page.clock.run_for(950)
        page.evaluate("__game.test.place(0,{meter:100})")
        page.keyboard.press("KeyX")
        page.clock.run_for(100)
        assert snapshot(page)["moveTitle"]["kind"]=="domain",snapshot(page)
        page.clock.run_for(750)
        print(json.dumps({"player":a,"cpu":b,"score":finish(page),"terminalTitle":snapshot(page)["moveTitle"]}),flush=True)
    for flag in ("introDialogue","moveTitles","adaptiveMusic","all"):
        page.goto(URL)
        fixed_clock(page)
        page.evaluate("flag=>{for(const key of Object.keys(Fight.CONFIG.features))if(key===flag||flag==='all')Fight.CONFIG.features[key]=false}",flag)
        page.locator("#cpu-mode").click()
        page.locator("#start-match").click()
        if snapshot(page)["intro"]:
            page.keyboard.press("Enter")
        print(json.dumps({"disabled":flag,"score":finish(page)}),flush=True)
    assert not errors,errors
    start(page,"cpu","pulse","edge")
    page.keyboard.press("Enter")
    page.clock.run_for(1000)
    if not snapshot(page)["audio"]["music"]:
        page.locator("#music-toggle").click()
    page.evaluate("__game.test.setHealth(0,40)")
    page.clock.run_for(1100)
    assert snapshot(page)["audio"]["tense"]
    node_max=0
    for n in range(50):
        page.evaluate("n=>__game.test.setHealth(0,n%2?240:45)",n)
        page.clock.run_for(75)
        node_max=max(node_max,snapshot(page)["audio"]["activeVoices"])
    page.locator("#music-toggle").click()
    page.clock.run_for(600)
    page.wait_for_timeout(700)
    assert not snapshot(page)["audio"]["music"]
    assert node_max<=18,node_max
    assert not errors,errors
    print(json.dumps({"audioTransitions":50,"maxTransientVoices":node_max,"musicOff":True}),flush=True)

    if hasattr(page,"clock") and snapshot(page).get("build")!="intro1":
        start(page,"cpu","pulse","edge")
        page.keyboard.press("Enter")
        page.clock.run_for(950)
        ds=[snapshot(page)["ai"]["d"]]
        for r in range(2):
            page.evaluate("__game.test.setHealth(0,0)")
            page.clock.run_for(1350)
            ds.append(snapshot(page)["ai"]["d"])
            if r==0:
                page.locator("#overlay-actions button").first.click()
                page.clock.run_for(950)
                assert snapshot(page)["ai"]["d"]==-1
        assert ds==[0,-1,-2],ds
        page.locator("#overlay-actions button").first.click()
        assert snapshot(page)["ai"]["d"]==0
        print(json.dumps({"adaptiveLosses":ds,"restart":0}),flush=True)
