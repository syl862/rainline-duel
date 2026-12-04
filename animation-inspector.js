(() => {
  "use strict";
  if (new URLSearchParams(window.location?.search ?? "").get("anim") !== "1") return;
  const { moves, fighters, config } = Fight;
  const shared = {
    prism: ["pull","dive","blueOrb"],
    shear: ["wave","diagonal","cleave","shrineFinish","showcaseSlash"],
    edge: ["drawFront","drawBack","enhance","echo","violetOrb"],
    pulse: ["groundPunch","delayedPunch"]
  };
  const poses = ["idle","walk","jump","crouch","guard","hit","down","rise","ko"];
  const exempt = new Set(["jump","crouch","down","rise","ko"]);
  const labels = {idle:"待机",walk:"行走",jump:"跳跃",crouch:"下蹲",guard:"防御",hit:"受击",down:"倒地",rise:"起身",ko:"击倒"};
  const fps = 60, width = 540, height = 275, origin = 270, floor = 220;
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const c = canvas.getContext("2d",{willReadFrequently:true});
  const entries = id => [...poses,...Object.keys(moves).filter(key =>
    key.startsWith(id) || shared[id].includes(key))];
  const duration = key => moves[key] ? moves[key].startup+moves[key].active+moves[key].recovery : .5;

  function frames(id,key,facing=1) {
    const m=new Fight.Match([id,"pulse"],{showcase:true});
    const p=m.players[0], rival=m.players[1];
    const start=300;
    p.x=start; rival.x=facing>0?config.maxX:config.minX;
    p.facing=facing;
    p.pose=moves[key]?(moves[key].dash||moves[key].airDash?"dash":"attack"):key;
    const definition=moves[key];
    if(definition) m.startAction(p,key,facing);
    if(key.endsWith("Air")||/Air[JU]$/.test(key)||key.endsWith("Slam")||key==="dive")p.y=66;
    if(moves[key]?.airDash||Fight.CONFIG.features.jumpV2&&key.endsWith("Slam")){
      m.showcase=true;
      m.beginJump(p,0,true);
      p.y=67;p.vy=0;
      m.startAction(p,key,facing,moves[key].airDash?"dash":"attack");
    }
    const result=[];
    const count=Math.ceil((p.action?p.action.startup+p.action.active+p.action.recovery:duration(key))*fps);
    for(let i=0;i<=count;i++){
      const x=p.x-start, time=i/fps;
      c.clearRect(0,0,width,height);
      c.save(); c.translate(origin+x,floor);
      const neutral=()=>FighterArt.draw(c,p,time,p.x,rival);
      if(!StanceArt.draw(c,p,neutral))neutral();
      c.restore();
      const data=c.getImageData(0,0,width,height);
      let l=width,r=-1,t=height,b=-1;
      for(let j=3;j<data.data.length;j+=4){
        if(data.data[j]<96) continue;
        const pixel=(j-3)/4, px=pixel%width,py=Math.floor(pixel/width);
        l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,py);b=Math.max(b,py);
      }
      const rect=r>=0?{left:l,right:r,top:t,bottom:b,width:r-l+1,height:b-t+1}:null;
      result.push({art:data,rect,x,time,anchor:origin+x,phase:p.action?.phase??"pose",
        action:p.action&&{...p.action},y:p.y});
      if(i===count) break;
      if(moves[key])for(let j=0;j<2;j++)m.advance(p);
      if(key==="walk")p.x+=facing*fighters[id].speed/fps;
      if(key==="jump")p.vy=Math.cos(time*Math.PI*2)*260;
    }
    return result;
  }

  function paint(ctx,f,index,total,facing,overlay=true){
    ctx.putImageData(f.art,0,0);
    ctx.save();
    ctx.globalCompositeOperation="destination-over";
    ctx.fillStyle="#101927";ctx.fillRect(0,0,width,height);
    ctx.restore();
    if(!overlay)return;
    ctx.font="12px system-ui";
    ctx.fillStyle="#d7e8f0";
    ctx.fillText(`${index+1}/${total}  ${Math.round((f.time??0)*1000)} ms  ${f.phase}  ·  16.7 ms/sample`,9,17);
    ctx.strokeStyle="#76dffe";
    ctx.beginPath();ctx.moveTo(f.anchor-7,floor);ctx.lineTo(f.anchor+7,floor);
    ctx.moveTo(f.anchor,floor-7);ctx.lineTo(f.anchor,floor+7);ctx.stroke();
    if(f.rect){
      ctx.strokeStyle="#c5dcea88";
      ctx.beginPath();ctx.moveTo(f.rect.left,f.rect.top);ctx.lineTo(f.rect.right,f.rect.top);ctx.stroke();
    }
    const a=f.action;
    const upper=a?.grab?1:a?.slam?42:a?.dive?88:a?.maxY??(a?.level==="overhead"?90:74);
    const lower=a?.grab?0:a?.dive?85:a?.maxY??(a?.level==="overhead"?112:86);
    ctx.strokeStyle="#46da9e";
    ctx.strokeRect(f.anchor-8,floor-(a?.level==="low"?60:105),16,a?.level==="low"?57:102);
    if(a?.damage&&a.range&&!a.line&&!a.projectile){
      ctx.strokeStyle=a.phase==="active"?"#ff7474":"#cf8a8a88";
      ctx.setLineDash(a.phase==="active"?[]:[4,3]);
      const y=floor-upper;
      ctx.strokeRect(f.anchor,y,facing*a.range,upper+lower);
      ctx.setLineDash([]);
    }
  }

  function metrics(id,key){
    const idle=frames(id,"idle")[0].rect;
    const samples=frames(id,key), a=samples[0].action;
    const valid=samples.filter(f=>f.rect);
    const poseVariation=f=>f.rect.width/f.rect.height/(idle.width/idle.height);
    const heightRatio=valid.map(f=>f.rect.height/idle.height);
    const aspect=valid.map(poseVariation);
    const minMax=list=>[Math.min(...list),Math.max(...list)].map(v=>+v.toFixed(3));
    const floorDrift=valid.map(f=>Math.abs(f.rect.bottom-samples[0].rect.bottom)/idle.height);
    const jumps=samples.slice(1).map((f,i)=>Math.abs(f.x-samples[i].x)/idle.height);
    return {role:id,action:key,sourceFrames:StanceArt.frames(),frames:samples.length,seconds:+(a?a.startup+a.active+a.recovery:duration(key)).toFixed(3),
      idleHeight:idle.height,heightRatio:minMax(heightRatio),aspectRatio:minMax(aspect),
      visibleSoleDrift:+Math.max(...floorDrift).toFixed(3),
      jumpRatio:+Math.max(...jumps).toFixed(3),displacement:+samples.at(-1).x.toFixed(2),
      aspectFlagFrames: samples.flatMap((f,i)=>f.rect&&Math.abs(poseVariation(f)-1)>.15?[i+1]:[]).join(" "),
      startup:a?.startup??null,active:a?.active??null,recovery:a?.recovery??null,damage:a?.damage??0,
      exempt:exempt.has(key)||Boolean(a?.slam||a?.dive||a?.dash||key.endsWith("Air")||a?.level==="low")};
  }

  const panel=document.createElement("section");
  panel.className="anim-inspector";
  panel.innerHTML='<h2>动作检视</h2><label>角色 <select></select></label> <label>动作 <select></select></label> <button type="button">播放</button> <button type="button">上一帧</button> <button type="button">下一帧</button> <button type="button">导出 PNG</button> <label><input type="checkbox"> 镜像</label><p>蓝十字为根锚点，白线为渲染头顶，绿框示意投射物受击高度，红框为近战目标中心区域。</p>';
  document.querySelector(".arena").before(panel);
  const [who,what]=panel.querySelectorAll("select");
  const [play,prev,next,download]=panel.querySelectorAll("button");
  const mirror=panel.querySelector("input");
  const view=document.createElement("canvas");view.width=width;view.height=height;panel.append(view);
  for(const [id,f] of Object.entries(fighters))who.add(new Option(f.name,id));
  let items=[], pos=0, timer;
  function render(){const f=items[pos];if(f)paint(view.getContext("2d"),f,pos,items.length,mirror.checked?-1:1);}
  function stop(){clearInterval(timer);timer=null;play.textContent="播放";}
  function load(){
    stop();pos=0;
    try { items=frames(who.value,what.value,mirror.checked?-1:1);render(); }
    catch(error){
      if(error.name!=="SecurityError")throw error;
      const ctx=view.getContext("2d");ctx.fillStyle="#132132";ctx.fillRect(0,0,width,height);
      ctx.fillStyle="#f2f8ff";ctx.font="15px system-ui";ctx.fillText("请通过本地 HTTP 或试玩网址打开动作检视。",20,45);
    }
  }
  function roster(){what.replaceChildren();for(const key of entries(who.value))what.add(new Option(moves[key]?.name??labels[key],key));load();}
  function sheet(id,key,all=false){
    const samples=frames(id,key), count=all?samples.length:Math.min(8,samples.length);
    const target=document.createElement("canvas"), cols=4, cellW=280, cellH=235;
    target.width=cellW*cols;target.height=cellH*Math.ceil(count/cols);
    const out=target.getContext("2d");
    for(let i=0;i<count;i++){
      const n=Math.round(i*(samples.length-1)/Math.max(1,count-1));
      paint(c,samples[n],n,samples.length,1,false);
      const x=i%cols*cellW,y=Math.floor(i/cols)*cellH;
      out.fillStyle="#101927";out.fillRect(x,y,cellW,cellH);
      out.save();out.beginPath();out.rect(x,y+22,cellW,cellH-22);out.clip();
      out.drawImage(canvas,x+(cellW-width*.7)/2,y+27,width*.7,height*.7);out.restore();
      out.fillStyle="#dcecf8";out.font="12px sans-serif";
      out.fillText(`${id} · ${key} · #${n+1} · ${Math.round(samples[n].time*1000)}ms · ${samples[n].phase}`,x+8,y+17);
    }
    return target.toDataURL("image/png");
  }
  play.onclick=()=>{if(timer){stop();return;} play.textContent="暂停";timer=setInterval(()=>{pos=(pos+1)%items.length;render();},1000/fps);};
  prev.onclick=()=>{stop();pos=Math.max(0,pos-1);render();};
  next.onclick=()=>{stop();pos=Math.min(items.length-1,pos+1);render();};
  who.onchange=roster;what.onchange=mirror.onchange=load;
  download.onclick=()=>{const a=document.createElement("a");a.download=`${who.value}-${what.value}.png`;a.href=sheet(who.value,what.value,true);a.click();};
  window.__animation=Object.freeze({entries,metrics,sheet,ready:()=>FighterArt.ready()});
  window.addEventListener("load",roster,{once:true});
})();
