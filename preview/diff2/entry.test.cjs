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
  const context = vm.createContext({ window, document, URLSearchParams, HTMLElement: Element,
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

test("Last Train Lite advances after a fight and carries an upgrade", () => {
  const app = browserFixture();
  app.click("train-mode");
  app.click("start-match");
  app.key("Enter",true);
  app.tick(25,2);
  assert.equal(app.match.players[1].id, "shear");
  for(let car=1;car<5;car++){
    const p=app.match.players[0];
    p.hp=50;
    app.tick(25,2);
    app.match.entrance=0;
    app.match.players[1].hp=0;
    app.tick(50,18);
    assert.equal(app.ids.get("overlay-actions").children.length,3);
    app.ids.get("overlay-actions").firstChild.dispatch("click");
    app.tick(25,3);
    assert.ok(app.match.players[0].hp>50);
  }
  assert.equal(app.match.players[1].hp,375);
  assert.equal(app.ids.get("round-number").textContent,"第 5 节车厢");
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
  app.key("Enter",true);
  app.tick();
  app.match.entrance=0;
  assert.equal(app.ids.get("hp-text-0").textContent, "250 / 250");
  assert.equal(app.ids.get("hp-text-1").textContent, "250 / 250");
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
    for (let attempt = 0; attempt < 150 && app.match.phase === "fight"; attempt++) {
      app.key("KeyJ", true);
      app.tick(50, 2);
      app.key("KeyJ", false);
      app.tick(50, 6);
    }
    assert.equal(app.match.winner, 0);
    assert.equal(app.match.reason, "ko");
    app.tick(50, 18);
  }
  winRound();
  app.action("下一回合");
  app.tick();
  assert.equal(app.match.round, 2);
  assert.equal(app.ids.get("hp-text-1").textContent, "250 / 250");
  winRound();
  assert.equal(app.match.phase, "match");
  app.action("再战");
  app.key("Enter",true);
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
  for (const difficulty of ["easy", "normal", "hard"]) {
    const app = browserFixture();
    app.click("cpu-mode");
    assert.equal(app.ids.get("difficulty-controls").hidden, false);
    app.difficulty.value = difficulty;
    app.choose("one", "pulse");
    app.choose("two", "edge");
    app.click("start-match");
  app.key("Enter",true);
    app.tick(25,2);
    app.match.entrance=0;
    app.match.players[0].x=485;
    app.match.players[1].x=550;
    app.tick(50, 400);
    assert.equal(app.match.players[1].id, "edge");
    assert.equal(app.ids.get("side-1").textContent, "CPU");
    assert(app.match.players[0].hp < app.match.players[0].maxHP);
  }
});

test("single-player entry maps throw, Yuta enhancement, aerial slam and CE to live actions", () => {
  const app = browserFixture();
  app.click("cpu-mode");
  app.choose("one", "edge");
  app.choose("two", "pulse");
  app.click("start-match");
  app.key("Enter",true);
  app.tick();
  app.match.entrance=0;
  const [player, cpu] = app.match.players;
  player.x = 450;
  cpu.x = 530;

  app.key("KeyH", true);
  app.tick(10, 2);
  assert.equal(player.action?.id, "edgeThrow");
  app.key("KeyH", false);
  player.action = null;

  app.key("KeyA", true);
  app.key("KeyU", true);
  app.tick(10, 2);
  assert.equal(player.action?.id, "enhance");
  cpu.x=1000;
  app.key("KeyU", false);
  app.key("KeyA", false);
  player.action = null;

  player.stun = 0;
  player.blockstun = 0;
  app.match.hitstop = 0;
  player.knockdown = player.rise = player.landDown = 0;
  player.y = 60;
  app.key("KeyS", true);
  app.key("KeyJ", true);
  app.tick(10, 2);
  assert.equal(player.action?.id, "edgeAirJ");
  app.key("KeyS", false);
  app.key("KeyJ", false);
  player.action = null;
  player.y = player.vy = 0;

  app.key("KeyL", true);
  app.tick(10, 2);
  app.key("KeyL", false);
  app.tick(10, 2);
  assert.equal(player.meter, 30);
});

test("live CPU enters battle after the entrance timer and lands a hit", () => {
  const app = browserFixture();
  app.click("cpu-mode");
  app.choose("two", "pulse");
  app.click("start-match");
  app.key("Enter",true);
  app.tick(50, 260);
  assert.equal(app.match.entrance, 0);
  assert.ok(app.match.players[0].hp < app.match.players[0].maxHP);
});
