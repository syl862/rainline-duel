(() => {
  'use strict';

  const TAU=Math.PI*2;
  const colors={
    prism:['#74d9ff','#edffff'],
    shear:['#ff597f','#ffe3e4'],
    edge:['#9cabff','#f0f2ff'],
    pulse:['#ff8873','#fff0d8']
  };
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const random=n=>((Math.sin(n*73.93)*24527.67)%1+1)%1;
  function path(c,points,color,width) {
    c.beginPath();c.moveTo(...points[0]);
    for(const p of points.slice(1))c.lineTo(...p);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function fill(c,points,color) {
    c.beginPath();c.moveTo(...points[0]);
    for(const p of points.slice(1))c.lineTo(...p);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function ring(c,x,y,w,h,color,width,start=0,end=TAU,rotation=0) {
    c.beginPath();c.ellipse(x,y,w,h,rotation,start,end);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function glow(c,x,y,r,color,core='transparent') {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,core);g.addColorStop(.29,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function sparks(c,x,y,progress,color,count,radius,seed=0) {
    const alpha=c.globalAlpha;
    for(let i=0;i<count;i++){
      const a=random(seed+i*11)*TAU, speed=.31+random(seed+i*17+19)*.69;
      const r=5+progress*speed*radius, length=(4+12*speed)*(1-progress*.72);
      const dx=Math.cos(a),dy=Math.sin(a);
      c.globalAlpha=alpha*(.3+.7*speed);
      path(c,[[x+dx*r,y+dy*r],[x+dx*(r+length),y+dy*(r+length)]],color,1+speed*1.8);
    }
    c.globalAlpha=alpha;
  }
  function lightning(c,x,y,tx,ty,k,amp,color,width) {
    const dx=tx-x,dy=ty-y, magnitude=Math.hypot(dx,dy)||1, nx=-dy/magnitude,ny=dx/magnitude;
    const pts=[[x,y]];
    for(let i=1;i<8;i++){
      const off=(random(k+i*13)*2-1)*amp;
      pts.push([x+dx*i/8+off*nx,y+dy*i/8+off*ny]);
    }
    pts.push([tx,ty]);path(c,pts,color,width);
  }
  function crescent(c,x,y,w,h,f,tilt,color,core,progress) {
    c.save();c.translate(x,y);c.scale(f,1);c.rotate(tilt);
    const left=-w*.42, right=w*.58, lift=h*.4;
    c.beginPath();c.moveTo(left,-lift);
    c.bezierCurveTo(w*.25,-h,right,-h*.29,right,h*.17);
    c.bezierCurveTo(w*.39,-h*.21,w*.05,-h*.5,left,-lift);
    c.fillStyle=color;c.fill();
    c.beginPath();c.moveTo(left,-lift);
    c.bezierCurveTo(w*.25,-h,right,-h*.29,right,h*.17);
    c.strokeStyle=core;c.lineWidth=1.6+1.1*(1-progress);c.stroke();
    c.restore();
  }
  function traction(c,p,a,y,t,strength=1) {
    const f=a.facing||p.facing||1, range=a.range, x=p.x+f*29, palm=y-68;
    c.save();c.globalAlpha=strength;
    glow(c,x,palm,33,'#209aff77','#d0ffffdf');
    ring(c,x,palm,6+Math.sin(t*17)*1.6,8,'#bafaff',1.7);
    for(let i=0;i<7;i++){
      const stage=(i*.157-t*4.5)%1, d=(stage+1)%1;
      const x1=x+f*d*(range-33), wave=Math.sin(i*2.5+t*9)*26*d;
      c.beginPath();c.moveTo(x1,palm+wave);
      c.quadraticCurveTo(x+f*d*(range-33)*.51,palm+wave*.77,x+f*7,palm);
      c.strokeStyle=i%2?'#37bfff80':'#9cf1ffa0';c.lineWidth=1+d*1.9;c.stroke();
    }
    c.restore();
  }
  function ready(c,p,y,t) {
    const a=p.action;
    if(a?.phase!=='startup')return;
    if(a.id==='pull'){traction(c,p,a,y,t,.75);return;}
    const f=a.facing||p.facing||1, charge=clamp(a.age/a.startup,0,1);
    const red=a.id==='prismLift', purple=a.id==='prismSuper';
    if(red||purple){
      const x=p.x+f*(34+charge*8), h=y-78;
      const tint=red?'#ff384c':'#b689ff';
      c.save();c.globalAlpha=.45+.55*charge;
      glow(c,x,h,22+23*charge,red?'#ff293f88':'#8133e8b0','#fff5ffdf');
      ring(c,x,h,8+charge*13,8+charge*6,tint,1.75,t*9,t*9+4.8,.5);
      ring(c,x,h,14+charge*16,5+charge*6,'#fef0ff9a',1.3,-t*9,-t*9+3.4,-.5);
      c.restore();
    }
  }
  function aura(c,p,y,t) {
    const armor=p.status?.armor>0, infinity=p.status?.infinityReady;
    if(!armor&&!infinity)return;
    const tint=armor?'#ff56747b':'#71e9ff51';
    c.save();
    ring(c,p.x,y-53,22,33,tint,1.2,t*.9,t*.9+1.76,-.15);
    ring(c,p.x,y-53,31,47,tint,1.2,t*.9+Math.PI,t*.9+Math.PI+1.12,-.15);
    c.restore();
  }
  function projectile(c,q,floor,t) {
    const x=q.x,y=floor-q.y,r=q.radius,f=q.facing||1;
    c.save();c.lineCap='round';
    if(q.type==='beam'){
      glow(c,x,y,r*1.65,'#9f44ff97','#f4d9ffdc');
      c.translate(x,y);c.scale(f,1);
      for(let i=0;i<3;i++){
        const w=(r*1.24-i*22), tail=r*(3.1-i*.68);
        const color=['#7a35e16b','#b385f4bb','#fff1ffef'][i];
        c.beginPath();c.moveTo(-tail,0);
        c.bezierCurveTo(-r,-w,r*.88,-w*.62,r*.83,0);
        c.bezierCurveTo(r*.46,w*.82,-r*.62,w*.65,-tail,0);
        c.fillStyle=color;c.fill();
      }
      for(let i=0;i<3;i++)lightning(c,-r*(2.4-i*.4),(i-1)*22,r*.62,(i-1)*8,
        Math.floor(t*26)+i*85,10,'#eee0ffb8',1.4);
    }else if(q.type==='fireArrow'){
      glow(c,x,y,r*2.6,'#ff852da6','#fff0b8');
      c.translate(x,y);c.scale(f,1);c.rotate(Math.atan2(-q.vy,q.speed));
      fill(c,[[-r*4,0],[-r,-r*.40],[r*.28,-r*.25],[r*.90,0],[r*.28,r*.25],[-r,r*.40]],'#fb6a30d9');
      path(c,[[-r*2.45,0],[r*.92,0]],'#fff4b0',2.4);
    }else if(q.type==='blueOrb'||q.type==='violetOrb'){
      const blue=q.type==='blueOrb', color=blue?'#45d8ff':'#b179ff';
      glow(c,x,y,r*2.4,color+'a6','#f4e8ff');
      ring(c,x,y,r,r,blue?'#8cefff':'#e2bcff',1.8);
      ring(c,x,y,r*1.41,r*.82,color+'af',1.2,t*11,t*11+Math.PI*1.3);
      path(c,[[x-f*r*3.8,y+2],[x-f*r*1.8,y],[x-f*r*.6,y]],color,2.1);
    }else{
      const width=r*(q.field?4.0:3.1);
      glow(c,x,y,r*2.05,q.field?'#fe253a86':'#f63f4c63');
      c.translate(x,y);c.scale(f,1);
      fill(c,[[-width,-2],[-r*1.02,-r*.25],[r*.72,-r*.69],[r*.37,-r*.11],
        [r*.95,-r*.21],[r*.39,r*.56],[-r*.67,r*.27]],q.field?'#f72d67c6':'#db2b4ccc');
      lightning(c,-width,0,r*.83,-3,Math.floor(t*21)+10,4.1,'#fff0ea',2);
    }
    c.restore();
  }
  function field(c,x,y,t,ending) {
    c.save();
    glow(c,x,y-9,157,ending?'#d6195e72':'#c528474c');
    ring(c,x,y,Fight.config.shrineRadius,19,ending?'#ffabbc':'#ff5c797a',1.7);
    ring(c,x,y,102,19,'#f34d747c',1.4);
    ring(c,x,y,132,25,'#f34d7458',1.1,t*.8,t*.8+5.1);
    for(let i=0;i<10;i++){
      const a=i/10*TAU+t*.32, bx=x+Math.cos(a)*102, by=y+Math.sin(a)*17;
      const h=8+10*random(i+19);
      path(c,[[bx-3,by],[bx+1,by-h*.48],[bx-1,by-h],[bx+5,by-h*.8]],'#fb698692',1.4);
    }
    c.restore();
  }
  function effect(c,e,floor,t) {
    const x=e.x,y=floor-(e.y||0),x2=e.x2??x,y2=floor-(e.y2??e.y??0);
    if(!Number.isFinite(x))return;
    const life=clamp((e.life??.2)/(e.duration||.3),0,1), progress=1-life;
    const f=e.facing||Math.sign(x2-x)||1, tint=e.color||'#93deef';
    const seed=Math.round(x*.31+y), move=e.move;
    const style=e.fighter||Object.keys(colors).find(id=>move?.startsWith(id));
    const [primary,core]=colors[style]||['#b4a7ff','#f6eaff'];
    c.save();c.lineCap='round';c.lineJoin='round';c.globalAlpha=Math.pow(life,.73);
    switch(e.type){
      case 'palm-draw':
        for(let i=0;i<4;i++){
          const at=Math.min(1,progress*1.23+i*.08);
          const tx=x+(x2-x)*at, ty=y+(y2-y)*at-7+5*i;
          path(c,[[tx+f*(10+i*5),ty-4],[tx,ty],[tx-f*(6+i),ty+3]],'#8cecff',1.6);
        }
        break;
      case 'gojo-trail':
        for(let i=0;i<3;i++){
          const kick=move==='prism2', center=x+f*(kick?36:27), height=y+(kick?30:0);
          ring(c,center-f*i*5,height+i*4,17+i*7,kick?9+i*4:18+i*7,
            i===0?'#c8fbff':'#739cff77',2.1,-1.3,1.2,f>0?0:Math.PI);
        }
        break;
      case 'gojo-push':
        for(let i=0;i<3;i++){
          const reach=progress*(32+i*11);
          ring(c,x+f*(reach+i*11),y,13+progress*19,17+progress*27,
            ['#f2e6ff','#8d9dff','#9572e8'][i],2.8-i*.55,-1.35,1.35,f>0?0:Math.PI);
        }
        break;
      case 'palm-contact':
        ring(c,x,y,8+16*progress,17+25*progress,'#b8f6ff',1.7,-1.4,1.4,f>0?0:Math.PI);
        break;
      case 'slash-contact': {
        const reverse=move==='shear2'||move==='shearLate';
        const dy=reverse?-18:18;
        path(c,[[x-19*f,y-dy],[x+19*f,y+dy]],'#ff617ba5',4);
        path(c,[[x-19*f,y-dy],[x+19*f,y+dy]],'#ffe0ea',1.3);
        if(move==='shear2')path(c,[[x-18*f,y+dy],[x+16*f,y-dy]],'#ff91a1aa',1.1);
        break;
      }
      case 'shrine-pulse':
        for(const dir of [-1,1]){
          path(c,[[x-dir*e.range,y-18*dir],[x+dir*e.range,y+18*dir]],'#fc456b66',7);
          path(c,[[x-dir*e.range,y-18*dir],[x+dir*e.range,y+18*dir]],'#ffd7df',1.8);
        }
        break;
      case 'shrine-tell':
        c.setLineDash([9,6]);
        path(c,[[x,y+22],[x+f*e.range,y-28]],'#ff9cb0',1.65);
        break;
      case 'counter-cut':
        for(const dir of [-1,1]){
          path(c,[[x-33*f,y-dir*17],[x,y],[x+46*f,y+dir*25]],'#ff577a',3);
          path(c,[[x-33*f,y-dir*17],[x,y],[x+46*f,y+dir*25]],'#ffe6ed',1);
        }
        break;
      case 'horizontal-warning':
        c.globalAlpha=.57+.28*progress;
        path(c,[[x,y],[x2,y]],'#ed2d484e',4);
        c.setLineDash([15,6]);
        c.lineDashOffset=-t*30;
        path(c,[[x,y],[x2,y]],'#ff9aa9',1.4);
        break;
      case 'horizontal-hit':
        path(c,[[x,y],[x2,y]],'#fc2c605b',e.width*2);
        path(c,[[x,y],[x2,y]],'#ff4772',7*(1-progress)+1.5);
        path(c,[[x,y-1],[x2,y-1]],'#fff0e6',2);
        break;
      case 'combo-fall':
        ring(c,x,y,14+62*progress,5+10*progress,'#c8ecff',2.0);
        for(const side of [-1,1]){
          for(let i=0;i<6;i++){
            const dx=side*(9+(33+i*6)*progress);
            const dy=-Math.sin(Math.PI*progress)*(7+i*2);
            path(c,[[x+dx,y+dy],[x+dx+side*(4+i*.5),y+dy-2]],'#bfdcff',1.3);
          }
        }
        break;
      case 'diagonal':
        c.globalAlpha=.69+.31*progress;
        path(c,[[x,y],[x2,y2]],'#ff385548',2*e.width);
        c.setLineDash([7,8]);path(c,[[x,y],[x2,y2]],'#ff889a',1.7);c.setLineDash([]);
        ring(c,x,y,10+12*progress,4,'#ffd0d4',1.5);
        break;
      case 'diagonal-hit':
        path(c,[[x,y],[x2,y2]],'#ff31575f',e.width*1.72);
        lightning(c,x,y,x2,y2,seed,8,'#f5345e',9);
        lightning(c,x,y,x2,y2,seed,8,'#fff0ed',2.7);
        lightning(c,x-8,y-1,x2+10,y2+9,seed+67,10,'#ff7f93',1.4);
        sparks(c,x,y,progress,'#ffd2cf',19,75,seed);
        break;
      case 'black-flash':
        glow(c,x,y,57+75*progress,'#d419556f','#ff495c9b');
        ring(c,x,y,16+65*progress,9+28*progress,'#fc4f69',2.5);
        for(let i=0;i<7;i++){
          const angle=TAU*i/7+random(seed+i)*.72, r=42+progress*67;
          const tx=x+Math.cos(angle)*r,ty=y+Math.sin(angle)*r*.78;
          lightning(c,x,y,tx,ty,seed+i*97,11,'#1a1027',9);
          lightning(c,x,y,tx,ty,seed+i*97,11,'#ed304e',2.3);
        }
        sparks(c,x,y,progress,'#ffb0a4',16,100,seed+7);
        break;
      case 'pull':
        traction(c,{x,facing:f},{range:e.range,facing:f},y+42,t,life);
        break;
      case 'dive':
        lightning(c,x-32*f,y-67,x+12*f,y+20,seed,6,'#58d6ff',5);
        ring(c,x,y+20,18+58*progress,6+12*progress,'#b8f7ff',2);
        sparks(c,x,y,progress,'#9ceaff',13,66,seed);
        break;
      case 'slam-land': {
        const color=e.fighter==='pulse'?'#f67b80':'#b0bbff';
        ring(c,x,y,12+58*progress,5+11*progress,color,2.4);
        sparks(c,x,y,progress,color,13,61,seed);
        for(const dir of [-1,1]){
          path(c,[[x,y],[x+dir*(12+18*progress),y-2],[x+dir*(23+30*progress),y+2]],color,1.6);
        }
        break;
      }
      case 'strike': {
        const sword=e.fighter==='edge', cut=e.fighter==='shear'||move==='shrineFinish';
        const range=Math.abs(x2-x);
        if(range&&progress<.72){
          const low=move?.endsWith('Low'), high=move?.endsWith('AntiAir');
          const endY=y+(low?19:high?-29:0);
          path(c,[[x+f*range*.44,endY+4],[x2,endY]],primary+'a3',1.25);
          path(c,[[x2-f*6,endY+4],[x2,endY],[x2-f*6,endY-4]],core+'c7',1.1);
        }
        if(move?.endsWith('Throw')){
          ring(c,x+range*.5*f,y-8,13+9*progress,19+8*progress,'#ffcd9e',2,-1.3,1.25,f<0?Math.PI:0);
        }else if(move?.endsWith('AntiAir')){
          const color=sword?'#9fb7ff':'#ff9b99';
          crescent(c,x+f*range*.47,y-25,range*.88,48,f,-.91,color+'99','#fff5ee',progress);
          sparks(c,x+f*range*.5,y-50,progress,color,8,39,seed);
        }else if(move?.endsWith('Slam')){
          const color=sword?'#aab8ff':'#ff9b99';
          crescent(c,x+f*range*.45,y,range*.88,55,f,.88,color+'99','#fff5ee',progress);
        }else if(move==='shrineFinish'){
          crescent(c,x+f*range*.33,y-12,range,105,f,-.17,'#ee365da7','#fff0f4',progress);
          crescent(c,x+f*range*.38,y+5,range*.88,69,f,.16,'#a42e5a77','#fca2b7',progress);
        }else if(sword||cut){
          const low=move==='edgeLow', dive=move==='edgeAir';
          const width=move==='edgeFront'?range*1.12:range*.95;
          const tilt={edge2:-.46,edge3:-1.02,edgeFront:.04,shear1:-.49,shear2:.58,shearLate:-.29,cleave:.83,shear3:.50,shear4:-.64,shear5:-1.12}[move]??(dive?.64:.25);
          c.save();
          c.globalAlpha*=.34;
          crescent(c,x+f*range*(.36+.13*progress),y+(low?26:7),width*.98,48,f,tilt+.2*progress,primary+'69',primary,progress);
          c.restore();
          const fillColor=cut?'#fb37528c':e.upgraded?'#359effb1':'#8eaad163';
          crescent(c,x+f*range*.46,y+(low?22:0),width,move==='edgeFront'?18:sword?48:31,f,tilt,fillColor,
            cut?'#ffb7be':e.upgraded?'#b4f4ff':'#eeefff',progress);
        }else{
          const red=move==='prismLift', long=move==='groundPunch'||move==='pulseFront';
          const tx=x+f*range*.65,ty=y+(move==='groundPunch'?23:move==='pulse3'?-45:-13);
          if(e.fighter==='pulse'){
            const rise=move==='pulse3';
            for(let i=0;i<3;i++){
              const start=[x+f*(8+i*6),y+(rise?16:-8)+i*6];
              path(c,[start,[x+f*range*.48,y+(rise?-12:2)+i*4],[tx,ty+i*6]],'#ff8f8f88',2.2-i*.4);
            }
          }
          if(e.fighter==='prism'){
            const palmReach=move==='prism1'||move==='prismFront';
            const waveX=palmReach?x2-f*12:tx;
            ring(c,waveX,ty,palmReach?12:11+31*progress,8+12*progress,red?'#ff8797':primary,1.7,-1.65,1.65,f<0?Math.PI:0);
          }
          if(e.fighter==='shear'){
            crescent(c,tx-f*13,ty+5,range*.71,24,f,.40,primary+'62',core,progress);
          }
          if(red)glow(c,tx,ty,48,'#ed244da0','#ffe4dc');
          if(red||long)ring(c,tx,ty,14+23*progress,7+12*progress,red?'#fc6678':tint,2.5);
          for(let i=0;i<3;i++)path(c,[[x+f*range*.2,y-13+i*9],[tx,ty+i*8]],red?'#ffb4ae':tint,1.1);
        }
        break;
      }
      case 'blink':
        for(let i=0;i<6;i++)path(c,[[x,y+i*10-24],[x2,y2+i*10-24]],i===2?'#bdfbff':'#36b9df65',i===2?2.7:1.5);
        ring(c,x2,y2,8+12*progress,37,'#9ff5ff',2.3);
        break;
      case 'mark':
        glow(c,x,y,22,'#ab58ee77');
        for(let i=0;i<3;i++){
          const a=t*7+i*TAU/3;
          ring(c,x,y,12+life*9,7+life*7,'#d5a6ff',1.4,a,a+1.19,a*.2);
        }
        break;
      case 'field-finish':
        for(let i=0;i<3;i++){
          const dx=55+i*18;
          lightning(c,x-dx,y+44-i*11,x+dx,y-45+i*8,seed+i*67,8,'#e52c63',4);
          lightning(c,x-dx,y+44-i*11,x+dx,y-45+i*8,seed+i*67,8,'#fff2ef',1.1);
        }
        break;
      case 'block':
      case 'parry':
        glow(c,x,y,24+21*progress,'#61c4ff50');
        ring(c,x,y,9+16*progress,14+19*progress,'#edfaff',1.1,-1.4,1.4,f>0?0:Math.PI);
        ring(c,x,y,12+20*progress,19+28*progress,e.type==='parry'?'#71f4ff':'#c9e9ff',2.7,-1.6,1.7,f>0?0:Math.PI);
        sparks(c,x,y,progress,'#ccefff',7,42,seed);
        break;
      case 'summonGrab':
      case 'summonSwipe':
        c.globalAlpha=.39+progress*.43;
        ring(c,x,y-22,13+13*progress,9+8*progress,'#ae98ff',2.2,0,Math.PI*1.7,progress*2);
        path(c,[[x,y+31],[x2,y+31]],e.type==='summonGrab'?'#df8df2':'#7897f1',1.6);
        break;
      case 'summon':
      case 'upgrade':
      case 'armor':
      case 'field':
        glow(c,x,y,36+26*progress,e.type==='armor'?'#ec575d8f':'#667df68d');
        ring(c,x,y+27,16+54*progress,7+13*progress,tint,2.5);
        sparks(c,x,y,progress,tint,12,58,seed);
        break;
      case 'combo':
        ring(c,x,y,13+progress*20,22+progress*20,tint,1.5,-t*3,-t*3+4.6);
        break;
      default: {
        const special=move==='prismBurst'||e.type==='super-hit';
        const combo=e.combo||1;
        const intensity=special?1.5:Math.min(1.26,.86+combo*.13);
        const spread=(19+36*progress)*intensity;
        glow(c,x,y,spread,primary+'67',core+'bb');
        if(progress<.40){
          const star=spread*(1-progress*.8);
          fill(c,[[x-star,y],[x-4,y-4],[x+2,y-star*.62],[x+5,y-3],
            [x+star*.60,y-2],[x+5,y+3],[x,y+star*.46],[x-4,y+3]],core+'db');
        }
        sparks(c,x,y,progress,primary,special?21:12,special?82:57,seed);
        if(combo>1||special||e.type==='bounce')ring(c,x,y,12+43*progress,6+17*progress,core,1.55);
      }
    }
    c.restore();
  }
  function diagonalMarker(c,e,floor){
    if(e.aimX===undefined)return;
    const x=e.aimX,y=floor-e.aimY;
    c.save();
    c.globalAlpha=.68;
    ring(c,x,y,12,15,'#ff829d',1.3);
    path(c,[[x-17,y],[x-9,y]],'#ffe0e5',1.6);
    path(c,[[x+9,y],[x+17,y]],'#ffe0e5',1.6);
    c.restore();
  }

  function wakeRipple(c,x,y,remaining,t){
    c.save();
    c.globalAlpha=.38+.37*clamp(remaining,0,1);
    const phase=(t*7)%1;
    ring(c,x,y,22+phase*8,4+phase*2,'#b7e8ff',1.8);
    c.restore();
  }

  function rika(c, wind=0, strike=0, t=0, reach=124, grab=false, recoil=0) {
    const ink='#15141c', rim='#393049', bone='#d2cbd1', shade='#827b92', tooth='#efe6d6';
    const drift=Math.sin(t*5)*4, lean=15*strike-10*wind+7*recoil;
    const jawOpen=wind*4+strike*9;
    c.save();
    c.translate(lean,Math.sin(t*4)*2.6+6*wind+4*recoil);
    c.rotate(.23*strike-.08*wind+.11*recoil);
    c.lineJoin='round';c.lineCap='round';

    function surface(color,width=2.5){
      c.fillStyle=color;c.fill();
      c.strokeStyle=ink;c.lineWidth=width;c.stroke();
    }
    function claws(shoulder,elbow,wrist,spread){
      const normal=(a,b)=>{
        const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
        return [-dy/len,dx/len];
      };
      const a=normal(shoulder,elbow),b=normal(elbow,wrist);
      const edge=(p,n,r)=>[p[0]+n[0]*r,p[1]+n[1]*r];
      c.beginPath();c.moveTo(...edge(shoulder,a,11));
      c.quadraticCurveTo(...edge(elbow,a,9),...edge(wrist,b,4.5));
      c.lineTo(...edge(wrist,b,-4.5));
      c.quadraticCurveTo(...edge(elbow,a,-9),...edge(shoulder,a,-11));
      c.closePath();c.strokeStyle=rim;c.lineWidth=5;c.stroke();surface(bone);
      path(c,[[shoulder[0]-2,shoulder[1]+3],[elbow[0]-1,elbow[1]+4],
        [wrist[0]-1,wrist[1]+3]],shade,3.3);
      c.save();c.translate(...wrist);c.rotate(Math.atan2(wrist[1]-elbow[1],wrist[0]-elbow[0]));
      c.beginPath();c.moveTo(-5,-7);
      c.bezierCurveTo(2,-10,11,-10,15,-6);
      c.bezierCurveTo(18,-2,15,5,7,8);
      c.lineTo(-4,6);c.closePath();surface(bone,2.1);
      for(let i=0;i<3;i++){
        const y=(i-1)*(4+spread*1.6);
        c.beginPath();c.moveTo(6,y-3);
        c.quadraticCurveTo(19+spread*5,y-10,24+spread*5,y+1);
        c.quadraticCurveTo(21+spread*2,y+9,11,y+4);
        c.closePath();surface(ink,1.35);
      }
      c.restore();
    }

    c.beginPath();c.moveTo(-29,-78);
    c.bezierCurveTo(-54,-57,-37,-28,-19,-18);
    c.bezierCurveTo(4+drift,-5,5+drift,2,-13+drift,10);
    c.bezierCurveTo(-23+drift,16,-31+drift,18,-32+drift,25);
    c.bezierCurveTo(-21+drift,19,3+drift,20,12+drift,7);
    c.bezierCurveTo(22+drift,-7,4,-17,7,-26);
    c.bezierCurveTo(9,-34,28,-44,23,-73);
    c.closePath();c.strokeStyle=rim;c.lineWidth=5;c.stroke();
    surface('#221f2a');
    c.beginPath();c.moveTo(-37,-60);
    c.bezierCurveTo(-38,-41,-24,-32,-9,-23);
    c.bezierCurveTo(14+drift,-7,12+drift,5,1+drift,10);
    c.strokeStyle='#4a405c';c.lineWidth=2.4;c.stroke();

    const rearWrist=[32+strike*8,-35-wind*8];
    claws([9,-87],[17+strike*3,-60],rearWrist,.48);
    c.beginPath();c.moveTo(-33,-89);c.lineTo(-15,-102);c.lineTo(15,-95);
    c.bezierCurveTo(27,-75,16,-58,1,-62);
    c.lineTo(-5,-52);c.lineTo(-3,-35);
    c.bezierCurveTo(-16,-48,-28,-46,-35,-54);
    c.bezierCurveTo(-44,-66,-35,-77,-33,-89);c.closePath();
    surface(shade);
    fill(c,[[-30,-86],[-14,-93],[-8,-82],[3,-83],[13,-74],[18,-81],
      [15,-65],[1,-64],[-7,-69],[-22,-65],[-29,-71]],bone);

    const reachFactor=Math.min(1,reach/150);
    const shoulder=[-27-wind*14+strike*28,-87-wind*11];
    const elbow=[-45-wind*13+strike*85-recoil*13,-53-wind*64-strike*17+recoil*19];
    const wrist=[-35+strike*(87+27*reachFactor)-wind*9-recoil*19,
      -33-wind*105-strike*(grab?14:55)+recoil*29];
    if(strike>.15&&!grab){
      c.save();c.globalAlpha*=.77*strike;
      crescent(c,wrist[0]-7,wrist[1]+9,49,22,1,-.23,'#a36adf79','#dbc6ff',1-strike);
      c.restore();
    }
    claws(shoulder,elbow,wrist,grab?1.0-strike*.62:.54+strike*.46);

    c.save();
    c.translate(13*strike-7*wind,8*wind+5*recoil);
    c.rotate(-.11*wind+.13*strike);
    // A segmented swept-back crest hangs over the jaw.
    c.beginPath();c.moveTo(-42,-122);
    c.quadraticCurveTo(-42,-141,-54,-149);
    c.bezierCurveTo(-30,-152,-12,-164,5,-151);
    c.bezierCurveTo(23,-151,28,-139,35,-129);
    c.lineTo(29,-115);c.lineTo(-30,-115);c.closePath();surface(shade);
    c.beginPath();c.moveTo(-46,-113);
    c.quadraticCurveTo(-52,-124,-60,-128);
    c.bezierCurveTo(-37,-130,-32,-143,-4,-141);
    c.bezierCurveTo(31,-147,53,-121,53,-102);
    c.bezierCurveTo(52,-91,43,-83,35,-83);
    c.quadraticCurveTo(5,-88,-5,-99);
    c.quadraticCurveTo(-24,-105,-48,-94);
    c.lineTo(-62,-88);c.quadraticCurveTo(-56,-102,-40,-111);
    c.closePath();c.strokeStyle=rim;c.lineWidth=4.5;c.stroke();surface(bone);
    fill(c,[[-59,-90],[-43,-105],[-24,-114],[-7,-115],[8,-108],[-16,-107],[-38,-97]],shade);
    path(c,[[-53,-128],[-31,-133],[-13,-137]],'#a39aad',1.6);
    path(c,[[-41,-117],[-23,-125],[-5,-126]],'#eee6eb',1.65);
    c.beginPath();c.moveTo(-3,-100);
    c.quadraticCurveTo(21,-92,48,-89);
    c.quadraticCurveTo(42,-73+jawOpen,24,-69+jawOpen);
    c.quadraticCurveTo(7,-70+jawOpen,-3,-86);
    c.closePath();surface('#17151d',2.0);
    for(let i=0;i<6;i++){
      const x=2+i*7, y=-96+i*1.16;
      fill(c,[[x,y],[x+6,y+1],[x+3.7,y+8+(i%2)*2]],tooth);
    }
    path(c,[[10,-76+jawOpen],[24,-70+jawOpen],[35,-75+jawOpen]],'#736679',2.7);
    c.restore();
    c.restore();
  }

  function cutIn(c, scene, fighters, drawPortrait, width, height) {
    const time=scene.elapsed, progress=clamp(time/scene.duration,0,1);
    const fade=Math.min(1,progress*13,(1-progress)*13+.18);
    const palette={prism:'#b99bff',shear:'#f5667e',edge:'#bf96ed',pulse:'#ff796b'};
    const frameW=scene.entries.length===1?780:515;
    const left=(width-frameW*scene.entries.length)/2;
    c.save();c.globalAlpha=fade;
    c.fillStyle='#080915a8';c.fillRect(0,0,width,height);
    for(const [index,entry] of scene.entries.entries()){
      const fighter=fighters[entry.player], id=fighter.id, tint=palette[id];
      const x=left+frameW*index+4,y=132,w=frameW-8,h=263;
      const cx=x+w*.72,cy=y+123;
      c.save();
      const panel=[[x+22,y],[x+w,y],[x+w-18,y+h],[x,y+h]];
      fill(c,panel,'#101122');
      c.beginPath();c.moveTo(...panel[0]);for(const p of panel.slice(1))c.lineTo(...p);
      c.closePath();c.clip();
      for(let i=0;i<8;i++){
        const py=y+8+i*32;
        path(c,[[x+18,py],[x+w-12,py-14]],tint+'23',1);
      }
      drawPortrait(fighter.id,x+16,y+2,h*.91);
      if(id==='prism'){
        const converge=clamp(progress*1.6,0,1);
        const d=76*(1-converge), pulse=15+converge*25;
        glow(c,cx-d,cy+10,41,'#587cffaf','#e6f7ff');
        glow(c,cx+d,cy-10,41,'#ff4276ad','#fff0f3');
        if(converge>.42)glow(c,cx,cy,pulse*1.7,'#9450f1bb','#f9efff');
        ring(c,cx,cy,53-converge*12,30-converge*6,tint,2,time*8,time*8+4.4,.4);
      }else if(id==='shear'){
        const scale=.78+progress*.22;
        c.save();c.translate(cx,cy+37);c.scale(scale,scale);
        glow(c,0,5,98,'#943051a0');
        for(const level of [-55,-29,-4]){
          const w=49+level*.33;
          fill(c,[[-w-20,level+6],[-w+4,level-3],[0,level-19],[w-4,level-3],[w+20,level+6]],'#74374f');
          path(c,[[-w-19,level+6],[0,level-15],[w+19,level+6]],'#ff8c9b',2);
        }
        path(c,[[-24,3],[-24,38],[24,38],[24,3]],'#bb465f',5);
        ring(c,0,38,65+progress*24,12,'#ff839e',1.5);
        c.restore();
        const fingers=22-clamp(progress*3,0,1)*17;
        for(const sign of [-1,1]){
          const palm=cx-106+sign*fingers;
          path(c,[[palm+sign*19,cy+46],[palm+sign*8,cy+19],[palm,cy+6]],'#e6b0a8',9);
          path(c,[[palm,cy+6],[palm-sign*8,cy-12],[palm-sign*16,cy-30]],'#f5c9be',4);
        }
      }else if(id==='edge'){
        glow(c,cx,cy,101,'#9364d18e');
        const reveal=clamp((progress-.19)*2.1,0,1);
        c.save();c.globalAlpha*=reveal;c.translate(cx+21,cy+72);c.scale(1.53,1.53);rika(c,0,0,time);c.restore();
        fill(c,[[cx-126,cy+80],[cx-106,cy+48],[cx-88,cy+38],[cx-76,cy+17],
          [cx-61,cy+25],[cx-74,cy+55],[cx-97,cy+84]],'#cda497');
        ring(c,cx-79,cy+44,13,17,'#e8d8ff',3,0,TAU,-.3);
        glow(c,cx-76,cy+32,20,'#c6a2ee77','#fff7e9aa');
      }else{
        glow(c,cx,cy,79,'#db455581','#ff928244');
        for(let i=0;i<3;i++){
          const radius=26+((progress+i*.29)%1)*62;
          ring(c,cx,cy,radius,radius*.56,tint,1.6,-1.1,4.5,-.4);
        }
        for(const side of [-1,1]){
          const fx=cx+side*(27-progress*7);
          fill(c,[[fx-15,cy+12],[fx-14,cy-13],[fx-5,cy-23],[fx+11,cy-19],[fx+17,cy+3],
            [fx+9,cy+16]],'#d99583');
          path(c,[[fx-10,cy-12],[fx+11,cy-12],[fx+13,cy+3]],'#ffd1b9',2);
        }
      }
      const labelSize=scene.entries.length===1?43:32;
      c.fillStyle='#090a18e6';c.fillRect(x,y+h-74,w,74);
      c.textAlign='left';c.textBaseline='middle';
      c.font='600 13px system-ui, sans-serif';c.fillStyle=tint;c.fillText(Fight.fighters[id].name,x+25,y+h-55);
      c.font='800 '+labelSize+'px system-ui, sans-serif';c.fillStyle='#fff1fb';c.fillText(entry.action.name,x+25,y+h-25);
      c.restore();
      path(c,[panel[0],panel[1]],tint,2);
      path(c,[panel[3],panel[2]],tint+'95',1.7);
      path(c,[[x+22,y+h+9],[x+22+(w-43)*progress,y+h+9]],tint,2);
    }
    c.restore();
  }
  globalThis.SkillArt={wakeRipple,diagonalMarker,ready,aura,projectile,field,effect,cutIn,rika};
})();
