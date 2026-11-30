(() => {
  'use strict';
  const W = 1100, H = 530, FLOOR = 430;
  const looks = {
    prism: {ink:'#142535', light:'#94f4e9', hair:'#e6f4f5', skin:'#e1b5a3', trim:'#51d7cc'},
    shear: {ink:'#f0e6d2', light:'#ff8e8c', hair:'#d7758c', skin:'#e4ab91', trim:'#d76542'},
    edge: {ink:'#e6edf9', light:'#a2baff', hair:'#332e48', skin:'#edcabe', trim:'#718bdf'},
    pulse: {ink:'#3b3349', light:'#ffafbd', hair:'#ec9f9e', skin:'#d39b82', trim:'#ed6159'}
  };
  const seeded = (n) => ((Math.sin(n * 73.93) * 24527.67) % 1 + 1) % 1;
  const limit = (n, min, max) => Math.min(max, Math.max(min,n));
  const line = (c,color,w,...points) => {
    c.beginPath(); c.strokeStyle=color; c.lineWidth=w;
    c.moveTo(...points[0]); for (const p of points.slice(1)) c.lineTo(...p); c.stroke();
  };
  const poly = (c,color,...points) => {
    c.beginPath(); c.fillStyle=color;
    c.moveTo(...points[0]); for (const p of points.slice(1)) c.lineTo(...p); c.closePath(); c.fill();
  };
  const disc = (c,x,y,rx,ry,color) => {
    c.beginPath(); c.fillStyle=color; c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fill();
  };
  function gradient(c,x,y,x2,y2,a,b) {
    const g=c.createLinearGradient(x,y,x2,y2); g.addColorStop(0,a); g.addColorStop(1,b); return g;
  }
  function artwork(path) {
    if (typeof Image === 'undefined') return null;
    const image = new Image();
    image.src = path;
    return image;
  }
  const stationArt = artwork('assets/station.png');
  const portraitArt = artwork('assets/fighter-lineup.png');
  // Head-and-shoulders crops from the upper row of the supplied 1672 × 941 artwork.
  const portraits = {
    prism: [93, 62, 249],
    shear: [518, 75, 258],
    edge: [944, 168, 241],
    pulse: [1335, 230, 267]
  };
  function builtStation(c) {
    c.fillStyle=gradient(c,0,0,0,H,'#101521','#25344a'); c.fillRect(0,0,W,H);
    c.fillStyle=gradient(c,0,110,0,390,'#192337','#424556'); c.fillRect(0,110,W,240);
    for(let i=0;i<34;i++) {
      const x=i*37-12, top=170+seeded(i+3)*136, width=22+seeded(i+70)*39;
      c.fillStyle=i%3===0?'#182538':'#263145'; c.fillRect(x,top,width,355-top);
      for(let j=0;j<17;j++) {
        const wy=top+9+Math.floor(j/3)*15;
        if (wy<346 && seeded(i*33+j)>0.71) {
          c.fillStyle=j%4===0?'#a58c68':'#536273'; c.fillRect(x+6+(j%3)*8,wy,3,6);
        }
      }
    }
    poly(c,'#111722',[0,0],[W,0],[W,144],[960,119],[550,58],[140,119],[0,144]);
    for(const x of [40,156,950,1067]) {
      c.fillStyle=gradient(c,x-13,0,x+13,0,'#101722','#263649'); c.fillRect(x-13,70,26,327);
      line(c,'#394656',2,[x+10,134],[x+10,396]);
      c.fillStyle='#b99b67'; c.fillRect(x-10,215,14,23);
      line(c,'#794646',1,[x-5,219],[x-5,232],[x-1,224]);
    }
    line(c,'#35465a',4,[0,331],[W,331]); line(c,'#142033',8,[0,349],[W,349]);
    for(let x=12;x<W;x+=48) line(c,'#202e42',3,[x,334],[x,388]);
    line(c,'#101a27',6,[0,357],[W,357]);
    line(c,'#576175',2,[0,359],[W,359]);
    for (const x of [124,970]) {
      const lamp=c.createRadialGradient(x,125,3,x,125,138);
      lamp.addColorStop(0,'#fac48778'); lamp.addColorStop(1,'#ffab5900');
      c.fillStyle=lamp; c.fillRect(x-138,0,276,262);
      line(c,'#715445',9,[x-42,124],[x+43,124]);
      line(c,'#ffdcac',3,[x-39,127],[x+39,127]);
    }
    c.fillStyle='#0c1421';
    c.fillRect(59,160,136,29);
    c.fillRect(906,160,136,29);
    c.fillStyle='#92adba';
    c.font='700 11px system-ui';
    c.textAlign='center';
    c.fillText('高架站台',127,179);
    c.fillText('出站口',974,179);
    c.fillStyle='#182231'; c.fillRect(0,386,W,144);
    c.fillStyle=gradient(c,0,390,0,530,'#303b49','#111827'); c.fillRect(0,389,W,141);
    for(const y of [402,419,461,504]) line(c,'#4a566260',2,[0,y],[W,y]);
    for(let i=-7;i<9;i++) line(c,'#4a566255',1,[550+i*70,390],[550+i*180,530]);
    for(let i=0;i<38;i++) {
      const x=seeded(i+730)*W, y=410+seeded(i+780)*118, len=10+seeded(i+830)*88;
      line(c,i%5===0?'#dda4653d':'#a0bbd22c',1,[x,y],[x+len,y]);
    }
  }
  let backdrop;
  function background(c,t) {
    if (stationArt?.naturalWidth) {
      const scale=Math.max(W/stationArt.naturalWidth,H/stationArt.naturalHeight);
      const width=stationArt.naturalWidth*scale, height=stationArt.naturalHeight*scale;
      // Keep the artwork's yellow platform line under the fighters' feet.
      const top=limit(FLOOR-height*765/941,H-height,0);
      c.drawImage(stationArt,(W-width)/2,top,width,height);
    } else {
      if (!backdrop) {
        backdrop=document.createElement('canvas'); backdrop.width=W; backdrop.height=H;
        builtStation(backdrop.getContext('2d'));
      }
      c.drawImage(backdrop,0,0);
      line(c,'#e9b861',2,[32,FLOOR+4],[1068,FLOOR+4]);
      for (let x=35;x<1065;x+=52) line(c,'#c0915060',2,[x,FLOOR+8],[x+26,FLOOR+8]);
    }
    for(let i=0;i<117;i++) {
      const x=((seeded(i+18)*W*1.2-t*(27+seeded(i+14)*38))%(W+120)+W+120)%(W+120)-45;
      const y=(seeded(i+70)*H+t*(205+seeded(i+6)*240))%H;
      line(c,i%4===0?'#bbd6f84a':'#99b7d324',1,[x,y],[x-5,y+13]);
    }
    c.fillStyle=gradient(c,0,0,0,165,'#080d17b8','#080d1700'); c.fillRect(0,0,W,165);
  }
  function head(c,id,p) {
    disc(c,0,-73,10,12,'#10131d');
    disc(c,1,-73,8,10,p.skin);
    if(id==='prism') {
      poly(c,p.hair,[-10,-70],[-10,-80],[-4,-85],[4,-88],[10,-82],[9,-77],[3,-77],[3,-83],[-4,-78],[-6,-70]);
      line(c,'#111624',3,[-3,-74],[9,-73]);
      line(c,'#4b627a',.9,[-3,-75],[9,-74]);
      line(c,p.light,1.3,[-9,-75],[-9,-69],[-5,-65]);
    } else if(id==='shear') {
      poly(c,p.hair,[-10,-74],[-14,-80],[-10,-83],[-12,-87],[-4,-85],[2,-89],[10,-83],[10,-78],[2,-79],[-4,-76]);
      line(c,'#211c29',1.1,[1,-79],[3,-75],[9,-73]);
      line(c,'#211c29',1.1,[-4,-73],[-2,-69],[7,-68]);
    } else if(id==='edge') {
      poly(c,p.hair,[-12,-68],[-10,-82],[-4,-86],[7,-84],[11,-77],[0,-78],[-4,-71],[-2,-62]);
      line(c,'#24202f',1.2,[5,-73],[9,-74]);
      line(c,p.light,1.4,[-8,-70],[-8,-65]);
    } else {
      poly(c,p.hair,[-10,-69],[-11,-79],[-8,-83],[-2,-82],[1,-86],[5,-83],[11,-82],[11,-77],[4,-78],[0,-75],[-5,-74]);
      line(c,p.light,1.9,[-8,-77],[-7,-72],[-2,-71]);
      line(c,'#24202f',1.2,[5,-73],[9,-74]);
    }
  }
  function body(c,f,t,index,portrait=false) {
    const p=looks[f.id]||looks.prism, action=f.action, pose=f.pose||'idle';
    const direction=action?.facing||f.facing||1, contrast=index===1?'#ecac62':'#71e5ef';
    const age=action?.age||0, startup=action?.startup||.14, active=action?.active||.05;
    const wind=action ? (age<startup ? -Math.sin(age/startup*Math.PI/2)*.55 : Math.max(0,1-(age-startup-active)*5)) : 0;
    const stride=pose==='walk'?Math.sin(t*16)*12:0;
    const isDraw=action?.id==='drawFront'||action?.id==='drawBack';
    const dive=action?.id==='dive';
    const lunging=action?.id==='pulseFront'||action?.id==='groundPunch';
    const hunch=pose==='crouch'||(pose==='guard'&&f.crouching)?21:
      f.id==='pulse'?(lunging&&action.phase==='startup'?13:7):pose==='hit'?5:0;
    c.save(); c.scale(direction,1); c.lineCap='round'; c.lineJoin='round';
    if (['down','ko','rise'].includes(pose)) {
      c.translate(-15,-4); c.rotate((pose==='rise'?1:1.35));
    }
    if(f.status?.infinityReady||f.status?.armor>0) {
      c.globalAlpha=.58;
      c.strokeStyle=f.status.armor>0?'#fd739e':'#72f5db'; c.lineWidth=1.6;
      c.beginPath(); c.ellipse(0,-43,26+Math.sin(t*5)*2,45,0,0,Math.PI*2); c.stroke(); c.globalAlpha=1;
    }
    c.translate(0,hunch+(portrait?0:Math.sin(t*4+index)*.75));
    if(dive) c.rotate(wind>0?.36:.14);
    const hip=f.id==='pulse'?[-4,-35]:[-2,-37];
    const shoulder=f.id==='pulse'?[3,-56]:[0,-58];
    const ground=pose==='jump'?-9:0;
    const backFoot=[-14-stride,ground-hunch], leadFoot=[17+stride,ground-hunch];
    line(c,'#0b1320',8,hip,[-11,-19],backFoot); line(c,p.ink,4.6,hip,[-11,-19],backFoot);
    line(c,'#0b1320',8,hip,[13,-18],leadFoot); line(c,p.ink,4.6,hip,[13,-18],leadFoot);
    line(c,p.trim,4,backFoot,[backFoot[0]+8,backFoot[1]]); line(c,p.trim,4,leadFoot,[leadFoot[0]+8,leadFoot[1]]);
    if(f.id==='shear') {
      poly(c,'#151722',[-9,-62],[10,-60],[19,-6],[-6,-2],[-17,-10],[-12,-44]);
      poly(c,p.ink,[-8,-60],[9,-58],[16,-8],[-6,-6],[-14,-12],[-10,-44]);
      poly(c,'#a59683',[3,-52],[12,-9],[-5,-7],[-2,-28]);
      line(c,'#282736',4,[-10,-42],[11,-43]);
      line(c,'#2b2937',5,[-9,-61],[7,-58],[-2,-51]);
    } else {
      poly(c,'#10121c',[-11,-63],[10,-62],[12,-51],[6,-34],[-11,-34],[-12,-51]);
      poly(c,p.ink,[-10,-61],[8,-60],[10,-51],[5,-36],[-9,-36],[-10,-51]);
      if(f.id==='prism') {
        line(c,'#21394e',6,[-7,-63],[7,-63]);
        line(c,p.trim,1.2,[-6,-59],[5,-56],[4,-39]);
      }
      if(f.id==='edge') {
        line(c,p.ink,6,[-7,-62],[9,-62]);
        line(c,p.trim,2,[-7,-58],[7,-46],[6,-38]);
      }
      if(f.id==='pulse') {
        poly(c,p.trim,[-13,-62],[8,-61],[4,-53],[-10,-54],[-17,-59]);
        line(c,'#a13c49',1.8,[-12,-59],[0,-54],[6,-59]);
      }
    }
    line(c,contrast,2.5,[-8,-54],[-5,-54]);
    line(c,p.skin,5,[0,-61],[0,-67]);
    head(c,f.id,p);
    const guard=pose==='guard', hit=pose==='hit';
    const raised=f.id==='prism'||f.id==='shear';
    const el=[12+wind*10,-49];
    let hand=guard?[18,-66]:hit?[-13,-46]:[21+wind*20,raised?-63:-55];
    if(dive) hand=[22+wind*12,-43+wind*9];
    if(action?.id==='prism3'||action?.id==='prismSuper') hand=[24+wind*25,-55-wind*19];
    if(action?.id==='diagonal') hand=[19+wind*19,-67-wind*22];
    if(isDraw&&action.phase==='startup') hand=[-8,-37];
    if(f.id==='edge'&&!action&&!guard&&!hit) hand=[18,-42];
    const backHand=guard||f.id==='pulse'?[12,-54]:[-12+wind*10,-46];
    line(c,'#121724',7,shoulder,[-12,-49],backHand); line(c,p.ink,4.5,shoulder,[-12,-49],backHand);
    line(c,'#10131d',8,shoulder,el,hand); line(c,p.ink,5.1,shoulder,el,hand);
    if(f.id==='shear') {
      line(c,'#2c2732',1.6,[el[0]+3,el[1]-2],[el[0]+3,el[1]+2]);
      line(c,'#2c2732',1.6,[hand[0]-5,hand[1]-3],[hand[0]-4,hand[1]+2]);
    }
    disc(c,...hand,f.id==='pulse'?5:3.7,3.7,p.skin);
    if(action?.phase==='startup'&&(action.id==='prism3'||action.id==='prismSuper')) {
      const red=action.id==='prism3', radius=4+action.age/action.startup*6;
      disc(c,hand[0]+4,hand[1],radius,radius,red?'#ff718185':'#b894ff8c');
      disc(c,hand[0]+4,hand[1],radius*.48,radius*.48,red?'#ffc4cb':'#ead5ff');
    }
    if(f.id==='edge') {
      const tip=isDraw&&action.phase==='startup'?[-45,-29]:
        guard?[30,-90]:wind>.2?[72,-51+wind*14]:[49,-18];
      line(c,'#151c2e',6,hand,tip); line(c,f.status?.upgrade>0?'#83b5ff':'#d3dce8',2.8,hand,tip);
      line(c,p.light,2,[hand[0]-3,hand[1]-4],[hand[0]+4,hand[1]+4]);
    }
    c.restore();
  }
  function effect(c,e) {
    const x=e.x, y=FLOOR-(e.y||0), x2=e.x2??x, y2=FLOOR-(e.y2??e.y??0);
    if(!Number.isFinite(x)) return;
    const frac=limit((e.life??.2)/(e.duration||.3),0,1), tint=e.color||'#81edf2';
    c.save(); c.globalAlpha=.4+frac*.6; c.lineCap='round';
    if(e.type==='diagonal') {
      c.globalAlpha=.22; line(c,tint,(e.width||14)*2,[x,y],[x2,y2]);
      c.globalAlpha=.94; c.setLineDash([9,7]); line(c,tint,2,[x,y],[x2,y2]); c.setLineDash([]);
      disc(c,x2,y2,5,3,tint);
    } else if(x!==x2||y!==y2) {
      c.globalAlpha=.22*frac; line(c,tint,(e.width||10)+7,[x,y],[x2,y2]);
      c.globalAlpha=.83*frac; line(c,tint,2+frac*4,[x,y],[x2,y2]);
    } else {
      const black=e.type==='black-flash', r=(1-frac)*26+7;
      for(let j=0;j<6;j++) {
        const angle=j*Math.PI/3+frac, dx=Math.cos(angle), dy=Math.sin(angle);
        line(c,black?'#2c122c':tint,black?4:2,[x+dx*r*.4,y+dy*r*.4],[x+dx*r,y+dy*r],[x+dx*r*1.27-4,y+dy*r*1.27+2]);
        if(black) line(c,'#ff626c',1,[x+dx*r*.4,y+dy*r*.4],[x+dx*r,y+dy*r]);
      }
    }
    c.restore();
  }
  function summon(c,s,index,t) {
    const forward=s.action?.facing??s.facing??1, swing=s.action?18:0;
    c.save(); c.translate(s.x,FLOOR-(s.y||0)-7); c.scale(forward,1);
    c.globalAlpha=s.interrupted>0?.33:.83;
    if(s.action?.phase==='startup') {
      const reach=s.action.range;
      const height=s.action.grab?1:s.action.maxY;
      c.fillStyle=s.action.grab?'#bc8cf328':'#8da8ff24';
      c.fillRect(-16,7-height,reach+16,height);
      line(c,s.action.grab?'#e7aff3':'#afc3ff',1.4,[-16,7],[reach,7],[reach,7-height]);
    }
    disc(c,0,-52,16,15,'#2d3b66'); disc(c,1,-53,10,8,'#becbfe');
    poly(c,'#364b7e',[-12,-50],[15,-48],[19,-25],[8,-5],[-15,-12],[-20,-28]);
    line(c,'#728bd2',6,[-12,-45],[-24,-28],[-12,-18]);
    line(c,'#9ba9f0',6,[10,-46],[22,-30],[25+swing,-38+Math.sin(t*6)*4]);
    line(c,index===1?'#ecac62':'#71e5ef',2,[-2,-48],[4,-47]);
    c.restore();
  }
  function drawPull(c,p,action,y,t) {
    const facing=action.facing||p.facing, palm=[p.x+facing*27,y-61];
    const range=action.range;
    for(let n=0;n<4;n++) {
      const distance=46+(n+(1-t*8%1))*(range-46)/4;
      const x=p.x+facing*distance, width=8+n*1.4, offset=(n-1.5)*13;
      line(c,'#77ecffbd',1.6,[x+facing*width,palm[1]+offset-4],[x,palm[1]+offset],[x+facing*width,palm[1]+offset+4]);
    }
    disc(c,...palm,6,6,'#89f6ff');
  }
  function draw(canvas,match,t=0,selection=['prism','shear'],opponentLabel='2P') {
    const c=canvas.getContext('2d');
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0); background(c,t);
    const players=match?.players||selection.map((id,i)=>({id,x:i===0?380:720,y:0,facing:i===0?1:-1,pose:'idle'}));
    for(const e of match?.effects||[]) if(e.type==='diagonal') effect(c,e);
    players.forEach((p,i)=>{
      const tint=i===0?'#7de4ef':'#efae6b', shadow=limit(1-(p.y||0)/270,.42,1);
      disc(c,p.x,FLOOR+4,27*shadow,4,'#0b101cbb');
      line(c,tint,1.7,[p.x-13,FLOOR+7],[p.x+13,FLOOR+7]);
      if(p.status?.field>0) {
        const circle=c.createRadialGradient(p.x,FLOOR,5,p.x,FLOOR,145);
        circle.addColorStop(0,'#e86b5346'); circle.addColorStop(1,'#e86b5300');
        c.fillStyle=circle; c.fillRect(p.x-145,FLOOR-110,290,135);
      }
      if(p.status?.summon) summon(c,p.status.summon,i,t);
      const y=FLOOR-(p.y||0), action=p.action;
      if(action?.id==='pull' && action.phase!=='recovery') drawPull(c,p,action,y,match.now);
      if(action?.id!=='pull' && action?.phase==='startup' && action.range>45) {
        const toward=action.facing||p.facing, x2=limit(p.x+toward*action.range,35,W-35);
        line(c,i===0?'#78e6ef75':'#fcb47c75',1.5,[p.x,y-6],[x2,y-6],[x2,y-13]);
      }
      c.save(); c.translate(p.x,y);
      body(c,p,match?.now??t,i); c.restore();
      if(match) {
        c.font='700 11px system-ui'; c.textAlign='center'; c.fillStyle=tint;
        c.fillText(i===0?'1P':opponentLabel,p.x,y-(p.pose==='down'?43:99));
      }
      const black=p.status?.blackFlash;
      if(black && !black.checked && match.now <= black.closes) {
        const stamp=match.now, progress=limit((stamp-black.since)/(black.closes-black.since),0,1);
        c.strokeStyle=stamp>=black.opens?'#fbe7db':'#c0cbd276'; c.lineWidth=2;
        const fistX=p.x+(p.action?.facing||p.facing)*30;
        c.beginPath(); c.ellipse(fistX,y-48,19-11*progress,18-10*progress,0,0,Math.PI*2); c.stroke();
      }
      if(p.status?.mark>0) disc(c,p.x,y-36,4,4,'#86bfff');
    });
    for(const q of match?.projectiles||[]) {
      const height=q.y||0, r=q.radius||10, tint=q.type==='beam'?'#b99bff':'#ff5369';
      line(c,tint,3,[q.x-(q.facing||1)*r*2.7,FLOOR-height+3],[q.x,FLOOR-height]);
      disc(c,q.x,FLOOR-height,r,r,tint+'48');
      disc(c,q.x,FLOOR-height,r*.37,r*.83,'#ffe2cb');
    }
    for(const e of match?.effects||[]) {
      if(e.type==='diagonal') continue;
      const marked=e.type==='mark'?players[e.target]:null;
      if(marked) effect(c,{...e,x:marked.x,y:marked.y+50});
      else effect(c,e);
    }
  }
  function portrait(canvas,id) {
    const c=canvas.getContext('2d'), w=canvas.width, h=canvas.height, p=looks[id]||looks.prism;
    const original = portraitArt;
    if (original?.naturalWidth) {
      const [x,y,size]=portraits[id]||portraits.prism;
      c.clearRect(0,0,w,h);
      c.drawImage(original,x,y,size,size,0,0,w,h);
      return;
    }
    if (original && !original.complete) original.addEventListener('load', () => portrait(canvas,id), {once:true});
    c.clearRect(0,0,w,h); c.fillStyle=gradient(c,0,0,w,h,p.ink,'#111b2b'); c.fillRect(0,0,w,h);
    c.fillStyle=p.trim+'35';
    for(let i=0;i<4;i++) poly(c,p.trim+'22',[w*.39+i*w*.15,0],[w*.46+i*w*.15,0],[w*.12+i*w*.15,h],[w*.05+i*w*.15,h]);
    const factor=Math.min(w/66,h/44);
    c.save(); c.translate(w*.43,h+46*factor); c.scale(factor,factor);
    body(c,{id,facing:1,y:0},0,0,true); c.restore();
  }
  globalThis.Stage={draw,portrait};
})();
