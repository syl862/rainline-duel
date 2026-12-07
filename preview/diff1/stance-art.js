(() => {
  "use strict";
  const roles={pulse:"itadori",prism:"gojo",shear:"sukuna",edge:"okkotsu"};
  const names={AirJ:"air_j",AirU:"air_u",CrouchJ:"crouch_j",CrouchU:"crouch_u"};
  const files=new Map();
  for(const [path,meta] of Object.entries(globalThis.StanceFrames??{})){
    if(typeof Image!=="function")break;
    const image=new Image();
    image.src="assets/moves/"+path;
    files.set(path,{image,meta});
  }

  function draw(c,p,neutral) {
    const a=p.action, code=names[a?.id?.slice(p.id.length)];
    if(!a?.stanceMove||!code)return false;
    const phase=a.phase==="startup"?"prep":"strike";
    const palm=a.id==="prismAirJ";
    const fade=Math.min(1,Math.max(0,palm?(a.age-a.startup-a.active)/.10:
      (a.age-a.startup-a.active-a.recovery*.4)/Math.max(.001,a.recovery*.6)));
    const data=files.get(roles[p.id]+"/"+code+"_"+phase+".png");
    if(!data?.image.naturalWidth)return false;
    const {meta,image}=data;
    const anchor=code.startsWith("air")?-(meta.hipOffset??Fight.CONFIG.skills.bodyHeight[p.id]*.48):0;
    if(fade>0){
      c.save();
      c.globalAlpha*=fade;
      neutral?.();
      c.restore();
    }
    c.save();
    c.scale(a.facing,1);
    c.globalAlpha*=1-fade;
    const paint=({meta:m,image:i})=>c.drawImage(i,-m.anchor[0]*m.scale,
      -(m.hipOffset??0)-m.anchor[1]*m.scale,i.width*m.scale,i.height*m.scale);
    if(palm){
      const motion=Math.min(1,a.age/(a.startup+.04));
      c.translate(47*.25*(1-(1-motion)**2)*(1-fade),0);
      c.rotate(Math.PI/180*8*Math.sin(Math.PI*motion)*(1-fade));
      if(a.phase==="active")for(const [delay,alpha] of [[2,.12],[1,.22]]){
        c.save();c.translate(-4*delay,-delay);c.globalAlpha*=alpha;paint(data);c.restore();
      }
      const mix=Math.max(0,Math.min(1,(a.age-a.startup)/.04));
      const prep=files.get("gojo/air_j_prep.png");
      if(phase==="strike"&&mix<1&&prep?.image.naturalWidth){
        c.save();c.globalAlpha*=1-mix;paint(prep);c.restore();c.globalAlpha*=mix;
      }
    }
    if(palm)paint(data);
    else c.drawImage(image,-meta.anchor[0]*meta.scale,anchor-meta.anchor[1]*meta.scale,image.width*meta.scale,image.height*meta.scale);
    c.restore();
    return true;
  }

  function hasFrame(p) {
    const a=p.action, code=names[a?.id?.slice(p.id.length)];
    return files.has(roles[p.id]+"/"+code+"_"+(a.phase==="startup"?"prep":"strike")+".png");
  }

  const bone="#d2cbd1", shade="#827b92", ink="#15141c";
  function shape(c, color, points) {
    c.beginPath();
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.closePath(); c.fillStyle=color; c.fill();
    c.strokeStyle=ink; c.lineWidth=.021; c.stroke();
  }

  function hand(c) {
    shape(c,bone,[[-.10,0],[-.12,-.25],[-.08,-.51],[-.22,-.64],[-.29,-.74],
      [-.26,-.77],[-.12,-.64],[-.18,-.92],[-.13,-.93],[-.06,-.72],
      [-.053,-1],[-.002,-1],[.023,-.72],[.077,-.97],[.12,-.95],[.093,-.72],
      [.194,-.9],[.235,-.88],[.174,-.65],[.104,-.51],[.085,-.29],[.12,0]]);
    shape(c,shade,[[-.083,-.04],[-.09,-.24],[-.04,-.51],[.017,-.6],[.08,-.57],[.04,-.39],[.026,-.08]]);
    for(const [x,y,dx] of [[-.27,-.75,-.04],[-.156,-.91,-.02],[-.026,-.98,0],[.10,-.94,.014],[.212,-.873,.04]]){
      shape(c,ink,[[x-.022,y+.02],[x+.020,y+.012],[x+dx,y-.074]]);
    }
  }

  function fallingRika(c,e,f) {
    const size=Math.max(56,e.range*1.7);
    c.translate(0,-145*(1-f)); c.scale(size,size);
    const smoke=c.createLinearGradient(0,-.59,-.47,.04);
    smoke.addColorStop(0,ink); smoke.addColorStop(1,"#15141c00");
    shape(c,smoke,[[-.49,-.61],[-.13,-.51],[-.25,-.29],[-.49,-.23],[-.62,-.08],
      [-.47,.03],[-.74,-.02],[-.82,-.17],[-.66,-.33],[-.65,-.51]]);
    shape(c,ink,[[-.48,-.60],[-.67,-.61],[-.80,-.80],[-.99,-.83],[-.77,-.89],
      [-.94,-1.06],[-.57,-.99],[-.28,-1.01],[-.06,-.81],[-.21,-.57]]);
    shape(c,shade,[[-.60,-.63],[-.42,-.81],[-.16,-.76],[.04,-.54],[-.13,-.37],[-.37,-.40]]);
    for(const [x,y,angle,scale] of [[-.42,-.58,2.49,.52],[-.05,-.57,2.72,.67]]){
      c.save(); c.translate(x,y); c.rotate(angle); c.scale(scale,scale); hand(c); c.restore();
    }
    shape(c,bone,[[-.46,-.86],[-.28,-1],[-.04,-.96],[.13,-.78],[.08,-.65],
      [-.07,-.57],[-.24,-.64],[-.36,-.71]]);
    shape(c,ink,[[-.28,-.73],[.085,-.73],[.055,-.635],[-.08,-.575],[-.225,-.64]]);
    for(let i=0;i<4;i++){
      const x=-.224+i*.071;
      shape(c,"#efe6d6",[[x,-.731],[x+.06,-.731],[x+.031,-.658]]);
    }
  }

  function drawSwordTrail(c,p) {
    const a=p.action;
    if(!/^edge[123]$/.test(a?.id??""))return;
    const t=a.age-a.startup;
    if(t<0||t>a.active+4/60)return;
    c.save();c.scale(a.facing,1);c.lineCap="round";
    for(let frame=3;frame>=0;frame--){
      const progress=(t-frame/60)/a.active;
      if(progress<0||progress>1)continue;
      c.globalAlpha*=(frame===3?.5:1);
      c.strokeStyle=`rgba(176,221,248,${.46*(1-frame/4)})`;
      c.lineWidth=2+frame;
      c.beginPath();c.ellipse(21,-54,47,28,-.32,progress*1.8-1.6,progress*1.8-.9);c.stroke();
    }
    c.restore();
  }

  function effect(c,e,floor) {
    if(e.type==="stance-target-warning"||e.type==="stance-column"){
      c.save();c.translate(e.x,floor);
      c.strokeStyle=e.fighter==="shear"?"#ff879d":"#c3a9ff";
      c.fillStyle=e.type==="stance-column"?"#f9a7b662":"#271b3788";
      c.lineWidth=2;
      if(e.type==="stance-column")c.fillRect(-e.range,-e.height,e.range*2,e.height);
      else {c.beginPath();c.ellipse(0,0,e.range,8,0,0,Math.PI*2);c.fill();c.stroke();}
      c.beginPath();c.moveTo(-e.range,0);c.lineTo(0,-5);c.lineTo(e.range,0);c.stroke();
      c.restore();return true;
    }
    if(e.type!=="stance-rika"&&e.type!=="stance-ring")return false;
    const f=1-e.life/e.duration;
    c.save();
    c.translate(e.x,floor-e.y);
    c.globalAlpha*=1-f*.72;
    if(e.type==="stance-ring"){
      c.strokeStyle=e.fire?"#ffb56e":"#e8d7ff";
      c.lineWidth=3;
      c.beginPath();c.ellipse(0,0,e.range*(.30+.70*f),7+f*5,0,0,Math.PI*2);c.stroke();
    } else {
      c.lineJoin="round";
      c.scale(e.facing,1);
      if(e.variant==="rika_body_down") fallingRika(c,e,f);
      else if(e.variant==="rika_hand_up"){
        const size=Fight.CONFIG.moves.bodyWidths.edge*1.2/1.074;
        c.beginPath(); c.rect(-size, -size*1.25, size*2, size*1.25); c.clip();
        c.translate(0,size*.73*Math.max(0,1-f*3)); c.scale(size,size); hand(c);
      } else {
        c.translate(e.range*.23,-36); c.rotate(Math.PI/2);
        c.scale(e.range*.46,e.range*.46); hand(c);
      }
    }
    c.restore();
    return true;
  }

  globalThis.StanceArt={draw,effect,drawSwordTrail,hasFrame,frames:()=>Object.fromEntries([...files].map(([path,{meta}])=>[path,meta]))};
})();
