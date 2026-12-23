/* Age of Dynasties: standalone formation simulation. No campaign dependencies. */
(function(host){
'use strict';
const Duels=host.BattleDuels||(typeof module!=='undefined'&&module.exports?require('./battle-duels.js'):null);
const Sound=host.BattleSoundEvents||(typeof require==='function'&&require('./battle-sound-events.js'));
const Atmos=host.BattleAtmosphere||(typeof require==='function'&&require('./battle-atmosphere.js'));
const Reactions=host.BattleReactions||(typeof require==='function'&&require('./battle-reactions.js'));
const Move=host.BattleMovement||(typeof module!=='undefined'&&module.exports?require('./battle-movement.js'):null);
const Tactics=host.BattleTactics||(typeof module!=='undefined'&&module.exports?require('./battle-tactics.js'):null);
const Tempo=host.BattleTempo||(typeof module!=='undefined'&&module.exports?require('./battle-tempo.js'):null);
const EngagementPlanner=host.BattleEngagement||(typeof module!=='undefined'&&module.exports?require('./engagement.js'):null);
const CombatVisuals=host.BattleCombatVisuals||(typeof module!=='undefined'&&module.exports?require('./combat-visuals.js'):null);
const MountedController=host.BattleCavalry||(typeof module!=='undefined'&&module.exports?require('./cavalry.js'):null);
const FACTIONS = ['goguryeo','baekje','silla','gaya','xianbei'];
const DIRECTIONS = ['e','se','s','sw','w','nw','n','ne'];
const PHASES = ['deploy','advance','clash','pursuit','ended'];
const SPEED = {light:65,sword:56,spear:48,archer:58,heavy:40,lightcav:116,armored:94,cataphract:88,elite:56};
const CAV = new Set(['lightcav','armored','cataphract']);
const WEIGHT = [16,20,13,16,10,9,7,9];
const ROLES = ['light','spear','sword','archer','heavy','lightcav','armored','elite'];
const LANES = [558,649,743,641,843,459,950,746];
const FIELDS = [598,630,649,510,630,555,550,445];
const clamp = (x,l,h)=>Math.max(l,Math.min(h,x));
const phaseDir = (dx,dy)=>DIRECTIONS[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8];
const active = f=>f.alive>0&&!f.routed;
function random(seed){
  let s=(+seed>>>0)||227336;
  const rng=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296};
  rng.state=()=>s>>>0;rng.restore=n=>{s=n|0;};return rng;
}
function curve(p,t){
  const k=1-t, a=k*k*k,b=3*k*k*t,c=3*k*t*t,d=t*t*t;
  const x=p[0][0]*a+p[1][0]*b+p[2][0]*c+p[3][0]*d;
  const y=p[0][1]*a+p[1][1]*b+p[2][1]*c+p[3][1]*d;
  const dx=(p[1][0]-p[0][0])*k*k+2*(p[2][0]-p[1][0])*k*t+(p[3][0]-p[2][0])*t*t;
  const dy=(p[1][1]-p[0][1])*k*k+2*(p[2][1]-p[1][1])*k*t+(p[3][1]-p[2][1])*t*t;
  return {x,y,heading:Math.atan2(dy,dx)};
}
function summarizeSlots(f){
  for(const u of f.units){u.x=f.x+u.offsetX*f.face;u.y=f.y+u.offsetY}
}
class BattleSim{
  constructor(options={}){
    this.width=2400;this.height=1400;
    this.nativeRosters=options.rosters?JSON.parse(JSON.stringify(options.rosters)):null;
    this.sideCounts=this.nativeRosters?this.nativeRosters.map(rows=>rows.reduce((n,r)=>n+r.count,0)):null;
    this.count=this.sideCounts?Math.max(...this.sideCounts):[200,500,1000].includes(+options.count)?+options.count:200;
    this.factions=[FACTIONS.includes(options.left)?options.left:'goguryeo',FACTIONS.includes(options.right)?options.right:'baekje'];
    this.seed=options.seed??123;
    this.rng=random(this.seed);this.visualRng=random(this.seed^0x82b3ebf2);
    this.time=0;this.tick=0;this.acc=0;
    this.pendingDamage=[];this.tacticLog=[];this.turns=new Tempo.TurnWindow(this.count,options.turnSeconds);
    this.formations=[];this.effects=[];this.events=[];this.actors=[];
    this.showContact=options.visualContact!==false;
    this.duelEnabled=this.showContact&&options.individualCombat!==false;Duels.init(this);Reactions.init(this);
    this.engagementPlanner=this.showContact&&EngagementPlanner?new EngagementPlanner(this.count*2):null;
    this.mounted=this.showContact&&MountedController?new MountedController():null;
    this.gridHeads=new Int32Array(64*40);
    this.gridNext=new Int32Array(this.count*2);
    this.spacingHeads=new Int32Array(160*96);
    this.spacingNext=new Int32Array(this.count*2);
    this.phase=PHASES[0];this.ended=false;this.winner=null;this.pursuitAt=-1;
    this.total={arrows:0,cavalryCharges:0,melees:0,routes:0,reserveReleases:0,casualties:0};
    this.terrain=typeof options.terrainAt==='function'?options.terrainAt:null;
    for(let side=0;side<2;side++){
      const faction=this.factions[side], face=side===0?1:-1;
      let distributed=0;
      const entries=this.nativeRosters?this.nativeRosters[side]:ROLES.map(role=>({role}));
      entries.forEach((spec,k)=>{
        const baseRole=spec.role, slot=k%8;
        const exact=this.nativeRosters?spec.count:k===7?this.count-distributed:Math.floor(this.count*WEIGHT[k]/100);
        distributed+=exact;
        const role=!this.nativeRosters&&baseRole==='armored'&&faction==='goguryeo'?'cataphract':baseRole;
        const cavalry=CAV.has(role), sideOffset=side===0?-10:11;
        const x=1200+face*(FIELDS[slot]-1200), y=LANES[slot]+sideOffset+(k>=5&&k<=6?face*19:0);
        const cols=Math.min(cavalry?13:14,Math.ceil(Math.sqrt(exact*(cavalry?1.55:1.75))));
        const rows=Math.ceil(exact/cols);
        const spacingX=cavalry?34:18, spacingY=cavalry?10:7.6;
        const f={id:this.formations.length,side,faction,role,x,y,lane:LANES[slot]+sideOffset,initial:exact,alive:exact,morale:.80+this.rng()*.16,state:'idle',dir:face===1?'e':'w',cols,rows,spacingX,spacingY,face,units:[],cavalry,routed:false,localEngaged:0,visualClose:false,visualFront:0,visualColumns:new Int16Array(cols),hold:this.nativeRosters?spec.hold===true:k===7,clock:.7+this.rng()*.9,carry:0,target:null,deathCursor:0,stagger:0,engagement:0,physicalSpeed:0,spentCharge:false};
        if(this.nativeRosters)Object.assign(f,{campaignUnitId:spec.unitId,campaignPower:spec.power,campaignDefense:spec.defense,nativeRanged:spec.ranged,nativeRange:spec.range,commanderProfile:spec.commanderProfile});
        Tempo.initFormation(this,f);
        if(this.nativeRosters){f.morale=spec.morale;f.tempo.period*=spec.cadence;f.reserveDelay=spec.reserveDelay;}
        // Presentation only: 42–52% of line infantry in rear packets, not independent stragglers.
        const wingFraction=role==='light'||role==='heavy'?.52:role==='spear'||role==='sword'?.40:role==='elite'?.28:0;
        const wingBudget=Math.round(exact*wingFraction);
        f.order=Array.from({length:exact},(_,i)=>i);
        for(let i=exact-1;i>0;i--){const j=Math.floor(this.rng()*(i+1));[f.order[i],f.order[j]]=[f.order[j],f.order[i]]}
        const scatterRank=new Int32Array(exact);
        f.order.forEach((unitIndex,i)=>scatterRank[unitIndex]=i);
        for(let i=0;i<exact;i++){
          const r=Math.floor(i/cols), c=i%cols, length=Math.min(cols,exact-r*cols);
          const u={id:this.actors.length,x,y,offsetX:((rows-1)/2-r)*spacingX+(this.visualRng()-.5)*5,offsetY:(c-(length-1)/2)*spacingY+(this.visualRng()-.5)*3,phase:this.visualRng()*3.7,stagger:this.visualRng(),state:'idle',dir:f.dir,dead:false,dying:false,age:0,stateAge:0,rank:r,visualRank:r,column:c,scatterRank:scatterRank[i],side,formation:f.id,engaged:false,nearEnemy:-1,nearAlly:-1,deathPosition:null,deathWasEngaged:false,hitUntil:0,visualHit:null,visualDeath:null,visualStrike:null,visualBlock:null,duel:null,duelSequence:0,duelReadyAt:0,duelContact:false,hp:1,shotStart:null,shotUntil:null,contactPlan:null,tacticalX:null,tacticalY:null,tacticalRank:null,weapon:role==='archer'||role==='lightcav'&&faction==='xianbei'?'bow':null,reform:null,moveVX:0,moveVY:0,meleeNext:null,meleeLast:null,meleeStart:null,meleeDuration:null,meleeCycle:0,weight:0,flank:0,flankSign:0,flankLane:0,flankDepth:0,flankTarget:-1};
          if(wingBudget&&i>=exact-wingBudget){
            const sign=role==='light'||role==='spear'?-1:1;
            const pos=i-(exact-wingBudget);
            const laneCols=Math.max(2,Math.min(7,Math.ceil(Math.sqrt(wingBudget))));
            u.wingPlan={
              sign, col:pos%laneCols, row:Math.floor(pos/laneCols),
              delay:.17*Math.floor(pos/laneCols)+u.stagger*.24
            };
          }
          if(this.nativeRosters){u.nativeAmmo=spec.ammo;u.campaignUnitId=spec.unitId;}
          f.units.push(u);this.actors.push(u);
        }
        summarizeSlots(f);this.formations.push(f);
      });
    }
  }
  emit(type,x,y,extra={}){
    if(this.effects.length>=256)return;
    this.effects.push({type,x,y,tx:x,ty:y,age:0,life:1,...extra});
  }
  event(type,formation,target){
    this.events.push({time:this.time,type,formation:formation?.id,target:target?.id});
    Sound.formation(this,type,formation);
    if(this.events.length>80)this.events.shift();
  }
  _damage(f,power,kind){
    if(!f.alive||power<=0)return;
    f.carry+=power;
    let n=Math.min(f.alive,Math.floor(f.carry));f.carry-=n;
    if(!n)return;
    f.alive-=n;this.total.casualties+=n;
    f.morale=clamp(f.morale-n/f.initial*.68,0,1);
    const melee=kind==='melee';
    // Visual victim selection cannot influence casualty totals or use gameplay RNG.
    const candidates=f.units.filter(u=>!u.dead&&!u.dying);
    for(const u of candidates){
      const frac=u.scatterRank/f.initial;
      u.weight=melee ? (u.engaged?0:8)+u.visualRank*.85+frac*2.7 : frac;
    }
    candidates.sort((a,b)=>a.weight-b.weight);
    const seed=this.visualRng;
    for(let i=0;i<n;i++){
      const u=candidates[i];
      u.deathWasEngaged=u.engaged;
      const near=this.actors[u.nearEnemy];
      const source=melee&&near&&near.side!==u.side&&!near.dead&&!near.dying&&Math.hypot(near.x-u.x,near.y-u.y)<38?near:null;
      CombatVisuals?.strike(this,source,u,kind,true);
      u.deathPosition=[u.x,u.y];
      u.dying=true;u.hitUntil=.11+u.stagger*.13;
      u.age=0;u.state='hit';u.stateAge=0;u.engaged=false;
    }
    // A few of the nearest surviving people recoil; back ranks do not react in lockstep.
    if(melee)for(let i=n;i<Math.min(n+3,candidates.length);i++){
      const u=candidates[i];
      if(u.engaged&&seed()<.53){
        u.hitUntil=.13+seed()*.08;CombatVisuals?.strike(this,this.actors[u.nearEnemy],u,'melee');
      }
    }
  }
  _target(f){
    let best=null, weight=Infinity;
    for(const g of this.formations){
      if(f.side===g.side||!g.alive||g.hold)continue;
      if(g.routed&&this.phase!=='pursuit')continue;
      const dx=f.x-g.x,dy=f.y-g.y;
      const value=Math.hypot(dx,dy*(f.cavalry?.72:1.23))+(g.routed?200:0)+(f.role==='archer'&&g.cavalry?48:0)+Math.abs(f.lane-g.lane)*.38-(g.id===f.target?12:0);
      if(value<weight){best=g;weight=value;}
    }
    return best;
  }
  _environment(x,y){
    if(this.terrain){
      const v=this.terrain(x,y);
      return Number.isFinite(v)?clamp(v,.25,1.3):1;
    }
    if(x<350)return .79;
    if(y>990&&x>1535)return .86;
    if(y<495&&(x>1450||x<750))return .90;
    return 1;
  }
  _motion(f,dx,dy,speed,h){
    const len=Math.hypot(dx,dy);
    if(len<.1){f.physicalSpeed=0;return;}
    const s=speed*this._environment(f.x,f.y)*(f.tempo?.motion||.92)*Tactics.speed(f)*Move.centerScale(f);
    const d=Math.min(len,s*h);
    f.x=clamp(f.x+dx/len*d,155,2245);
    f.y=clamp(f.y+dy/len*d,390,1030);
    f.dir=phaseDir(dx,dy);
    f.physicalSpeed=s;
  }
  _fixed(h){
    if(!this.ended)this.time+=h;
    this.tick++;
    for(let i=this.effects.length-1;i>=0;i--){
      const e=this.effects[i];e.age+=h;
      if(e.age>=e.life){this.effects[i]=this.effects[this.effects.length-1];this.effects.pop()}
    }
    if(this.ended){this._updateActors(h);return;}
    Tempo.resolveDamage(this);
    if(this.phase==='deploy'&&this.time>=1.8)this.phase='advance';
    if(this.tick%15===0)Tactics.update(this);
    const targets=this.formations.map(f=>this._target(f));
    const hits=[];
    for(const f of this.formations){
      f.physicalSpeed=0;
      const g=targets[f.id];f.target=g?.id??null;
      if(!f.alive)continue;
      f.stagger-=h;
      const alliedGone=this.formations.some(q=>q.side===f.side&&q.routed&&Math.abs(q.lane-f.lane)<150);
      if(!f.routed&&(f.morale<.29||f.alive/f.initial<.25)){
        f.routed=true;f.hold=false;f.state='retreat';
        this.total.routes++;this.event('route',f,g);
      }
      if(f.routed&&this.duelEnabled)Reactions.reformFormation(this,f,h);
      if(f.routed){
        f.state='retreat';
        this._motion(f,-f.face*650,(f.lane-f.y)*1.8,SPEED[f.role]*1.18,h);
        if(f.physicalSpeed&&this.visualRng()<.06)this.emit('dust',f.x,f.y,{life:.55});
        continue;
      }
      if(f.hold&&(this.time>=(f.reserveDelay??28)+f.tempo.initial*9||(this.time>=12&&alliedGone))){
        f.hold=false;this.total.reserveReleases++;this.event('reserve',f,g);
      }
      if(f.hold||this.phase==='deploy'||!g){f.state='idle';continue;}
      const dx=g.x-f.x,dy=g.y-f.y;
      const distance=Math.hypot(dx,dy);
      const touch=22+(Tactics.front(this,f)+Tactics.front(this,g))*.80;
      const ranged=Duels.rangedRole(f);
      const reach=ranged?360:touch;
      const flankTarget=this.formations[f.tactic?.target];
      const waypoint=Tactics.flankWaypoint(this,f,flankTarget);
      if(waypoint&&!g.routed&&this.phase!=='pursuit'){
        f.state='march';this._motion(f,waypoint.dx,waypoint.dy,SPEED[f.role]*.90,h);
        f.fatigue=clamp(f.fatigue+h*.0015,0,1);
        continue;
      }
      if(g.routed){
        f.state='run';
        if(distance>touch)this._motion(f,dx,dy,SPEED[f.role]*1.18,h);
        if(distance<touch+20)f.clock-=h;
        if(distance<touch+20&&f.clock<=0){
          if(!this.duelEnabled)hits.push([g,(.40+this.rng()*.42)*f.alive*.013*Tempo.sizeFactor(this.count),'melee',f]);f.clock=Tempo.interval(this,f);
          f.state='attack';
        }
      } else if(distance>reach){
        if(f.cavalry&&distance<285&&distance>touch&&!f.spentCharge){
          if(f.state!=='charge'){
            this.total.cavalryCharges++;this.event('charge',f,g);
          }
          f.state='charge';this._motion(f,dx,dy*.92,SPEED[f.role]*1.38,h);
          if(this.visualRng()<.45)this.emit('dust',f.x-f.face*20,f.y+(this.visualRng()-.5)*36,{life:1});
        }else{
          f.state=f.cavalry?'run':'march';
          const followY=distance>220 ? (f.lane-f.y)*.65+dy*.39 : dy;
          this._motion(f,dx,followY,SPEED[f.role],h);
          if(this.visualRng()<.09)this.emit('footprint',f.x-f.face*24,f.y+(this.visualRng()-.5)*35,{life:9});
        }
      }else{
        this.phase='clash';
        const near=ranged&&distance<95;
        f.dir=phaseDir(dx,dy);
        f.state=near||Tactics.anchored(f)||f.role==='spear'&&g.state==='charge'?'defend':'attack';
        if(f.firstContactAt===null)f.firstContactAt=this.time;
        f.clock-=h;
        f.fatigue=clamp(f.fatigue+h*(ranged?.0015:.0035),0,1);
        if(!ranged&&f.engagement++===0){this.total.melees++;this.event('melee',f,g);}
        if(f.clock<=0){
          f.clock=Tempo.interval(this,f,ranged&&!near);
          let attack=(.75+this.rng()*.53)*(ranged?.032:.029)*Tempo.sizeFactor(this.count)*(1-f.fatigue*.24);
          if(ranged&&near)attack*=.38;
          if(f.cavalry&&!f.spentCharge&&f.engagement===1){attack*=1.33;f.spentCharge=true;}
          if(f.role==='spear'&&g.cavalry)attack*=1.30;
          if(g.role==='heavy'||g.role==='cataphract')attack*=.85;
          if(g.state==='defend')attack*=.80;
          if(g.role==='archer'&&!ranged)attack*=1.23;
          attack*=.62+f.morale*.49;
          if(!this.duelEnabled)hits.push([g,f.alive*attack,ranged&&!near?'ranged':'melee',f]);
          g.stagger=.25;
          if(ranged&&!near&&this.duelEnabled){
            if(!(Duels.mountedArcher(f)&&this.mounted?.plans.has(f.id)))Duels.scheduleVolley(this,f,g);
          }else if(ranged&&!near){
            f.lastVolleyAt=this.time;
            this.total.arrows++;this.event('volley',f,g);
            const vr=this.visualRng;
            for(let i=0,n=Math.min(13,Math.ceil(f.alive/9));i<n;i++){
              this.emit('arrow',f.x+(vr()-.5)*53,f.y-14+(vr()-.5)*66,{tx:g.x+(vr()-.5)*64,ty:g.y+(vr()-.5)*77,life:.45+distance/570+vr()*.15,age:-vr()*1.20});
            }
          }
        }
        if(alliedGone)f.morale=clamp(f.morale-h*.0041,0,1);
        if(!ranged)f.morale=clamp(f.morale-h*(.00085+f.fatigue*.0005),0,1);
      }
    }
    for(const [f,dmg,kind,attacker] of hits)Tempo.scheduleDamage(this,f,dmg*Tactics.modifier(this,attacker,f,kind),kind,attacker);
    this._updateActors(h);
    if(this.duelEnabled){
      // Mounted archers shoot from their actual maneuver, not from stale formation center.
      for(const f of this.formations){
        if(!Duels.mountedArcher(f)||!f.alive||f.routed)continue;
        const plan=this.mounted?.plans.get(f.id);
        const g=this.formations[f.mountedTarget];
        if(!plan||!g||!g.alive||g.routed||!['wheel','engage'].includes(plan.phase))continue;
        f.mountedVolleyClock=(f.mountedVolleyClock??0)-h;
        if(f.mountedVolleyClock<=0)f.mountedVolleyClock=Duels.scheduleVolley(this,f,g)?Tempo.interval(this,f,true):.5;
      }
      Duels.step(this,h);
    }
    Atmos.movement(this);Sound.movement(this);
    const a=this.formations.some(f=>f.side===0&&active(f)),b=this.formations.some(f=>f.side===1&&active(f));
    if((!a||!b)&&this.pursuitAt<0){
      this.pursuitAt=this.time;
      this.phase='pursuit';
      this.winner=a&&!b?0:b&&!a?1:'draw';
      this.event('pursuit');
    }
    if(this.pursuitAt>=0){
      this.phase='pursuit';
      if(this.time-this.pursuitAt>=10){this.ended=true;this.phase='ended';this.event('ended');for(const f of this.formations)if(!f.routed&&f.alive)f.state='idle';}
    }
  }
  _localGrid(){
    this.gridHeads.fill(-1);
    const units=this.actors;
    for(const u of units){
      if(u.dead||u.dying)continue;
      const gx=clamp(Math.floor(u.x/40),0,63),gy=clamp(Math.floor(u.y/40),0,39);
      const idx=(gy<<6)+gx;
      this.gridNext[u.id]=this.gridHeads[idx];this.gridHeads[idx]=u.id;
    }
    for(const f of this.formations){
      const opposed=this.formations[f.target];
      const estimate=Tactics.front(this,f)+(opposed?Tactics.front(this,opposed):0);
      f.visualClose=!!(this.showContact&&this.phase!=='deploy'&&opposed&&f.alive&&!f.hold&&
        Math.abs(f.y-opposed.y)<190&&Math.abs(f.x-opposed.x)<estimate+65&&
        (f.role!=='archer'||Math.abs(f.x-opposed.x)<estimate+23));
      for(const u of f.units){
        u.nearEnemy=-1;u.nearAlly=-1;
        const mountedReach=f.mountedPhase==='charge';
        if((!f.visualClose&&!u.flank&&!mountedReach&&!f.routed&&!Reactions.active(u)&&f.role!=='archer')||u.dead||u.dying||(!f.routed&&!u.flank&&!mountedReach&&u.visualRank>4&&f.cavalry))continue;
        const gx=clamp(Math.floor(u.x/40),1,62),gy=clamp(Math.floor(u.y/40),1,38);
        let bEnemy=44*44,bAlly=8*8;
        for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
          for(let j=this.gridHeads[((gy+oy)<<6)+gx+ox];j!==-1;j=this.gridNext[j]){
            if(j===u.id)continue;
            const v=units[j],dx=v.x-u.x,dy=v.y-u.y;
            const d=dx*dx+dy*dy*(v.side===u.side?2.8:1.55);
            if(v.side===u.side){if(d<bAlly){u.nearAlly=j;bAlly=d;}}
            else if(d<bEnemy){u.nearEnemy=j;bEnemy=d;}
          }
        }
      }
    }
  }
  _rallyFoot(f,w,last,t,h){
    if(w.rallyX==null){w.rallyX=last[0];w.rallyY=last[1];}
    // Check nearby *visible* opponents, not a model center whose rank has turned or run away.
    // This bounded, amortized query is presentation only and never steers gameplay.
    let v=this.actors[w.pick];
    if(!v||v.dead||v.dying||this.formations[v.formation].routed||t>=(w.scanAt??0)){
      let nearest=null,best=Infinity;
      const ix=w.rallyX,iy=w.rallyY;
      for(const q of this.actors){
        if(q.side===f.side||q.dead||q.dying)continue;
        const owner=this.formations[q.formation];
        if(owner.routed||owner.hold||owner.cavalry)continue;
        const dx=q.x-ix,dy=q.y-iy;
        const dist=dx*dx+dy*dy*1.14;
        const archer=owner.role==='archer'?1450:0;
        const penalty=q.id===w.pick?-150:0;
        if(dist+archer+penalty<best){best=dist+archer+penalty;nearest=q;}
      }
      w.pick=nearest?.id;
      v=nearest;
      w.scanAt=t+.48+f.id*.011;
    }
    const toward=v||f;
    const dx=toward.x-w.rallyX,dy=toward.y-w.rallyY,d=Math.hypot(dx,dy);
    const hold=v?(w.hadContact?19:7):10;
    const step=Math.min(Math.max(0,d-hold),h*(v?51:41));
    if(step>0&&d>.1){w.rallyX+=dx/d*step;w.rallyY+=dy/d*step;}
    f.visualOrder=step>h*6?(v?'rejoin':'regroup'):'guard';
    return {x:w.rallyX,y:w.rallyY,heading:d>.6?Math.atan2(dy,dx):w.heading,rallying:true};
  }
  _footWing(f, target, t,h){
    if(f.routed||this.ended||f.hold||f.cavalry||this.phase==='pursuit'||!Tactics.flanks.has(f.tactic?.id)){
      if(f.footWing)f.footWing.cancelled=true;
      return null;
    }
    let w=f.footWing;
    if(!w){
      const offset=f.role==='light'||f.role==='heavy'?0:.4;
      if(!target||t<5.35+f.side*.75+offset||Math.abs(f.x-target.x)>740)return null;
      const crew=f.units.filter(u=>u.wingPlan&&!u.dead&&!u.dying);
      if(crew.length<3)return null;
      const fwd=f.face, sign=f.tactic?.id==='flankLeft'?-1:1;
      const startX=crew.reduce((n,u)=>n+u.x,0)/crew.length;
      const startY=crew.reduce((n,u)=>n+u.y,0)/crew.length;
      const outerY=clamp(target.y+sign*(Math.min(120,(target.cols*target.spacingY*.55))+57+offset*18),180,1220);
      const entryX=clamp(target.x+fwd*(Tactics.front(this,target)+75+offset*30),220,2180);
      const p0=[startX,startY],p1=[startX+fwd*106,outerY],p2=[entryX,outerY];
      const p3=[clamp(entryX+fwd*20,180,2220),clamp(target.y+sign*(39+offset*25),220,1180)];
      const legs=[
        [p0,[startX+fwd*38,startY],[p1[0]-fwd*41,outerY],p1],
        [p1,[p1[0]+fwd*52,outerY],[p2[0]-fwd*51,outerY],p2],
        [p2,[p2[0]+fwd*76,outerY],[p3[0]+fwd*27,p3[1]],p3]
      ];
      const first=2.3+Math.max(0,Math.abs(outerY-startY)-90)/130;
      const middle=Math.max(2.85,Math.abs(entryX-p1[0])/73);
      w={start:t,sign,outerY,legs,first,middle,last:2.8,target:target.id,heading:fwd>0?0:Math.PI};
      f.footWing=w;
      for(const u of crew){
        // Keep the rear group's relative ranks from its actual position when it peels away.
        u.footLong=(u.x-startX)*fwd;
        u.footSide=(u.y-startY)*fwd;
        u.wingLaunched=true;u.flankSign=sign;u.flankTarget=target.id;
        u.flankLane=outerY;u.wingOriginY=u.y;
      }
    }
    if(w.cancelled)return null;
    const age=t-w.start, stage=age<w.first?1:age<w.first+w.middle?2:3;
    const fraction=stage===1?age/w.first:stage===2?(age-w.first)/w.middle:(age-w.first-w.middle)/w.last;
    let pos=curve(w.legs[stage-1],clamp(fraction,0,1));
    if(stage===3&&fraction>=1){
      // Arrival no longer terminates motion. Realign to a nearby visible exchange instead.
      pos=this._rallyFoot(f,w,w.legs[2][3],t,h);
    }
    const change=Math.atan2(Math.sin(pos.heading-w.heading),Math.cos(pos.heading-w.heading));
    w.heading+=clamp(change,-.051,.051);
    return {...pos,stage,late:stage===3&&fraction>.82,cs:Math.cos(w.heading),sn:Math.sin(w.heading)};
  }
  _updateActors(h){
    const t=this.time;
    // The local contact pass is view-only, amortized at 10 Hz. Presentation never steers model formations.
    if(this.mounted)this.mounted.update(this,h);
    if(!this.ended&&this.tick%3===0&&this.showContact){
      this._localGrid();
      if(this.tick%6===0&&this.time>5)this.engagementPlanner?.update(this);
    }
    for(const f of this.formations){
      const {x,y,state,dir,face,units}=f;
      const mobile=f.physicalSpeed>0&&!this.ended;
      const routed=f.routed, throttle=mobile?(routed?5.8:state==='charge'?2.9:1.1):.45;
      const fighting=f.visualClose&&!routed&&!this.ended;
      const opponent=this.formations[f.target];
      let wingTarget=null;
      if(this.showContact&&t>=5.8&&!routed&&!f.hold&&f.alive&&['light','spear','sword','heavy'].includes(f.role)){
        let best=Infinity;
        for(const q of this.formations){
          if(q.side===f.side||!q.alive||q.routed||q.hold||q.cavalry||q.role==='archer')continue;
          const weight=Math.abs(q.y-f.y)*2.1+Math.abs(q.x-f.x)*.36;
          if(weight<best){best=weight;wingTarget=q;}
        }
      }
      f.visualOrder=null;
      const wing=this.showContact?this._footWing(f,wingTarget,t,h):null;
      let wingTouches=0;
      const fronts=(f.rows-1)*f.spacingX/2;
      if(f.visualFront!==fronts)f.visualFront=fronts;
      f.localEngaged=0;
      f.visualColumns.fill(0);
      for(const u of units){
        if(u.dead){u.age+=h;u.stateAge=u.age;continue;}
        if(u.dying){
          u.stateAge+=h;
          if(u.stateAge>=u.hitUntil){
            u.dying=false;u.dead=true;u.age=0;u.state='die';u.stateAge=0;
            Sound.record(this,'fall',u.x,u.y,f.cavalry?1.1:.7,u.id+this.tick);
            if(u.phase<.65)this.emit('droppedEquipment',u.x+3,u.y+1,{life:32});
            if(u.stagger<.18)this.emit('impact',u.x,u.y-7,{life:.26});
          }
          continue;
        }
        if(this.ended){u.engaged=false;u.stateAge=u.state==='idle'?u.stateAge+h:0;u.state='idle';continue;}
        const wingMove=!!(wing&&u.wingLaunched&&u.footLong!=null);
        const wasFlank=u.flank;
        u.flank=wingMove?wing.stage:0;
        if(wasFlank===2&&u.flank===3)u.wingTurnY=u.y;
        const rank=u.flank?u.rank:f.visualColumns[u.column]++;
        u.visualRank=rank;
        const scatter=routed?Math.min(31,u.phase*10):0;
        const wav=(u.stagger-.5)*throttle;
        const vacancy=Math.min(u.rank-rank,4)*(.85*f.spacingX);
        let tx=x+(u.offsetX+vacancy)*face+wav+(routed?face*scatter:0);
        let ty=y+u.offsetY+Math.sin(u.phase*2+t*(mobile?3:1.3))*throttle+(routed?(u.stagger-.5)*33:0);
        const flankMove=wingMove;
        const horse=this.mounted?.pose(f,u);
        if(flankMove){
          const width=wing.late?1.26:1.04;
          tx=wing.x+u.footLong*wing.cs-u.footSide*width*wing.sn;
          ty=wing.y+u.footLong*wing.sn+u.footSide*width*wing.cs;
        }
        if(horse){tx=horse.x;ty=horse.y;}
        let visibleDir=dir, next=this.ended?'idle':state;
        if(f.role==='archer'&&state==='attack'&&this.showContact){
          // Ready between actual volleys rather than looping draw/release on an unrelated timer.
          const shot=t-(f.lastVolleyAt??-100)-((u.phase*.63)%1.25);
          next=this.duelEnabled?(Number.isFinite(u.shotStart)&&t>=u.shotStart&&t<u.shotUntil?'attack':'defend'):shot>=0&&shot<.65+.22*u.stagger?'attack':'defend';
        }
        u.engaged=false;
        if(flankMove){
          const moving=Math.hypot(tx-u.x,ty-u.y)>3;
          visibleDir=moving?phaseDir(tx-u.x,ty-u.y):phaseDir(wing.cs,wing.sn);
          next=moving?'march':wing.rallying?'defend':'idle';
        }
        if(horse){
          next=horse.state;visibleDir=horse.dir;
          if(Duels.mountedArcher(f)&&Number.isFinite(u.shotStart)&&t>=u.shotStart&&t<u.shotUntil)next='attack';
          const v=this.actors[u.nearEnemy];
          if(!Duels.mountedArcher(f)&&f.mountedPhase==='charge'&&v&&!v.dead&&!v.dying&&(v.x-u.x)**2+1.35*(v.y-u.y)**2<32**2){
            u.engaged=true;f.localEngaged++;
          }
        }else if(fighting||flankMove){
          const intensity=Math.max(0,1-rank*.24);
          const laneWave=Math.sin(u.column*.89+t*.9+f.id*.47);
          if(!flankMove)tx+=face*intensity*(6+laneWave*7+u.stagger*8);
          if(!flankMove)ty+=intensity*(laneWave*5+Math.sin(t*2+u.phase*2)*2.8+(u.stagger-.5)*9);
          const v=this.actors[u.nearEnemy];
          const canClose=f.role!=='archer'||(v&&Math.abs(v.x-u.x)<32);
          if(v&&!v.dead&&!v.dying&&canClose){
            const dx=v.x-u.x,dy=v.y-u.y,dd=dx*dx+dy*dy*1.35;
            const reach=f.cavalry?34:f.role==='spear'?25:22;
            const ideal=f.cavalry?15:9;
            const stride=(t*(.86+(u.stagger*.38))+u.phase*1.84)%1;
            if(dd<(flankMove&&!wing.late?13:44)**2){
              const d=Math.sqrt(dd), swing=stride<.27?3.5:stride>.73?-1.6:0;
              const adjust=clamp((d-ideal)*.40+swing,-6,9);
              const sideSlip=dd<100?(u.column%2===0?1:-1)*3.1:0;
              if(d>.15){
                tx+=dx/d*adjust;
                ty+=dy/d*adjust+sideSlip;
              }else ty+=sideSlip;
              visibleDir=phaseDir(dx,dy||.01);
            }
            if(dd<(flankMove&&!wing.late?14:reach)**2){
              u.engaged=true;f.localEngaged++;if(flankMove)wingTouches++;
              next=stride<.45?'attack':stride<.79?'defend':'idle';
            }
          }
          const q=this.actors[u.nearAlly];
          if(q&&!q.dead&&!q.dying){
            const dx=u.x-q.x,dy=u.y-q.y,d=Math.sqrt(dx*dx+dy*dy);
            if(d>.15&&d<8){tx+=dx/d*(8-d)*.37;ty+=dy/d*(8-d)*.44;}
          }
          if(!flankMove&&!u.engaged&&f.role!=='archer'&&(state==='attack'||state==='defend'))next=rank<3?'march':'idle';
        }else if(!this.ended&&f.role!=='archer'&&(state==='attack'||state==='defend')){
          next=rank<2?'defend':'idle';
        }
        // Front-rank slots can be refilled and unoccupied flank slots can be reached.
        // Keep planned cavalry runs, archers and unreleased reserves intact.
        const plan=!Tactics.anchored(f)&&!horse&&(!flankMove||wing?.late||u.nearEnemy>=0)
          ?this.engagementPlanner?.steer(this,u,f):null;
        if(plan){
          if(u.engaged&&!plan.engaged)f.localEngaged=Math.max(0,f.localEngaged-1);
          else if(!u.engaged&&plan.engaged)f.localEngaged++;
          u.engaged=plan.engaged;
          if(plan.target>=0)u.nearEnemy=plan.target;
          tx=plan.tx;ty=plan.ty;next=plan.state;visibleDir=plan.dir;
          if(flankMove&&plan.engaged)wingTouches++;
        }
        const tactical=!routed?Tactics.slot(this,f,u,this.mounted?.plans?.get(f.id)?.pose):null;
        if(tactical){
          tx=tactical.x;ty=tactical.y;
          const moving=Math.hypot(tx-u.x,ty-u.y)>3.5;
          visibleDir=moving&&!Tactics.anchored(f)?phaseDir(tx-u.x,ty-u.y):phaseDir(tactical.dx,tactical.dy);
          if(Tactics.anchored(f)){
            const v=this.actors[u.nearEnemy];
            const gap=v&&!v.dead&&!v.dying?Math.hypot(v.x-u.x,(v.y-u.y)*1.15):Infinity;
            const canEngage=tactical.rank<2&&gap<(f.role==='spear'?23:17);
            if(u.engaged&&!canEngage)f.localEngaged=Math.max(0,f.localEngaged-1);
            else if(!u.engaged&&canEngage)f.localEngaged++;
            u.engaged=canEngage;
            next=canEngage?'defend':moving?'march':'defend';
          }else if(f.tactic.id==='loose'){
            if(u.engaged)f.localEngaged=Math.max(0,f.localEngaged-1);
            u.engaged=false;
            if(moving&&next!=='attack')next='march';
          }else if(f.tactic.id==='wedge'&&horse)next=horse.state;
        }
        if(f.role==='archer'){
          const enemy=this.actors[u.nearEnemy];
          const valid=enemy&&!enemy.dead&&!enemy.dying&&enemy.side!==u.side;
          const dx=valid?enemy.x-u.x:0,dy=valid?enemy.y-u.y:0;
          const gap=valid?Math.hypot(dx,dy*1.15):Infinity;
          const dagger=!f.routed&&gap<(u.weapon==='dagger'?23:17);
          u.weapon=dagger?'dagger':'bow';
          if(dagger){
            visibleDir=phaseDir(dx,dy);next=((t+u.phase)%1.18)<.60?'attack':'defend';
            if(!u.engaged){u.engaged=true;f.localEngaged++;}
            const adjust=clamp((gap-10)*.45,-2,4);
            tx=u.x+dx/(gap||1)*adjust;ty=u.y+dy/(gap||1)*adjust;
          }
        }
        const reform=!routed?Move.reform(this,u,f,{tx,ty,dir:visibleDir}):null;
        if(reform){
          if(u.engaged&&!reform.engaged)f.localEngaged=Math.max(0,f.localEngaged-1);
          else if(!u.engaged&&reform.engaged)f.localEngaged++;
          u.engaged=reform.engaged;
          if(reform.contactId!=null)u.nearEnemy=reform.contactId;
          tx=reform.tx;ty=reform.ty;next=reform.state;visibleDir=reform.dir;
        }
        if(u.engaged&&!f.routed&&(!f.cavalry||next==='attack'||next==='defend')&&(f.role!=='archer'||u.weapon==='dagger')){
          next=this.duelEnabled?'defend':Tempo.meleeState(this,u,f);
        }
        if(u.hitUntil>0){
          u.hitUntil-=h;
          if(u.hitUntil>0)next='hit';
        }
        const reaction=this.duelEnabled?Reactions.goal(this,u,f,{tx,ty,dir:visibleDir}):null;
        if(reaction){
          if(u.engaged)f.localEngaged=Math.max(0,f.localEngaged-1);
          u.engaged=false;tx=reaction.tx;ty=reaction.ty;visibleDir=reaction.dir;
          if(u.hitUntil<=0)next=reaction.state;
        }
        let speed=Move.maxSpeed(f,reaction?.mode||reform?.speedMode,next,SPEED[f.role]);
        if(t<(u.bumpUntil||0))speed*=.48;
        const motion=Move.velocity(u,tx-u.x,ty-u.y,speed,h,f.cavalry);
        u.x=clamp(u.x+motion.x,18,this.width-18);u.y=clamp(u.y+motion.y,16,this.height-16);Move.moved(u,motion.x,motion.y,h);
        if(!this.ended)u.dir=Move.turn(u,visibleDir,t,f.cavalry);
        u.stateAge=next===u.state?u.stateAge+h:0;
        u.state=next;
      }
      if(f.footWing)f.footWing.hadContact=wingTouches>0;
    }
    if(!this.ended&&this.showContact)this._spaceBodies();
  }
  _spaceBodies(){
    const units=this.actors, heads=this.spacingHeads,next=this.spacingNext;

    // Occupied torso/horse ground footprints, not opaque sprite bounds. Spears, limbs,
    // height and tails naturally overlap in this projected view.
    for(let pass=0;pass<9;pass++){
      const clearance=pass<6?1.09:1.0;
      heads.fill(-1);
      for(const u of units){
        if(u.dead||u.dying)continue;
        const k=Math.floor(u.y/16)*160+Math.floor(u.x/16);
        next[u.id]=heads[k];heads[k]=u.id;
      }
      let moved=false;
      for(const u of units){
        if(u.dead||u.dying)continue;
        const gx=Math.floor(u.x/16),gy=Math.floor(u.y/16), horse=this.formations[u.formation].cavalry;
        for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
          for(let j=heads[(gy+oy)*160+gx+ox];j>u.id;j=next[j]){
            const v=units[j],vh=this.formations[v.formation].cavalry;
            const sx=(horse?6.5:3.65)+(vh?6.5:3.65),sy=(horse?4.1:2.85)+(vh?4.1:2.85);
            let dx=v.x-u.x,dy=v.y-u.y;
            if(Math.abs(dx)>=sx*clearance||Math.abs(dy)>=sy*clearance)continue;
            let r2=(dx/sx)**2+(dy/sy)**2;
            if(r2>=clearance*clearance)continue;
            if(r2<.00001){dx=.012;dy=(j%2?.014:-.014);r2=(dx/sx)**2+(dy/sy)**2;}
            if(pass===0&&this.duelEnabled&&u.side!==v.side){
              const d=Math.hypot(dx,dy)||1;
              const force=((u.moveVX||0)-(v.moveVX||0))*dx/d+((u.moveVY||0)-(v.moveVY||0))*dy/d;
              const charge=(horse&&(u.state==='charge'||this.formations[u.formation].mountedPhase==='charge'))||(vh&&(v.state==='charge'||this.formations[v.formation].mountedPhase==='charge'));
              Reactions.collision(this,u,v,force,charge);
            }
            const boost=Math.min(1.7/Math.hypot(dx,dy),(clearance/Math.sqrt(r2)-1)*.52);
            const px=dx*boost,py=dy*boost;
            u.x-=px;u.y-=py;v.x+=px;v.y+=py;
            moved=true;
          }
        }
      }
      if(!moved)break;
    }
  }
  step(dt){
    if(!Number.isFinite(dt)||dt<=0||this.turns.waiting)return;
    this.acc+=Math.min(dt,1);
    const h=1/30;
    while(this.acc+1e-10>=h&&!this.turns.waiting){this._fixed(h);this.acc-=h;this.turns.update(this);}
    if(this.turns.waiting)this.acc=0;
  }
  requestTactic(id,raw){return Tactics.request(this,id,raw);}
  tactics(){return Tactics.catalog;}
  exportCheckpoint(){return Tempo.checkpoint(this,"formation");}
  static fromCheckpoint(data,opts={}){return Tempo.restore(BattleSim,data,"formation",opts);}
  advanceCampaignTurn(){return this.turns.advance(this);}
  turnStatus(){return this.turns.view(this);}
  summary(){
    const alive=[0,0],morale=[0,0],routed=[0,0],loss=[0,0];
    for(const f of this.formations){
      alive[f.side]+=f.alive;morale[f.side]+=f.morale*f.alive;
      if(f.routed)routed[f.side]+=f.alive;
    }
    for(let i=0;i<2;i++){loss[i]=(this.sideCounts?.[i]??this.count)-alive[i];morale[i]=alive[i]?morale[i]/alive[i]:0;}
    return {time:this.time,alive,morale,routed,loss,winner:this.winner,phase:this.phase,ended:this.ended,turn:this.turnStatus(),duels:{...this.duelStats},reactions:Reactions.current(this),total:{...this.total}};
  }
}
host.BattleSim=BattleSim;
if(typeof module!=='undefined'&&module.exports)module.exports=BattleSim;
})(typeof globalThis==='undefined'?window:globalThis);

