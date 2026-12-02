"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

function browserFixture() {
  const file = name => fs.readFileSync(path.join(__dirname, name), "utf8");
  const html = file("index.html");
  const ids = new Map();
  const gradient = { addColorStop() {} };
  const canvas = new Proxy({}, { get: (target, key) => target[key] || (() => gradient) });
  let now = 0, nextFrame, match, focus;

  class Element {
    constructor(tag) {
      this.tag = tag;
      this.children = [];
      this.listeners = new Map();
      this.attributes = new Map();
      this.classList = { toggle() {} };
      this.dataset = {};
      this.style = {};
    }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    get firstChild() { return this.children[0]; }
    get firstElementChild() { return this.children[0]; }
    getContext() { return canvas; }
    focus() { focus = this; }
    closest() { return ["button", "input"].includes(this.tag) ? this : null; }
    querySelector() { return this.children.find(child => child.attributes.get("aria-pressed") === "true"); }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    set innerHTML(markup) { register(markup); }
    addEventListener(type, handle) { this.listeners.set(type, handle); }
    dispatch(type, event = {}) { this.listeners.get(type)?.({ currentTarget: this, ...event }); }
  }

  function register(markup) {
    for (const [, tag, id, tail] of markup.matchAll(/<([\w-]+)\b[^>]*\bid="([^"]+)"([^>]*)>/g)) {
      const element = new Element(tag);
      element.hidden = tail.includes("hidden");
      if (/^(hp|energy|super)-\d$/.test(id)) element.append(new Element("div"));
      ids.set(id, element);
    }
  }

  register(html);
  ids.get("stage").width = 1100;
  ids.get("stage").height = 530;
  const document = new Element("document");
  document.getElementById = id => ids.get(id);
  document.createElement = tag => new Element(tag);
  document.querySelector = () => difficulty;
  const difficulty = { value: "normal" };
  const window = new Element("window");
  const context = vm.createContext({ window, document, HTMLElement: Element,
    performance: { now: () => now }, requestAnimationFrame: cb => { nextFrame = cb; } });
  for (const [, url] of html.matchAll(/<script src="([^"]+)" defer>/g)) {
    const name = url.split("?")[0];
    vm.runInContext(file(name), context, { filename: name });
    if (name === "stage.js") {
      const paint = context.Stage.draw;
      context.Stage.draw = (surface, state, ...args) => {
        match = state;
        paint(surface, state, ...args);
      };
    }
  }

  return {
    get match() { return match; }, document, window, ids, difficulty,
    click: id => ids.get(id).dispatch("click"),
    choose: (side, fighter) => ids.get(`player-${side}-roster`).children.find(card => card.dataset.fighter === fighter).dispatch("click"),
    action: label => {
      const button = ids.get("overlay-actions").children.find(child => child.textContent === label);
      assert(button, `Missing overlay button: ${label}`);
      button.dispatch("click");
    },
    key: (code, down, mods) => window.dispatch(down ? "keydown" : "keyup", { code, target: focus, preventDefault() {}, ...mods }),
    tick(ms = 50, frames = 1) { for (let i = 0; i < frames; i++) { now += ms; nextFrame(now); } },
  };
}

test("Last Train opens with fixed fighters, advances after a goal and ends at two", () => {
  const app = browserFixture();
  app.click("train-mode");
  assert.equal(app.ids.get("train-tip").hidden, false);
  app.click("start-match");
  app.tick(25, 2);
  assert.equal(app.match.players[0].id, "pulse");
  assert.equal(app.match.players[1].id, "shear");
  assert.equal(app.ids.get("time-remaining").textContent, "0 – 0");
  for (let score = 1; score <= 2; score++) {
    Object.assign(app.match.relic, { x: 1031, y: 32, vx: 400 });
    app.tick(25, 2);
    assert.equal(app.match.wins[0], score);
    if (score === 1) {
      app.action("重新开球");
      assert.equal(app.match.relic.x, 550);
    }
  }
  assert.equal(app.match.phase, "match");
  app.action("再战");
  app.tick();
  assert.equal(app.match.wins[0], 0);
});

test("the title challenge starts a selected fighter against the fixed CPU opponent", () => {
  const app = browserFixture();
  app.click("puddle-mode");
  assert.equal(app.ids.get("challenge-tip").hidden, false);
  assert.equal(app.ids.get("opponent-roster").hidden, true);
  app.choose("one", "pulse");
  app.click("start-match");
  app.tick();
  assert.equal(app.match.players[0].id, "pulse");
  assert.equal(app.match.players[1].id, "shear");
  assert.equal(app.ids.get("side-1").textContent, "CPU");
  assert.equal(app.match.puddle.state, "waiting");
  app.tick(25, 55);
  assert.notEqual(app.match.puddle.state, "waiting");
  app.click("home-button");
  app.click("local-mode");
  assert.equal(app.ids.get("opponent-roster").hidden, false);
  app.click("start-match");
  app.tick();
  assert.equal(app.match.puddle, null);
});

test("entry runs local mirror play, both key layouts, pause, round win, rematch and menus", () => {
  const app = browserFixture();
  app.tick();
  app.click("local-mode");
  assert.equal(app.ids.get("difficulty-controls").hidden, true);
  assert.equal(app.ids.get("player-one-roster").children.length, 4);
  assert.equal(app.ids.get("player-two-roster").children.length, 4);
  app.choose("one", "pulse");
  app.choose("two", "pulse");
  app.click("start-match");
  app.tick();
  assert.equal(app.ids.get("hp-text-0").textContent, "230 / 230");
  assert.equal(app.ids.get("hp-text-1").textContent, "230 / 230");
  app.key("KeyD", true);
  app.key("ArrowLeft", true);
  app.tick(50, 12);
  app.key("KeyD", false, { ctrlKey: true });
  app.key("ArrowLeft", false);
  app.tick();
  const x = app.match.players[0].x;
  app.tick(50, 5);
  assert.equal(app.match.players[0].x, x);
  for (const attack of ["KeyN", "Numpad1"]) {
    const hp = app.match.players[0].hp;
    app.key(attack, true);
    app.tick(50, 2);
    app.key(attack, false);
    app.tick(50, 7);
    assert(app.match.players[0].hp < hp);
  }
  app.window.dispatch("blur");
  const paused = app.match.now;
  app.tick(50, 15);
  assert.equal(app.match.now, paused);
  assert.match(app.ids.get("overlay-title").textContent, /焦点/);
  app.key("Escape", true);
  app.tick(50, 3);
  assert(app.match.now > paused);

  function winRound() {
    app.key("KeyD", true);
    app.tick(50, 30);
    for (let attempt = 0; attempt < 45 && app.match.phase === "fight"; attempt++) {
      app.key("KeyJ", true);
      app.tick(50, 2);
      app.key("KeyJ", false);
      app.tick(50, 6);
    }
    assert.equal(app.match.winner, 0);
    assert.equal(app.match.reason, "ko");
  }
  winRound();
  app.action("下一回合");
  app.tick();
  assert.equal(app.match.round, 2);
  assert.equal(app.ids.get("hp-text-1").textContent, "230 / 230");
  winRound();
  assert.equal(app.match.phase, "match");
  app.action("再战");
  app.tick();
  assert.equal(app.match.round, 1);
  assert.equal(app.match.wins.join(","), "0,0");
  app.click("pause-match");
  app.action("重新选角");
  assert.equal(app.ids.get("select-screen").hidden, false);
  app.click("selection-back");
  assert.equal(app.ids.get("title-screen").hidden, false);
});

test("entry starts each CPU difficulty against the selected fighter", () => {
  for (const difficulty of ["easy", "normal"]) {
    const app = browserFixture();
    app.click("cpu-mode");
    assert.equal(app.ids.get("difficulty-controls").hidden, false);
    app.difficulty.value = difficulty;
    app.choose("one", "pulse");
    app.choose("two", "edge");
    app.click("start-match");
    app.tick(50, 135);
    assert.equal(app.match.players[1].id, "edge");
    assert.equal(app.ids.get("side-1").textContent, "CPU");
    assert(app.match.players[0].hp < 230);
  }
});

test("single-player entry maps H, back+U, air down+J and Rika Space+U to live actions", () => {
  const app = browserFixture();
  app.click("cpu-mode");
  app.choose("one", "edge");
  app.choose("two", "pulse");
  app.click("start-match");
  app.tick();
  const [player, cpu] = app.match.players;
  player.x = 450;
  cpu.x = 500;

  app.key("KeyH", true);
  app.tick(10, 2);
  assert.equal(player.action?.id, "edgeThrow");
  app.key("KeyH", false);
  player.action = null;

  app.key("KeyA", true);
  app.key("KeyU", true);
  app.tick(10, 2);
  assert.equal(player.action?.id, "edgeAntiAir");
  app.key("KeyU", false);
  app.key("KeyA", false);
  player.action = null;

  player.y = 60;
  app.key("KeyS", true);
  app.key("KeyJ", true);
  app.tick(10, 2);
  assert.equal(player.action?.id, "edgeSlam");
  app.key("KeyS", false);
  app.key("KeyJ", false);
  player.action = null;
  player.y = player.vy = 0;

  app.match.activateStatus(player, { status: "summon", duration: 8 });
  app.key("Space", true);
  app.key("KeyU", true);
  app.tick(10, 2);
  assert.equal(player.status.summon.action?.id, "summonGrab");
});
