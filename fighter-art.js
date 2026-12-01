(() => {
  'use strict';

  // The face masks trace the four heads in the player's supplied lineup.
  const costumes = {
    prism: {
      head: [180,164], mask: [[106,137],[124,121],[115,113],[134,106],[120,89],[158,94],[155,75],[197,94],[194,73],[216,91],[223,110],[232,84],[230,111],[241,111],[232,133],[231,152],[222,161],[216,183],[209,195],[176,181],[151,183],[143,156]],
      cloth:'#292438', shade:'#181728', rim:'#9d91cf', skin:'#efd0b2', shoes:'#262237',
      idle:[[0,-51],[1,-83],[27,-76],[-17,-51],[17,0],[-18,0]]
    },
    shear: {
      head:[625,164], mask:[[548,133],[566,120],[555,115],[585,109],[574,98],[608,104],[592,90],[635,103],[635,92],[660,108],[665,131],[659,147],[664,164],[655,180],[645,199],[620,192],[611,177],[595,173],[588,153],[559,158],[575,145]],
      cloth:'#eee6d9', shade:'#a09794', rim:'#ede5fa', skin:'#ebc6a8', shoes:'#342e38',
      idle:[[0,-49],[0,-81],[29,-74],[-15,-37],[19,0],[-16,0]]
    },
    edge: {
      head:[1086,261], mask:[[997,240],[1019,222],[1004,216],[1033,211],[1034,200],[1052,191],[1074,184],[1094,188],[1112,194],[1126,190],[1123,203],[1141,208],[1155,231],[1144,244],[1141,268],[1124,274],[1115,307],[1089,299],[1060,291],[1049,279],[1027,280],[1030,267],[1017,258],[1022,248]],
      cloth:'#eee6d9', shade:'#a39da4', rim:'#cbbee4', skin:'#e9c3a8', shoes:'#252335',
      idle:[[-3,-44],[9,-74],[27,-42],[-22,-43],[24,0],[-27,0]]
    },
    pulse: {
      head:[1496,316], mask:[[1433,276],[1445,271],[1430,264],[1465,263],[1466,249],[1490,259],[1493,247],[1512,261],[1527,253],[1535,269],[1552,270],[1544,282],[1559,295],[1551,307],[1539,310],[1536,332],[1534,350],[1522,371],[1501,365],[1483,348],[1468,340],[1458,326],[1447,321],[1454,307],[1437,308],[1442,296],[1428,293]],
      cloth:'#2a2337', shade:'#141625', rim:'#9a87b6', skin:'#ebbea2', shoes:'#c34455',
      idle:[[-3,-40],[11,-66],[30,-58],[10,-54],[27,0],[-26,0]]
    }
  };

  // Poses are hip, shoulder, lead wrist, rear wrist, lead foot, rear foot.
  const punches = {
    pulse1:'jab', pulse2:'cross', pulse3:'upper', pulseFront:'lunge', delayedPunch:'cross', groundPunch:'slam',
    pulseLow:'kick', pulseAir:'slam',
    prism1:'palm', prism2:'elbow', prism3:'blast', prismFront:'stepPalm', prismLow:'kick', prismAir:'fallingPalm',
    prismSuper:'cast', pull:'pull', dive:'slam',
    shear1:'rake', shear2:'elbow', shear3:'slash', shearBranch:'lunge', shear4:'backswing', shear5:'upper',
    shearFront:'rake', shearLow:'low', shearAir:'fallingPalm',
    wave:'low', diagonal:'slash', shearSuper:'cast', edgeSuper:'cast', pulseSuper:'cast', enhance:'cast',
    edge1:'slash', edge2:'backswing', edge3:'upper', edgeFront:'thrust', edgeAir:'slam', edgeLow:'low',
    drawFront:'draw', drawBack:'draw', echo:'thrust'
  };
  // Each gesture specifies the lead wrist at windup and extension, and the body/feet shift at extension.
  const gestures = {
    grapple:[[3,-48],[49,-54],14,8], rising:[[-2,-43],[44,-105],9,-8],
    axe:[[10,-109],[42,-15],12,15],
    jab:[[5,-65],[48,-65],6,0], cross:[[-12,-57],[55,-67],9,2],
    upper:[[12,-36],[34,-105],6,-5], lunge:[[-17,-49],[63,-65],12,6],
    palm:[[8,-75],[45,-76],5,1], stepPalm:[[-4,-70],[56,-73],10,3],
    fallingPalm:[[14,-99],[44,-37],9,10], rake:[[-12,-82],[52,-54],7,2],
    elbow:[[-5,-64],[32,-65],7,1],
    blast:[[11,-62],[49,-76],5,0], cast:[[8,-70],[42,-80],4,0],
    pull:[[38,-70],[19,-75],-4,0], slam:[[19,-98],[43,-24],12,12],
    slash:[[-15,-93],[57,-58],8,3], backswing:[[33,-26],[56,-84],4,1],
    thrust:[[-9,-58],[65,-63],10,3], draw:[[-19,-50],[56,-68],8,3],
    low:[[1,-43],[51,-31],6,17], kick:[[11,-58],[17,-56],0,19]
  };
  // Each keyframe sets hips, shoulder, wrists and planted feet.
  const authored = {
    prism1:[
      [[-7,-51],[-4,-83],[10,-75],[-14,-59],[19,0],[-21,0]],
      [[3,-51],[13,-83],[51,-80],[-9,-63],[23,0],[-21,0]],
      [[5,-51],[10,-81],[35,-76],[-12,-62],[23,0],[-21,0]],
    ],
    prism2:[
      [[-4,-47],[3,-75],[18,-65],[-13,-59],[23,0],[-25,0]],
      [[8,-49],[26,-78],[29,-61],[13,-75],[32,0],[-20,0]],
      [[9,-49],[20,-78],[30,-66],[2,-70],[32,0],[-20,0]],
    ],
    prism3:[
      [[-8,-48],[-7,-78],[13,-64],[7,-62],[20,0],[-23,0]],
      [[5,-54],[17,-84],[49,-82],[27,-77],[26,0],[-27,0]],
      [[6,-53],[15,-84],[43,-83],[15,-72],[26,0],[-27,0]],
    ],
    shear1:[
      [[-8,-47],[-7,-78],[-6,-91],[-18,-54],[20,0],[-25,0]],
      [[7,-45],[20,-73],[52,-63],[-12,-43],[32,0],[-22,0]],
      [[8,-44],[24,-71],[44,-53],[-10,-44],[32,0],[-22,0]],
    ],
    shear2:[
      [[-3,-43],[10,-71],[27,-48],[-20,-46],[26,0],[-25,0]],
      [[9,-46],[23,-77],[22,-64],[49,-66],[33,0],[-22,0]],
      [[9,-45],[18,-76],[27,-67],[34,-58],[33,0],[-22,0]],
    ],
    shear3:[
      [[-9,-47],[-2,-77],[3,-100],[-17,-37],[24,0],[-25,0]],
      [[11,-39],[30,-69],[62,-48],[-2,-45],[37,0],[-24,0]],
      [[13,-39],[25,-67],[53,-37],[-6,-47],[37,0],[-24,0]],
    ],
    shear4:[
      [[3,-43],[12,-74],[21,-37],[-10,-45],[27,0],[-24,0]],
      [[8,-49],[24,-82],[55,-88],[-3,-59],[33,0],[-24,0]],
      [[9,-49],[21,-83],[36,-91],[-8,-59],[33,0],[-24,0]],
    ],
    shear5:[
      [[-7,-34],[2,-65],[19,-32],[-16,-42],[26,0],[-29,0]],
      [[12,-48],[28,-82],[41,-101],[0,-50],[34,0],[-23,0]],
      [[12,-53],[19,-84],[28,-112],[-6,-57],[34,0],[-23,0]],
    ],
    edge1:[
      [[-8,-45],[-1,-76],[7,-67],[-16,-57],[26,0],[-26,0]],
      [[5,-44],[22,-72],[49,-66],[2,-54],[36,0],[-25,0]],
      [[8,-43],[24,-69],[54,-49],[3,-54],[36,0],[-25,0]],
    ],
    edge2:[
      [[6,-40],[14,-63],[24,-31],[5,-48],[32,0],[-27,0]],
      [[5,-45],[18,-75],[53,-75],[-4,-57],[34,0],[-24,0]],
      [[3,-46],[13,-77],[44,-84],[-8,-61],[34,0],[-24,0]],
    ],
    edge3:[
      [[-4,-35],[2,-59],[14,-33],[-13,-42],[27,0],[-31,0]],
      [[11,-46],[25,-79],[49,-87],[9,-52],[40,0],[-26,0]],
      [[12,-48],[19,-80],[37,-106],[3,-55],[40,0],[-26,0]],
    ],
    edgeFront:[
      [[-9,-41],[-5,-70],[3,-58],[-19,-50],[30,0],[-33,0]],
      [[10,-43],[30,-71],[65,-62],[5,-53],[43,0],[-25,0]],
      [[12,-43],[31,-68],[64,-60],[9,-52],[43,0],[-25,0]],
    ],
    pulse1:[
      [[-5,-40],[7,-64],[26,-59],[12,-55],[26,0],[-24,0]],
      [[2,-42],[20,-68],[57,-66],[17,-57],[31,0],[-24,0]],
      [[4,-41],[17,-66],[38,-62],[14,-57],[31,0],[-24,0]],
    ],
    pulse2:[
      [[-7,-39],[3,-66],[27,-58],[-13,-51],[27,0],[-27,0]],
      [[9,-43],[29,-69],[20,-62],[58,-65],[35,0],[-23,0]],
      [[11,-42],[24,-66],[18,-60],[47,-61],[35,0],[-23,0]],
    ],
    pulse3:[
      [[-5,-31],[4,-55],[18,-31],[13,-49],[24,0],[-24,0]],
      [[8,-45],[22,-72],[45,-85],[16,-54],[35,0],[-21,0]],
      [[10,-47],[17,-76],[35,-108],[14,-60],[35,0],[-21,-2]],
    ],
    pulseFront:[
      [[-8,-34],[3,-57],[23,-53],[-13,-46],[28,0],[-31,0]],
      [[13,-40],[34,-64],[21,-57],[65,-60],[44,0],[-22,-3]],
      [[16,-40],[31,-65],[21,-59],[50,-56],[44,0],[-23,0]],
    ]
  };
  const TAU=Math.PI*2;
  const walks={
    prism:{cycle:103,lift:8,bob:1.9,lean:3,arm:7,leg:58},
    shear:{cycle:94,lift:7,bob:1.6,lean:5,arm:5,leg:56},
    edge:{cycle:86,lift:9,bob:2.2,lean:7,arm:4,leg:53},
    pulse:{cycle:82,lift:11,bob:2.9,lean:8,arm:9,leg:50}
  };
  const mix=(a,b,t)=>a+(b-a)*t;
  const blend=(a,b,t)=>a.map((p,i)=>[mix(p[0],b[i][0],t),mix(p[1],b[i][1],t)]);
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const at=(p,x,y)=>[p[0]+x,p[1]+y];
  const cache=new WeakMap();

  function shape(c,points,fill,outline) {
    c.beginPath(); c.moveTo(...points[0]);
    for(const point of points.slice(1)) c.lineTo(...point);
    c.closePath(); c.fillStyle=fill; c.fill();
    if(outline){c.strokeStyle=outline;c.lineWidth=1.1;c.stroke();}
  }
  function stroke(c,points,color,width) {
    c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function oval(c,p,rx,ry,color) {
    c.beginPath();c.ellipse(...p,rx,ry,0,0,TAU);c.fillStyle=color;c.fill();
  }
  function makeHeads(image) {
    return Object.fromEntries(Object.entries(costumes).map(([id,k])=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=198;
      const c=canvas.getContext('2d');
      const [x,y]=k.head;
      const points=k.mask.map(([px,py])=>[px-x+99,py-y+99]);
      const hair={prism:'#f5f3ff',shear:'#ef92ab',edge:'#262639',pulse:'#f3a0a8'}[id];
      c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);
      c.closePath();c.clip();
      c.fillStyle=hair;c.fillRect(0,0,198,198);
      oval(c,[117,106],37,38,k.skin);
      if(id==='prism')stroke(c,[[91,101],[143,101]],'#171421',18);
      if(image?.naturalWidth===1672 && image.naturalHeight===941) {
        c.drawImage(image,x-99,y-99,198,198,0,0,198,198);
      }
      return [id,canvas];
    }));
  }

  function walkingFoot(phase,direction,profile,offset) {
    // During support the foot moves back relative to the fighter at world speed.
    const support=.59, extent=profile.cycle*support/2;
    if(phase<support)return [offset+direction*mix(extent,-extent,phase/support),0];
    const swing=(phase-support)/(1-support);
    return [offset+direction*mix(-extent,extent,ease(swing)),-profile.lift*Math.sin(Math.PI*swing)];
  }
  function targetPose(f,s,t) {
    const pose=f.pose||'idle', config=costumes[f.id];
    const p=config.idle.map(point=>[...point]);
    const walk=walks[f.id];
    if(pose==='walk'&&s.stride){
      const phase=(s.travel/walk.cycle+.08)%1;
      const direction=s.direction*(f.facing||1);
      const swing=Math.cos(phase*TAU)*direction;
      const bob=walk.bob*Math.cos(phase*TAU*2);
      p[0]=at(p[0],direction*2,bob);
      p[1]=at(p[1],direction*walk.lean,bob-.6);
      p[2]=at(p[2],-swing*walk.arm,bob*.7);
      p[3]=at(p[3],swing*walk.arm,bob*.7);
      p[4]=walkingFoot(phase,direction,walk,5);
      p[5]=walkingFoot((phase+.5)%1,direction,walk,-5);
      return p;
    }
    const bob=Math.sin(t*3.1)*1.5;
    for(let i=0;i<4;i++)p[i][1]+=bob;
    if(pose==='jump'&&!f.action){
      const lift=ease(((f.vy||0)+200)/530);
      return blend([[-4,-43],[12,-73],[23,-55],[-18,-51],[25,-10],[-19,-4]],
        [[-5,-44],[1,-76],[23,-86],[-16,-58],[24,-21],[-21,-13]],lift);
    }
    if((pose==='crouch'||pose==='guard')&&!f.clutched){
      const low=pose==='crouch'||f.crouching;
      return low?[[-8,-24],[4,-46],[28,-52],[17,-41],[28,0],[-23,0]]:
        [[-8,-49],[-4,-76],[20,-83],[13,-65],[19,0],[-24,0]];
    }
    if(f.clutched){
      if(f.action?.normalThrow)return [[7,-39],[23,-64],[51,-55],[44,-44],[35,0],[-22,0]];
      return [[-7,-38],[-20,-60],[-34,-50],[-27,-37],[20,0],[-24,0]];
    }
    if(pose==='hit')return [[-11,-47],[-25,-73],[-20,-49],[-37,-60],[11,0],[-26,0]];
    if(pose==='down'||pose==='ko')return [[0,-9],[-29,-12],[-44,-4],[-29,-5],[25,-3],[15,-3]];
    if(pose==='rise')return [[-9,-19],[-15,-40],[14,-4],[-26,-15],[23,0],[-22,0]];
    const a=f.action;
    if(!a)return p;
    if(a.dash)return blend(p,[[-7,-38],[a.facing===f.facing?30:-24,-59],[34,-44],[-29,-43],[35,0],[-38,0]],
      .85*Math.sin(Math.PI*ease(a.age/(a.startup+a.active+a.recovery))));
    const frames=authored[a.id];
    if(frames){
      const [wind,impact,recoil]=frames, {age,startup,active,recovery}=a;
      const coil=startup*.64, contact=startup+active*.18, exit=startup+active*.83;
      if(age<coil)return blend(p,wind,ease(age/coil));
      if(age<contact)return blend(wind,impact,ease((age-coil)/(contact-coil)));
      if(age<exit)return blend(impact,recoil,ease((age-contact)/(exit-contact)));
      return blend(recoil,p,ease((age-exit)/(active*.17+recovery)));
    }
    const type=punches[a.id]||(a.normalThrow?'grapple':a.antiAir?'rising':a.slam?'axe':null)||(a.level==='low'?'kick':a.level==='overhead'?'slam':'jab');
    const [wind,extension,lean,drop]=gestures[type];
    const windup=p.map(point=>[...point]), impact=p.map(point=>[...point]);
    windup[0]=at(p[0],-4,drop*.6);windup[1]=at(p[1],-8,drop*.65);
    windup[2]=wind;windup[3]=at(p[3],3,-6);
    impact[0]=at(p[0],lean*.5,drop);impact[1]=at(p[1],lean,drop);
    impact[2]=extension;impact[3]=at(p[3],-6,drop*.5);
    impact[4]=[p[4][0]+Math.max(3,lean),type==='kick'?-13:0];
    impact[5]=at(p[5],-5,0);
    if(type==='kick')impact[4]=[52,-11];
    const age=a.age||0, startup=a.startup||.001, active=a.active||.001;
    if(age<startup*.68)return blend(p,windup,ease(age/(startup*.68)));
    if(age<startup+active*.32)return blend(windup,impact,ease((age-startup*.68)/(startup*.32+active*.32)));
    return blend(impact,p,ease((age-startup-active*.32)/(active*.68+a.recovery)));
  }
  function update(f,t,x) {
    let s=cache.get(f);
    if(!s){
      s={x,time:t,travel:0,direction:0,stride:false,action:f.action,facing:f.action?.facing||f.facing};
      cache.set(f,s);
    }
    const dt=Math.max(0,t-s.time);
    if(dt){
      const dx=x-s.x;
      const walking=f.pose==='walk'&&Math.abs(dx)>.06;
      if(walking){
        const direction=Math.sign(dx);
        s.direction=direction;
        s.travel+=Math.min(Math.abs(dx),48);
      }
      s.stride=walking;
      s.time=t;s.x=x;
    }
    const next=targetPose(f,s,t);
    const facing=f.action?.facing||f.facing;
    if(s.action!==f.action || s.facing!==facing){
      s.entry=s.facing===facing?s.joints:null;
      s.entered=t;
      s.action=f.action;
      s.facing=facing;
    }
    const duration=f.action?Math.min(.055,f.action.startup*.67):.09;
    const settle=s.entry?ease((t-s.entered)/duration):1;
    const target=s.entry&&settle<1?blend(s.entry,next,settle):next;
    if(!s.joints)s.joints=target;
    else if(dt)s.joints=blend(s.joints,target,1-Math.exp(-dt*(f.action?100:s.stride?58:35)));
    return s.joints;
  }
  function bladeAngle(action,pose) {
    const rest=pose==='guard'?-.8:.60;
    const route={
      edge1:[-1.85,-.25],edge2:[1.22,-.68],edge3:[.9,-1.25],
      edgeAntiAir:[1.42,-1.43],edgeSlam:[-1.95,1.21],edgeThrow:[.65,1.35],
      edgeFront:[.35,0],edgeLow:[.83,.29],edgeAir:[-1.7,1.08],
      drawFront:[2.38,-.18],drawBack:[2.38,-.34],echo:[.7,0]
    }[action?.id];
    if(!route)return rest;
    const [wind,finish]=route, {age,startup,active,recovery}=action;
    const held=startup*.7, peak=startup+active*.38;
    if(age<held)return mix(rest,wind,ease(age/held));
    if(age<peak)return mix(wind,finish,ease((age-held)/(peak-held)));
    return mix(finish,rest,ease((age-peak)/(startup+active+recovery-peak)));
  }
  function limb(c,a,b,d,width,color,light,lift) {
    const middle=[mix(a[0],b[0],.46)+lift,mix(a[1],b[1],.44)];
    const points=[a,middle,b];
    const upper=width*1.24, lower=width*.84;
    stroke(c,[a,middle],'#0e1220',upper+2.5);
    stroke(c,[middle,b],'#0e1220',lower+2.3);
    stroke(c,[a,middle],color,upper);
    stroke(c,[middle,b],color,lower);
    stroke(c,points.map(p=>at(p,-.8,-1.2)),light,1.1);
    if(d)oval(c,b,width*.58,width*.42,d);
    return middle;
  }
  function walkLeg(c,hip,ankle,profile,width,color,light) {
    const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],distance=Math.max(1,Math.hypot(dx,dy));
    const bend=Math.min(12,Math.sqrt(Math.max(0,profile.leg*profile.leg-distance*distance))*.36);
    const knee=[mix(hip[0],ankle[0],.51)+dy/distance*bend,mix(hip[1],ankle[1],.51)-dx/distance*bend];
    const points=[hip,knee,ankle];
    stroke(c,points,'#0e1220',width+3);
    stroke(c,points,color,width);
    stroke(c,points.map(p=>at(p,-.8,-.9)),light,1.2);
  }
  let heads;
  function draw(c,f,t,side,image,x=f.x) {
    if(!heads || heads.source!==image?.naturalWidth){
      heads={source:image?.naturalWidth,tiles:makeHeads(image)};
    }
    const k=costumes[f.id];
    if(!k)return false;
    const [hip,shoulder,lead,rear,front,back]=update(f,t,x);
    const facing=f.action?.facing||f.facing||1, prone=f.pose==='down'||f.pose==='ko';
    const darkPants=f.id==='edge'?'#313442':f.id==='pulse'?'#272535':'#262434', outline='#111322';
    const bodyAngle=Math.atan2(shoulder[0]-hip[0],hip[1]-shoulder[1]);
    const head=at(shoulder,prone?-11:3,prone?0:-19);
    c.save();c.scale(facing,1);c.lineCap='round';c.lineJoin='round';
    const accent=side===0?'#75e7ee':'#ffba76';
    const sleeve={prism:8,shear:9,edge:8,pulse:7}[f.id];
    const feet=[back,front];
    for(const [i,foot] of feet.entries()){
      const legStart=at(hip,i?4:-4,0),ankle=at(foot,0,-4);
      if(f.pose==='walk')walkLeg(c,legStart,ankle,walks[f.id],i?7:6,darkPants,k.rim);
      else limb(c,legStart,ankle,null,i?7:6,darkPants,k.rim,i?8:-7);
      shape(c,[at(foot,-6,-7),at(foot,3,-8),at(foot,7,-4),at(foot,13,-2),at(foot,13,1),at(foot,-7,1)],k.shoes,outline);
      stroke(c,[at(foot,-5,0),at(foot,10,0)],f.id==='shear'?'#b8a3a6':'#777287',1.1);
      if(f.id==='pulse')stroke(c,[at(foot,-4,-3),at(foot,5,-2),at(foot,10,0)],'#f1949c',1);
    }
    limb(c,at(shoulder,-5,2),rear,k.skin,sleeve-1,k.shade,k.rim,-7);
    c.save();c.translate(...hip);c.rotate(bodyAngle);
    const length=Math.hypot(shoulder[0]-hip[0],shoulder[1]-hip[1]);
    if(f.id==='shear'){
      const flare=prone?0:(front[0]-back[0])*.18;
      if(!prone){
        const hem=Math.max(6,-hip[1]-7), drift=Math.sin(t*5)*2.2+flare*.33;
        shape(c,[[-12,-4],[11,-4],[16+flare+drift,hem],[4+drift,hem+2],[-1,5],[-6+drift,hem+2],[-15-flare+drift,hem]],k.cloth,outline);
        stroke(c,[[-10,1],[-14-flare,hem-3]],'#fff8ef',1.3);
        shape(c,[[3,1],[11,2],[16+flare+drift,hem],[6+drift,hem+1]],'#b6a7ab');
        stroke(c,[[0,1],[4+drift,hem]],'#333040',2.6);
      }
      shape(c,[[-13,-length+2],[12,-length],[11,0],[-12,2]],k.cloth,outline);
      stroke(c,[[-9,-length+4],[7,-9],[9,-1]],'#2b2332',4.5);
      stroke(c,[[-12,-3],[11,-4]],'#292431',7);
      stroke(c,[[-12,-length],[10,-length+3]],'#211d31',8);
      stroke(c,[[-10,-length+1],[8,-length+3]],'#f5e5e4',1.25);
      stroke(c,[[-10,-1],[8,-3]],'#b89caa',1.2);
    }else if(f.id==='edge'){
      const hem=2+(front[0]-back[0])*.048;
      shape(c,[[-15,-length+2],[-9,-length-5],[11,-length-3],[16,-length+3],
        [13,-length*.45],[16,hem],[-15,hem-1],[-13,-length*.5]],'#e1dfda',outline);
      shape(c,[[-13,-length+2],[-5,-length+6],[-3,-length*.35],[-9,hem-1],[-14,hem-1]],'#9e9eaa');
      shape(c,[[5,-length+4],[13,-length+3],[11,-length*.42],[13,hem],[6,hem],[5,-10]],'#f8efe4');
      shape(c,[[-9,-length-4],[7,-length-6],[11,-length],[1,-length+8],[-9,-length+3]],'#faf7ee',outline);
      stroke(c,[[4,-length+6],[2,-length*.45],[5,hem]],'#535365',1.25);
      stroke(c,[[-12,-length*.43],[-7,-length*.34],[-5,-length*.23]],'#d9d7de',1.3);
      stroke(c,[[5,-8],[11,-11]],'#8c8791',1);
    }else if(f.id==='pulse'){
      shape(c,[[-15,-length+1],[13,-length],[14,-length*.55],[10,-length*.21],
        [13,3],[-14,3],[-11,-length*.45]],'#302b42',outline);
      shape(c,[[6,-length+2],[13,-length+3],[10,-length*.25],[11,1],[5,1],[1,-length*.62]],'#48425a');
      shape(c,[[-14,-length+2],[-9,-length-9],[7,-length-8],[14,-length-1],
        [10,-length+5],[1,-length+10],[-9,-length+6]],'#b64555',outline);
      shape(c,[[-11,-length-2],[-3,-length+4],[7,-length+4],[3,-length+8],[-7,-length+4]],'#e3636e');
      stroke(c,[[3,-length+9],[3,-length*.47],[1,1]],'#171a2a',2);
      stroke(c,[[-11,-7],[-6,-9],[-3,-7]],'#69617b',1.2);
      stroke(c,[[-12,1],[10,1]],'#1c1c2d',2.2);
    }else{
      shape(c,[[-15,-length+3],[-9,-length-3],[12,-length-2],[16,-length+2],
        [13,-length*.46],[12,3],[-14,3],[-12,-length*.43]],'#302a47',outline);
      shape(c,[[4,-length+3],[13,-length+1],[12,-length*.5],[10,2],[4,1],[5,-length*.3]],'#45415f');
      shape(c,[[-14,-length+2],[-9,-length-9],[9,-length-7],[14,-length+1],
        [10,-length+8],[1,-length+11],[-10,-length+6]],'#211e37',outline);
      stroke(c,[[-10,-length-4],[1,-length+1],[11,-length+2]],'#aaa2cf',1.4);
      stroke(c,[[2,-length+10],[1,-length*.53],[3,1]],'#19172c',2.1);
      stroke(c,[[-12,1],[9,1]],'#77708d',1);
    }
    stroke(c,[[-9,-4],[-4,-4]],accent,1.6);
    c.restore();
    const elbow=limb(c,at(shoulder,7,2),lead,k.skin,sleeve,k.cloth,k.rim,8);
    if((f.id==='prism'||f.id==='shear')&&f.pose!=='guard'&&!prone){
      const fingers=f.id==='prism'?[[0,-9],[4,-10],[7,-7],[8,-3]]:[[1,-7],[4,-7],[6,-4]];
      shape(c,[at(lead,-5,1),at(lead,-3,-4),at(lead,1,-6),at(lead,5,-4),
        at(lead,5,0),at(lead,2,4)],k.skin,outline);
      for(const [i,tip] of fingers.entries())stroke(c,[at(lead,-2+i*2,-3),at(lead,...tip)],k.skin,1.9);
    }
    if(f.id==='edge'){
      const cuff=[mix(elbow[0],lead[0],.83),mix(elbow[1],lead[1],.83)];
      stroke(c,[at(cuff,-2,-3),at(cuff,1,3)],'#777684',2);
      stroke(c,[at(elbow,-1,1),at(cuff,-1,1)],'#fff6e7',1.4);
    }
    if(f.id==='pulse'){
      stroke(c,[at(elbow,-1,1),at(lead,-5,0)],'#545067',2);
      for(const fist of [rear,lead]){
        shape(c,[at(fist,-4,-1),at(fist,-2,-5),at(fist,3,-5),at(fist,6,-2),
          at(fist,5,2),at(fist,0,4)],k.skin,outline);
        stroke(c,[at(fist,0,-4),at(fist,3,-3),at(fist,5,-2)],'#ffe0ca',1.15);
      }
    }
    if(f.id==='shear'){
      shape(c,[at(shoulder,8,0),at(elbow,6,-2),at(elbow,9,6),at(elbow,-2,8),at(shoulder,0,7)],k.cloth,outline);
      for(const offset of [.62,.81]){
        const p=[mix(elbow[0],lead[0],offset),mix(elbow[1],lead[1],offset)];
        stroke(c,[at(p,-2,-3),at(p,1,2)],'#332834',1.7);
      }
    }
    c.save();c.translate(...head);c.rotate(prone?1.1:bodyAngle*.29);
    const headSize={prism:59,shear:55,edge:54,pulse:54}[f.id];
    c.shadowColor='#12111c';
    c.shadowBlur=2;
    c.drawImage(heads.tiles[f.id],-headSize/2,-headSize/2,headSize,headSize);
    c.restore();
    if(f.id==='edge'&&!f.action?.normalThrow){
      const angle=bladeAngle(f.action,f.pose);
      const dx=Math.cos(angle),dy=Math.sin(angle), tip=at(lead,dx*50,dy*50);
      const end=at(lead,-dx*10,-dy*10);
      const bladeStart=at(lead,dx*5,dy*5), spine=at(lead,dx*39,dy*39);
      stroke(c,[end,lead],'#212135',5.5);
      shape(c,[at(bladeStart,-dy*2.7,dx*2.7),at(spine,-dy*1.8,dx*1.8),
        tip,at(bladeStart,dy*2.4,-dx*2.4)],f.status?.upgrade>0?'#8edbff':'#c6cfdf',outline);
      stroke(c,[at(bladeStart,dy,-dx),tip],'#f3f8ff',1.05);
      stroke(c,[at(lead,-dy*4,dx*4),at(lead,dy*4,-dx*4)],'#867e96',2.4);
      oval(c,lead,3.7,3.4,k.skin);
    }
    c.restore();
    return true;
  }
  globalThis.FighterArt={draw};
})();
