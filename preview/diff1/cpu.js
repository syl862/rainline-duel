(() => {
  'use strict';
  const ranges={prism:150,shear:120,edge:134,pulse:89};

  class CPU {
    constructor(difficulty='normal') {
      this.normal=difficulty!=='easy';
      this.difficulty=difficulty;
      this.adaptation=0;
      this.seed=this.normal?8671:4951;
      this.player=null;
      this.history=[];
      this.nextDecision=0;
      this.guardUntil=0;
      this.direction=null;
      this.crouch=false;
      this.threat=null;
      this.flash=null;
    }

    updateDifficulty(winner, health) {
      if(!Fight.CONFIG.features.dynamicDifficulty)return;
      const r=Fight.CONFIG.adaptation, limit=r[this.difficulty];
      const change=winner===1?-1:winner===0&&health>r.decisive?1:0;
      this.adaptation=Math.max(-limit,Math.min(this.balance?.maxAdaptation??limit,this.adaptation+change));
    }
    get balance() { return Fight.CONFIG.cpuBalance[this.difficulty]; }
    get reactionScale() { return (this.normalBalance?1.15:1)*(this.balance?.reaction??1); }
    allowsDomain(foe) {
      const policy=this.balance?.domain;
      return !policy || policy==="punish" && Boolean(foe.stun>0 || foe.blockstun>0 || foe.guarding);
    }
    get normalBalance() { return this.difficulty==="normal"; }

    get tuning() {
      const r=Fight.CONFIG.adaptation, d=this.adaptation;
      return {reaction:1-r.reaction*d,frequency:1+r.frequency*d,guard:r.guard*d,perfect:r.perfect*d,direction:r.direction*d};
    }
    chance(n) { return Math.max(0,Math.min(1,n)); }

    random() {
      this.seed=(1664525*this.seed+1013904223)>>>0;
      return this.seed/4294967296;
    }

    read(match,index=1) {
      if(this.balance)match.players[index].cpuDamageScale=this.balance.damage;
      const intent=this.standardIntent(match,index);
      const actor=match.players[index], enemy=match.players[1-index];
      if(!actor.y&&intent.pressed.has("skill")&&intent.held.has("down")&&
        (actor.id==="edge"||actor.id==="shear")&&match.enabled("stanceMoves")){
        const id=actor.id+"CrouchU", m=Fight.moves[id];
        const height=Fight.CONFIG.skills.bodyHeight[actor.id];
        const dx=(enemy.x-actor.x)*actor.facing;
        if(enemy.y<=m.groundOnly*height&&dx>=0&&dx<=m.range&&match.skillReady(actor,id))intent.physical=true;
        else intent.held.delete("down");
      }
      const defense=this.guardIntent(match,index,intent);
      if(defense)return defense;
      const finisher=this.finishIntent(match,index);
      if(finisher)return finisher;
      const basic=match.enabled("directionalAttacks"), skills=match.enabled("skills")&&match.enabled("directionalSkills");
      if (!match.enabled("ai") || (!basic&&!skills) || match.phase!=="fight") return intent;
      if(this.decision!=="vary attack") intent.neutralDirection=true;
      const me=match.players[index], foe=match.players[1-index];
      if (this.directionPlayer!==me) {
        this.directionPlayer=me;
        this.nextDirectionAt=0;
        this.directionWhiffs={};
        this.lastDirectionAction=null;
        this.airOpportunity=false;
        this.lastRatedAction=null;
        this.totalMoves=0;
        this.directionMoves=0;
      }
      const now=match.now, gap=Math.abs(me.x-foe.x), forward=me.x<foe.x?"right":"left";
      if (!foe.y) {
        this.airOpportunity=false;
        this.airRead=null;
      }
      const jumping=match.enabled("jumpV2");
      if(jumping&&foe.jump&&this.airRead?.jump!==foe.jump) {
        const j=Fight.CONFIG.jump;
        this.airRead={jump:foe.jump,readyAt:now+j.aiDelay[this.difficulty]*this.reactionScale,attempt:this.random()<j.aiChance[this.difficulty]};
      }
      const category=me.action?.category;
      if(me.action && me.action!==this.lastRatedAction && category){
        this.lastRatedAction=me.action;
        this.totalMoves++;
        if(category!=="J"&&category!=="U")this.directionMoves++;
      }
      const last=this.lastDirectionAction;
      if(last&&last!==me.action){
        if(!last.touched&&!last.projectile&&!last.markHeight) this.directionWhiffs[last.id]=now+Fight.CONFIG.moves.whiffCooldown;
        this.lastDirectionAction=null;
      }
      if(me.action?.direction||me.action?.skillDirection) this.lastDirectionAction=me.action;
      if(me.action||match.incapacitated(me)||me.blockstun||me.y||intent.held.has("guard")||
        intent.held.has("ce")||intent.pressed.has("ce")||intent.pressed.has("super")||this.decision==="vary attack") return intent;
      const r=Fight.CONFIG.moves;
      const eligible=dir=>now>=(this.directionWhiffs[me.id+Fight.attackVariants[dir]]??0);
      let choice;
      const budget=this.directionMoves+1<=Math.max(1,(this.totalMoves+1)*this.chance((r.aiShare[this.difficulty]+this.tuning.direction)*(this.normalBalance?.85:1)*(this.balance?.direction??1))+.5);
      const antiAir=Fight.moves[me.id+"DirUp"];
      const lead=antiAir.startup;
      const nextHeight=foe.y+foe.vy*lead-Fight.CONFIG.jump.gravity*lead*lead/2;
      const nextGap=Math.abs(foe.x+(foe.jump?.speed??foe.vx)*lead-me.x);
      const airTarget=jumping?this.airRead?.attempt&&now>=this.airRead.readyAt&&nextHeight>0&&nextHeight<=145&&nextGap<=antiAir.range:
        foe.y>=18&&foe.y<=145&&gap<=antiAir.range;
      if(jumping&&this.airRead?.attempt&&!this.airOpportunity&&nextGap<=antiAir.range&&now<this.airRead.readyAt){
        this.decision="read jump";
        return {pressed:new Set(),held:new Set(gap>antiAir.range?[forward]:[])};
      }
      if(!airTarget&&now<this.nextDirectionAt)return intent;
      this.nextDirectionAt=now+.10;
      if(airTarget&&!this.airOpportunity&&eligible("UP")) {
        choice="UP";this.airOpportunity=true;
      } else if(budget) {
        const sweep=Fight.moves[me.id+"DirDown"], lunge=Fight.moves[me.id+"DirForward"];
        if((!jumping||!foe.y)&&(foe.guarding||!foe.walking)&&gap<=sweep.range&&eligible("DOWN")) choice="DOWN";
        else if(gap>ranges[me.id]*.75&&gap<=lunge.range+lunge.stepDistance&&eligible("FORWARD")) choice="FORWARD";
      }
      if(!choice) return intent;
      const variant=me.id+Fight.skillVariants[choice];
      const useSkill=skills&&choice!=="FORWARD"&&match.directionalSkillReady(me,variant)&&
        now>=(this.directionWhiffs[variant]??0)&&(!basic||this.random()<r.aiShare[this.difficulty]*(this.normalBalance?.85:1)*(this.balance?.direction??1));
      if(!basic&&!useSkill)return intent;
      const pressed=new Set([useSkill?"skill":"attack"]);
      const key={UP:"up",DOWN:"down",FORWARD:forward}[choice];
      if(choice==="UP") pressed.add("up");
      this.decision="directional "+choice;
      return {pressed,held:new Set([key])};
    }
    finishIntent(match,index) {
      if(!match.enabled("attackV2")||!match.enabled("ai")||match.phase!=="fight")return null;
      const me=match.players[index], foe=match.players[1-index];
      if(this.finisherPlayer!==me){this.finisherPlayer=me;this.chargeUntil=0;this.finisherRead=null;}
      if(me.action?.charge){
        this.decision="charge finisher";
        return {pressed:new Set(),held:new Set(match.now<this.chargeUntil?["attack"]:[])};
      }
      if(match.incapacitated(me)||me.y)return null;
      const combo=match.comboWindow(me), rules=Fight.CONFIG.moves.module;
      const gap=Math.abs(me.x-foe.x);
      if(combo?.stage===2&&this.finisherRead!==combo){
        this.finisherRead=combo;
        if((foe.guarding||!foe.walking&&gap>=Fight.moves[me.id+"1"].range*.68)&&
          gap<=Fight.moves[me.id+"3"].range&&this.random()<rules.cpuCharge[this.difficulty]){
          this.decision="prepare charged finisher";
          this.chargeUntil=match.now+rules.cpuHold[0]+this.random()*(rules.cpuHold[1]-rules.cpuHold[0]);
          return {pressed:new Set(["attack"]),held:new Set(["attack"]),neutralDirection:true};
        }
      }
      if(!me.action&&Fight.moves[me.id+"Turn"]&&match.now-(me.turnAt??-Infinity)<rules.turn.recent&&gap<=Fight.moves[me.id+"Turn"].range){
        this.decision="turn counter";
        return {pressed:new Set(["attack"]),held:new Set(),neutralDirection:true};
      }
      return null;
    }
    guardIntent(match,index,intent) {
      if(!match.enabled("ai")||!match.enabled("guardSystem")||match.phase!=="fight")return null;
      const me=match.players[index], opponent=match.players[1-index], now=match.now, g=Fight.CONFIG.guard;
      if(this.guardPlayer!==me){
        this.guardPlayer=me;this.guardTell=null;this.perfectHeldUntil=0;this.perfectAttempts=0;
      }
      if(me.y||me.action||match.incapacitated(me))return null;
      const action=opponent.action;
      const guarded=me.blockstun>0||intent.held.has("guard");
      if(guarded&&me.guardMeter<40&&me.guardMeter>=g.retreatCost&&now>=(me.retreatAt??0)){
        this.decision="guard retreat";
        return {held:new Set(["guard"]),pressed:new Set(["dash"])};
      }
      if(this.perfectHeldUntil>now){
        return {held:new Set(this.perfectLow?["guard","down"]:["guard"]),pressed:new Set()};
      }
      if(action?.phase!=="startup"||!action.damage||action.grab||action.super)return null;
      const lead=Fight.config.step;
      const left=action.startup-action.age;
      const reach={...action,range:action.range+(action.stepDistance??0)};
      if(left<g.aiTellMin-.000001||!match.inRange(opponent.x,opponent.y,action.facing,reach,me))return null;
      if(this.guardTell?.action!==action){
        this.guardTell={action,attempt:this.random()<this.chance((this.balance?.perfect??g.aiPerfect[this.difficulty])+this.tuning.perfect)};
      }
      if(this.guardTell.attempt&&now-(me.lastGuardPress??-Infinity)>=g.debounce){
        const maxLead=Math.min(g.aiTellMax,g.perfectWindow-lead);
        if(left>maxLead+.000001){
          this.decision="read guard tell";
          return {held:new Set(),pressed:new Set()};
        }
        this.guardTell.attempt=false;
        this.perfectAttempts++;
        this.perfectHeldUntil=now+left+.07;
        this.perfectLow=action.level==="low";
        this.decision="perfect guard";
        return {held:new Set(this.perfectLow?["guard","down"]:["guard"]),pressed:new Set(["guard"])};
      }
      return null;
    }

    standardIntent(match,index=1) {
      const intent=this.choose(match,index);
      if(match.enabled("domain") && this.balance && intent.pressed.has("super") && !this.allowsDomain(match.players[1-index])) {
        intent.pressed.delete("super");intent.held.delete("super");
      }
      if(!match.enabled('ai') || match.phase!=='fight') return intent;
      const me=match.players[index], foe=match.players[1-index], now=match.now;
      const gap=Math.abs(foe.x-me.x);
      const facing=Math.sign(foe.x-me.x)||me.facing;
      const near=gap<=Math.min(ranges[me.id],Fight.moves[me.id+'1'].range)-9 && Math.abs(me.y-foe.y)<68;
      const ready=!match.incapacitated(me)&&!me.action&&!me.blockstun;
      this.decision=[...intent.pressed,...intent.held].join(', ')||'wait';
      this.rejection=!ready ? 'action or recovery' : '';
      if(!ready) {this.wasStunned=me.stun>0||this.wasStunned;return intent;}
      if(this.wasStunned) {
        this.wasStunned=false;
        this.counterAt=this.random()<.65 ? now+.30+this.random()*.30 : Infinity;
      }
      const repeat=foe.guardRead;
      if(Fight.CONFIG.features.kanpo&&repeat?.count>=2&&repeat.until>now&&repeat.move.startsWith(me.id)&&near) {
        this.decision='vary attack';this.lastAttackDecision=now;
        return gap<55&&foe.guarding ? {held:new Set(),pressed:new Set(['grab'])} :
          {held:new Set(/Low$|DirDown$/.test(repeat.move)?[]:['down']),pressed:new Set(['attack'])};
      }
      const validSkill=!me.y&&(match.enabled("skillV2")?match.skillReady(me,Fight.CONFIG.skills.neutral[me.id]):
        me.meter>=Fight.CONFIG.skill.cost&&now>=me.abilityAt);
      if(intent.pressed.has('skill')&&!validSkill) {
        intent.pressed.delete('skill');
        intent.held.delete('skill');
        this.rejection='skill CE or cooldown';
      }
      if(intent.pressed.has('super')&&(me.domainUsed||me.meter<(me.domainCost??100)||me.y||!this.allowsDomain(foe))) {
        intent.pressed.delete('super');intent.held.delete('super');this.rejection='domain unavailable';
      }
      if(intent.held.has('guard')||intent.held.has('ce')||intent.pressed.has('ce'))return intent;
      if(!near) {
        if(intent.pressed.has('attack'))intent.pressed.delete('attack');
        if(!intent.pressed.size || intent.pressed.has('skill')){
          intent.held.delete('left');intent.held.delete('right');
          intent.held.add(facing<0?'left':'right');this.decision='approach';
        }
        return intent;
      }
      if(me.y&&me.facing!==facing) return {held:new Set(),pressed:new Set()};
      if(now<(this.fallbackAt??0)) return intent;
      this.fallbackAt=now+.10;
      const action=foe.action;
      const threatens=action?.damage&&action.phase==='startup'&&Math.abs(me.y-foe.y)<70&&
        match.inRange(foe.x,foe.y,action.facing,action,me);
      if(threatens && this.threat?.respond && now-this.threat.seen>=this.reaction*this.tuning.reaction*this.reactionScale) {
        this.decision='defend';
        return {held:new Set(action.level==='low'?['guard','down']:['guard']),pressed:new Set()};
      }
      if(intent.pressed.has('super')) return intent;
      const repeated=this.history.slice(-4);
      if(near&&me.y===0&&action?.damage&&action.phase==="startup"&&
        repeated.length===4&&repeated.every(kind=>kind==="strike")&&
        now>=(this.rhythmGuardAt??0)&&this.random()<(this.personality==="careful"?.7:.45)*(this.balance?.guard??1)){
        this.rhythmGuardAt=now+.55;
        this.guardUntil=now+.18;
        this.crouch=action.level==="low";
        this.decision="defend repeated strike";
        return {held:new Set(this.crouch?["guard","down"]:["guard"]),pressed:new Set()};
      }
      const punish=(action?.phase==='recovery'&&!action.connected&&this.random()<.70)||now>=(this.counterAt??Infinity);
      const due=now-(this.lastAttackDecision??-Infinity)>=(this.difficulty==='hard'?.55:this.normal?.9:1.1);
      if(punish || due || intent.pressed.has('attack')||intent.pressed.has('grab')||intent.pressed.has('skill')) {
        this.counterAt=Infinity;
        this.lastAttackDecision=now;
        this.decision=punish?'counter':'attack';
        if(punish||due) return {held:new Set(),pressed:new Set(['attack'])};
      }
      return intent;
    }

    choose(match,index=1) {
      const held=new Set(), pressed=new Set();
      const input={held,pressed};
      if(match.phase!=='fight') return input;
      const me=match.players[index], opponent=match.players[1-index];
      const now=match.now, gap=Math.abs(opponent.x-me.x);
      if(this.player!==me) {
        this.player=me;
        this.seed=(this.seed+Math.imul(index+1,0x9e3779b9)+Math.imul(match.round,0x85ebca6b))>>>0;
        this.nextDecision=now+.15;
        this.guardUntil=0;
        this.direction=null;
        this.crouch=false;
        this.threat=null;
        this.flash=null;
      }
      const forward=opponent.x<me.x?'left':'right', backward=forward==='left'?'right':'left';
      const missile=match.projectiles.find(p=>p.owner!==index&&p.y+p.radius>=me.y&&
        (me.x-p.x)*p.facing>=-p.radius&&Math.abs(p.x-me.x)<210);
      const startup=opponent.action;
      const incoming=startup?.phase==='startup'&&startup.damage&&!startup.line&&
        (me.x-opponent.x)*startup.facing>=-16&&
        (gap<startup.range+26||startup.projectile==='beam');
      const line=match.pending.find(entry=>entry.type==='line'&&entry.source===opponent&&
        match.lineHits(entry.line,me));
      const summon=opponent.status.summon;
      const summonAttack=summon?.action;
      const allyThreat=summonAttack?.phase==='startup'&&
        match.inRange(summon.x,0,summonAttack.facing,summonAttack,me);
      const source=missile||line||(allyThreat?summonAttack:null)||(incoming?startup:null);
      if(source!==(this.threat?.source||null)) {
        this.threat=source?{source,seen:now,respond:this.random()<this.chance((this.normal?.84:.36)*(this.balance?.guard??1)+this.tuning.guard)}:null;
      }
      const ai=match.enabled('ai')&&Fight.CONFIG.ai;
      if(ai&&this.reaction==null) {
        this.personality??=['aggressive','careful','punish'][Math.floor(Math.random()*3)];
        this.reaction=ai.reactionMin+(ai.reactionMax-ai.reactionMin)*this.random();
      }
      if(ai&&opponent.action&&this.observed!==opponent.action) {
        this.observed=opponent.action;
        this.history.push(opponent.y?'jump':opponent.action.inputKey==='skill'?'skill':'strike');
        if(this.history.length>ai.history)this.history.shift();
      }
      const reaction=(ai?this.reaction:this.normal?.075:.22)*this.tuning.reaction*this.reactionScale;
      if(this.threat?.respond&&!me.action&&now-this.threat.seen>=reaction) {
        if(source.grab) {
          if(!this.threat.jumped&&!me.y) pressed.add('up');
          this.threat.jumped=true;
        } else {
          this.guardUntil=now+(this.normal?.13:.21);
          this.crouch=(source.move||source).level==='low';
        }
      }
      if(match.clutch?.target===me) {
        if(this.clutch!==match.clutch) {
          this.clutch=match.clutch;
          this.techAt=now+(this.normal?.06:.10);
          this.tech=this.random()<(match.enabled("guardSystem")?Fight.CONFIG.guard.aiTech[this.difficulty]:this.normal?.62:.23);
        }
        if(this.tech&&now>=this.techAt) {
          pressed.add('grab');
          this.tech=false;
        }
        return input;
      }
      if(Fight.CONFIG.features.kanpo&&this.normal&&me.readSuccessUntil>now&&!me.action&&!me.blockstun&&gap<ranges[me.id]){
        this.guardUntil=0;
        pressed.add('attack');
        return input;
      }
      if(now<this.guardUntil&&!pressed.size) {
        held.add('guard');
        if(this.crouch) held.add('down');
      }
      const black=me.status.blackFlash;
      if(black!==(this.flash?.window||null)) {
        this.flash=black?{window:black,pressAt:this.random()<(this.balance?.flash??(ai?ai.flash:this.normal?.63:.14))?
          Math.max(black.opens+.015,(me.lastAttackAt??-Infinity)+(ai?Fight.CONFIG.blackFlash.gap:0),now):Infinity}:null;
      }
      if(this.flash&&now>=this.flash.pressAt&&now<=black.closes&&!black.checked) {
        this.flash.pressAt=Infinity;
        pressed.add(black.key);
      }
      if(held.has('guard')) return input;
      if(ai&&!match.incapacitated(me)&&!me.action&&!me.blockstun) {
        const safe=gap>ai.healDistance||opponent.stun>0;
        if(match.enabled("reverse")&&this.ceUntil>now) {held.add('ce');return input;}
        if(match.enabled("reverse")&&!me.reverseUsed&&me.hp<me.maxHP*.60&&me.meter>=Fight.CONFIG.reverse.minCE&&safe) {
          this.ceUntil=now+Fight.CONFIG.input.tapMax+.05;held.add('ce');return input;
        }
        if(me.hp>me.maxHP*.72&&me.meter<45&&safe&&now>=(me.gambleAt??0)&&now>=this.nextDecision&&this.random()<.2) {
          pressed.add('ce');this.nextDecision=now+.28;return input;
        }
        if(!me.domainUsed&&me.meter>=(me.domainCost??100)&&gap<260&&this.allowsDomain(opponent)) {pressed.add('super');return input;}
        const jumps=this.history.filter(kind=>kind==='jump').length;
        if(jumps>this.history.length*ai.jumpRatio&&opponent.y>65&&gap<120) {pressed.add('up');return input;}
        
      }
      if(match.relic) {
        const ball=match.relic;
        const facing=forward==='left'?-1:1;
        const ballGap=ball.x-me.x;
        const linedUp=ballGap<=0&&ballGap>-103;
        const ready=!me.action&&!me.blockstun&&!match.incapacitated(me);
        if(ready&&now>=this.nextDecision) {
          this.nextDecision=now+.17;
          if(!me.y&&facing<0&&ball.y<43&&Math.abs(ballGap)>140&&
            gap>100&&me.energy>=22&&now>=me.abilityAt&&this.random()<.42) {
            held.add('down');
            pressed.add('skill');
          } else if(linedUp&&ball.y-me.y>72&&!me.y) {
            pressed.add('up');
          } else if((linedUp&&Math.abs(ball.y-me.y)<73)||gap<74) {
            held.add(linedUp?'left':forward);
            pressed.add('attack');
          }
        }
        const position=ball.x+48;
        if(!pressed.size&&!linedUp&&Math.abs(position-me.x)>15) held.add(position<me.x?'left':'right');
        return input;
      }
      if(!pressed.size&&now>=this.nextDecision) {
        const rate=this.random(), range=(ranges[me.id]||80)+(ai&&this.personality==="careful"?30:0);
        this.nextDecision=now+(this.normal?.15+this.random()*.21:.27+this.random()*.32)/(this.tuning.frequency*(this.normalBalance?.85:1)*(this.balance?.frequency??1));
        this.direction=gap>range-14?forward:null;
        this.crouch=false;
        if(!me.action&&this.allowsDomain(opponent)&&((me.meter>=100&&rate<.55)||(me.status.fieldPulses===2&&gap<410&&rate<.78))) {
          pressed.add('super');
        } else if(me.status.summon?.charges && !me.status.summon.action &&
          now>=me.status.summon.readyAt && Math.abs(me.status.summon.x-opponent.x)<100 &&
          match.throwable(opponent) && rate<(this.normal?.25:.09)) {
          this.direction=null;
          pressed.add('super');
          pressed.add('skill');
        } else if(!match.enabled("jumpV2")&&!me.action&&!me.y&&opponent.y>18&&opponent.y<145&&gap<range+5&&rate<(this.normal?.63:.32)) {
          this.direction=backward;
          pressed.add('skill');
        } else if(!me.action&&!me.y&&gap<=60&&opponent.guarding&&rate<(this.normal?.58:.28)) {
          this.direction=null;
          pressed.add('grab');
        } else if(!me.action&&me.y>22&&gap<range&&rate<(this.normal?.70:.36)) {
          this.crouch=true;
          pressed.add('attack');
        } else if(me.id==='shear'&&gap>125&&me.energy>=20&&rate<.53) {
          pressed.add('skill'); this.crouch=rate<.28; this.direction=null;
        } else if(me.id==='prism'&&gap>range&&gap<550&&me.energy>=18&&rate<.40) {
          pressed.add('skill'); this.direction=null; this.crouch=gap>220||rate<.16;
        } else if(me.id==='edge'&&gap>range+20&&gap<411&&me.energy>=16&&rate<.31) {
          pressed.add('skill'); this.direction=null; this.crouch=true;
        } else if(gap>range+40&&me.energy>=16&&rate<.22) {
          pressed.add('dash');
        } else if(gap<range+25) {
          if(me.id==='shear'&&gap<85&&opponent.action?.phase==='recovery'&&me.energy>=19&&rate<.35){
            this.direction=forward;pressed.add('skill');
          } else if(me.id==='prism'&&rate<.12&&me.energy>=18) pressed.add('skill');
          else if(me.id==='edge'&&rate<.16&&me.energy>=18) pressed.add('skill');
          else if(me.id==='pulse'&&rate<.32&&me.energy>=20) { pressed.add('skill'); this.crouch=rate<.12; }
          else if(rate<.86) { pressed.add('attack'); this.crouch=rate>.73; }
          else if(gap<45&&rate>.93) this.direction=backward;
          else pressed.add('up');
        }
      }
      if(this.direction) held.add(this.direction);
      if(this.crouch) held.add('down');
      for(const action of pressed) held.add(action);
      return input;
    }
  }

  globalThis.CPU=CPU;
})();
