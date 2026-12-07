(() => {
  'use strict';

  const idle = {
    prism:[[0,-51],[1,-83],[27,-76],[-17,-51],[17,0],[-18,0]],
    shear:[[0,-49],[0,-81],[29,-74],[-15,-37],[19,0],[-16,0]],
    edge:[[-3,-44],[9,-74],[27,-42],[-22,-43],[24,0],[-27,0]],
    pulse:[[-3,-40],[11,-66],[30,-58],[10,-54],[27,0],[-26,0]]
  };
  // Poses are hip, shoulder, lead wrist, rear wrist, lead foot, rear foot.
  const punches = {
    prismLift:'blast',shearLate:'slash',cleave:'rake',shrineFinish:'slash',
    pulse1:'jab', pulse2:'cross', pulse3:'upper', pulseFront:'lunge', delayedPunch:'cross', groundPunch:'slam',
    blueOrb:'palm', violetOrb:'cast',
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
  const timedStrikes=new Set(['prism1','prism2','prism3','prismFront','shear1','shear2','shearLate','shear3']);
  const authored = {
    prismFront:[
      [[-6,-50],[-6,-80],[24,-72],[-19,-56],[26,-9],[-19,0]],
      [[5,-49],[16,-80],[50,-77],[-13,-54],[35,0],[-23,0]],
      [[4,-50],[10,-81],[39,-76],[-14,-57],[33,0],[-23,0]],
    ],
    shearLate:[
      [[4,-47],[10,-75],[34,-50],[-19,-50],[27,0],[-24,0]],
      [[8,-46],[18,-78],[49,-97],[-13,-49],[31,0],[-23,0]],
      [[4,-48],[13,-79],[38,-88],[-16,-48],[28,0],[-24,0]],
    ],
    shrineFinish:[
      [[-5,-43],[-14,-84],[-3,-92],[-16,-52],[23,0],[-30,0]],
      [[12,-39],[34,-72],[74,-57],[-6,-53],[39,0],[-24,0]],
      [[12,-40],[22,-68],[47,-43],[-8,-53],[35,0],[-24,0]],
    ],
    wave:[
      [[-10,-40],[-5,-72],[7,-60],[-19,-41],[22,0],[-24,0]],
      [[9,-43],[24,-69],[67,-55],[-12,-47],[35,0],[-24,0]],
      [[9,-42],[20,-71],[41,-38],[-9,-44],[34,0],[-24,0]],
    ],
    prism1:[
      [[-5,-51],[-5,-83],[19,-74],[-14,-58],[18,-6],[-18,0]],
      [[4,-51],[10,-83],[29,-79],[-9,-62],[17,0],[-18,0]],
      [[3,-51],[7,-82],[29,-76],[-12,-61],[17,0],[-18,0]],
    ],
    prism2:[
      [[-6,-51],[-7,-83],[13,-68],[-16,-59],[13,-19],[-18,0]],
      [[2,-51],[-1,-83],[17,-68],[-16,-53],[38,-48],[-18,0]],
      [[-1,-51],[1,-83],[23,-73],[-15,-58],[29,-24],[-18,0]],
    ],
    prism3:[
      [[-5,-50],[-4,-80],[18,-67],[4,-60],[18,0],[-18,0]],
      [[4,-53],[13,-84],[40,-80],[15,-72],[19,0],[-18,0]],
      [[3,-52],[10,-83],[34,-78],[1,-66],[19,0],[-18,0]],
    ],
    shear1:[
      [[-8,-47],[-7,-78],[-6,-91],[-18,-54],[20,0],[-25,0]],
      [[7,-45],[20,-73],[52,-63],[-12,-43],[32,0],[-22,0]],
      [[8,-44],[24,-71],[44,-53],[-10,-44],[32,0],[-22,0]],
    ],
    shear2:[
      [[7,-46],[17,-74],[43,-55],[-15,-47],[30,0],[-22,0]],
      [[4,-46],[13,-77],[45,-97],[-18,-51],[31,0],[-23,0]],
      [[3,-47],[11,-79],[35,-90],[-17,-52],[29,0],[-23,0]],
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
  const swipes={
      pulse:[[[-4,-43],[-13,-68],[3,-57],[-23,-66],[20,0],[-24,0]],
        [[5,-43],[15,-68],[7,-63],[57,-63],[33,0],[-19,0]],[[8,-43],[24,-67],[3,-58],[41,-58],[32,0],[-19,0]]],
      shear:[[[-7,-45],[-13,-76],[-6,-52],[-19,-55],[24,0],[-23,0]],
        [[12,-45],[23,-76],[65,-69],[4,-52],[35,0],[-24,0]],[[10,-45],[20,-75],[48,-52],[0,-51],[35,0],[-24,0]]],
      edge:[[[-6,-46],[-4,-74],[-15,-59],[-12,-52],[21,0],[-23,0]],
        [[7,-46],[19,-77],[58,-62],[-4,-51],[35,0],[-24,0]],[[7,-46],[17,-76],[43,-65],[-6,-52],[33,0],[-24,0]]]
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

  function walkingFoot(phase,direction,profile,offset) {
    // During support the foot moves back relative to the fighter at world speed.
    const support=.59, extent=profile.cycle*support/2;
    if(phase<support)return [offset+direction*mix(extent,-extent,phase/support),0];
    const swing=(phase-support)/(1-support);
    return [offset+direction*mix(-extent,extent,ease(swing)),-profile.lift*Math.sin(Math.PI*swing)];
  }
  function targetPose(f,s,t) {
    const pose=f.pose||'idle';
    const p=idle[f.id].map(point=>[...point]);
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
    if(a.dash||a.airDash)return blend(p,[[-7,-38],[a.facing===f.facing?30:-24,-59],[34,-44],[-29,-43],[35,0],[-38,0]],
      (a.airDash?.37:.85)*Math.sin(Math.PI*ease(a.age/(a.startup+a.active+a.recovery))));
    const isTurn=a.turnStrike||a.moduleV2&&a.comboStage===3&&f.id!=="edge";
    const frames=isTurn||a.moduleV2&&a.comboStage===3?swipes[f.id]:authored[a.id];
    if(frames){
      const [wind,impact,recoil]=frames, {age,startup,active,recovery}=a;
      if(a.charge)return blend(s.entry??p,wind,ease(age/.1));
      const timed=timedStrikes.has(a.id)||a.moduleV2||isTurn;
      const coil=a.turnStrike?Math.min(startup*.75,Fight.CONFIG.moves.module.turn.rotation):startup*(timed?.42:.64);
      const contact=startup+(timed?0:active*.18), exit=startup+active*.83;
      if(age<coil)return blend(timed&&s.entry?s.entry:p,wind,ease(age/coil));
      if(age<contact)return blend(wind,impact,ease((age-coil)/(contact-coil)));
      if(a.id==='wave'){
        const ending=startup+active+recovery;
        if(age<contact+.115)return blend(impact,recoil,ease((age-contact)/.115));
        return blend(recoil,p,ease((age-contact-.115)/(ending-contact-.115)));
      }
      if(age<exit)return blend(impact,recoil,ease((age-contact)/(exit-contact)));
      return blend(recoil,p,ease((age-exit)/(active*.17+recovery)));
    }
    const type=(a.skillDirection==="UP"?"rising":a.skillDirection==="DOWN"?(a.template==="step"?"kick":"blast"):null)||(a.direction&&({FORWARD:"lunge",DOWN:"kick",UP:"rising"})[a.direction])||punches[a.id]||(a.normalThrow?'grapple':a.antiAir?'rising':a.slam?'axe':null)||(a.level==='low'?'kick':a.level==='overhead'?'slam':'jab');
    const [wind,extension,lean,drop]=gestures[type];
    const windup=p.map(point=>[...point]), impact=p.map(point=>[...point]);
    windup[0]=at(p[0],-4,drop*.6);windup[1]=at(p[1],-8,drop*.65);
    windup[2]=wind;windup[3]=at(p[3],3,-6);
    impact[0]=at(p[0],lean*.5,drop);impact[1]=at(p[1],lean,drop);
    impact[2]=extension;impact[3]=at(p[3],-6,drop*.5);
    impact[4]=[p[4][0]+Math.max(3,lean),type==='kick'?-13:0];
    impact[5]=at(p[5],-5,0);
    if(a.direction==="DOWN"||a.skillDirection==="DOWN"&&a.template==="step") { impact[0][1]+=5; impact[1][1]+=9; }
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
    const facing=f.action?.facing||f.facing;
    if(s.action!==f.action || s.facing!==facing){
      s.entry=s.facing===facing?s.joints:null;
      s.entered=t;
      s.action=f.action;
      s.facing=facing;
    }
    const next=targetPose(f,s,t);
    if(f.action?.stepDistance && f.id==="prism"){
      const a=f.action, planted=1-ease((a.age-a.startup-a.active)/a.recovery);
      next[5]=at(next[5],-(a.stepTravel??0)/.79*planted,0);
    }
    const timed=timedStrikes.has(f.action?.id);
    const duration=f.action?Math.min(.055,f.action.startup*.67):.09;
    const settle=s.entry&&!timed?ease((t-s.entered)/duration):1;
    const target=s.entry&&settle<1?blend(s.entry,next,settle):next;
    if(!s.joints||timed)s.joints=target;
    else if(dt)s.joints=blend(s.joints,target,1-Math.exp(-dt*(f.action?100:s.stride?58:35)));
    if(f.id==='edge'){
      const angle=bladeAngle(f.action,f.pose);
      s.blade=s.blade===undefined?angle:mix(s.blade,angle,1-Math.exp(-dt*65));
    }
    return s.joints;
  }
  function bladeAngle(action,pose) {
    const rest=pose==='guard'?-.8:.60;
    const route=action?.moduleV2&&action.id==="edge3"?[-.24,.05]:{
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
  // Registration points are measured on the supplied full-body illustration.
  // Hip, shoulder, front and rear wrists, feet, then elbows and knees.
  const rigs = {
    prism:{ column:0, rest:[[45,94],[43,55],[76,57],[39,90],[63,171],[24,171],
      [63,70],[26,75],[54,129],[33,130]], rows:[0,28,28,124,124,62,28,28,28,28,20,22,54,54] },
    shear:{ column:1, rest:[[52,87],[47,56],[80,59],[33,108],[68,171],[35,171],
      [72,72],[32,94],[65,129],[43,131]], rows:[0,24,28,220,124,60,62,62,62,60,60,62,62,118] },
    edge:{ column:2, rest:[[44,111],[50,81],[73,117],[24,123],[88,171],[11,171],
      [61,104],[31,103],[76,133],[27,141]], rows:[0,0,0,56,120,56,28,28,126,126,110,126,243,195] },
    pulse:{ column:3, rest:[[41,121],[53,94],[76,101],[48,101],[89,171],[11,171],
      [63,111],[33,105],[75,134],[21,138]], rows:[0,0,0,0,48,56,60,124,60,62,54,98,195,195] }
  };
  const unit=.99, cell=13, floor=172, height=173, width=104;
  const bones=[[0,1],[1,6],[6,2],[1,7],[7,3],[0,8],[8,4],[0,9],[9,5]];
  const joints=[[1,2],[1,3],[0,4],[0,5]];
  const delta=(a,b)=>[a[0]-b[0],a[1]-b[1]];
  const length=v=>Math.hypot(...v);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
  const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  let atlas;
  if(typeof Image!=='undefined'){
    atlas=new Image();
    atlas.onerror=()=>console.error('Game artwork failed to load','assets/fighter-sprites.png');
    atlas.src='assets/fighter-sprites.png?v=audit1';
  }

  function segmentDistance(p,a,b){
    const v=delta(b,a), d=delta(p,a), local=clamp(dot(v,d)/dot(v,v),0,1);
    return length([d[0]-local*v[0],d[1]-local*v[1]]);
  }

  function buildMesh(rig){
    const points=[], faces=[], r=rig.rest, cols=9;
    for(let row=0;row<=rig.rows.length;row++){
      for(let column=0;column<cols;column++){
        const p=[column*cell,Math.min(row*cell,height)];
        const weighted=bones.map(([a,b],index)=>{
          const distance=segmentDistance(p,r[a],r[b]);
          return [index,1/Math.pow(5+distance,4)];
        });
        const head=length(delta(p,[r[1][0]+3,r[1][1]-15]));
        weighted.push([9,1/Math.pow(4+head*.60,4)]);
        const weights=weighted.sort((a,b)=>b[1]-a[1]).slice(0,3);
        const sum=weights.reduce((total,w)=>total+w[1],0);
        points.push({p,weights:weights.map(([i,w])=>[i,w/sum])});
      }
    }
    for(const [row,bits] of rig.rows.entries()){
      for(let column=0;column<8;column++){
        if(!(bits&(1<<column)))continue;
        const i=row*cols+column;
        faces.push([i,i+1,i+cols],[i+cols+1,i+cols,i+1]);
      }
    }
    return {points,faces};
  }

  // Map each original bone to its animated axis, retaining the texture width.
  function transform(fromA,fromB,toA,toB,limitStretch=false){
    const source=delta(fromB,fromA), target=delta(toB,toA);
    const sourceLen=length(source), targetLen=length(target)||1;
    const along=limitStretch?clamp(targetLen/sourceLen,.94,1.06):clamp(targetLen/sourceLen,.62,1.65);
    return p=>{
      const local=delta(p,fromA), u=dot(source,local)*along/sourceLen, v=cross(source,local)/sourceLen;
      return [toA[0]+(target[0]*u-target[1]*v)/targetLen,toA[1]+(target[1]*u+target[0]*v)/targetLen];
    };
  }

  function triangle(c,source,target,column){
    const [a,b,d]=target;
    const x=delta(b,a), y=delta(d,a);
    const w=source[1][0]-source[0][0]||source[2][0]-source[0][0];
    const h=source[2][1]-source[0][1]||source[1][1]-source[0][1];
    const cx=(a[0]+b[0]+d[0])/3, cy=(a[1]+b[1]+d[1])/3;
    c.save();
    c.beginPath();
    target.forEach(([px,py],i)=>{
      const radius=Math.hypot(px-cx,py-cy)||1;
      const bleed=.92/radius;
      if(i===0)c.moveTo(px+(px-cx)*bleed,py+(py-cy)*bleed);
      else c.lineTo(px+(px-cx)*bleed,py+(py-cy)*bleed);
    });
    c.closePath();c.clip();
    c.transform(x[0]/w,x[1]/w,y[0]/h,y[1]/h,
      a[0]-x[0]*source[0][0]/w-y[0]*source[0][1]/h,
      a[1]-x[1]*source[0][0]/w-y[1]*source[0][1]/h);
    const sx=Math.max(column,Math.min(source[0][0],source[1][0],source[2][0])-2);
    const sy=Math.max(0,Math.min(source[0][1],source[1][1],source[2][1])-2);
    const sw=Math.min(column+width,sx+Math.abs(w)+4)-sx;
    const sh=Math.min(height,sy+Math.abs(h)+4)-sy;
    c.drawImage(atlas,sx,sy,sw,sh,sx,sy,sw,sh);
    c.restore();
  }

  function draw(c,f,t,x=f.x,opponent){
    const rig=rigs[f.id];
    if(!rig||!atlas?.naturalWidth)return false;
    const r=rig.rest, column=rig.column*width, pose=update(f,t,x), base=idle[f.id];
    const useBlade=f.id==='edge'&&f.action&&!f.action.dash&&!f.action.normalThrow&&
      !['edgeSuper','enhance'].includes(f.action.id);
    const p=pose.map((point,i)=>{
      const driver=useBlade&&i===3?2:i;
      const change=driver===i?delta(point,base[i]):delta(pose[driver],base[driver]);
      // The weapon starts behind the torso in the art. Its swing comes primarily
      // from the blade angle, so the wrist stays within reach of the rear elbow.
      if(f.id==='edge'&&i===3&&useBlade){
        return at(r[i],clamp(change[0]*.32,-14,15),clamp(change[1]*.62,-36,20));
      }
      const gain=f.id==='edge'&&i===2?.53:1;
      return at(r[i],change[0]*.79*gain/unit,change[1]*.89*gain/unit);
    });
    const facing=f.action?.facing||f.facing||1;
    const close=opponent&&Math.abs(f.y-opponent.y)<52&&timedStrikes.has(f.action?.id);
    const contact=close?(opponent.x-x)*facing:Infinity;
    if(contact>=0&&contact<94 && f.action?.id!=="prism2"){
      const limit=r[0][0]+(contact-20)/unit;
      p[1][0]=Math.min(p[1][0],limit);
      p[2][0]=Math.min(p[2][0],limit-4);
      p[3][0]=Math.min(p[3][0],limit-5);
    }
    for(const [i,[a,b]] of joints.entries()){
      const da=delta(p[a],r[a]), db=delta(p[b],r[b]);
      const bias=i<2?.51:.47;
      p.push(at(r[6+i],mix(da[0],db[0],bias),mix(da[1],db[1],bias)));
    }
    c.save();
    c.scale(facing*unit,unit);c.translate(-(r[4][0]+r[5][0])/2,-floor);
    if(f.pose==='idle'&&!f.action&&!f.clutched&&pose.every((point,i)=>length(delta(point,base[i]))<2)){
      c.drawImage(atlas,column,0,width,height,0,0,width,height);
    }else{
      const plantedStrike=f.id==="prism"&&f.action?.stepDistance!==undefined;
      const edits=bones.map(([a,b])=>transform(r[a],r[b],p[a],p[b],plantedStrike));
      const headLift=[5,-17], torso=delta(p[1],p[0]), restTorso=delta(r[1],r[0]);
      const headTilt=clamp(Math.atan2(cross(restTorso,torso),dot(restTorso,torso)),-.85,.85);
      edits.push(transform(r[1],at(r[1],...headLift),p[1],at(p[1],
        headLift[0]*Math.cos(headTilt)-headLift[1]*Math.sin(headTilt),
        headLift[0]*Math.sin(headTilt)+headLift[1]*Math.cos(headTilt))));
      rig.mesh??=buildMesh(rig);
      const {points,faces}=rig.mesh;
      const warped=points.map(({p:point,weights})=>{
        let x=0,y=0;
        for(const [i,weight] of weights){
          const [u,v]=edits[i](point);x+=u*weight;y+=v*weight;
        }
        return [x,y];
      });
      for(const face of faces){
        triangle(c,face.map(i=>at(points[i].p,column,0)),face.map(i=>warped[i]),column);
      }
    }
    if(f.id==='edge'&&!f.action?.normalThrow){
      c.save();
      c.translate(...p[3]);
      c.rotate(cache.get(f).blade-.60);
      c.drawImage(atlas,4*width,0,width,height,-r[3][0],-r[3][1],width,height);
      c.restore();
    }
    c.restore();
    return true;
  }
  globalThis.FighterArt={draw,ready:()=>Boolean(atlas?.naturalWidth)};
})();
