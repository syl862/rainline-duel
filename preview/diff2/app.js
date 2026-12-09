(() => {
  "use strict";

  const byId = id => document.getElementById(id);
  const stage = byId("stage");
  const arena = byId("arena");
  const hud = byId("hud");
  const overlay = byId("overlay");
  const selection = ["prism", "shear"];
  const fighterIds = ["prism", "shear", "edge", "pulse"];
  const descriptions = {
    prism: "苍·牵引、瞬移和赫浮空",
    shear: "横斩与延迟斜斩",
    edge: "剑尖牵制与里香协攻",
    pulse: "逕庭拳与节奏黑闪"
  };
  const bindings = [
    {
      KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down",
      KeyL: "ce", KeyJ: "attack", KeyK: "dash", KeyU: "skill", KeyI: "guard", KeyH: "grab", Space: "super", KeyX: "super"
    },
    {
      ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
      Numpad6: "ce", KeyO: "ce", Numpad1: "attack", Numpad2: "dash", Numpad4: "skill", Numpad0: "guard", Numpad5: "super", Numpad3: "grab",
      KeyN: "attack", KeyM: "dash", Comma: "skill", ShiftRight: "guard", Period: "super", Slash: "grab"
    }
  ];
  const keyGuide = [
    ["1P", ["A / D", "W / S", "J", "K", "U", "I", "空格 / X", "H"]],
    ["2P 小键盘", ["← / →", "↑ / ↓", "1", "2", "4", "0", "5", "3"]],
    ["2P 无小键盘", ["← / →", "↑ / ↓", "N", "M", ",", "右 Shift", ".", "/"]]
  ];
  const keyLabels = ["移动", "跳 / 蹲", "普攻", "位移", "技能", "防御", "大招", "抓取 / 拆投"];
  const stepMs = 1000 * Fight.config.step;
  const keysDown = new Set();
  const appliedKeys = [new Map(), new Map()];
  const inputQueue = [];
  let mode = "cpu";
  let screen = "title";
  let match = null;
  let rating = null;
  let resultDelay = 0;
  let conversation = null;
  let moveTitle = null;
  let nextSkillCue=0;
  let cpu = null;
  let campaign = null;
  let lesson = null;
  let suspendedFight = null;
  let lessonChoice = {fighter:"prism", key:"intro"};
  const matchInputHistory = [];
  const trace = [];
  function preference(key, fallback) {
    try { return window.localStorage?.getItem("station."+key) ?? fallback; }
    catch { return fallback; }
  }
  function savePreference(key, value) {
    try { window.localStorage?.setItem("station."+key, String(value)); }
    catch { /* Storage can be disabled in embedded browsers. */ }
  }
  let difficulty = preference("difficulty", "normal");
  let paused = false;
  let clock = null;
  let quality = preference("quality","auto");
  let averageFrame = 1/60;
  let music = preference("music","false") === "true";
  let sound = preference("sound","true") === "true";
  let audio = null;
  let nextNote = 0;
  let noteIndex = 0;
  let lastImpactSound = -Infinity;

  function addButton(parent, label, handler, className) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", handler);
    parent.append(button);
    return button;
  }

  function portrait(id, className) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    canvas.className = className;
    canvas.setAttribute("aria-hidden", "true");
    Stage.portrait?.(canvas, id);
    return canvas;
  }

  function buildRosters() {
    const rosters = [byId("player-one-roster"), byId("player-two-roster")];
    for (const [side, roster] of rosters.entries()) {
      for (const id of fighterIds) {
        const name = Fight.fighters[id].name;
        const button = addButton(roster, "", () => {
          selection[side] = id;
          updateRosters();
          if (sound) playTone(390, 0.06, 0.03);
        }, "fighter-card");
        button.dataset.fighter = id;
        button.append(portrait(id, "portrait"));
        const copy = document.createElement("span");
        copy.className = "card-copy";
        const title = document.createElement("span");
        title.className = "fighter-name";
        title.textContent = name;
        const role = document.createElement("span");
        role.className = "fighter-role";
        role.textContent = descriptions[id];
        copy.append(title, role);
        button.append(copy);
      }
    }
    updateRosters();
  }

  function updateRosters() {
    for (const [index, id] of ["player-one-roster", "player-two-roster"].entries()) {
      for (const card of byId(id).children) {
        card.setAttribute("aria-pressed", String(card.dataset.fighter === selection[index]));
      }
    }
  }

  function showKeys() {
    const guide = byId("key-guide");
    guide.replaceChildren();
    const list = mode === "local" || screen === "title" ? keyGuide : keyGuide.slice(0, 1);
    for (const [side, keys] of list) {
      const row = document.createElement("p");
      const title = document.createElement("strong");
      title.textContent = side;
      row.append(title);
      for (const [index, key] of keys.entries()) {
        const kbd = document.createElement("kbd");
        kbd.textContent = key;
        row.append("　", kbd, " " + keyLabels[index]);
      }
      guide.append(row);
    }
    if(Fight.CONFIG.features.stanceMoves){
      const line=document.createElement("p");
      line.textContent="S + J / U：蹲招 · W + J / U：空中招 · 1P 按住 Q、2P 按住 P：原方向招式";
      guide.append(line);
    }
    const tips = document.createElement("p");
    tips.textContent = ["cpu","local"].includes(mode) && Fight.CONFIG.features.skills ? "U 使用角色技能 · L 点按：以血换咒力 · 空格 / X 展开领域 · H 抓取" : "后＋技能 对空　空中下＋普攻 砸地　下＋技能 五条苍／乙骨紫球／宿傩横斩　宿傩前＋技能 捌　里香追敌，乙骨出招时自动协同，大招键＋技能键指挥里香压制";
    guide.append(tips);
    if (Fight.CONFIG.features.directionalAttacks) {
      const line=document.createElement("p");
      line.textContent="方向普攻：前＋J 突进 · 下＋J 扫腿 · 起跳后立刻按 J 升龙。Esc → 招式表。";
      guide.append(line);
    }
    if (mode === "local" || mode === "cpu") {
      const readTip = document.createElement("p");
      readTip.textContent = "看破：2.4 秒内连续三次挡住同一招普攻，对手会露出破绽。进攻时可换招、停手或贴身抓取。";
      guide.append(readTip);
      const ceTip = document.createElement("p");
      ceTip.textContent = "咒力键 1P L · 2P 小键盘 6 / O。点按：以血换咒力。";
      guide.append(ceTip);
    }
  }

  function clearInput() {
    for (const p of match?.players ?? []) {
      p.ceHeldAt = null;
      p.perfectUntil=0;
      p.directions = {};
      p.ceHoldNotice = false;
      p.buffer.clear();
      p.wake.clear();
    }
    match?.clearStanceTimers();
    for(const times of pressHistory)for(const key of Object.keys(times))delete times[key];
    keysDown.clear();
    for (const map of appliedKeys) map.clear();
    inputQueue.length = 0;
    clock = null;
  }

  function setScreen(next) {
    screen = next;
    conversation=null;moveTitle=null;
    byId("intro-dialogue").hidden=true;
    byId("move-title").hidden=true;
    byId("title-screen").hidden = next !== "title";
    byId("select-screen").hidden = next !== "select";
    byId("lesson-mode").hidden = !Fight.CONFIG.features.training;
    byId("lesson-screen").hidden = next !== "lessons";
    byId("lesson-hud").hidden = next !== "fight" || !lesson;
    byId("input-history").hidden = true;
    hud.hidden = next !== "fight";
    overlay.hidden = true;
    byId("pause-match").hidden = next !== "fight";
    clearInput();
    showKeys();
  }

  function goHome() {
    lesson = null;
    suspendedFight = null;
    trace.length=0;
    match = null;
    cpu = null;
    paused = false;
    setScreen("title");
    byId("cpu-mode").focus();
  }

  function selectMode(next = mode) {
    lesson = null;
    mode = next;
    match = null;
    cpu = null;
    paused = false;
    setScreen("select");
    for(const radio of document.querySelectorAll?.('input[name="difficulty"]') ?? []) radio.checked=radio.value===difficulty;
    byId("opponent-roster").hidden = next === "train";
    byId("player-roster").hidden = false;
    byId("train-tip").hidden = next !== "train";
    byId("mode-label").textContent = next === "cpu" ? "挑战电脑" : "同键盘双人";
    byId("opponent-label").textContent = next === "cpu" ? "选择电脑对手" : "玩家 2";
    byId("difficulty-controls").hidden = next !== "cpu";
    const best = byId("rating-best");
    best.hidden = next!=="cpu"||!Fight.CONFIG.features.rating;
    if(!best.hidden)best.textContent="最高评级 · "+["easy","normal","hard"].map((k,i)=>["简单","普通","困难"][i]+" "+preference("rating."+k,"—")).join("　");
    if (next === "train") {
      byId("mode-label").textContent = "单人挑战 · 末班车";
      byId("start-match").focus();
    } else {
      byId("player-one-roster").querySelector('[aria-pressed="true"]').focus();
    }
  }

  function sideName(side) {
    return side === 0 ? "1P" : lesson ? "木桩" : mode === "local" ? "2P" : "CPU";
  }

  function buildHud() {
    function combatant(side) {
      const skills=["U","↑U","↓U"].map((name,index)=>'<span class="skill-slot" id="skill-slot-'+side+'-'+index+'">'+name+'</span>').join("");
      return '<div class="combatant side-' + (side === 0 ? 'one' : 'two') + '">' +
        '<div id="portrait-' + side + '"></div><div class="gauges">' +
        '<div class="nameplate"><span><span class="side" id="side-' + side + '"></span> ' +
        '<span id="name-' + side + '"></span></span><span class="hp-text" id="hp-text-' + side + '"></span></div>' +
        '<div class="gauge" id="hp-' + side + '" role="meter" aria-label="生命" aria-valuemin="0"><div class="fill"></div></div>' +
        '<meter id="guard-meter-' + side + '" class="guard-meter" max="100" aria-label="防御" hidden></meter>' +
        '<small class="resource-label">体力</small><div class="gauge energy" id="energy-' + side + '" role="meter" aria-label="咒力" aria-valuemin="0" aria-valuemax="100"><div class="fill"></div></div>' +
        '<p class="status" id="status-' + side + '"></p><div class="skill-slots" id="skill-slots-'+side+'" hidden>'+
        skills+'<span class="skill-notice" id="skill-notice-'+side+'"></span></div></div></div>';
    }
    function superMeter(side) {
      return '<div><div id="super-label-' + side + '" class="super-label"></div>' +
        '<div role="meter" id="super-' + side + '" aria-label="大招槽" aria-valuemin="0" aria-valuemax="100" class="gauge super-meter"><div class="fill"></div></div></div>';
    }
    hud.innerHTML = '<div class="top-hud">' + combatant(0) +
      '<div class="timer"><div id="time-remaining" aria-label="剩余时间"></div>' +
      '<div class="round-line"><span id="wins-0" class="wins-one"></span><span id="round-number"></span>' +
      '<span id="wins-1" class="wins-two"></span></div></div>' + combatant(1) +
      '</div><div class="super-hud">' + superMeter(0) + superMeter(1) + '</div>';
  }

  function setText(element, value) {
    if (element.textContent !== value) element.textContent = value;
  }

  function setGauge(id, value, maximum) {
    const gauge = byId(id);
    const current = Math.max(0, Math.min(value, maximum));
    gauge.setAttribute("aria-valuemax", maximum);
    gauge.setAttribute("aria-valuenow", Math.round(current));
    gauge.firstElementChild.style.width = 100 * current / maximum + "%";
    return gauge;
  }

  function statusText(player) {
    const status = player.status ?? {};
    const pieces = [];
    if(player.guardNotice?.until>match.now)pieces.push(player.guardNotice.label);
    if (player.ceNotice?.until > match.now) pieces.push(player.ceNotice.text);
    if (player.flashChain) pieces.push("黑闪 ×" + player.flashChain);
    if (player.wounds) pieces.push("裂伤 " + player.wounds);
    if (match.enabled("reverse") && player.ceHeldAt != null && !player.reverse) {
      const progress=Math.min(1,(match.now-player.ceHeldAt)/Fight.CONFIG.input.tapMax);
      pieces.push("反转准备 "+Math.round(progress*100)+"%");
    }
    if (match.enabled("reverse") && player.reverse) pieces.push("反转术式 " + Math.max(0, player.reverse.until - match.now).toFixed(1) + " 秒");
    if (Fight.CONFIG.features.kanpo && player.guardRead?.until >= match.now) pieces.push("看破 " + player.guardRead.count + "/" + Fight.CONFIG.guardRead.repetitions + " · " + Fight.moves[player.guardRead.move].name);
    if (Fight.CONFIG.features.kanpo && player.readSuccessUntil > match.now) pieces.push("看破成功");
    if (status.exhausted) pieces.push("咒力耗尽");
    else if (player.energy < 25) pieces.push("⚠ 低咒力");
    if (player.id === "prism" && status.infinityReady) pieces.push("无下限可用");
    if (status.fieldFinish > 0) pieces.push("领域巨斩");
    else if (status.field > 0) pieces.push(status.fieldPulses === 2 ? "巨斩就绪 · 再按大招键" :
      "领域斩击 " + status.fieldPulses + "/2");
    if (status.upgrade > 0) pieces.push("剑刃强化 " + Math.ceil(status.upgrade) + " 秒");
    if (status.summon) {
      const summon = status.summon;
      const recovery = summon.readyAt - match.now;
      const state = summon.action ? (summon.action.grab ? "压制中" : "协同挥击") :
        summon.interrupted > 0 ? "被打断" :
        summon.holdUntil ? "准备压制" :
        !summon.charges ? "次数耗尽" :
        recovery > 0 ? "冷却 " + recovery.toFixed(1) + " 秒" : "追敌";
      pieces.push("里香 " + state + " · " + summon.charges + " 次 · " + Math.ceil(summon.remaining) + " 秒");
    }
    if (status.armor > 0) pieces.push("霸体 " + Math.ceil(status.armor) + " 秒");
    const flash = status.blackFlashResult;
    if (status.blackFlash && !status.blackFlash.checked && match.now >= status.blackFlash.opens && match.now <= status.blackFlash.closes) {
      pieces.push("黑闪时机");
    } else if (flash) {
      pieces.push(flash);
    }
    return pieces.join("　");
  }

  function updateHud() {
    setText(byId("time-remaining"), String(Math.ceil(Math.max(0, match.time))).padStart(2, "0"));
    setText(byId("round-number"), "第 " + match.round + " 回合");
    for (const [side, player] of match.players.entries()) {
      const wins = match.wins[side];
      setText(byId("wins-" + side), "◆".repeat(wins) + "◇".repeat(Math.max(0, 2 - wins)));
      byId("wins-" + side).setAttribute("aria-label", sideName(side) + " 赢 " + wins + " 回合");
      setText(byId("hp-text-" + side), Math.max(0, Math.ceil(player.hp)) + " / " + player.maxHP);
      setGauge("hp-" + side, player.hp, player.maxHP);
      const guard=byId("guard-meter-"+side);
      guard.hidden=!match.enabled("guardSystem")||player.guardMeter===Fight.CONFIG.guard.max;
      guard.value=player.guardMeter??100;
      updateSkillSlots(side,player);
      const energy = setGauge("energy-" + side, player.energy, 100);
      energy.classList.toggle("low", player.energy < 25);
      energy.classList.toggle("flash", !!player.status?.energyFlash);
      const dealtCombo = match.players[1 - side].combo;
      setText(byId("status-" + side), [statusText(player), dealtCombo > 1 ? dealtCombo + " 连击" : ""].filter(Boolean).join("　"));
      const superMeter = setGauge("super-" + side, player.meter, 100);
      const charged = !player.domainUsed && player.meter >= (player.domainCost ?? Fight.CONFIG.maxCE);
      superMeter.classList.toggle("ready", charged);
      const key = side === 0 ? "空格 / X" : mode === "local" ? "小键盘 5 / ." : "";
      const buffered = player.buffer.has("super");
      let text = "咒力 · " + Math.floor(player.meter) + " / 100";
      if (player.action?.super) text = player.action.name;
      else if (charged) text = buffered ? "大招输入已缓冲" : "大招就绪" + (key ? " · " + key : "");
      else if (buffered && !player.status.summon) text = "大招未满 · " + Math.floor(player.meter) + "%";
      setText(byId("super-label-" + side), text);
      energy.setAttribute("aria-label","体力 · 位移与旧版动作资源");
    }
    if (campaign) setText(byId("round-number"), "第 " + campaign.car + " 节车厢");
    if (match.lastTrain) {
      setText(byId("time-remaining"), match.wins.join(" – "));
      byId("time-remaining").setAttribute("aria-label", "进球比分 " + match.wins.join(" 比 "));
      setText(byId("round-number"), "先入两球");
    } else {
      byId("time-remaining").setAttribute("aria-label", "剩余时间");
    }
  }

  function updateSkillSlots(side,p) {
    const panel=byId("skill-slots-"+side);
    panel.hidden=!(match.enabled("skills")&&match.enabled("skillV2"));
    if(panel.hidden)return;
    const cfg=Fight.CONFIG.skills, directional=match.enabled("directionalSkills");
    const stance=match.enabled("stanceMoves")&&!lesson;
    for(const [i,id] of [cfg.neutral[p.id],p.id+(stance?"AirU":"SkillUp"),p.id+(stance?"CrouchU":"SkillDown")].entries()){
      const slot=byId("skill-slot-"+side+"-"+i);
      slot.hidden=i>0&&!directional&&!stance;
      const remaining=Math.max(0,(i?p.skillTimes?.[id]??0:p.abilityAt)-match.now,(p.skillLock??0)-match.now);
      const ready=p.meter>=(i?cfg.directionCost:cfg.cost);
      const percent=Math.round(100*remaining/(i?cfg.directionCooldown:cfg.baseCooldown));
      slot.dataset.enhanced=String(ready);
      slot.dataset.cooling=String(remaining>.001);
      slot.title=(stance&&id==="enhance"?"里香之手":Fight.moves[id].name)+" · "+(remaining>.001?remaining.toFixed(1)+" 秒":ready?"强化版":"基础版");
      slot.style.background=remaining>.001?"conic-gradient(#27374d "+percent+"%,#0b1220 0)":"";
    }
    const reason=p.skillNotice?.until>match.now?p.skillNotice.reason:null;
    setText(byId("skill-notice-"+side),({cooldown:"冷却中",state:"状态不允许",interrupted:"被打断"})[reason]??"");
  }

  function resumeFight() {
    clearInput();
    overlay.hidden = true;
    byId("pause-match").hidden = false;
    updateHud();
    arena.focus();
  }

  function startMatch(continueRun = false) {
    resumeAudio();
    difficulty = document.querySelector('input[name="difficulty"]:checked').value;
    if (mode === "cpu") savePreference("difficulty",difficulty);
    const lite = mode === "train" && Fight.CONFIG.features.campaign;
    if (lite && !continueRun) campaign = { car: 1, upgrades: [], hp: Fight.CONFIG.maxHP * Fight.CONFIG.hpScale };
    if (!lite) campaign = null;
    const lastTrain = mode === "train" && !lite;
    const roster = lite ? [selection[0], ["shear","edge","pulse","prism","shear"][campaign.car-1]] : lastTrain ? ["pulse", "shear"] : [...selection];
    match = new Fight.Match(roster, { lastTrain, showcase: !lastTrain, roundsToWin: lite ? 1 : Fight.config.roundsToWin });
    applyCampaign();
    rating = (mode==="cpu"&&Fight.CONFIG.features.rating)||campaign ? new Fight.Rating(match.players[0].maxHP) : null;
    cpu = mode === "local" ? null : new CPU(lastTrain ? "normal" : difficulty);
    paused = false;
    setScreen("fight");
    matchInputHistory.length=0;
    trace.length=0;
    nextSkillCue=0;
    showFighters();
    resumeFight();
    if(Fight.CONFIG.features.introDialogue && (!campaign || campaign.car===1 || campaign.car===Fight.CONFIG.campaign.cars)) startConversation();
    byId("announcement").textContent = lastTrain ? "开球，先入两球获胜" : "第 " + match.round + " 回合开始";
    if (sound) playTone(310, 0.13, 0.04);
  }

  function showFighters() {
    for (const [side, player] of match.players.entries()) {
      const fighter = Fight.fighters[player.id];
      byId("portrait-" + side).replaceChildren(portrait(player.id, "hud-portrait"));
      byId("name-" + side).textContent = fighter.name;
      byId("side-" + side).textContent = sideName(side);
    }
  }

  function lessonProgress() {
    try { return JSON.parse(preference("lessons", "{}")) ?? {}; }
    catch { return {}; }
  }

  function fillCourses(preferred) {
    const fighter=byId("lesson-fighter").value;
    const available=Training.courses(fighter);
    const progress=lessonProgress();
    const select=byId("lesson-course");
    select.replaceChildren();
    for(const course of available) {
      const option=document.createElement("option");
      option.value=course.key;
      option.textContent=(progress[fighter+"."+course.key]?"✓ ":"")+course.name;
      select.append(option);
    }
    if(available.some(course=>course.key===preferred))select.value=preferred;
    updateLessonMenu();
  }

  function updateLessonMenu() {
    const fighter=byId("lesson-fighter").value, key=byId("lesson-course").value;
    const courses=Training.courses(fighter);
    const previous=courses[courses.findIndex(course=>course.key===key)-1];
    const locked=previous&&!lessonProgress()[fighter+"."+previous.key];
    byId("lesson-practice").disabled=!!locked;
    setText(byId("lesson-menu-status"),locked?"完成「"+previous.name+"」的练习即可解锁。":"可观看示范或开始练习。");
  }

  function openLessons() {
    if(!Fight.CONFIG.features.training)return;
    if(screen==="fight"&&!lesson){
      suspendedFight={match,cpu,campaign,rating,mode,conversation,moveTitle,resultDelay,trace:trace.slice()};
      lessonChoice.fighter=match.players[0].id;
    }
    lesson=null;
    match=null;
    cpu=null;
    paused=false;
    setScreen("lessons");
    const select=byId("lesson-fighter");
    select.replaceChildren();
    for(const id of fighterIds){
      const option=document.createElement("option");
      option.value=id;
      option.textContent=Fight.fighters[id].name;
      select.append(option);
    }
    select.value=lessonChoice.fighter;
    byId("lesson-back").textContent=suspendedFight?"回到对局":"返回标题";
    fillCourses(lessonChoice.key);
    select.focus();
  }

  function leaveLessons() {
    if(!suspendedFight){goHome();return;}
    const saved=suspendedFight;
    suspendedFight=null;
    ({match,cpu,campaign,rating,mode,resultDelay}=saved);
    trace.splice(0,trace.length,...saved.trace);
    setScreen("fight");
    ({conversation,moveTitle}=saved);
    showFighters();
    resumeAudio();
    resumeFight();
  }

  function startLesson(demo, dummy=byId("lesson-dummy").value) {
    const {fighter,key}=lessonChoice;
    const course=Training.courses(fighter).find(c=>c.key===key);
    if(!course)return;
    mode="lesson";
    lesson=new Training.Lesson(course,demo,dummy,byId("lesson-slow").checked);
    match=new Fight.Match([fighter,Fight.CONFIG.lessons.opponent],{showcase:true});
    match.lessonGhost=demo;
    trace.length=0;
    nextSkillCue=0;
    lesson.setup(match);
    paused=false;
    rating=null;
    cpu=null;
    campaign=null;
    resultDelay=0;
    setScreen("fight");
    resumeAudio();
    showFighters();
    resumeFight();
    const caps=byId("lesson-caps");
    caps.replaceChildren();
    let last=0;
    for(const row of course.script.filter(row=>row.side===0)){
      const cap=document.createElement("kbd");
      const millis=Math.round((row.tick-last)*stepMs);
      cap.textContent=Training.caption(row)+(demo&&last?" · +"+millis+"ms":"");
      cap.dataset.tick=String(row.tick);
      last=row.tick;
      caps.append(cap);
    }
    setText(byId("lesson-name"),course.name);
    byId("lesson-replay").hidden=!demo;
    byId("lesson-reset").hidden=demo;
    byId("dummy-control").hidden=demo;
  }

  function chooseLesson(demo) {
    lessonChoice={fighter:byId("lesson-fighter").value,key:byId("lesson-course").value};
    const course=Training.courses(lessonChoice.fighter).find(c=>c.key===lessonChoice.key);
    const dummy=course?.script.some(row=>row.side===1)?"attack":"still";
    byId("lesson-dummy").value=dummy;
    startLesson(demo,dummy);
  }

  function updateLessonHud() {
    const visible=screen==="fight"&&lesson&&!paused;
    byId("lesson-hud").hidden=!visible;
    if(!visible)return;
    const {course,index,pass,demo}=lesson;
    setText(byId("lesson-progress"),course.goals.map((_,i)=>i<index?"✓":"○").join(" "));
    setText(byId("lesson-damage"),"命中 "+lesson.hits+" · 最高连击 "+lesson.maxCombo+" · 总伤 "+(Math.round(lesson.damage*10)/10));
    const message=pass?(demo?"示范完成，可重播或按 Esc 返回。":"练习通过，已解锁下一课。"):
      demo?"示范 · "+lesson.speed+"×":lesson.fails>=Fight.CONFIG.lessons.retryAfter?course.hint:"按提示完成动作 · R 重置";
    setText(byId("lesson-message"),message);
    const flash=match.players[0].status.blackFlash, bar=byId("lesson-flash");
    bar.hidden=!(flash&&flash.closes>=match.now&&!flash.checked);
    if(!bar.hidden)bar.value=Math.max(0,Math.min(1,(flash.closes-match.now)/(flash.closes-flash.opens)));
    if(demo) {
      const caps=Array.from(byId("lesson-caps").children);
      const active=caps.findLast(cap=>Number(cap.dataset.tick)<=lesson.tick);
      for(const cap of caps)cap.classList.toggle("lit",cap===active);
    }
  }

  function applyCampaign() {
    if (!campaign) return;
    const [p,boss] = match.players, c = Fight.CONFIG.campaign;
    const upgrades = campaign.upgrades;
    p.maxHP += upgrades.filter(id=>id==="hp").length*c.hp*p.maxHP;
    p.hp = Math.min(p.maxHP, campaign.hp);
    p.attackBonus = c.attack ** upgrades.filter(id=>id==="attack").length;
    p.gainBonus = c.gain ** upgrades.filter(id=>id==="gain").length;
    p.flashBonus = c.flash ** upgrades.filter(id=>id==="flash").length;
    p.reverseLimit = 1 + upgrades.filter(id=>id==="reverse").length;
    p.guardRecoveryBonus = c.guardRecovery ** upgrades.filter(id=>id==="guardRecovery").length;
    if (upgrades.includes("domain")) p.domainCost = c.domain;
    if (campaign.car === c.cars) boss.hp = boss.maxHP *= c.boss;
  }

  function showOverlay(kind, title, copy, actions) {
    byId("overlay-kicker").textContent = kind;
    byId("overlay-title").textContent = title;
    byId("overlay-copy").textContent = copy;
    byId("rating-summary").replaceChildren();
    byId("announcement").textContent = title + "。" + copy;
    byId("pause-match").hidden = true;
    const buttons = byId("overlay-actions");
    buttons.replaceChildren();
    actions.forEach(([label, callback], index) => addButton(buttons, label, callback, index === 0 ? "primary" : "secondary"));
    overlay.hidden = false;
    buttons.firstChild.focus();
  }

  function showRating(stats, won) {
    const panel=byId("rating-summary");
    const text=document.createElement("p");
    text.textContent=["用时 "+Math.round(stats.seconds)+" 秒","受伤 "+Math.round(stats.damageRatio*100)+"%","黑闪 "+stats.flashes+" 次",
      "最长连锁 "+stats.chain,"领域 "+(stats.domain?"命中":"未命中"), ...(stats.sweep?["2–0 完胜"]:[])].join(" · ");
    if(mode==="cpu") text.textContent=({easy:"简单",normal:"普通",hard:"困难"})[difficulty]+" · "+Fight.fighters[match.players[0].id].name+" · "+text.textContent;
    if (won) {
      const score=stats.score();
      const stamp=document.createElement("strong");stamp.className="rating-stamp";stamp.textContent=score.grade+" · "+score.total.toFixed(1);
      panel.append(stamp);
      const r=Fight.CONFIG.rating;
      for(const [name,value,max] of [["基础",score.base,r.base],["生命",score.health,r.health],["速度",score.speed,r.speed],["技巧",score.technique,20]]) {
        const row=document.createElement("label");
        row.textContent=name+" "+value.toFixed(1)+" / "+max;
        const meter=document.createElement("meter");meter.max=max;meter.value=value;
        row.append(meter);panel.append(row);
      }
      if ("BAS".indexOf(score.grade)>"BAS".indexOf(preference("rating."+difficulty,"—"))) savePreference("rating."+difficulty,score.grade);
    }
    panel.append(text);
    if (mode==="cpu") {
      const moves=document.createElement("p");
      for(const category of Fight.Rating.categories) {
        const tag=document.createElement("span");
        const hit=stats.categories.has(category);
        tag.textContent=(hit?"✓ ":"○ ")+category+"　";
        if(!hit)tag.className="unused-move";
        moves.append(tag);
      }
      panel.append(moves);
    }
  }

  function finishRound() {
    if(mode==="cpu"&&cpu.adaptedRound!==match.players[0]){
      cpu.adaptedRound=match.players[0];
      cpu.updateDifficulty(match.winner,match.players[0].hp/match.players[0].maxHP);
    }
    clearInput();
    const tied = match.winner == null;
    const victor = tied ? "" : sideName(match.winner) + " " + Fight.fighters[match.players[match.winner].id].name;
    const score = "比分 " + match.wins.join(" 比 ");
    const reason = {
      goal: "咒物入门",
      ko: "击倒决胜",
      timeout: "时间到，按剩余生命比例决胜",
      "double-ko": "双方同时倒地",
      "timeout-tie": "双方剩余生命比例相同"
    }[match.reason] ?? (tied ? "双方打成平局" : "回合结束");
    if (campaign && match.phase === "match") {
      if (match.winner !== 0 || campaign.car === Fight.CONFIG.campaign.cars) {
        showOverlay("末班车 Lite", match.winner === 0 ? "通关" : "挑战结束", "第 " + campaign.car + " 节车厢 · 已通过 "+(match.winner===0?campaign.car:campaign.car-1)+" 节", [["返回首页", goHome]]);
        if(rating)showRating(rating,false);
      } else {
        const pool = [["attack","攻击 +15%"],["gain","咒力获取 +30%"],["flash","黑闪窗口 +40%"],["hp","最大生命 +15%"],["guardRecovery","防御条回复速度 +25%"],["domain","领域门槛 80"]].filter(([id])=>id!=="domain"||!campaign.upgrades.includes(id));
        for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
        showOverlay("车厢通过","选择强化","恢复 30% 最大生命",pool.slice(0,3).map(([id,label])=>[label,()=>{
          const p=match.players[0];
          campaign.hp=p.hp+p.maxHP*Fight.CONFIG.campaign.heal;
          const totals=rating;
          campaign.upgrades.push(id);campaign.car++;startMatch(true);rating=totals;
        }]));
      }
      return;
    }
    if (match.phase === "match") {
      if(mode==="cpu"&&rating) {
        showOverlay("对局结束",match.winner===0?"胜利":"败北",reason+" · "+score,[["再战",startMatch],["返回标题",goHome]]);
        showRating(rating,match.winner===0);
        return;
      }
      showOverlay("对局结束", victor + " 获胜", reason + " · " + score, [
        ["再战", startMatch], [match.lastTrain ? "挑战说明" : "重新选角", () => selectMode()], ["返回首页", goHome]
      ]);
    } else {
      showOverlay("第 " + match.round + " 回合", tied ? "本回合平局" : victor + " 赢得回合", reason + " · " + score, [
        [match.lastTrain ? "重新开球" : tied ? "重打回合" : "下一回合", () => {
          match.nextRound();
          applyCampaign();
          resumeFight();
          byId("announcement").textContent = match.lastTrain ? "重新开球" : "第 " + match.round + " 回合开始";
        }],
        ["返回首页", goHome]
      ]);
    }
  }

  function showMoveList() {
    const id=match.players[0].id;
    const list=[["J",Fight.moves[id+"1"].name],["U",neutralSkillName(id)]];
    const stance=match.enabled("stanceMoves");
    if(stance)for(const [key,move] of [["空中 J","AirJ"],["空中 U","AirU"],["S + J","CrouchJ"],["S + U","CrouchU"]])
      list.push([key,Fight.moves[id+move].name]);
    if(match.enabled("directionalAttacks")) list.splice(1,0,...Object.entries(Fight.attackVariants)
      .map(([dir,suffix])=>[(stance&&dir!=="FORWARD"?"Q + ":"")+{FORWARD:"→J",DOWN:"↓J",UP:"↑J"}[dir],Fight.moves[id+suffix].name]));
    if(match.enabled("directionalSkills")&&match.enabled("skills"))
      for(const [dir,suffix] of Object.entries(Fight.skillVariants))list.push([(stance?"Q + ":"")+(dir==="UP"?"↑U":"↓U"),Fight.moves[id+suffix].name]);
    list.push(["L","点按：以血换咒力"]);
    showOverlay("对局暂停","招式表",list.map(([key,label])=>key+" · "+label).join("　"),[["继续对战",()=>togglePause()],["返回首页",goHome]]);
  }

  function neutralSkillName(id) {
    if(id==="edge"&&match?.enabled("stanceMoves"))return "里香之手";
    return ({pulse:"突进拳",prism:"咒力标记",shear:"斩击波",edge:"咒力强化"})[id];
  }

  function togglePause(lostFocus = false) {
    if (screen !== "fight" || match.phase !== "fight" || (lostFocus && paused)) return;
    paused = !paused;
    if (paused) audio?.suspend?.().catch(() => {});
    else resumeAudio();
    clearInput();
    if (paused) {
      if(lesson){
        showOverlay("教学","已暂停","按 Esc 继续课程",[
          ["返回课程",openLessons],["继续课程",()=>togglePause()],["返回首页",goHome]
        ]);
        return;
      }
      showOverlay("对局暂停", lostFocus ? "窗口失去焦点" : "已暂停", "按 Esc 或选择继续对战。", [
        ["继续对战", () => togglePause()], ["招式表", showMoveList], ["重新选角", () => selectMode()], ["返回首页", goHome]
      ]);
      if(Fight.CONFIG.features.training)addButton(byId("overlay-actions"),"招式教学",openLessons,"secondary");
    } else {
      match.clearKanpo();
      resumeFight();
      byId("announcement").textContent = "对局继续";
    }
  }

  const pressHistory=[{},{}];
  let inputOrder=0;
  function readInputs(boundary) {
    const starts = [{}, {}];
    const directionsAtPress = [{}, {}];
    const recentDirections = [{}, {}];
    const wallTimes=[{},{}], directionPresses=[{},{}], order=[{},{}], legacyDirection=[false,false];
    while (inputQueue.length && inputQueue[0].at <= boundary + 0.0001) {
      const { side, code, action, down, at } = inputQueue.shift();
      const active = appliedKeys[side];
      if (["up","down","left","right"].includes(action)) recentDirections[side][action]=at;
      if (!down) {
        active.delete(code);
        continue;
      }
      if(action==="up"||action==="down")pressHistory[side][action]=at;
      if (![...active.values()].includes(action)) {
        const elapsed = Math.max(0, Math.min(stepMs, at - (boundary - stepMs)));
        starts[side][action] ??= match.now + elapsed / 1000;
        directionsAtPress[side][action] = new Set(active.values());
        wallTimes[side][action]=at;
        order[side][action]=++inputOrder;
        if(action==="attack"||action==="skill"){
          directionPresses[side]={...pressHistory[side]};
          legacyDirection[side]=active.has(side===0?"KeyQ":"KeyP");
        }
      }
      active.set(code, action);
    }
    return starts.map((times, side) => ({
      held: new Set(appliedKeys[side].values()),
      pressed: new Set(Object.keys(times)),
      times, atPress: directionsAtPress[side], recentDirections:Object.keys(recentDirections[side]),
      wallTimes:wallTimes[side],directionPresses:directionPresses[side],order:order[side],
      physical:!lesson,legacyDirection:legacyDirection[side]
    }));
  }

  function handleKey(event, down) {
    if(down&&!event.repeat&&event.code==="Escape"&&screen==="lessons"){
      event.preventDefault();
      leaveLessons();
      return;
    }
    if (conversation && !paused) {
      event.preventDefault();
      if(down&&!event.repeat&&event.code!=="Escape"){conversation=null;clearInput();}
      if(event.code!=="Escape")return;
    }
    if (down && event.code === "Escape" && screen === "fight" && match.timing.finish > 0) {
      event.preventDefault();
      match.timing.finish=0;
      finishRound();
      return;
    }
    if (down && event.code === "Escape" && screen === "fight" && match.phase === "fight") {
      event.preventDefault();
      if (!event.repeat) togglePause();
      return;
    }
    if (screen !== "fight" || paused || match.phase !== "fight") return;
    if(lesson&&!lesson.demo&&down&&!event.repeat&&event.code==="KeyR"){
      event.preventDefault();
      startLesson(false);
      return;
    }
    const side = bindings[0][event.code]||event.code==="KeyQ" ? 0 :
      !lesson && mode === "local" && (bindings[1][event.code]||event.code==="KeyP") ? 1 : -1;
    if (side < 0 || (down && (event.ctrlKey || event.metaKey || event.altKey))) return;
    if (!down && !keysDown.has(event.code)) return;
    if (down && event.target instanceof HTMLElement && event.target.closest("button, input")) arena.focus();
    event.preventDefault();
    if (event.repeat || down === keysDown.has(event.code)) return;
    if (down) keysDown.add(event.code);
    else keysDown.delete(event.code);
    const now = performance.now();
    const eventTime = event.timeStamp;
    const at = eventTime > 0 && eventTime <= now ? eventTime : now;
    inputQueue.push({ side, code: event.code, action: bindings[side][event.code]??"legacyDirection", down, at });
  }

  function startConversation() {
    const ids=match.players.map(p=>p.id), rules=Fight.CONFIG.dialogue;
    const pair=rules.pairs[ids.slice().sort().join("|")];
    conversation={elapsed:0, lines:ids.map((id,index)=>pair?.[id]??rules.mirror[index])};
    for(let i=0;i<2;i++){
      byId("intro-portrait-"+i).replaceChildren(portrait(ids[i],"intro-art"));
      byId("intro-name-"+i).textContent=Fight.fighters[ids[i]].name;
    }
  }

  function titleEvents(events) {
    const finish=match.phase==="match"&&match.reason==="ko"&&events.some(e=>e.type==="round");
    if(finish) audioManager.finalChord();
    if(!Fight.CONFIG.features.moveTitles)return;
    const domain=events.find(e=>e.type==="super"&&e.name);
    const flash=events.find(e=>e.type==="black-flash"&&(e.chain===3||e.chain===5));
    if(finish||domain||flash) {
      const hit=events.findLast(e=>e.type==="hit"||e.type==="damage"||e.type==="black-flash");
      const name=finish?(Fight.moves[hit?.move]?.name??"终结一击"):domain?domain.name:"黑闪 ×"+flash.chain;
      moveTitle={name,kind:finish?"finish":domain?"domain":"flash",remaining:domain&&!finish?Fight.CONFIG.title.domain:Fight.CONFIG.title.normal};
      if(sound)playTone(finish?94:domain?128:202,.18,.045,"triangle");
    }
  }

  Fight.CONFIG.audio ??= {};
  Fight.CONFIG.audio.bgmGain ??= 0.18;
  class AudioManager {
    localMusic(retry=false) {
      if(!this.local||!this.localSource)return;
      if(retry&&this.localFailed){this.localFailed=false;this.local.load();}
      const wanted=music&&!paused&&!document.hidden&&!this.muted&&audio.state==="running";
      this.localWanted=wanted;
      if(!wanted){this.local.pause();this.localPlaying=false;return;}
      if(this.localFailed||this.localPending||!this.local.paused)return;
      this.localPending=true;
      const source=this.localSource;
      try {
        Promise.resolve(this.local.play()).then(()=>{
          if(source!==this.localSource)return;
          this.localPlaying=this.localWanted;
          if(!this.localWanted)this.local.pause();
        }).catch(error=>{
          if(source===this.localSource&&(error.name!=="AbortError"||this.localWanted))this.localFailure(error);
        }).finally(()=>{if(source===this.localSource)this.localPending=false;});
      } catch(error){this.localPending=false;this.localFailure(error);}
    }
    localFailure(error) {
      this.localFailed=true;this.localPlaying=false;this.local.pause();
      if(!this.localWarned)console.warn("Local BGM unavailable; using synthesized music.",error);
      this.localWarned=true;
    }
    attach() {
      if(this.compressor)return;
      this.activeVoices=new Set();
      this.compressor=audio.createDynamicsCompressor();
      this.compressor.connect(audio.destination);
      this.musicGain=audio.createGain();
      this.musicGain.gain.value=0;
      this.musicFilter=audio.createBiquadFilter();
      this.musicFilter.type="lowpass";this.musicFilter.frequency.value=1300;
      this.musicGain.connect(this.musicFilter).connect(this.compressor);
      this.baseGain=audio.createGain();this.baseGain.connect(this.musicGain);
      try {
        this.local=document.createElement("audio");
        this.localSource=/\/preview\/diff2(?:\/|$)/.test(window.location?.pathname??"")?null:"assets/audio/bgm-local.mp3";
        if(this.localSource)this.local.src=this.localSource;
        this.local.loop=true;this.local.preload="none";
        const value=new URLSearchParams(window.location?.search??"").get("bgm");
        const gain=value===null?Fight.CONFIG.audio.bgmGain:Number(value);
        this.local.volume=Math.max(0,Math.min(.6,Number.isFinite(gain)?gain:.18));
        this.local.onerror=()=>this.localFailure(this.local.error);
        audio.addEventListener?.("statechange",()=>this.localMusic());
        document.addEventListener("visibilitychange",()=>this.localMusic());
      } catch(error){this.local=null;console.warn("Local BGM unavailable; using synthesized music.",error);}
    }
    finalChord() {
      if(!music||!Fight.CONFIG.features.adaptiveMusic||!audio)return;
      this.muteUntil=audio.currentTime+Fight.CONFIG.music.silence;
      this.chordPending=true;
      this.musicGain.gain.cancelScheduledValues(audio.currentTime);
      this.musicGain.gain.setValueAtTime(0,audio.currentTime);
    }
    musicState() {
      if(!this.musicGain)return;
      const now=audio.currentTime, dynamic=Fight.CONFIG.features.adaptiveMusic;
      const domain=dynamic&&screen==="fight"&&Boolean(match?.cutIn||match?.players.some(p=>p.domain));
      const tense=dynamic&&screen==="fight"&&Boolean(match?.players.some(p=>p.hp/p.maxHP<Fight.CONFIG.music.threshold));
      const muted=dynamic&&now<(this.muteUntil??0);
      const audible=music&&!paused&&!document.hidden&&!muted;
      const next=audible?1:0;
      if(next!==this.previousGain||muted!==this.muted){
        this.musicGain.gain.cancelScheduledValues(now);
        this.musicGain.gain.setTargetAtTime(next,now,muted||!music?.005:.05);
        this.previousGain=next;
      }
      this.muted=muted;this.domain=domain;this.tense=tense;
      this.localMusic();
      this.baseGain.gain.setValueAtTime(this.localPlaying?0:1,now);
      this.musicFilter.frequency.setTargetAtTime(domain?520:1300,now,.25);
      if(this.chordPending&&!muted){
        this.chordPending=false;
        if(audible)for(const hz of [110,164.81,220])playTone(hz,.40,.022,"triangle",now,true);
      }
      if(!music)this.chordPending=false;
    }
    update() {
      if(audio)this.musicState();
      if (!audio?.createBuffer || !Fight.CONFIG.features.audio) return;
      if (!this.rain) {
        const buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
        const samples=buffer.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
        const noise=audio.createBufferSource(), filter=audio.createBiquadFilter();
        this.rain=audio.createGain();
        noise.buffer=buffer;noise.loop=true;
        filter.type="lowpass";filter.frequency.value=1200;
        noise.connect(filter).connect(this.rain).connect(this.compressor);noise.start();
      }
      this.rain.gain.setTargetAtTime(sound&&screen==="fight"&&!paused?.036:0,audio.currentTime,.08);
    }
  }
  const audioManager = new AudioManager();
  if(new URLSearchParams(window.location?.search??"").get("bgmpick")==="1"){
    const label=document.createElement("label"),picker=document.createElement("input");
    label.textContent="选择本地音乐 ";label.style.cssText="position:fixed;right:12px;bottom:12px;z-index:100;font:12px sans-serif;background:#10151e;color:#fff;padding:6px;max-width:240px";
    picker.type="file";picker.accept="audio/*";picker.style.width="160px";
    label.append(picker);document.body.append(label);
    let pickedURL=null;
    picker.addEventListener("change",()=>{
      const file=picker.files?.[0];if(!file)return;
      resumeAudio();if(!audioManager.local)return;
      audioManager.local.pause();
      if(pickedURL)URL.revokeObjectURL(pickedURL);
      pickedURL=URL.createObjectURL(file);
      audioManager.local.src=audioManager.localSource=pickedURL;
      audioManager.localFailed=false;audioManager.localWarned=false;
      audioManager.localPlaying=false;audioManager.localPending=false;
      audioManager.localMusic(true);
    });
    window.addEventListener("pagehide",()=>{if(pickedURL)URL.revokeObjectURL(pickedURL);});
  }

  function resumeAudio() {
    if ((!music && !sound) || paused) return;
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Audio) return;
    try {
      audio ??= new Audio();
      audioManager.attach();
      audioManager.localMusic(true);
      if (audio.state !== "running") audio.resume().catch(() => {});
    } catch {
      audio = null;
    }
  }

  function playTone(frequency, duration, gain, type = "sine", when = audio?.currentTime, isMusic=false, isBase=false) {
    if (!audio || audio.state !== "running" || when == null) return;
    const voice = audio.createOscillator();
    const level = audio.createGain();
    voice.type = type;
    voice.frequency.value = frequency;
    level.gain.setValueAtTime(0.001, when);
    level.gain.exponentialRampToValueAtTime(gain, when + 0.01);
    level.gain.exponentialRampToValueAtTime(0.001, when + duration);
    voice.connect(level).connect(isMusic?(isBase?audioManager.baseGain:audioManager.musicGain):audioManager.compressor);
    audioManager.activeVoices.add(voice);
    voice.onended=()=>{voice.disconnect();level.disconnect();audioManager.activeVoices.delete(voice);};
    voice.start(when);
    voice.stop(when + duration + 0.02);
  }

  function updateMusic() {
    if (!music || paused || document.hidden || !audio || audio.state !== "running") return;
    if (audio.currentTime < nextNote) return;
    if(audioManager.muted)return;
    const tones = audioManager.domain?[98,116.54,146.83,130.81]:[110,130.81,164.81,146.83,110,98,130.81,146.83];
    const dynamic=Fight.CONFIG.features.adaptiveMusic;
    const fade=Fight.CONFIG.music.fade;
    audioManager.tension=Math.max(0,Math.min(1,(audioManager.tension??0)+(audioManager.tense?1:-1)*.48/fade));
    if(dynamic&&audioManager.tension>.01)playTone(52,.19,.027*audioManager.tension,"sine",audio.currentTime,true);
    const frequency = tones[noteIndex++ % tones.length];
    if(!audioManager.localPlaying||audioManager.domain){
      playTone(frequency, 0.43, 0.022, "triangle",audio.currentTime,true,!audioManager.domain);
      playTone(frequency * 2, 0.52, 0.009,"sine",audio.currentTime,true,!audioManager.domain);
    }
    nextNote = audio.currentTime + 0.48;
  }

  function playCombatSound(events) {
    if (!sound || !events.length) return;
    if(events.some(event=>event.type==="skill-denied"&&event.player===0)&&match.now>=nextSkillCue){
      nextSkillCue=match.now+.24;
      playTone(210,.07,.021,"triangle");
    }
    const charge=events.find(event=>event.type==="charge-tier");
    if(charge)playTone([0,184,246,328][charge.tier],.12,.037,"triangle");
    const cue = Fight.CONFIG.features.audio && events.find(event => ["train-warning","train-pass","reverse-start","reverse-heal","reverse-break","gamble","ce-full"].includes(event.type));
    if (cue) playTone(({ "train-warning": 520, "train-pass": 49, "reverse-start": 235, "reverse-heal": 660, "reverse-break": 92, gamble: 310, "ce-full": 780 })[cue.type], .25, .055, "triangle");
    if (events.some(event => event.type === "perfect-guard")) playTone(720,.16,.06,"triangle");
    else if (events.some(event => event.type === "guard-break")) playTone(99,.22,.065,"sawtooth");
    else if (events.some(event => event.type === "super-release")) playTone(68, 0.24, 0.105, "triangle");
    else if (events.some(event => event.type === "super")) playTone(181, 0.34, 0.045, "triangle");
    else if (events.some(event => event.type === "black-flash")) playTone(54, 0.21, 0.10, "triangle");
    else if (events.some(event => event.type === "counter-cut")) playTone(62, .15, .095, "triangle");
    else if (events.some(event => event.type === "hit")) {
      const impact = events.find(event => event.type === "hit");
      const now = audio?.currentTime ?? 0;
      if(now - lastImpactSound >= .045){
        lastImpactSound=now;
        playTone(124 - Math.min(65,(impact.damage ?? 4) * 5), .12, .06, "triangle");
      }
    }
    else if (events.some(event => event.type === "guard-read")) {
      playTone(510,.10,.045,"triangle");
      playTone(760,.13,.038,"sine",audio ? audio.currentTime+.055 : undefined);
    }
    else if (events.some(event => event.type === "block" || event.type === "parry")) playTone(370, 0.09, 0.03, "triangle");
    else if (events.some(event => event.type === "action" && event.move)) playTone(145, 0.06, 0.009, "triangle");
  }

  let lastPositions;
  let lastFrame;
  let finishAccumulator = 0;

  const build = "diff1";
  let debug = new URLSearchParams(window.location?.search ?? "").get("debug") === "1";
  function snapshot() {
    return { build, screen, phase: match?.phase, paused, lesson:lesson?.state(), intro:conversation&&{...conversation}, moveTitle:moveTitle&&{...moveTitle}, audio:{activeVoices:audioManager.activeVoices?.size??0, domain:audioManager.domain, tense:audioManager.tense, muted:audioManager.muted, music}, timeScale: paused || screen !== "fight" ? 1 : match?.timing.timeScale ?? 1, now: match?.now, time: match?.time, wins: match?.wins.slice(),
      roster: fighterIds.slice(), fps:Math.round(1/averageFrame), quality, distance: match && Math.abs(match.players[0].x-match.players[1].x),
      players: match?.players.map(p=>({id:p.id,x:p.x,y:p.y,hp:p.hp,maxHP:p.maxHP,ce:p.meter,
        vy:p.vy, jump:p.jump&&{...p.jump}, landingRemaining:Math.max(0,(p.landingUntil??0)-match.now),
        charge:p.action?.charge?match.now-p.action.startedAt:0, chargeTier:p.action?.charge?.tier??0,
        turnRemaining:Math.max(0,(p.turnAt??-1)+Fight.CONFIG.moves.module.turn.recent-match.now),
        cancel:p.comboConfirm&&{...p.comboConfirm},
        skillCast:p.action?.skillV2?{enhanced:p.action.enhanced,cost:p.action.cost,range:p.action.range,
          damage:p.action.damage,aim:p.action.aimAngle??null}:null,
        skillNotice:p.skillNotice?.until>match.now?p.skillNotice.reason:null,skillLock:Math.max(0,(p.skillLock??0)-match.now),
        wounds:p.wounds??0, inputLog:debug?(p.inputLog??[]).map(entry=>({...entry})):undefined,
        facing:p.facing,state:p.reverse?"reverse":p.stun?"stun":p.pose,stun:p.stun,guard:!!p.guarding,guardMeter:p.guardMeter,guardBreakUntil:p.guardBreakUntil,guardEvadeUntil:p.guardEvadeUntil,perfectUntil:p.perfectUntil,
        action:p.action?.id,actionAge:p.action?.age,actionPhase:p.action?.phase,lockedFacing:p.action?.facing,skillCooldown:Math.max(0,p.abilityAt-match.now)})),
      ai: cpu && { ...(debug?{d:cpu.adaptation,tuning:cpu.tuning,perfectAttempts:cpu.perfectAttempts??0}:{}), personality:cpu.personality,decision:cpu.decision,reason:cpu.rejection,next:cpu.nextDecision },
      events: trace.map(e=>({...e})),
      cpuActions:trace.filter(e=>e.type==="action"&&e.player===1).length };
  }
  Object.defineProperty(window,"__game",{ value:Object.freeze({ snapshot,
    test:["localhost","127.0.0.1"].includes(window.location?.hostname)||window.location?.protocol==="file:" ? Object.freeze({
      place(side, coordinates) {const p=match.players[side]; for(const key of ["x","y","facing","meter"])if(Number.isFinite(coordinates[key]))p[key]=coordinates[key];},
      personality(value) {if(["aggressive","careful","punish"].includes(value))cpu.personality=value;},
      seed(value) {cpu.seed=value>>>0;},
      setHealth(side, value) {
        if (Number.isFinite(value) && match?.players[side]) {
          const p=match.players[side];
          p.hp=Math.max(0,Math.min(p.maxHP,value));
        }
      }
    }) : undefined }) });
  window.addEventListener("keydown",e=>{if(e.code==="F3"&&!e.repeat){e.preventDefault();debug=!debug;}});
  function frame(now) {
    const elapsed = Math.max(0, Math.min(.1,(now - (lastFrame ?? now)) / 1000));
    lastFrame = now;
    if(elapsed>0 && !document.hidden) averageFrame += (elapsed-averageFrame)*.035;
    if (screen === "fight" && match.timing.finish > 0) {
      finishAccumulator += elapsed;
      while (finishAccumulator >= Fight.config.step && match.timing.finish > 0) {
        match.step();
        finishAccumulator -= Fight.config.step;
      }
      if (!match.timing.finish) {
        if(mode==="cpu"&&rating&&match.phase==="match") resultDelay=Fight.CONFIG.rating.resultDelay;
        else finishRound();
      }
    }
    if(screen==="fight"&&resultDelay>0){
      resultDelay=Math.max(0,resultDelay-elapsed);
      if(resultDelay===0)finishRound();
    }
    if(conversation&&!paused){
      conversation.elapsed+=elapsed;
      if(conversation.elapsed>=Fight.CONFIG.dialogue.duration){conversation=null;clearInput();}
    }
    if (screen === "fight" && match.phase === "fight" && !paused && !conversation) {
      const interval=stepMs/(lesson?.speed??1);
      clock ??= now;
      if (now - clock > 100) clock = now - 100;
      while (clock!==null && now - clock >= interval && match.phase === "fight") {
        clock += interval;
        let inputs = readInputs(clock);
        if (cpu && !match.cutIn && !match.entrance && match.hitstop <= 0) inputs[1] = cpu.read(match, 1);
        const priorAction=match.players[0].action;
        if(lesson){
          if(lesson.demo&&lesson.tick>=Fight.CONFIG.lessons.duration){clock=now;break;}
          match.roundTicks=0;
          inputs=lesson.steer(inputs,match);
        } else if(Fight.CONFIG.features.training&&byId("input-history-option").checked){
          Training.logInput(matchInputHistory,inputs[0],match.now);
        }
        const previous = match.players.map(p => ({ player:p, x:p.x, y:p.y }));
        match.step(inputs);
        if(lesson){
          const passed=lesson.pass;
          lesson.observe(match.events,match,priorAction);
          if(lesson.pass&&!passed&&!lesson.demo){
            savePreference("lessons",JSON.stringify({...lessonProgress(),[lessonChoice.fighter+"."+lessonChoice.key]:true}));
          }
          if(match.phase!=="fight"){startLesson(lesson.demo);break;}
        }
        rating?.collect(match.events, Fight.config.roundTime - match.time, match.phase==="match"&&match.wins[0]===2&&match.wins[1]===0);
        lastPositions = match.hitstop > 0 || match.cutIn ? null : previous;
        trace.push(...match.events.map(e=>({...e,at:match.now,cpuDecision:e.player===1?cpu?.decision:undefined})));
        while (trace.length && trace[0].at < match.now - 5) trace.shift();
        for (const event of match.events) if(event.type==="ce-denied") {
          const p=match.players[event.player];
          p.ceNotice={ text:event.reason==="hp"?"血量过低":"咒力不足", until: match.now+1 };
        }
        for(const event of match.events)if(event.type==="perfect-guard"||event.type==="guard-break"){
          match.players[event.player].guardNotice={label:event.type==="perfect-guard"?"完美":"破防",until:match.now+.85};
        }
        titleEvents(match.events);
        playCombatSound(match.events);
      }
      updateHud();
      if (match.phase !== "fight" && !match.timing.finish) finishRound();
    }
    updateLessonHud();
    const history=byId("input-history");
    history.hidden=screen!=="fight"||paused||!!lesson?.demo||!lesson&&
      (!Fight.CONFIG.features.training||!byId("input-history-option").checked);
    if(!history.hidden)setText(history,(lesson?.history??matchInputHistory).map(row=>row.keys+" "+row.ms+"ms").join(" · "));
    inputManager.update();
    audioManager.update();
    updateMusic();
    const interpolation = !paused && clock !== null && match?.phase === "fight" && lastPositions ?
      { previous:lastPositions, fraction: Math.max(0, Math.min(1, (now-clock)/stepMs)) } : null;
    if(stage.clientWidth){
      const dpr=Math.min(2,window.devicePixelRatio||1);
      const width=Math.round(stage.clientWidth*dpr);
      const height=Math.round(width*Fight.config.height/Fight.config.width);
      if(stage.width!==width||stage.height!==height){stage.width=width;stage.height=height;}
    }
    Stage.draw(stage, match, now / 1000, selection, sideName(1), interpolation, quality==="low" || (quality==="auto" && averageFrame>1/42),debug);
    const prompt=byId("round-prompt"), tips=byId("quick-keys");
    const intro=byId("intro-dialogue");
    intro.hidden=!conversation||paused;
    stage.style.transform=conversation?"scale("+(1+.04*Math.min(1,conversation.elapsed/Fight.CONFIG.dialogue.duration))+")":"";
    if(conversation&&!paused){
      const rules=Fight.CONFIG.dialogue;
      for(let i=0;i<2;i++)setText(byId("intro-line-"+i),conversation.lines[i].slice(0,Math.floor(Math.max(0,conversation.elapsed-i*rules.duration/2)/rules.glyph)));
    }
    if(moveTitle&&!paused){
      if(!(match?.timing.finish>0)||moveTitle.kind==="finish")moveTitle.remaining-=elapsed;
      if(moveTitle.remaining<=0)moveTitle=null;
    }
    const banner=byId("move-title");
    banner.hidden=!moveTitle||paused;
    if(moveTitle){setText(banner,moveTitle.name);banner.dataset.kind=moveTitle.kind;}
    const live=screen==="fight"&&!lesson&&!paused&&!conversation&&match?.phase==="fight";
    prompt.hidden=!live||(!match.entrance&&match.roundTicks*Fight.config.step>=.65);
    if(!prompt.hidden) setText(prompt,match.entrance?"READY":"FIGHT");
    tips.hidden=!live;
    if(live && match.enabled("stanceMoves") && match.round<=2 && match.roundTicks*Fight.config.step<8)
      setText(tips,"S + J / U　蹲招\n跳跃时 J / U　空中招\n按住 Q　原方向招式");
    else if(live && match.enabled("directionalAttacks") && match.round<=2 && match.roundTicks*Fight.config.step<8)
      setText(tips,"面向对手 + J　突进击\nS + J　下段扫腿\nW 后立刻按 J　升龙击");
    else if(live) setText(tips,"A / D 移动 · J 攻击 · U 技能 · I 防御"+(match.round<=2&&match.roundTicks*Fight.config.step<4?"　先按 J 试试":""));
    const panel=byId("debug-panel");
    panel.hidden=!debug;
    if(debug){const {events,...state}=snapshot();panel.textContent=JSON.stringify(state,null,1);}
    requestAnimationFrame(frame);
  }

  class InputManager {
    mount() {
      if (!Fight.CONFIG.features.touch || !window.matchMedia?.("(pointer: coarse)").matches && !("ontouchstart" in window)) return;
      const surface = byId("touch-controls");
      for (const [label,code] of [["←","KeyA"],["→","KeyD"],["↑","KeyW"],["↓","KeyS"],["攻击","KeyJ"],["技能","KeyU"],["咒力","KeyL"],["领域","KeyX"]]) {
        const button = addButton(surface,label,()=>{},"chip");
        if(code==="KeyX") this.domainButton=button;
        button.addEventListener("pointerdown", e => {e.preventDefault();button.setPointerCapture(e.pointerId);handleKey({code,preventDefault(){}},true);});
        for(const event of ["pointerup","pointercancel","lostpointercapture"]) button.addEventListener(event,()=>handleKey({code,preventDefault(){}},false));
      }
    }
    update() {
      if (!this.domainButton) return;
      byId("touch-controls").hidden = screen !== "fight" || paused || match.phase !== "fight";
      const p=match?.players[0];
      this.domainButton.hidden = !p || p.domainUsed || p.meter < (p.domainCost ?? Fight.CONFIG.maxCE);
    }
  }
  const inputManager = new InputManager();
  inputManager.mount();
  buildRosters();
  buildHud();
  showKeys();
  byId("lesson-mode").hidden=!Fight.CONFIG.features.training;
  byId("lesson-mode").addEventListener("click",openLessons);
  byId("lesson-fighter").addEventListener("change",()=>fillCourses("intro"));
  byId("lesson-course").addEventListener("change",updateLessonMenu);
  byId("lesson-demo").addEventListener("click",()=>chooseLesson(true));
  byId("lesson-practice").addEventListener("click",()=>chooseLesson(false));
  byId("lesson-replay").addEventListener("click",()=>startLesson(true));
  byId("lesson-reset").addEventListener("click",()=>startLesson(false));
  byId("lesson-dummy").addEventListener("change",()=>startLesson(false));
  byId("lesson-back").addEventListener("click",leaveLessons);
  byId("input-history-option").checked=preference("inputHistory","false")==="true";
  byId("input-history-option").addEventListener("change",e=>savePreference("inputHistory",e.currentTarget.checked));
  byId("home-button").addEventListener("click", goHome);
  byId("cpu-mode").addEventListener("click", () => selectMode("cpu"));
  byId("train-mode").addEventListener("click", () => selectMode("train"));
  byId("local-mode").addEventListener("click", () => selectMode("local"));
  byId("selection-back").addEventListener("click", goHome);
  byId("start-match").addEventListener("click", () => startMatch());
  byId("pause-match").addEventListener("click", () => togglePause());
  const qualityButton=byId("quality-toggle");
  function showQuality(){ qualityButton.textContent=quality==="auto"?"画质：自动":"画质：低"; }
  showQuality();
  qualityButton.addEventListener("click",()=>{ quality=quality==="auto"?"low":"auto";savePreference("quality",quality);showQuality(); });
  byId("music-toggle").textContent = music ? "音乐：开" : "开启音乐";
  byId("sound-toggle").textContent = sound ? "音效：开" : "音效：关";
  byId("music-toggle").setAttribute("aria-pressed",String(music));
  byId("sound-toggle").setAttribute("aria-pressed",String(sound));
  byId("music-toggle").addEventListener("click", event => {
    music = !music;
    savePreference("music",music);
    resumeAudio();
    event.currentTarget.setAttribute("aria-pressed", String(music));
    event.currentTarget.textContent = "音乐 · " + (music ? "开" : "关");
    if (screen === "fight" && match.phase === "fight" && !paused) arena.focus();
  });
  byId("sound-toggle").addEventListener("click", event => {
    sound = !sound;
    savePreference("sound",sound);
    resumeAudio();
    event.currentTarget.setAttribute("aria-pressed", String(sound));
    event.currentTarget.textContent = "音效 · " + (sound ? "开" : "关");
    if (sound) playTone(390, 0.06, 0.03);
    if (screen === "fight" && match.phase === "fight" && !paused) arena.focus();
  });
  window.addEventListener("keydown", event => {
    const stamp=byId("rating-summary").querySelector?.(".rating-stamp");
    if(stamp)stamp.classList.add("skip-stamp");
    handleKey(event,true);
  });
  window.addEventListener("keyup", event => handleKey(event, false));
  window.addEventListener("blur", () => {
    clearInput();
    if (match?.timing.finish > 0) { match.timing.finish=0; finishRound(); }
    else togglePause(true);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearInput();
      if (match?.timing.finish > 0) { match.timing.finish=0; finishRound(); }
      else togglePause(true);
    }
  });
  if(Fight.CONFIG.features.releaseSelftest && new URLSearchParams(window.location?.search ?? "").get("selftest")==="1"){
    const script=document.createElement("script");
    script.src="selftest.js?v="+build+"&rev=20261208";
    document.head.append(script);
  }
  requestAnimationFrame(frame);
})();
