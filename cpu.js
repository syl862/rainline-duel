(() => {
  'use strict';
  const ranges={prism:82,shear:89,edge:117,pulse:77};

  class CPU {
    constructor(difficulty='normal') {
      this.normal=difficulty==='normal';
      this.seed=this.normal?8671:4951;
      this.player=null;
      this.nextDecision=0;
      this.guardUntil=0;
      this.direction=null;
      this.crouch=false;
      this.threat=null;
      this.flash=null;
    }

    random() {
      this.seed=(1664525*this.seed+1013904223)>>>0;
      return this.seed/4294967296;
    }

    read(match,index=1) {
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
        this.threat=source?{source,seen:now,respond:this.random()<(this.normal?.84:.36)}:null;
      }
      const reaction=this.normal?.075:.22;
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
          this.tech=this.random()<(this.normal?.62:.23);
        }
        if(this.tech&&now>=this.techAt) {
          pressed.add('grab');
          this.tech=false;
        }
        return input;
      }
      if(now<this.guardUntil&&!pressed.size) {
        held.add('guard');
        if(this.crouch) held.add('down');
      }
      const black=me.status.blackFlash;
      if(black!==(this.flash?.window||null)) {
        this.flash=black?{window:black,pressAt:this.random()<(this.normal?.63:.14)?
          black.opens+.015+this.random()*.031:Infinity}:null;
      }
      if(this.flash&&now>=this.flash.pressAt&&now<=black.closes&&!black.checked) {
        this.flash.pressAt=Infinity;
        pressed.add(black.key);
      }
      if(held.has('guard')) return input;
      if(!pressed.size&&now>=this.nextDecision) {
        const rate=this.random(), range=ranges[me.id]||80;
        this.nextDecision=now+(this.normal?.15+this.random()*.21:.27+this.random()*.32);
        this.direction=gap>range-14?forward:null;
        this.crouch=false;
        if(me.meter>=100&&(!me.action)&&rate<.55) {
          pressed.add('super');
        } else if(me.id==='edge'&&me.status.summon&&rate<.30) {
          const partner=me.status.summon;
          const reach=Math.abs(partner.x-opponent.x);
          if(reach>184&&gap<145) {
            this.direction=backward;
            pressed.add('assist');
          } else if(partner.charges&&!partner.action&&now>=partner.readyAt-.20&&reach<=184&&opponent.y<=146) {
            this.crouch=reach<=101&&match.throwable(opponent)&&rate<.13;
            this.direction=null;
            pressed.add('assist');
          }
        } else if(!me.action&&!me.y&&opponent.y>18&&opponent.y<145&&gap<range+5&&rate<(this.normal?.63:.32)) {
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
        } else if(me.id==='prism'&&gap>range&&gap<365&&me.energy>=18&&rate<.40) {
          pressed.add('skill'); this.direction=null;
        } else if(gap>range+40&&me.energy>=16&&rate<.22) {
          pressed.add('dash');
        } else if(gap<range+25) {
          if(me.id==='prism'&&rate<.12&&me.energy>=18) pressed.add('skill');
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
