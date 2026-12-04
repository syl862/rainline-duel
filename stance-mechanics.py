"""Verify the stance hit, timer, and priority rules in the running browser game."""
import json
from importlib import import_module
from playwright.sync_api import sync_playwright

game=import_module("movement-keyboard")

def setup(page,fighter,gap,charge=0):
    for key in ("KeyW","KeyS","KeyI","ShiftRight","ArrowDown"):
        page.keyboard.up(key)
    game.open_match(page,"local",fighter,"edge")
    game.position(page,gap)
    page.evaluate("""ce=>{__game.test.place(0,{meter:ce});
        const draw=Stage.draw;Stage.draw=(canvas,m,...args)=>{
            window.stanceMatch=m;return draw(canvas,m,...args);
        };
    }""",charge)
    page.clock.run_for(18)

def press(page,direction,key):
    page.keyboard.down(direction)
    page.keyboard.press(key)
    page.keyboard.up(direction)

def events(page,move,kind="hit"):
    return [e for e in game.state(page)["events"] if e["type"]==kind and e.get("move")==move]

def echo_setup(page):
    setup(page,"pulse",45)
    page.keyboard.down("KeyW")
    page.clock.run_for(130)
    page.keyboard.press("KeyU")
    page.clock.run_for(230)
    assert events(page,"pulseAirU"),game.state(page)
    page.keyboard.up("KeyW")

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page()
    errors=[]
    page.on("pageerror", lambda error:errors.append(str(error)))
    page.on("console", lambda msg:errors.append(msg.text) if msg.type=="error" else None)
    echo_setup(page)
    page.clock.run_for(425)
    initial=events(page,"pulseAirU")[-1]
    echo=events(page,"pulseStanceEcho")[-1]
    assert abs(echo["at"]-initial["at"]-.3)<.015,(initial,echo)
    assert abs(echo["damage"]-.6*initial["damage"])<=.051,(initial,echo)

    echo_setup(page)
    page.keyboard.press("Escape")
    page.clock.run_for(800)
    page.keyboard.press("Escape")
    page.clock.run_for(420)
    assert not events(page,"pulseStanceEcho")

    echo_setup(page)
    # Deliver a hit during the pending window without waiting out the stunned opponent.
    page.evaluate("""()=>{const [p,q]=stanceMatch.players;
        q.stun=0;q.x=p.x+40;
    }""")
    page.keyboard.press("KeyN")
    page.clock.run_for(430)
    assert any(e["type"]=="hit" and e.get("player")==1 for e in game.state(page)["events"])
    assert not events(page,"pulseStanceEcho")

    setup(page,"pulse",50)
    press(page,"KeyS","KeyJ")
    page.clock.run_for(228)
    page.keyboard.press("KeyJ")
    page.clock.run_for(100)
    assert events(page,"pulseCrouchJ","black-flash"),game.state(page)
    setup(page,"pulse",45)
    page.keyboard.down("KeyW")
    page.clock.run_for(145)
    page.keyboard.press("KeyJ")
    page.clock.run_for(228)
    page.keyboard.press("KeyJ")
    page.clock.run_for(80)
    assert events(page,"pulseAirJ","black-flash"),game.state(page)
    setup(page,"pulse",50)
    press(page,"KeyS","KeyU")
    page.clock.run_for(210)
    assert events(page,"pulseCrouchU")
    assert not page.evaluate("Boolean(stanceMatch.players[0].status.blackFlash)")

    setup(page,"shear",150)
    page.keyboard.down("ShiftRight")
    page.keyboard.down("ArrowDown")
    press(page,"KeyS","KeyU")
    page.clock.run_for(600)
    defender=game.state(page)["players"][1]
    assert defender["guardMeter"]==68,defender
    assert defender["hp"]==250,defender

    setup(page,"shear",110)
    page.keyboard.down("KeyW")
    page.clock.run_for(200)
    page.keyboard.press("KeyU")
    page.clock.run_for(450)
    assert events(page,"shearAirU","projectile")
    assert events(page,"shearAirU") and events(page,"shearFireSplash"),game.state(page)
    assert not game.state(page)["players"][1].get("wounds",0)
    setup(page,"shear",145)
    page.keyboard.down("KeyW")
    page.clock.run_for(200)
    page.keyboard.press("KeyU")
    page.clock.run_for(450)
    assert not events(page,"shearAirU") and events(page,"shearFireSplash"),game.state(page)

    for fighter,direction,key,move,gap in (
        ("prism","KeyS","KeyJ","prismCrouchJ",50),("edge","KeyS","KeyU","edgeCrouchU",64),
        ("edge","KeyW","KeyU","edgeAirU",80),("edge","KeyS","KeyJ","edgeCrouchJ",115),
    ):
        setup(page,fighter,gap)
        press(page,direction,key)
        page.clock.run_for(370)
        assert events(page,move),game.state(page)

    setup(page,"pulse",250)
    page.keyboard.down("KeyI")
    press(page,"KeyS","KeyJ")
    page.clock.run_for(80)
    assert not events(page,"pulseCrouchJ","action")
    p=game.state(page)["players"][0]
    assert p["guard"] and p["inputLog"][-1]["reason"]=="防御优先"
    page.keyboard.up("KeyI")
    press(page,"KeyS","KeyJ")
    page.clock.run_for(45)
    assert events(page,"pulseCrouchJ","action")
    assert not errors,errors
    print(json.dumps({"echo":True,"pauseCleanup":True,"hitCleanup":True,"blackFlash":True,
                      "guardDrain":32,"fireSplash":True,"stanceHits":True,"guardPriority":True}),flush=True)
