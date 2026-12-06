(() => {
  "use strict";
  const {CONFIG, Match, config, moves} = Fight;
  if (!CONFIG.features.releaseSelftest || new URLSearchParams(location.search).get("selftest") !== "1") return;

  const idle = () => ({pressed:new Set(), held:new Set()});
  const normal = () => new CPU("normal");
  function tick(match,cpu) {
    const action = !match.entrance && !match.cutIn && match.hitstop <= 0 ? cpu.read(match,1) : idle();
    match.step([idle(),action]);
    return action;
  }
  function standing() {
    const makeMatch=()=>new Match(["pulse","shear"],{showcase:true});
    let match=makeMatch(),cpu=normal(),attacks=0,idleSteps=0,maxIdle=0,restarts=0;
    const requested=Math.round(20/config.step);
    for(let step=0;step<requested;step++){
      if(match.phase!=="fight"){
        match=makeMatch();cpu=normal();idleSteps=0;restarts++;
      }
      const actor=match.players[1], x=actor.x, active=!match.entrance&&!match.cutIn;
      const intent=tick(match,cpu);
      const acted=Math.abs(actor.x-x)>.01||actor.action?.damage>0||actor.guarding||intent.held.has("guard");
      idleSteps=active&&!acted?idleSteps+1:0;
      maxIdle=Math.max(maxIdle,idleSteps);
      attacks+=match.events.filter(e=>e.type==="action"&&e.player===1&&moves[e.move]?.damage>0).length;
    }
    const longestIdle=maxIdle*config.step;
    return {pass:attacks>=8&&longestIdle<=1.2,attacks,seconds:requested*config.step,
      longestIdle,restarts,playerHP:match.players[0].hp};
  }
  function crossover() {
    let hits=0, checked=0;
    for(const id of ["pulse","prism","shear","edge"]) {
      const match=new Match([id,"pulse"]), [attacker,target]=match.players;
      attacker.x=500; target.x=530;
      match.step([{pressed:new Set(["attack"]),held:new Set()},idle()]);
      if(attacker.action?.phase!=="startup" || attacker.action.facing!==1) continue;
      const hp=target.hp;
      target.x=474;
      for(let i=0;i<100 && attacker.action;i++) match.step([idle(),idle()]);
      hits+=Number(target.hp<hp);
      checked++;
    }
    return {pass:hits===0 && checked===4,hits,checked};
  }
  function complete() {
    const match=new Match(["pulse","shear"],{showcase:true}), cpu=normal(), rounds=[];
    for(let round=0; round<8;round++) {
      for(let i=0;i<Math.ceil((config.roundTime+8)/config.step) && match.phase==="fight";i++) tick(match,cpu);
      if(match.phase==="fight") break;
      rounds.push({seconds:Math.round((config.roundTime-match.time)*100)/100,reason:match.reason,winner:match.winner});
      if(match.phase==="match") break;
      while(match.timing.finish>0) match.step();
      cpu.updateDifficulty(match.winner, match.players[0].hp/match.players[0].maxHP);
      if(!match.nextRound())break;
    }
    return {pass:match.phase==="match" && Math.max(...match.wins)===2,score:match.wins,rounds};
  }

  const panel=document.createElement("section");
  panel.id="release-selftest";
  panel.setAttribute("aria-label","发布自检");
  const heading=document.createElement("h2");
  heading.textContent="发布自检";
  const note=document.createElement("p");
  note.textContent="在独立战斗实例中自动运行。完整人机使用站桩玩家，不布置 KO。";
  const output=document.createElement("textarea");
  output.readOnly=true; output.rows=15; output.cols=44;
  output.setAttribute("aria-label","可复制的自检结果");
  const copy=document.createElement("button");
  copy.type="button"; copy.textContent="选中结果";
  copy.onclick=()=>{output.focus();output.select();};
  panel.append(heading,note,output,copy);
  document.body.prepend(panel);
  const checks=[["站桩 20 秒",standing],["前摇越位",crossover],["完整人机",complete]];
  output.value=checks.map(([title,run])=>{
    try {
      const {pass,...data}=run();
      return `${pass?"PASS":"FAIL"} ${title}\n${JSON.stringify(data)}`;
    } catch(error) {
      return `FAIL ${title}\n${error.message}`;
    }
  }).join("\n\n");
})();
