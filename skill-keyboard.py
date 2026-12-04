"""Audit skill input, cast counts, and success through the public game page."""
import json
import os
from collections import Counter
from importlib import import_module
from playwright.sync_api import sync_playwright

game=import_module("movement-keyboard")
ROSTER=("pulse","prism","shear","edge")
CATEGORY={"neutral":"U","up":"↑U","down":"↓U"}
MOVE={"pulseFront","mark","prismMarker","showcaseSlash","enhance"}

def press(page, direction=None, legacy=False):
    if legacy:page.keyboard.down("KeyQ")
    if direction:page.keyboard.down(direction)
    page.keyboard.press("KeyU")
    if direction:page.keyboard.up(direction)
    if legacy:page.keyboard.up("KeyQ")

def skill_casts(events):
    return [e for e in events if e.get("player")==0 and e["type"]=="action" and
            (e.get("category") in CATEGORY.values() or e.get("move") in MOVE)]

def sample(page, fighter):
    game.open_match(page,"cpu",fighter,ROSTER[(ROSTER.index(fighter)+1)%4])
    events={}
    attempts=Counter()
    rejects=Counter()
    first=game.state(page)["now"]
    uses_cost=not page.evaluate("Fight.CONFIG.features.skillV2===true")
    for n in range(40):
        s=game.state(page)
        if s["phase"]!="fight":break
        name=("neutral","down","neutral","up")[n%4]
        before=s["now"]
        attempts[CATEGORY[name]]+=1
        press(page,{"neutral":None,"down":"KeyS","up":"KeyW"}[name])
        page.clock.run_for(425)
        fresh=game.state(page)["events"]
        for e in fresh:
            events[(e["at"],e["type"],e.get("player"),e.get("move"))]=e
        if not skill_casts([e for e in fresh if e["at"]>=before]):
            status=next((e.get("reason") for e in fresh if e.get("player")==0 and e["type"]=="skill-denied" and e["at"]>=before),None)
            p=s["players"][0]
            reason=status or ("cooldown" if p["skillCooldown"]>0 else
                "ce" if uses_cost and p["ce"]<(15 if name=="neutral" else 20) else "state")
            rejects[reason]+=1
    events=list(events.values())
    casts=Counter(e.get("category") or "U" for e in skill_casts(events))
    hit=Counter(e.get("category") for e in events if e.get("player")==0 and
                e["type"]=="damage" and e.get("category") in CATEGORY.values())
    return {"fighter":fighter,"seconds":round(game.state(page)["now"]-first,2),"attempts":dict(attempts),
            "casts":dict(casts),"damageEvents":dict(hit),"denied":dict(rejects)}

def verify_skill_tiers(page):
    game.open_match(page,"local","shear")
    game.position(page,340)
    page.evaluate("__game.test.place(0,{meter:0})")
    press(page)
    page.clock.run_for(55)
    p=game.state(page)["players"][0]
    assert p.get("action")=="showcaseSlash" and p["ce"]==0,p
    assert p["skillCast"]["enhanced"] is False and p["skillCast"]["cost"]==0
    assert 0<p["skillCast"]["aim"]<12
    page.clock.run_for(640)
    press(page)
    page.clock.run_for(190)
    assert game.state(page)["players"][0]["skillNotice"]=="cooldown"
    page.clock.run_for(1280)
    page.evaluate("__game.test.place(0,{meter:50})")
    press(page)
    page.clock.run_for(55)
    p=game.state(page)["players"][0]
    assert p["ce"]==35 and p["skillCast"]["enhanced"] and p["skillCast"]["cost"]==15,p
    game.open_match(page,"local","edge")
    page.evaluate("__game.test.place(0,{meter:0})")
    press(page,"KeyS",legacy=True)
    page.clock.run_for(55)
    assert game.state(page)["players"][0]["action"]=="edgeSkillDown"
    game.open_match(page,"local","prism")
    page.evaluate("__game.test.place(0,{meter:60})")
    press(page,"KeyW",legacy=True)
    page.clock.run_for(55)
    p=game.state(page)["players"][0]
    assert p["action"]=="prismSkillUp" and p["ce"]==40,p
    assert page.locator("#skill-slots-0").is_visible()

    game.open_match(page,"local","shear")
    game.position(page,280)
    page.evaluate("__game.test.place(1,{y:132})")
    press(page)
    page.clock.run_for(55)
    p=game.state(page)["players"][0]
    assert p["skillCast"]["aim"] is None,p

    game.open_match(page,"local","pulse")
    game.position(page,330)
    page.keyboard.press("KeyJ")
    page.clock.run_for(225)
    press(page)
    page.clock.run_for(150)
    s=game.state(page)
    assert s["players"][0]["action"]=="pulseFront",s

def verify_cpu_cooldown(page):
    game.open_match(page,"cpu","pulse","shear")
    events={}
    for n in range(28):
        s=game.state(page)
        if s["phase"]!="fight":break
        if n%2:page.keyboard.press("KeyJ")
        page.clock.run_for(450)
        for e in game.state(page)["events"]:
            if e.get("player")==1 and e["type"]=="skill-cast":
                events[(e["at"],e["move"])]=e
    last=None
    per_move={}
    assert events,"no CPU skills sampled"
    for e in sorted(events.values(),key=lambda e:e["at"]):
        if last is not None:assert e["at"]>=last+.25-.009,e
        assert e["at"]>=per_move.get(e["move"],0)-.009,e
        last=e["at"]
        per_move[e["move"]]=last+e["cooldown"]
    return len(events)

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={"width":1080,"height":720})
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        if os.getenv("SKILL_MATRIX","1")=="1":
            for fighter in ROSTER:print(json.dumps(sample(page,fighter),ensure_ascii=True),flush=True)
        expected="1" if page.evaluate("globalThis.Fight?.CONFIG.features.skillV2===true") else "0"
        if os.getenv("EXPECT_NEW_SKILL",expected)=="1":
            verify_skill_tiers(page)
            casts=verify_cpu_cooldown(page)
            print(json.dumps({"base":True,"enhanced":True,"cooldownFeedback":True,"directional":True,
                              "aimBoundary":True,"buffer":True,"cpuCastsWithinCooldown":casts}),flush=True)
        assert not errors,errors
