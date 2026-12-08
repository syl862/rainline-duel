"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
require("./combat.js");
require("./cpu.js");

const { Match, config, fighters, moves } = globalThis.Fight;
const keys = text => text.split(" ").filter(Boolean);
const input = (pressed = "", held = "", time) => ({
  pressed: new Set(keys(pressed)),
  held: new Set(keys(held)),
  times: time === undefined ? undefined : { [pressed]: time },
});

function step(match, a = "", heldA = "", b = "", heldB = "") {
  match.step([input(a, heldA), input(b, heldB)]);
  return match.events;
}

function advance(match, count, heldA = "", heldB = "") {
  const events = [];
  for (let i = 0; i < count; i++) events.push(...step(match, "", heldA, "", heldB));
  return events;
}

function pair(a, b, left = 490, right = 539) {
  const match = new Match([a, b]);
  match.players[0].x = left;
  match.players[1].x = right;
  return match;
}

function until(match, type, move, limit = 240) {
  for (let i = 0; i < limit; i++) {
    const found = match.events.find(event => event.type === type && (!move || event.move === move));
    if (found) return found;
    step(match);
  }
  assert.fail("Missing combat event " + type + " " + (move || ""));
}

test("Last Train allows aiming a punch away from the rival and body deflections cause no damage", () => {
  const match = new Match(["pulse", "shear"], { lastTrain: true });
  const [player, rival] = match.players;
  player.x = 610;
  rival.x = 860;
  step(match, "attack", "left");
  advance(match, 18);
  assert.ok(match.relic.vx < 0);
  Object.assign(match.relic, { x: rival.x - 23, y: 32, vx: 550, vy: 0, striker: 0 });
  step(match);
  assert.ok(match.relic.vx < 0);
  assert.equal(rival.hp, rival.maxHP);
});

test("Last Train wave intercepts low balls, high balls pass, and KOs respawn without scoring", () => {
  for (const y of [32, 170]) {
    const match = new Match(["pulse", "shear"], { lastTrain: true });
    step(match, "", "", "skill", "down");
    advance(match, 50);
    Object.assign(match.relic, { y, vy: 0 });
    advance(match, 8);
    assert.equal(match.relic.vx < 0, y === 32);
    Object.assign(match.relic, { x: 550, y: 32, vx: 0, vy: 0 });
    match.players[0].hp = 0;
    advance(match, 200);
    assert.equal(match.phase, "fight");
    assert.equal(match.players[0].hp, match.players[0].maxHP);
    assert.deepEqual(match.wins, [0, 0]);
  }
});

test("all four early-buffered ground strings confirm three hits from their opening reach", () => {
  for (const id of Object.keys(fighters)) {
    const m = pair(id, "edge", 490, 490 + moves[id + "1"].range - 1);
    step(m, "attack");
    step(m, "attack");
    until(m, "action", id + "2", 60);
    step(m, "attack");
    until(m, "hit", id + "3", 85);
    assert.equal(m.players[1].combo, 3, id);
  }
});

test("every full grounded super can follow an early input during a confirmed normal", () => {
  for (const id of Object.keys(fighters)) {
    const m = pair(id, "edge");
    const fighter = m.players[0];
    fighter.meter = config.maxMeter;
    step(m, "attack");
    step(m, "super");
    until(m, "super", id + "Super", 60);
    assert.equal(fighter.action.id, id + "Super");
    assert.equal(fighter.meter, 0);
  }
});

test("every fighter can buffer its ground skill during the opening normal", () => {
  for (const [id, skill] of [["prism", "pull"], ["shear", "diagonal"],
    ["edge", "enhance"], ["pulse", "delayedPunch"]]) {
    const m = pair(id, "edge");
    step(m, "attack");
    step(m, "skill");
    until(m, "action", skill, 60);
    assert.equal(m.players[0].action.id, skill);
  }
});

test("every K dash crosses a grounded defender, including at either wall", () => {
  for (const id of Object.keys(fighters)) {
    for (const direction of [1, -1]) {
      for (const wall of [false, true]) {
        const target = wall ? (direction > 0 ? config.maxX : config.minX) : 550;
        const m = pair(id, "edge", target - direction * 52, target);
        step(m, "dash", direction > 0 ? "right" : "left");
        advance(m, 48);
        const [p, other] = m.players;
        assert((p.x - other.x) * direction >= config.bodyGap - 1e-7, id + " cross");
        assert(p.x >= config.minX && p.x <= config.maxX, id + " bounds");
        if (wall) assert.equal(p.x, target);
        assert.equal(p.facing, -direction);
      }
    }
  }
  const simultaneous = pair("pulse", "shear", 500, 550);
  step(simultaneous, "dash", "right", "dash", "left");
  advance(simultaneous, 48);
  assert(simultaneous.players[0].x > simultaneous.players[1].x);
});

test("a strike timed on the first actionable wake frame misses, and wake attack forfeits protection", () => {
  for (const attackingOnWake of [false, true]) {
    const m = pair("edge", "pulse");
    const [p, attacker] = m.players;
    p.knockdown = config.step;
    step(m);
    while (p.rise > config.step + 1e-7) step(m);
    m.startAction(attacker, "pulse1", -1);
    attacker.action.age = attacker.action.startup - config.step;
    step(m, attackingOnWake ? "attack" : "");
    if (attackingOnWake) {
      assert.equal(p.wakeProtection, 0);
      assert(p.hp < p.maxHP);
    } else {
      assert.equal(p.hp, p.maxHP);
      assert(p.wakeProtection > 0);
      advance(m, 30);
      assert.equal(p.wakeProtection, 0);
      assert(p.hp < p.maxHP || !m.invulnerable(p));
    }
  }
});

test("timeout percentage ties replay a round; first to two wins completes the match", () => {
  const m = new Match(["prism", "pulse"]);
  m.players.forEach(p => { p.hp = p.maxHP / 2; });
  advance(m, Math.round(config.roundTime / config.step));
  assert.equal(m.reason, "timeout-tie");
  assert.deepEqual(m.wins, [0, 0]);
  assert(m.nextRound());
  assert.equal(m.round, 1);
  assert.equal(m.players[0].hp, fighters.prism.hp);
  for (let i = 0; i < 2; i++) {
    m.players[1].hp = 0;
    step(m);
    if (!i) assert(m.nextRound());
  }
  assert.equal(m.phase, "match");
  assert.equal(m.round, 2);
  assert.equal(m.winner, 0);
});

test("same-step lethal trading is a draw", () => {
  const m = pair("pulse", "pulse");
  m.players.forEach(player => { player.hp = 1; });
  step(m, "attack", "", "attack");
  advance(m, 12);
  assert.equal(m.reason, "double-ko");
  assert.deepEqual(m.wins, [0, 0]);
});

test("a timed Black Flash trades on the same step as a lethal ordinary hit", () => {
  const m = pair("pulse", "pulse");
  m.players[0].hp = 1;
  m.players[1].hp = 10;
  step(m, "attack");
  until(m, "hit", "pulse1");
  assert.equal(m.players[1].hp, 2);
  const flashAt = m.players[0].status.blackFlash.since + .125;
  m.pending.push({ type: "test-counter", due: flashAt, source: m.players[1],
    move: { ...moves.pulse1, id: "pulse1", damage: 10, push: 0 }, facing: -1 });
  while (m.now + config.step < flashAt - 1e-9) step(m);
  m.step([input("attack", "", flashAt), input()]);
  const events = m.events;
  assert(events.some(event => event.type === "hit" && event.player === 1 && event.move === "pulse1"));
  assert(events.some(event => event.type === "black-flash" && event.player === 0));
  assert.equal(m.players[0].hp, 0);
  assert.equal(m.players[1].hp, 0);
  assert.equal(m.reason, "double-ko");
});

test("wake-up buffering keeps crouch guard and the direction of a buffered dash", () => {
  const guard = pair("pulse", "edge");
  guard.players[0].knockdown = .025;
  step(guard, "", "down guard");
  while (guard.players[0].knockdown || guard.players[0].rise) step(guard);
  assert(guard.players[0].guarding);
  assert(guard.players[0].crouching);

  const dash = pair("pulse", "edge");
  dash.players[0].knockdown = .025;
  step(dash, "dash", "left");
  while (dash.players[0].knockdown || dash.players[0].rise) step(dash);
  assert.equal(dash.players[0].action.id, "pulseDash");
  assert.equal(dash.players[0].action.facing, -1);
});

test("Black Flash accepts both exact endpoints and rejects timestamps a microsecond outside", () => {
  for (const [delta, expected] of [[.089999, "早了"], [.09, "黑闪"], [.125, "黑闪"], [.16, "黑闪"], [.160001, "晚了"]]) {
    const m = pair("pulse", "edge");
    step(m, "attack");
    until(m, "hit", "pulse1");
    const time = m.players[0].status.blackFlash.since + delta;
    while (m.now + config.step < time - 1e-9) step(m);
    m.step([input("attack", "", time)]);
    assert.equal(m.players[0].status.blackFlashResult, expected);
  }
});

test("Black Flash on a delayed punch replaces its regular secondary impact", () => {
  const m = pair("pulse", "edge");
  step(m, "skill");
  until(m, "hit", "delayedPunch");
  const time = m.players[0].status.blackFlash.since + .125;
  while (m.now + config.step < time - 1e-9) step(m);
  m.step([input("skill", "", time)]);
  assert.equal(m.players[0].status.blackFlashResult, "黑闪");
  assert(m.players[1].knockdown);
  assert(!advance(m, 70).some(event => event.move === "pulseDelayed"));
});

test("standing guard loses to a sweep; crouching guard blocks", () => {
  const low = pair("pulse", "edge");
  step(low, "attack", "down", "", "guard");
  assert(advance(low, 30, "", "guard").some(event => event.type === "hit" && event.move === "pulseLow"));
  assert(low.players[1].knockdown);
  const guard = pair("pulse", "edge");
  step(guard, "attack", "down", "", "guard down");
  assert(advance(guard, 30, "", "guard down").some(event => event.type === "block"));
  assert.equal(guard.players[1].hp, guard.players[1].maxHP);
});

test("Prism can launch, cross up, dive into one bounce, and ground the opponent", () => {
  const m = pair("prism", "edge", 450, 491);
  for (const id of ["prism1", "prism2", "prismLift"]) {
    step(m, "attack", id === "prismLift" ? "right" : "");
    until(m, "hit", id);
    advance(m, 6);
  }
  step(m, "dash");
  advance(m, 27);
  while(m.players[0].action) {
    assert.equal(m.players[0].facing, m.players[0].action.facing);
    step(m);
  }
  assert(m.players[0].x > m.players[1].x);
  assert.equal(m.players[0].facing, -1);
  step(m, "up");
  advance(m, 7);
  step(m, "skill");
  until(m, "hit", "dive");
  until(m, "bounce");
  assert(m.players[1].bounced);
  advance(m, 20);
  step(m, "attack");
  until(m, "hit", "prism1");
  assert(m.players[1].landDown || m.players[1].knockdown);
  assert(!advance(m, 80).some(event => event.type === "bounce"));
});

test("Prism can spend its last partial energy on a parry, then runs through exhaustion", () => {
  const m = pair("prism", "edge");
  m.players[0].energy = 11;
  m.players[0].spentAt = 0;
  step(m, "", "", "attack");
  until(m, "parry");
  assert.equal(m.players[0].energy, 0);
  const events = advance(m, 110);
  assert(events.some(event => event.type === "exhaust"));
  assert(m.players[0].energy > 0);
});

test("spent energy waits 600 ms before recharging at 20 points per second", () => {
  const m = pair("pulse", "edge");
  m.players[0].energy = 30;
  m.players[0].spentAt = m.now;
  step(m, "skill");
  const spentAt = m.players[0].spentAt;
  assert.equal(m.players[0].energy, 14);
  advance(m, 71);
  assert(Math.abs(m.now - spentAt - 71 * config.step) < 1e-8);
  assert.equal(m.players[0].energy, 14);
  advance(m, 1);
  assert.equal(m.players[0].energy, 14);
  advance(m, 1);
  assert(m.players[0].energy > 14);
  advance(m, 60);
  assert(Math.abs(m.players[0].energy - 24) <= 20 * config.step + 1e-8);
});

test("Prism super marks only an actual beam hit and does not recharge its caster's meter", () => {
  for (const guard of ["", "guard"]) {
    const m = pair("prism", "edge", 330, 520);
    m.players[0].meter = 100;
    step(m, "super", "", "", guard);
    const hits = advance(m, 210, "", guard).filter(event => event.type === "hit");
    assert.deepEqual(hits.map(event => event.damage), guard ? [] : [26, 18]);
    assert.equal(m.players[0].meter, 0);
    const expected = config.startingMeter + (guard ? 0 : 44 / m.players[1].maxHP * config.meterOnDamage);
    assert(Math.abs(m.players[1].meter - expected) < 1e-7);
  }
});

test("Shear's diagonal warns from U start and resolves on its fixed axis after 350 ms", () => {
  for (const side of [0, 1]) {
    const m = side === 0 ? pair("shear", "pulse", 300, 495) : pair("pulse", "shear", 605, 800);
    m.step(side === 0 ? [input("skill")] : [input(), input("skill")]);
    const warning = m.effects.find(effect => effect.type === "diagonal");
    const launched = m.now;
    const target = m.players[1 - side];
    assert(Math.abs(warning.x + (warning.x2-warning.x)*53/warning.y2-target.x) < 1e-8);
    assert.equal(Math.sign(warning.x - warning.x2), side === 0 ? 1 : -1);
    assert(!advance(m, 41).some(event => event.type === "hit"));
    const hit = until(m, "hit", "diagonal");
    const strike = m.effects.find(effect => effect.type === "diagonal-hit");
    assert.equal(hit.target, 1 - side);
    assert(Math.abs(m.now - launched - .35) < 1e-8);
    assert.deepEqual([strike.x, strike.y, strike.x2, strike.y2], [warning.x, warning.y, warning.x2, warning.y2]);
  }
});

test("Shear wave can be guarded or jumped, and its advanced string adds an aerial follow-up", () => {
  const block = pair("shear", "pulse", config.minX, config.maxX);
  step(block, "skill", "down", "", "guard");
  assert(advance(block, 90, "", "guard").some(event => event.type === "block" && event.move === "wave"));
  const jump = pair("shear", "pulse", 330, 505);
  step(jump, "skill", "down");
  const warning = jump.effects.find(effect => effect.type === "horizontal-warning");
  assert.deepEqual([warning.x, warning.x2], [0, config.width]);
  advance(jump, 14);
  step(jump, "", "", "up");
  advance(jump, 80);
  assert.equal(jump.players[1].hp, jump.players[1].maxHP);
  const branch = pair("shear", "edge", 450, 490);
  for (const [id, direction] of [["shear1", ""], ["shear2", ""], ["shearBranch", "right"], ["shear4", ""], ["shear5", ""]]) {
    step(branch, "attack", direction);
    until(branch, "hit", id);
    advance(branch, 6);
  }
  until(branch, "hit", "shearFollowup");
  const damage = branch.players[1].maxHP - branch.players[1].hp;
  assert(damage >= 40 && damage <= 47);
});

test("Shrine pulses are separately blockable and the finisher requires a second super input", () => {
  const m = pair("shear", "pulse", 320, 500);
  m.players[0].meter = 100;
  step(m, "super");
  assert.equal(advance(m, 211, "", "guard").filter(e => e.type === "block" && e.move === "shrinePulse").length, 2);
  assert.equal(m.players[0].status.fieldPulses, 2);
  assert.equal(m.players[1].hp, m.players[1].maxHP);
  assert(!advance(m, 12).some(e => e.move === "shrineFinish"));
  step(m, "super", "", "", "guard");
  assert(advance(m, 50, "", "guard").some(e => e.type === "block" && e.move === "shrineFinish"));
  assert.equal(m.players[0].meter, 0);
});

test("the Shrine stays anchored and opponents outside its marked radius avoid both pulses", () => {
  const m = pair("shear", "pulse", 320, 770);
  m.players[0].meter = 100;
  step(m, "super");
  advance(m, 93);
  const [caster, target] = m.players;
  assert.equal(caster.status.fieldCenter, 320);
  caster.x = 720;
  advance(m, 123);
  assert.equal(target.hp, target.maxHP);
  assert.equal(caster.status.fieldPulses, 2);
});

test("Shear field survives a light hit but an ordinary floor attack ends it", () => {
  const light = pair("shear", "pulse");
  light.players[0].status.field = 5;
  step(light, "", "", "attack");
  until(light, "hit", "pulse1");
  assert(light.players[0].status.field > 0);
  const floor = pair("shear", "pulse");
  floor.players[0].status.field = 5;
  step(floor, "", "", "attack", "down");
  until(floor, "hit", "pulseLow");
  assert.equal(floor.players[0].status.field, 0);
  const expired = pair("shear", "pulse", 300, 495);
  expired.players[0].status.field = .09;
  step(expired, "skill");
  until(expired, "hit", "diagonal");
  assert.equal(expired.players[0].status.fieldPulses, 0);
});

test("Edge accepts a directional draw chord within tolerance and consumes a marked echo", () => {
  const chord = pair("edge", "pulse", 490, 590);
  step(chord, "attack", "right");
  advance(chord, 7);
  step(chord, "dash", "right");
  assert.equal(chord.players[0].action.id, "drawFront");
  const echo = pair("edge", "pulse", 490, 565);
  step(echo, "skill");
  advance(echo, 130);
  step(echo, "attack");
  until(echo, "hit", "edge1");
  assert(echo.players[1].status.mark);
  step(echo, "skill");
  until(echo, "hit", "echo");
  assert.equal(echo.players[0].status.upgrade, 0);
});

test("Edge summon startup can be intercepted; command grab beats guard and needs a follow-up", () => {
  function summoned() {
    const m = pair("edge", "pulse", 490, 543);
    m.players[0].meter = 100;
    step(m, "super");
    advance(m, 90);
    return m;
  }
  const interrupted = summoned();
  const attacker = interrupted.players[1];
  interrupted.players[0].status.summon.x = attacker.x - 50;
  interrupted.startSummonAction(interrupted.players[0], interrupted.players[0].status.summon, attacker, "summonSwipe");
  step(interrupted, "", "", "attack");
  const events = advance(interrupted, 65);
  assert(events.some(event => event.type === "summon-interrupt"));
  assert(!events.some(event => event.type === "hit" && event.move === "summonSwipe"));
  assert.equal(interrupted.players[0].status.summon.charges, 2);
  const grab = summoned();
  step(grab, "super skill", "", "", "guard");
  assert(advance(grab, 49, "", "guard").some(event => event.type === "hit" && event.move === "summonGrab"));
  assert(grab.players[1].grabbed);
  step(grab, "attack");
  until(grab, "hit", "edge1");
  assert(grab.players[1].knockdown);
  grab.players[1].hp = 0;
  step(grab);
  assert.equal(grab.players[0].status.summon, null);
  assert.equal(grab.projectiles.length, 0);
  assert(grab.nextRound());
  assert.equal(grab.players[0].status.summon, null);
});

test("Pulse armor takes damage from an ordinary hit without taking its stun", () => {
  const m = pair("pulse", "edge");
  m.players[0].meter = 100;
  step(m, "super");
  advance(m, 83);
  assert(m.players[0].status.armor);
  step(m, "", "down", "attack");
  until(m, "hit", "edge1");
  assert.equal(m.players[0].stun, 0);
  assert(m.players[0].hp < m.players[0].maxHP);
});

test("each fighter exposes a neutral, advancing, low, aerial, and dash command", () => {
  for (const id of Object.keys(fighters)) {
    const cases = [
      ["attack", "", id + "1"],
      ["attack", "right", id + "Front"],
      ["attack", "down", id + "Low"],
      ["attack", "", id + "Air"],
      ["dash", "", id + "Dash"],
    ];
    for (const [key, held, expected] of cases) {
      const m = pair(id, id, 490, 690);
      if (expected.endsWith("Air")) {
        step(m, "up");
        advance(m, 3);
      }
      const events = step(m, key, held).concat(advance(m, 13, held));
      assert(events.some(event => event.type === "action" && event.move === expected), expected);
    }
  }
});

test("fixed-step mixed controls maintain finite state for all sixteen pairings", () => {
  for (const first of Object.keys(fighters)) {
    for (const second of Object.keys(fighters)) {
      const m = new Match([first, second]);
      let state = 0x8e124c6a;
      const random = () => ((state = Math.imul(1664525, state) + 1013904223 | 0) >>> 0) / 4294967296;
      const names = ["left", "right", "up", "down", "guard", "attack", "skill", "dash", "super"];
      for (let i = 0; i < 1000; i++) {
        m.step([0, 1].map(() => ({
          held: new Set(names.filter(() => random() < .15)),
          pressed: new Set(names.filter(() => random() < .04)),
        })));
        for (const p of m.players) assert([p.x, p.y, p.hp, p.energy, p.meter].every(Number.isFinite));
        if (m.phase === "round") m.nextRound();
      }
    }
  }
});

test("all four cinematic supers freeze the round and release exactly once before control resumes", () => {
  const choices = [
    ["prism", .65, p => null],
    ["shear", .75, p => p.status.field],
    ["edge", .55, p => p.status.summon],
    ["pulse", .45, p => p.status.armor],
  ];
  for (const [id, duration, status] of choices) {
    const m = pair(id, "shear", 490, 740);
    const [p, opponent] = m.players;
    m.startAction(opponent, "violetOrb", -1);
    advance(m, 17);
    const incoming = m.projectiles[0];
    assert(incoming, id);
    p.meter = 100;
    step(m, "super", "", "attack");
    assert.equal(m.cutIn.duration, duration);
    assert(m.invulnerable(p));
    assert.equal(p.meter, 0);
    const snapshot = [m.now, m.time, incoming.x, incoming.life, p.hp, opponent.action.age];
    const events = [];
    const frames = Math.round(duration / config.step);
    for (let i = 0; i < frames; i++) events.push(...step(m, "skill", "right", "dash", "left"));
    assert.deepEqual([m.now, m.time, incoming.x, incoming.life, p.hp, opponent.action.age], snapshot);
    assert.equal(m.cutIn, null);
    assert.equal(p.action, null);
    assert(!p.buffer.has("skill"));
    assert.equal(events.filter(e => e.type === "super-release").length, 1);
    if (id === "prism") assert.equal(m.projectiles.filter(q => q.type === "beam").length, 1);
    else assert(status(p));
    step(m, "", "left");
    assert(m.now > snapshot[0]);
  }
});

test("supers accepted on the same simulation step share the cut-in and both resolve", () => {
  const m = pair("edge", "pulse");
  m.players.forEach(p => { p.meter = 100; });
  step(m, "super", "", "super");
  assert.deepEqual(m.cutIn.entries.map(e => e.player), [0, 1]);
  assert.equal(m.cutIn.duration, .55);
  assert(!m.players[0].status.summon && !m.players[1].status.armor);
  const events = advance(m, 66);
  assert.equal(events.filter(e => e.type === "super-release").length, 2);
  assert(m.players[0].status.summon && m.players[1].status.armor);
  assert.equal(m.cutIn, null);
});

test("normal throws beat both guards, allow a timed tech, and give the defender space", () => {
  for (const id of Object.keys(fighters)) {
    for (const guard of ["guard", "guard down"]) {
      const match = pair(id, "pulse");
      step(match, "grab");
      const events = advance(match, 70, "", guard);
      assert(events.some(event => event.type === "hit" && event.move === id + "Throw"), id);
      assert(match.players[1].hp < match.players[1].maxHP);
      assert(match.players[1].x - match.players[0].x > 100);
    }
    const match = pair(id, "pulse");
    step(match, "grab");
    until(match, "throw-hold");
    advance(match, 12);
    assert(step(match, "", "", "grab").some(event => event.type === "throw-tech"));
    assert.equal(match.players[1].hp, match.players[1].maxHP);
  }
});

test("back skill uses the correct direction on either side and clips an airborne opponent", () => {
  for (const id of Object.keys(fighters)) {
    for (const [x, opponentX, back] of [[490, 544, "left"], [544, 490, "right"]]) {
      const match = pair(id, "pulse", x, opponentX);
      Object.assign(match.players[1], { y: 76, vy: 80 });
      step(match, "skill", back);
      assert.equal(match.players[0].action?.id, id + "AntiAir");
      until(match, "hit", id + "AntiAir");
      assert(match.players[1].vy > 0);
    }
  }
});

test("air down-attack bounces once, then one grounded follow-up knocks down", () => {
  for (const id of Object.keys(fighters)) {
    const match = pair(id, "pulse");
    const [player, opponent] = match.players;
    Object.assign(player, { y: 34, vy: -90 });
    step(match, "attack", "down");
    until(match, "hit", id + "Slam");
    until(match, "bounce");
    assert(opponent.bounced && !opponent.knockdown);
    while (player.action) step(match);
    const expected = id + "1";
    step(match, "attack");
    until(match, "hit", expected);
    const rest = advance(match, 40);
    assert(opponent.knockdown > 0);
    assert(!rest.some(event => event.type === "bounce"));
  }
});

test("a second slam in the same juggle knocks down instead of bouncing again", () => {
  const match = pair("pulse", "edge");
  const [player, opponent] = match.players;
  opponent.bounced = true;
  opponent.stun = .42;
  Object.assign(player, { y: 34, vy: -90 });
  step(match, "attack", "down");
  until(match, "hit", "pulseSlam");
  assert(!opponent.landBounce);
  assert(opponent.knockdown > 0 || opponent.landDown > 0);
});

test("Rika follows the opponent, waits for an attack and swipes automatically", () => {
  const match = pair("edge", "pulse", 390, 700);
  const [owner, opponent] = match.players;
  match.activateStatus(owner, { status: "summon", duration: 8 });
  const ally = owner.status.summon;
  advance(match, 84);
  assert(Math.abs(ally.x-(opponent.x-config.summonSpacing))<1);
  assert.equal(ally.charges, 3);
  opponent.x = 485;
  advance(match, 65);
  assert(Math.abs(ally.x-(opponent.x-config.summonSpacing))<1);
  match.startAction(owner, "edge3");
  until(match, "action", "summonSwipe");
  until(match, "hit", "summonSwipe");
  assert(opponent.y>0);
  assert.equal(ally.charges,2);
});

test("Rika's hold chord consumes the skill key and neither key alone calls it", () => {
  const match = pair("edge", "pulse");
  const [owner] = match.players;
  match.activateStatus(owner, { status: "summon", duration: 8 });
  step(match, "super");
  assert.equal(owner.status.summon.action, null);
  advance(match, 50);
  step(match, "skill", "super");
  assert.equal(owner.action,null);
  assert.equal(owner.status.summon.action?.id,"summonGrab");

  const reverse = pair("edge", "pulse");
  const [player] = reverse.players;
  reverse.activateStatus(player, { status: "summon", duration: 8 });
  step(reverse, "skill", "skill");
  assert.equal(player.action,null);
  advance(reverse,4,"skill");
  step(reverse, "super", "skill");
  assert.equal(player.status.summon.action?.id,"summonGrab");
});

test("the diagonal warning starts on an airborne target and remains dodgeable", () => {
  const match=pair("shear","pulse",300,790);
  const target=match.players[1];
  target.y=83;
  step(match,"skill");
  const line=match.pending.find(e=>e.type==="line").line;
  assert(match.lineHits(line,target));
  target.x=990;
  assert(!advance(match,65).some(e=>e.type==="hit"&&e.move==="diagonal"));
  assert.equal(target.hp,target.maxHP);
});

test("normal CPU can choose the new throw, anti-air and assist actions using the correct origin", () => {
  require("./cpu.js");
  function decision(match, setup, roll = .19) {
    const cpu = new globalThis.CPU("normal");
    cpu.read(match);
    setup(match.players[1], match.players[0]);
    match.now += .30;
    cpu.random = () => roll;
    return cpu.read(match);
  }
  let command = decision(pair("pulse", "prism"), (_cpu, target) => { target.guarding = true; });
  assert(command.pressed.has("grab"));
  command = decision(pair("pulse", "prism"), (_cpu, target) => { target.y = 60; });
  assert(command.pressed.has("skill") && command.held.has("right"));
  const match = pair("pulse", "edge");
  command = decision(match, (cpu, target) => {
    match.activateStatus(cpu, { status: "summon", duration: 8 });
    cpu.status.summon.x = target.x + 25;
    cpu.x = 850;
  });
  assert(command.pressed.has("super") && command.pressed.has("skill"));
  assert(!command.held.has("down"));
});

test("crouch skills launch distinct projectiles, and Blue pulls without crossing the caster", () => {
  for (const [id, move] of [["prism", "blueOrb"], ["edge", "violetOrb"]]) {
    const match = pair(id, "pulse", 300, 490);
    step(match, "skill", "down");
    until(match, "projectile", move);
    until(match, "hit", move);
    const target = match.players[1];
    assert(target.hp < target.maxHP);
    assert.equal(target.x, move === "blueOrb" ? 444 : 502);
    const guarded = pair(id, "pulse", 300, 490);
    step(guarded, "skill", "down", "", "guard");
    assert(advance(guarded, 160, "", "guard").some(e => e.type === "block" && e.move === move));
    assert.equal(guarded.players[1].x, 519);
  }
});

test("a long combo ends in protected knockdown even when another hit lands on the same step", () => {
  const match = pair("pulse", "edge");
  const [source, target] = match.players;
  target.combo = 6;
  target.pressureHits = 6;
  target.pressureFree = 0;
  target.pressureStartedAt = 0;
  target.stun = .4;
  match.now = config.comboLimit;
  const move = { ...moves.pulse1, id: "pulse1" };
  const first = { source, target, move, facing: 1 };
  const followup = { ...first };
  match.prepareImpact(first);
  match.prepareImpact(followup);
  const hp = target.hp;
  match.applyImpact(first);
  const afterFirst = target.hp;
  match.applyImpact(followup);
  assert(afterFirst < hp);
  assert.equal(target.hp, afterFirst);
  assert(target.knockdown > 0 && match.invulnerable(target));
  while (!target.wakeProtection) step(match);
  assert.equal(target.wakeProtection, config.comboWakeGrace);
  step(match, "", "", "attack");
  assert.equal(target.wakeProtection, 0);
});

test("horizontal slash guard stays in place and a forward jump creates a punish", () => {
  const guarded = pair("shear", "pulse", 400, 620);
  step(guarded, "skill", "down");
  assert(advance(guarded, 75, "", "guard").some(e => e.type === "block" && e.move === "wave"));
  assert.equal(guarded.players[1].x, 620);

  const jump = pair("shear", "pulse", 400, 620);
  step(jump, "skill", "down");
  advance(jump, 14);
  step(jump, "", "", "up", "left");
  while (jump.players[1].y > 0) step(jump, "", "", "", "left");
  const [shear, pulse] = jump.players;
  assert.equal(pulse.hp, pulse.maxHP);
  assert.equal(shear.action?.phase, "recovery");
  step(jump, "", "", "attack");
  until(jump, "hit", "pulse1");
  assert(shear.hp < shear.maxHP);
});

test("combo splash waits for ground contact and wake ripple has a bounded gameplay signal", () => {
  const match = pair("pulse", "edge");
  const [source, target] = match.players;
  target.combo = 6;
  target.pressureHits = 6;
  target.pressureFree = 0;
  target.pressureStartedAt = 0;
  target.y = 85;
  match.now = config.comboLimit;
  assert(match.endLongCombo(source, target, 1));
  assert(!match.effects.some(e => e.type === "combo-fall"));
  while (target.y > 0) step(match);
  const splash = match.effects.find(e => e.type === "combo-fall");
  assert.equal(splash.y, 4);
  assert(target.knockdown > 0 && !target.comboRecovering);
  while (!target.wakeProtection) step(match);
  assert(target.comboRecovering);
  step(match, "", "", "dash");
  assert.equal(target.wakeProtection, 0);
});

test("Gojo links palm, kick and push from the first strike's maximum range", () => {
  const m = pair("prism", "pulse", 350, 500);
  for (const id of ["prism1", "prism2", "prism3"]) {
    step(m, "attack");
    until(m, "hit", id);
    advance(m, 8);
  }
  assert.equal(m.players[1].x-m.players[0].x, 150 + moves.prism1.push + moves.prism3.push - 23);
});

test("Sukuna's fast second slash connects during stun and his delayed slash can be guarded", () => {
  for (const [frames, move, type] of [[7, "shear2", "hit"], [30, "shearLate", "block"]]) {
    const m = pair("shear", "pulse", 350, 470);
    step(m, "attack");
    until(m, "hit", "shear1");
    advance(m, frames, "", "guard");
    step(m, "attack", "", "", "guard");
    assert(advance(m, 87, "", "guard").some(e => e.type === type && e.move === move));
  }
});

test("Sukuna gains a counter bonus for horizontal slash and a punish bonus for Cleave", () => {
  for (const [id, phase, key, held, damage] of [
    ["wave", "startup", "skill", "down", 18],
    ["cleave", "recovery", "skill", "right", 23]
  ]) {
    const m = pair("shear", "pulse");
    step(m, key, held);
    advance(m, id === "wave" ? 52 : 14);
    const target = m.players[1];
    m.startAction(target, "pulse1");
    if (phase === "recovery") target.action.age = target.action.startup + target.action.active;
    assert(advance(m, 8).some(e => e.type === "counter-cut" && e.move === id));
    assert.equal(target.lastDamage, damage);
  }
});

test("Gojo's planted front palm covers 160 pixels from its starting point", () => {
  const match = pair("prism", "pulse", 390, 550);
  step(match, "attack", "right");
  until(match, "hit", "prismFront");
  const [gojo, target] = match.players;
  assert(Math.abs(gojo.x - (390 + moves.prismFront.startup * moves.prismFront.stride)) < 1e-8);
  assert.equal(target.lastDamage, moves.prismFront.damage);
});

test("Gojo and Sukuna stop their planted steps before crossing a cornered rival", () => {
  for (const [id, attack] of [["prism", "prismFront"], ["shear", "shear3"]]) {
    for (const direction of [-1, 1]) {
      const wall = direction === 1 ? config.maxX : config.minX;
      const room = config.bodyGap + 15;
      const match = pair(id, "pulse", wall - direction * room, wall);
      const [player, target] = match.players;
      match.startAction(player, attack, direction);
      for (let frame = 0; frame < 26; frame++) {
        step(match);
        assert((target.x - player.x) * direction >= config.bodyGap + 12 - 1e-8);
      }
      assert.equal(target.x, wall);
    }
  }
});

test("mashing Gojo's palms near a wall cannot reset combo compensation through tiny gaps", () => {
  for (const cadence of [12, 23, 38]) {
    const match = pair("prism", "pulse", 800, 923);
    const target = match.players[1];
    let fell = false, woke = false, hits = 0;
    for (let frame = 0; frame < 650 && !woke; frame++) {
      const events = step(match, frame % cadence === 0 ? "attack" : "", "", "", fell ? "guard" : "");
      hits += events.filter(e => e.type === "hit").length;
      fell ||= events.some(e => e.type === "combo-fall");
      woke = target.comboRecovering && target.wakeProtection > 0 && target.guarding;
    }
    assert(fell && woke, "missing protected recovery at cadence " + cadence);
    assert(hits <= config.pressureHitLimit);
  }
});

test("a real neutral gap resets pressure hits", () => {
  const match = pair("pulse", "edge");
  step(match, "attack");
  until(match, "hit", "pulse1");
  assert.equal(match.players[1].pressureHits, 1);
  advance(match, 75);
  assert.equal(match.players[1].pressureHits, 0);
});

test("holding guard after Gojo's third palm blocks the next opening palm", () => {
  const match = pair("prism", "pulse", 800, 923);
  for (const id of ["prism1", "prism2", "prism3"]) {
    step(match, "attack");
    until(match, "hit", id);
    advance(match, 6);
  }
  let blocked = false;
  for (let frame = 0; frame < 120 && !blocked; frame++) {
    blocked = step(match, frame % 12 === 0 ? "attack" : "", "", "", "guard")
      .some(e => e.type === "block" && e.move === "prism1");
  }
  assert(blocked);
});

test("blocking three identical openers creates a real punish for every fighter", () => {
  for (const id of Object.keys(fighters)) {
    const m = pair(id, "pulse", 985, 1035);
    step(m, "attack", "", "", "guard");
    advance(m, 65, "", "guard");
    assert.equal(m.players[1].guardRead.move, id + "1");
    m.players[0].x=985; m.players[1].x=1035;
    step(m,"attack","","","guard");
    advance(m,65,"","guard");
    assert.equal(m.players[1].guardRead.count,2);
    m.players[0].x=985; m.players[1].x=1035;
    step(m, "attack", "", "", "guard");
    for(let i=0;i<30&&!m.players[1].readSuccessUntil;i++) step(m,"","","","guard");
    assert.ok(m.players[0].stun > .25, id);
    step(m,"","","attack");
    assert.ok(advance(m,25).some(e=>e.type==="hit"&&e.player===1), id);
  }
});

test("a midfield opening punch cannot coast into an empty goal", () => {
  const m = new Match(["pulse","shear"], {lastTrain:true});
  m.players[1].x=100;
  m.strikeRelic(m.players[0],1,610,235);
  advance(m,600);
  assert.equal(m.phase,"fight");
  assert.ok(m.relic.x>750 && m.relic.x<1032);
});

test("showcase CE tap settles once and long press cannot start disabled reverse healing", () => {
  const m = new Match(["pulse", "shear"], {showcase:true});
  m.entrance = 0;
  const [p,q] = m.players;
  assert.equal(Fight.CONFIG.features.reverseTechnique,false);
  step(m,"ce","ce");
  step(m);
  assert.equal(p.hp,225);
  assert.equal(p.meter,45);
  const events=advance(m,120,"ce");
  assert.equal(p.reverse,null);
  assert.equal(p.hp,225);
  assert.equal(p.meter,45);
  assert(!events.some(e=>e.type==="reverse-start"||e.type==="reverse-heal"||e.type==="gamble"));
  step(m);
  assert.equal(p.hp,225);
  assert.equal(p.meter,45);
  m.damage(q,p,moves.shear1,10);
  assert.equal(p.reverse,null);
  assert.equal(p.stun,0);
  assert.equal(p.meter,49);
  advance(m,300);
  assert.equal(p.hp,220);
  assert.equal(p.meter,49);
});

test("showcase domain freezes the fight and environment and cannot be used twice", () => {
  for (const id of Object.keys(fighters)) {
    const m = new Match([id,"shear"], {showcase:true});
    m.entrance = 0;
    const p=m.players[0];
    p.meter=100;
    step(m,"super");
    assert.equal(p.meter,0);
    assert.ok(m.cutIn);
    const clock=m.now, age=m.env.age;
    advance(m,40);
    assert.equal(m.now,clock);
    advance(m,45);
    assert.ok(p.domain);
    assert.equal(m.env.age,age);
    advance(m,780);
    assert.equal(p.domain,null);
    p.meter=100;
    step(m,"super");
    assert.equal(m.cutIn,null);
  }
});

test("showcase matches between CPU fighters finish without nonfinite state", () => {
  for (const id of Object.keys(fighters)) {
    const m = new Match([id,"shear"], {showcase:true,roundsToWin:1});
    const a = new CPU(), b = new CPU();
    for(let i=0;i<9300&&m.phase==="fight";i++){
      m.step(m.entrance||m.cutIn?[]:[a.read(m,0), b.read(m,1)]);
      assert.ok(m.players.every(p=>[p.x,p.hp,p.meter].every(Number.isFinite)));
    }
    assert.notEqual(m.phase,"fight");
  }
});

test("direction regression: every melee and grab rejects a target behind the locked facing", () => {
  const match = new Match(["pulse", "edge"]);
  for (const [id, move] of Object.entries(moves)) {
    if (!move.damage || !move.range || move.projectile || move.line) continue;
    assert.equal(match.inRange(500, 0, 1, move, { x: 490, y: 0 }), false, id);
    assert.equal(match.inRange(500, 0, 1, move, { x: 510, y: 0 }), true, id);
  }
});

test("direction regression: crossing sides during startup preserves displayed facing", () => {
  const match = pair("pulse", "shear", 500, 570);
  const [a, b] = match.players;
  step(match, "attack");
  b.x = 450;
  step(match);
  assert.equal(a.facing, a.action.facing);
});

test("CPU regression: each personality attacks a stationary target inside its range", () => {
  for(const personality of ["aggressive","careful","punish"]) {
    const match = new Match(["pulse","edge"], {showcase:true});
    match.entrance = 0;
    match.players[0].x=600;
    match.players[1].x=652;
    const cpu=new CPU();
    cpu.personality=personality;
    let attacks=0;
    for(let i=0;i<240;i++){
      match.step([input(),cpu.read(match)]);
      attacks+=match.events.filter(e=>e.type==="action"&&e.player===1).length;
    }
    assert.ok(match.players[0].hp < match.players[0].maxHP, personality + ": " + attacks + " actions, player took no damage");
  }
});

test("showcase max HP is scaled without increasing CE capacity or attack damage", () => {
  const m=new Match(["pulse","edge"], {showcase:true});
  assert.equal(m.players[0].maxHP,250);
  m.damage(m.players[0],m.players[1],moves.pulse1,10);
  assert.equal(m.players[1].hp,245);
  m.resources.gain(m.players[0],1000);
  assert.equal(m.players[0].meter,100);
});

test("KO simulation advances by scaled dt and releases timeScale", () => {
  const m = new Match(["pulse","edge"], {showcase:true});
  m.entrance=0;
  m.hitstop=.08;
  m.finishRound(0,"ko");
  const now=m.now;
  advance(m,12);
  assert.ok(Math.abs(m.now-now - 12*config.step*.3)<1e-8);
  assert.equal(m.wins[0],1);
  advance(m,40);
  assert.equal(m.timing.timeScale,1);
});

test("disabled reverse ignores a long CE input even with insufficient meter", () => {
  const m = new Match(["pulse","edge"], {showcase:true});
  m.entrance=0;
  const p=m.players[0];
  const events=advance(m,45,"ce");
  assert(!events.some(e=>e.type==="ce-denied"||e.type==="reverse-start"||e.type==="reverse-heal"||e.type==="gamble"));
  step(m);
  assert.equal(p.hp,p.maxHP);
  assert.equal(p.meter,Fight.CONFIG.initialCE);
  assert.equal(p.reverse,null);
});

test("Kanpo requires uninterrupted repeats and an interrupted sequence cannot stagger", () => {
  const m=new Match(["pulse","edge"],{showcase:true});
  const [source,target]=m.players;
  const block=id=>{
    const move={...moves[id],id};
    m.applyImpact({source,target,move,action:{inputKey:id==="pulse1"?"attack":"skill"},facing:1,result:"block"});
  };
  for(const id of ["pulse1","cleave","pulse1","pulse1"]) block(id);
  assert.equal(source.stun,0);
  assert.equal(target.guardRead.count,2);
  block("pulse1");
  assert.equal(source.stun,Fight.CONFIG.guardRead.stagger);
  assert.equal(target.guardRead,null);
  advance(m,160);
  assert.equal(source.stun,0);
});

test("CPU varies a repeated low and acts again after a Kanpo stagger", () => {
  const m=new Match(["pulse","edge"],{showcase:true});
  m.entrance=0;
  const [p,c]=m.players;
  p.x=500;c.x=555;
  const cpu=new CPU();
  p.guardRead={move:"edgeLow",count:2,until:2.4};
  const alternate=cpu.read(m);
  assert.ok(alternate.pressed.has("attack"));
  assert.equal(alternate.held.has("down"),false);
  const move={...moves.edgeLow,id:"edgeLow"};
  m.applyImpact({source:c,target:p,move,action:{inputKey:"attack"},facing:-1,result:"block"});
  assert.equal(c.stun,Fight.CONFIG.guardRead.stagger);
  let attacked=false;
  for(let i=0;i<160;i++){
    m.step([input(),cpu.read(m)]);
    attacked ||= m.events.some(event=>event.type==="action"&&event.player===1);
  }
  assert.equal(c.stun,0);
  assert.ok(attacked);
});

test("Gojo buffers only within the new chain and restarts after the link expires", () => {
  const m = pair("prism","pulse",350,510);
  step(m,"attack");
  advance(m,5);
  step(m,"attack");
  until(m,"action","prism2");
  advance(m,100);
  step(m,"attack");
  until(m,"action","prism1");
});

test("showcase ratings include exact S/A boundaries and cap technique points",()=>{
  assert.equal(Fight.Rating.grade(88),"S");
  assert.equal(Fight.Rating.grade(87.999),"A");
  assert.equal(Fight.Rating.grade(68),"A");
  assert.equal(Fight.Rating.grade(67.999),"B");
  const stats=new Fight.Rating(250);
  stats.rounds=2;
  stats.seconds=180;
  stats.harm=125;
  stats.flashes=8;
  stats.chain=7;
  stats.categories=new Set(Fight.Rating.categories);
  stats.domain=true;
  assert.deepEqual(stats.score(),{base:50,health:15,speed:5,technique:20,total:90,grade:"S"});
});

test("directional moves share timings and keep rear targets outside their range",()=>{
  const m=new Match(["pulse","edge"],{showcase:true});
  for(const id of Object.keys(fighters)){
    for(const [direction,suffix] of Object.entries(Fight.attackVariants)){
      const a=moves[id+suffix], config=Fight.CONFIG.moves[direction];
      assert.deepEqual([a.startup,a.active,a.recovery],[config.startup,config.active,config.recovery]);
      assert.equal(m.inRange(500,0,1,a,{x:480,y:0}),false);
      assert.equal(m.inRange(500,0,-1,a,{x:480,y:0}),true);
    }
  }
});

test("direction skills enforce independent cooldowns and a shared lock",()=>{
  const m=new Match(["pulse","edge"],{showcase:true});
  m.entrance=0;
  const p=m.players[0];
  p.meter=100;
  step(m,"skill","down");
  assert.equal(p.action.id,"pulseSkillDown");
  assert.equal(p.meter,80);
  assert.equal(m.directionalSkillReady(p,"pulseSkillUp"),false);
  advance(m,55);
  assert.equal(m.directionalSkillReady(p,"pulseSkillUp"),true);
  assert.equal(m.directionalSkillReady(p,"pulseSkillDown"),false);
});

test("adaptive difficulty is bounded and changes only at round boundaries",()=>{
  const cpu=new CPU("normal");
  assert.equal(cpu.adaptation,0);
  cpu.updateDifficulty(1,.9);
  cpu.updateDifficulty(1,.9);
  cpu.updateDifficulty(1,.9);
  assert.equal(cpu.adaptation,-2);
  assert.equal(cpu.tuning.reaction,1.16);
  cpu.updateDifficulty(0,.6);
  assert.equal(cpu.adaptation,-2);
  cpu.updateDifficulty(0,.61);
  assert.equal(cpu.adaptation,-1);
  const hard=new CPU("hard");
  hard.updateDifficulty(0,.8);hard.updateDifficulty(0,.8);
  assert.equal(hard.adaptation,1);
  assert.equal(new CPU("normal").adaptation,0);
});

test("guard system distinguishes perfect timing, repeat lockout and ordinary block drain",()=>{
  const m=new Match(["pulse","edge"],{showcase:true});
  m.entrance=0;
  const [a,b]=m.players;
  const attack={...moves.pulse1,id:"pulse1",inputKey:"attack"};
  const block=()=>{
    b.guarding=true;
    const impact={source:a,target:b,move:attack,action:attack,facing:1};
    m.prepareImpact(impact);
    m.applyImpact(impact);
  };
  m.now=1;
  m.readInput(b,input("guard","guard"));
  m.now+=.11;
  const before=b.meter;
  block();
  assert.equal(b.guardMeter,100);
  assert.equal(b.meter,before+10);
  assert.equal(a.stun,.6);
  m.now+=.04;
  m.readInput(b,input("guard","guard"));
  m.now+=.10;
  block();
  assert.equal(b.guardMeter,92);
  m.now+=.50;
  m.readInput(b,input("guard","guard"));
  m.now+=.13;
  block();
  assert.equal(b.guardMeter,84);
});


test("guard break restores 40 guard and prevents another break during protection",()=>{
  const m=new Match(["pulse","edge"],{showcase:true});
  m.entrance=0;
  const [a,b]=m.players;
  b.guardMeter=8;
  m.applyGuard({source:a,target:b,move:moves.pulse1,perfect:false});
  assert.equal(b.guardMeter,0);
  assert.equal(b.guardBreakUntil,1.2);
  m.now=1.2;
  m.updatePlayer(b);
  assert.equal(b.guardMeter,40);
  assert.equal(b.guardProtectedUntil,2.7);
  for(let i=0;i<5;i++)m.applyGuard({source:a,target:b,move:moves.pulse1,perfect:false});
  assert.equal(b.guardMeter,1);
  assert.equal(b.guardBreakUntil,0);
  m.now=3;
  m.updatePlayer(b);
  assert.ok(b.guardMeter>1);
});
