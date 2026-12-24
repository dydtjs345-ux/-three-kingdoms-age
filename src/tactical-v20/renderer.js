/* Age of Dynasties tactical prototype. Canvas renderer; it never mutates the combat model. */
(function (global) {
  "use strict";
  const W = 2400, H = 1400, STRIP = 3;
  const DEAD = "die", EAST = "e";
  const clampLevel=n=>Math.min(2,Math.max(0,Number(n)||0));
  const FALL_SECONDS = 0.72;
  const FX=global.BattleCombatVisuals;
  const Atmos=global.BattleAtmosphere;
  // Cloth colors echo tactical uniforms. Shapes provide a second cue at low zoom.
  const STANDARDS = {
    goguryeo: ["#6e3228","#b66d56","#997654", 0],
    baekje:   ["#354660","#91a3b2","#ad8a4c", 1],
    silla:    ["#62663a","#c1ad70","#a98848", 2],
    gaya:     ["#414846","#9ba39e","#908772", 3],
    xianbei:  ["#a78459","#d0bd9b","#ab8a52", 4]
  };
  function hashIndex(i) {
    let a = Math.imul((i | 0) + 1, 0x9e3779b1);
    a ^= a >>> 16;
    return (a >>> 0) / 4294967296;
  }

  class BattleRenderer {
    constructor(canvas, assets) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
      this.atlas = assets.atlas;
      this.combatAtlas=assets.combatAtlas||{};
      this.bloodAtlas=assets.bloodAtlas||null;
      this.atmosphereAtlas=assets.atmosphereAtlas||null;
      this.atmosphereLevel=2;
      this.meta = assets.meta.units;
      this.terrain = assets.terrain;
      this.fx = assets.fx;
      this.fxMeta = assets.fxMeta && assets.fxMeta.frames;
      this.buckets = Array.from({ length: Math.floor(H / STRIP) + 24 }, () => []);
      this.sample = [];
      this.standardCarriers = new WeakMap();
      this.bounds = [0,0,W,H];
      this.last = { drawn: 0, visible: 0, culled: 0, effects: 0, contactShadows: 0,
        falling: 0, grounded: 0, standards: 0 };
      this.shadowOpacity = 0.72;
      this.bloodLevel=2;
      this.showTactics=true;
    }

    resize() {
      const c = this.canvas;
      const ratio = Math.min(1.5, global.devicePixelRatio || 1);
      const width = Math.max(1, c.clientWidth);
      const height = Math.max(1, c.clientHeight);
      const dw = Math.round(width * ratio), dh = Math.round(height * ratio);
      if (c.width !== dw) c.width = dw;
      if (c.height !== dh) c.height = dh;
      this.pixelRatio = ratio;
      this.w = width;
      this.h = height;
    }

    paintTerrain(x0,y0,x1,y1) {
      const m = this.terrain;
      if (!m) return;
      const l = Math.max(0, Math.floor(x0) - 1), t = Math.max(0, Math.floor(y0) - 1);
      const r = Math.min(W, Math.ceil(x1) + 1), b = Math.min(H, Math.ceil(y1) + 1);
      if (l >= r || t >= b) return;
      const width = r - l, height = b - t;
      this.ctx.drawImage(m,l,t,width,height,l,t,width,height);
    }

    inBounds(x,y,pad) {
      const b = this.bounds;
      return x >= b[0] - pad && x <= b[2] + pad && y >= b[1] - pad && y <= b[3] + pad;
    }

    fxSprite(name,x,y,progress,angle,scale) {
      const frames = this.fxMeta && this.fxMeta[name];
      if (!this.fx || !frames || !frames.length) return false;
      const c = this.ctx;
      const i = Math.max(0,Math.min(frames.length - 1, Math.floor(frames.length * (progress || 0))));
      const [sx,sy,w,h,ax,ay] = frames[i];
      if (angle) {
        c.save();
        c.translate(Math.round(x), Math.round(y));
        c.rotate(angle);
        c.drawImage(this.fx,sx,sy,w,h,-ax*scale,-ay*scale,w*scale,h*scale);
        c.restore();
      } else {
        c.drawImage(this.fx,sx,sy,w,h,Math.round(x-ax*scale),Math.round(y-ay*scale),w*scale,h*scale);
      }
      return true;
    }

    effects(sim, under, zoom) {
      let count = 0;
      const c = this.ctx;
      for (const fx of sim.effects || []) {
        const { type, x, y, tx, ty, age, life } = fx;
        if (age < 0) continue;
        const p = Math.max(0, Math.min(1, age / (life || 1)));
        const isGround = type === "dust" || type === "footprint" || type === "droppedEquipment";
        if (isGround !== under) continue;
        if ((type === "footprint" || type === "impact") && zoom < .46) continue;
        if (type !== "arrow") {
          if (!this.inBounds(x,y,36)) continue;
          c.globalAlpha = type === "droppedEquipment" ? .75 * (1 - p*.30) : .90 * (1 - p*.7);
          if (this.fxSprite(type,x,y,p,0,1)) count++;
          continue;
        }
        if (!Number.isFinite(tx) || !Number.isFinite(ty)) continue;
        const dx = tx-x, dy = ty-y;
        const arc = Math.max(18,Math.min(58,Math.abs(dx) * .17));
        const px = x+dx*p, groundY = y+dy*p - 13*(1-p);
        const py = groundY - arc*(4*p-4*p*p);
        if (!this.inBounds(px,py,12)) continue;
        c.globalAlpha = .72;
        const a = Math.atan2(dy + 13 - arc*(4-8*p),dx);
        if (this.fxSprite("arrow",px,py,0,a,.8)) count++;
      }
      c.globalAlpha = 1;
      return count;
    }

    standardCarrier(f, units) {
      if (!STANDARDS[f.faction] || f.routed || f.alive < 3 || !units.length) return null;
      let bearer = this.standardCarriers.get(f);
      if (!bearer) {
        let rank = Infinity;
        for (const u of units) {
          if (u.dead || u.dying) continue;
          const weight = Math.abs((u.offsetX ?? (u.x - f.x)) + 11) +
            1.4 * Math.abs(u.offsetY ?? (u.y - f.y));
          if (weight < rank) { rank = weight; bearer = u; }
        }
        if (bearer) this.standardCarriers.set(f,bearer);
      }
      return bearer && !bearer.dead && !bearer.dying && bearer.state !== DEAD ? bearer : null;
    }

    paintStandard(a) {
      const c=this.ctx, [cloth, thread, trim, shape] = a.standard;
      const x=a.x+(a.side===0?-5:5), y=a.y-a.baseH-(a.horse?6:8);
      const bend=a.flagWave, flagW=shape===3||shape===2?8:11;
      c.fillStyle="#392d21";
      c.fillRect(x-1,y,2,a.baseH+(a.horse?4:8));
      c.fillStyle="#8a775a";
      c.fillRect(x-1,y,1,a.baseH+(a.horse?4:8));
      c.fillStyle=cloth;
      for(let col=0;col<flagW;col++){
        const end=col/flagW;
        const dy=Math.round(end*bend);
        const ht=shape===0?Math.max(1,6-Math.floor(col*.45)):shape===3?8:shape===2&&col===7?4:6;
        if (shape===1 && col >= 7) {
          c.fillRect(x+col,y+1+dy,1,1);
          c.fillRect(x+col,y+5+dy,1,1);
        } else {
          c.fillRect(x+col,y+1+dy+(shape===2&&col===7?1:0),1,ht);
        }
      }
      c.fillStyle=thread;
      c.fillRect(x+1,y+1,shape===1?6:4,1);
      if(shape===3)c.fillRect(x+2,y+3,4,1);
      else if(shape===4){
        c.fillStyle="#68553f";
        for(let i=0;i<4;i++) c.fillRect(x+3+i,y+2+i,1,1);
      }
      c.fillStyle=trim;
      c.fillRect(x-1,y-2,2,2);
    }

    paintTactics(sim,zoom,x0,y0){
      const doctrine=global.BattleTactics;
      if(!doctrine||!this.showTactics||zoom<.19||typeof this.ctx.fillText!=='function')return 0;
      const c=this.ctx,d=this.pixelRatio,boxes=[];
      c.save();c.setTransform(d,0,0,d,0,0);c.font='600 11px system-ui, sans-serif';c.textBaseline='middle';c.textAlign='center';
      let shown=0;
      const formations=(sim.formations||[]).filter(f=>f.tactic&&(f.tactic.id!=='line'||f.tactic.transitionActive||f.mountedPhase==='reform')&&!f.routed&&f.alive>0&&!f.hold);
      for(const f of formations){
        let sx=0,sy=0,n=0;
        for(const u of f.units||[]){if(u.dead||u.dying)continue;sx+=u.x;sy+=u.y;n++;}
        if(!n)continue;
        const x=(sx/n-x0)*zoom,y=(sy/n-y0)*zoom-28;
        if(x<40||x>this.w-40||y<14||y>this.h-24)continue;
        const regroup=f.tactic.id==='line'&&(f.tactic.transitionActive||f.mountedPhase==='reform');
        const label=(regroup?'재집결':doctrine.names[f.tactic.id])+(f.tactic.transitionActive?' '+Math.round((f.tactic.transitionProgress||0)*100)+'%':f.tactic.ready?'':' · 전환');
        const w=Math.min(142,c.measureText(label).width+14),h=19;
        let py=y;
        for(let shift=0;shift<4&&boxes.some(b=>Math.abs(x-b.x)<(w+b.w)*.5+3&&Math.abs(py-b.y)<h+2);shift++)py-=20;
        if(py<11||boxes.some(b=>Math.abs(x-b.x)<(w+b.w)*.5+3&&Math.abs(py-b.y)<h+2))continue;
        boxes.push({x,y:py,w});
        c.globalAlpha=.92;c.fillStyle='#24261f';c.fillRect(x-w*.5,py-h*.5,w,h);
        c.fillStyle=f.side===0?'#ab7662':'#b8aa78';c.fillRect(x-w*.5,py-h*.5,3,h);
        c.globalAlpha=1;c.fillStyle=f.tactic.ready?'#eee1bc':'#c6c0a3';c.fillText(label,x+1,py+.5);shown++;
        if(shown>=8)break;
      }
      c.restore();return shown;
    }

    draw(sim, camera, density) {
      this.resize();
      const zoom = Math.max(.085,Math.min(5,camera.zoom || .5));
      const d = this.pixelRatio, c = this.ctx;
      const x0 = camera.x - this.w / (zoom * 2), y0 = camera.y - this.h / (zoom * 2);
      const x1 = x0 + this.w / zoom, y1 = y0 + this.h / zoom;
      this.bounds[0]=x0; this.bounds[1]=y0; this.bounds[2]=x1; this.bounds[3]=y1;
      c.setTransform(1,0,0,1,0,0);
      c.fillStyle = "#252c24";
      c.fillRect(0,0,this.canvas.width,this.canvas.height);
      c.setTransform(d*zoom,0,0,d*zoom,-x0*d*zoom,-y0*d*zoom);
      c.imageSmoothingEnabled=false;
      this.paintTerrain(x0,y0,x1,y1);
      let effects = this.effects(sim,true,zoom);
      const atmosphere=clampLevel(this.atmosphereLevel),inBounds=(x,y,pad)=>this.inBounds(x,y,pad);
      let haze=Atmos?Atmos.haze(c,sim,this.atmosphereAtlas,inBounds,atmosphere,zoom,false):0,trails=0,sparks=0;
      effects+=haze;
      let stains=0, sprays=0, reactions=0, strikes=0, variantFrames=0;
      const blood=Math.max(0,Math.min(2,Number(this.bloodLevel)||0));
      // World-anchored stains persist as ranks move; no additional simulation objects or combat RNG.
      if(FX&&blood&&zoom>=.20){
        // Draw persistent impact splatters below soldiers; use one atlas draw per mark.
        for(const m of sim.bloodMarks||[]){
          if(!this.inBounds(m.x,m.y,32))continue;
          const age=FX.age(sim,m,1/30);
          if(!m.fatal&&age>65)continue;
          if(blood===1&&!m.fatal&&m.seed%3!==0)continue;
          const opacity=(m.fatal?.86:.37)*(blood===2?1:.56)*Math.min(1,.30+age*2.7)*(m.fatal?1:Math.max(.26,1-age/85));
          if(this.bloodAtlas){
            const i=Math.abs(m.seed)%16;
            const size=(blood===2?1:.60)*(m.horse?1.18:1)*(m.fatal?.88:.46);
            c.globalAlpha=opacity;
            c.drawImage(this.bloodAtlas,(i%8)*44,(i>>3)*28,44,28,
              Math.round(m.x-22*size),Math.round(m.y-14*size),Math.round(44*size),Math.round(28*size));
            c.globalAlpha=1;
          }else FX.stain(c,m.x,m.y,m.seed,blood,m.horse,opacity);
          stains++;
        }
      }
      const buckets = this.buckets, samples = this.sample;
      let first = buckets.length-1, last = 0;
      let visible = 0, drawn = 0, culled = 0, shadows = 0, falling = 0, grounded = 0, standards = 0;
      const lod = Number.isFinite(density) ? Math.min(1,Math.max(0,density)) : 1;
      const time = sim.time || 0;

      for (const f of sim.formations || []) {
        const types = this.meta[f.faction], img = this.atlas[f.faction];
        const spec = types && (types[f.role] || types.light);
        if (!spec || !img) continue;
        const { w,h,anchor,states } = spec;
        const daggerSpec=f.role==="archer"?types.archerDagger:null;
        const daggerStates=daggerSpec?.states;
        const isHorse = /cav|armored/.test(f.role) || w >= 30;
        const units = f.units || [];
        const bearer = zoom >= 0.22 && lod > 0 ? this.standardCarrier(f,units) : null;
        const flagWave = Math.round(Math.sin(time * 2.8 + (f.id || 0) * 1.63) * 1.5);
        for (let i=0; i<units.length; i++) {
          const u = units[i];
          if(u.withdrawn)continue;
          if (!this.inBounds(u.x,u.y,Math.max(w,h))) { culled++; continue; }
          visible++;
          if (u !== bearer && lod < 1 && hashIndex((typeof u.id === "number" ? u.id : i) + (typeof f.id === "number" ? f.id : 0)*997) >= lod) continue;
          const isDying = u.dead || u.state === DEAD;
          const isBearer = u === bearer;
          const kit=daggerStates && u.weapon==="dagger" ? daggerStates : states;
          const pose=FX?FX.pose(sim,u,f,1/30):{state:u.state,dx:0,dy:0};
          const combatKit=daggerStates&&u.weapon==="dagger"?daggerSpec.combat:spec.combat;
          const variant=pose.variant&&this.combatAtlas[f.faction]?combatKit?.[pose.variant]:null;
          const state=variant||kit[isDying ? DEAD : pose.state]||kit.idle;
          const frameW=variant?.w||w, frameH=variant?.h||h, frameAnchor=variant?.anchor||anchor;
          if(variant)variantFrames++;
          if (!state) continue;
          const frames = state.dirs[pose.dir || u.dir || f.dir || EAST] || state.dirs[EAST];
          if (!frames || !frames.length) continue;
          const age = Math.max(0, (isDying ? u.age : u.stateAge) || 0);
          const groundedNow = isDying && age >= FALL_SECONDS;
          const scripted=Number.isFinite(pose.progress)&&!isDying;
          const progress = isDying ? age * frames.length / FALL_SECONDS
            : scripted ? pose.progress*frames.length : state.loop ? (time + (u.phase || 0)) * state.fps : age * state.fps;
          const n = Math.floor(progress);
          const frame = frames[state.loop && !isDying && !scripted
            ? ((n%frames.length)+frames.length)%frames.length : Math.max(0,Math.min(n,frames.length-1))];
          if (!frame) continue;
          const z = Math.max(0,Math.min(buckets.length-1, Math.floor(u.y/STRIP) + 12));
          const b = buckets[z];
          const idx = drawn++;
          let sample = samples[idx];
          if (!sample) sample = samples[idx] = {};
          sample.img=variant?this.combatAtlas[f.faction]:img; sample.w=frame[2]??frameW; sample.h=frame[3]??frameH; sample.sx=frame[0]; sample.sy=frame[1];
          sample.x=Math.round(u.x); sample.y=Math.round(u.y); sample.ax=frame[4]??frameAnchor[0]; sample.ay=frame[5]??frameAnchor[1];
          sample.dx=Math.round(pose.dx||0);sample.dy=Math.round(pose.dy||0);
          sample.actor=u;
          sample.hit=u.visualHit;
          sample.hitAge=sample.hit&&FX?FX.age(sim,sample.hit,1/30):Infinity;
          sample.bloodMark=blood&&sample.hit&&sample.hitAge<4&&!isDying&&pose.state==='hit';
          if(!isDying&&pose.state==='hit')reactions++;
          if(!isDying&&pose.state==='attack')strikes++;
          sample.grounded=groundedNow; sample.horse=isHorse; sample.baseH=h;
          sample.standard=isBearer ? STANDARDS[f.faction] : null;
          sample.side=f.side; sample.flagWave=flagWave; sample.formation=f;
          sample.detritus=groundedNow ? Math.min(1,Math.max(0,(age-10)/20)) : 0;
          sample.settleDust=groundedNow && age<FALL_SECONDS+.26 && zoom>=.32 &&
            hashIndex(u.id ?? i) < .24 ? (age-FALL_SECONDS)/.26 : -1;
          if (groundedNow) grounded++;
          else if (isDying) falling++;
          b.push(sample);
          if (z<first) first=z;
          if (z>last) last=z;
        }
      }

      if (zoom >= 0.30 && this.fxMeta && this.fxMeta.contactShadow) {
        c.globalAlpha = this.shadowOpacity;
        for (let i = 0; i < drawn; i++) {
          const a = samples[i];
          if (this.fxSprite("contactShadow",a.x+(a.horse?4:2),a.y+2,0,0,
              a.grounded ? (a.horse?1.24:.90) : (a.horse?1.15:.66))) shadows++;
          if (a.settleDust >= 0) {
            c.globalAlpha = .25 * (1-a.settleDust);
            if (this.fxSprite("dust",a.x,a.y,a.settleDust,0,a.horse?.94:.72)) effects++;
            c.globalAlpha = this.shadowOpacity;
          }
        }
        c.globalAlpha = 1;
      }

      // A soldier falls in their normal depth slice; only their landed pose lies under the ranks.
      const paint = (a) => c.drawImage(a.img,a.sx,a.sy,a.w,a.h,a.x-a.ax+a.dx,a.y-a.ay+a.dy,a.w,a.h);
      for (let i = first; i<=last; i++) for (const a of buckets[i]) if (a.grounded) {
        c.globalAlpha = .97-a.detritus*.12;
        paint(a);
      }
      c.globalAlpha = 1;
      for (let i = first; i<=last; i++) {
        const b = buckets[i];
        for (const a of b) if (!a.grounded) {
          paint(a);
          if(Atmos&&atmosphere&&zoom>=.40&&trails<350&&a.actor.duel)trails+=Atmos.trail(c,a.actor,a.formation,sim,atmosphere);
          if(a.bloodMark&&zoom>=.72){
            c.globalAlpha=.72;c.fillStyle='#653229';
            c.fillRect(a.x+a.dx,a.y+a.dy-(a.horse?15:10),1,2);
            c.globalAlpha=1;
          }
          if(a.standard){ this.paintStandard(a); standards++; }
        }
        b.length=0;
      }
      effects += this.effects(sim,false,zoom);
      if(Atmos&&atmosphere&&zoom>=.30){
        // Drifting, semi-transparent upper wisps are bounded; people stay readable.
        const rising=Atmos.haze(c,sim,this.atmosphereAtlas,inBounds,atmosphere,zoom,true);
        haze+=rising;effects+=rising;
        for(let i=0;i<drawn&&sparks<280;i++)sparks+=Atmos.sparks(c,sim,samples[i].actor,atmosphere);
      }
      // A single visible hit spawns a short-lived deterministic particle burst even at lower sprite density.
      // No model-side particle objects or global random stream; max ~2*N source scans per frame.
      if(FX&&blood&&zoom>=.24){
        for(const u of sim.actors||[]){
          const hit=u.visualHit;
          if(!hit||!this.inBounds(hit.x,hit.y,32))continue;
          const elapsed=FX.age(sim,hit,1/30);
          if(elapsed>.73)continue;
          // Limit extreme crowding of effects at battle-wide zoom.
          if(zoom<.4&&hashIndex(u.id)>.65)continue;
          sprays+=FX.spray(c,u,hit,elapsed,blood);
        }
      }

      const tacticLabels=this.paintTactics(sim,zoom,x0,y0);
      const stats = this.last;
      stats.drawn=drawn; stats.visible=visible; stats.culled=culled;
      stats.effects=effects; stats.contactShadows=shadows;
      stats.falling=falling; stats.grounded=grounded; stats.standards=standards;
      stats.haze=haze;stats.trails=trails;stats.sparks=sparks;
      stats.stains=stains;stats.sprays=sprays;stats.reactions=reactions;stats.strikes=strikes;stats.variantFrames=variantFrames;stats.tacticLabels=tacticLabels;
      return stats;
    }
  }

  global.BattleRenderer = BattleRenderer;
})(globalThis);
