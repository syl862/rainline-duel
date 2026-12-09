(() => {
  "use strict";

  const {CONFIG, moves, config} = Fight;
  CONFIG.features.training = true;
  CONFIG.lessons = {
    duration: 430,
    inputLimit: 8,
    retryAfter: 3,
    opponentRepeat: 320,
    halfSpeed: .5,
    opponent: "edge",
    // Input ticks measured with the final rules at 120 Hz.
    routes: {
      pulse: { basic:[1,15,23], cancel:22, advanced:[1,12,31], flash:29 },
      prism: { basic:[1,12,57], cancel:28, advanced:[1,12,45], flash:25 },
      shear: { basic:[1,14,49], cancel:28, advanced:[1,14,37], flash:25 },
      edge: { basic:[1,14,49], cancel:28, advanced:[1,14,37], flash:31 },
    },
    moduleRoutes: {
      pulse:{basic:[1,10,73],cancel:29,advanced:[1,17,52],flash:29},
      shear:{basic:[1,12,70],cancel:29,advanced:[1,17,62],flash:25},
      edge:{basic:[1,12,72],cancel:29,advanced:[1,17,66],flash:31},
    }
  };
  const rules = CONFIG.lessons;
  const tap = (tick, key, dirs = [], side = 0) => ({tick, key, dirs, side});
  const hold = (tick, until, key, side = 0) => ({tick, until, key, dirs:[], side});
  const event = (type, move, player = 0, cancel = false) => ({type, move, player, cancel});
  const keyboard = {left:"A",right:"D",up:"W",down:"S",attack:"J",skill:"U",guard:"I",dash:"K",grab:"H",ce:"L",super:"X"};
  const caption = row => [...row.dirs.map(d=>({left:"←",right:"→",up:"↑",down:"↓"})[d]), keyboard[row.key]].join(" + ");
  const enabled = lesson => (lesson.requires ?? []).every(key=>CONFIG.features[key]);

  const routeFor=id=>CONFIG.features.attackV2&&rules.moduleRoutes[id]||rules.routes[id];
  function courses(id) {
    const route=routeFor(id);
    const basics=n=>Array.from({length:n},(_,i)=>({...event("hit",id+(i+1)),combo:i+1}));
    const combo=route.basic.map(t=>tap(t,"attack"));
    const downSkill=id+"SkillDown";
    const cancel=[event("action",downSkill,0,true),event("hit",downSkill)];
    const recipe = (key,name,script,goals,options={})=>({key,name,script,goals,...options});
    const cancelCourse=recipe("cancel","取消连段", [combo[0],tap(route.cancel,"skill",["down"])],
      [...basics(1),...cancel],{requires:["skills","directionalSkills"],hint:"第一击命中后接 S + U。"});
    return [
      recipe("intro","移动与普攻三连",[hold(1,7,"left"), ...combo.map(row=>({...row,tick:row.tick+16}))],
        [event("move"), ...basics(3)], {hint:"先按 A 或 D 移动，第一击碰到木桩后接 J。"}),
      recipe("guard","防御与完美格挡",[hold(1,74,"guard"),tap(30,"attack",["left"],1),
        tap(151,"attack",["left"],1),hold(162,187,"guard")],
        [event("block",null,1),event("perfect-guard")],
        {requires:["guardSystem"],gap:92,hint:"先按住 I 挡一击。第二次看见木桩踏步后重新按 I。"}),
      recipe("flash","黑闪",[tap(1,"attack",["right"]),tap(route.flash,"attack")],
        [event("hit",id+"DirForward"),event("black-flash")],
        {requires:["blackFlash","directionalAttacks"],hint:"先按向前 + J 再松开方向，命中时重新按 J。"}),
      recipe("direction","方向攻击",[tap(1,"attack",["right"]),tap(75,"attack",["down"]),tap(190,"up"),tap(191,"attack",["up"])],
        [event("hit",id+"DirForward"),event("hit",id+"DirDown"),event("hit",id+"DirUp")],
        {requires:["directionalAttacks"],hint:"依次用前 + J、S + J，再按 W 后立刻按 J。",gap:50}),
      cancelCourse,
      recipe("throw","抓取与拆投",[tap(1,"grab",[],1),tap(30,"grab"),hold(72,157,"right"),tap(161,"grab")],
        [event("throw-tech"),event("throw-hold")],
        {requires:["guardSystem"],gap:45,hint:"被抓时按 H 拆投，再走到木桩旁边用 H 抓取。"}),
      (CONFIG.features.reverseTechnique ?
        recipe("charge","赌与反转术式",[hold(1,12,"ce"),hold(44,328,"ce")],[event("gamble"),event("reverse-heal")],
          {requires:["gamble","reverse"],ce:40,hpFactor:.7,hint:"点按 L 先换取咒力，随后按住 L 进入读条。"}) :
        recipe("charge","咒力使用 · 赌",[hold(1,12,"ce")],[event("gamble")],
          {requires:["gamble"],ce:40,hpFactor:.7,hint:"L 点按：以血换咒力。"})),
      recipe("domain","领域展开",[tap(10,"super")],[event("super-release")],
        {requires:["domain"],ce:100,hint:"咒力达到 100 后按 X 或空格。"}),
      recipe("basic","入门 · 三段普攻",combo,basics(3),{hint:"看第一击命中，再按 J 衔接。"}),
      {...cancelCourse,key:"intermediate",name:"进阶 · 普攻接下方向技能"},
      recipe("advanced","高级 · 二段普攻接下方向技能",
        [tap(route.advanced[0],"attack"),tap(route.advanced[1],"attack"),tap(route.advanced[2],"skill",["down"])],
        [...basics(2),...cancel],{requires:["skills","directionalSkills"],hint:"第二段命中后，用 S + U 取消收招。"}),
    ].filter(enabled);
  }

  class Lesson {
    constructor(course, demo, dummy, speed) {
      this.course=course;
      this.demo=demo;
      this.dummy=dummy;
      this.speed=demo&&speed?rules.halfSpeed:1;
      this.tick=0;
      this.index=0;
      this.history=[];
      this.hits=0;
      this.maxCombo=0;
      this.flash=0;
      this.damage=0;
      this.fails=0;
      this.pass=false;
      this.moved=false;
      this.attemptAt=null;
    }
    setup(match) {
      const [player,dummy]=match.players;
      player.x=470;
      dummy.x=470+(this.course.gap??60);
      this.startX=player.x;
      player.meter=this.course.ce??55;
      if(this.course.hpFactor)player.hp=player.maxHP*this.course.hpFactor;
      match.entrance=0;
    }
    scripted(side, tick=this.tick) {
      const pressed=new Set(),held=new Set();
      for (const row of this.course.script) {
        if (row.side!==side)continue;
        if (row.tick===tick) {
          pressed.add(row.key);
          for(const dir of row.dirs)held.add(dir);
        }
        if(row.until>=tick&&row.tick<=tick)held.add(row.key);
      }
      return {pressed,held};
    }
    steer(inputs, match) {
      this.tick++;
      if(this.demo)return [this.scripted(0),this.scripted(1)];
      const scriptedOpponent=this.course.script.some(row=>row.side===1);
      if(scriptedOpponent&&this.dummy==="attack")inputs[1]=this.scripted(1,(this.tick-1)%rules.opponentRepeat+1);
      else if(this.dummy==="guard")inputs[1]={held:new Set(["guard"]),pressed:new Set()};
      else if(this.dummy==="attack"){
        const key=this.course.key==="throw"?"grab":"attack";
        inputs[1]={held:new Set(),pressed:new Set(this.tick%96===1?[key]:[])};
      }
      logInput(this.history,inputs[0],match.now);
      if(inputs[0].pressed.size&&this.attemptAt===null)this.attemptAt=this.tick;
      return inputs;
    }
    observe(events, match, previousAction) {
      const p=match.players[0];
      const step=[...events];
      if(!this.moved&&Math.abs(p.x-this.startX)>3&&p.walking){
        this.moved=true;
        step.unshift({type:"move",player:0});
      }
      for(const e of step){
        if(e.player===0&&e.type==="hit"){
          this.hits++;
          this.maxCombo=Math.max(this.maxCombo,e.combo??1);
        }
        if(e.player===0&&e.type==="black-flash")this.flash++;
        if(e.player===0&&e.type==="damage")this.damage+=e.amount;
        const wanted=this.course.goals[this.index];
        if(wanted&&e.player===wanted.player&&e.type===wanted.type&&(!wanted.move||wanted.move===e.move)&&
          (!wanted.combo||e.combo>=wanted.combo)&&
          (!wanted.cancel||previousAction?.connected&&previousAction.id!==e.move)) this.index++;
      }
      this.pass=this.index===this.course.goals.length;
      if(!this.pass&&!this.demo&&this.attemptAt!==null&&this.tick-this.attemptAt>=rules.duration){
        this.fails++;
        this.attemptAt=null;
        this.index=0;
        this.moved=false;
        this.startX=p.x;
      }
    }
    state() {
      return {key:this.course.key, demo:this.demo, pass:this.pass, tick:this.tick, index:this.index,
        hits:this.hits, maxCombo:this.maxCombo, flash:this.flash, damage:Math.round(this.damage*10)/10, fails:this.fails};
    }
  }

  function logInput(history,input,now) {
    const keys=[...input.pressed].map(key=>keyboard[key]).filter(Boolean);
    if(!keys.length)return;
    history.push({keys:keys.join(" + "),ms:Math.round((now-(history.at(-1)?.now??now))*1000),now});
    if(history.length>rules.inputLimit)history.shift();
  }

  function cancelGraph() {
    const moveRow=id=>({id,name:moves[id].name,startup:moves[id].startup,active:moves[id].active,recovery:moves[id].recovery});
    const branches={
      prism:[["prismFront","prism2"],["prism2","prismLift"]],
      shear:[["shearFront","shear2"],["shear1","shearLate"],["shear2","shearBranch"],["shearLate","shear3"],
        ["shearLate","shearBranch"],["shearBranch","shear4"],["shear4","shear5"]],
      edge:[["edgeFront","edge2"],["edge2","edgeFront"]],
      pulse:[["pulseFront","pulse2"]]
    };
    return Object.keys(rules.routes).flatMap(id=>{
      const combo = [1,2,3].map(n=>moveRow(id+n));
      const paths=combo.flatMap((from,i)=>{
        const out=[];
        if(i<2)out.push({from:from.id,to:combo[i+1].id,
          window:id==="prism"?CONFIG.characters.gojo.basic.linkWindow:moves[from.id].stun});
        if(id==="prism")out.push({from:from.id,to:id+"Dash",window:moves[from.id].stun});
        if(i===2&&(id==="edge"||id==="pulse"))out.push({from:from.id,to:"jump",window:moves[from.id].stun});
        for(const to of [id+"SkillUp",id+"SkillDown","U"])out.push({from:from.id,to,window:moves[from.id].stun});
        return out;
      });
      const extra=branches[id].map(([from,to])=>({from,to,
        window:id==="prism"&&to==="prismLift"?CONFIG.characters.gojo.basic.linkWindow:to==="shearLate"?.61-.17:moves[from].stun}));
      if(id==="prism")extra.push({from:"prismLift",to:"prismDash",window:moves.prismLift.stun});
      const activeRoutes=[...paths,...extra];
      const timings=[...new Set([...combo.map(move=>move.id),...activeRoutes.flatMap(path=>[path.from,path.to])])].
        filter(move=>moves[move]).map(moveRow);
      return [{fighter:id,moves:timings,paths:activeRoutes,buffer:CONFIG.input.buffer,
        confirmedGroundSkill:"命中且对手仍处于硬直时，地面招式可取消到 U、↓U；↑U 还需处于起跳窗口。"}];
    });
  }
  globalThis.Training = {Lesson,courses,logInput,caption,cancelGraph,routeFor};
})();
