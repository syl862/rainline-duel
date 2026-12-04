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
    terminal=False
    for round_index in range(2):
        page.clock.run_for(950)
        page.evaluate("()=>{__game.test.place(0,{x:500,y:0});__game.test.place(1,{x:552,y:0});__game.test.setHealth(1,1)}")
        for _ in range(35):
            if snapshot(page)["phase"]!="fight": break
            page.evaluate("()=>{const id=__game.snapshot().players[0].id;__game.test.place(0,{x:500,y:0});__game.test.place(1,{x:id==='pulse'?556:600,y:0})}")
            page.keyboard.press("KeyJ")
            page.clock.run_for(145)
            title=snapshot(page)["moveTitle"]
            terminal=terminal or (title is not None and title["kind"]=="finish")
        page.clock.run_for(1350)
        assert snapshot(page)["wins"][0]==round_index+1,snapshot(page)
        if round_index==0:
            page.locator("#overlay-actions button").first.click()
            assert not snapshot(page)["intro"]
    if page.evaluate("Fight.CONFIG.features.moveTitles"):
        assert terminal, "The final KO did not show its move title"
    return snapshot(page)["wins"]

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={"width":1050,"height":680})
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.on("console",lambda msg:errors.append(msg.text) if msg.type=="error" else None)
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
    start(page,"local","pulse","edge")
    page.keyboard.press("Enter")
    page.clock.run_for(960)
    for chain in range(1,6):
        page.evaluate("()=>{__game.test.place(0,{x:470,y:0});__game.test.place(1,{x:530,y:0})}")
        page.keyboard.down("KeyD")
        page.keyboard.press("KeyJ")
        page.keyboard.up("KeyD")
        page.clock.run_for(235)
        page.keyboard.press("KeyJ")
        page.clock.run_for(72)
        s=snapshot(page)
        assert [e["chain"] for e in s["events"] if e["type"]=="black-flash"][-1]==chain
        assert (s["moveTitle"] is not None)==(chain in (3,5))
        if chain in (3,5):
            assert s["moveTitle"]["kind"]=="flash"
        page.clock.run_for(900)
    print(json.dumps({"blackFlashTitles":[3,5]}),flush=True)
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
    for flag in ("introDialogue","moveTitles","adaptiveMusic","training","jumpV2","attackV2","skillV2","stanceMoves","all"):
        if not page.evaluate("(flag)=>flag==='all'||flag in Fight.CONFIG.features",flag):
            continue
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

    if page.evaluate("Fight.CONFIG.features.guardSystem===true"):
        start(page,"local","pulse","edge")
        page.keyboard.press("Enter")
        page.clock.run_for(950)
        page.evaluate("()=>{__game.test.place(0,{x:500,y:0});__game.test.place(1,{x:552,y:0})}")
        page.keyboard.press("KeyN")
        page.clock.run_for(25)
        page.keyboard.down("KeyI")
        page.clock.run_for(160)
        first=snapshot(page)
        assert any(e["type"]=="perfect-guard" and e["player"]==0 for e in first["events"]),first
        assert first["players"][0]["guardMeter"]==100
        assert first["players"][0]["ce"]==30
        page.clock.run_for(560)
        page.keyboard.press("KeyK")
        page.clock.run_for(175)
        retreat=snapshot(page)
        assert any(e["type"]=="guard-retreat" and e["player"]==0 for e in retreat["events"]),retreat
        assert retreat["players"][0]["guardMeter"]==85
        page.keyboard.up("KeyI")
        assert not errors,errors
        print(json.dumps({"perfectGuard":"pass","retreatMeter":85,"retreatX":retreat["players"][0]["x"]}),flush=True)
    if page.evaluate("Fight.CONFIG.features.guardSystem===true"):
        for flag in ("dynamicDifficulty","guardSystem"):
            page.goto(URL)
            fixed_clock(page)
            page.evaluate("flag=>Fight.CONFIG.features[flag]=false",flag)
            page.locator("#cpu-mode").click()
            page.locator("#start-match").click()
            page.keyboard.press("Enter")
            assert finish(page)==[2,0]
            print(json.dumps({"disabled":flag,"score":[2,0]}),flush=True)
        for mode in ("pressure","hold"):
            start(page,"cpu","prism","edge")
            page.keyboard.press("Enter")
            page.clock.run_for(905)
            page.evaluate("(gap)=>{__game.test.seed(42);__game.test.personality('careful');__game.test.place(0,{x:470,y:0});__game.test.place(1,{x:470+gap,y:0})}",160 if mode=="pressure" else 105)
            events={}
            for _ in range(200):
                s=snapshot(page)
                if s["phase"]!="fight":break
                key="KeyD" if s["players"][0]["x"]<s["players"][1]["x"] else "KeyA"
                if mode=="pressure":
                    page.keyboard.down(key)
                    page.keyboard.press("KeyJ")
                    page.keyboard.up(key)
                else:page.keyboard.down("KeyI")
                page.clock.run_for(100)
                for event in snapshot(page)["events"]:
                    events[(event["at"],event["type"],event.get("player"),event.get("move"))]=event
            page.keyboard.up("KeyI")
            perfect=sum(e["type"]=="perfect-guard" and e["player"]==1 for e in events.values())
            breaks=sum(e["type"]=="guard-break" and e["player"]==0 for e in events.values())
            print(json.dumps({"scenario":mode,"perfectCPU":perfect,"perfectAttempts":snapshot(page)["ai"]["perfectAttempts"],"playerBreaks":breaks}),flush=True)
            assert perfect>=1 if mode=="pressure" else breaks>=1
        assert not errors,errors
