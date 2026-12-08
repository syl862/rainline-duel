"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const root = path.resolve(process.env.DIFF_GAME_ROOT ?? __dirname);
for (const file of ["combat.js", "cpu.js", "training.js"]) require(path.join(root, file));
const { Match, CONFIG, config } = Fight;
const input = (pressed = [], held = []) => ({ pressed: new Set(pressed), held: new Set(held) });
function prepared(id = "pulse") {
  const match = new Match([id, "shear"], { showcase: true });
  match.entrance = 0;
  for (const [side, player] of match.players.entries()) {
    player.x = side ? 1000 : 100;
    player.hp = 150;
    player.meter = 60;
  }
  return match;
}
function tick(match, side, held, pressed = []) {
  const inputs = [input(), input()];
  inputs[side] = input(pressed, held);
  match.step(inputs);
  return match.events;
}

test("reverseTechnique defaults off; long CE holds neither heal nor gamble on either side", () => {
  assert.equal(CONFIG.features.reverseTechnique, false);
  for (const id of ["pulse", "prism", "edge", "shear"]) {
    for (const side of [0, 1]) {
      const match = prepared(id);
      const player = match.players[side];
      const events = [];
      for (let i = 0; i < 120; i++) events.push(...tick(match, side, ["ce"]));
      events.push(...tick(match, side, []));
      for (let i = 0; i < 300; i++) events.push(...tick(match, side, []));
      assert.equal(player.hp, 150);
      assert.equal(player.meter, 60);
      assert.equal(player.reverse, null);
      assert(!events.some(e => ["gamble", "reverse-start", "reverse-heal", "ce-denied"].includes(e.type)));
    }
  }
});

test("short CE taps still exchange exactly 10 percent HP for 25 CE", () => {
  for (const side of [0, 1]) {
    const match = prepared();
    tick(match, side, ["ce"], ["ce"]);
    const events = tick(match, side, []);
    assert.equal(match.players[side].hp, 125);
    assert.equal(match.players[side].meter, 85);
    assert.equal(events.filter(e => e.type === "gamble").length, 1);
    tick(match, side, []);
    assert.equal(match.players[side].hp, 125);
  }
});

test("hold threshold is strict: 0.25 seconds never falls back to gamble", () => {
  for (const duration of [29, 30, 31, 120]) {
    const match = prepared();
    for (let i = 0; i < duration; i++) tick(match, 0, ["ce"]);
    tick(match, 0, []);
    assert.equal(match.players[0].hp, duration < 30 ? 125 : 150);
    assert.equal(match.players[0].meter, duration < 30 ? 85 : 60);
  }
});

test("disabling reverseTechnique clears an already active channel without healing or a stun", () => {
  const match = prepared();
  const player = match.players[0];
  player.reverse = { until: match.now, heal: 90 };
  tick(match, 0, []);
  assert.equal(player.reverse, null);
  assert.equal(player.hp, 150);
  assert.equal(player.stun, 0);
});

test("re-enabling reverseTechnique retains the original channel and heal implementation", () => {
  CONFIG.features.reverseTechnique = true;
  try {
    const match = prepared();
    for (let i = 0; i < 35; i++) tick(match, 0, ["ce"]);
    assert(match.players[0].reverse);
    for (let i = 0; i < 300; i++) tick(match, 0, []);
    assert.equal(match.players[0].hp, 240);
    assert.equal(match.players[0].meter, 0);
  } finally { CONFIG.features.reverseTechnique = false; }
});

test("CPU cannot request a healing hold after resources become eligible", () => {
  for (const difficulty of ["easy", "normal", "hard"]) {
    const match = prepared();
    const cpu = new CPU(difficulty);
    const player = match.players[1];
    player.hp = player.maxHP * .5;
    let holds = 0;
    for (let i = 0; i < 240; i++) {
      const intent = cpu.read(match, 1);
      if (intent.held.has("ce")) holds++;
      match.step([input(), intent]);
      assert.equal(player.reverse, null);
    }
    assert.equal(holds, 0);
  }
});

test("difficulty damage applies only to CPU including exact-damage echo without double scaling", () => {
  for (const difficulty of ["easy", "normal", "hard"]) {
    const match = prepared();
    const cpu = new CPU(difficulty);
    const [player, computer] = match.players;
    cpu.read(match, 1);
    const factor = CONFIG.cpuBalance[difficulty]?.damage ?? 1;
    match.damage(computer, player, {}, 100);
    assert.equal(player.lastDamage, Math.round(50 * factor * 10) / 10);
    const echo = player.lastDamage * .6;
    match.damage(computer, player, { exactDamage: echo }, echo);
    assert.equal(player.lastDamage, Math.round(echo * 10) / 10);
    match.damage(player, computer, {}, 100);
    assert.equal(computer.lastDamage, 50);
  }
});

test("CPU domain policy and between-round adaptation respect easy, normal and hard limits", () => {
  for (const [difficulty, lower, upper] of [["easy", -1, 0], ["normal", -2, 1], ["hard", -1, 1]]) {
    const cpu = new CPU(difficulty);
    for (let i = 0; i < 9; i++) cpu.updateDifficulty(1, 0);
    assert.equal(cpu.adaptation, lower);
    for (let i = 0; i < 9; i++) cpu.updateDifficulty(0, .9);
    assert.equal(cpu.adaptation, upper);
    assert.equal(Boolean(cpu.allowsDomain({})), difficulty === "hard");
    assert.equal(Boolean(cpu.allowsDomain({ guarding: true })), difficulty !== "easy");
    assert.equal(Boolean(cpu.allowsDomain({ stun: .1 })), difficulty !== "easy");
  }
});

test("the CE teaching lesson remains playable as a gamble-only lesson", () => {
  for (const id of ["pulse", "prism", "edge", "shear"]) {
    const course = Training.courses(id).find(c => c.key === "charge");
    assert(course);
    assert(!/反转|读条/.test(course.name + course.hint));
    const match = prepared(id);
    const lesson = new Training.Lesson(course, true, "still", false);
    lesson.setup(match);
    for (let i = 0; i < 80; i++) {
      const previous = match.players[0].action;
      match.step(lesson.steer([], match));
      lesson.observe(match.events, match, previous);
    }
    assert(lesson.pass);
    assert.equal(lesson.index, 1);
  }
});

test("campaign guard recovery multiplier affects the guard bar and never HP", () => {
  const match = prepared();
  const [player, control] = match.players;
  player.guardRecoveryBonus = 1.25;
  player.guardMeter = control.guardMeter = 50;
  for (let i = 0; i < 120; i++) match.step([input(), input()]);
  assert(Math.abs(player.guardMeter - 68.75) < .001);
  assert(Math.abs(control.guardMeter - 65) < .001);
  assert.equal(player.hp, 150);
  assert.equal(control.hp, 150);
});
