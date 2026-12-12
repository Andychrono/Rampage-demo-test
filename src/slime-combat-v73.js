/* Grounded slime locomotion, finite enemy attacks, and shared authored art. */
(function(root){'use strict';
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
root.SlimeEncounterProfiles={
 blue:{family:'blue',slimeType:'blue',renderSize:60,radius:18,hp:46,maxHp:46,speed:62,touchDamage:10,knockbackMult:.9,xp:10,hopDuration:.88,jumpRest:6,jumpSpread:2},
 purple:{family:'purple',slimeType:'purple',renderSize:53,radius:16,hp:30,maxHp:30,speed:95,touchDamage:9,knockbackMult:1.1,xp:10,hopDuration:.8,jumpRest:5,jumpSpread:2},
 spitter:{family:'acid',slimeType:'spitter',renderSize:63,radius:19,hp:48,maxHp:48,speed:48,touchDamage:8,knockbackMult:1,xp:12,hopDuration:.9,jumpRest:8,jumpSpread:3},
 volatile:{family:'orange',slimeType:'volatile',renderSize:57,radius:17,hp:28,maxHp:28,speed:98,touchDamage:0,knockbackMult:1,xp:12,hopDuration:.8,jumpRest:7,jumpSpread:2},
 red:{family:'red',slimeType:'red',renderSize:61,radius:19,hp:55,maxHp:55,speed:70,touchDamage:13,knockbackMult:.8,xp:12,hopDuration:.9,jumpRest:7,jumpSpread:2},
 guardian:{family:'blue',slimeType:'guardian',elite:true,renderSize:96,radius:29,hp:155,maxHp:155,speed:36,touchDamage:18,knockbackMult:.3,xp:30,hopDuration:1.05,jumpRest:8,jumpSpread:3}
};
class SlimeCombat{
 constructor(session){this.session=session;this.reset();}
 reset(){this.shots=[];this.zones=[];this.waves=[];this.events=[];this.metrics={stomps:0,spits:0,detonations:0,playerHits:0,shieldBreaks:0,dodges:0,rages:0};this.playerSlow=1;}
 async prepare(){
  const r=await fetch('art/enemies/slime-family-motion-v69/registration.json');if(!r.ok)throw Error('As novas slimes não carregaram.');
  this.registry=await r.json();await Promise.all([root.SlimeEncounterVfx.readyPromise,root.SlimeShield.readyPromise]);const sheets=new Map();
  await Promise.all([...new Set(this.registry.families.flatMap(f=>[f.crawl.sheet,f.hop.sheet]))].map(async path=>{const im=new Image();im.src=path;await im.decode();sheets.set(path,im);}));
  this.art={};for(const f of this.registry.families){this.art[f.id]={};for(const kind of ['crawl','hop']){const cycle=f[kind],scale=128/(cycle.referenceWidth||f.referenceWidth);this.art[f.id][kind]=cycle.frames.map(p=>{const c=document.createElement('canvas'),r=p.rect;c.width=Math.ceil(r[2]*scale);c.height=Math.ceil(r[3]*scale);const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(sheets.get(cycle.sheet),...r,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height);for(let i=3;i<d.data.length;i+=4)if(d.data[i]<32)d.data[i]=0;g.putImageData(d,0,0);return{image:c,x:(p.offset[0]-p.anchor[0])*scale,y:(p.offset[1]-p.anchor[1])*scale};});}}
  return this;
 }
 init(e){e.family=e.family||'green';e.inPlaceJump=true;e.elite=e.elite||e.slimeType==='big';e.crawlAge=0;e.bodyInflation=1;e.specialCooldown=e.specialCooldown??1.5+this.session.random()*2.5;e.shield=e.family==='blue';e.shieldCooldown=0;e.evadeCooldown=0;e.action=null;e.actionLocked=false;return e;}
 canSee(e,p){return this.session.navigation.clear(e,{x:p[0],y:p[1]},8);}
 begin(e,kind,duration,extra={}){e.hop=null;e.jumping=false;e.jumpZ=0;e.action={kind,age:0,duration,...extra};e.actionLocked=true;e.navPoint=null;}
 prepareRedCharge(e,p,remaining){
  const facing=Math.atan2(p[1]-e.y,p[0]-e.x);
  e.angle=facing-Math.PI/2;
  this.begin(e,'fury-prep',e.milestoneElite?.52:.44,{dx:Math.cos(facing),dy:Math.sin(facing),remaining});
 }
 before(e,p,pace,dt){
  if(e.dead)return false;if(pace<=0)return false;
  e.specialCooldown=Math.max(0,e.specialCooldown-dt);e.evadeCooldown=Math.max(0,e.evadeCooldown-dt);
  if(!e.action&&this.anticipate(e))return false;
  if(e.family==='blue'&&!e.shield){e.shieldCooldown-=dt;if(e.shieldCooldown<=0)e.shield=true;}
  const a=e.action;
  if(a){a.age+=dt;
   if(a.kind==='inflate'){e.bodyInflation=1+.35*clamp(a.age/a.duration);e.speed=(e.bombBaseSpeed??98)*(1+.25*clamp(a.age/a.duration));e.jumpCooldown=Math.max(e.jumpCooldown,2);}
   if(a.kind==='bomb-air'){const q=clamp(a.age/a.duration),travel=q*q*(3-2*q),x=a.from[0]+(a.to[0]-a.from[0])*travel,y=a.from[1]+(a.to[1]-a.from[1])*travel;this.session.terrain.move(e,x-e.x,y-e.y);e.jumping=true;e.jumpTimer=a.age;e.jumpDuration=a.duration;e.jumpZ=Math.sin(q*Math.PI);}
   if(a.kind==='evade'){this.session.terrain.move(e,a.vx*dt,a.vy*dt);}
   if(a.kind==='stomp-air'){const q=clamp(a.age/a.duration),t=q*q*(3-2*q);this.session.terrain.move(e,a.from[0]+(a.to[0]-a.from[0])*t-e.x,a.from[1]+(a.to[1]-a.from[1])*t-e.y);e.jumping=true;e.jumpTimer=a.age;e.jumpDuration=a.duration;e.jumpZ=Math.sin(clamp(a.age/a.duration)*Math.PI);}
   if(a.kind==='fury'){
    const x=e.x,y=e.y,travel=Math.min(dt,Math.max(0,a.duration-a.age+dt))*(e.milestoneElite?500:360);
    this.session.terrain.move(e,a.dx*travel,a.dy*travel);
    const dx=e.x-x,dy=e.y-y;
    const t=clamp(((p[0]-x)*dx+(p[1]-y)*dy)/(dx*dx+dy*dy||1));
    if(!a.hit&&Math.hypot(x+dx*t-p[0],y+dy*t-p[1])<e.radius+17&&this.canSee(e,p)){
     a.hit=this.hurt(e.milestoneElite?22:14,'fury',e.x,e.y,e.milestoneElite||e.slimeType);
    }
    if(a.age<a.duration&&(travel<=0||Math.hypot(dx,dy)>travel*.15))return false;
    this.begin(e,a.remaining>1?'fury-reset':'recover',a.remaining>1?.38:.65,{remaining:a.remaining-1});
    e.specialCooldown=e.milestoneElite?3.1:4.7;
    return false;
   }
   if(a.age<a.duration)return a.kind==='inflate';
   if(a.kind==='stomp-prep'){this.begin(e,'stomp-air',e.milestoneElite?.76:.95,{from:[e.x,e.y],to:a.to||this.leapTarget(e,p,240)});e.jumping=true;return false;}
   if(a.kind==='stomp-air'){e.jumping=false;e.jumpZ=0;this.wave(e,'stomp',e.milestoneElite?200:138,e.milestoneElite?27:22);this.zone(e.x,e.y,e.milestoneElite?150:108,2.4,'slime',0);this.metrics.stomps++;if(e.milestoneElite){e.specialCooldown=5.2;e.jumpCooldown=Math.max(e.jumpCooldown,5.2);}this.begin(e,'recover',e.milestoneElite?1.15:.85,{after:'stomp'});return false;}
   if(a.kind==='spit'){const dx=a.target[0]-e.x,dy=a.target[1]-e.y,n=Math.hypot(dx,dy)||1,mouth=(e.renderSize||63)*.32;
    for(const [index,to] of a.landings.entries()){
     if(this.shots.length>=(e.milestoneElite?12:6))break;
     if(this.session.terrain.canStand(to[0],to[1],12))this.shots.push({from:[e.x+dx/n*mouth,e.y+dy/n*mouth],to,age:-index*.12,life:(e.milestoneElite?.65:.8)/(this.session.mode?.projectile??1),owner:e.id,elite:e.milestoneElite});
    }this.metrics.spits++;e.specialCooldown=e.milestoneElite?2.2:4.8;this.begin(e,'recover',.4,{after:'spit'});return false;}
   if(a.kind==='inflate'){const dx=p[0]-e.x,dy=p[1]-e.y,n=Math.hypot(dx,dy)||1;let reach=0;for(let d=8;d<=Math.min(210,n);d+=8){if(!this.session.terrain.canStand(e.x+dx/n*d,e.y+dy/n*d,e.radius+3))break;reach=d;}const to=[e.x+dx/n*reach,e.y+dy/n*reach];e.angle=Math.atan2(dy,dx)-Math.PI/2;this.begin(e,'bomb-air',.52,{from:[e.x,e.y],to});e.jumping=true;e.jumpTimer=0;e.jumpDuration=.52;return false;}
   if(a.kind==='bomb-air'){e.jumping=false;e.jumpZ=0;this.wave(e,'explosion',112,20);this.metrics.detonations++;e.dead=true;e.death=.22;e.selfDetonated=true;e.action=null;e.actionLocked=false;return false;}
   if(a.kind==='fury-prep'){
    this.begin(e,'fury',e.milestoneElite?.56:.42,{dx:a.dx,dy:a.dy,remaining:a.remaining,hit:false});
    return false;
   }
   if(a.kind==='fury-reset'){this.prepareRedCharge(e,p,a.remaining);return false;}
   e.action=null;e.actionLocked=false;e.jumpCooldown=Math.max(e.jumpCooldown,1);return true;
  }
  if(e.jumping)return true;
  const d=Math.hypot(e.x-p[0],e.y-p[1]);
  if(e.specialCooldown<=0){
   if(e.slimeType==='big'&&d<(e.milestoneElite?420:310)){
    if(!e.milestoneElite)e.specialCooldown=7;
    const to=this.leapTarget(e,e.milestoneElite?this.projectPlayer(p,.82):p,e.milestoneElite?480:240);
    this.begin(e,'stomp-prep',e.milestoneElite?.8:.75,{to});
    return false;
   }
   if(e.slimeType==='red'&&d<(e.milestoneElite?335:180)&&this.canSee(e,p)){
    this.prepareRedCharge(e,p,e.milestoneElite?2:1);
    return false;
   }
   if(e.slimeType==='spitter'&&d>135&&d<680&&this.canSee(e,p)&&this.session.terrain.canStand(p[0],p[1],20)){e.angle=Math.atan2(p[1]-e.y,p[0]-e.x)-Math.PI/2;const target=e.milestoneElite?this.projectPlayer(p,.5):[...p];
    const dx=target[0]-e.x,dy=target[1]-e.y,distance=Math.hypot(dx,dy)||1;
    const landings=(e.milestoneElite?[0,-85,85]:[0]).map(offset=>[target[0]-dy/distance*offset,target[1]+dx/distance*offset]);
    this.begin(e,'spit',e.milestoneElite?.55:.8,{target,landings});return false;}
   if(e.slimeType==='volatile'&&d<360){e.bombBaseSpeed=e.speed;e.jumpCooldown=Math.max(e.jumpCooldown,2);this.begin(e,'inflate',1.05);e.actionLocked=false;return true;}
  }
  return true;
 }
 after(e,dx,dy,dt){if(Math.hypot(dx,dy)>.01&&!e.jumping&&!e.actionLocked)e.crawlAge+=dt;}
 mitigate(e,amount,source){
  if(['poison','burn'].includes(source))return amount;
  if(e.shield){e.shieldBrokenAt=e.age;e.shield=false;e.shieldCooldown=e.slimeType==='guardian'?14:12;this.metrics.shieldBreaks++;this.session.feedback.emit('ice-hit',e.x,e.y,{size:1.3,life:.25});return 0;}
  const guarded=this.session.enemies.some(g=>!g.dead&&g.slimeType==='guardian'&&g!==e&&Math.hypot(g.x-e.x,g.y-e.y)<155);
  return amount*(guarded?.8:1);
 }
 advanceAuras(dt){
  const alive=this.session.enemies.filter(e=>!e.dead);
  for(const e of alive){e.rageTime=Math.max(0,(e.rageTime||0)-dt);e.rallyTime=Math.max(0,(e.rallyTime||0)-dt);}
  for(const red of alive)if(red.slimeType==='red'&&red.rageTime>0&&!(red.freeze>0||red.stun>0))for(const ally of alive)if(ally!==red&&Math.hypot(red.x-ally.x,red.y-ally.y)<190)ally.rallyTime=.3;
  for(const e of alive){e.moveSpeedFactor=e.rageTime>0?1.75:e.rallyTime>0?1.35:1;if(e.rageTime>0)e.jumpCooldown=Math.max(e.jumpCooldown,1);}
 }
 onHit(e,origin,source){if(e.slimeType==='red'&&!e.dead){if(!(e.rageTime>0))this.metrics.rages++;e.rageTime=3;}}
 ignores(e,attack){return e.action?.kind==='evade'&&e.action.attackId===attack.id;}
 tryEvade(e,attack,validEnd){
  if(e.family!=='purple'||e.dead||e.evadeCooldown>0||e.action||e.root>0||e.freeze>0||e.stun>0)return false;
  const origin=attack.origin||[attack.x,attack.y],dx=attack.direction?.[0]??e.x-origin[0],dy=attack.direction?.[1]??e.y-origin[1],n=Math.hypot(dx,dy)||1,back=attack.vocation==='knight',duration=back?.22:.2;
  const away=[e.x-origin[0],e.y-origin[1]],an=Math.hypot(...away)||1;
  for(const side of [e.dodgeSide||1,-(e.dodgeSide||1)])for(const distance of back?[112,88]:[92,68]){
   const vx=back?away[0]/an:-dy/n*side,vy=back?away[1]/an:dx/n*side,to={x:e.x+vx*distance,y:e.y+vy*distance};
   if(!this.session.terrain.canStand(to.x,to.y,e.radius+3)||!this.session.navigation.clear(e,to,e.radius+3)||(validEnd&&!validEnd(to)))continue;
   this.begin(e,'evade',duration,{vx:vx*distance/duration,vy:vy*distance/duration,from:[e.x,e.y],attackId:attack.id,back});e.evadeCooldown=.8;e.dodgeSide=-side;this.metrics.dodges++;return true;
  }return false;
 }
 anticipate(e){
  if(e.family!=='purple')return false;
  const s=this.session,shots=s.incomingShots||s.ctx.world?.shots||[];
  for(const a of shots){if(a.spent||!['archer','sorcerer','druid'].includes(a.vocation))continue;
   const speed=a.vx!==undefined?Math.hypot(a.vx,a.vy):(root.VocationAttackFX?.settings[a.vocation].speed||800)*(a.size||150)/150*(a.speedScale||1),ux=a.vx!==undefined?a.vx/speed:a.direction[0],uy=a.vy!==undefined?a.vy/speed:a.direction[1],x=a.vx!==undefined?a.x:a.origin[0]+ux*speed*a.age,y=a.vx!==undefined?a.y:a.origin[1]+uy*speed*a.age,along=(e.x-x)*ux+(e.y-y)*uy,cross=Math.abs((e.x-x)*uy-(e.y-y)*ux);
   if(along>=0&&along<speed*.26&&cross<e.radius+8&&this.tryEvade(e,{...a,origin:a.origin||[x,y],direction:[ux,uy]}))return true;
  }return false;
 }
 projectPlayer(p,seconds){
  const velocity=this.session.playerVelocity||[0,0];
  const scale=Math.min(seconds,165/(Math.hypot(...velocity)||1));
  return p.map((value,i)=>value+velocity[i]*scale);
 }
 leapTarget(e,p,max){const dx=p[0]-e.x,dy=p[1]-e.y,n=Math.hypot(dx,dy)||1;let reach=0;for(let d=4;d<=Math.min(max,n);d+=4){if(!this.session.terrain.canStand(e.x+dx/n*d,e.y+dy/n*d,e.radius+3))break;reach=d;}return[e.x+dx/n*reach,e.y+dy/n*reach];}
 hurt(amount,source,x,y,attacker=null){const s=this.session;if(s.devGodMode||!s.active||s.hurt>0||s.ctx.dash.active)return false;const p=s.ctx.bodyCenter(),damage=Math.max(1,Math.round(amount*s.run.stats().incoming));s.hp=Math.max(0,s.hp-damage);s.hurt=.7;s.director.onPlayerHit();s.feedback.emit('player-hit',p[0],p[1],{angle:Math.atan2(y-p[1],x-p[0]),life:.24});s.number(p[0],p[1]-45,'−'+damage,source==='acid'?'#bbc779':'#ffad83');root.GameAudio?.play('hurt',{volume:.7,cooldown:.4});this.metrics.playerHits++;if(s.hp<=0)s.resolveLethalHit(source,damage,attacker);return true;}
 wave(e,kind,radius,damage){this.waves.push({x:e.x,y:e.y,age:0,life:.38,radius,damage,kind,attacker:e.milestoneElite||e.slimeType,hit:false});this.session.feedback.emit('push',e.x,e.y,{size:2,life:.3});root.GameAudio?.play('hit',{x:e.x,y:e.y,volume:.6,cooldown:.12});}
 zone(x,y,radius,life,kind,damage){if(this.zones.filter(z=>z.kind===kind).length>=6)return;this.zones.push({x,y,radius,life,age:0,kind,damage,tick:0});}
 update(dt){
  const s=this.session,p=s.ctx.bodyCenter();this.playerSlow=1;
  for(const shot of this.shots){shot.age+=dt;if(shot.age>=shot.life){this.zone(...shot.to,shot.elite?65:54,shot.elite?4:3.2,'acid',shot.elite?7:4);s.feedback.emit('poison-hit',...shot.to,{size:2,life:.3});shot.done=true;}}
  this.shots=this.shots.filter(x=>!x.done);
  for(const z of this.zones){z.age+=dt;z.tick=Math.max(0,z.tick-dt);if(Math.hypot(z.x-p[0],z.y-p[1])<z.radius+16){if(z.kind==='slime')this.playerSlow=Math.min(this.playerSlow,.78);if(z.damage&&z.tick<=0){this.hurt(z.damage,'acid',z.x,z.y);z.tick=.75;}}}
  this.zones=this.zones.filter(z=>z.age<z.life);
  for(const w of this.waves){const previous=w.radius*clamp(w.age/w.life);w.age+=dt;const r=w.radius*clamp(w.age/w.life),d=Math.hypot(w.x-p[0],w.y-p[1]);if(!w.hit&&d<=r+18&&d+18>=previous){w.hit=true;this.hurt(w.damage,w.kind,w.x,w.y,w.attacker);}}
  this.waves=this.waves.filter(w=>w.age<w.life);
 }
 drawGround(g){
  for(const z of this.zones){const fade=Math.min(1,z.age/.18,(z.life-z.age)/.65),dry=z.age>z.life-.65,row=z.kind==='acid'?1:0,frame=dry?3:z.age<.2?0:z.kind==='acid'?1+Math.floor(z.age*6)%2:2;root.SlimeEncounterVfx.draw(g,row,frame,z.x,z.y,z.radius*2,fade*.9);}
 }
 draw(g){for(const shot of this.shots){if(shot.age<0)continue;const q=clamp(shot.age/shot.life),x=shot.from[0]+(shot.to[0]-shot.from[0])*q,y=shot.from[1]+(shot.to[1]-shot.from[1])*q,z=Math.sin(q*Math.PI)*75;if(!shot.elite){g.fillStyle='#07180e55';g.beginPath();g.ellipse(x,y+5,8,4,0,0,TAU);g.fill();}root.SlimeEncounterVfx.draw(g,3,Math.floor(shot.age*12)%4,x,y-z,25,1,Math.atan2(shot.to[1]-shot.from[1],shot.to[0]-shot.from[0])-Math.PI*.6);}
  for(const w of this.waves){const u=clamp(w.age/w.life),r=w.radius*u;root.SlimeEncounterVfx.draw(g,w.kind==='explosion'?2:0,Math.min(3,Math.floor(u*4)),w.x,w.y,Math.max(10,r*2),1-u*.5);}
 }
 drawEnemy(g,e){
  const a=e.action,preparing=a&&['stomp-prep','spit','fury-prep'].includes(a.kind),recovering=a?.kind==='recover'&&a.after==='stomp',kind=e.jumping||preparing||recovering?'hop':'crawl',phase=preparing?clamp(a.age/a.duration)*.18:recovering?.83+clamp(a.age/a.duration)*.17:e.jumping?(['stomp-air','bomb-air'].includes(a?.kind)?.18+clamp(e.jumpTimer/e.jumpDuration)*.65:clamp(e.jumpTimer/e.jumpDuration)):((e.crawlAge||0)/1.2)%1,frame=Math.min(15,Math.floor(phase*16)),pose=this.art[e.family||'green'][kind][frame],size=(e.renderSize||58)*(e.bodyInflation||1),scale=size/128;
  const air=(e.jumpZ||0)*(e.slimeType==='big'?42:e.action?.kind==='bomb-air'?34:20)*size/58;
  if(a?.kind==='evade'){for(let i=3;i>=1;i--){const t=Math.min(a.age,i*.025);g.save();g.globalAlpha=.08+(3-i)*.035;g.translate(e.x-a.vx*t,e.y-a.vy*t-air);g.rotate(e.angle);g.drawImage(pose.image,pose.x*scale,pose.y*scale,pose.image.width*scale,pose.image.height*scale);g.restore();}}
  if(e.rageTime>0||e.rallyTime>0){g.save();g.strokeStyle=e.rageTime>0?'#e8a359aa':'#bca87488';g.lineWidth=2;for(let i=0;i<3;i++){const t=e.age*6+i*2,dx=Math.cos(t)*size*.3,dy=Math.sin(t)*size*.2;g.beginPath();g.moveTo(e.x+dx,e.y+dy-air);g.lineTo(e.x+dx-Math.sin(e.angle)*9,e.y+dy-air+Math.cos(e.angle)*9);g.stroke();}g.restore();}
  g.save();g.translate(e.x,e.y-air);g.rotate(e.angle);g.drawImage(pose.image,pose.x*scale,pose.y*scale,pose.image.width*scale,pose.image.height*scale);
  if(e.shield)root.SlimeShield.draw(g,size*1.65,.78+.07*Math.sin(e.age*4));
  else if(e.shieldBrokenAt!==undefined&&e.age-e.shieldBrokenAt<.24){const q=(e.age-e.shieldBrokenAt)/.24;root.SlimeShield.draw(g,size*(1.65+q*.25),(1-q)*.75);}
  g.restore();
 }
 showcase(kind){const s=this.session,p=s.ctx.bodyCenter();s.enemies=[];this.reset();s.nextSpawn=Infinity;const types=kind==='elite'?['big']:kind==='poison'?['spitter','normal']:kind==='explosive'?['volatile','volatile']:kind==='guard'?['guardian','normal','normal','purple']:kind==='fury'?['red','normal','mini']:['big','spitter','volatile','blue','purple','red','normal'];for(let i=0;i<types.length;i++){const type=types[i];for(let n=0;n<20;n++){const a=(i/Math.max(types.length,3))*TAU+n*.17,r=220+n*12,x=p[0]+Math.cos(a)*r,y=p[1]+Math.sin(a)*r;if(s.terrain.canStand(x,y,35)){s.spawn(x,y,{...root.SlimeProfiles[type],specialCooldown:.5,jumpCooldown:2});break;}}}}
 install(){const s=this.session;if(!s.training)return;const nav=document.querySelector('main nav'),label=document.createElement('label');label.textContent='Encontro ';const select=document.createElement('select');for(const [id,name]of [['mixed','Misturado'],['elite','Brutamontes elite'],['poison','Cuspidora'],['explosive','Explosiva'],['guard','Guardiã e evasiva'],['fury','Vermelha e aliados']]){const o=document.createElement('option');o.value=id;o.textContent=name;select.append(o);}const button=document.createElement('button');button.textContent='Testar slimes';button.onclick=()=>{if(s.phase==='playing')this.showcase(select.value);button.blur();};label.append(select);nav.append(label,button);}
 snapshot(){return{metrics:{...this.metrics},shots:this.shots.map(s=>({...s})),zones:this.zones.map(z=>({...z})),waves:this.waves.map(w=>({...w}))};}
}
root.SlimeCombat=SlimeCombat;
})(window);
