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
    const fade=Math.min(1,Math.max(0,(a.age-a.startup-a.active-a.recovery*.4)/Math.max(.001,a.recovery*.6)));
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
    c.drawImage(image,-meta.anchor[0]*meta.scale,anchor-meta.anchor[1]*meta.scale,image.width*meta.scale,image.height*meta.scale);
    c.restore();
    return true;
  }

  function hasFrame(p) {
    const a=p.action, code=names[a?.id?.slice(p.id.length)];
    return files.has(roles[p.id]+"/"+code+"_"+(a.phase==="startup"?"prep":"strike")+".png");
  }

  function effect(c,e,floor) {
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
      const data=files.get("okkotsu/"+e.variant+".png");
      const y=e.variant==="rika_body_down"?-145*(1-f):e.variant==="rika_hand_up"?24-45*f:-36;
      if(data?.image.naturalWidth){
        const {image,meta}=data;
        c.scale(e.facing,1);
        c.drawImage(image,-meta.anchor[0]*meta.scale,y-meta.anchor[1]*meta.scale,image.width*meta.scale,image.height*meta.scale);
      } else {
        c.strokeStyle="#d8adff";
        c.setLineDash([5,4]);
        c.strokeRect(-e.range/2,y-42,e.range,42);
        c.fillStyle="#e4c2ff";
        c.font="11px system-ui";
        c.textAlign="center";
        c.fillText("里香 · 占位",0,y-49);
      }
    }
    c.restore();
    return true;
  }

  globalThis.StanceArt={draw,effect,hasFrame,frames:()=>Object.fromEntries([...files].map(([path,{meta}])=>[path,meta]))};
})();
