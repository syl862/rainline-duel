"""Sample the shipped jump arc and player-vs-CPU anti-air on the game page."""
import json
import os
from pathlib import Path
from datetime import datetime, timedelta, timezone
from collections import Counter
from playwright.sync_api import sync_playwright

URL=os.getenv("GAME_URL",Path("index.html").resolve().as_uri()+"?debug=1")

def open_match(page, mode, player="pulse", opponent="edge", seed=730):
    page.goto(URL)
    now=datetime.now(timezone.utc)
    page.clock.install(time=now)
    page.clock.pause_at(now+timedelta(seconds=1))
    page.locator(f"#{mode}-mode").click()
    page.locator(f'#player-one-roster [data-fighter="{player}"]').click()
    page.locator(f'#player-two-roster [data-fighter="{opponent}"]').click()
    page.locator("#start-match").click()
    page.keyboard.press("Enter")
    page.clock.run_for(950)
    if mode=="cpu":
        page.evaluate("seed=>{__game.test.seed(seed);__game.test.personality('careful')}",seed)

def state(page):
    return page.evaluate("__game.snapshot()")

def position(page,gap=325):
    page.evaluate("gap=>{__game.test.place(0,{x:460,y:0});__game.test.place(1,{x:460+gap,y:0})}",gap)

def arc(page, release, direction=None, air_key=None):
    open_match(page,"local")
    position(page)
    baseline=state(page)
    if direction:page.keyboard.down(direction)
    page.keyboard.down("KeyW")
    samples=[]
    for t in range(0,950,20):
        if t==release:page.keyboard.up("KeyW")
        if air_key and t==160:page.keyboard.press(air_key)
        page.clock.run_for(20)
        samples.append(state(page))
        if len(samples)>1 and samples[-2]["players"][0]["y"]>0 and samples[-1]["players"][0]["y"]==0:
            break
    page.keyboard.up("KeyW")
    if direction:page.keyboard.up(direction)
    airborne=[s for s in samples if s["players"][0]["y"]>0]
    apex=max(airborne,key=lambda s:s["players"][0]["y"])
    landing=samples[-1]
    p=landing["players"][0]
    return {"airMs":round((landing["now"]-airborne[0]["now"])*1000),
            "apexMs":round((apex["now"]-baseline["now"])*1000),"takeoffByMs":round((airborne[0]["now"]-baseline["now"])*1000),
            "height":round(apex["players"][0]["y"],1),"travel":round(p["x"]-baseline["players"][0]["x"],1),
            "landingRecovery":p.get("landingRemaining",0),
            "airActions":sorted({s["players"][0]["action"] for s in airborne if s["players"][0].get("action")})}

def jump_ins(page):
    totals=Counter()
    for n in range(20):
        open_match(page,"cpu",opponent=("edge","pulse","prism","shear")[n%4],seed=730+n)
        position(page,120+n%4*21)
        s=state(page)
        start=s["now"]
        page.keyboard.down("KeyD")
        page.keyboard.down("KeyW")
        page.clock.run_for(160+n%4*20)
        page.keyboard.press("KeyJ")
        page.clock.run_for(480)
        page.keyboard.up("KeyD")
        page.keyboard.up("KeyW")
        events=[e for e in state(page)["events"] if e["at"]>=start]
        totals["attempts"]+=1
        totals["jumpHit"]+=any(e.get("type")=="hit" and e.get("player")==0 and str(e.get("move","")).endswith(("Air","AirJ")) for e in events)
        totals["antiAir"]+=any(e.get("type")=="hit" and e.get("player")==1 and str(e.get("move","")).endswith(("DirUp","AntiAir","SkillUp")) for e in events)
        totals["antiAttempts"]+=any(e.get("type")=="action" and e.get("player")==1 and str(e.get("move","")).endswith(("DirUp","AntiAir","SkillUp")) for e in events)
    return totals

def verify_controls(page):
    patch=page.evaluate("!!Fight.CONFIG.features.stanceMoves")
    open_match(page,"local")
    position(page)
    page.keyboard.down("KeyW")
    page.clock.run_for(80)
    page.keyboard.press("KeyK")
    page.clock.run_for(200)
    page.keyboard.press("KeyK")
    page.clock.run_for(30)
    assert state(page)["players"][0]["jump"]["dashed"]
    assert sum(e.get("move")=="pulseAirDash" for e in state(page)["events"])==1
    page.keyboard.press("KeyJ")
    page.clock.run_for(30)
    assert state(page)["players"][0]["action"]==("pulseAirJ" if patch else "pulseAir")
    page.keyboard.up("KeyW")
    page.clock.run_for(400)
    page.keyboard.down("KeyW")
    page.clock.run_for(80)
    page.keyboard.press("KeyK")
    page.clock.run_for(60)
    assert sum(e.get("move")=="pulseAirDash" for e in state(page)["events"])==2
    page.keyboard.up("KeyW")

    open_match(page,"local")
    position(page,50)
    page.keyboard.press("Slash")
    page.keyboard.down("KeyW")
    page.clock.run_for(215)
    assert not any(e["type"]=="throw-hold" for e in state(page)["events"])
    page.keyboard.up("KeyW")

    open_match(page,"local")
    position(page)
    page.keyboard.down("KeyW")
    page.clock.run_for(210)
    if patch:page.keyboard.down("KeyQ")
    page.keyboard.down("KeyS")
    page.keyboard.press("KeyJ")
    page.keyboard.up("KeyS")
    if patch:page.keyboard.up("KeyQ")
    page.keyboard.up("KeyW")
    for _ in range(24):
        page.clock.run_for(17)
        s=state(page)
        if s["players"][0]["y"]==0:break
    assert .08<=s["players"][0]["landingRemaining"]<=.121,s["players"][0]
    assert any(e["type"]=="land" and e["diveMiss"] for e in s["events"])

    open_match(page,"local")
    position(page)
    page.keyboard.down("KeyW")
    page.clock.run_for(470)
    while state(page)["players"][0]["y"]>0:
        page.clock.run_for(17)
    s=state(page)
    assert 0<s["players"][0]["landingRemaining"]<=.06
    page.keyboard.press("KeyJ")
    page.clock.run_for(17)
    assert state(page)["players"][0]["action"]=="pulse1"
    page.keyboard.up("KeyW")

    if os.getenv("JUMP_SCREENSHOT"):
        open_match(page,"local","prism")
        position(page,120)
        page.keyboard.press("F3")
        page.keyboard.down("KeyW")
        page.clock.run_for(250)
        page.screenshot(path=os.environ["JUMP_SCREENSHOT"])
        page.keyboard.up("KeyW")

if __name__=="__main__":
    with sync_playwright() as pw:
        page=pw.chromium.launch().new_page(viewport={"width":1050,"height":690})
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.on("console",lambda msg: errors.append(msg.text) if msg.type=="error" else None)
        report={"tap":arc(page,60),"holding":arc(page,800),
                "forward":arc(page,800,"KeyD"),"backward":arc(page,800,"KeyA"),
                "airAttack":arc(page,800,air_key="KeyJ"),"airDash":arc(page,800,air_key="KeyK")}
        print(json.dumps(report),flush=True)
        if os.getenv("JUMP_MATRIX","1")=="1":
            print(json.dumps(jump_ins(page)),flush=True)
        assert not errors,errors
        expected="1" if page.evaluate("Fight.CONFIG.features.jumpV2===true") else "0"
        if os.getenv("EXPECT_NEW_JUMP",expected)=="1":
            assert report["tap"]["airMs"] in range(350,410),report
            assert report["holding"]["airMs"] in range(490,550),report
            assert report["holding"]["height"]>report["tap"]["height"],report
            assert report["holding"]["takeoffByMs"]<=50,report
            assert "pulseAirDash" in report["airDash"]["airActions"],report
            verify_controls(page)
            assert not errors,errors
            print(json.dumps({"airDashLimit":True,"grabImmune":True,"diveMissLock":True,"landingBuffer":True}),flush=True)
