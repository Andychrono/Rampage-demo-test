/* Autonomous auxiliaries: world-space trajectories, swept hits and bounded contact/DoT. */
(function(root){'use strict';
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Ground-control progression: level one leaves gaps; upgrades can overlap patches.
const frostLevels=Object.freeze([{count:1,radius:62,life:3.8},{count:1,radius:67,life:4.2},{count:2,radius:72,life:4.6},{count:2,radius:77,life:5},{count:3,radius:82,life:5.4}].map(Object.freeze));
const frostLevel=rank=>frostLevels[clamp(Math.floor(rank),1,5)-1];
const marshBellMelody=[
 {note:0,delay:0}, {note:2,delay:.12}, {note:4,delay:.24},
 {note:5,delay:.42}, {note:4,delay:.54}, {note:2,delay:.66},
 {note:3,delay:.84}, {note:1,delay:.96}, {note:4,delay:1.08}, {note:0,delay:1.26}
];
const stormRadii=Object.freeze([46,50,54,58,62]);
const settings=Object.freeze({'spectral-wolf':{interval:6.5,damage:23},'amber-seal':{interval:8,damage:24,radius:88},'marsh-bell':{interval:3.2},'arrow-rain':{interval:9,damage:16,radius:25},knives:{interval:1.6,damage:17,speed:420,radius:8,life:1.8},'royal-protection':{interval:0,damage:17},'arcane-spark':{interval:1.9,damage:25,speed:500,radius:12,life:1.7},'poison-spores':{interval:2.8,damage:8,speed:275,radius:14,life:2.6},'returning-axe':{interval:4.8,damage:25,speed:560,radius:40,life:4.1},'astral-spear':{interval:3.6,damage:32,speed:720,radius:11,life:1.35},'storm-call':{interval:3.4,damage:32,radius:46},'wandering-flames':{interval:4.8,damage:26,speed:300,life:2.6},'frost-crystals':{interval:6,damage:10,radius:62},'hungry-roots':{interval:6.5,damage:19,radius:38},meteor:{interval:7.5,damage:65,radius:78,magmaDamage:10},'guardian-totem':{interval:10,damage:14},'spectral-ravens':{interval:9,damage:13},'repulsion-seal':{interval:18,damage:16,radius:140}});
const zoneCycles=new Set(['amber-seal','storm-call','frost-crystals','meteor','hungry-roots','repulsion-seal']);
const summonCycles=new Set(['repulsion-seal','spectral-ravens','guardian-totem']);
const summonRecovery=.45;
function segment(a,b,e,r=0){const dx=b.x-a.x,dy=b.y-a.y,q=clamp(((e.x-a.x)*dx+(e.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return{q,hit:Math.hypot(e.x-a.x-dx*q,e.y-a.y-dy*q)<=e.radius+r};}
// Sweep the projectile in the target's frame of reference for this tick.
function movingSegment(a,b,target,radius=0){
 const px=target.previousX??target.x,py=target.previousY??target.y;
 const x=a.x-px,y=a.y-py,dx=b.x-target.x-x,dy=b.y-target.y-y;
 const reach=target.radius+radius,c=x*x+y*y-reach*reach;
 if(c<=0)return{hit:true,q:0};
 const speed=dx*dx+dy*dy,approach=x*dx+y*dy;
 const discriminant=approach*approach-speed*c;
 if(speed===0||approach>=0||discriminant<0)return{hit:false,q:1};
 const q=c/(-approach+Math.sqrt(discriminant));
 return{hit:q<=1,q};
}
// The hedge follows the player; contact is the annulus, not its empty center.
const rootRadii=Object.freeze([128,136,144,152,160]);
function bloodDemonActors(z,elapsed=z.age-z.delay){const area=z.visualArea||1,box=z.view||{x:z.x-960,y:z.y-540,width:1920,height:1080},actors=[];for(let i=0;i<16;i++){const direction=i*TAU/16,dx=Math.cos(direction),dy=Math.sin(direction),tx=Math.abs(dx)<1e-6?Infinity:((dx>0?box.x+box.width:box.x)-z.x)/dx,ty=Math.abs(dy)<1e-6?Infinity:((dy>0?box.y+box.height:box.y)-z.y)/dy,reach=(Math.max(100,Math.min(tx,ty))+80)*area,offset=((i*7)%16)*.012,localAge=elapsed-offset,q=clamp((localAge-.22)/(z.life-offset-.22),0,1);
// Monotonic lunges plus a shallow lateral crawl. Visual and damage share this exact path.
const travel=q+.025*Math.sin(q*6*Math.PI),radius=reach*travel,side=14*area*Math.sin(q*4*Math.PI)*Math.sin(q*Math.PI),dr=reach*(1+.15*Math.PI*Math.cos(q*6*Math.PI)),ds=14*area*(4*Math.PI*Math.cos(q*4*Math.PI)*Math.sin(q*Math.PI)+Math.PI*Math.sin(q*4*Math.PI)*Math.cos(q*Math.PI)),angle=direction+Math.atan2(ds,dr);actors.push({x:z.x+dx*radius-dy*side,y:z.y+dy*radius+dx*side,angle,direction,localAge,radius,reach});}return actors;}
function rootGeometry(z){const t=z.age-z.delay,left=z.life-t,growth=clamp(Math.min(t/.8,left/.8),0,1);return{radius:z.radius,halfWidth:3*(z.visualArea||1)+(z.halfWidth-3*(z.visualArea||1))*growth,growth};}
function rootContact(z,e,previousCenter){const a={x:(e.previousX??e.x)-(previousCenter?.x??z.x),y:(e.previousY??e.y)-(previousCenter?.y??z.y)},b={x:e.x-z.x,y:e.y-z.y},pad=rootGeometry(z).halfWidth+(e.radius||0),outer=z.radius+pad,inner=Math.max(0,z.radius-pad);return segment(a,b,{x:0,y:0,radius:outer}).hit&&Math.max(Math.hypot(a.x,a.y),Math.hypot(b.x,b.y))>=inner;}
function axePosition(o,age){const u=clamp(age/o.life,0,1),reach=o.reach||1100,width=reach*.19,cubic=(a,b,c,d,t)=>{const k=1-t;return k*k*k*a+3*k*k*t*b+3*k*t*t*c+t*t*t*d;};let x,y;if(u<=.5){const t=u/.5;x=cubic(0,reach*.75,reach,reach,t);y=cubic(0,0,-width*.1,width,t);}else if(u<=.88){const t=(u-.5)/.38;x=cubic(reach,reach,0,0,t);y=cubic(width,width*1.8,width*.8,0,t);}else{const t=(u-.88)/.12;x=cubic(0,0,-(o.backReach||reach)*.75,-(o.backReach||reach),t);y=0;}y*=o.curveSide||1;return{x:o.origin.x+Math.cos(o.angle)*x-Math.sin(o.angle)*y,y:o.origin.y+Math.sin(o.angle)*x+Math.cos(o.angle)*y};}

class RunPowers {
 constructor(session){this.session=session;this.reset();}
 reset(){for(const b of this.burns?.values()||[])b.enemy.burn=0;this.burns=new Map();this.dashTrails=[];this.spectralWolves=[];this.activeTrail=null;this.bellNotes=[];this.bellPlayingUntil=0;this.bellHitNote=0;this.bellImpacts=[];this.time=0;this.finalPowerEvents=[];this.orbitIntroAt=null;this.royals=[];this.royalNext=0;this.royalCenter=null;this.vfxEvents=[];this.pilotEvents=[];this.poisonEvents=[];this.flameEvents=[];this.ravenEvents=[];this.cooldowns={};this.objects=[];this.zones=[];this.summons=[];this.flashes=[];this.rains=[];this.orbitHits=new Map();this.activations={};this.hits={};this.serial=0;}
 get build(){return this.session.run;}
 get stats(){return this.build.stats();}
 powerStats(id){
  const cache=this._stepStats;
  if(!cache)return this.build.powerStats(id);
  return cache[id]??=(this.build.powerStats(id));
 }
 center(){const p=this.session.ctx.bodyCenter();return{x:p[0],y:p[1]};}
 forward(){const angle=this.session.ctx.facing?.();if(typeof angle==='number')return angle+Math.PI/2;const direction=this.session.ctx.player?.direction||'east';return({east:0,southeast:Math.PI/4,south:Math.PI/2,southwest:Math.PI*.75,west:Math.PI,northwest:-Math.PI*.75,north:-Math.PI/2,northeast:-Math.PI/4})[direction]??0;}
 randomPoint(distance=220,spread=2.8,origin=this.center()){const angle=this.forward()+(this.build.random()-.5)*spread,r=distance*(.7+this.build.random()*.6);return{x:origin.x+Math.cos(angle)*r,y:origin.y+Math.sin(angle)*r};}
 randomGroundPoint(distance=220){const origin=this.center();for(let i=0;i<12;i++){const angle=this.build.random()*TAU,r=distance*(.7+this.build.random()*.6),point={x:origin.x+Math.cos(angle)*r,y:origin.y+Math.sin(angle)*r};if(this.session.terrain.canStand(point.x,point.y))return point;}return null;}
 enemies(){if(this._updating){if(!this._updateTargets||this._updateEnemyCount!==this.session.enemies.length){this._updateTargets=[...this.session.enemies,...(this.session.forest?.damageables()||[])];this._updateEnemyCount=this.session.enemies.length;}return this._updateTargets.filter(e=>!e.dead);}return [...this.session.enemies,...(this.session.forest?.damageables()||[])].filter(e=>!e.dead);}
 visibleEnemies(includeBoss=false){this.session.follow?.();const b=this.rainBounds();return this.enemies().filter(e=>(!e.environment||(includeBoss&&e.kind==='king-puzzle'))&&!(e.hp<=0)&&Number.isFinite(e.x)&&Number.isFinite(e.y)&&e.x>=b.x&&e.x<=b.x+b.width&&e.y>=b.y&&e.y<=b.y+b.height);}
 nearestEnemy(){const p=this.center();let target=null,best=Infinity;for(const e of this.enemies()){if(e.environment||!Number.isFinite(e.x)||!Number.isFinite(e.y)||e.hp<=0)continue;const distance=(e.x-p.x)**2+(e.y-p.y)**2;if(distance<best){best=distance;target=e;}}return target;}
 count(id,rank){const base=id==='royal-protection'?[1,2,3,4,6][rank-1]:id==='frost-crystals'?frostLevel(rank).count:1+Math.floor((rank-1)/2);return Math.min(id==='royal-protection'?11:10,base+this.build.quantityBonus(id,base));}
 hurt(e,base,id,rank,options={}){if(e.dead)return;this.session.hit(e,base*(1+.28*(rank-1)),id,{...options,canCrit:options.canCrit!==false});this.hits[id]=(this.hits[id]||0)+1;}
 flash(x,y,color,radius=18){this.flashes.push({x,y,color,radius,age:0,life:.25});}
 projectile(id,rank,x,y,angle,options={}){const s=settings[id]||settings['arcane-spark'],stats=this.powerStats(id==='demon-fire'?'repulsion-seal':id);this.objects.push({id,rank,x,y,origin:{x,y},angle,speed:(s.speed||420)*stats.projectileSpeed,radius:(s.radius||7)*stats.area,visualScale:stats.area,age:0,life:(s.life||1.7)/stats.projectileSpeed,screenBounded:id!=='returning-axe',hit:new Set(),trail:[],...options});}
 zone(id,rank,x,y,options={}){if(!this.session.terrain.landAt(x,y))return false;const s=settings[id],stats=this.powerStats(id);this.zones.push({id,rank,x,y,radius:(s.radius||48)*stats.area,damage:s.damage,visualArea:stats.area,age:0,delay:0,life:1,hit:new Set(),ticks:new Map(),...(id==='meteor'?{skyStartY:Math.min((this.session.camera?.y??this.rainBounds().y)-100*stats.area,y-200)}:{}),...(id==='storm-call'?{skyStartY:this.rainBounds().y-110}:{}),...options});return true;}
 executionActive(id){
  if(zoneCycles.has(id)&&this.zones.some(zone=>zone.id===id))return true;
  if(summonCycles.has(id))return this.summons.some(actor=>actor.id===id);
  if(id==='spectral-wolf')return this.spectralWolves.length>0;
  if(id==='arrow-rain')return this.rains.length>0;
  if(id==='returning-axe')return this.objects.some(object=>object.id===id&&!object.expired);
  if(id==='marsh-bell')return this.time<this.bellPlayingUntil;
  return false;
 }
 cast(id,rank){
 if(this.executionActive(id))return false;
 if(id==='spectral-wolf')return this.castSpectralWolf(rank);
 if(id==='marsh-bell')return this.castMarshBell(rank,this.center());
 const zonesBefore=this.zones.length,summonsBefore=this.summons.length;
 const stats=this.powerStats(id),target=id==='arcane-spark'?this.nearestEnemy():null;if(id==='arcane-spark'&&!target)return false;
 const socket=['arcane-spark','poison-spores','wandering-flames'].includes(id)?this.session.ctx.powerOrigin?.(id):null,p=socket?{x:socket[0],y:socket[1]}:this.center(),s=settings[id],n=this.count(id,rank),angle=target?Math.atan2(target.y-p.y,target.x-p.x):this.forward()+(this.build.random()-.5)*.7;
 if(id==='arrow-rain'){
  const base=[3,5,8,12,18][rank-1];
  const total=Math.max(1,Math.round((base+this.build.quantityBonus(id,base))*stats.duration));
  const volley=this.rainVolley(total);
  if(!volley.targets.length)return false;
  this.rains.push({...volley,rank,age:0,life:(1.8+rank*.1)*stats.duration,nextDrop:0,total,emitted:0,area:stats.area,drops:[],bounds:null});
 }
 else if(['knives','arcane-spark','poison-spores','returning-axe','astral-spear'].includes(id)){
  for(let i=0;i<n;i++){const spread=id==='arcane-spark'?0:(i-(n-1)/2)*(id==='knives'?.16:.24),direction=id==='returning-axe'?this.forward()+spread:angle+spread;this.projectile(id,rank,p.x,p.y,direction,{pierce:id==='astral-spear'||id==='returning-axe',damage:s.damage,curveSide:this.build.random()<.5?-1:1,...(id==='returning-axe'?{reach:.8*this.rayReach(p,direction),backReach:this.rayReach(p,direction+Math.PI)+160*stats.area}:{})});}
 }else if(id==='storm-call'){
  const total=n+2;
  const volley=this.rainVolley(total);
  if(!volley.targets.length)return false;
  const radius=stormRadii[clamp(Math.floor(rank),1,5)-1]*stats.area;
  for(let i=0;i<total;i++){
   const target=volley.targets[i];
   const point=target||this.rainGroundPoint(volley.castBounds);
   if(!point)continue;
   this.zone(id,rank,point.x,point.y,{
    delay:.32+i*.075,life:.58,damage:s.damage,radius,target,targetId:target?.id,volley
   });
  }
 }else if(id==='hungry-roots'){
  if(!this.castHungryRoots(rank,p,stats))return false;
 }else if(id==='wandering-flames'){
  const targets=this.spellTargets(p,470).slice(0,n);
  if(!targets.length)return false;
  for(const enemy of targets){
   const direction=Math.atan2(enemy.y-p.y,enemy.x-p.x);
   this.projectile(id,rank,p.x,p.y,direction,{
    radius:(23+2*(rank-1))*stats.area,
    visualScale:(1+.07*(rank-1))*stats.area,
    life:s.life*stats.duration
   });
  }
 }else if(['frost-crystals','meteor'].includes(id)){
  const frost=id==='frost-crystals'?frostLevel(rank):null,frozenThisCast=frost?new Set():null;
  const meteorTargets=frost?[]:this.visibleEnemies(true).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
  for(let i=0;i<Math.min(n,10);i++){const point=frost?this.randomGroundPoint():(meteorTargets[i]||this.randomGroundPoint(230));if(!point)continue;const x=point.x,y=point.y,duration=(frost?frost.life:4)*stats.duration;this.zone(id,rank,x,y,{delay:id==='meteor'?.8:.25,life:duration,damage:s.damage,...(frost?{radius:frost.radius*stats.area,hit:frozenThisCast}:{})});}
 }else if(id==='guardian-totem'){
  for(let i=0;i<Math.min(n,10);i++){const a=angle+Math.PI/2+i*TAU/Math.min(n,10),x=p.x+Math.cos(a)*85,y=p.y+Math.sin(a)*85;if(this.session.terrain.canStand(x,y))this.summons.push({id,rank,x,y,age:0,life:5*stats.duration,fire:0,angle:this.build.random()*TAU,shotIndex:0});}
 }else if(id==='spectral-ravens'){
  for(let i=0;i<Math.min(n,10);i++)this.summons.push({id,rank,x:p.x+Math.cos(i*2.4)*35,y:p.y+Math.sin(i*2.4)*35,age:0,life:10*stats.duration,fire:0,visualScale:stats.area,angle:angle+i*.7,turnSide:i%2?-1:1,waypoint:this.randomPoint(260,TAU),ticks:new Map(),serial:++this.serial});
 }else if(id==='amber-seal'){
  if(!this.session.terrain.canStand(p.x,p.y))return false;
  if(!this.zone(id,rank,p.x,p.y,{delay:.45,life:18,radius:(s.radius+7*(rank-1))*stats.area,triggerRadius:(34+2*(rank-1))*stats.area}))return false;
 }else if(id==='repulsion-seal'){this.zone(id,rank,p.x,p.y,{delay:4.6,life:2,damage:0,visualArea:stats.area});}
 if(zoneCycles.has(id)&&this.zones.length===zonesBefore)return false;
 if(id==='guardian-totem'&&this.summons.length===summonsBefore)return false;
 root.ArcanePilot?.cast(this,id,p,angle);root.PoisonPowerArt?.cast(this,id,p,angle);if(['arcane-spark','poison-spores','wandering-flames'].includes(id))root.GameAudio?.play('magic',{x:p.x,y:p.y,volume:.3,cooldown:.12});this.activations[id]=(this.activations[id]||0)+1;return true;}
 castHungryRoots(rank,point,stats){
  const id='hungry-roots',level=clamp(rank,1,5)-1;
  const reach=(264+30*level)*stats.area,radius=(12+1.8*level)*stats.area;
  const start=(this.session.ctx.player?.size??150)*.32+8;
  const heading=this.forward(),base=2+level;
  const arms=base+this.build.quantityBonus(id,base);
  const side=this.activations[id]%2?-1:1;
  const offsets=[0,Math.PI,Math.PI/2,-Math.PI/2,Math.PI/4,-3*Math.PI/4,-Math.PI/4,3*Math.PI/4];
  const hit=new Set(),startCount=this.zones.length;
  for(const [index,offset] of offsets.slice(0,arms).entries()){
   const angle=heading+offset*side,dx=Math.cos(angle),dy=Math.sin(angle);
   let length=0;
   const steps=Math.ceil(reach/10);
   for(let i=1;i<=steps;i++){
    const distance=reach*i/steps;
    if(!this.session.terrain.landAt(point.x+dx*distance,point.y+dy*distance))break;
    length=distance;
   }
   if(length-start<14)continue;
   const laneCount=length-start<112*stats.area?1:2;
   const laneLength=(length-start)/(laneCount+(laneCount-1)*.42);
   const lanes=Array.from({length:laneCount},(_,i)=>{
    const entry=start+i*laneLength*1.42;
    return {entry,exit:entry+laneLength};
   });
   const growthTime=1.52,bodyLength=68*stats.area;
   const speed=(length-start)/growthTime;
   const delay=index<2?0:.075*(index-1);
   this.zone(id,rank,point.x,point.y,{
    radius,angle,dx,dy,length,lanes,bodyLength,speed,delay,rootStart:start,
    life:growthTime+.9*stats.duration,hit
   });
  }
  return this.zones.length>startCount;
 }
 rootHits(z,elapsed,stats){
  const head=z.rootStart+z.speed*elapsed,tail=head-z.bodyLength;
  for(const {entry,exit} of z.lanes){
   const start=Math.max(entry,tail),end=Math.min(exit,head);
   if(end<=start)continue;
   const from={x:z.x+z.dx*start,y:z.y+z.dy*start};
   const to={x:z.x+z.dx*end,y:z.y+z.dy*end};
   const left=Math.min(from.x,to.x)-z.radius,right=Math.max(from.x,to.x)+z.radius;
   const top=Math.min(from.y,to.y)-z.radius,bottom=Math.max(from.y,to.y)+z.radius;
   for(const e of this.enemies()){
    const r=e.radius||0;
    if(e.x<left-r||e.x>right+r||e.y<top-r||e.y>bottom+r||
       z.hit.has(e.id)||!this.isSpellTarget(e)||!segment(from,to,e,z.radius).hit)continue;
    z.hit.add(e.id);
    this.hurt(e,z.damage,z.id,z.rank,{knockback:0});
    this.session.applyStatus?.(e,'root',(.7+.12*(z.rank-1))*stats.duration);
   }
  }
 }
 isSpellTarget(e){
  return (!e.environment||e.kind==='king-puzzle')&&e.kind!=='witch-frog'&&e.hp>0&&
   !(e.kind==='king-puzzle'&&e.action?.kind==='jump'&&e.action.age>=.45&&!e.action.hit);
 }
 spellTargets(origin,range){
  return this.enemies().filter(e=>this.isSpellTarget(e)&&
   (e.x-origin.x)**2+(e.y-origin.y)**2<=range**2
  ).sort((a,b)=>(a.x-origin.x)**2+(a.y-origin.y)**2-((b.x-origin.x)**2+(b.y-origin.y)**2));
 }
 stepWanderingFlame(o,dt){
  if(o.age>=o.life||this.outsideView(o)){o.expired=true;return;}
  const dx=Math.cos(o.angle)*o.speed*dt,dy=Math.sin(o.angle)*o.speed*dt;
  const next={x:o.x+dx,y:o.y+dy};
  for(const enemy of this.enemies()){
   if(o.hit.has(enemy.id)||!this.isSpellTarget(enemy))continue;
   const reach=o.radius+enemy.radius,ex=enemy.previousX??enemy.x,ey=enemy.previousY??enemy.y;
   if(Math.max(ex,enemy.x)<Math.min(o.x,next.x)-reach||Math.min(ex,enemy.x)>Math.max(o.x,next.x)+reach||
      Math.max(ey,enemy.y)<Math.min(o.y,next.y)-reach||Math.min(ey,enemy.y)>Math.max(o.y,next.y)+reach)continue;
   if(!movingSegment(o,next,enemy,o.radius).hit)continue;
   o.hit.add(enemy.id);
   this.hurt(enemy,settings[o.id].damage,o.id,o.rank,{origin:[o.x,o.y],knockback:0});
   root.FlamePowerArt?.contact(this,enemy.x,enemy.y,o.angle);
  }
  Object.assign(o,next);
 }
 processAmberSeal(z,dt,stats){
  if(z.triggerAge!=null){z.triggerAge+=dt;if(z.triggerAge>=.45)z.age=z.delay+z.life;return;}
  const targets=this.spellTargets(z,z.radius+130);
  if(!targets.some(e=>segment({x:e.previousX??e.x,y:e.previousY??e.y},e,{x:z.x,y:z.y,radius:z.triggerRadius},e.radius).hit))return;
  z.triggerAge=0;
  z.life=Math.max(z.life,z.age-z.delay+.45);
  for(const e of targets){
   if(Math.hypot(e.x-z.x,e.y-z.y)>z.radius+e.radius)continue;
   if(!e.shield)this.hurt(e,z.damage,z.id,z.rank,{knockback:0});
   this.session.stunFromAmber?.(e,(.9+.17*(z.rank-1))*stats.duration);
  }
  root.GameAudio?.play('zap',{x:z.x,y:z.y,volume:.38,cooldown:.2});
 }
 // Targets are stable during this simulation substep; health/death stay live.
 // Never retain the list across substeps, resets, or exceptions.
 startVenomDash(){
  const rank=this.build.powers['venom-dash'];
  if(!rank)return;
  const {area,duration,damage}=this.powerStats('venom-dash');
  const trail={last:this.center(),segments:[],hit:new Set(),radius:(15+2*(rank-1))*area,
   life:(1.7+.15*(rank-1))*duration,poison:(2+.25*(rank-1))*duration,tickDamage:3*(1+.25*(rank-1))*damage};
  this.dashTrails.push(trail);
  this.dashTrails=this.dashTrails.slice(-6);
  this.activeTrail=trail;
  this.activations['venom-dash']=(this.activations['venom-dash']||0)+1;
 }
 updateNewPowers(dt,p){
  const trail=this.activeTrail;
  if(trail){
   if(Math.hypot(p.x-trail.last.x,p.y-trail.last.y)>.1){
    trail.segments.push({a:trail.last,b:p,end:this.time+trail.life});
    trail.last=p;
   }
   if(!this.session.ctx.dash.active)this.activeTrail=null;
  }
  for(const path of this.dashTrails){
   path.segments=path.segments.filter(segment=>segment.end>this.time);
   if(!path.segments.length)continue;
   for(const enemy of this.session.enemies){
    if(enemy.dead||enemy.environment||path.hit.has(enemy))continue;
    if(!path.segments.some(({a,b})=>segment(a,b,enemy,path.radius).hit))continue;
    path.hit.add(enemy);
    this.session.poison(enemy,path.poison,path.tickDamage);
    this.hits['venom-dash']=(this.hits['venom-dash']||0)+1;
   }
  }
  this.dashTrails=this.dashTrails.filter(path=>path===this.activeTrail||path.segments.length);
  this.updateBellNotes(dt);
  this.updateSpectralWolves(dt);
 }
 castSpectralWolf(rank){
  const id='spectral-wolf',origin=this.center(),radius=320+40*(rank-1);
  let closest=radius*radius,target=null;
  for(const enemy of this.visibleEnemies()){
   const distance=(enemy.x-origin.x)**2+(enemy.y-origin.y)**2;
   if(distance<=closest){target=enemy;closest=distance;}
  }
  if(!target)return false;
  const {area}=this.powerStats(id);
  const bearing=Math.atan2(target.y-origin.y,target.x-origin.x);
  const offsets=rank===5?[-.92,.92]:[-.67];
  for(const [index,offset] of offsets.entries()){
   const startAngle=bearing+Math.PI+offset;
   const x=origin.x+Math.cos(startAngle)*46,y=origin.y+Math.sin(startAngle)*46;
   const start=this.session.terrain.landAt(x,y)?{x,y}:origin;
   const angle=Math.atan2(target.y-start.y,target.x-start.x);
   const reach=Math.hypot(target.x-start.x,target.y-start.y)+72;
   this.spectralWolves.push({...start,angle,reach,rank,area,age:-index*.28,
    travel:0,fadeAge:null,hit:new Set()});
  }
  this.activations[id]=(this.activations[id]||0)+1;
  return true;
 }
 updateSpectralWolves(dt){
  if(!this.spectralWolves.length)return;
  const id='spectral-wolf';
  this.spectralWolves=this.spectralWolves.filter(wolf=>{
   wolf.age+=dt;
   if(wolf.age<=.11)return true;
   if(wolf.fadeAge!==null){wolf.fadeAge+=dt;return wolf.fadeAge<.28;}
   const distance=Math.min(640*Math.min(dt,wolf.age-.11),wolf.reach-wolf.travel);
   const next={x:wolf.x+Math.cos(wolf.angle)*distance,y:wolf.y+Math.sin(wolf.angle)*distance};
   if(!this.session.terrain.landAt(next.x,next.y)){wolf.fadeAge=0;return true;}
   for(const enemy of this.session.enemies){
    if(enemy.dead||enemy.environment||wolf.hit.has(enemy))continue;
    if(!movingSegment(wolf,next,enemy,18*wolf.area).hit)continue;
    wolf.hit.add(enemy);
    this.hurt(enemy,settings[id].damage,id,wolf.rank,{origin:[wolf.x,wolf.y],knockback:0});
    this.flash(enemy.x,enemy.y,'#97dcff',14*wolf.area);
   }
   Object.assign(wolf,next);
   wolf.travel+=distance;
   if(wolf.travel>=wolf.reach-1e-8)wolf.fadeAge=0;
   return true;
  });
 }
 drawSpectralWolves(ctx){
  const art=root.WolfArt;
  if(!art?.ready)return;
  for(const wolf of this.spectralWolves){
   if(wolf.age<=0)continue;
   const opacity=.86*Math.min(1,wolf.age/.11)*(1-(wolf.fadeAge??0)/.28);
   const dx=Math.cos(wolf.angle),dy=Math.sin(wolf.angle);
   ctx.save();
   for(let echo=3;echo>=0;echo--){
    const distance=echo*18;
    if(distance>wolf.travel)continue;
    ctx.globalAlpha=opacity*(echo ? .27/echo : 1);
    art.draw(ctx,{
     x:wolf.x-dx*distance,y:wolf.y-dy*distance,angle:wolf.angle-Math.PI/2,
     wolfVariant:'gray',wolfMode:'run',wolfPhase:(wolf.travel-distance)/100%1,
     renderSize:100*wolf.area,spectral:true
    });
   }
   ctx.restore();
  }
 }
 castMarshBell(rank,p){
  const base=rank===5?marshBellMelody:Array.from({length:rank+1},(_,note)=>({note,delay:note*.105}));
  const extra=this.build.quantityBonus('marsh-bell',base.length);
  const notes=[...base,...Array.from({length:extra},(_,i)=>({note:i,delay:base.at(-1).delay+.12*(i+1)}))];
  const {area}=this.powerStats('marsh-bell');
  const cast=this.activations['marsh-bell']||0,start=this.forward()+cast*2.399963;
  for(const [index,{note}] of notes.entries()){
   const angle=start+index*TAU/notes.length;
   this.bellNotes.push({...p,note,angle,rank,age:0,size:12*area,hit:false});
  }
  this.bellPlayingUntil=this.time+notes.at(-1).delay+.18;
  root.GameAudio?.bell?.(notes);
  this.activations['marsh-bell']=cast+1;
  return true;
 }
 updateBellNotes(dt){
  this.bellImpacts=this.bellImpacts.filter(impact=>(impact.age+=dt)<.3);
  if(!this.bellNotes.length)return;
  const targets=this.enemies().filter(enemy=>!enemy.environment||enemy.kind==='king-puzzle');
  this.bellNotes=this.bellNotes.filter(note=>{
   const move=dt*470;
   const next={x:note.x+Math.cos(note.angle)*move,y:note.y+Math.sin(note.angle)*move};
   let target=null,first=Infinity;
   for(const enemy of note.hit?[]:targets){
    if(enemy.dead)continue;
    const impact=movingSegment(note,next,enemy,note.size*.7);
    if(impact.hit&&impact.q<first){target=enemy;first=impact.q;}
   }
   if(target){
    this.hurt(target,7,'marsh-bell',note.rank,{origin:[note.x,note.y],knockback:38+9*(note.rank-1)});
    this.bellImpacts.push({x:target.x,y:target.y,note:note.note,age:0});
    root.GameAudio?.bell?.([{note:this.bellHitNote++%8,delay:0,accent:true}]);
    note.hit=true;
   }
   Object.assign(note,next);note.age+=dt;
   const {camera,viewport}=this.session,margin=note.size+40;
   return next.x>=camera.x-margin&&next.y>=camera.y-margin&&
    next.x<=camera.x+viewport.width+margin&&next.y<=camera.y+viewport.height+margin;
  });
 }
 drawNewPowers(ctx){
  if(!this.dashTrails.length&&!this.bellNotes.length&&!this.bellImpacts.length)return;
  ctx.save();
  const mist=this.session.forest?.sporeMist;
  if(mist?.length)for(const trail of this.dashTrails)this.drawVenomMist(ctx,trail,mist);
  for(const note of this.bellNotes)this.drawBellNote(ctx,note);
  for(const impact of this.bellImpacts)this.drawBellImpact(ctx,impact);
  ctx.restore();
 }
 drawVenomMist(ctx,trail,mist){
  const size=trail.radius*4.4,spacing=trail.radius*.82;
  let carry=0,index=0;
  for(const {a,b,end} of trail.segments){
   const length=Math.hypot(b.x-a.x,b.y-a.y);
   const age=Math.max(0,this.time-(end-trail.life));
   for(let at=carry;at<length;at+=spacing){
    const t=at/length,frame=(Math.floor(age*10)+index++*3)%mist.length;
    const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
    ctx.globalAlpha=.76*Math.min(1,(end-this.time)/.52);
    ctx.drawImage(mist[frame],x-size/2,y-size/2,size,size);
   }
   carry=((carry-length)%spacing+spacing)%spacing;
  }
 }
 drawBellNote(ctx,note){
  const colors=['#ff787e','#ffb34c','#ffe371','#92ed8b','#52e0ed','#8e9eff','#e995ff'];
  const color=colors[note.note],fade=Math.min(1,.4+note.age*8);
  ctx.save();
  ctx.translate(note.x,note.y);
  ctx.globalAlpha=fade*.75;
  const dx=Math.cos(note.angle),dy=Math.sin(note.angle);
  const trail=ctx.createLinearGradient(0,0,-dx*37,-dy*37);
  trail.addColorStop(0,color);trail.addColorStop(1,'transparent');
  ctx.strokeStyle=trail;ctx.lineWidth=4;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-dx*17-dy*7,-dy*17+dx*7,-dx*37,-dy*37);ctx.stroke();
  ctx.rotate(.18*Math.sin(note.age*12)+dx*.27);
  ctx.scale(note.size/12,note.size/12);
  ctx.globalAlpha=fade;
  ctx.shadowColor=color;ctx.shadowBlur=12;
  ctx.strokeStyle='#1a132a';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(4,7);ctx.lineTo(4,-13);ctx.quadraticCurveTo(8,-8,14,-6);ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(-1,8,6,4.3,-.43,0,TAU);ctx.fill();
  ctx.shadowBlur=0;ctx.fillStyle='#fff7de';ctx.beginPath();ctx.ellipse(-2,7,2.5,1.2,-.43,0,TAU);ctx.fill();
  ctx.restore();
 }
 drawBellImpact(ctx,impact){
  const colors=['#ff787e','#ffb34c','#ffe371','#92ed8b','#52e0ed','#8e9eff','#e995ff'];
  const t=impact.age/.3;
  ctx.globalAlpha=1-t;
  ctx.strokeStyle=colors[impact.note];ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(impact.x,impact.y,7+25*t,0,TAU);ctx.stroke();
 }
 update(dt){
  this._updating=true;
  this._stepStats=Object.create(null);
  try{return this.updateStep(dt);}
  finally{this._updating=false;this._updateTargets=null;this._stepStats=null;}
 }
 updateStep(dt){this.session.follow?.();this.time+=dt;root.ArcanePilot?.step(this,dt);root.PoisonPowerArt?.step(this,dt);root.FlamePowerArt?.step(this,dt);root.RavenPowerArt?.step(this,dt);root.RemainingPowerArt?.step(this,dt);this.updateBurns(dt);const p=this.center();
 this.updateNewPowers(dt,p);
 const cooldownStep=dt/(this.build.frenzyBoost==='frenzy-cadence'?.75:1);
 for(const [id,rank] of Object.entries(this.build.powers)){
  if(id===this.build.initialPower||id==='venom-dash')continue;
  if(id==='royal-protection'){
   this.orbit(dt,rank,p);
   continue;
  }
  let remaining=Math.max(0,(this.cooldowns[id]||0)-cooldownStep);
  if(summonCycles.has(id)&&this.executionActive(id))remaining=Math.max(remaining,summonRecovery);
  if(remaining<=1e-8&&this.cast(id,rank)){
   const stats=this.powerStats(id);
   remaining=settings[id].interval/(stats.attackSpeed*(1+.06*(rank-1)));
  }
  this.cooldowns[id]=remaining;
 }
 this.updateRain(dt);
 for(const o of this.objects){const s=this.powerStats(o.id==='demon-fire'?'repulsion-seal':o.id);o.age+=dt;const before={x:o.x,y:o.y};o.trail.push(before);if(o.trail.length>7)o.trail.shift();
  if(o.id==='wandering-flames'){this.stepWanderingFlame(o,dt);continue;}
  if(o.id==='returning-axe'){if(!o.returning)o.reach=.8*this.rayReach(o.origin,o.angle);o.backReach=this.rayReach(o.origin,o.angle+Math.PI)+160*(o.visualScale||1);if(o.age>=o.life*.5&&!o.returning){o.returning=true;o.hit.clear();}Object.assign(o,axePosition(o,o.age));}else{o.x+=Math.cos(o.angle)*o.speed*dt;o.y+=Math.sin(o.angle)*o.speed*dt;}
  const impacts=[];for(const e of this.enemies()){if(o.hit.has(e.id))continue;const reach=o.radius+e.radius;const ex=e.previousX??e.x,ey=e.previousY??e.y;if(Math.max(ex,e.x)<Math.min(before.x,o.x)-reach||Math.min(ex,e.x)>Math.max(before.x,o.x)+reach||Math.max(ey,e.y)<Math.min(before.y,o.y)-reach||Math.min(ey,e.y)>Math.max(before.y,o.y)+reach)continue;const h=movingSegment(before,o,e,o.radius);if(h.hit)impacts.push({e,...h});}impacts.sort((a,b)=>a.q-b.q);
  for(const h of impacts){o.hit.add(h.e.id);if(['astral-spear','returning-axe','knives'].includes(o.id))root.RemainingPowerArt?.contact(this,o.id,h.e.x,h.e.y,o.angle);this.hurt(h.e,o.damage,o.id==='totem-bolt'?'guardian-totem':o.id==='demon-fire'?'repulsion-seal':o.id,o.rank,{origin:[before.x,before.y]});if(o.id==='poison-spores')root.PoisonPowerArt?.contact(this,h.e.x,h.e.y,o.angle);if(o.id==='demon-fire')root.FlamePowerArt?.contact(this,h.e.x,h.e.y,o.angle);if(!['arcane-spark','poison-spores','demon-fire','astral-spear','returning-axe','knives'].includes(o.id))this.flash(h.e.x,h.e.y,o.id==='poison-spores'?'#a3ef80':'#e9d2fc');if(o.id==='demon-fire'&&!h.e.dead)this.applyBurn(h.e,o.rank);if(o.id==='poison-spores'&&!h.e.dead)this.session.poison(h.e,4.5*s.duration,5*(1+.28*(o.rank-1))*s.damage);if(!o.pierce&&(!h.e.environment||h.e.kind==='king-puzzle')){o.expired=true;break;}}
  if(o.id==='poison-spores')root.PoisonPowerArt?.trail(this,o);
  if(!o.expired&&(o.screenBounded?this.outsideView(o):o.age>=o.life)){if(o.id==='poison-spores')root.PoisonPowerArt?.fade(this,o);if(o.id==='arcane-spark')root.ArcanePilot?.fade(this,o.x,o.y,o.angle);o.expired=true;}if(o.id==='arcane-spark'&&o.expired)root.ArcanePilot?.fadeWake(this,o);
 }
 for(const z of this.zones){const s=this.powerStats(z.id);z.age+=dt;if(z.id==='storm-call'&&!z.fired)this.trackRainTarget(z);if(z.age<z.delay)continue;const elapsed=z.age-z.delay;
  if(z.id==='meteor'){if(elapsed>=z.life)continue;const touching=this.enemies().filter(e=>(e.x-z.x)**2+(e.y-z.y)**2<=(z.radius+e.radius)**2);if(!z.fired){z.fired=true;for(const e of touching){this.hurt(e,z.damage,z.id,z.rank,{origin:[z.x,z.y]});z.ticks.set(e.id,this.time+.5);}}if(elapsed>=.35)for(const e of touching)if(!e.dead&&this.time>=(z.ticks.get(e.id)||0)){z.ticks.set(e.id,this.time+.5);this.hurt(e,settings.meteor.magmaDamage,z.id,z.rank,{canCrit:false,knockback:0});}}
  else if(z.id==='amber-seal'){this.processAmberSeal(z,dt,s);}
  else if(z.id==='storm-call'){if(!z.fired){z.fired=true;root.GameAudio?.play('zap',{x:z.x,y:z.y,volume:.35,cooldown:.16});if(z.target)this.rainImpact(z,z.volley,z.id,z.rank,z.damage,z.radius);}}
  else if(z.id==='repulsion-seal'){if(!z.burst){z.burst=true;this.spawnPactDemons(z);root.GameAudio?.play('magic',{x:z.x,y:z.y,volume:.42,cooldown:1});}}

  else if(z.id==='hungry-roots'){this.rootHits(z,elapsed,s);}
  else for(const e of this.enemies()){if(Math.hypot(e.x-z.x,e.y-z.y)>z.radius*Math.min(1,elapsed/(z.id==='frost-crystals'?.45:.18),(z.life-elapsed)/.45)+e.radius)continue;if(z.id==='frost-crystals'){if(!e.elite&&e.kind!=='king-puzzle')e.slow=Math.max(e.slow||0,.15);if(!z.hit.has(e.id)){z.hit.add(e.id);this.session.applyStatus?.(e,'freeze',.45);}}if(this.time>=(z.ticks.get(e.id)||0)){z.ticks.set(e.id,this.time+.6);this.hurt(e,z.damage,z.id,z.rank,{canCrit:false,knockback:0});}}
 }
 for(const a of this.summons){const s=this.powerStats(a.id);a.age+=dt;a.fire-=dt;if(a.id==='repulsion-seal'){this.stepPactDemon(a,dt,p);continue;}
  if(a.id==='guardian-totem'){if(a.fire<=0){const direction=a.angle+a.shotIndex++*2.399963+(this.build.random()-.5)*.35;this.projectile('arcane-spark',a.rank,a.x,a.y,direction,{id:'totem-bolt',damage:settings[a.id].damage,pierce:false,speed:440*s.projectileSpeed,life:1.2/s.projectileSpeed});a.fire=.8/s.attackSpeed;}}
  else{const dive=Math.pow(Math.max(0,Math.sin(a.age*2.5+a.serial*1.3)),4),fromPlayer=Math.hypot(a.x-p.x,a.y-p.y);if(fromPlayer<380)a.returning=false;if(fromPlayer>620)a.returning=true;if(a.returning)a.waypoint={x:p.x,y:p.y};let distance=Math.hypot(a.waypoint.x-a.x,a.waypoint.y-a.y);if(distance<40&&!a.returning){const theta=Math.atan2(a.y-p.y,a.x-p.x)+(0.9+this.build.random()*1.7)*(a.turnSide||1),radius=120+this.build.random()*300;a.waypoint={x:p.x+Math.cos(theta)*radius,y:p.y+Math.sin(theta)*radius};distance=Math.hypot(a.waypoint.x-a.x,a.waypoint.y-a.y);}const desired=Math.atan2(a.waypoint.y-a.y,a.waypoint.x-a.x),turn=Math.atan2(Math.sin(desired-a.angle),Math.cos(desired-a.angle)),limit=(2.8+3*dive)*dt;a.angle+=clamp(turn,-limit,limit);a.displayAngle=a.angle;a.dive=dive;a.altitude=(26-19*dive)*(a.visualScale||1);const before={x:a.x,y:a.y},travel=Math.min(distance,(200+140*dive)*dt);a.x+=Math.cos(a.angle)*travel;a.y+=Math.sin(a.angle)*travel;a.wake??=[];a.wakeClock=(a.wakeClock||0)+dt;if(a.wakeClock>=1/30){a.wakeClock%=1/30;a.wake.push({x:a.x,y:a.y-a.altitude,time:this.time,angle:a.angle,frame:root.RavenPowerArt?.phase(a).index??0});}a.wake=a.wake.filter(w=>this.time-w.time<.45).slice(-16);a.ticks??=new Map();if(a.age>=.28&&a.life-a.age>.12)for(const e of this.enemies()){if(this.time<(a.ticks.get(e.id)||0)||!segment(before,a,e,20*(a.visualScale||1)).hit)continue;a.ticks.set(e.id,this.time+.6/s.attackSpeed);this.hurt(e,settings[a.id].damage,a.id,a.rank,{origin:[a.x,a.y],knockback:0});if(root.RavenPowerArt?.ready)root.RavenPowerArt.contact(this,a.x,a.y,a.angle);else this.flash(a.x,a.y,'#c19bff');}}

 }
 this.separatePactDemons(dt);this.objects=this.objects.filter(o=>!o.expired&&(o.screenBounded||o.age<o.life));this.pruneZones();this.summons=this.summons.filter(a=>a.age<a.life).slice(-40);for(const f of this.flashes)f.age+=dt;this.flashes=this.flashes.filter(f=>f.age<f.life).slice(-150);
 }
 pruneZones(){
  this.zones=this.zones.filter(z=>z.age<z.delay+z.life).slice(-90);
 }
 applyBurn(enemy,rank){if(enemy.dead||enemy.environment)return;const stats=this.powerStats('repulsion-seal'),damage=4*(1+.28*(rank-1))*stats.damage,duration=3*stats.duration,b=this.burns.get(enemy.id);if(b){b.left=Math.max(b.left,duration);b.damage=Math.max(b.damage,damage);}else this.burns.set(enemy.id,{enemy,left:duration,tick:.5,damage});enemy.burn=Math.max(enemy.burn||0,duration);}
 updateBurns(dt){for(const [id,b]of this.burns){const e=b.enemy;if(e.dead){e.burn=0;this.burns.delete(id);continue;}const step=Math.min(dt,b.left);b.left-=step;b.tick-=step;while(b.tick<=1e-8&&!e.dead){if(this.session.damage)this.session.damage(e,b.damage,'burn',undefined,0,false);else this.session.hit(e,b.damage,'repulsion-seal',{canCrit:false,knockback:0});this.hits['repulsion-seal']=(this.hits['repulsion-seal']||0)+1;b.tick+=.5;}e.burn=Math.max(0,b.left);if(b.left<=1e-8||e.dead){e.burn=0;this.burns.delete(id);}}}
 pactRandom(a){a.randomState=(Math.imul(a.randomState,1664525)+1013904223)>>>0;return a.randomState/4294967296;}
 spawnPactDemons(z){const count=Math.min(6,3+Math.floor((z.rank-1)/2)+this.build.quantityBonus('repulsion-seal')),{area,duration}=this.powerStats('repulsion-seal');for(let i=0;i<count;i++){let point=null;for(let attempt=0;attempt<20;attempt++){const angle=i*TAU/count+(this.build.random()-.5)*.18+(attempt%2?1:-1)*Math.floor(attempt/2)*.21,r=(282+attempt*7)*area,x=z.x+Math.cos(angle)*r,y=z.y+Math.sin(angle)*r;if(this.session.terrain.canStand(x,y)&&!this.summons.some(a=>a.id==='repulsion-seal'&&Math.hypot(a.x-x,a.y-y)<120*area)){point={x,y,angle};break;}}if(!point)continue;const serial=++this.serial,seed=((Math.imul(serial,2654435761)^Math.floor(this.build.random()*4294967295))>>>0)||1;this.summons.push({id:'repulsion-seal',rank:z.rank,x:point.x,y:point.y,spawnX:point.x,spawnY:point.y,angle:point.angle,displayAngle:point.angle,emergeAngle:point.angle,age:-i*.18,emergeDuration:1.6,exitDuration:.65,exitAt:1.6+12*duration,life:1.6+12*duration+.65,fire:2+i*.27,walkDistance:0,castAge:null,visualArea:area,serial,randomState:seed,pace:92+(seed%1900)/100,goal:null,roamClock:0});}}
 separatePactDemons(dt){const actors=this.summons.filter(a=>a.id==='repulsion-seal'&&a.age>=a.emergeDuration&&a.age<a.exitAt);for(let pass=0;pass<3;pass++)for(let i=0;i<actors.length;i++)for(let j=i+1;j<actors.length;j++){const a=actors[i],b=actors[j],min=60*((a.visualArea||1)+(b.visualArea||1))/2,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=min)continue;const t=d>.001?Math.atan2(dy,dx):(a.serial*2.399963+b.serial*.7),push=Math.min((min-d)/2,120*dt),ux=Math.cos(t)*push,uy=Math.sin(t)*push;for(const [o,side]of [[a,-1],[b,1]]){const x=o.x+ux*side,y=o.y+uy*side;if(this.session.terrain.canStand(x,y)){o.walkDistance+=Math.hypot(x-o.x,y-o.y);o.x=x;o.y=y;}o.roamClock=Math.min(o.roamClock,.25);}}}
 stepPactDemon(a,dt,p){if(a.age<(a.emergeDuration||1.6)||a.age>=(a.exitAt??a.life))return;const s=this.powerStats(a.id),handScale=(a.visualArea||1)*100/88;a.castAge=a.castAge==null?null:a.castAge+dt;
 if(a.castAge!=null){a.displayAngle=a.castAngle;if(a.pendingShot&&a.castAge>=.22){const angle=a.castAngle,dx=Math.cos(angle),dy=Math.sin(angle),x=a.x+dx*25*handScale-dy*19*handScale,y=a.y+dy*25*handScale+dx*19*handScale;this.projectile('demon-fire',a.rank,x,y,a.shotAngle,{damage:settings['repulsion-seal'].damage,radius:8*s.area,speed:390*s.projectileSpeed,pierce:false,sourceSerial:a.serial});a.pendingShot=false;root.GameAudio?.play('magic',{x,y,volume:.15,cooldown:.12});}if(a.castAge<.44)return;a.castAge=null;}
 if(a.fire<=0){let target=null,best=620*620;for(const e of this.visibleEnemies()){const d=(e.x-a.x)**2+(e.y-a.y)**2;if(d<best){best=d;target=e;}}if(target){a.castAngle=Math.atan2(target.y-a.y,target.x-a.x);const dx=Math.cos(a.castAngle),dy=Math.sin(a.castAngle),ox=a.x+dx*25*handScale-dy*19*handScale,oy=a.y+dy*25*handScale+dx*19*handScale;a.shotAngle=Math.atan2(target.y-oy,target.x-ox);a.pendingShot=true;a.castAge=0;a.displayAngle=a.castAngle;a.fire=(1.45+this.pactRandom(a)*.3)/(s.attackSpeed*(1+.06*(a.rank-1)));return;}}
 a.roamClock-=dt;const distance=a.goal?Math.hypot(a.goal.x-a.x,a.goal.y-a.y):0,far=Math.hypot(a.x-p.x,a.y-p.y)>760;
 if(!a.goal||distance<22||a.roamClock<=0||far){a.goal=null;for(let i=0;i<14;i++){const t=far?Math.atan2(p.y-a.y,p.x-a.x)+(this.pactRandom(a)-.5)*1.1:a.angle+(this.pactRandom(a)-.5)*TAU,r=100+this.pactRandom(a)*170,x=a.x+Math.cos(t)*r,y=a.y+Math.sin(t)*r;if(this.session.terrain.canStand(x,y)&&!this.summons.some(b=>b!==a&&b.id==='repulsion-seal'&&Math.hypot(b.x-x,b.y-y)<105*(a.visualArea||1))){a.goal={x,y};break;}}a.roamClock=1.3+this.pactRandom(a)*2;}
 if(!a.goal)return;let vx=a.goal.x-a.x,vy=a.goal.y-a.y;const length=Math.hypot(vx,vy)||1;vx/=length;vy/=length;for(const b of this.summons){if(b===a||b.id!=='repulsion-seal'||b.age<0)continue;const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy),range=110*(a.visualArea||1);if(d>0&&d<range){const force=(range-d)/range*2.8;vx+=dx/d*force;vy+=dy/d*force;}}
 const desired=Math.atan2(vy,vx),turn=Math.atan2(Math.sin(desired-a.angle),Math.cos(desired-a.angle));a.angle+=clamp(turn,-3.5*dt,3.5*dt);const move=Math.min(length,(a.pace||100)*dt),x=a.x+Math.cos(a.angle)*move,y=a.y+Math.sin(a.angle)*move;if(this.session.terrain.canStand(x,y)){a.x=x;a.y=y;a.walkDistance+=move;}else{a.goal=null;a.roamClock=0;}a.displayAngle=a.angle;
 }
 royalSlot(time,index,count,center){const phase=time*1.8+index*TAU/count;return{x:center.x+Math.cos(phase)*112,y:center.y+Math.sin(phase)*112,angle:phase+Math.PI/2,phase};}
 orbit(dt,rank,p){const stats=this.powerStats('royal-protection'),scale=stats.area;if(!this.royalCenter)this.royalCenter={...p};const follow=1-Math.exp(-dt*12);this.royalCenter.x+=(p.x-this.royalCenter.x)*follow;this.royalCenter.y+=(p.y-this.royalCenter.y)*follow;
 if(!this.royals.length){if(this.time<this.royalNext)return;const count=this.count('royal-protection',rank),active=5.4*stats.duration;this.orbitIntroAt=this.time;this.activations['royal-protection']=(this.activations['royal-protection']||0)+1;for(let i=0;i<count;i++){const slot=this.royalSlot(this.time,i,count,this.royalCenter);this.royals.push({...slot,index:i,count,born:this.time,active,life:active+.35,age:0,nextLunge:this.time+1.1+i*.19,trail:[],fade:1,mode:'orbit'});}}
 for(const a of this.royals){const before={x:a.x,y:a.y};a.age=this.time-a.born;const slot=this.royalSlot(this.time,a.index,a.count,this.royalCenter);a.phase=slot.phase;a.fade=clamp(Math.min(a.age/.16,(a.life-a.age)/.35),0,1);
 if(a.age>=a.active){a.fadeStart??={x:a.x,y:a.y,angle:a.angle};const q=clamp((a.age-a.active)/.35,0,1),k=q*q*(3-2*q),turn=Math.atan2(Math.sin(slot.angle-a.fadeStart.angle),Math.cos(slot.angle-a.fadeStart.angle));a.mode='fade';a.x=a.fadeStart.x+(slot.x-a.fadeStart.x)*k;a.y=a.fadeStart.y+(slot.y-a.fadeStart.y)*k;a.angle=a.fadeStart.angle+turn*k;continue;}
 if(!a.lunge&&this.time>=a.nextLunge){let target=null,best=190*190;for(const e of this.visibleEnemies()){const d=(e.x-a.x)**2+(e.y-a.y)**2;if(d<best&&Math.hypot(e.x-p.x,e.y-p.y)<390){best=d;target=e;}}if(target){const dx=target.x-a.x,dy=target.y-a.y,d=Math.hypot(dx,dy)||1,reach=Math.min(175,d);a.lunge={start:this.time,x:a.x,y:a.y,startAngle:a.angle,endX:a.x+dx/d*reach,endY:a.y+dy/d*reach,angle:Math.atan2(dy,dx)};a.nextLunge=this.time+(2+a.index%3*.2)/stats.attackSpeed;}else a.nextLunge=this.time+.25;}
 if(a.lunge){const l=a.lunge,t=this.time-l.start;if(t<.27){const q=1-(1-t/.27)**2;a.x=l.x+(l.endX-l.x)*q;a.y=l.y+(l.endY-l.y)*q;const turn=Math.atan2(Math.sin(l.angle-l.startAngle),Math.cos(l.angle-l.startAngle));a.angle=l.startAngle+turn*clamp(t/.10,0,1);a.mode='lunge';}else if(t<.62){const q=clamp((t-.27)/.35,0,1),smooth=q*q*(3-2*q);a.x=l.endX+(slot.x-l.endX)*smooth;a.y=l.endY+(slot.y-l.endY)*smooth;const endAngle=this.royalSlot(l.start+.62,a.index,a.count,this.royalCenter).angle;l.returnTurn??=Math.atan2(Math.sin(endAngle-l.angle),Math.cos(endAngle-l.angle));a.angle=l.angle+l.returnTurn*smooth;a.mode='return';}else{a.lunge=null;a.x=slot.x;a.y=slot.y;a.angle=slot.angle;a.mode='orbit';}}else{a.x=slot.x;a.y=slot.y;a.angle=slot.angle;a.mode='orbit';}
 a.trail.push({...before,angle:a.angle});if(a.trail.length>9)a.trail.shift();if(a.age<.12)continue;
 for(const e of this.enemies()){const key=a.index+':'+e.id;if(this.time<(this.orbitHits.get(key)||0))continue;const tip={x:a.x+Math.cos(a.angle)*36*scale,y:a.y+Math.sin(a.angle)*36*scale},tail={x:a.x-Math.cos(a.angle)*36*scale,y:a.y-Math.sin(a.angle)*36*scale};if(segment(tail,tip,e,6*scale).hit||segment(before,a,e,10*scale).hit){this.orbitHits.set(key,this.time+.55);this.hurt(e,settings['royal-protection'].damage,'royal-protection',rank,{origin:[before.x,before.y]});if(root.RemainingPowerArt?.ready)root.RemainingPowerArt.contact(this,'royal-protection',a.x,a.y,a.angle);else this.flash(a.x,a.y,'#c1eaff');}}
 }
 this.royals=this.royals.filter(a=>a.age<a.life);if(!this.royals.length)this.royalNext=this.time+.85/stats.attackSpeed;
 }
 rayReach(origin,angle){const b=this.rainBounds(),dx=Math.cos(angle),dy=Math.sin(angle),tx=Math.abs(dx)<1e-7?Infinity:((dx>0?b.x+b.width:b.x)-origin.x)/dx,ty=Math.abs(dy)<1e-7?Infinity:((dy>0?b.y+b.height:b.y)-origin.y)/dy;return Math.max(120,Math.min(tx,ty));}
 screenReach(p,angle){const v=this.session.viewport||{width:1920,height:1080},c=this.session.camera||{x:p.x-v.width/2,y:p.y-v.height/2},distances=[-1,1].map(side=>{const dx=Math.cos(angle)-Math.sin(angle)*.19*side,dy=Math.sin(angle)+Math.cos(angle)*.19*side,tx=Math.abs(dx)<1e-7?Infinity:((dx>0?c.x+v.width:c.x)-p.x)/dx,ty=Math.abs(dy)<1e-7?Infinity:((dy>0?c.y+v.height:c.y)-p.y)/dy;return Math.min(tx,ty);});return Math.max(200,...distances)+64;}

 rainBounds(){const p=this.center(),v=this.session.viewport||{width:1920,height:1080},c=this.session.camera||{x:p.x-v.width/2,y:p.y-v.height/2};return{x:c.x,y:c.y,width:v.width,height:v.height};}
 outsideView(o){this.session.follow?.();const b=this.rainBounds(),margin=(o.screenBounded?220:96)*(o.visualScale||1);return o.x<b.x-margin||o.x>b.x+b.width+margin||o.y<b.y-margin||o.y>b.y+b.height+margin;}
 rainVolley(total){
  const candidates=this.visibleEnemies(true).filter(e=>this.isSpellTarget(e));
  const targets=[],aimed=new Set();
  while(candidates.length&&targets.length<total){
   const index=Math.min(candidates.length-1,Math.floor(this.build.random()*candidates.length));
   const enemy=candidates.splice(index,1)[0];
   if(aimed.has(enemy.id))continue;
   targets.push(enemy);
   aimed.add(enemy.id);
  }
  return {targets,aimed,hit:new Set(),castBounds:this.rainBounds()};
 }
 rainGroundPoint(bounds){
  const insetX=Math.min(32,bounds.width*.12),insetY=Math.min(32,bounds.height*.12);
  const enemies=this.enemies().filter(enemy=>this.rainTargetVisible(enemy,bounds));
  const clear=(x,y)=>this.session.terrain.landAt(x,y)&&
   !enemies.some(enemy=>(x-enemy.x)**2+(y-enemy.y)**2<(enemy.radius+28)**2);
  for(let i=0;i<12;i++){
   const x=bounds.x+insetX+this.build.random()*(bounds.width-2*insetX);
   const y=bounds.y+insetY+this.build.random()*(bounds.height-2*insetY);
   if(clear(x,y))return {x,y};
  }
  const point=this.center();
  return clear(point.x,point.y)?point:null;
 }
 rainTargetVisible(target,bounds){
  return !target.dead&&this.isSpellTarget(target)&&target.x>=bounds.x&&target.x<=bounds.x+bounds.width&&
   target.y>=bounds.y&&target.y<=bounds.y+bounds.height;
 }
 trackRainTarget(impact){
  if(!impact.target)return;
  const bounds=this.rainBounds();
  const target=impact.target;
  if(this.rainTargetVisible(target,bounds)){
   impact.x=target.x;
   impact.y=target.y;
   return;
  }
  impact.target=null;
  impact.targetId=undefined;
  const point=this.rainGroundPoint(bounds);
  if(point){impact.x=point.x;impact.y=point.y;}
 }
 rainImpact(impact,volley,id,rank,damage,radius,knockback){
  const target=impact.target;
  const origin=[impact.x,impact.y];
  if(!volley.hit.has(target.id)){
   volley.hit.add(target.id);
   this.hurt(target,damage,id,rank,{origin,knockback});
  }
  for(const enemy of this.enemies()){
   if(volley.aimed.has(enemy.id)||volley.hit.has(enemy.id)||!this.isSpellTarget(enemy))continue;
   if(Math.hypot(enemy.x-impact.x,enemy.y-impact.y)>radius+enemy.radius)continue;
   volley.hit.add(enemy.id);
   this.hurt(enemy,damage,id,rank,{origin,knockback});
  }
 }
 updateRain(dt){
  for(const rain of this.rains){
   rain.age+=dt;rain.bounds=rain.castBounds;
   while(rain.emitted<rain.total&&rain.age>=rain.nextDrop){
    const bounds=this.rainBounds();
    const selected=rain.targets[rain.emitted++];
    const target=selected&&this.rainTargetVisible(selected,bounds)?selected:null;
    const point=target||this.rainGroundPoint(bounds);
    rain.nextDrop=rain.emitted*rain.life/rain.total;
    if(!point)continue;
    rain.drops.push({target,skyStartY:point.y-245,x:point.x,y:point.y,age:0,visualScale:rain.area,scale:1+this.build.random()*.2});
   }
   for(const drop of rain.drops){
    drop.age+=dt;
    if(drop.hit)continue;
    this.trackRainTarget(drop);
    if(drop.age<.43)continue;
    drop.hit=true;
    if(drop.target){
     const settingsRain=settings['arrow-rain'];
     this.rainImpact(drop,rain,'arrow-rain',rain.rank,settingsRain.damage,settingsRain.radius*drop.visualScale,2);
    }
    this.flash(drop.x,drop.y,'#e8cf8a',12);
   }
   rain.drops=rain.drops.filter(drop=>drop.age<1.35);
  }
  this.rains=this.rains.filter(rain=>rain.emitted<rain.total||rain.drops.length);
 }
 shadow(ctx,x,y,w,alpha=.32){ctx.save();ctx.fillStyle='#071322';ctx.globalAlpha*=alpha;ctx.beginPath();ctx.ellipse(x+6,y+10,w*.42,w*.13,-.12,0,TAU);ctx.fill();ctx.restore();}
 aura(ctx,x,y,r,color,alpha=.45){ctx.save();ctx.globalCompositeOperation='lighter';this.disc(ctx,x,y,r,color,alpha);ctx.restore();}
 sprite(ctx,id,x,y,w,angle=0,alpha=1){const im=root.RunPowerArt?.images[id];if(!im?.width)return;const h=w*im.height/im.width,shadow=root.RunPowerArt.shadows[id];if(shadow){ctx.save();ctx.globalAlpha*=alpha*.58;ctx.transform(1,.1,-.42,.42,x+22,y+24+(['ice','totem','roots'].includes(id)?h*.36:0));ctx.rotate(angle);ctx.imageSmoothingEnabled=false;ctx.drawImage(shadow,-w/2,-h/2,w,h);ctx.restore();}if(['ice','totem','roots'].includes(id))this.shadow(ctx,x,y+h*.35,w*.8,alpha*.34);ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);ctx.rotate(angle);ctx.imageSmoothingEnabled=false;ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();}

 disc(ctx,x,y,r,color,alpha=1){ctx.save();ctx.globalAlpha*=alpha;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.restore();}
 drawGround(ctx){for(const z of this.zones)if(['amber-seal','hungry-roots'].includes(z.id))root.ForestPowerArt299?.ground(ctx,z);if(root.InfernalHelperArt?.ready)for(const a of this.summons)if(a.id==='repulsion-seal')root.InfernalHelperArt.ground(ctx,a);if(root.RavenPowerArt?.ready)for(const a of this.summons)if(a.id==='spectral-ravens')root.RavenPowerArt.ground(ctx,a);if(root.PowerVFX?.ready){root.PowerVFX.ground(this,ctx);return;}for(const z of this.zones){if(['amber-seal','hungry-roots'].includes(z.id))continue;if(z.id==='repulsion-seal'&&root.BloodSealArt?.ready){root.BloodSealArt.ground(ctx,z,this.rainBounds());continue;}if(z.id==='meteor'&&root.MeteorPowerArt?.ready){root.MeteorPowerArt.ground(ctx,z);continue;}if(z.id==='storm-call'&&root.StormPowerArt?.ready){root.StormPowerArt.ground(ctx,z,this.rainBounds());continue;}if(z.id==='frost-crystals'&&root.FrostPowerArt?.ready){root.FrostPowerArt.ground(this,ctx,z);continue;}const t=z.age-z.delay;if(t<0)continue;ctx.save();const fade=Math.min(1,(z.life-t)/.25),color=z.id==='frost-crystals'?'#8cdbff':z.id==='storm-call'?'#b7b5ff':z.id==='meteor'?'#ffa96b':'#ffe8a0';
  if(z.id==='repulsion-seal'){ctx.globalAlpha=fade*(1-t/z.life);ctx.lineWidth=7;ctx.strokeStyle=color;ctx.beginPath();ctx.arc(z.x,z.y,z.radius*t/z.life,0,TAU);ctx.stroke();}
  else if(z.id==='frost-crystals'){this.disc(ctx,z.x,z.y,z.radius,color,fade*.25);this.sprite(ctx,'ice',z.x,z.y,z.radius*1.8*Math.min(1,Math.max(.1,t/.18)),0,fade*.9);}
  else if(z.id==='meteor'&&z.fired)this.disc(ctx,z.x,z.y,z.radius,'#ffad5b',fade*.8);
  ctx.restore();}
 }
 drawPowerProjectile(ctx,o){let render;if(root.RemainingPowerArt?.ready&&['astral-spear','returning-axe','knives'].includes(o.id))render=q=>root.RemainingPowerArt.bolt(ctx,q);else if(o.id==='demon-fire'&&root.InfernalHelperArt?.ready)render=q=>root.InfernalHelperArt.bolt(ctx,q);else if(o.id==='poison-spores'&&root.PoisonPowerArt?.ready)render=q=>root.PoisonPowerArt.bolt(ctx,q);else if(o.id==='arcane-spark'&&root.ArcanePilot?.ready)render=q=>root.ArcanePilot.bolt(ctx,0,0,q.angle,q.age,'power',{speed:q.speed});if(!render)return false;const scale=o.visualScale||1;ctx.save();ctx.translate(o.x,o.y);ctx.scale(scale,scale);try{render({...o,x:0,y:0,speed:o.speed/scale,trail:(o.trail||[]).map(p=>({x:(p.x-o.x)/scale,y:(p.y-o.y)/scale}))});}finally{ctx.restore();}return true;}
 draw(ctx){this.drawSpectralWolves(ctx);this.drawNewPowers(ctx);if(root.PowerVFX?.ready){root.PowerVFX.draw(this,ctx);return;}const p=this.center(),s=this.powerStats('royal-protection'),rank=this.build.powers['royal-protection'];if(rank)for(const blade of this.royals){if(root.RemainingPowerArt?.ready)root.RemainingPowerArt.royal(ctx,this,blade,102*s.area);else this.sprite(ctx,'sword',blade.x,blade.y,84*s.area,blade.angle,blade.fade);}
 for(const o of this.objects){if(o.id==='wandering-flames'){root.ForestPowerArt299?.flame(ctx,o);continue;}if(this.drawPowerProjectile(ctx,o))continue;const color=o.id==='poison-spores'?'#9ee478':o.id==='totem-bolt'?'#82e7ff':o.id==='returning-axe'?'#ffce87':'#c894fa';ctx.save();for(let i=0;i<o.trail.length;i++){const q=o.trail[i];ctx.globalAlpha=i/o.trail.length*.18;ctx.fillStyle=['knives','returning-axe','astral-spear'].includes(o.id)?'#c9c8b3':color;ctx.fillRect(q.x-1,q.y-1,2,2);}ctx.restore();const magic=['arcane-spark','poison-spores','totem-bolt'].includes(o.id);if(magic){this.shadow(ctx,o.x,o.y,28,.2);this.aura(ctx,o.x,o.y,o.radius*2.8,color,.22);}if(o.trail.length>1){ctx.save();ctx.globalCompositeOperation=magic?'lighter':'source-over';ctx.strokeStyle=magic?color:'#d1d2bd';ctx.globalAlpha=magic?.25:.16;ctx.lineWidth=o.id==='returning-axe'?5:3;ctx.lineCap='round';ctx.beginPath();for(let i=0;i<o.trail.length;i++){const q=o.trail[i];if(i===0)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);}ctx.stroke();ctx.restore();}if(o.id==='knives')this.sprite(ctx,'knife',o.x,o.y,64,o.angle);else if(o.id==='returning-axe')this.sprite(ctx,'axe',o.x,o.y,132,o.angle+o.age*15);else if(o.id==='astral-spear')this.sprite(ctx,'spear',o.x,o.y,150,o.angle);else{this.disc(ctx,o.x,o.y,o.radius*2.3,color,.7);ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.angle);const body=ctx.createRadialGradient(2,-3,1,0,0,o.radius*1.4);body.addColorStop(0,'#fff6ee');body.addColorStop(.28,color);body.addColorStop(1,o.id==='poison-spores'?'#244f4b':'#43326f');ctx.fillStyle=body;ctx.beginPath();ctx.ellipse(0,0,o.radius*1.45,o.radius*.85,0,0,TAU);ctx.fill();ctx.strokeStyle='#f1e4ff';ctx.globalAlpha=.7;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,o.radius,.7+o.age*7,2.8+o.age*7);ctx.stroke();ctx.restore();}}
 root.InfernalHelperArt?.burning(ctx,this.burns,this.time);root.RavenPowerArt?.contacts(ctx,this);for(const a of this.summons){if(a.id==='repulsion-seal'&&root.InfernalHelperArt?.ready){root.InfernalHelperArt.upper(ctx,a);continue;}if(a.id==='spectral-ravens'&&root.RavenPowerArt?.ready){root.RavenPowerArt.upper(ctx,a);continue;}if(a.id==='guardian-totem')this.sprite(ctx,'totem',a.x,a.y,78,0,Math.min(1,(a.life-a.age)*3));else this.sprite(ctx,'raven',a.x,a.y,76,a.angle+Math.sin(a.age*20)*.06,Math.min(1,(a.life-a.age)*3));}
 for(const rain of this.rains)for(const drop of rain.drops)root.RemainingPowerArt?.ready?root.RemainingPowerArt.rain(ctx,drop,drop.visualScale||1):root.RunSpellSequences?.rain(ctx,drop);
 for(const z of this.zones){if(z.id==='repulsion-seal'&&root.BloodSealArt?.ready&&root.BloodSealArt.upper){root.BloodSealArt.upper(ctx,z,this.rainBounds());continue;}if(z.id==='meteor'&&root.MeteorPowerArt?.ready){root.MeteorPowerArt.upper(ctx,z);continue;}if(z.id==='storm-call'&&root.StormPowerArt?.ready){root.StormPowerArt.upper(ctx,z,this.rainBounds());continue;}if(z.id==='storm-call'&&root.RunSpellSequences){root.RunSpellSequences.storm(ctx,z);continue;}if(z.id==='meteor'&&z.age<z.delay){const q=z.age/z.delay,x=z.x-110*(1-q),y=z.y-230*(1-q);this.disc(ctx,x,y,28,'#ffb76a',.5);this.sprite(ctx,'meteor',x,y,58,Math.atan2(230,110));}if(z.id==='storm-call'&&z.fired){ctx.save();ctx.globalAlpha=Math.max(0,1-(z.age-z.delay)/z.life);ctx.lineWidth=3;ctx.strokeStyle='#deeeff';ctx.beginPath();ctx.moveTo(z.x-20,z.y-170);for(let i=1;i<=7;i++)ctx.lineTo(z.x+(i%2?14:-12)*(1-i/7),z.y-170+i*170/7);ctx.stroke();ctx.restore();}}
 root.RemainingPowerArt?.effects(this,ctx);root.ArcanePilot?.effects(this,ctx);root.PoisonPowerArt?.effects(this,ctx);root.FlamePowerArt?.effects(this,ctx);for(const f of this.flashes){this.aura(ctx,f.x,f.y,f.radius*1.4,f.color,(1-f.age/f.life)*.22);ctx.save();ctx.globalAlpha=1-f.age/f.life;ctx.strokeStyle=f.color;ctx.lineWidth=2;for(let i=0;i<6;i++){const a=i*TAU/6,rr=f.radius*(.4+f.age/f.life);ctx.beginPath();ctx.moveTo(f.x+Math.cos(a)*rr*.3,f.y+Math.sin(a)*rr*.3);ctx.lineTo(f.x+Math.cos(a)*rr,f.y+Math.sin(a)*rr);ctx.stroke();}ctx.restore();}
 }
 snapshot(){return{rains:this.rains.map(r=>({rank:r.rank,bounds:r.bounds,drops:r.drops.length})),activations:{...this.activations},hits:{...this.hits},burns:this.burns.size,objects:this.objects.length,zones:this.zones.length,summons:this.summons.length};}
}
RunPowers.bloodDemonActors=bloodDemonActors;RunPowers.settings=settings;RunPowers.frostLevels=frostLevels;RunPowers.stormRadii=stormRadii;RunPowers.rootGeometry=rootGeometry;RunPowers.rootContact=rootContact;RunPowers.rootRadii=rootRadii;RunPowers.segment=segment;RunPowers.movingSegment=movingSegment;RunPowers.axePosition=axePosition;root.RunPowers=RunPowers;if(typeof module!=='undefined')module.exports=RunPowers;
})(typeof window!=='undefined'?window:globalThis);
