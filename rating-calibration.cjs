"use strict";
require("./combat.js");
require("./cpu.js");
for(const style of ["casual","active"]){
 const scores=[];
 for(let game=0;game<20;game++){
  let seed=987+game;
  Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const ids=["pulse",["pulse","shear","edge","prism"][game%4]];
  const m=new Fight.Match(ids,{showcase:true});
  const cpu=new CPU("normal"), rating=new Fight.Rating(m.players[0].maxHP);
  cpu.seed=730+game;cpu.personality=["aggressive","careful","punish"][game%3];
  for(let i=0;i<39000&&m.phase!=="match";i++){
   if(m.phase==="round"){m.nextRound();continue;}
   const [a,b]=m.players,gap=Math.abs(a.x-b.x),held=new Set(),pressed=new Set();
   const forward=a.x<b.x?"right":"left";
   if(gap>(style==="active"?65:88))held.add(forward);
   if(i%(style==="active"?24:49)===0&&gap<132){
     pressed.add("attack");
     if(style==="active"&&i%5===0)held.add("down");
   }
   if(i%57===0&&gap<160&&a.meter>=20)pressed.add("skill");
   if(i%31===0&&gap<180&&a.meter>=100)pressed.add("super");
   m.step([{held,pressed},m.entrance||m.cutIn||m.hitstop>0?{}:cpu.read(m)]);
   rating.collect(m.events,Fight.config.roundTime-m.time,m.wins[0]===2&&m.wins[1]===0);
  }
  if(m.phase==="match"&&m.winner===0)scores.push(rating.score().total);
 }
 const grades=Object.fromEntries(["S","A","B"].map(g=>[g,scores.filter(score=>Fight.Rating.grade(score)===g).length]));
 console.log(JSON.stringify({style,matches:20,wins:scores.length,grades,scores:scores.map(n=>+n.toFixed(2))}));
}
