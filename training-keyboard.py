import os
import json
from pathlib import Path
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

URL = os.getenv("GAME_URL", Path("index.html").resolve().as_uri() + "?debug=1")
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1100, "height": 740})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.goto(URL)
    now = datetime.now(timezone.utc)
    page.clock.install(time=now)
    page.clock.pause_at(now + timedelta(seconds=1))
    page.locator("#lesson-mode").click(timeout=1800)
    page.keyboard.press("F3")
    results = []
    expected = {
        "pulse": (12.9, 9, 12.5, 8.3), "prism": (14.5, 10.4, 14.1, 8.8),
        "shear": (13.7, 10.8, 14.1, 8.8), "edge": (15, 11.3, 15, 9.8),
    }
    if page.evaluate("Fight.CONFIG.features.skillV2===true"):
        expected = {
            "pulse": (12.9, 10.6, 13.8, 8.3), "prism": (14.5, 12.1, 15.7, 8.8),
            "shear": (13.7, 12.7, 15.7, 8.8), "edge": (15, 13.2, 16.6, 9.8),
        }
    for fighter in ("pulse", "prism", "shear", "edge"):
        page.locator("#lesson-fighter").select_option(fighter)
        courses = page.locator("#lesson-course option").evaluate_all("options=>options.map(o=>o.value)")
        assert len(courses) == 11, courses
        for course in courses:
            page.locator("#lesson-course").select_option(course)
            page.locator("#lesson-demo").click()
            page.clock.run_for(3800)
            state = page.evaluate("__game.snapshot().lesson")
            assert state["pass"], (fighter, course, state)
            if course in ("basic", "intermediate", "advanced", "flash"):
                i = ("basic", "intermediate", "advanced", "flash").index(course)
                assert (state["hits"], state["flash"], state["damage"]) == (
                    (3, 2, 3, 1)[i], int(course=="flash"), expected[fighter][i]
                ), (fighter, course, state)
            results.append((fighter,course,state["hits"],state["flash"],state["damage"]))
            page.keyboard.press("Escape")
            page.get_by_role("button",name="返回课程",exact=True).click()
    page.locator("#lesson-fighter").select_option("prism")
    page.locator("#lesson-course").select_option("intro")
    page.locator("#lesson-practice").click()
    page.keyboard.down("KeyA")
    page.clock.run_for(55)
    page.keyboard.up("KeyA")
    for delay in (95, 365, 350):
        page.keyboard.press("KeyJ")
        page.clock.run_for(delay)
    assert page.evaluate("__game.snapshot().lesson.pass")
    page.keyboard.press("KeyR")
    page.clock.run_for(30)
    assert page.evaluate("__game.snapshot().lesson.hits") == 0
    page.keyboard.press("Escape")
    page.get_by_role("button",name="返回课程",exact=True).click()
    page.locator("#lesson-course").select_option("guard")
    assert page.locator("#lesson-practice").is_enabled()
    page.locator("#lesson-course").select_option("advanced")
    page.locator("#lesson-slow").check()
    page.locator("#lesson-demo").click()
    page.clock.run_for(900)
    tick = page.evaluate("__game.snapshot().lesson.tick")
    assert 48 <= tick <= 57, tick
    page.keyboard.press("Escape")
    page.clock.run_for(700)
    assert page.evaluate("__game.snapshot().lesson.tick") == tick
    page.keyboard.press("Escape")
    page.clock.run_for(1000)
    assert page.evaluate("__game.snapshot().lesson.pass")
    if os.getenv("TRAINING_CAPTURE"):
        page.screenshot(path=os.environ["TRAINING_CAPTURE"])
    page.locator("#lesson-replay").click()
    assert page.evaluate("__game.snapshot().lesson.tick") < 10
    page.keyboard.press("Escape")
    page.get_by_role("button",name="返回课程",exact=True).click()
    page.locator("#lesson-back").click()
    page.locator("#cpu-mode").click()
    page.locator("#start-match").click()
    page.keyboard.press("Enter")
    page.clock.run_for(1000)
    page.keyboard.press("Escape")
    time = page.evaluate("__game.snapshot().now")
    page.get_by_role("button",name="招式教学",exact=True).click()
    assert page.locator("#lesson-course").is_visible()
    page.locator("#lesson-back").click()
    assert page.evaluate("__game.snapshot().now") == time
    assert not errors,errors
    print(json.dumps({"lessons":results,"practice":"pass","unlock":True,"halfSpeedPause":True,"returnToFight":True},ensure_ascii=True),flush=True)
