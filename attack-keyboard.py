"""Check actual keyboard-driven combo confirms and charged finishers."""
import json
import os
from importlib import import_module
from playwright.sync_api import sync_playwright

game=import_module("movement-keyboard")

def fight(page, fighter, gap=62):
    game.open_match(page,"local",fighter)
    game.position(page,gap)

def player(page):
    return game.state(page)["players"][0]

def tick_until(page, predicate, frames=45):
    for _ in range(frames):
        s=game.state(page)
        if predicate(s):return s
        page.clock.run_for(17)
    raise AssertionError(game.state(page))

def hit(page, move):
    return tick_until(page,lambda s:any(e.get("move")==move and e["type"]=="hit" and e.get("player")==0 for e in s["events"]))

def third(page, fighter, hold=False):
    timing=page.evaluate("id=>(Training.routeFor?.(id)??Fight.CONFIG.lessons.routes[id]).basic",fighter)
    page.keyboard.press("KeyJ")
    page.clock.run_for(round((timing[1]-timing[0])*1000/120))
    page.keyboard.press("KeyJ")
    page.clock.run_for(round((timing[2]-timing[1])*1000/120))
    (page.keyboard.down if hold else page.keyboard.press)("KeyJ")
    return next(e["at"] for e in game.state(page)["events"] if e.get("move")==fighter+"1" and e["type"]=="action")

if __name__=="__main__":
    with sync_playwright() as pw:
        page=pw.chromium.launch().new_page(viewport={"width":1080,"height":720})
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        for fighter in ("pulse","prism","shear","edge"):
            fight(page,fighter)
            first=third(page,fighter)
            strike=hit(page,fighter+"3")
            impact=next(e["at"] for e in strike["events"] if e.get("move")==fighter+"3" and e["type"]=="hit")
            done=tick_until(page,lambda s:s["players"][0].get("action") is None)
            print(json.dumps({"fighter":fighter,"firstToThirdHit":round(impact-first,3),
                              "firstToReady":round(done["now"]-first,3),"damage":round(250-strike["players"][1]["hp"],1)}),flush=True)
        expected="1" if page.evaluate("Fight.CONFIG.features.attackV2===true") else "0"
        if os.getenv("EXPECT_NEW_ATTACK",expected)=="1":
            fight(page,"pulse")
            third(page,"pulse",True)
            tick_until(page,lambda s:s["players"][0].get("charge",0)>=.60)
            page.keyboard.up("KeyJ")
            final=hit(page,"pulse3")
            assert any(e["type"]=="charge-release" and e["tier"]>=2 for e in final["events"])
            fight(page,"prism")
            third(page,"prism",True)
            tick_until(page,lambda s:s["players"][0].get("charge",0)>=.20)
            page.keyboard.down("KeyI")
            page.clock.run_for(34)
            assert player(page).get("action") is None
            page.keyboard.up("KeyJ")
            page.keyboard.up("KeyI")

            fight(page,"shear")
            third(page,"shear",True)
            tick_until(page,lambda s:s["players"][0].get("charge",0)>=.20)
            page.keyboard.press("KeyN")
            tick_until(page,lambda s:s["players"][0]["stun"]>0)
            assert player(page)["charge"]==0
            page.keyboard.up("KeyJ")

            fight(page,"pulse")
            page.evaluate("__game.test.place(1,{x:390,y:0})")
            page.clock.run_for(32)
            page.keyboard.press("KeyJ")
            turned=tick_until(page,lambda s:s["players"][0].get("action")=="pulseTurn")
            assert turned["players"][0]["lockedFacing"]==-1
            page.evaluate("__game.test.place(1,{x:530,y:0})")
            page.clock.run_for(370)
            assert not any(e.get("move")=="pulseTurn" and e["type"]=="hit" for e in game.state(page)["events"])

            fight(page,"pulse",300)
            page.keyboard.press("KeyJ")
            page.clock.run_for(120)
            page.keyboard.down("KeyD")
            page.keyboard.press("KeyJ")
            page.keyboard.up("KeyD")
            s=game.state(page)
            page.clock.run_for(30)
            assert all(e.get("move")!="pulseDirForward" for e in game.state(page)["events"] if e["at"]>=s["now"])

            fight(page,"pulse")
            page.keyboard.down("ShiftRight")
            page.clock.run_for(390)
            page.keyboard.press("KeyJ")
            tick_until(page,lambda s:any(e["type"]=="block" and e.get("move")=="pulse1" for e in s["events"]))
            patch=page.evaluate("!!Fight.CONFIG.features.stanceMoves")
            if patch:page.keyboard.down("KeyQ")
            page.keyboard.down("KeyS")
            page.keyboard.press("KeyJ")
            page.keyboard.up("KeyS")
            if patch:page.keyboard.up("KeyQ")
            tick_until(page,lambda s:s["players"][0].get("action")=="pulseDirDown")
            page.keyboard.up("ShiftRight")
            print(json.dumps({"charge":True,"guardCancel":True,"hitInterrupt":True,"turnFacing":True,
                              "blockCancel":True,"whiffCannotCancel":True}),flush=True)
        assert not errors,errors
