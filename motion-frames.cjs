"use strict";
require("./combat.js");
require("./training.js");
const {CONFIG, Match, fighters, moves}=Fight;
const ids=Object.keys(fighters);
const moduleRules=CONFIG.moves.module;
const tags={J1:["J2","U","K","→J","↓J","↑J"],J2:["J3","U","K","→J","↓J","↑J"],J3:["U","K"]};

function sample(id, enabled) {
  CONFIG.features.attackV2=enabled;
  const match=new Match([id,"edge"],{showcase:true});
  const [p,rival]=match.players;
  p.x=380;rival.x=800;
  const ids=[id+"1",id+"2",id+"3",id+"Air",id+"Slam"];
  if(enabled)ids.push(id+"Turn",id+"AirDash");
  return ids.filter(key=>moves[key]).map(key=>{
    p.turnAt=null;
    match.startAction(p,key);
    const a=p.action;
    const stepDistance=a.airDash?CONFIG.moves.bodyWidths[id]*CONFIG.jump.dashWidths:
      a.stepDistance??(a.plantStep?a.stride*a.startup:a.stride*(a.startup+.32*a.active))??0;
    return {id:key,name:a.name,startup:a.startup,active:a.active,recovery:a.recovery,
      displacement:Number.isFinite(stepDistance)?+stepDistance.toFixed(2):0,
      range:a.range,damageBeforeScaling:a.damage,
      cancel:enabled?(tags["J"+a.comboStage]??[]):[]};
  });
}
const feature=CONFIG.features.attackV2;
const rows=ids.map(id=>({id,before:sample(id,false),after:sample(id,true)}));
CONFIG.features.attackV2=feature;
const skillSets=ids.map(id=>{
  const cfg=CONFIG.skills;
  const entries=[cfg.neutral[id],id+"SkillUp",id+"SkillDown"];
  return {fighter:id,skills:entries.map((move,index)=>{
    const a=moves[move];
    const before=move==="prismMarker"?[0,0,0]:[a.startup,a.active,a.recovery];
    const cd=index?a.variantCooldown:CONFIG.skill.cooldown;
    return {move,name:a.name,before:{phases:before,cost:index?CONFIG.directionalSkills.cost:CONFIG.skill.cost,
      cooldown:cd,lock:CONFIG.directionalSkills.lock},
      after:{phases:[Math.min(a.startup,a.projectile?cfg.rangedStart:cfg.start),a.active,Math.min(a.recovery,cfg.miss)],
        hitRecoveryCap:cfg.hit,costBase:0,costEnhanced:index?cfg.directionCost:cfg.cost,
        cooldownBase:index?cfg.directionCooldown:cfg.baseCooldown,cooldownEnhanced:cd,lock:cfg.lock}};
  })};
});
const graph={newRules:Object.entries(tags).map(([from,to])=>({from,to,window:moduleRules.cancel,
  confirm:from==="J3"?["hit"]:["hit","block"],skillV2OnBlock:from==="J3"?["U"]:[]})),
  legacyBranches:Training.cancelGraph(),moves:rows,skills:skillSets};
const dump=JSON.stringify(graph,null,2)+"\n";
if(process.argv[2])require("node:fs").writeFileSync(process.argv[2],dump);
else process.stdout.write(dump);
