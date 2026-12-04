/* Campaign King Slime. Each phase has its own full health bar. */
(function(root){'use strict';
const Boss=root.KingPadBoss, Art=root.KingPadArt, Base=root.ForestScene;
const phaseHealth=[600,600,600], chaosSize=50;
const hud=document.createElement('section');
hud.className='king-encounter-hud';
hud.hidden=true;
hud.innerHTML='<header><strong>King Slime</strong><span></span></header><progress aria-label="Vida do King Slime" max="100"></progress><footer></footer>';
document.querySelector('main').append(hud);
const title=hud.querySelector('header span'),bar=hud.querySelector('progress'),status=hud.querySelector('footer');
function updateHUD(f,s){
 const encounter=f.kingEncounter,b=f.padKing;
 hud.hidden=!encounter||b.dead||!s.active;
 if(hud.hidden)return;
 const percent=Math.ceil(100*b.hp/b.maxHp);
 const label='Fase '+encounter.phase+' / 3 · '+percent+'%';
 if(title.textContent!==label)title.textContent=label;
 bar.value=percent;
 const vulnerable=f.kingPads.phase==='vulnerable'||encounter.exposed>0;
 hud.classList.toggle('is-vulnerable',vulnerable);
 let detail=vulnerable?'Vulnerável':encounter.phase===2?'Em fúria · Escudo ativo':'Invulnerável';
 if(encounter.phase===3)detail=vulnerable?'Vulnerável · '+Math.ceil(encounter.exposed)+' s':'Monstros restantes · '+remaining(encounter);
 if(status.textContent!==detail)status.textContent=detail;
}
function remaining(e){return e.pending+e.wave.filter(mob=>!mob.dead).length;}
function summon(s,e){
 if(e.pending===0)return;
 const [x,y]=s.ctx.bodyCenter(),type=e.phase===3?['normal','blue','red','purple'][e.pending%4]:'normal';
 const profile=root.SlimeProfiles[type];
 for(let i=0;i<48;i++){
  const angle=s.random()*Math.PI*2,radius=250+s.random()*650;
  const px=x+Math.cos(angle)*radius,py=y+Math.sin(angle)*radius;
  if(!s.director.connected(px,py,profile.radius)||s.enemies.some(m=>!m.dead&&Math.hypot(m.x-px,m.y-py)<m.radius+profile.radius))continue;
  const mob=s.spawn(px,py,{slimeType:type,persistentPursuer:true,kingSummon:true});
  if(!mob)continue;
  e.wave.push(mob);
  e.pending--;
  return;
 }
}
function flee(b,s,dt){
 const [px,py]=s.ctx.bodyCenter(),away=Math.atan2(b.y-py,b.x-px);
 const x=b.x,y=b.y;
 for(const offset of [0,.6,-.6,1.2,-1.2,1.57,-1.57]){
  const angle=away+offset;
  Boss.moveBody(b,s,Math.cos(angle)*190*dt,Math.sin(angle)*190*dt);
  if(Math.hypot(b.x-x,b.y-y)>dt*12)break;
 }
 const dx=b.x-x,dy=b.y-y;
 b.moving=Math.hypot(dx,dy)>dt*4;
 b.distance+=Math.hypot(dx,dy);
 Boss.face(b,dx,dy,dt);
}
root.ForestScene=class extends Base{
 async prepare(){await super.prepare();await Promise.all([Art.loadKing(),Boss.prepare()]);return this;}
 reset(){
  super.reset();
  this.clearKingEncounter();
 }
 clearKingEncounter(){
  this.kingEncounter=null;this.padKing=null;this.padKingNav=null;this.padImpact=null;
  this.padInvasions=[];this.kingPads?.reset();hud.hidden=true;
 }
 startKingEncounter(s){
  this.padKing=Boss.make();
  const [px,py]=s.ctx.bodyCenter();
  for(let i=0;i<24;i++){
   const angle=i*Math.PI/12,x=px+Math.cos(angle)*420,y=py+Math.sin(angle)*420;
   if(s.terrain.canStand(x,y,this.padKing.radius+6)){Object.assign(this.padKing,{x,y});break;}
  }
  this.padInvasions=[];this.padInvasionAt=0;this.padReturnAt=0;this.padReturnUrgentUntil=0;
  this.padReturnMetrics={returned:0,deferred:0};this.padInvasionMetrics={queued:0,spawned:0};
  this.padImpact=null;
  this.kingEncounter={phase:1,wave:[],pending:0,exposed:0,time:0,nextSummon:1,nextSpawn:0};
  this.enterKingPhase(s,1);
 }
 enterKingPhase(s,phase){
  const b=this.padKing,e=this.kingEncounter,q=this.kingPads;
  Object.assign(e,{phase,wave:[],pending:phase===3?chaosSize:0,exposed:0,time:0,nextSummon:1,nextSpawn:0});
  Object.assign(b,{maxHp:phaseHealth[phase-1],hp:phaseHealth[phase-1],speed:[145,195,195][phase-1],jumpOnly:phase===1,jumpEvery:phase===2?13:0,actionDelay:phase===2?3.6:undefined,dashSpeed:phase===2?740:620,slamRecovery:phase===2?2.6:0,dashRecovery:phase===2?1.7:0});
  q.reset();q.deferVulnerability=phase===2;
  this.padInvasions=[];
  if(phase===2)q.start();
  if(phase===3)s.enemies=[];
  Boss.startChase(b,phase===1?7:2.4);
 }
 step(dt,s){
  super.step(dt,s);
  const e=this.kingEncounter,b=this.padKing,q=this.kingPads;
  if(!e||b.dead)return;
  e.time+=dt;
  if(e.phase===1&&e.time>=e.nextSummon){
   e.nextSummon=e.time+9;
   e.wave=e.wave.filter(mob=>!mob.dead);
   e.pending=Math.max(0,Math.min(4,8-e.wave.length));
  }
  if(e.pending&&e.time>=e.nextSpawn){e.nextSpawn=e.time+.065;summon(s,e);}
  if(e.phase===3){
   if(e.exposed>0){
    e.exposed=Math.max(0,e.exposed-dt);
    if(e.exposed===0){e.wave=[];e.pending=chaosSize;Boss.startChase(b,1);}
    else flee(b,s,dt);
   }else if(remaining(e)===0){
    e.exposed=10;
    Boss.startChase(b);
   }else Boss.step(this,dt,s);
  }else{
   if(e.phase===1&&q.phase==='sealed'){q.phase='passive';q.flash=0;}
   Boss.step(this,dt,s);
   if(e.phase===1&&b.action.kind==='jump'&&b.action.hit){
    q.phase='vulnerable';q.remaining=6;
   }
   if(e.phase===2)Boss.invasions(this,dt,s);
  }
 }
 ground(g,camera,w,h){super.ground(g,camera,w,h);if(this.kingEncounter)Boss.draw(g,this,root.IslandSession);}
 damageables(){
  const others=super.damageables();
  return this.kingEncounter&&!this.padKing.dead?[...others,this.padKing]:others;
 }
 hit(target,damage,s,source){
  if(target!==this.padKing||!this.kingEncounter)return super.hit(target,damage,s,source);
  const e=this.kingEncounter;
  if(target.dead||!Number.isFinite(damage)||damage<=0||!(e.phase===3?e.exposed>0:this.kingPads.phase==='vulnerable'))return;
  const effectiveDamage=Math.min(target.hp,damage);
  target.hp=Math.max(0,target.hp-damage);
  s.applyLifesteal?.(effectiveDamage,source,target);
  s.feedback.impact(source||'knight',target.x,target.y,s.ctx.bodyCenter());
  if(target.hp>0)return;
  if(e.phase<3){this.enterKingPhase(s,e.phase+1);return;}
  target.dead=true;
  hud.hidden=true;
  s.end('won');
 }
};
const sync=()=>{const s=root.IslandSession;if(s?.forest?.kingEncounter)updateHUD(s.forest,s);requestAnimationFrame(sync);};
requestAnimationFrame(sync);
})(window);
