"""Exercise stance-input timing through Chromium keyboard events."""
import json
import os
import random
from importlib import import_module
from playwright.sync_api import sync_playwright

game = import_module("movement-keyboard")
TRIALS = int(os.getenv("STANCE_TRIALS", "100"))
COMMANDS = (("KeyS", "KeyJ", "pulseCrouchJ", 80), ("KeyS", "KeyU", "pulseCrouchU", 80),
            ("KeyW", "KeyJ", "pulseAirJ", 120), ("KeyW", "KeyU", "pulseAirU", 120))

def ready(page):
    game.open_match(page, "local", "pulse", "edge")
    page.evaluate("""()=>{const original=Stage.draw;Stage.draw=(canvas,m,...args)=>{
        window.stanceMatch=m;return original(canvas,m,...args);
    };}""")
    page.clock.run_for(25)

def reset(page, stun=0, attribute="stun"):
    page.evaluate("""([delay,attribute])=>{
        stanceMatch.startRound();
        stanceMatch.entrance=0;
        stanceMatch.players[0][attribute]=delay/1000;
        stanceMatch.players[0].x=400;
        stanceMatch.players[1].x=800;
    }""", [stun, attribute])

def last_action(page, since):
    return next((e for e in game.state(page)["events"] if e["at"]>since and
                 e.get("player")==0 and e["type"]=="action"), None)

with sync_playwright() as pw:
    page = pw.chromium.launch().new_page(viewport={"width":860,"height":560})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    ready(page)
    rng = random.Random(731)
    patched = page.evaluate("!!Fight.CONFIG.features.stanceMoves")
    for direction, key, expected, maximum in COMMANDS:
        counts = {}
        for n in range(TRIALS):
            reset(page)
            now = game.state(page)["now"]
            page.keyboard.down(direction)
            page.clock.run_for(rng.randint(0, maximum))
            page.keyboard.press(key)
            page.keyboard.up(direction)
            page.clock.run_for(42)
            action = last_action(page, now)
            actual = action.get("move") if action else None
            counts[str(actual)] = counts.get(str(actual), 0) + 1
        print(json.dumps({"expected":expected,"counts":counts}), flush=True)
        if patched: assert counts.get(expected,0) >= .95*TRIALS
    for attribute in ("stun", "blockstun", "rise"):
        for key, expected in (("KeyJ", "pulseCrouchJ"),("KeyU", "pulseCrouchU")):
            success=0
            for n in range(TRIALS):
                delay=rng.randint(0, 200)
                reset(page,delay,attribute)
                now=game.state(page)["now"]
                page.keyboard.down("KeyS")
                page.keyboard.press(key)
                page.keyboard.up("KeyS")
                page.clock.run_for(delay+26)
                event=last_action(page,now)
                success+=bool(event and event.get("move")==expected and
                              delay/1000-.017<=event["at"]-now<=delay/1000+.025)
            print(json.dumps({"buffer":attribute,"move":expected,"success":success,"trials":TRIALS}),flush=True)
            if patched:assert success>=.95*TRIALS
    for release in (False,True):
        for n in range(TRIALS):
            reset(page)
            if release:
                page.keyboard.press("KeyS")
                page.clock.run_for(103+rng.randint(0,20))
            now=game.state(page)["now"]
            page.keyboard.press("KeyJ")
            page.clock.run_for(42)
            event=last_action(page,now)
            assert event and event["move"]=="pulse1",(n,event)
    if patched:
        for direction,key,expected,maximum in COMMANDS:
            reset(page)
            now=game.state(page)["now"]
            page.keyboard.press(direction)
            page.clock.run_for(maximum-15)
            page.keyboard.press(key)
            page.clock.run_for(35)
            assert last_action(page,now)["move"]==expected,(expected,game.state(page))
        for latest,expected in (("KeyJ","pulseCrouchJ"),("KeyU","pulseCrouchU")):
            reset(page,160)
            now=game.state(page)["now"]
            page.keyboard.down("KeyS")
            page.keyboard.press("KeyU" if latest=="KeyJ" else "KeyJ")
            page.clock.run_for(58)
            page.keyboard.press(latest)
            page.keyboard.up("KeyS")
            page.clock.run_for(130)
            assert last_action(page,now)["move"]==expected
        print(json.dumps({"recentReleasedDirection":True,"latestMixedBuffer":True,"falseCrouch":0,"neutralTrials":2*TRIALS}),flush=True)
    assert not errors,errors
