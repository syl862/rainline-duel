(() => {
  "use strict";

  // Seconds, arena units, and points. These values are the V1 balance defaults.
  const config = Object.freeze({
    step: 1 / 120, roundTime: 75, roundsToWin: 2, minX: 48, maxX: 1052,
    floor: 430, width: 1100, height: 530, maxEnergy: 100, maxMeter: 100,
    rechargeDelay: 0.6, rechargeRate: 20, lowEnergy: 25, exhaustTime: 0.9,
    throwGrace: 0.16, throwTech: .13, inputBuffer: 0.14, actionBuffer: 0.24, superBuffer: 0.34, chord: 0.08, gravity: 1550,
    wakeGrace: 0.10, comboWakeGrace: .18, comboLimit: 2.2, pressureReset: .25, pressureHitLimit: 8, shrineRadius: 270, bodyGap: 39, dashCrossTime: 0.10,
    startingMeter: 20, meterOnHit: 185, meterOnDamage: 90,
    flashOpen: 0.09, flashClose: 0.16, comboScales: [1, 0.84, 0.72, 0.62, 0.54, 0.47, 0.42],
    prismShieldCost: 18, prismShieldInterval: 2.5, prismBurstDelay: 0.45,
    drawBonus: Object.freeze({ damage: 1.19, range: 17, time: 0.86, minimumEchoRange: 53, mark: 2.1, echoDelay: 0.8 }),
    summonCharges: 3, summonInterval: 1.35, summonFollowSpeed: 430, summonSpacing: 78, flashLimit: 2, airBounceSpeed: 375,
    diagonal: Object.freeze({ height: 225, angle: 25, poweredAngle: 28, delay: 0.35, poweredDelay: 0.18 }),
  });

  const CONFIG = {
    rating: { base:50, health:20, speed:10, fast:120, slow:240, flashes:6, chain:4, categories:7, domain:3, S:88, A:68, resultDelay:.6 },
    directionalSkills: { cost:20, lock:.4, specs:{
      pulse:{UP:["上勾拳","area",.10,.08,.23,15,96,-34,122,1.4,{launch:420,flashWindow:1.2}],DOWN:["低姿滑铲","step",.13,.07,.24,12,88,-20,25,1.5,{stepDistance:36,level:"low",down:.5}]},
      prism:{UP:["前上咒力标记","area",.13,.06,.24,15,145,-28,130,1.7,{markHeight:115}],DOWN:["近身击退波","area",.15,.09,.26,14,110,-20,36,2,{push:46}]},
      shear:{UP:["斜上斩击波","projectile",.12,.05,.24,17,325,0,0,1.5,{angle:45,speed:630,height:30}],DOWN:["贴地低斩","projectile",.15,.05,.24,15,455,0,0,1.6,{angle:0,speed:620,height:12,level:"low",wound:true}]},
      edge:{UP:["里香向上拍击","area",.16,.075,.25,17,125,-30,120,1.6,{launch:380}],DOWN:["里香地面压制","area",.17,.08,.27,15,135,-24,28,1.8,{slow:1}]}
    } },
    moves: { directionBuffer: .06, risingInput: .12, lateLanding: .20, whiffCooldown: 1.5,
      aiShare: { easy:.10, normal:.25, hard:.40 },
      bodyWidths: { prism:47, pulse:49, shear:57, edge:53 },
      FORWARD:{startup:.12,active:.07,recovery:.22,multiplier:1.3,stride:.6},
      DOWN:{startup:.10,active:.06,recovery:.20,multiplier:.9,down:.5},
      UP:{startup:.08,active:.08,recovery:.25,multiplier:1.1,airMultiplier:1.4,launch:390} },
    characters: { gojo: { basic: {
      linkWindow: .25,
      palm: { startup: .09, active: .06, recovery: .16, stepDistance: 14, range: 150 },
      kick: { startup: .08, active: .06, recovery: .18, stepDistance: 9, range: 163 },
      push: { startup: .11, active: .07, recovery: .25, stepDistance: 0, range: 151, push: 24 },
    } } },
    guardRead: { repetitions: 3, memory: 2.4, stagger: .32 },
    facingTolerance: .5,
    yuta: { followDamage: .5 },
    hpScale: 2.5, maxHP: 100, maxCE: 100, initialCE: 20, damageScale: .5,
    ceGain: { hit: 6, taken: 4, blackFlash: 12, gamble: 25 },
    gamble: { hp: 10, minHP: 30, cooldown: 3, threshold: .4, gainBonus: .8, damageBonus: .25 },
    reverse: { minCE: 30, maxCE: 60, channel: 2, ratio: .6, stun: 2.5 },
    blackFlash: { window: .10, pulseWindow: .16, pre: .03, gap: .18, timeout: 3, chain: 5,
      regular: [1.5,.2,2.3], pulse: [1.6,.25,2.6] },
    features: { reverseTechnique:false, releaseSelftest:true, jumpV2:true, attackV2:true, skillV2:true, guardSystem:true, dynamicDifficulty:true, introDialogue:true, moveTitles:true, adaptiveMusic:true, directionalSkills: true, rating: true, directionalAttacks: true, kanpo: true, time: true, fx: true, input: true, resources: true, blackFlash: true, gamble: true, reverse: true,
      skills: true, domain: true, train: true, water: true, lights: true, props: true, audio: true, entrances: true, ai: true, campaign: true, touch: true },
    skill: { cost: 15, cooldown: 1.2, limit: 2, lifetime: 7, markDelay: 1.8, radius: 61, offset: 145, bind: 1, damage: 18, wound: 3, bonus: 12, comboSpeed: .06, comboCap: 5, comboTimeout: 2.5 },
    skills: { cost:15, directionCost:20, baseCooldown:2, directionCooldown:2.5, lock:.25,
      buffer:.15, scale:1.3, start:.18, rangedStart:.20, miss:.35, hit:.20, aimDegrees:12,
      aimFraction:.65, verticalTolerance:.3, bodyHeight:{prism:152,pulse:109,shear:148,edge:125},
      notice:.48, marker:[.10,.05,.24], strengthenLaunch:215, strengthenDown:.35,
      neutral:{prism:"prismMarker",pulse:"pulseFront",shear:"showcaseSlash",edge:"enhance"} },
    domain: { intro: .6, duration: 5, pulse: 6, shear: 4, freeze: 2.5, shadowSpeed: .6, shadowInterval: 1, shadowDamage: 8, slashInterval: .4, slashDamage: 2, pull: 68 },
    env: { firstTrain: 8, trainMin: 20, trainMax: 30, warning: 1.5, pushTime: .4, push: 160, waterBoost: 1.1, waterWidth: 100, lightsMin: 25, lightsMax: 40, darkMin: 3, darkMax: 5, lightning: .1, waterXs: [295,790], propXs: [205,890], propRadius: 18 },
    ai: { reactionMin: .12, reactionMax: .20, history: 10, jumpRatio: .4, flash: .40, healDistance: 280 },
    campaign: { cars: 5, heal: .30, boss: 1.5, attack: 1.15, gain: 1.30, flash: 1.40, hp: .15, domain: 80, guardRecovery: 1.25 },
    input: { buffer: .10, pulseLinkBuffer: .125, coyote: .08, tapMax: .25 },
    jump: { gravity:2000, tap:.10, short:.38, full:.52, forward:1.25, back:.9, steer:.4,
      landing:.05, diveMiss:.12, dash:.18, dashWidths:1, antiAirGrace:.08,
      diveSpeed:390, airReachBelow:78, airReachAbove:22, airReachScale:1.18, airStartupLimit:.065, airLink:.20, groundReach:54,
      aiDelay:{easy:.26,normal:.18,hard:.14}, aiChance:{easy:.20,normal:.35,hard:.55} },
    hitstop: { light: 3/60, heavy: 6/60, blackFlash: 9/60, heavyDamage: 14, shake: 8, flashLife: .23 },
    guard: { max:100, normal:8, direction:18, skill:22, projectile:12, regen:15, regenDelay:1, breakStun:1.2, breakDamage:1.2,
      recover:40, protection:1.5, perfectWindow:.12, debounce:.35, punish:.6, reward:10, slow:.15, scale:.45,
      retreatCost:15, retreatWidths:1.2, retreatTime:.2, retreatCooldown:1, throwStartup:.18, throwTech:.25,
      aiPerfect:{easy:.10,normal:.18,hard:.45}, aiTech:{easy:.20,normal:.40,hard:.60}, aiTellMin:.10, aiTellMax:.16 },
    cpuBalance: {
      easy: { frequency:.4, reaction:1.9, guard:.35, perfect:.02, direction:.4, flash:.05, damage:.30, domain:"never", maxAdaptation:0 },
      normal: { frequency:.75, reaction:1.25, guard:.75, perfect:.12, direction:.75, flash:.28, damage:.65, domain:"punish", maxAdaptation:1 },
    },
    adaptation: { normal:2, easy:1, hard:1, decisive:.6, reaction:.08, frequency:.08, guard:.06, perfect:.05, direction:.05 },
    title: { normal:.8, domain:1 },
    music: { threshold:.25, fade:1, silence:.15 },
    dialogue: { duration:3.2, glyph:.04, pairs:{
      "prism|pulse":{prism:"让我看看你长进了多少。",pulse:"老师，这次我会全力以赴！"},
      "pulse|shear":{pulse:"这一次，我自己来。",shear:"那就给我点惊喜。"},
      "edge|pulse":{edge:"我会认真，你也别大意。",pulse:"请多指教，学长！"},
      "prism|shear":{prism:"还真会挑碰面的地方。",shear:"这里足够安静，正好分胜负。"},
      "edge|prism":{edge:"准备好了，老师。",prism:"来，让我看看你的节奏。"},
      "edge|shear":{edge:"她有自己的名字。",shear:"你身后的同伴倒是有趣。"}
    }, mirror:["又见到自己了。","用这一场分个高下吧。"], intro: .85, hit: .7, chance: .16, lines: {
      pulse: [["来吧！","我准备好了。","先活动一下。"],["还没完！","好快。","稳住！"],["这一局拿下了！","再练一轮。","总算赶上了。"]],
      edge: [["里香，拜托了。","我准备好了。","来吧。"],["我还站得住。","好快。","得稳住。"],["结束了。","谢谢你，里香。","可以收手了。"]],
      prism: [["让我看看你的本事。","站台借我一下。","准备好了吗？"],["不错嘛。","这招挺快。","被抓到空隙了。"],["到此为止。","这次算我赢。","继续练吧。"]],
      shear: [["敢站到这里？","让我看看你的招。","来试试。"],["有点意思。","打中了啊。","继续。"],["就到这里。","分出胜负了。","退下吧。"]] } },
    watchdog: { hitstop: .3, finish: 1, reverse: 2.5, domainGrace: 1 },
    finish: { scale: .3, final: .6, round: .3 },
  };
  CONFIG.moves.module = {
    cancel:.20, followThrough:.08, linkStun:.33, reach:1.2, assist:.25,
    step:[.18,.23,.30], phases:{
      pulse:[[.07,.085,.18],[.08,.09,.18],[.12,.10,.34]],
      shear:[[.08,.09,.16],[.09,.09,.18],[.12,.10,.34]],
      edge:[[.08,.10,.16],[.09,.10,.18],[.12,.10,.32]]
    },
    charge:{prepare:.12, max:.9, watchdog:1, stages:[.3,.6,.9], release:[.10,.08,.30], damage:[1.2,2], guard:1.5},
    turn:{recent:.25, rotation:.08, startup:.14, active:.06, recovery:.20},
    finisher:{pulse:{name:"转身回旋拳",range:119,launch:0,push:34},shear:{name:"回旋斩",range:151,down:0,launch:210,push:36},
      edge:{name:"横斩收势",launch:0,push:28}},
    cpuCharge:{easy:.14,normal:.25,hard:.40}, cpuHold:[.4,.7]
  };

  class TimeManager {
    constructor() { this.hitstop = 0; this.cutIn = null; this.finish = 0; this.perfect = 0; this.perfectCarry = 0; }
    get timeScale() { return this.finish ? CONFIG.finish.scale : this.cutIn || this.hitstop > 0 ? 0 : this.perfect>0 ? CONFIG.guard.scale : 1; }
  }

  class FxManager {
    constructor() { this.effects = []; }
    step(dt) { this.effects = this.effects.filter(effect => (effect.life -= dt) > epsilon); }
  }

  class ResourceSystem {
    constructor(match) { this.match = match; }
    pressure(p) {
      return this.match.enabled("gamble") ? Math.max(0, 1 - p.hp / p.maxHP / CONFIG.gamble.threshold) : 0;
    }
    gain(p, amount, boosted = true) {
      const before = p.meter;
      p.meter = Math.min(CONFIG.maxCE, p.meter + (p.gainBonus ?? 1) * amount * (1 + (boosted ? this.pressure(p) * CONFIG.gamble.gainBonus : 0)));
      if (before < (p.domainCost ?? CONFIG.maxCE) && p.meter >= (p.domainCost ?? CONFIG.maxCE)) this.match.emit("ce-full", p);
    }
    update(p, held, pressed) {
      const m = this.match;
      if (!m.enabled("reverse")) p.reverse = null;
      if (p.reverse) {
        if (m.now >= p.reverse.until) {
          p.hp = Math.min(p.maxHP, p.hp + p.reverse.heal);
          p.reverse = null;
          m.emit("reverse-heal", p);
        }
        return;
      }
      const ready = !p.action && !p.y && !p.blockstun && !m.incapacitated(p);
      if (held || pressed) p.ceHeldAt ??= m.now;
      if (held) {
        const r = CONFIG.reverse;
        if (m.enabled("reverse") && m.now - p.ceHeldAt >= CONFIG.input.tapMax &&
          p.meter < r.minCE && !p.ceHoldNotice) {
          p.ceHoldNotice = true;
          m.emit("ce-denied", p, { reason: "meter" });
        }
        if (ready && m.enabled("reverse") && m.now - p.ceHeldAt >= CONFIG.input.tapMax &&
          (p.reverseUsed ?? 0) < (p.reverseLimit ?? 1) && p.meter >= r.minCE) {
          const cost = Math.min(r.maxCE, p.meter);
          p.meter -= cost;
          p.reverseUsed = (p.reverseUsed ?? 0) + 1;
          p.reverse = { until: m.now + r.channel, heal: p.maxHP * cost * r.ratio / 100 };
          p.buffer.clear();
          m.emit("reverse-start", p);
        }
      } else if (p.ceHeldAt != null) {
        const tap = m.now - p.ceHeldAt < CONFIG.input.tapMax - epsilon;
        p.ceHeldAt = null;
        p.ceHoldNotice = false;
        const g = CONFIG.gamble;
        if (tap && m.enabled("gamble") && p.hp / p.maxHP <= g.minHP / CONFIG.maxHP) m.emit("ce-denied", p, { reason: "hp" });
        if (ready && tap && m.enabled("gamble") && p.hp / p.maxHP > g.minHP / CONFIG.maxHP && m.now >= (p.gambleAt ?? 0)) {
          p.hp -= p.maxHP * g.hp / CONFIG.maxHP;
          p.gambleAt = m.now + g.cooldown;
          this.gain(p, CONFIG.ceGain.gamble, false);
          m.emit("gamble", p);
        }
      }
    }
  }

  class EnvManager {
    constructor() {
      const e = CONFIG.env;
      this.age = 0;
      this.trainAt = e.firstTrain;
      this.darkAt = this.random(e.lightsMin,e.lightsMax);
      this.direction = 1;
      this.props = e.propXs.map(x => ({ x, broken: false }));
    }
    random(a,b) { return a + Math.random() * (b-a); }
    update(match) {
      if (match.cutIn || match.players.some(p => p.domain)) return;
      const e = CONFIG.env;
      this.age += config.step;
      if (match.enabled("train")) {
        if (this.age >= this.trainAt && !this.train) {
          this.train = { start: this.age, direction: this.direction };
          match.emit("train-warning", match.players[0]);
        }
        if (this.train) {
          const elapsed = this.age - this.train.start;
          if (elapsed >= e.warning && !this.train.passed) {
            this.train.passed = true;
            this.flashUntil = this.age + e.lightning;
            match.emit("train-pass", match.players[0]);
          }
          if (this.train.passed && elapsed < e.warning + e.pushTime) {
            for (const p of match.players) if (!p.y && p.hp && !p.reverse)
              p.x = clamp(p.x + this.direction * e.push * config.step, config.minX, config.maxX);
          }
          if (elapsed >= e.warning + e.pushTime) {
            this.train = null;
            this.trainAt = this.age + this.random(e.trainMin,e.trainMax);
            this.direction *= -1;
          }
        }
      }
      if (match.enabled("lights") && this.age >= this.darkAt) {
        this.darkUntil = this.age + this.random(e.darkMin,e.darkMax);
        this.darkAt = this.darkUntil + this.random(e.lightsMin,e.lightsMax);
      }
      if (this.darkUntil > this.age && Math.random() < config.step) this.flashUntil = this.age + e.lightning;
      if (match.enabled("props")) for (const prop of this.props) {
        if (prop.broken) continue;
        const p = match.players.find(p => p.action?.phase === "active" && p.action.damage && !p.y &&
          (prop.x-p.x)*p.action.facing >= -e.propRadius && (prop.x-p.x)*p.action.facing <= p.action.range + e.propRadius);
        if (!p) continue;
        prop.broken = true;
        match.effect("hit",p,prop.x,24,CONFIG.hitstop.flashLife);
      }
    }
  }

  const fighters = Object.freeze({
    prism: { name: "五条悟", role: "中距离控制 · 瞬移浮空", color: "#73eaf2", hp: 210, speed: 232 },
    shear: { name: "两面宿傩", role: "中远距离压制 · 斩线封位", color: "#ff707f", hp: 220, speed: 220 },
    edge: { name: "乙骨忧太", role: "剑尖牵制 · 里香夹击", color: "#8ba8ff", hp: 215, speed: 230 },
    pulse: { name: "虎杖悠仁", role: "贴身快攻 · 节奏黑闪", color: "#ff986c", hp: 230, speed: 264 },
  });
  const superCutIns = Object.freeze({ prismSuper: .65, shearSuper: .75, edgeSuper: .55, pulseSuper: .45 });

  function move(name, startup, active, recovery, damage, range, extra = {}) {
    return { name, startup, active, recovery, damage, range, stun: 0.27, level: "mid", push: 12, ...extra };
  }

  const { palm, kick, push } = CONFIG.characters.gojo.basic;
  const moves = {
    prism1: move("前踏掌击", palm.startup, palm.active, palm.recovery, 9, palm.range, { stepDistance: palm.stepDistance, push: 6 }),
    prism2: move("回旋踢", kick.startup, kick.active, kick.recovery, 11, kick.range, { stepDistance: kick.stepDistance, push: 0 }),
    prism3: move("推击", push.startup, push.active, push.recovery, 15, push.range, { stepDistance: push.stepDistance, push: push.push, stun: .24 }),
    prismLift: move("赫·挑掌", .108, .10, .26, 15, 151, { cost: 24, launch: 510, push: 23, stun: .59 }),
    prismFront: move("滑掌", 0.112, 0.10, 0.21, 10, 133, { stride: 245, push: 7, plantStep: true }),
    prismLow: move("绊扫", 0.105, 0.10, 0.20, 11, 85, { level: "low", maxY: 25, push: 16 }),
    prismAir: move("坠掌", 0.08, 0.13, 0.16, 11, 88, { level: "overhead" }),
    prismDash: move("瞬移", 0.05, 0.055, 0.125, 0, 0, { dash: "blink", distance: 150, cost: 16, dashCooldown: 0.55, invuln: [0.028, 0.118] }),
    pull: move("苍·牵引", 0.11, 0.10, 0.21, 8, 239, { cost: 18, cooldown: 0.8, pull: true, stun: 0.43, maxY: 124, push: 0 }),
    dive: move("苍·下砸", 0.075, 0.34, 0.21, 9, 94, { cost: 18, cooldown: 0.8, dive: true, level: "overhead", down: 0.46, stun: 0.47 }),
    blueOrb: move("苍·弹", .15, .03, .27, 10, 0, { cost: 18, cooldown: .9, projectile: "blueOrb", pullShort: 46, push: 0 }),
    prismSuper: move("虚式「茈」", 0.65, 0.04, 0.33, 26, 0, { super: true, projectile: "beam" }),
    prismMarker: move("咒力标记", ...CONFIG.skills.marker, CONFIG.skill.damage, CONFIG.moves.bodyWidths.prism*3, { skillMark:true, aimedMark:true }),

    shear1: move("单指斜斩", .078, .085, .15, 9, 120, { push: 7 }),
    shear2: move("交叉斩", .088, .085, .17, 10, 130, { push: 7 }),
    shear3: move("踏步袈裟斩", .113, .10, .34, 14, 142, { stride: 130, plantStep: true, down: .46, push: 52 }),
    shearLate: move("延迟追斩", .245, .09, .30, 13, 152, { push: 10, stun: .32 }),
    cleave: move("捌", .15, .09, .33, 19, 90, { cost: 19, cooldown: .8, punishBonus: 4 }),
    shearBranch: move("跨步掌", 0.11, 0.11, 0.19, 9, 95, { stride: 220, stun: 0.34, push: 7 }),
    shear4: move("绯击", 0.098, 0.105, 0.17, 12, 106, { glow: true, stun: 0.34, push: 7 }),
    shear5: move("裂锋", 0.118, 0.095, 0.27, 17, 115, { launch: 440, stun: 0.53, followup: true, push: 38 }),
    shearFront: move("踏刃", 0.115, 0.105, 0.22, 10, 88, { stride: 270, push: 8 }),
    shearLow: move("扫弦", 0.112, 0.095, 0.22, 10, 87, { level: "low", maxY: 25, push: 17 }),
    shearAir: move("压弦", 0.09, 0.13, 0.19, 10, 92, { level: "overhead" }),
    shearDash: move("掠步", 0.025, 0.15, 0.13, 0, 0, { dash: "step", stride: 660, cost: 10, dashCooldown: 0.5 }),
    showcaseSlash: move("斩击波", .20, .05, .24, 17, CONFIG.moves.bodyWidths.shear*5, { projectile: "slice", speed:590, height:24, lowWave:true }),
    wave: move("横斩", .45, .025, .40, 14, 0, { cost: 22, cooldown: 1.18, line: "horizontal", counterBonus: 4 }),
    diagonal: move("延迟斜斩", 0.13, 0.025, 0.25, 15, 0, { cost: 19, cooldown: 0.66, line: true, stun: 0.34 }),
    shearSuper: move("伏魔御厨子", 0.75, 0.04, 0.23, 0, 0, { super: true, status: "field", duration: 2 }),

    shrinePulse: move("领域斩击", 0, 0, 0, 8, 0, { super: true, stun: .14, push: 0 }),
    shrineFinish: move("领域·巨斩", .24, .11, .35, 34, 420,
      { super: true, maxY: 126, push: 82, down: .5, stun: .25, breakArmor: true }),

    edge1: move("横锋", 0.078, 0.105, 0.145, 10, 122, { push: 6 }),
    edge2: move("回锋", 0.09, 0.095, 0.165, 11, 130, { push: 8 }),
    edge3: move("挑锋", 0.10, 0.10, 0.19, 15, 122, { launch: 455, stun: 0.49, push: 18, stride: 150 }),
    edgeFront: move("进身刺", 0.119, 0.11, 0.23, 13, 151, { stride: 205, push: 32 }),
    edgeLow: move("扫锋", 0.115, 0.105, 0.26, 12, 115, { level: "low", maxY: 26, down: 0.44 }),
    edgeAir: move("飞落刃", 0.082, 0.15, 0.175, 11, 118, { level: "overhead" }),
    edgeDash: move("寻位步", 0.025, 0.15, 0.13, 0, 0, { dash: "step", stride: 615, cost: 10, dashCooldown: 0.52 }),
    drawFront: move("踏步出鞘", 0.17, 0.10, 0.30, 16, 133, { cost: 18, stride: 325, push: 66 }),
    drawBack: move("撤步出鞘", 0.17, 0.10, 0.28, 15, 153, { cost: 18, stride: -245, push: 35 }),
    enhance: move("咒力强化", 0.18, 0.04, 0.19, 0, 0, { cost: 16, cooldown: 0.8, status: "upgrade", duration: 5 }),
    echo: move("咒力回响", 0.09, 0.09, 0.18, 10, 161, { cost: 12, cooldown: 0.44, echo: true, stun: 0.36, push: 0, maxY: 32 }),
    violetOrb: move("紫色咒力球", .105, .03, .24, 13, 0, { cost: 16, cooldown: .85, projectile: "violetOrb" }),
    edgeSuper: move("召唤里香", 0.44, 0.04, 0.24, 0, 0, { super: true, status: "summon", duration: 8 }),
    summonSwipe: move("里香挥击", 0.23, 0.13, 0.18, 13, 184, { stun: 0.37, maxY: 146, super: true }),
    summonGrab: move("里香抓取", 0.31, 0.075, 0.19, 5, 101, { stun: 0.50, maxY: 8, grab: true, super: true }),

    pulse1: move("点拳", 0.055, 0.077, 0.115, 8, 74, { push: 5 }),
    pulse2: move("摆拳", 0.064, 0.08, 0.125, 10, 85, { push: 7, stride: 65 }),
    pulse3: move("升拳", 0.082, 0.095, 0.17, 13, 96, { launch: 405, stun: 0.49, push: 16 }),
    pulseFront: move("垫步冲拳", 0.103, 0.095, 0.225, 10, 80, { stride: 460, push: 7 }),
    pulseLow: move("贴地扫", 0.097, 0.095, 0.215, 11, 80, { level: "low", maxY: 25, down: 0.43 }),
    pulseAir: move("下砸拳", 0.073, 0.135, 0.15, 11, 87, { level: "overhead", airDown: true }),
    pulseDash: move("短闪", 0.025, 0.15, 0.13, 0, 0, { dash: "step", stride: 770, dashCooldown: 0.46, invuln: [0.065, 0.14] }),
    delayedPunch: move("逕庭拳", 0.095, 0.09, 0.23, 10, 87, { cost: 16, cooldown: 0.66, delayed: true, stun: 0.31 }),
    groundPunch: move("踏地重拳", 0.18, 0.105, 0.34, 15, 96, { cost: 20, cooldown: 0.72, down: 0.53, stun: 0.48 }),
    pulseSuper: move("霸体强化", 0.47, 0.04, 0.19, 0, 0, { super: true, status: "armor", duration: 6 }),
  };

  const universalMoves = {
    prism: ["引手投", "逆步挑掌", "坠光"],
    shear: ["裂步掷", "仰斩", "坠刃"],
    edge: ["转身投", "上挑斩", "落刃"],
    pulse: ["抱臂投", "冲天拳", "砸地拳"],
  };
  for (const [id, [grab, antiAir, slam]] of Object.entries(universalMoves)) {
    moves[id + "Throw"] = move(grab, .075, .075, .34, 11, 61, { normalThrow: true, grab: true, push: 0 });
    moves[id + "AntiAir"] = move(antiAir, .10, .11, .34, 12, id === "edge" ? 103 : 85,
      { antiAir: true, maxY: 156, launch: 390, stun: .47, push: 29 });
    moves[id + "Slam"] = move(slam, .08, .30, .27, 11, id === "edge" ? 108 : 86,
      { slam: true, level: "overhead", down: .49, stun: .49, push: 11, maxY: 94 });
    moves[id + "AirDash"] = move("空中闪步", 0, CONFIG.jump.dash, 0, 0, 0, { airDash:true });
    if(id==="pulse"||id==="shear") {
      const turn=CONFIG.moves.module.turn, basic=moves[id+"1"];
      moves[id+"Turn"]=move(id==="pulse"?"转身反拳":"转身反斩",turn.startup,turn.active,turn.recovery,
        basic.damage,basic.range,{turnStrike:true});
    }
  }

  for (const [id, attack] of Object.entries(moves)) {
    if (["prism1","prism2","prism3","prismFront","shear1","shear2","shear3"].includes(id)) continue;
    if (/^(prism|shear|edge|pulse)([1-5]|Front|Air|Low|Branch)$/.test(id)) {
      attack.range = Math.round(attack.range * (id.endsWith("Front") ? 1.10 : 1.15));
    }
  }

  const directionKeys = ["up","down","left","right"];
  CONFIG.features.stanceMoves = true;
  CONFIG.stance = { crouchWindow:.08, airWindow:.12, pressureBuffer:.20, guardRelease:.12,
    delayed:.30, delayedLimit:.50, delayedScale:.60, slamRadius:1.6, slamWindow:.05, slamDrop:46, slamScale:.50, slamSpeed:670,
    fireSpeed:1.4, fireRadius:1, fireSplash:.30, pressureGuard:20 };
  const stanceProfiles={
    pulse:[
      ["空中落拳",.07,.12,.15,1,1.85,{minHeight:-84,maxHeight:20}],
      ["逕庭拳·坠",.10,.09,.25,1.15,1.20,{verticalSlam:true,level:"overhead",stun:.30,landingMiss:.25,breakArmor:true}],
      ["低位拳",.085,.08,.18,1,1.55,{level:"low",minHeight:-12,maxHeight:39}],
      ["踏地重拳",.15,.095,.28,1.35,1.62,{level:"low",minHeight:-12,maxHeight:159,down:.42}]
    ],
    prism:[
      ["坠掌",.08,.12,.16,1,2,{minHeight:-85,maxHeight:19}],
      ["赫·斥力环",.12,.09,.24,1,2.2,{radial:true,repulsion:true,push:47*1.5,stun:.4,invuln:[0,.10],stanceCooldown:2.5}],
      ["低位扫踢",.095,.085,.18,1,1.80,{level:"low",minHeight:-12,maxHeight:51,launch:225,stun:.30,comboStage:1,push:0}],
      ["苍",.15,.04,.25,1.15,8.8,{projectile:"blueOrb",speed:365,height:29,pullShort:46,push:0}]
    ],
    shear:[
      ["解·空斩",.085,.12,.19,1.08,2.35,{minHeight:-84,maxHeight:18}],
      ["开·火焰箭",.14,.06,.28,1.20,4,{projectile:"fireArrow",angle:-45,speed:590*CONFIG.stance.fireSpeed,height:32,fireArrow:true,push:50}],
      ["解·低斩",.085,.08,.18,1,2.05,{level:"low",minHeight:-12,maxHeight:51}],
      ["捌·地裂斩",.50,.07,.32,1.35,3,{targetArea:[.5,3,.9,1.8],groundOnly:.6,level:"mid",launch:350,extraGuard:CONFIG.stance.pressureGuard,wound:2,stanceCooldown:3}]
    ],
    edge:[
      ["斜落突刺",.075,.13,.16,1.30,2,{swordDive:true,level:"overhead",stun:.19,landingMiss:.16}],
      ["里香降临",.35,.10,.26,1.45,3,{rikaDrop:true,targetArea:[.5,3,1.4,2.5],down:.54,stun:.36}],
      ["居合·低斩",.07,.09,.26,1.05,1.8,{level:"low",minHeight:-12,maxHeight:CONFIG.skills.bodyHeight.edge*.6,push:17,comboStage:1,aimedDraw:true}],
      ["里香·地突之手",.22,.09,.35,1.30,2.5,{rikaHand:true,targetArea:[.5,2.5,1.2,.6],groundOnly:0,trackUntil:.20,launch:350,stun:.39}]
    ]
  };
  for(const [id,profiles] of Object.entries(stanceProfiles)){
    for(const [i,[name,startup,active,recovery,scale,reach,extra]] of profiles.entries()){
      const suffix=["AirJ","AirU","CrouchJ","CrouchU"][i], skill=i%2===1;
      const category=["↑J","↑U","↓J","↓U"][i];
      moves[id+suffix]=move(name,startup,active,recovery,moves[id+"1"].damage*scale,
        CONFIG.moves.bodyWidths[id]*reach,{...extra,stanceMove:true,stanceSkill:skill,variantCooldown:1.6,
          skillDirection:skill?(i===1?"UP":"DOWN"):undefined,category});
    }
  }
  const attackVariants = { FORWARD:"DirForward", DOWN:"DirDown", UP:"DirUp" };
  for (const id of Object.keys(fighters)) {
    const basic=moves[id+"1"], r=CONFIG.moves;
    for (const [direction,suffix] of Object.entries(attackVariants)) {
      const spec=r[direction];
      const name={FORWARD:"突进击",DOWN:"下段扫腿",UP:"升龙击"}[direction];
      const range=direction==="FORWARD"?basic.range:direction==="DOWN"?moves[id+"Low"].range:moves[id+"AntiAir"].range;
      const extra=direction==="FORWARD"?{stepDistance:r.bodyWidths[id]*spec.stride}:
        direction==="DOWN"?{level:"low",minHeight:-18,maxHeight:25,down:spec.down}:
        {minHeight:-45,maxHeight:130,antiAir:true,launch:spec.launch,airMultiplier:spec.airMultiplier,heavyHit:true};
      moves[id+suffix]=move(name,spec.startup,spec.active,spec.recovery,basic.damage*spec.multiplier,range,
        {...extra,direction,category:direction==="FORWARD"?"→J":direction==="DOWN"?"↓J":"↑J"});
    }
  }

  const skillVariants={UP:"SkillUp",DOWN:"SkillDown"};
  for(const [id, row] of Object.entries(CONFIG.directionalSkills.specs)) {
    for(const [direction, spec] of Object.entries(row)) {
      const [name,template,startup,active,recovery,damage,range,minHeight,maxHeight,cooldown,extra]=spec;
      moves[id+skillVariants[direction]]=move(name,startup,active,recovery,damage,range,{
        ...(template==="projectile"?{projectile:"slice"}:{minHeight,maxHeight}),
        ...extra,template,variantCooldown:cooldown,skillDirection:direction,category:direction==="UP"?"↑U":"↓U"
      });
    }
  }

  class Rating {
    static categories = ["J","→J","↓J","↑J","U","↑U","↓U"];
    static grade(total) { return total>=CONFIG.rating.S?"S":total>=CONFIG.rating.A?"A":"B"; }
    constructor(maxHP) {
      Object.assign(this,{maxHP,harm:0,seconds:0,rounds:0,flashes:0,chain:0,domain:false,categories:new Set()});
    }
    collect(events,time,wonRound) {
      for (const event of events) {
        if (event.type==="damage") {
          if(event.target===0) this.harm+=event.amount;
          if(event.player===0) {
            if(Rating.categories.includes(event.category)) this.categories.add(event.category);
            if(event.domain) this.domain=true;
          }
        } else if(event.type==="black-flash"&&event.player===0) {
          this.flashes++;
          this.chain=Math.max(this.chain,event.chain??1);
        } else if(event.type==="round") {
          this.seconds+=time;this.rounds++;
          this.sweep=wonRound;
        }
      }
    }
    get damageRatio() { return Math.min(1,this.harm/(Math.max(this.rounds,1)*this.maxHP)); }
    score() {
      const r=CONFIG.rating, base=r.base, health=r.health*(1-this.damageRatio);
      const speed=r.speed*Math.min(1,Math.max(0,(r.slow-this.seconds)/(r.slow-r.fast)));
      const technique=Math.min(this.flashes,r.flashes)+Math.min(this.chain,r.chain)+
        Math.min(this.categories.size,r.categories)+(this.domain?r.domain:0);
      const total=base+health+speed+technique;
      return {base,health,speed,technique,total,grade:Rating.grade(total)};
    }
  }

  const sumDuration = a => a.startup + a.active + a.recovery;
  const epsilon = 1e-8;
  const empty = { held: new Set(), pressed: new Set() };
  const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
  const towards = (from, to) => Math.sign(to - from);
  const horizontal = (input) => Number(input.held.has("right")) - Number(input.held.has("left"));
  const getScale = (count) => config.comboScales[Math.min(count, config.comboScales.length - 1)];

  function player(id, index) {
    return {
      id, index, x: index ? 705 : 395, y: 0, vy: 0, vx: 0, facing: index ? -1 : 1,
      hp: fighters[id].hp, maxHP: fighters[id].hp, energy: 100, meter: config.startingMeter, pose: "idle",
      action: null, stun: 0, blockstun: 0, knockdown: 0, rise: 0, landDown: 0,
      wakeReady: false, wakeProtection: 0,
      combo: 0, pulled: false, bounced: false, prismFinish: false, flashes: 0, grabbed: false,
      buffer: new Map(), wake: new Map(), previous: new Set(), lastContact: -1, markOwner: null,
      spentAt: -10, abilityAt: 0, dashAt: 0, shieldAt: 0, emptyPending: false,
      status: {
        field: 0, fieldPulses: 0, fieldFinish: 0, upgrade: 0, mark: 0, summon: null, armor: 0,
        blackFlash: null, blackFlashResult: "", infinityReady: id === "prism", energyFlash: 0, exhausted: 0,
      },
    };
  }


  class Match {
    constructor(ids, { lastTrain = false, showcase = false, roundsToWin = config.roundsToWin } = {}) {
      this.lastTrain = lastTrain;
      this.roundsToWin = roundsToWin;
      this.showcase = showcase && !lastTrain;
      this.ids = ids.slice(0, 2).map((id) => Object.hasOwn(fighters, id) ? id : "prism");
      this.round = 1;
      this.wins = [0, 0];
      this.now = 0;
      this.startRound();
    }

    get hitstop() { return this.timing.hitstop; }
    set hitstop(value) { this.timing.hitstop = value; }
    get cutIn() { return this.timing.cutIn; }
    set cutIn(value) { this.timing.cutIn = value; }
    get effects() { return this.fx.effects; }
    set effects(value) { this.fx.effects = value; }
    enabled(feature) { return this.showcase && CONFIG.features[feature] && (feature !== "reverse" || CONFIG.features.reverseTechnique); }

    startRound() {
      this.timing = new TimeManager();
      this.fx = new FxManager();
      this.resources = new ResourceSystem(this);
      this.env = this.showcase ? new EnvManager() : null;
      this.players = [player(this.ids[0], 0), player(this.ids[1], 1)];
      if(this.enabled("guardSystem")) for(const p of this.players)p.guardMeter=CONFIG.guard.max;
      if (this.enabled("resources")) for (const p of this.players) {
        p.hp = p.maxHP = CONFIG.maxHP * CONFIG.hpScale;
        p.meter = CONFIG.initialCE;
      }
      this.phase = "fight";
      this.winner = null;
      this.reason = "";
      this.time = config.roundTime;
      this.roundTicks = 0;
      this.events = [];
      this.effects = [];
      this.projectiles = [];
      this.pending = [];
      this.hitstop = 0;
      this.dashCross = null;
      this.cutIn = null;
      this.clutch = null;
      this.zones = [];
      this.entrance = this.enabled("entrances") ? CONFIG.dialogue.intro : 0;
      if (this.entrance) for (const p of this.players) this.say(p, 0, CONFIG.dialogue.intro);
      this.relic = this.lastTrain ? { x: config.width / 2, y: 32, vx: 0, vy: 0 } : null;
    }

    nextRound() {
      if (this.phase !== "round") return false;
      if (this.winner !== null) this.round++;
      this.startRound();
      return true;
    }

    say(p, kind, duration) {
      const lines = CONFIG.dialogue.lines[p.id][kind];
      p.dialogue = { text: lines[Math.floor(Math.random()*lines.length)], until: this.now + duration };
    }

    emit(type, p, data = {}) {
      this.events.push({ type, player: p.index, x: p.x, y: p.y + 45, ...data });
    }

    effect(type, owner, x, y, duration, extras = {}) {
      const effect = { type, owner: owner.index, x, y, life: duration, duration, color: fighters[owner.id].color, ...extras };
      this.effects.push(effect);
      return effect;
    }

    step(inputs = []) {
      this.checkTimers();
      if (this.phase !== "fight" && this.timing.finish > 0) {
        const dt = config.step * this.timing.timeScale;
        this.now += dt;
        this.fx.step(dt);
        for (const p of this.players) this.advance(p, dt);
        this.timing.finish = Math.max(0, this.timing.finish - config.step);
        if (this.timing.finish <= epsilon) this.timing.finish = 0;
        return;
      }
      this.events = [];
      if (this.phase !== "fight") return;
      if (this.entrance > epsilon) {
        this.entrance = Math.max(0, this.entrance - config.step);
        if (this.entrance <= epsilon) this.entrance = 0;
        return;
      }
      if (this.cutIn) {
        this.advanceCutIn();
        return;
      }
      const dt = config.step;
      if(this.timing.perfect>0&&this.hitstop<=0){
        this.timing.perfect=Math.max(0,this.timing.perfect-dt);
        this.timing.perfectCarry+=CONFIG.guard.scale;
        if(this.timing.perfectCarry<1){
          for(const p of this.players)this.readInput(p,inputs[p.index]||empty);
          return;
        }
        this.timing.perfectCarry-=1;
      }
      this.now += dt;
      this.roundTicks++;
      this.time = Math.max(0, config.roundTime - this.roundTicks * dt);
      const controls = this.players.map((p, i) => this.readInput(p, inputs[i] || empty));
      const flashes = this.players.map(p => this.prepareBlackFlash(p, this.players[1 - p.index]));

      if (this.hitstop > 0) {
        this.hitstop = Math.max(0, this.hitstop - dt);
        for (const flash of flashes) if (flash) this.applyBlackFlash(flash);
        this.finishCheck();
        return;
      }

      this.fx.step(dt);
      for (const p of this.players) {
        this.updatePlayer(p);
        const input = controls[p.index];
        this.resources.update(p, input.held.has("ce"), input.pressed.has("ce"));
      }
      this.updateClutch();
      for (const p of this.players) this.readSummonHold(p);
      if (!flashes.some(Boolean)) {
        for (let i = 0; i < 2; i++) this.trySuper(this.players[i], this.players[1 - i]);
      }
      if (this.cutIn) {
        this.finishCheck();
        return;
      }
      for (let i = 0; i < 2; i++) {
        this.control(this.players[i], this.players[1 - i], controls[i], flashes[i]);
      }

      const impacts = [];
      const origins = this.players.map(p => p.x);
      for (const p of this.players) {
        this.advance(p);
      }
      const crossedFighter = this.resolveDashCross(origins);
      if (!crossedFighter) this.separate();
      for (const p of this.players) {
        const opponent = this.players[1 - p.index];
        this.faceOpponent(p, opponent);
        this.advanceSummon(p, opponent);
        this.updateAction(p, opponent, impacts);
        this.updateSummon(p, opponent, impacts);
      }
      this.updateProjectiles(impacts);
      this.updatePending(impacts);
      this.updateShowcase(impacts);
      // Snapshot defenses before applying either player's damage so simultaneous hits trade.
      for (const impact of impacts) this.prepareImpact(impact);
      const blocking = new Set(impacts.filter(impact => impact.result === "block").map(impact => impact.target));
      for (const impact of impacts) {
        if (impact.result === "parry" && blocking.has(impact.target)) impact.result = "hit";
        this.applyImpact(impact);
      }
      for (const flash of flashes) if (flash) this.applyBlackFlash(flash);
      for (const p of this.players) this.setPose(p, controls[p.index]);
      this.env?.update(this);
      if (this.relic) this.advanceRelic();
      if (this.phase !== "fight") return;
      this.finishCheck();
    }

    readInput(p, input) {
      const held = input.held || empty.held;
      const pressed = input.pressed || empty.pressed;
      if(this.enabled("guardSystem") && pressed.has("guard")) {
        const time=input.times?.get?.("guard")??input.times?.guard??this.now;
        if(time-(p.lastGuardPress??-Infinity)>=CONFIG.guard.debounce-epsilon) p.perfectUntil=time+CONFIG.guard.perfectWindow;
        else p.perfectUntil=0;
        p.lastGuardPress=time;
      }
      p.directions ??= {};
      for(const dir of directionKeys) if(held.has(dir)||pressed.has(dir)||input.recentDirections?.includes(dir)) p.directions[dir]=this.now;
      for (const key of ["up", "attack", "dash", "skill", "super", "grab"]) {
        if (!pressed.has(key)) continue;
        const supplied = input.times?.get?.(key) ?? input.times?.[key];
        const time = Number.isFinite(supplied) ? Math.min(supplied, this.now) : this.now;
        if (key === "attack") {
          p.attackGap = time - (p.lastAttackAt ?? -Infinity);
          p.lastAttackAt = time;
        }
        const neutral = input.neutralDirection && (key==="attack"||key==="skill");
        const heldAtPress=neutral ? empty.held : input.atPress?.[key] ?? held;
        const recent=dir=>!neutral&&(heldAtPress.has(dir)||this.now-(p.directions[dir]??-Infinity)<=CONFIG.moves.directionBuffer);
        const up=recent("up")||p.jumpAt!=null&&time-p.jumpAt<=CONFIG.moves.risingInput&&p.vy>0&&heldAtPress.has("up");
        const relative=horizontal({held:heldAtPress}) || Number(recent("right"))-Number(recent("left"));
        const face=Math.sign(this.players[1-p.index].x-p.x)||p.facing;
        const semantic=up ? "UP" : recent("down") ? "DOWN" : relative*face>0 ? "FORWARD" : relative*face<0 ? "BACK" : null;
        const physical=this.enabled("stanceMoves")&&input.physical&&!input.legacyDirection&&["attack","skill"].includes(key);
        const activeAtPress=input.atPress?.[key]??held;
        const order=input.order?.[key]??0;
        const rule=CONFIG.stance;
        const since=dir=>((input.wallTimes?.[key]??0)-(input.directionPresses?.[dir]??-Infinity))/1000;
        const upSameFrame=input.wallTimes?.up!=null&&Math.abs(input.wallTimes.up-input.wallTimes[key])<=config.step*1000;
        const recentUp=since("up")<=rule.airWindow||upSameFrame;
        const variant=physical?(p.y||recentUp?"Air":activeAtPress.has("down")||since("down")<=rule.crouchWindow?"Crouch":""):null;
        const log=physical?this.logInput(p,key,variant,p.blockstun?"防御硬直":p.rise||p.knockdown?"起身中":p.stun?"受击硬直":"已缓冲"):null;
        if(physical&&(held.has("guard")||activeAtPress.has("guard"))){
          log.reason="防御优先";
          p.buffer.delete(key);
          continue;
        }
        p.buffer.set(key, {
          time, semantic, dir: horizontal({ held: heldAtPress }), down: heldAtPress.has("down"), guard: held.has("guard"),
          super: held.has("super") || pressed.has("super"), physical, variant,
          order, wantsJump:recentUp, pressure:physical&&(p.stun>0||p.blockstun>0||p.rise>0||p.knockdown>0||p.landDown>0),
          log,
        });
      }
      const attack=p.buffer.get("attack"), skill=p.buffer.get("skill");
      if(input.physical&&held.has("guard")){
        for(const [key,command] of [["attack",attack],["skill",skill]]){
          if(!command?.physical)continue;
          if(command.log)command.log.reason="防御优先";
          p.buffer.delete(key);
        }
      } else if(attack&&skill&&(attack.pressure||skill.pressure)){
        const old=attack.order>skill.order?"skill":"attack";
        const ignored=p.buffer.get(old);
        if(ignored.log)ignored.log.reason="已由较新的输入替换";
        p.buffer.delete(old);
      }
      p.previous = held;
      return { held, pressed };
    }

    logInput(p,key,variant,reason){
      p.inputLog??=[];
      const entry={at:this.now,key:key==="attack"?"J":"U",variant:variant==="Air"?"空中":variant==="Crouch"?"蹲":"地面",reason};
      p.inputLog.push(entry);
      if(p.inputLog.length>10)p.inputLog.shift();
      return entry;
    }

    trySuper(p, opponent) {
      if (this.enabled("domain")) {
        if (!p.buffer.has("super") || p.domainUsed || p.meter < (p.domainCost ?? CONFIG.maxCE) ||
          p.y || p.blockstun || p.action || this.incapacitated(p)) return;
        p.buffer.delete("super");
        p.meter = 0;
        p.domainUsed = true;
        this.clearKanpo();
        const name = { pulse: "Zone", edge: "真伪相爱", prism: "无量空处", shear: "伏魔御厨子" }[p.id];
        const action = { id: p.id + "Super", name, super: true, domain: true, facing: p.facing };
        p.facing = action.facing;
      p.action = action;
        this.cutIn ??= { entries: [], elapsed: 0, duration: CONFIG.domain.intro };
        this.cutIn.entries.push({ player: p.index, action });
        this.emit("super", p, { name });
        return;
      }
      if (p.buffer.has("super") && p.status.field > 0 && p.status.fieldPulses === 2 &&
        !p.y && !p.action && !p.blockstun && !this.incapacitated(p)) {
        p.buffer.delete("super");
        p.status.field = 0;
        p.status.fieldFinish = sumDuration(moves.shrineFinish);
        this.startAction(p, "shrineFinish", p.facing);
        return;
      }
      if (!p.buffer.has("super") || p.meter < config.maxMeter - epsilon || p.y || p.blockstun ||
        this.incapacitated(p) || this.activeSuper(p)) return;
      if (p.action && (p.action.super || !p.action.connected || opponent.stun <= epsilon)) return;
      p.buffer.delete("super");
      const facing = towards(p.x, opponent.x) || p.facing;
      this.startAction(p, p.id + "Super", facing);
    }

    advanceCutIn() {
      const scene = this.cutIn;
      scene.elapsed = Math.min(scene.duration, scene.elapsed + config.step);
      if (scene.elapsed < scene.duration - epsilon) return;
      this.cutIn = null;
      for (const { player: index, action } of scene.entries) {
        const p = this.players[index];
        if (p.action !== action) continue;
        p.action = null;
        if (action.domain) {
          const d = CONFIG.domain;
          p.domain = { until: this.now + (d[p.id] ?? d.duration), next: this.now + (p.id === "shear" ? d.slashInterval : d.shadowInterval) };
          if (p.id === "prism") {
            this.players[1-p.index].boundUntil = this.now + d.freeze;
            this.emit("damage",p,{target:1-p.index,amount:0,domain:true});
          }
        }
        if (action.projectile) this.spawnProjectile(p, action);
        if (action.status) this.activateStatus(p, action);
        this.emit("super-release", p, { move: action.id, name: action.name });
      }
    }

    updatePlayer(p) {
      const dt = config.step;
      const s = p.status;
      if(this.enabled("guardSystem")) {
        const g=CONFIG.guard;
        if(p.guardBreakUntil && p.guardBreakUntil<=this.now){
          p.guardBreakUntil=0;p.guardMeter=g.recover;p.guardProtectedUntil=this.now+g.protection;
        }
        else if(!p.guardBreakUntil&&!p.previous.has("guard")&&this.now-(p.lastGuardPressure??-Infinity)>=g.regenDelay){
          p.guardMeter=Math.min(g.max,p.guardMeter+dt*g.regen*(p.guardRecoveryBonus??1));
        }
      }
      for (const key of ["stun", "blockstun", "rise", "wakeProtection"]) p[key] = Math.max(0, p[key] - dt);
      if (!p.wakeProtection) p.comboRecovering = false;
      if (p.knockdown > 0) {
        p.knockdown = Math.max(0, p.knockdown - dt);
        if (p.knockdown <= epsilon) {
          p.rise = config.throwGrace;
          p.wakeReady = true;
        }
      }
      if (!p.stun && !p.knockdown && !p.landDown && !p.landBounce && !p.grabbed) {
        p.combo = 0;
        p.pulled = false;
        p.bounced = false;
        p.prismFinish = false;
        p.slamFinish = false;
        p.flashes = 0;
      }
      for (const key of ["field", "fieldFinish", "upgrade", "mark", "armor", "energyFlash", "exhausted"]) {
        s[key] = Math.max(0, s[key] - dt);
      }
      if (p.pressureHits && !this.incapacitated(p) && !p.blockstun && !p.wakeReady) {
        p.pressureFree += dt;
        if (p.pressureFree >= config.pressureReset - epsilon) p.pressureHits = 0;
      }
      if (!s.mark) p.markOwner = null;
      if (!s.field) s.fieldPulses = 0;
      if (s.summon && (s.summon.remaining -= dt) <= 0) s.summon = null;
      if (!s.exhausted && !p.emptyPending) {
        const elapsed = Math.min(dt, this.now - p.spentAt - config.rechargeDelay);
        if (elapsed > epsilon) p.energy = Math.min(config.maxEnergy, p.energy + config.rechargeRate * elapsed);
      }
      if (p.emptyPending && !p.action && !p.stun && !p.knockdown && !p.rise) {
        p.emptyPending = false;
        s.exhausted = config.exhaustTime;
        p.spentAt = this.now + config.exhaustTime - config.rechargeDelay;
        this.emit("exhaust", p);
      }
      s.infinityReady = !this.enabled("skills") && this.infinityReady(p, p.previous.has("down"));
      if (p.grabbed && !p.stun) p.grabbed = false;
      if (p.comboSpeed && this.now - p.speedAt >= CONFIG.skill.comboTimeout) p.comboSpeed = 0;
      if (p.flashChain && !p.domain && this.now - p.lastFlashAt >= CONFIG.blackFlash.timeout) p.flashChain = 0;
      if (s.blackFlash && this.now - s.blackFlash.closes > 0.22) s.blackFlash = null;
      if (s.blackFlashResult && this.now >= p.flashResultUntil) s.blackFlashResult = "";
      for (const [key, buffered] of p.buffer) {
        const pulseLink=key==="attack"&&(p.action?.id==="pulse1"||p.action?.id==="pulse2");
        const newSkill=key==="skill"&&this.enabled("skills")&&this.enabled("skillV2");
        const limit = buffered.pressure ? CONFIG.stance.pressureBuffer+2*config.step : newSkill ? (p.id==="prism"&&!buffered.variant&&!["UP","DOWN"].includes(buffered.semantic) ? .25 : CONFIG.skills.buffer) : this.enabled("input") ? (pulseLink?CONFIG.input.pulseLinkBuffer:CONFIG.input.buffer) : key === "super" ? config.superBuffer :
          key === "attack" || key === "skill" ? config.actionBuffer : config.inputBuffer;
        const awaitingPrismLink = key === "attack" && p.action?.stepDistance !== undefined &&
          (p.action.id === "prism1" || p.action.id === "prism2") && (p.action.phase !== "recovery" || p.prismLink?.until >= this.now);
        const retainingChain = key==="attack" && p.action?.moduleV2 && p.action.comboStage<3 &&
          buffered.time>=p.action.startedAt;
        if (!awaitingPrismLink && !retainingChain && this.now - buffered.time > limit + epsilon) {
          p.buffer.delete(key);
          if(buffered.log)buffered.log.reason=p.stun||p.blockstun||p.rise?"缓冲到期：仍在硬直":"缓冲到期：当前状态不允许";
          if(newSkill){
            const id=buffered.variant?p.id+buffered.variant+"U":this.skillRequest(p,buffered).id;
            this.rejectSkill(p,id&&!this.skillReady(p,id)?"cooldown":"state");
          }
        }
      }
    }
    incapacitated(p) {
      return p.hp <= epsilon || p.guardBreakUntil>this.now || p.guardEvadeUntil>this.now || p.boundUntil > this.now || p.reverse || p.clutched || p.knockdown || p.rise || p.landDown || p.stun || p.status.exhausted || p.emptyPending && !p.action;
    }

    clearKanpo() {
      for (const p of this.players) {
        p.guardRead = null;
        p.readSuccessUntil = 0;
      }
    }

    checkTimers() {
      const limits = CONFIG.watchdog;
      const reset = (object, key, limit, fallback) => {
        const value = object[key];
        if (value == null || Number.isFinite(value) && value <= limit) return;
        console.warn("Recovered invalid timer", key, value);
        object[key] = fallback;
      };
      reset(this.timing, "hitstop", limits.hitstop, 0);
      reset(this.timing, "finish", limits.finish, 0);
      reset(this.timing, "perfect", CONFIG.guard.slow, 0);
      if (this.cutIn) reset(this.cutIn, "duration", Math.max(...Object.values(superCutIns),CONFIG.domain.intro)+limits.domainGrace, CONFIG.domain.intro);
      for (const p of this.players) {
        if(p.jump && (!Number.isFinite(p.jump.speed)||this.now-p.jump.at>CONFIG.jump.full*3))p.jump=null;
        reset(p,"landingUntil",this.now+Math.max(CONFIG.jump.diveMiss,.25),0);
        reset(p,"skillLock",this.now+Math.max(CONFIG.skills.lock,CONFIG.directionalSkills.lock),0);
        if(p.skillNotice)reset(p.skillNotice,"until",this.now+CONFIG.skills.notice,0);
        if(p.action?.charge&&this.now-p.action.startedAt>CONFIG.moves.module.charge.watchdog+epsilon){
          console.warn("Recovered invalid charge",p.id);
          p.action=null;
        }
        if (p.reverse) reset(p.reverse,"until",this.now+limits.reverse,this.now);
        if (p.domain) reset(p.domain,"until",this.now+(CONFIG.domain[p.id]??CONFIG.domain.duration)+limits.domainGrace,this.now);
        reset(p,"knockdown",2,0);
        reset(p,"landDown",2,0);
        reset(p,"guardBreakUntil",this.now+CONFIG.guard.breakStun,this.now);
        reset(p,"perfectUntil",this.now+CONFIG.guard.perfectWindow+config.step,0);
        reset(p,"guardEvadeUntil",this.now+CONFIG.guard.retreatTime,0);
        reset(p,"boundUntil",this.now+CONFIG.domain.freeze+limits.domainGrace,this.now);
      }
      this.pending=this.pending.filter(e=>e.type!=="stanceEcho"||
        Number.isFinite(e.due)&&e.due<=this.now+CONFIG.stance.delayedLimit+epsilon);
    }

    clearStanceTimers(){
      this.pending=this.pending.filter(entry=>entry.type!=="stanceEcho");
    }

    startStance(p,input,key,horizontalInput,held){
      const air=input.variant==="Air", id=p.id+input.variant+(key==="skill"?"U":"J");
      if(key==="skill"&&(!this.enabled("skills")||!this.skillReady(p,id))) {
        if(input.log)input.log.reason=this.enabled("skills")?"技能冷却中":"技能不可用";
        return false;
      }
      if(air&&!p.y){
        if(!input.wantsJump){
          p.buffer.delete(key);
          if(input.log)input.log.reason="已经落地";
          return false;
        }
        p.buffer.delete("up");
        this.beginJump(p,horizontalInput,held.has("up"));
      }
      p.buffer.delete(key);
      if(input.log)input.log.reason="已发动";
      this.startAction(p,id,p.facing,key);
      return true;
    }

    faceOpponent(p, opponent) {
      if (p.action) p.facing = p.action.facing;
      else if (p.y&&p.jump) p.facing = p.jump.facing;
      else if (!this.incapacitated(p) && !p.blockstun) {
        const next=towards(p.x,opponent.x)||p.facing;
        if(next!==p.facing&&this.enabled("attackV2")&&!p.y)p.turnAt=this.now;
        p.facing=next;
      }
    }

    comboWindow(p) {
      return this.enabled("attackV2")&&p.comboConfirm?.until>=this.now-epsilon?p.comboConfirm:null;
    }

    confirmCombo(p, action, result) {
      if(!action?.comboStage||p.action!==action)return;
      p.comboConfirm={id:action.id,stage:action.comboStage,result,
        until:this.now+CONFIG.moves.module.cancel+CONFIG.hitstop.heavy};
    }

    updateCharge(p, held) {
      const a=p.action, rule=CONFIG.moves.module.charge;
      if(!a?.charge)return false;
      if(held.has("guard")){
        p.action=null;
        p.buffer.delete("attack");
        this.emit("charge-cancel",p);
        return false;
      }
      const elapsed=this.now-a.startedAt;
      const tier=rule.stages.filter(t=>elapsed>=t-epsilon).length;
      if(tier>a.charge.tier){
        a.charge.tier=tier;
        this.emit("charge-tier",p,{tier});
      }
      if(elapsed<rule.prepare-epsilon||held.has("attack")&&elapsed<rule.max-epsilon)return true;
      const boost=elapsed>=rule.stages[0]-epsilon;
      a.charge=null;
      if(boost){
        const portion=clamp((elapsed-rule.stages[0])/(rule.max-rule.stages[0]),0,1);
        [a.startup,a.active,a.recovery]=rule.release;
        a.age=0;
        a.damage*=rule.damage[0]+portion*(rule.damage[1]-rule.damage[0]);
        a.guardScale=rule.guard;
        a.push=Math.max(a.push,38);
        this.emit("charge-release",p,{tier,elapsed});
      }
      return false;
    }

    beginJump(p, horizontalInput, held) {
      p.spentCoyote=true;
      p.jumpAt=this.now;
      p.y=.1;
      p.vy=550;
      if(!this.enabled("jumpV2"))return;
      const j=CONFIG.jump, forward=horizontalInput*p.facing>0;
      const speed=horizontalInput*fighters[p.id].speed*(forward?j.forward:j.back);
      p.vy=j.gravity*(j.full+config.step)/2;
      p.jump={at:this.now,facing:p.facing,speed,wantsShort:!held,cut:false,dashed:false};
      p.walking=false;
      p.landingUntil=0;
      this.emit("jump",p);
    }

    control(p, opponent, input, flashing) {
      const s = p.status;
      const b = p.buffer;
      const h = input.held;
      const horizontalInput = horizontal(input);
      this.faceOpponent(p, opponent);
      p.guarding = false;
      p.crouching = h.has("down") && !p.y;

      if (p.knockdown || p.rise || p.landDown) {
        for (const key of ["up", "dash"]) if (b.has(key)) p.wake.set(key, b.get(key));
        if (h.has("guard")) p.wake.set("guard", { down: h.has("down") });
      }
      if (this.incapacitated(p)) return;
      if(p.jump&&!h.has("up")&&this.now-p.jump.at<=CONFIG.jump.tap+config.step+epsilon)p.jump.wantsShort=true;
      if (p.wakeReady) {
        p.wakeReady = false;
        p.wakeProtection = p.comboFall ? config.comboWakeGrace : config.wakeGrace;
        p.comboRecovering = !!p.comboFall;
        p.comboFall = false;
      }
      if (p.wake.size) {
        for (const key of ["up", "dash"]) {
          if (p.wake.has(key) && !b.has(key)) b.set(key, { ...p.wake.get(key), time: this.now });
        }
        if (p.wake.has("guard")) {
          p.wakeGuardUntil = this.now + 0.10;
          p.wakeGuardCrouching = p.wake.get("guard").down;
        }
        p.wake.clear();
      }
      if (this.enabled("guardSystem")&&!p.action&&!p.y&&h.has("guard")&&b.has("dash")){
        const g=CONFIG.guard;
        b.delete("dash");
        if(p.guardMeter>=g.retreatCost&&this.now>=(p.retreatAt??0)){
          p.guardMeter-=g.retreatCost;
          p.retreatAt=this.now+g.retreatCooldown;
          p.guardEvadeUntil=this.now+g.retreatTime;
          p.blockstun=0;
          p.retreatFrom=p.x;
          p.retreatDirection=-p.facing;
          this.emit("guard-retreat",p);
          return;
        }
      }
      if (p.blockstun) {
        p.guarding = h.has("guard") && !p.y;
        return;
      }
      if (flashing) return;
      if (this.updateCharge(p,h)) return;

      const attack = b.get("attack");
      const dash = b.get("dash");
      const skillInput = b.get("skill");
      const skill = s.summon && skillInput && this.now - skillInput.time < config.chord - epsilon ? null : skillInput;
      const grab = b.get("grab");
      const air = p.y > 0;
      const working = p.action;
      const chain = working?.connected ? working.id : p.linkUntil >= this.now ? p.linkId : "";
      const confirmed = chain && opponent.stun > epsilon;
      const combo=this.comboWindow(p);
      const canSkill=!!combo&&(combo.stage<3||combo.result==="hit"||p.id==="prism"||p.id==="edge");
      const free = !working;
      const direction = (buffered) => buffered.dir * p.facing;
      const forward = attack && direction(attack) > 0;
      const cancel = (ids) => !!(confirmed && ids.includes(chain)||combo?.stage<3&&ids.includes(combo.id));
      const consume = (...keys) => keys.forEach((key) => b.delete(key));
      if(this.enabled("stanceMoves")&&h.has("guard")&&[attack,skill].some(command=>command?.physical)){
        for(const key of ["attack","skill"]){
          const command=b.get(key);
          if(!command?.physical)continue;
          if(command.log)command.log.reason="防御优先";
          b.delete(key);
        }
        p.guarding=!air&&!p.action;
        return;
      }
      if(!air&&p.landingUntil>this.now){
        if(p.hardLanding||(!attack&&!skill?.variant))return;
        p.landingUntil=0;
      }
      if(this.enabled("stanceMoves")){
        const requests=[["attack",attack],["skill",skill]].filter(([,command])=>command?.variant);
        requests.sort((a,b)=>b[1].order-a[1].order);
        for(const [key,command] of requests){
          if(free||key==="attack"&&combo?.stage<3||key==="skill"&&(confirmed||combo)){
            if(this.startStance(p,command,key,horizontalInput,h))return;
          } else if(command.log)command.log.reason="当前动作不可取消";
        }
        if(requests.length)return;
      }
      if(p.jump) {
        p.jump.steer=free?horizontalInput:0;
        if(air&&free&&dash&&!p.jump.dashed){
          consume("dash");
          p.jump.dashed=true;
          this.startAction(p,p.id+"AirDash",dash.dir||p.facing,"dash");
          return;
        }
      }

      if (!this.enabled("skills") && p.id === "edge" && !air && attack && dash && Math.abs(attack.time - dash.time) <= config.chord + epsilon) {
        const dir = direction(attack) || direction(dash) || horizontalInput * p.facing;
        if (dir && (free || cancel(["echo"]))) {
          consume("attack", "dash");
          this.startAction(p, dir > 0 ? "drawFront" : "drawBack");
          return;
        }
      }

      if (grab && free && !air) {
        consume("grab");
        this.startAction(p, p.id + "Throw", p.facing, "grab");
        return;
      }
      if (!this.enabled("skills") && skill && free && !air && !skill.down && direction(skill) < 0) {
        consume("skill");
        this.startAction(p, p.id + "AntiAir", p.facing, "skill");
        return;
      }

      if (skill && this.enabled("skills") && this.enabled("skillV2")) {
        const canCast=free||confirmed||canSkill||combo?.stage===3;
        if(canCast&&this.trySkillV2(p,opponent,skill,horizontalInput,h.has("up"))){
          if(skill.log)skill.log.reason="已发动";
          return;
        }
      } else if (skill && this.enabled("skills")) {
        if (this.enabled("directionalSkills")) {
          const onJump = skill.semantic==="UP" && (free && !air && b.has("up") || air && p.vy>0 &&
            p.jumpAt!=null && this.now-p.jumpAt<=CONFIG.moves.risingInput+epsilon);
          const requested=onJump?"UP":!air&&skill.semantic==="DOWN"?"DOWN":null;
          if (requested) {
            const id=p.id+skillVariants[requested];
            if ((free||confirmed||canSkill) && this.directionalSkillReady(p,id)) {
              consume("skill");
              if(onJump&&!air){consume("up");this.beginJump(p,horizontalInput,h.has("up"));}
              p.meter-=CONFIG.directionalSkills.cost;
              p.skillTimes??={};p.skillTimes[id]=this.now+moves[id].variantCooldown;
              p.skillLock=this.now+CONFIG.directionalSkills.lock;
              this.startAction(p,id,p.facing,"skill");
              return;
            }
            consume("skill");
          }
        }
        if (b.has("skill") && (free || confirmed || canSkill) && !air && this.now >= p.abilityAt &&
          (!this.enabled("directionalSkills") || this.now >= (p.skillLock??0)) && p.meter >= CONFIG.skill.cost) {
          consume("skill");
          p.meter -= CONFIG.skill.cost;
          if(this.enabled("directionalSkills"))p.skillLock=this.now+CONFIG.directionalSkills.lock;
          p.abilityAt = this.now + CONFIG.skill.cooldown;
          if (p.id === "pulse") this.startAction(p, "pulseFront", p.facing, "skill");
          else if (p.id === "edge") this.startAction(p, "enhance", p.facing, "skill");
          else if (p.id === "shear") this.startAction(p, "showcaseSlash", p.facing, "skill");
          else {
            const r = CONFIG.skill, mark = p.id === "prism";
            const owned = this.zones.filter(z => z.owner === p);
            if (owned.length >= r.limit) this.zones.splice(this.zones.indexOf(owned[0]), 1);
            this.zones.push({ owner: p, mark, x: clamp(p.x + (mark ? p.facing * r.offset : 0), config.minX, config.maxX), until: this.now + (mark ? r.markDelay : r.lifetime) });
            this.emit("action", p, { move: mark ? "mark" : "shadow" });
          }
          return;
        }
      } else if (skill) {
        const canSkill = free || p.id === "prism" && cancel(["prism1", "prism2", "prism3", "prismFront"]) ||
          p.id === "shear" && cancel(["shear1", "shear2", "shearFront"]) ||
          p.id === "pulse" && cancel(["pulse1", "pulse2", "pulseFront"]) ||
          p.id === "edge" && cancel(["edge1", "edge2", "edgeFront"]);
        if (canSkill) {
          let id;
          if (p.id === "prism") id = air ? "dive" : skill.down ? "blueOrb" : "pull";
          if (!air && p.id === "shear") id = skill.down ? "wave" : direction(skill) > 0 ? "cleave" : "diagonal";
          if (!air && p.id === "edge") {
            if (skill.down) id = "violetOrb";
            else if (!s.upgrade) id = "enhance";
            else if (this.now >= p.echoAt - epsilon && opponent.status.mark && opponent.markOwner === p.index &&
              Math.abs(opponent.x - p.x) >= config.drawBonus.minimumEchoRange &&
              Math.abs(opponent.x - p.x) <= moves.echo.range &&
              opponent.y <= moves.echo.maxY) id = "echo";
          }
          if (!air && p.id === "pulse") id = skill.down ? "groundPunch" : "delayedPunch";
          if (id && this.now >= p.abilityAt - epsilon && !(id === "pull" && opponent.pulled)) {
            consume("skill");
            this.startAction(p, id, p.facing, "skill");
            return;
          }
        }
      }

      const chordWaiting = (buffered) => p.id === "edge" && !air && buffered &&
        (buffered.dir || horizontalInput) && this.now - buffered.time < config.chord - epsilon;
      if (dash && !air && (free || canSkill || p.id === "prism" && cancel(["prismLift","prism1","prism2","prism3"])) && !chordWaiting(dash) &&
        this.now >= p.dashAt - epsilon) {
        consume("dash");
        this.startAction(p, p.id + "Dash", dash.dir || p.facing);
        return;
      }

      if (attack && this.enabled("directionalAttacks") && working?.direction) {
        consume("attack");
        return;
      }
      if (b.has("up") && (!air || this.enabled("input") && p.lastGroundAt != null && this.now-p.lastGroundAt <= CONFIG.input.coyote && p.vy <= 0 && !p.spentCoyote) && (free || combo?.stage<3&&attack?.semantic==="UP" || cancel(["edge3", "pulse3"]))) {
        consume("up");
        p.action = null;
        this.beginJump(p,horizontalInput,h.has("up"));
        const jumpAttack = attack && attack.time >= this.now - config.inputBuffer;
        if (!jumpAttack) return;
      }

      if (attack && !chordWaiting(attack)) {
        let id;
        if (this.enabled("directionalAttacks") && (free||combo?.stage<3)) {
          const rising = attack.semantic === "UP" && p.vy > 0 && p.jumpAt != null &&
            this.now-p.jumpAt<=CONFIG.moves.risingInput+epsilon;
          if (rising) id=p.id+attackVariants.UP;
          else if (!p.y && (attack.semantic==="FORWARD"||attack.semantic==="DOWN")) id=p.id+attackVariants[attack.semantic];
        }
        if (id) {
          consume("attack");
          if(attack.log)attack.log.reason="已发动";
          this.startAction(p,id,p.facing);
          return;
        }
        if(free&&!air&&!attack.down&&this.enabled("attackV2")&&moves[p.id+"Turn"]&&
          this.now-(p.turnAt??-Infinity)<=CONFIG.moves.module.turn.recent){
          consume("attack");
          this.startAction(p,p.id+"Turn",p.facing);
          return;
        }
        if(!air&&!attack.down&&working?.moduleV2&&combo?.stage<3&&
          working.age<working.startup+working.active+CONFIG.moves.module.followThrough-epsilon)return;
        if (p.y) {
          if (!p.action) id = p.id + (attack.down ? "Slam" : "Air");
        } else if (attack.down) {
          if (free) id = p.id + "Low";
        } else if(combo?.id.endsWith("CrouchJ")&&combo.result==="hit") {
          id=p.id+"1";
        } else {
          switch (p.id) {
            case "prism":
              if (cancel(["prismFront"])) id = "prism2";
              const current = working?.id;
              const linking = p.prismLink;
              if ((free || working.phase === "recovery") && linking?.until >= this.now - epsilon &&
                (!this.enabled("attackV2")||linking.connected)){
                if (linking.id === "prism1") id = "prism2";
                if (linking.id === "prism2") id = forward && linking.connected ? "prismLift" : "prism3";
              }
              if (!id && (current === "prism1" || current === "prism2") && working.phase !== "recovery") return;
              if (free && !id) id = forward ? "prismFront" : "prism1";
              break;
            case "shear":
              if (p.shearConfirm && attack.time >= p.shearConfirm.hit &&
                this.now <= p.shearConfirm.hit + .61 && (!working || working.id === p.shearConfirm.id)) {
                id = attack.time - p.shearConfirm.hit <= .17 ? "shear2" : "shearLate";
              } else if (cancel(["shear1", "shearFront"])) id = "shear2";
              if (cancel(["shear2", "shearLate"])) id = forward ? "shearBranch" : "shear3";
              if (cancel(["shearBranch"])) id = "shear4";
              if (cancel(["shear4"])) id = "shear5";
              if (free && !id) id = forward ? "shearFront" : "shear1";
              break;
            case "edge":
              if (cancel(["edge1", "edgeFront"])) id = "edge2";
              if (cancel(["edge2"])) id = forward ? "edgeFront" : "edge3";
              if (free && !id) id = forward ? "edgeFront" : "edge1";
              break;
            case "pulse":
              if (cancel(["pulse1", "pulseFront"])) id = "pulse2";
              if (cancel(["pulse2"])) id = "pulse3";
              if (free && !id) id = forward ? "pulseFront" : "pulse1";
              break;
          }
        }
        if (id) {
          consume("attack");
          if(attack.log)attack.log.reason="已发动";
          this.startAction(p, id, this.lastTrain && attack.dir ? attack.dir : p.facing);
          if(p.action?.comboStage===3&&h.has("attack")){
            p.action.charge={tier:0};
            p.action.startup=Math.max(p.action.startup,CONFIG.moves.module.charge.prepare);
          }
          return;
        }
      }

      if (p.action||p.jump) return;
      p.guarding = !p.y && (h.has("guard") || p.wakeGuardUntil > this.now);
      if (p.guarding && !h.has("guard") && p.wakeGuardCrouching) p.crouching = true;
      if (!p.guarding && !p.crouching) {
        const wet = this.enabled("water") && !p.y && !p.domain && !opponent.domain && CONFIG.env.waterXs.some(x => Math.abs(x-p.x) <= CONFIG.env.waterWidth/2);
      if (wet && !horizontalInput && p.wetDirection) p.x = clamp(p.x + p.wetDirection * CONFIG.env.push * config.step, config.minX, config.maxX);
      p.wetDirection = wet ? horizontalInput : 0;
      const speed = (p.slowUntil>this.now ? .7 : 1) * (wet ? CONFIG.env.waterBoost : 1) * (opponent.domain && opponent.id === "shadow" ? CONFIG.domain.shadowSpeed : 1) * fighters[p.id].speed * (p.energy < config.lowEnergy ? 0.8 : 1) * (s.armor ? 1.25 : 1);
        p.x = clamp(p.x + horizontalInput * speed * config.step * (p.y ? 0.83 : 1), config.minX, config.maxX);
        p.walking = !!horizontalInput;
      }
    }

    directionalSkillReady(p,id) {
      if(this.enabled("skillV2")&&this.enabled("skills"))return this.enabled("directionalSkills")&&this.skillReady(p,id);
      return this.enabled("skills")&&this.enabled("directionalSkills")&&p.meter>=CONFIG.directionalSkills.cost&&
        this.now>=(p.skillTimes?.[id]??0)&&this.now>=(p.skillLock??0);
    }

    skillReady(p,id) {
      return this.now+epsilon>=Math.max(p.skillLock??0,moves[id]?.skillDirection?p.skillTimes?.[id]??0:p.abilityAt);
    }

    skillRequest(p,input) {
      if(this.enabled("directionalSkills")){
        const rising=input.semantic==="UP"&&(!p.y&&p.buffer.has("up")||
          p.y&&p.vy>0&&p.jumpAt!=null&&this.now-p.jumpAt<=CONFIG.moves.risingInput+epsilon);
        if(rising)return {id:p.id+"SkillUp",rising:true};
        if(!p.y&&input.semantic==="DOWN")return {id:p.id+"SkillDown"};
      }
      return {id:p.y?null:CONFIG.skills.neutral[p.id]};
    }

    rejectSkill(p,reason) {
      p.skillNotice={reason,until:this.now+CONFIG.skills.notice};
      this.emit("skill-denied",p,{reason});
    }

    trySkillV2(p,opponent,input,horizontalInput,holdingUp) {
      const {id,rising}=this.skillRequest(p,input);
      if(!id||!this.skillReady(p,id))return false;
      const tune=CONFIG.skills;
      const directional=!!moves[id].skillDirection;
      const threshold=directional?tune.directionCost:tune.cost;
      const enhanced=p.meter>=threshold, cost=enhanced?threshold:0;
      if(rising&&!p.y){
        p.buffer.delete("up");
        this.beginJump(p,horizontalInput,holdingUp);
      }
      p.buffer.delete("skill");
      this.startAction(p,id,p.facing,"skill");
      const a=p.action;
      if(id==="enhance"&&input.physical&&this.enabled("stanceMoves"))
        Object.assign(a,{name:"里香之手",rikaPalm:true,damage:moves.edge1.damage*1.15,range:105});
      p.meter-=cost;
      p.skillLock=this.now+tune.lock;
      const cooldown=enhanced?(moves[id].variantCooldown??CONFIG.skill.cooldown):(directional?tune.directionCooldown:tune.baseCooldown);
      if(directional)(p.skillTimes??={})[id]=this.now+cooldown;
      else p.abilityAt=this.now+cooldown;
      p.skillNotice=null;
      Object.assign(a,{skillV2:true,enhanced,cost,
        startup:Math.min(a.startup,a.projectile?tune.rangedStart:tune.start),recovery:Math.min(a.recovery,tune.miss)});
      if(a.projectile&&!a.speed){a.speed=590;a.range=a.speed*.68;}
      if(enhanced){
        a.damage*=tune.scale;
        if(!a.aimedMark&&!a.lowWave)a.range*=tune.scale;
        if(a.status==="upgrade")a.duration*=tune.scale;
        if(a.damage&&!a.launch&&!a.down){
          if(a.level==="low"||a.skillDirection==="DOWN")a.down=tune.strengthenDown;
          else if(!a.markHeight&&!a.skillMark)a.launch=tune.strengthenLaunch;
        }
      }
      this.aimSkill(p,opponent,a);
      this.emit("skill-cast",p,{move:id,category:a.category,enhanced,cost,cooldown,
        aim:a.aimAngle??null,startup:a.startup,active:a.active,recovery:a.recovery});
      return true;
    }

    aimSkill(p,opponent,action) {
      if(action.aimedMark||action.lowWave||action.fireArrow)return;
      if(!(action.projectile||action.skillMark||action.markHeight||p.id==="edge"&&action.skillDirection))return;
      const rules=CONFIG.skills, gap=(opponent.x-p.x)*action.facing;
      if(gap<=0)return;
      const base=action.angle??0, radians=Math.PI/180, theoretical=action.projectile ? Math.tan(base*radians)*gap : 0;
      const origin=action.projectile?p.y+(action.height??29):action.markHeight||p.y+42;
      const error=opponent.y+42-origin-theoretical;
      const desired=Math.atan2(opponent.y+42-origin,gap)/radians;
      if(Math.abs(error)>rules.bodyHeight[opponent.id]*rules.verticalTolerance||Math.abs(desired-base)>rules.aimDegrees)return;
      action.aimAngle=base+(desired-base)*rules.aimFraction;
      if(action.projectile)action.angle=action.aimAngle;
      if(action.skillMark||action.markHeight){
        const centre=p.x+action.facing*action.range*(action.skillMark?1:.78);
        if(Math.abs(centre-opponent.x)<=CONFIG.skill.radius)action.aimX=centre+(opponent.x-centre)*rules.aimFraction;
      } else if(!action.projectile&&action.minHeight!=null) {
        action.minHeight+=error*rules.aimFraction;
        action.maxHeight+=error*rules.aimFraction;
      }
    }

    startAction(p, id, facing = p.facing, inputKey = "attack") {
      const m = moves[id];
      const cost = this.enabled("skills") && inputKey === "skill" ? 0 : m.cost || 0;
      if (p.energy < cost - epsilon) {
        p.status.energyFlash = 0.35;
        this.emit("energy", p);
        return false;
      }
      if (cost) this.spend(p, cost);
      if (m.super) p.meter = 0;
      if (m.cooldown && !(this.enabled("skills") && inputKey === "skill")) p.abilityAt = this.now + m.cooldown;
      if (m.dashCooldown) p.dashAt = this.now + m.dashCooldown;
      const normal = /^(prism|shear|edge|pulse)([12345]|Front|Air|Low|Branch)$/.test(id);
      const sharpened = p.status.upgrade > 0 && (normal || id.startsWith("draw"));
      const enhancement=sharpened&&p.status.enhancedUpgrade?CONFIG.skills.scale:1;
      const speed = (normal && this.enabled("skills") && p.id === "pulse" ? 1 / (1 + (p.comboSpeed ?? 0) * CONFIG.skill.comboSpeed) : 1) * (normal && p.energy < config.lowEnergy ? 1.2 : 1) *
        (normal && p.status.armor ? 0.8 : 1) * (sharpened ? config.drawBonus.time : 1);
      const action = {
        ...m, id, inputKey, category:m.category ?? (inputKey==="skill"?"U":inputKey==="attack"&&!m.super&&!m.dash?"J":null), age: 0, startedAt: this.now,
        startup: this.enabled("guardSystem")&&m.normalThrow?CONFIG.guard.throwStartup:m.startup*speed, recovery: m.recovery * speed,
        damage: m.damage * (sharpened ? 1+(config.drawBonus.damage-1)*enhancement : 1),
        range: m.range + (sharpened ? config.drawBonus.range*enhancement : 0),
        phase: "startup", facing, sharpened, fromY: p.y,
      };
      if(this.enabled("attackV2")) {
        const basic=id.match(/^(pulse|prism|shear|edge)([123])$/);
        const rule=CONFIG.moves.module, width=CONFIG.moves.bodyWidths[p.id];
        if(basic){
          const phase=+basic[2];
          action.comboStage=phase;
          if(p.id!=="prism"){
            if(phase===3)Object.assign(action,rule.finisher[p.id]);
            const [startup,active,recovery]=rule.phases[p.id][phase-1];
            Object.assign(action,{startup:startup*speed,active,recovery:recovery*speed,
              stepDistance:width*rule.step[phase-1],stride:0,plantStep:true,moduleV2:true});
            if(phase<3)action.stun=Math.max(action.stun,rule.linkStun);
          }
        }
        if(action.damage&&!action.grab&&!action.projectile&&!action.line&&!action.super&&!p.y&&
          (action.comboStage||action.turnStrike||action.direction&&action.direction!=="UP")){
          const other=this.players[1-p.index], gap=(other.x-p.x)*facing;
          if(gap>=0&&gap<=width*rule.reach&&!(p.id==="prism"&&action.comboStage)){
            action.stepDistance=(action.stepDistance??0)+Math.min(width*rule.assist,Math.max(0,gap-config.bodyGap));
          }
        }
        p.turnAt=null;
        p.comboConfirm=null;
      }
      if(m.stanceSkill){
        const rule=CONFIG.skills, enhanced=p.meter>=rule.directionCost;
        p.meter-=enhanced?rule.directionCost:0;
        p.skillLock=this.now+rule.lock;
        action.skillCooldown=m.stanceCooldown??(enhanced?m.variantCooldown:rule.directionCooldown);
        (p.skillTimes??={})[id]=this.now+action.skillCooldown;
        action.skillV2=true;
        action.enhanced=enhanced;
        action.cost=enhanced?rule.directionCost:0;
        if(enhanced)action.damage*=rule.scale;
      }
      if(action.targetArea||action.aimedMark){
        action.originX=p.x;
        this.aimStanceArea(p,this.players[1-p.index],action);
        if(action.targetArea)action.warning=this.effect("stance-target-warning",p,action.aimX,0,action.startup,
          {range:CONFIG.moves.bodyWidths[p.id]*action.targetArea[2]/2});
      }
      if(action.swordDive)action.originX=p.x;
      if(action.aimedDraw){
        const width=CONFIG.moves.bodyWidths.edge;
        action.originX=p.x;
        const gap=(this.players[1-p.index].x-p.x)*facing;
        action.stepDistance=Math.min(clamp(gap-.4*width,.8*width,1.8*width),Math.max(0,gap-.4*width));
      }
      p.action = action;
      if(m.airDash)this.effect("blink",p,p.x,p.y+48,CONFIG.jump.dash,{x2:p.x+facing*CONFIG.moves.bodyWidths[p.id],y2:p.y+48});
      if (p.jump&&id.endsWith("Air")) {
        action.minHeight=-CONFIG.jump.airReachBelow;
        action.maxHeight=CONFIG.jump.airReachAbove;
        action.range*=CONFIG.jump.airReachScale;
        action.startup=Math.min(action.startup,CONFIG.jump.airStartupLimit);
      }
      if(p.jump&&m.slam)action.jumpDive=true;
      p.prismLink = null;
      p.shearConfirm = null;
      if (id === "shrineFinish") {
        this.effect("shrine-tell", p, p.x, 45, action.startup, { facing, range: action.range });
      }
      if (!m.dash || p.comboRecovering) p.wakeProtection = 0;
      p.linkId = "";
      p.linkUntil = 0;
      this.emit(m.super ? "super" : "action", p, { move: id, name: action.name, category:action.category });
      if(m.stanceSkill)this.emit("skill-cast",p,{move:id,category:action.category,enhanced:action.enhanced,
        cost:action.cost,cooldown:action.skillCooldown,startup:action.startup,active:action.active,recovery:action.recovery});
      if (action.line) this.queueLine(p, action, this.players[1 - p.index]);
      if (action.glow) this.effect("combo", p, p.x, p.y + 76, 0.32);
      if (superCutIns[id]) {
        const duration = superCutIns[id];
        this.cutIn ??= { entries: [], elapsed: 0, duration: 0 };
        this.cutIn.entries.push({ player: p.index, action });
        this.cutIn.duration = Math.max(this.cutIn.duration, duration);
      }
      return true;
    }

    spend(p, amount) {
      p.energy = Math.max(0, p.energy - amount);
      p.spentAt = this.now;
      if (p.energy < epsilon) {
        p.energy = 0;
        p.emptyPending = true;
      }
    }

    resolveDashCross(origins) {
      const [first, second] = this.players;
      const gap = config.bodyGap;
      let cross = this.dashCross;
      if (cross && cross.dashers.some(([p, action]) => p.action !== action)) {
        this.dashCross = null;
        return false;
      }
      if (!cross) {
        if (Math.abs(first.y - second.y) > 63) return false;
        const dashers = this.players.flatMap((p, i) => {
          const a = p.action, other = this.players[1 - i];
          const moving = a?.dash === "step" && a.phase === "active" || a?.dash === "blink" && a.newlyActive;
          const approaches = moving && !a.crossed && (origins[1 - i] - origins[i]) * a.facing >= 0 &&
            (other.x - p.x) * a.facing <= gap;
          return approaches ? [[p, a]] : [];
        });
        if (!dashers.length) return false;
        cross = this.dashCross = { dashers, origins, elapsed: 0 };
        for (const [, action] of dashers) action.crossed = true;
      }
      const [[p, action]] = cross.dashers;
      const other = this.players[1 - p.index], dir = action.facing;
      cross.elapsed += config.step;
      const instant = cross.dashers.some(([, a]) => a.dash === "blink");
      const t = instant ? 1 : Math.min(1, cross.elapsed / config.dashCrossTime);
      const eased = t * t * (3 - 2 * t);
      const both = cross.dashers.length === 2;
      const destination = clamp(both ? cross.origins[other.index] : other.x + dir * gap,
        config.minX + (dir < 0 ? 0 : gap), config.maxX - (dir < 0 ? gap : 0));
      const otherDestination = dir > 0 ? Math.min(both ? cross.origins[p.index] : other.x, destination - gap) :
        Math.max(both ? cross.origins[p.index] : other.x, destination + gap);
      p.x = cross.origins[p.index] + (destination - cross.origins[p.index]) * eased;
      if (both) other.x = cross.origins[other.index] + (otherDestination - cross.origins[other.index]) * eased;
      else if (t === 1) other.x = otherDestination;
      if (t === 1) this.dashCross = null;
      return true;
    }

    separate() {
      const [left, right] = this.players[0].x <= this.players[1].x ?
        this.players : [this.players[1], this.players[0]];
      if (Math.abs(left.y - right.y) > 63) return;
      const gap = config.bodyGap, separation = gap - (right.x - left.x);
      if (separation <= 0) return;
      const center = (left.x + right.x) / 2;
      left.x = clamp(center - gap / 2, config.minX, config.maxX - gap);
      right.x = left.x + gap;
    }

    advance(p, dt = config.step) {
      if (p.clutched) return;
      const j=CONFIG.jump, jump=p.jump, a=p.action;
      const hanging=a?.verticalSlam&&a.phase==="startup"&&(p.y>.11||a.age>0);
      if(jump&&p.y){
        if(jump.wantsShort&&!jump.cut&&p.vy>0&&!a?.airDash){
          const left=Math.max(config.step,j.short-(this.now-jump.at));
          p.vy=Math.min(p.vy,(j.gravity*left/2-p.y/left)+j.gravity*dt/2);
          jump.cut=true;
        }
        const correcting=(jump.steer??0)*fighters[p.id].speed*j.steer*dt;
        jump.speed=clamp(jump.speed+correcting,-fighters[p.id].speed*j.forward,fighters[p.id].speed*j.forward);
        if(hanging){
          p.vy=0;
        } else if(a?.verticalSlam&&a.phase==="active"){
          p.vy=-CONFIG.stance.slamSpeed;
        } else if(a?.swordDive&&a.phase==="active"){
          const gap=(this.players[1-p.index].x-p.x)*a.facing;
          a.diveAngle??=clamp(Math.atan2(Math.max(0,p.y-30),Math.max(.1,gap)),Math.PI/6,Math.PI/3);
          p.vy=-j.diveSpeed*Math.sin(a.diveAngle);
          p.x=clamp(p.x+a.facing*Math.min(j.diveSpeed*Math.cos(a.diveAngle)*dt,Math.max(0,gap-config.bodyGap)),config.minX,config.maxX);
        } else if(a?.airDash){
          const ease=t=>1-(1-clamp(t/j.dash,0,1))**2;
          const distance=CONFIG.moves.bodyWidths[p.id]*j.dashWidths;
          p.x=clamp(p.x+a.facing*distance*(ease(a.age+dt)-ease(a.age)),config.minX,config.maxX);
        } else if(a?.jumpDive && a.phase==="active"){
          p.vy=-j.diveSpeed;
          p.x=clamp(p.x+a.facing*j.diveSpeed*dt,config.minX,config.maxX);
        } else {
          p.x=clamp(p.x+jump.speed*dt,config.minX,config.maxX);
        }
      }
      if (!p.y) {
        p.lastGroundAt = this.now;
        p.spentCoyote = false;
        p.vy = Math.max(0, p.vy);
      }
      if ((p.y || p.vy > 0)&&!hanging) {
        p.vy -= (jump?j.gravity:config.gravity) * dt;
        p.y = Math.max(0, p.y + p.vy * dt);
        if (!p.y) {
          p.vy = 0;
          if(jump){
            p.jump=null;
            const landingMiss=a?.landingMiss&&!a.connected;
            p.hardLanding=!!(landingMiss||a?.jumpDive&&!a.connected);
            p.landingUntil=this.now+(landingMiss?a.landingMiss:p.hardLanding?j.diveMiss:j.landing);
            if(a?.verticalSlam&&!a.touched)a.landingImpactUntil=this.now+CONFIG.stance.slamWindow;
            if(a?.swordDive&&!a.connected)p.action=null;
            if(a?.airDash||a?.jumpDive||a?.id.endsWith("Air"))p.action=null;
            if(a?.connected&&a.id.endsWith("Air"))p.linkUntil=Math.max(p.linkUntil,this.now+j.airLink);
            this.emit("land",p,{diveMiss:p.hardLanding});
          }
          if (p.upWhiffLanding) {
            p.stun=Math.max(p.stun,CONFIG.moves.lateLanding);
            p.upWhiffLanding=false;
          }
          if (p.landBounce) {
            p.landBounce = false;
            p.y = .1;
            p.vy = config.airBounceSpeed;
            p.stun = Math.max(p.stun, .54);
            this.effect("bounce", p, p.x, 8, .27);
            this.emit("bounce", p);
          }
          if (p.landDown) {
            p.knockdown = Math.max(p.knockdown, p.landDown);
            p.landDown = 0;
            if (p.comboFall) this.comboLanding(p);
          }
        }
      }
      if (Math.abs(p.vx) > 1) {
        p.x = clamp(p.x + p.vx * dt, config.minX, config.maxX);
        p.vx *= p.y ? 0.99 : 0.88;
      }
      if(p.guardEvadeUntil && p.retreatFrom!=null){
        const g=CONFIG.guard,elapsed=Math.min(1,1-(p.guardEvadeUntil-this.now)/g.retreatTime);
        p.x=clamp(p.retreatFrom+p.retreatDirection*CONFIG.moves.bodyWidths[p.id]*g.retreatWidths*(1-(1-elapsed)**2),config.minX,config.maxX);
        if(elapsed===1)p.retreatFrom=null;
      }
      if (!a||p.action!==a) return;
      if(a.charge){
        a.age=Math.min(a.age+dt,a.startup-dt);
        return;
      }
      const lastAge = a.age;
      a.age += dt;
      const nowActive = a.age + epsilon >= a.startup;
      a.phase = !nowActive ? "startup" : a.age < a.startup + a.active - epsilon ? "active" : "recovery";
      a.newlyActive = nowActive && lastAge < a.startup - epsilon;
      if (a.id === "prism1" || a.id === "prism2") {
        if (a.phase === "recovery" && lastAge < a.startup+a.active-epsilon) {
          p.prismLink = { id: a.id, connected: a.connected||p.comboConfirm?.id===a.id, until: this.now + CONFIG.characters.gojo.basic.linkWindow };
        }
      }
      if (a.direction==="UP" && a.phase==="recovery" && lastAge<a.startup+a.active-epsilon && !a.touched) {
        if (p.y) p.upWhiffLanding=true;
        else p.stun=Math.max(p.stun,CONFIG.moves.lateLanding);
      }
      if ((a.plantStep || a.stepDistance) && lastAge < a.startup - epsilon) {
        const other = this.players[1 - p.index];
        const progress = age => 1 - (1-Math.min(1,age/a.startup))**2;
        const stride = a.stepDistance ? a.stepDistance * (progress(a.age)-progress(lastAge)) :
          a.stride * Math.max(0, Math.min(dt, a.startup - lastAge));
        const gap = (other.x - p.x) * a.facing;
        const clearance = a.aimedDraw?Math.max(0,gap-CONFIG.moves.bodyWidths.edge*.4):Math.abs(other.y - p.y) <= 63 && !(a.moduleV2&&gap<0)
          ? Math.max(0, gap - config.bodyGap - (a.moduleV2?0:12))
          : stride;
        const previous = p.x;
        p.x = clamp(p.x + a.facing * Math.min(stride, clearance), config.minX, config.maxX);
        if (a.stepDistance) a.stepTravel = (a.stepTravel ?? 0) + (p.x-previous)*a.facing;
      }
      if (!a.plantStep && a.stride && (a.dash ? a.phase === "active" && !a.crossed : a.phase !== "recovery")) {
        p.x = clamp(p.x + a.facing * a.stride * dt * (a.dash ? 1 : a.phase === "startup" ? 1 : .32), config.minX, config.maxX);
      }
      if (a.dash === "blink" && a.newlyActive) {
        const from = p.x;
        p.x = clamp(p.x + a.facing * a.distance, config.minX, config.maxX);
        this.effect("blink", p, from, p.y + 50, 0.23, { x2: p.x, y2: p.y + 50 });
      }
      if (a.slam && !a.jumpDive && a.phase === "active" && !a.landed) {
        if (p.y) p.vy = Math.min(p.vy, -570);
        else {
          a.landed = a.age;
          this.effect("slam-land", p, p.x, 5, .23, { facing: a.facing, fighter: p.id });
        }
      }
      if (a.dive && a.phase === "active" && (p.y || a.newlyActive || !a.landed)) {
        p.x = clamp(p.x + a.facing * 480 * dt, config.minX, config.maxX);
        if (p.y) p.vy = Math.min(p.vy, -690);
        else a.landed = a.age;
      }
    }

    aimStanceArea(p,target,a) {
      const width=CONFIG.moves.bodyWidths[p.id], [min,max]=a.targetArea??[.5,3];
      a.aimX=clamp(a.originX+a.facing*clamp((target.x-a.originX)*a.facing,min*width,max*width),config.minX,config.maxX);
      if(a.warning)a.warning.x=a.aimX;
    }

    updateAction(p, opponent, impacts) {
      const a = p.action;
      if (!a) return;
      const width=CONFIG.moves.bodyWidths[p.id];
      if(a.trackUntil && a.age<=a.trackUntil+epsilon)this.aimStanceArea(p,opponent,a);
      if(a.landingImpactUntil !== undefined && this.now <= a.landingImpactUntil + epsilon) {
        const radius=width*CONFIG.stance.slamRadius;
        if(!a.landingImpactShown){
          a.landingImpactShown=true;
          a.touched=true;
          this.effect("stance-ring",p,p.x,5,.23,{range:radius});
        }
        const dx=(opponent.x-p.x)*a.facing;
        if(dx>=0&&dx<=radius&&opponent.y<=35){
          delete a.landingImpactUntil;
          impacts.push({source:p,target:opponent,facing:a.facing,
            move:{...a,id:"pulseSlamWave",damage:a.damage*CONFIG.stance.slamScale,verticalSlam:false,down:0,stun:.12,level:"mid"}});
        }
      }
      if (a.newlyActive) {
        if(a.rikaDrop||a.rikaHand||a.rikaPalm){
          const centre=a.aimX??p.x+a.facing*a.range;
          const variant=a.rikaDrop?"rika_body_down":a.rikaHand?"rika_hand_up":"rika_palm";
          this.effect("stance-rika",p,a.rikaPalm?p.x:centre,0,a.active+.14,{variant,range:width,facing:a.facing});
        }
        if(a.repulsion)this.projectiles=this.projectiles.filter(q=>q.owner===p.index||
          Math.hypot(q.x-p.x,q.y-p.y)>a.range);
        if(a.targetArea&&!a.rikaHand&&!a.rikaDrop)this.effect("stance-column",p,a.aimX,0,a.active,
          {range:width*a.targetArea[2]/2,height:CONFIG.skills.bodyHeight[p.id]*a.targetArea[3]});
        if(a.radial)this.effect("stance-ring",p,p.x,p.y+34,.23,{range:a.range});
        if(a.markHeight||a.skillMark){
          const owned=this.zones.filter(z=>z.owner===p);
          if(owned.length>=CONFIG.skill.limit)this.zones.splice(this.zones.indexOf(owned[0]),1);
          const x=a.aimX??p.x+a.facing*a.range*(a.skillMark?1:.78);
          this.zones.push({owner:p,mark:true,x:clamp(x,config.minX,config.maxX),
            radius:CONFIG.skill.radius*(a.enhanced?CONFIG.skills.scale:1)*(a.aimedMark?1.3:1),
            y:a.markHeight,armedAt:a.aimedMark?this.now+.18:0,until:this.now+(a.aimedMark?.9:CONFIG.skill.markDelay),move:a});
        }
        if (a.id === "prism1" || a.id === "prism2") this.effect("gojo-trail", p, p.x, p.y+66, .12, { facing: a.facing, move: a.id });
        if (p.status.summon && a.damage && !a.super && !a.normalThrow && !a.dash) {
          const summon = p.status.summon;
          if (!summon.holdUntil && !summon.action && this.now >= summon.readyAt - epsilon) {
            summon.swipeUntil = this.now + .18;
          }
        }
        if (a.projectile) this.spawnProjectile(p, a);
        if (a.status) this.activateStatus(p, a);
      }
      if (a.phase === "active" && a.damage && !a.markHeight && !a.skillMark && !a.projectile && !a.line && !a.touched && !a.dash) {
        if (a.newlyActive) this.effect(a.pull ? "pull" : a.dive ? "dive" : "strike", p, p.x,
          p.y + 42, a.active + .08, { x2: p.x + a.range * a.facing, y2: p.y + 42, range: a.range,
            facing: a.facing, move: a.id, fighter: p.id, upgraded: p.status.upgrade > 0 });
        const lowPull = a.pull && opponent.pulled && opponent.stun;
        const validEcho = !a.echo || opponent.status.mark && opponent.markOwner === p.index &&
          Math.abs(p.x - opponent.x) >= config.drawBonus.minimumEchoRange;
        const inRange=!a.targetArea&&(a.rikaDrop||a.rikaHand) ?
          Math.abs(opponent.x-(p.x+a.facing*a.range))<=width/2&&(opponent.x-p.x)*a.facing>=0&&opponent.y<=(a.rikaDrop?140:48) :
          this.inRange(p.x, p.y, a.facing, a, opponent);
        if (!lowPull && validEcho && inRange) {
          a.touched = true;
          impacts.push({ source: p, target: opponent, move: a, facing: a.facing, action: a });
        }
        const summon = opponent.status.summon;
        if (!a.echo && !a.summonHit && summon?.action?.phase === "startup" &&
          this.inRange(p.x, p.y, a.facing, a, summon)) {
          this.interruptSummon(p, summon, a.id);
          a.summonHit = true;
        }
      }
      if (this.relic && a.phase === "active" && a.damage && !a.super && !a.grab && !a.line &&
        !a.projectile && !a.relicHit && this.inRange(p.x, p.y, a.facing, a, this.relic)) {
        a.relicHit = true;
        this.strikeRelic(p, a.facing, 610, a.slam ? 55 : 235);
      }
      if (a.age >= (a.landed ? a.landed + a.recovery : a.startup + a.active + a.recovery) - epsilon) {
        p.action = null;
        this.faceOpponent(p, opponent);
      }
    }

    inRange(x, y, facing, a, target) {
      const dx = (target.x - x) * facing;
      if(a.targetArea){
        const width=a.rikaDrop||a.rikaHand?CONFIG.moves.bodyWidths.edge:CONFIG.moves.bodyWidths.shear;
        const height=a.rikaDrop||a.rikaHand?CONFIG.skills.bodyHeight.edge:CONFIG.skills.bodyHeight.shear;
        const [min,max,span,tall]=a.targetArea, origin=a.originX??x, from=(target.x-origin)*facing;
        const centre=a.aimX??origin+facing*clamp(from,min*width,max*width);
        return dx>=-CONFIG.facingTolerance&&from>=-CONFIG.facingTolerance&&from<=max*width+epsilon&&
          Math.abs(target.x-centre)<=span*width/2+epsilon&&target.y<=tall*height+epsilon&&
          (a.groundOnly===undefined||target.y<=a.groundOnly*height+epsilon);
      }
      if(a.repulsion)return dx>=-CONFIG.facingTolerance&&Math.hypot(dx,target.y-y)<=a.range+epsilon;
      if(a.aimedDraw&&(target.x-a.originX)*facing>a.range+epsilon)return false;
      if (dx < -CONFIG.facingTolerance || dx > a.range + epsilon) return false;
      if(a.verticalSlam)return y-target.y>=-5&&y-target.y<=CONFIG.stance.slamDrop;
      if(a.swordDive) {
        if(target.y>epsilon||(target.x-(a.originX??x))*facing>a.range+epsilon)return false;
        const width=CONFIG.moves.bodyWidths.edge, drop=Math.max(0,y-30);
        const angle=a.diveAngle??clamp(Math.atan2(drop,Math.max(.1,dx)),Math.PI/6,Math.PI/3);
        const along=dx*Math.cos(angle)+drop*Math.sin(angle);
        const cross=Math.abs(drop*Math.cos(angle)-dx*Math.sin(angle));
        return along<=a.range+width*.30&&cross<=width*.30;
      }
      if (a.grab) return target.y <= 1;
      if(this.enabled("jumpV2")&&(a.antiAir||a.skillDirection==="UP")&&target.jump&&
        this.now-target.jump.at<CONFIG.jump.antiAirGrace-epsilon)return false;
      if(target.jump&&!y&&(a.category==="J"||a.direction==="FORWARD")&&a.level==="mid"&&!a.launch&&
        target.y>CONFIG.jump.groundReach)return false;
      if (a.minHeight!==undefined) return target.y-y>=a.minHeight && target.y-y<=a.maxHeight;
      if (a.slam) return y - target.y <= a.maxY && target.y - y <= 42;
      if (a.dive) return target.y <= y + 88 && y - target.y <= 85;
      if (a.maxY !== undefined) return Math.abs(target.y - y) <= a.maxY;
      if (a.level === "overhead") return target.y <= y + 90 && y - target.y <= 112;
      return target.y - y <= (a.id === "shear4" || a.id === "shear5" ? 125 : 74) &&
        y - target.y <= 86;
    }

    activeSuper(p) {
      return p.status.field || p.status.fieldFinish || p.status.summon || p.status.armor;
    }

    activateStatus(p, a) {
      if (a.status === "summon") {
        p.status.summon = {
          x: p.x, y: 0, facing: p.facing, remaining: a.duration, charges: config.summonCharges,
          readyAt: this.now, action: null,
        };
      } else {
        p.status[a.status] = a.duration;
        if(a.status==="upgrade")p.status.enhancedUpgrade=!!a.enhanced;
        if (a.status === "field") {
          p.status.fieldPulses = 0;
          p.status.fieldCenter = p.x;
          for (const delay of [.42, .96]) {
            this.pending.push({ type: "shrine", source: p, due: this.now + delay,
              move: { ...moves.shrinePulse, id: "shrinePulse" } });
          }
        }
        if (a.status === "upgrade") p.echoAt = this.now + config.drawBonus.echoDelay;
      }
      this.effect(a.status, p, p.x, p.y + 45, .38);
    }

    readSummonHold(p) {
      const s = p.status.summon;
      if (!s) return;
      const skill = p.buffer.get("skill"), superPress = p.buffer.get("super");
      const chord = skill && superPress && Math.abs(skill.time - superPress.time) <= config.chord + epsilon;
      if (!chord && !(skill && p.previous.has("super")) && !(superPress && p.previous.has("skill"))) return;
      p.buffer.delete("skill");
      p.buffer.delete("super");
      s.swipeUntil = 0;
      if (s.charges) s.holdUntil = this.now + .32;
    }

    startSummonAction(p, s, opponent, id) {
      s.facing = towards(s.x, opponent.x) || s.facing;
      s.action = { ...moves[id], id, age: 0, facing: s.facing, phase: "startup" };
      s.charges--;
      s.readyAt = this.now + config.summonInterval;
      this.effect(id, p, s.x, 40, s.action.startup, { x2: s.x + s.facing * s.action.range, y2: 40, facing: s.facing });
      this.emit("action", p, { move: id, name: s.action.name, x: s.x, y: 45 });
    }

    advanceSummon(p, opponent) {
      const s = p.status.summon;
      if (!s) return;
      s.interrupted = Math.max(0, (s.interrupted || 0) - config.step);
      if (s.holdUntil < this.now) s.holdUntil = 0;
      if (s.swipeUntil < this.now) s.swipeUntil = 0;
      const a = s.action;
      if (!a) {
        const side = towards(opponent.x, p.x) || -p.facing;
        const destination = clamp(opponent.x + side * config.summonSpacing, config.minX, config.maxX);
        const travel = config.summonFollowSpeed * config.step;
        s.x += clamp(destination - s.x, -travel, travel);
        s.facing = towards(s.x, opponent.x) || -side;
        const id = s.holdUntil ? "summonGrab" : s.swipeUntil ? "summonSwipe" : null;
        if (!id || s.interrupted || !s.charges || this.now < s.readyAt - epsilon) return;
        if (!this.inRange(s.x, 0, s.facing, moves[id], opponent)) return;
        if (id === "summonGrab" && !this.throwable(opponent)) return;
        s.holdUntil = s.swipeUntil = 0;
        this.startSummonAction(p, s, opponent, id);
        return;
      }
      a.age += config.step;
      if (a.age + epsilon >= a.startup) {
        a.phase = a.age < a.startup + a.active - epsilon ? "active" : "recovery";
      }
      if (a.age >= a.startup + a.active + a.recovery - epsilon) s.action = null;
    }

    updateSummon(p, opponent, impacts) {
      const s = p.status.summon;
      const a = s?.action;
      if (!a) return;
      if (a.phase === "active" && !a.touched && this.inRange(s.x, 0, a.facing, a, opponent)) {
        if (!a.grab || this.throwable(opponent)) {
          a.touched = true;
          impacts.push({ source: p, target: opponent, move: a, facing: a.facing, summon: s });
        }
      }
    }

    interruptSummon(p, summon, id) {
      summon.action = null;
      summon.interrupted = .26;
      this.effect("block", p, summon.x, 48, .19);
      this.emit("summon-interrupt", p, { target: 1 - p.index, x: summon.x, y: 48, move: id });
    }

    queueLine(p, a, target) {
      const powered = p.status.field > 0;
      const t = config.diagonal;
      const angle = (powered ? t.poweredAngle : t.angle) * Math.PI / 180;
      if (a.line === "horizontal") {
        const line = { origin: p.x, x: 0, y: 27, x2: config.width, y2: 27, width: 10, facing: a.facing, horizontal: true };
        const warning = this.effect("horizontal-warning", p, line.x, line.y, a.startup, line);
        this.pending.push({ type: "line", due: this.now + a.startup, source: p, move: a,
          line, warning, field: powered, facing: a.facing });
        return;
      }
      const y2 = t.height;
      const slope = a.facing * Math.tan(angle);
      const centerHeight = target.y + (target.crouching ? 31 : 53);
      const x = target.x + slope * centerHeight;
      const x2 = x - slope * y2;
      const delay = powered ? t.poweredDelay : t.delay;
      const line = { origin: p.x, x, y: 0, x2, y2, width: powered ? 25 : 21, facing: a.facing,
        aimX: target.x, aimY: centerHeight };
      const warning = this.effect("diagonal", p, x, 0, delay, line);
      this.pending.push({ type: "line", due: this.now + delay, source: p,
        move: { ...a, damage: powered ? 12 : a.damage }, line, warning, field: powered, facing: a.facing });
    }

    spawnProjectile(p, a) {
      const beam = a.projectile === "beam";
      const blue = a.projectile === "blueOrb";
      const violet = a.projectile === "violetOrb";
      const target=this.players[1-p.index];
      const originY=a.height!==undefined?p.y+a.height:beam?60:29;
      const delta=(target.x-p.x)*a.facing;
      const angle=a.fireArrow?this.fireAngle(originY,target,delta):(a.angle??0)*Math.PI/180;
      const projectile = {
        type: a.projectile, origin: p.x, x: p.x + (a.fireArrow||a.lowWave?0:30) * a.facing, y:originY, radius: a.fireArrow?CONFIG.moves.bodyWidths.shear*.35:beam ? 63 : blue ? 11 : 14,
        life: a.speed?a.range/(a.speed*Math.cos(angle)):beam?1.2:blue?1.55:.68, facing: a.facing, owner: p.index,
        speed: a.speed?a.speed*Math.cos(angle):beam?1430:blue?365:violet?605:590,
        vy:a.speed?a.speed*Math.sin(angle):0,
        move: { ...a, level: a.template?a.level:"mid" }, field: false,
      };
      if(a.fireArrow)Object.assign(projectile,{angle,steerUntil:this.now+.15});
      this.projectiles.push(projectile);
      this.emit("projectile", p, { move: a.id, x: projectile.x, y: projectile.y });
    }

    fireAngle(y,target,gap){
      const drop=y-(target.y+(target.crouching?30:48));
      return drop<=8?0:-clamp(Math.atan2(drop,Math.max(1,gap)),Math.PI/9,Math.PI*7/18);
    }

    updateProjectiles(impacts) {
      const dt = config.step;
      this.projectiles = this.projectiles.filter(q => {
        const source = this.players[q.owner];
        const target = this.players[1 - q.owner];
        const previous = q.x;
        if(q.move.fireArrow&&this.now<=q.steerUntil+epsilon){
          const gap=(target.x-q.x)*q.facing;
          if(gap>0){
            const desired=this.fireAngle(q.y,target,gap), limit=4*Math.PI/180;
            q.angle+=clamp(desired-q.angle,-limit,limit);
            q.speed=q.move.speed*Math.cos(q.angle);
            q.vy=q.move.speed*Math.sin(q.angle);
          }
        }
        q.x += q.speed * q.facing * dt;
        q.y += (q.vy??0)*dt;
        q.life -= dt;
        const collides = (x, y, h) =>
          (x - q.origin) * q.facing >= -CONFIG.facingTolerance &&
          (x - previous) * q.facing >= -CONFIG.facingTolerance &&
          x >= Math.min(previous, q.x) - q.radius && x <= Math.max(previous, q.x) + q.radius &&
          q.y + q.radius >= y + 3 && q.y - q.radius <= y + h;
        const distance=(target.x-q.origin)*q.facing;
        const bounded=!q.move.fireArrow&&!q.move.lowWave||distance<=q.move.range+epsilon;
        const contact=bounded&&collides(target.x,target.y,target.crouching?60:105)&&!this.invulnerable(target);
        if(q.move.fireArrow&&(contact||q.y<=0)){
          const radius=CONFIG.moves.bodyWidths.shear*CONFIG.stance.fireRadius;
          this.effect("stance-ring",source,q.x,Math.max(4,q.y),.28,{range:radius,fire:true});
          if(contact)impacts.push({source,target,move:q.move,facing:q.facing});
          if(contact||bounded&&(target.x-q.origin)*q.facing>=-CONFIG.facingTolerance&&Math.hypot(target.x-q.x,target.y+28-q.y)<=radius){
            impacts.push({source,target,facing:q.facing,move:{...q.move,id:"shearFireSplash",
              damage:moves.shear1.damage*CONFIG.stance.fireSplash*(q.move.enhanced?CONFIG.skills.scale:1),unscaled:true,push:0}});
          }
          return false;
        }
        if (contact) {
          impacts.push({ source, target, move: q.move, field: q.field, facing: q.facing });
          return false;
        }
        const summon = target.status.summon;
        if (summon?.action?.phase === "startup" && collides(summon.x, 0, 110)) {
          this.interruptSummon(source, summon, q.move.id);
          return false;
        }
        return q.life > 0 && (!(q.move.fireArrow||q.move.lowWave)||(q.x-q.origin)*q.facing<=q.move.range+q.radius) && q.x > config.minX - 95 && q.x < config.maxX + 95;
      });
    }

    updatePending(impacts) {
      this.pending = this.pending.filter(entry => {
        if (entry.move?.id === "wave" && entry.line?.horizontal && entry.source.action !== entry.move) {
          this.effects = this.effects.filter(effect => effect !== entry.warning);
          return false;
        }
        if (entry.due > this.now + epsilon) return true;
        const target = this.players[1 - entry.source.index];
        if (entry.type === "line") {
          const line = entry.line;
          this.effects = this.effects.filter(effect => effect !== entry.warning);
          this.effect(line.horizontal ? "horizontal-hit" : "diagonal-hit", entry.source, line.x, line.y, line.horizontal ? .12 : .24, line);
          if (entry.move.id === "wave" && this.relic && Math.abs(this.relic.y - line.y) <= line.width + 10) {
            this.strikeRelic(entry.source, entry.facing, 815, 75);
          }
          if (this.lineHits(line, target)) impacts.push({ ...entry, target });
          const summon = target.status.summon;
          if (summon?.action?.phase === "startup" && this.lineHits(line, summon)) {
            this.interruptSummon(entry.source, summon, entry.move.id);
          }
        } else if (entry.type === "shrine") {
          const {source} = entry, status = source.status;
          if (status.field > 0) {
            status.fieldPulses++;
            this.effect("shrine-pulse", source, status.fieldCenter, 42, .22, { range: config.shrineRadius });
            if (Math.abs(target.x-status.fieldCenter) <= config.shrineRadius && target.y <= 108) {
              impacts.push({ ...entry, target, facing: towards(source.x,target.x) || source.facing });
            }
          }
        } else if (!entry.cancelled) {
          impacts.push({ ...entry, target });
        }
        return false;
      });
    }

    updateShowcase(impacts) {
      const r = CONFIG.skill, d = CONFIG.domain;
      for (const p of this.players) {
        const opponent = this.players[1-p.index], domain = p.domain;
        if (!domain) continue;
        if (this.now >= domain.until || !p.hp) { p.domain = null; this.clearKanpo(); continue; }
        if (this.now < domain.next || p.id !== "shear") continue;
        const shadow = p.id === "edge";
        domain.next += shadow ? d.shadowInterval : d.slashInterval;
        const facing = towards(p.x, opponent.x) || p.facing;
        if (shadow) this.push(p, opponent, -facing, d.pull);
        this.damage(p, opponent, { super: true, domain: true }, (shadow ? d.shadowDamage : d.slashDamage) / CONFIG.damageScale);
        this.effect("hit", p, opponent.x, opponent.y + 50, CONFIG.hitstop.flashLife, { facing });
      }
      this.zones = this.zones.filter(zone => {
        const target = this.players[1-zone.owner.index];
        const radius=zone.radius??r.radius;
        if(zone.armedAt>this.now+epsilon)return true;
        const move=zone.move;
        const validSide=!move?.aimedMark||((target.x-move.originX)*move.facing>=-CONFIG.facingTolerance&&
          (target.x-move.originX)*move.facing<=move.range+epsilon);
        const near = validSide&&Math.abs(target.x - zone.x) <= radius && (zone.y ? Math.abs(target.y+42-zone.y)<=radius : !target.y);
        if (!zone.mark && this.now >= zone.until) return false;
        if (!near && this.now < zone.until) return true;
        if (zone.mark && validSide && (zone.y ? near : Math.abs(target.x-zone.x)<=radius&&target.y<=radius)) impacts.push({ source: zone.owner, target, facing: towards(zone.x,target.x) || zone.owner.facing,
          move: zone.move ?? { ...moves.prism1, id: "showcaseMark", category:"U", damage: r.damage, level: "mid" } });
        if (near && !zone.mark) {
          if (this.invulnerable(target)) return true;
          target.boundUntil = this.now + r.bind;
        }
        this.effect("hit", zone.owner, zone.x, 24, CONFIG.hitstop.flashLife);
        return false;
      });
    }

    lineHits(line, target) {
      if (line.origin !== undefined && (target.x-line.origin)*line.facing < -CONFIG.facingTolerance) return false;
      if (line.horizontal) return target.y + 6 <= line.y + line.width;
      const low = target.y + 6;
      if (low > line.y2) return false;
      const high = Math.min(line.y2, target.y + (target.crouching ? 60 : 105));
      const upperX = line.x + (line.x2 - line.x) * high / line.y2;
      const lowerX = line.x + (line.x2 - line.x) * low / line.y2;
      const thickness = line.width * Math.hypot(line.x2 - line.x, line.y2) / line.y2;
      return target.x >= Math.min(upperX, lowerX) - thickness &&
        target.x <= Math.max(upperX, lowerX) + thickness;
    }
    invulnerable(p) {
      const span = p.action?.invuln;
      return p.knockdown || p.rise || p.landDown || p.wakeProtection > epsilon ||
        this.cutIn?.entries.some(entry => entry.player === p.index) || (span && p.action.phase !== "recovery" &&
        p.action.age >= span[0] - epsilon && p.action.age <= span[1] + epsilon);
    }

    infinityReady(p, crouching) {
      return p.id === "prism" && this.now >= p.shieldAt - epsilon && p.energy > 0 &&
        !p.action && !p.stun && !p.blockstun && !p.knockdown && !p.rise && !p.y &&
        !p.status.exhausted && !crouching;
    }

    updateClutch() {
      const c = this.clutch;
      if (!c) return;
      const { source, target, move, facing } = c;
      if (source.stun || target.stun || !source.hp || !target.hp) {
        source.clutched = target.clutched = false;
        this.clutch = null;
        return;
      }
      const response = target.buffer.get("grab");
      const validTech = response && response.time >= c.ends - (this.enabled("guardSystem")?CONFIG.guard.throwTech:config.throwTech) - epsilon && response.time <= c.ends + epsilon;
      if (!validTech && this.now < c.ends - epsilon) return;
      source.clutched = target.clutched = false;
      this.clutch = null;
      source.action = null;
      if (validTech) {
        target.buffer.delete("grab");
        target.action = null;
        target.jump = null;
        source.blockstun = target.blockstun = .19;
        source.vx = -facing * 340;
        target.vx = facing * 340;
        this.effect("block", target, target.x, 49, .23);
        this.emit("throw-tech", target, { target: source.index });
        return;
      }
      this.damage(source, target, move, move.damage);
      this.floorTarget(target, .45);
      source.blockstun = .29;
      source.vx = -facing * 520;
      target.vx = facing * 850;
      this.effect("hit", source, target.x, 48, .25, { facing, move: move.id });
      this.emit("hit", source, { target: target.index, move: move.id, damage: target.lastDamage, x: target.x, y: 48 });
    }

    throwable(p) {
      return p.y < 1 && !p.stun && !p.blockstun && !p.knockdown && !p.rise && !p.action &&
        !p.status.exhausted && !p.grabbed && !p.clutched;
    }

    prepareImpact(impact) {
      const { target: p, move: m } = impact;
      const unavoidable = !!m.unavoidable;
      impact.counter = m.counterBonus && !!p.action && p.action.phase !== "recovery";
      impact.punish = m.punishBonus && p.action?.phase === "recovery";
      const canThrow = this.throwable(p) || m.normalThrow && p.action?.normalThrow &&
        p.action.phase !== "recovery" && !p.clutched;
      impact.sourceMeterLocked = !!this.activeSuper(impact.source);
      impact.targetMeterLocked = !!this.activeSuper(p);
      const airborneGrace=p.jump&&(m.antiAir||m.skillDirection==="UP")&&this.now-p.jump.at<CONFIG.jump.antiAirGrace-epsilon;
      if (!p.hp || airborneGrace || p.comboFall || p.comboRecovering && p.wakeProtection > epsilon || !unavoidable && (this.invulnerable(p) || p.guardEvadeUntil>this.now&&!m.projectile&&!m.line&&!m.super || m.grab && !canThrow)) {
        impact.result = "miss";
      } else if (!unavoidable && !m.grab && p.guarding &&
        (m.level === "mid" || m.level === "low" && p.crouching || m.level === "overhead" && !p.crouching)) {
        impact.perfect=this.enabled("guardSystem")&&!m.super&&!m.domain&&p.perfectUntil>=this.now-epsilon;
        impact.result = "block";
      } else if (!unavoidable && !m.grab && !m.super && p.status.infinityReady &&
        this.infinityReady(p, p.crouching)) {
        impact.result = "parry";
      } else {
        impact.result = "hit";
      }
    }

    applyGuard({source,target,move:m,perfect}) {
      const g=CONFIG.guard;
      target.lastGuardPressure=this.now;
      if(perfect) {
        target.perfectUntil=0;
        target.blockstun=0;
        source.stun=Math.max(source.stun,g.punish);
        source.action=null;
        this.resources.gain(target,g.reward);
        this.timing.perfect=g.slow;
        this.timing.perfectCarry=0;
        this.effect("parry",target,target.x,target.y+50,.24);
        this.emit("perfect-guard",target,{target:source.index,move:m.id});
        return;
      }
      const cost=m.projectile?g.projectile:m.skillDirection||m.category==="U"?g.skill:m.direction?g.direction:g.normal;
      target.guardMeter=Math.max(target.guardProtectedUntil>this.now?1:0,target.guardMeter-cost*(m.guardScale??1)-(m.extraGuard??0));
      if(target.guardMeter===0){
        target.guardBreakUntil=this.now+g.breakStun;
        target.stun=Math.max(target.stun,g.breakStun);
        target.guarding=false;
        target.buffer.clear();
        this.emit("guard-break",target,{target:source.index});
        this.effect("hit",target,target.x,target.y+50,.32);
      }
    }

    applyImpact(impact) {
      const { source, target, move: m, action, facing, result } = impact;
      if (result === "miss" || target.comboFall) return;
      const x = target.x, y = target.y + 50;
      if (result === "block") {
        if(this.enabled("guardSystem"))this.applyGuard(impact);
        if(!impact.perfect)this.confirmCombo(source,action,"block");
        const basic = action?.inputKey === "attack" && m.id.startsWith(source.id) &&
          /(?:1|2|3|Front|Low|Air|Late|DirForward|DirDown|DirUp)$/.test(m.id);
        if (!basic) target.guardRead = null;
        if (CONFIG.features.kanpo && !this.lastTrain && basic) {
          const read = target.guardRead;
          const count = read?.move === m.id && read.until >= this.now ? read.count + 1 : 1;
          if (count >= CONFIG.guardRead.repetitions) {
            target.guardRead = null;
            target.readSuccessUntil = this.now + .55;
            target.blockstun = 0;
            source.action = null;
            source.comboConfirm = null;
            source.stun = Math.max(source.stun, CONFIG.guardRead.stagger);
            source.prismLink = null;
            source.linkUntil = 0;
            source.buffer.clear();
            this.effect("parry", target, x, y, .32);
            this.emit("guard-read", target, { target: source.index, move: m.id });
            return;
          }
          target.guardRead = { move: m.id, count, until: this.now + CONFIG.guardRead.memory };
        }
        if(impact.perfect||target.guardBreakUntil>this.now)return;
        target.blockstun = Math.max(target.blockstun, m.super ? .23 : .15);
        this.push(source, target, facing, m.line === "horizontal" ? 0 : 29);
        this.hitstop = Math.max(this.hitstop, .025);
        this.effect("block", target, x, y, .23, { facing });
        this.emit("block", source, { target: target.index, move: m.id, x, y, blocked: true });
        return;
      }
      if (result === "parry" && target.status.infinityReady) {
        this.spend(target, Math.min(target.energy, config.prismShieldCost));
        target.shieldAt = this.now + config.prismShieldInterval;
        target.status.energyFlash = .37;
        target.status.infinityReady = false;
        this.effect("parry", target, x, y, .32);
        this.emit("parry", target, { target: source.index, move: m.id, x, y, blocked: true });
        return;
      }

      if (m.normalThrow) {
        if (this.clutch || source.stun || target.stun) return;
        if (target.action?.normalThrow) {
          target.buffer.set("grab", { time: this.now });
        }
        source.clutched = target.clutched = true;
        source.vx = target.vx = 0;
        this.clutch = { source, target, move: m, facing, ends: this.now + (this.enabled("guardSystem")?CONFIG.guard.throwTech:config.throwTech) };
        this.emit("throw-hold", source, { target: target.index, x, y });
        return;
      }

      const scale = m.unscaled ? 1 : getScale(target.combo);
      target.guardRead = null;
      this.damage(source, target, m, (m.damage * (m.airMultiplier && target.y>0 ? m.airMultiplier/CONFIG.moves.UP.multiplier : 1) + (impact.counter ? m.counterBonus : 0) + (impact.punish ? m.punishBonus : 0)) * scale, impact.sourceMeterLocked, impact.targetMeterLocked);
      if(m.verticalSlam){
        const echo=this.queueHit("stanceEcho",source,CONFIG.stance.delayed,m,{id:"pulseStanceEcho",damage:m.damage*CONFIG.stance.delayedScale,
          exactDamage:target.lastDamage*CONFIG.stance.delayedScale,unscaled:true,level:"mid",down:.44,stun:.20});
        echo.targetIndex=target.index;
      }
      if (source.id === "edge" && source.domain && action?.inputKey === "attack" && !m.super) {
        this.damage(source,target,{super:true,domain:true},m.damage * CONFIG.yuta.followDamage);
        this.effect("hit",source,x,y,CONFIG.hitstop.flashLife,{facing});
      }
      this.confirmCombo(source,action,"hit");
      if(m.skillV2&&source.action?.startedAt===m.startedAt&&source.action?.id===m.id)
        source.action.recovery=Math.min(source.action.recovery,CONFIG.skills.hit);
      target.combo++;
      this.trackPressure(target);
      if (this.endLongCombo(source, target, facing)) {
        this.emit("hit", source, { target: target.index, move: m.id, damage: target.lastDamage, x, y, combo: target.combo });
        return;
      }
      const status = target.status;
      const armor = status.armor && !m.grab && !m.super && !m.breakArmor;
      if (!armor) {
        target.stun = Math.max(target.stun, m.stun);
        target.blockstun = 0;
        if(target.action?.skillV2&&target.action.phase==="startup")this.rejectSkill(target,"interrupted");
        target.action = null;
        if(m.launch||m.down||m.airDown||m.slam)target.jump=null;
        target.comboConfirm = null;
        target.shearConfirm = null;
        target.prismLink = null;
        target.linkId = "";
        target.linkUntil = 0;
        if (m.grab) {
          target.grabbed = true;
          target.grabOwner = source.index;
          status.field = 0;
        } else if (target.grabbed && target.grabOwner === source.index && !m.unavoidable) {
          target.grabbed = false;
          this.floorTarget(target, .48);
        }
        if (m.slow) target.slowUntil=this.now+m.slow;
        if (m.launch && (!m.airMultiplier || target.y>0)) {
          target.y = Math.max(.1, target.y);
          target.vy = m.launch;
        }
        if (m.down && !m.dive && !m.slam || m.airDown && target.y) this.floorTarget(target, m.down || .48);
        if (m.slam) {
          if (!target.bounced) {
            target.bounced = true;
            target.slamFinish = true;
            target.y = Math.max(.1, target.y);
            target.vy = -690;
            target.landBounce = true;
          } else {
            this.floorTarget(target, m.down);
          }
        } else if (target.slamFinish && !target.landBounce && !source.y) {
          target.slamFinish = false;
          this.floorTarget(target, .50);
        }
        if (m.dive) {
          if (target.y && !target.bounced) {
            target.bounced = true;
            target.prismFinish = true;
            target.vy = -690;
            target.landBounce = true;
          } else {
            this.floorTarget(target, m.down);
          }
        }
        if (source.id === "prism" && target.prismFinish && m.id !== "dive" && m.id?.startsWith("prism") &&
          !source.y && !m.super) {
          target.prismFinish = false;
          this.floorTarget(target, .50);
        }
        if (m.pullShort) {
          const gap = source.x - target.x;
          target.x += Math.sign(gap) * Math.min(m.pullShort, Math.max(0, Math.abs(gap) - 52));
          target.vx = 0;

        }
        if (m.pull && !target.pulled) {
          target.pulled = true;
          target.x = clamp(source.x + 56 * facing, config.minX, config.maxX);
          target.vx = 0;
        }
      }

      this.push(source, target, facing, armor ? m.push * .25 : m.push);
      if (m.resetGap && !armor) this.push(source, target, facing, Math.max(0, m.resetGap - Math.abs(target.x-source.x)));
      if (impact.counter || impact.punish) {
        this.effect("counter-cut", source, x, y, .26, { facing });
        this.emit("counter-cut", source, { target: target.index, move: m.id, x, y });
      }
      if (action && source.action === action) {
        if (m.id === "shear1" || m.id === "shearFront") source.shearConfirm = { hit: this.now, id: m.id };
        action.connected = true;
        source.linkId = action.id;
        source.linkUntil = this.now + m.stun;
      }
      if (m.sharpened && source.status.upgrade > 0) {
        status.mark = config.drawBonus.mark;
        target.markOwner = source.index;
      }
      if (m.echo) {
        source.status.upgrade = 0;
        status.mark = 0;
        target.markOwner = null;
      }
      if (m.id === "prismSuper") {
        this.queueHit("mark", source, config.prismBurstDelay, m,
          { id: "prismBurst", name: "棱光引爆", damage: 18, stun: .29, super: true, unscaled: true });
        this.effect("mark", source, x, y, config.prismBurstDelay, { target: target.index });
      }
      if (m.followup) {
        this.queueHit("followup", source, .16, m, { id: "shearFollowup", name: "裂锋追斩", damage: 12, stun: .32 });
      }
      let bounce;
      if (m.delayed) {
        bounce = this.queueHit("delayed", source, .20, m, { id: "pulseDelayed", name: "重拍回震", damage: 7, stun: .18 });
      }
      if ((this.enabled("blackFlash") || source.id === "pulse") && action && !m.stanceSkill &&
        !m.grab && (!m.antiAir || m.direction==="UP") && !m.slam && m.damage && !m.super && !action.flashOpened) {
        action.flashOpened = true;
        source.status.blackFlash = {
          originFacing: facing, since: this.now, opens: this.now + config.flashOpen, closes: this.now + config.flashClose,
          key: action.inputKey, move: m, x, y, bounce,
          ...(this.enabled("blackFlash") ? { key: "attack", startedAt: action.startedAt, opens: this.now - CONFIG.blackFlash.pre,
            closes: this.now + (source.id === "pulse" ? CONFIG.blackFlash.pulseWindow : CONFIG.blackFlash.window) * (source.id === "pulse" && source.domain ? 2 : 1) * (source.flashBonus ?? 1) * (m.flashWindow ?? 1) } : {}),
        };
        source.status.blackFlashResult = "";
      }

      if (m.id === "prism3") this.effect("gojo-push", source, source.x + facing * 34, source.y + 68, .22, { facing });
      if (m.id === "prism1" || m.id === "prism2" || m.id === "prismFront" || m.id === "prism3" ||
        m.id === "shear1" || m.id === "shear2" || m.id === "shearLate" || m.id === "shear3") {
        this.effect(source.id === "prism" ? "palm-contact" : "slash-contact",
          source, x, y, .14, { facing, move: m.id });
      }
      this.effect(m.unavoidable && m.super ? "super-hit" : "hit", source, x, y, .26, { facing, combo: target.combo, move: m.id });
      this.emit("hit", source, { target: target.index, move: m.id, damage: impact.damage ?? target.lastDamage, x, y, combo: target.combo });
      this.hitstop = Math.max(this.hitstop, this.enabled("time") ? (m.heavyHit || m.damage >= CONFIG.hitstop.heavyDamage ? CONFIG.hitstop.heavy : CONFIG.hitstop.light) : m.super ? .055 : .039);
    }

    queueHit(type, source, delay, base, extra) {
      const entry = { type, source, due: this.now + delay, facing: base.facing, move: {
        ...move("", 0, 0, 0, 0, 0, { push: 0, unavoidable: true }), ...extra,
      } };
      this.pending.push(entry);
      return entry;
    }

    damage(source, target, m, amount, sourceMeterLocked = !!this.activeSuper(source),
      targetMeterLocked = !!this.activeSuper(target)) {
      if (this.enabled("resources")) {
        amount *= (source.attackBonus ?? 1) * CONFIG.damageScale * (1 + this.resources.pressure(target) * CONFIG.gamble.damageBonus);
        if (target.reverse && amount > 0) {
          target.reverse = null;
          target.guardRead = null;
          target.stun = Math.max(target.stun, CONFIG.reverse.stun);
          this.emit("reverse-break", target);
        }
        if (this.enabled("skills")) {
          target.comboSpeed = 0;
          if (source.id === "pulse" && !m.super) {
            if (this.now - (source.speedAt ?? -Infinity) >= CONFIG.skill.comboTimeout) source.comboSpeed = 0;
            source.comboSpeed = Math.min(CONFIG.skill.comboCap, (source.comboSpeed ?? 0) + 1);
            source.speedAt = this.now;
          }
          if ((target.wounds ?? 0) >= CONFIG.skill.wound && source.id === "shear"&&!m.fireArrow) { amount += CONFIG.skill.bonus; target.wounds = 0; }
          if (m.id === "showcaseSlash" || m.wound) target.wounds = (target.wounds ?? 0) + (m.wound===2?2:1);
        }
        if (m.blackFlash) {
          this.resources.gain(source, CONFIG.ceGain.blackFlash);
          this.resources.gain(target, CONFIG.ceGain.taken);
        }
        else {
          if (!m.super) this.resources.gain(source, CONFIG.ceGain.hit);
          this.resources.gain(target, CONFIG.ceGain.taken);
        }
      }
      target.flashChain = 0;
      if(this.enabled("guardSystem")){
        target.lastGuardPressure=this.now;
        if(target.guardBreakUntil>this.now)amount*=CONFIG.guard.breakDamage;
      }
      const loss = Math.min(target.hp, Math.max(0, Math.round((m.exactDamage ?? amount * (source.cpuDamageScale ?? 1)) * 10) / 10));
      target.hp = Math.max(0, target.hp - loss);
      if (loss > 0) {
        this.pending=this.pending.filter(entry=>entry.type!=="stanceEcho"||entry.source!==target);
        target.guardRead = null;
        target.readSuccessUntil = 0;
      }
      if (loss) this.emit("damage",source,{target:target.index,amount:loss,category:m.category,domain:!!m.domain||!!m.super});
      target.lastDamage = loss;
      if (loss && this.enabled("entrances") && Math.random() < CONFIG.dialogue.chance) this.say(target, 1, CONFIG.dialogue.hit);
      if (this.enabled("resources")) return;
      if (!m.super && !sourceMeterLocked) source.meter = Math.min(config.maxMeter, source.meter + loss / target.maxHP * config.meterOnHit);
      if (!targetMeterLocked) target.meter = Math.min(config.maxMeter, target.meter + loss / target.maxHP * config.meterOnDamage);
    }

    trackPressure(target) {
      if (!target.pressureHits) target.pressureStartedAt = this.now;
      target.pressureHits = (target.pressureHits || 0) + 1;
      target.pressureFree = 0;
    }

    endLongCombo(source, target, facing) {
      if (!target.pressureHits || (target.pressureHits < config.pressureHitLimit &&
        this.now - target.pressureStartedAt < config.comboLimit - epsilon)) return false;
      target.pressureHits = 0;
      target.comboFall = true;
      target.stun = .13;
      target.blockstun = 0;
      target.action = null;
      target.grabbed = false;
      target.landBounce = false;
      this.floorTarget(target, .43);
      this.push(source, target, facing, 72);
      if (!target.y) this.comboLanding(target);
      this.emit("combo-fall", source, { target: target.index });
      this.hitstop = Math.max(this.hitstop, .055);
      return true;
    }

    comboLanding(target) {
      this.effect("combo-fall", target, target.x, 4, .36);
    }

    floorTarget(target, duration) {
      target.status.field = 0;
      if (target.y) {
        target.landBounce = false;
        target.landDown = Math.max(target.landDown, duration);
        target.vy = -660;
      } else {
        target.knockdown = Math.max(target.knockdown, duration);
      }
    }

    push(source, target, facing, amount) {
      if (!amount) return;
      const next = clamp(target.x + amount * facing, config.minX, config.maxX);
      const achieved = Math.abs(next - target.x);
      target.x = next;
      if (achieved < amount) {
        source.x = clamp(source.x - Math.min(34, amount - achieved) * facing, config.minX, config.maxX);
      }
    }

    prepareBlackFlash(source, target) {
      const window = source.status.blackFlash;
      if (!window || window.checked) return;
      if (window.originFacing && (target.x-source.x)*window.originFacing < -CONFIG.facingTolerance) return;
      const input = source.buffer.get(window.key);
      if (!input || input.time <= (window.startedAt ?? window.since) + epsilon) return;
      if (this.enabled("blackFlash") && source.attackGap < CONFIG.blackFlash.gap) return;
      window.checked = true;
      const early = input.time < window.opens - epsilon;
      const late = input.time > window.closes + epsilon;
      if (early || late || (!this.enabled("blackFlash") && target.flashes >= config.flashLimit) || !source.hp || !target.hp) {
        if (early || late) {
          source.status.blackFlashResult = early ? "早了" : "晚了";
          source.flashResultUntil = this.now + .65;
        }
        return;
      }
      source.buffer.delete(window.key);
      if (window.bounce) window.bounce.cancelled = true;
      return { source, target, window };
    }

    applyBlackFlash({ source, target, window }) {
      if (window.originFacing && (target.x-source.x)*window.originFacing < -CONFIG.facingTolerance) return;
      if (target.comboFall || target.comboRecovering && target.wakeProtection > epsilon) return;
      source.status.blackFlashResult = "黑闪";
      source.flashResultUntil = this.now + .75;
      target.flashes++;
      const m = window.move;
      if (!target.status.armor) {
        if (window.bounce) this.floorTarget(target, .56);
        if (m.id === "groundPunch") this.floorTarget(target, Math.max(target.knockdown, .53) + .19);
        target.stun += .10;
      }
      if (this.enabled("blackFlash")) {
        const rules = CONFIG.blackFlash;
        if (!source.domain && this.now - (source.lastFlashAt ?? -Infinity) >= rules.timeout) source.flashChain = 0;
        source.flashChain = Math.min(rules.chain, (source.flashChain ?? 0) + 1);
        source.lastFlashAt = this.now;
        const [base, step, cap] = source.id === "pulse" ? rules.pulse : rules.regular;
        this.damage(source, target, { ...m, blackFlash: true }, m.damage * (Math.min(cap, base + (source.flashChain - 1) * step) - 1));
        source.status.blackFlashResult = "黑闪 ×" + source.flashChain;
      } else this.damage(source, target, m, (window.bounce ? 15 : m.damage * .30) * getScale(target.combo));
      this.trackPressure(target);
      this.endLongCombo(source, target, target.x >= source.x ? 1 : -1);
      this.effect("black-flash", source, window.x, window.y, .37);
      this.emit("black-flash", source, { target: target.index, move: m.id, damage: target.lastDamage, chain:source.flashChain, x: window.x, y: window.y });
      this.hitstop = Math.max(this.hitstop, this.enabled("time") ? CONFIG.hitstop.blackFlash : .065);
    }

    setPose(p, input) {
      if (p.hp <= epsilon) p.pose = "ko";
      else if (p.knockdown) p.pose = "down";
      else if (p.rise) p.pose = "rise";
      else if (p.stun || p.status.exhausted) p.pose = "hit";
      else if (p.action) p.pose = p.action.dash || p.action.airDash ? "dash" : "attack";
      else if (p.guarding || p.blockstun) p.pose = "guard";
      else if (p.y) p.pose = "jump";
      else if (input.held.has("down")) p.pose = "crouch";
      else p.pose = horizontal(input) ? "walk" : "idle";
      p.status.infinityReady = !this.enabled("skills") && this.infinityReady(p, p.crouching);
    }

    finishCheck() {
      if (this.lastTrain) {
        for (const p of this.players) {
          if (p.hp > epsilon) continue;
          if (p.respawnAt === undefined) {
            p.respawnAt = this.now + 1.35;
            p.action = null;
            p.clutched = false;
            if (this.clutch?.source === p || this.clutch?.target === p) {
              this.clutch.source.clutched = this.clutch.target.clutched = false;
              this.clutch = null;
            }
            this.pending = this.pending.filter(entry => entry.source !== p);
            this.emit("ko", p, { target: p.index });
          }
          if (this.now < p.respawnAt) continue;
          const replacement = player(p.id, p.index);
          replacement.x = p.index ? config.maxX - 98 : config.minX + 98;
          replacement.wakeProtection = .45;
          this.players[p.index] = replacement;
        }
        return;
      }
      const [p1, p2] = this.players;
      if (p1.hp <= epsilon && p2.hp <= epsilon) return this.finishRound(null, "double-ko");
      if (p1.hp <= epsilon || p2.hp <= epsilon) return this.finishRound(p1.hp <= epsilon ? 1 : 0, "ko");
      if (this.time > epsilon) return;
      const difference = p1.hp * p2.maxHP - p2.hp * p1.maxHP;
      if (Math.abs(difference) <= epsilon) return this.finishRound(null, "timeout-tie");
      this.finishRound(difference > 0 ? 0 : 1, "timeout");
    }

    strikeRelic(source, facing, speed, lift) {
      const ball = this.relic;
      // A first touch advances the relic. A follow-up can finish the shot.
      const firstTouch = ball.striker === undefined;
      ball.vx = facing * speed * (firstTouch ? .50 : 1);
      ball.vy = lift;
      ball.striker = source.index;
      this.effect("hit", source, ball.x, ball.y, .16, { facing });
    }

    advanceRelic() {
      const ball = this.relic, dt = config.step;
      const left = config.minX + 20, right = config.maxX - 20;
      const previous = ball.x;
      ball.vy -= 780 * dt;
      ball.y += ball.vy * dt;
      if (ball.y <= 29) {
        ball.y = 29;
        ball.vy = ball.vy < -65 ? -ball.vy * .38 : 0;
        ball.vx *= .976;
      }
      ball.x += ball.vx * dt;
      for (const p of this.players) {
        const distance = p.x - previous;
        if (p.hp <= epsilon || p.knockdown || p.landDown || p.index === ball.striker ||
          Math.abs(ball.vx) < 150 || distance * ball.vx <= 0 ||
          Math.abs(distance) > 22 + Math.abs(ball.x - previous) ||
          ball.y < p.y + 10 || ball.y > p.y + (p.crouching ? 52 : 83)) continue;
        ball.vx *= -.44;
        ball.vy = 155;
        ball.striker = p.index;
        break;
      }
      if (ball.x > left && ball.x < right) return;
      if (ball.y <= 112) {
        this.finishRound(ball.x <= left ? 1 : 0, "goal");
      } else {
        ball.x = clamp(ball.x, left + 1, right - 1);
        ball.vx *= -.72;
      }
    }

    finishRound(winner, reason) {
      this.winner = winner;
      this.clearKanpo();
      this.timing.perfect=0;
      this.hitstop = 0;
      this.cutIn = null;
      if (winner !== null && this.enabled("entrances")) this.say(this.players[winner], 2, CONFIG.finish.final);
      this.reason = reason;
      if (winner !== null) this.wins[winner]++;
      this.clutch = null;
      this.phase = this.wins.some(wins => wins >= this.roundsToWin) ? "match" : "round";
      this.projectiles = [];
      this.pending = [];
      this.effects = this.effects.filter(effect => ["hit", "black-flash", "block"].includes(effect.type));
      if (reason === "ko" && this.enabled("time")) this.timing.finish = this.phase === "match" ? CONFIG.finish.final : CONFIG.finish.round;
      for (const p of this.players) {
        if (p.hp <= epsilon) {
          p.pose = "ko";
          this.emit("ko", p, { target: p.index });
        }
        p.action = null;
        p.clutched = false;
        p.status.field = p.status.fieldFinish = p.status.fieldPulses = p.status.upgrade = p.status.mark =
          p.status.armor = p.status.exhausted = 0;
        p.status.summon = p.status.blackFlash = null;
        p.status.blackFlashResult = "";
        p.status.infinityReady = false;
        p.buffer.clear();
        p.wake.clear();
      }
      this.events.push({ type: "round", winner, reason, round: this.round });
    }
  }

  globalThis.Fight = Object.freeze({ Match, fighters, config, moves, CONFIG, attackVariants, skillVariants, Rating, TimeManager, FxManager, ResourceSystem, EnvManager });
})();
