/* Island combat with run cards; original terrain and complete character rendering remain shared. */
(function(root){'use strict';
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const config=Object.freeze({roundSeconds:1200,playerHp:100,slimeHp:40,maxSlimes:46,contactDamage:10,contactInterval:.7,damage:Object.fromEntries(Object.entries(VocationProfiles.all).map(([v,p])=>[v,p.basicDamage])),poisonSeconds:3,poisonInterval:.5,poisonDamage:5,attackIntervals:Object.fromEntries(Object.entries(VocationProfiles.all).map(([v,p])=>[v,p.basicInterval]))});
const image=url=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Não foi possível carregar '+url));im.src=url;});
const frenzyBoostSeconds=25;
const frenzyRewards=[
 {id:'frenzy-recover',art:'health-recovery',name:'Segundo Fôlego',
  description:'Restaura toda a vida e stamina e deixa o dash pronto.'},
 {id:'frenzy-cadence',art:'attack-speed',name:'Ritmo de Combate',
  description:'Reduz em 25% a recarga dos seus poderes atuais por 25 segundos.'},
 {id:'frenzy-damage',art:'damage',name:'Golpe Decisivo',
  description:'Seus poderes atuais causam 35% mais dano por 25 segundos.'}
];
class IslandRunSession{
 constructor(){this.atmosphere=new ForestAtmosphere(config.roundSeconds);this.director=new SurvivalDirector(this);this.feedback=new CombatFeedback();this.slimeCombat=new SlimeCombat(this);this.ready=false;this.error=null;this.active=false;this.phase='welcome';this.camera={x:0,y:0};this.viewport=root.GameViewport||{width:1920,height:1080};this.random=Math.random;this.run=new RunBuild(RunCardCatalog,()=>this.random());this.powers=new RunPowers(this);this.training=new URLSearchParams(location.search).get('training')==='1';this.exploration=new URLSearchParams(location.search).get('forest')==='1';this.mode=root.StageModes?.resolve('slime-forest',!this.training&&!this.exploration&&new URLSearchParams(location.search).get('mode'))??{id:'normal',movement:1,music:1};this.run.mode=this.mode;this.lightingPreview=this.exploration?new URLSearchParams(location.search).get('light')||'auto':'auto';this.resetStats();this.prepare();}
 async prepare(){try{const base='art/environment/slime-forest-v1/candidates-v1/';const assets=[image(base+'island-grass-water-v1.png'),image('art/environment/slime-forest-v2/grass-reference-v3.png'),Promise.resolve([]),RunPowerArt.ready,RunSpellSequences.ready,ArcanePilot.readyPromise,PoisonPowerArt.readyPromise,FlamePowerArt.readyPromise,FrostPowerArt.readyPromise,StormPowerArt.readyPromise,RootWallArt.readyPromise,MeteorPowerArt.readyPromise,RavenPowerArt.readyPromise,BloodSealArt.readyPromise,RemainingPowerArt.readyPromise,root.ForestPowerArt299?.readyPromise,this.slimeCombat.prepare()];
 const [shore,grass,slimes]=await Promise.all(assets);
 this.terrain=new IslandTerrain(shore,grass);this.forest=new ForestScene(this.terrain);await this.forest.ready;
 if(this.mode.endless)this.forest.disableChests();
 this.terrain.scenery=this.forest;this.navigation=new EnemyNavigation(this.terrain);this.slimes=slimes;
 if(!this.training&&!this.exploration&&root.GustavEconomy142)await root.GustavEconomy142.ready.catch(error=>console.error('Equipamentos indisponíveis',error));
 this.ready=true;}catch(e){this.error=e.message;$('session-message').textContent=this.error;root.ExpeditionLoading191?.fail();}}
 resetStats(){this.frenzyBoostUntil=0;this.separationTime=0;this.frenzyUnlocked=false;this.fatalDamage=null;this.royalMedallion=null;this.ghostDashSafe=null;this.previousAttackPosition=null;this.playerVelocity=[0,0];this.director?.reset();this.navigation?.reset();this.forest?.reset();this.forestPause?.hide();this.feedback?.reset();this.slimeCombat?.reset();this.lastFoot={x:0,y:0,distance:0};this.elapsed=0;this.run.reset();this.run.setVocation(this.ctx?.player.vocation||this.run.vocation||'knight');this.hp=this.run.stats().maxHp;this.poisonSustainActive=false;this.nativeHealing=0;this.lifestealBudget=0;this.lastLifestealFx=-Infinity;this.rerollsRemaining=0;this.attackCooldown=0;this.initialBursts=[];this.initialAttackMetrics={released:0,extra:0,hits:0};this.pickupFlash=0;this.collectedXP=0;this.kills=0;this.hurt=0;this.nextSpawn=this.exploration?Infinity:5*(this.mode.arrivalInterval??1);this.enemies=[];this.numbers=[];this.gems=[];this.offers=[];this.serial=0;this.powers.reset();}
 attach(context){this.ctx=context;this.run.setVocation(context.player.vocation);this.hp=this.run.stats().maxHp;root.ArcanePilot?.configure(root.VocationAttackReview?.sources.casters);context.reset();this.ui=new RunCardsUI(this);root.ForestPause?.install(this);this.atmosphere.installReviewControls(this);this.slimeCombat.install();$('start-round').disabled=false;$('start-round').onclick=()=>this.restart();$('choose-vocation').onclick=()=>this.selection();this.showOverlay(this.training?'Treino de cartas':'Floresta das Slimes',this.training?'Monte uma build com até cinco poderes e quatro passivas. Todas as vocações podem misturar os poderes.':'Escolha sua vocação. Derrote slimes, recolha experiência e forme sua build durante a fase.','Começar');this.follow();this.hud();}
 allowClassChange(){return['welcome','won','dead'].includes(this.phase);}
 restart(vocation,options={}){this.active=false;this.phase='welcome';if(vocation)this.ctx.choose(vocation);this.resetStats();if(!this.training&&!this.exploration){
  const equipment=root.GustavEconomy142?.model?.equippedForRun(this.run.vocation)||{};
  this.run.setEquipment(equipment);
  if(equipment.neck?.id==='medalhao-do-rei-gelatinoso')this.royalMedallion={hits:0,lastHit:-Infinity,readyAt:0};
  this.hp=this.run.stats().maxHp;
 }this.ctx.reset();this.phase='playing';this.active=true;root.GameAudio?.forestTheme(this.training||this.exploration?0:this.mode.music);this.ui.hide();$('session-overlay').hidden=true;$('vocation').disabled=true;this.follow();if(!this.exploration)for(let i=0;i<(this.training?4:3);i++)this.spawnAround();const encounter=new URLSearchParams(location.search).get('encounter');if(this.training&&encounter)this.slimeCombat.showcase(encounter);this.hud();$('stage').focus();root.ExpeditionHud193?.startControls(this);}
 selection(){root.GameAudio?.forestTheme(0);this.active=false;this.phase='welcome';this.ui.hide();this.resetStats();this.ctx.reset();this.showOverlay('Escolha sua vocação','A rodada será reiniciada. Escolha uma vocação no topo e comece quando estiver pronto.','Começar');this.follow();this.ctx.draw();}
 showOverlay(title,message,button){$('session-title').textContent=title;$('session-message').textContent=message;$('start-round').textContent=button;$('session-overlay').hidden=false;$('vocation').disabled=false;}
 end(phase){root.GameAudio?.forestTheme(0);this.active=false;this.phase=phase;root.GameAudio?.play(phase==='won'?'victory':'defeat',{volume:.6,cooldown:1,priority:true});this.ui.hide();this.ctx.player.mode='idle';this.ctx.player.attackTime=null;this.ctx.player.dashTrail=[];this.ctx.dash.reset();this.ctx.clearInput();const title=phase==='won'?(this.forest?.kingEncounter?.chest?.open?'Vitória! King Slime derrotado':'Você sobreviveu!'):'Fim da rodada';this.showOverlay(title,`${this.kills} slimes derrotadas · Nível ${this.run.level} · ${Math.floor(this.duration)} segundos. As cartas desta partida reiniciam ao jogar novamente.${phase==='won'&&this.frenzyUnlocked?' Frenesi desbloqueado na Floresta das Slimes!':''}`,'Jogar novamente');this.hud();}
 takeCard(id){const before=this.run.stats();if(!this.run.take(id))return false;const after=this.run.stats();this.hp=Math.min(after.maxHp,this.hp+after.maxHp-before.maxHp);this.ui?.hud();return true;}
 openChoices(starter=false){
  this.offers=this.run.offers(this.ctx.player.vocation,{starter});
  if(!starter&&this.mode.endless&&!this.offers.length){
   this.offers=frenzyRewards.map(({art,...reward})=>({...this.run.entry(art),...reward,frenzyReward:true}));
  }
  if(!this.offers.length){this.run.pending=0;this.hp=Math.min(this.run.stats().maxHp,this.hp+20);return false;}this.starter=starter;this.phase='choosing';this.active=false;this.ctx.clearInput();this.ui.showChoices(starter);return true;}
 rerollOffers(){
  if(this.phase!=='choosing'||this.rerollsRemaining<=0||this.offers[0]?.frenzyReward)return false;
  const avoid=this.offers.map(card=>card.id);
  const offers=this.run.offers(this.ctx.player.vocation,{starter:this.starter,avoid});
  if(!offers.some(card=>!avoid.includes(card.id)))return false;
  this.rerollsRemaining--;
  this.offers=offers;
  this.ui.showChoices(this.starter);
  return true;
 }
 chooseOffer(index){if(this.phase!=='choosing'||!this.offers[index])return false;const card=this.offers[index];if(card.frenzyReward)this.takeFrenzyReward(card.id);else if(!this.takeCard(card.id))return false;if(!this.starter)this.run.pending=Math.max(0,this.run.pending-1);root.GameAudio?.play('confirm',{volume:.35,cooldown:.18});this.offers=[];if(this.run.pending&&this.openChoices())return true;this.ui.hide();this.phase='playing';this.active=true;this.ctx.clearInput();$('stage').focus();this.ctx.draw();return true;}
 takeFrenzyReward(id){
  if(id==='frenzy-recover'){
   this.hp=this.run.stats().maxHp;
   this.ctx.dash.cooldown=0;
   this.refillStamina?.();
   return;
  }
  this.run.frenzyBoost=id;
  this.frenzyBoostUntil=this.duration+frenzyBoostSeconds;
 }
 openLibrary(){if(!this.training||!this.ctx||!['playing','library'].includes(this.phase))return false;this.active=false;this.phase='library';this.ctx.clearInput();this.ui.renderLibrary();return true;}
 clearLibrary(){if(!this.training||this.phase!=='library')return;this.run.reset();this.initialBursts=[];this.powers.reset();this.ctx.world.clear();this.ctx.player.attackTime=null;this.hp=this.run.stats().maxHp;this.attackCooldown=0;this.poisonSustainActive=false;this.ui.renderLibrary();}
 closeLibrary(){if(this.phase!=='library')return;this.ui.hide();this.phase='playing';this.active=true;this.ctx.clearInput();$('stage').focus();}
 basicAttackTiming(weapon=this.initialWeapon,stats=this.run.powerStats(this.run.initialPower)){
  const animation=VocationAttackFX.settings[this.ctx.player.vocation];
  const baseInterval=this.profile.basicInterval*weapon.delay*stats.basicDelay/stats.attackSpeed;
  const animationSpeed=Math.max(stats.attackSpeed,animation.duration/baseInterval);
  const count=Math.min(8,weapon.count+this.run.quantityBonus(weapon.id,weapon.count));
  const spacing=.11/stats.attackSpeed;
  const volleyEnd=animation.release/animationSpeed+(count-1)*spacing+.14/stats.attackSpeed;
  return {interval:count>1?Math.max(baseInterval,volleyEnd):baseInterval,animationSpeed,count,spacing};
 }
 beginAttack(){
  if(!this.active||this.phase==='king-treasure'||this.attackCooldown>1e-8||!this.run.powers[this.run.initialPower])return false;
  this.attackCooldown=this.basicAttackTiming().interval;
  return true;
 }
 canDash(intent){return this.active&&!(this.forest?.hazardRoot>0)&&Math.hypot(intent.dx,intent.dy)>0;}
 onDash(){this.powers.startVenomDash();const stats=this.run.stats();this.ctx.dash.distanceScale=stats.dashDistance;if(this.ghostDashUnlocked)this.prepareGhostDash();this.ctx.dash.cooldown=stats.dashCooldown;root.GameAudio?.play('dash',{volume:.65,cooldown:.25});}
 motion(intent){return this.forest?.hazardRoot>0?{dx:0,dy:0,mode:'idle'}:intent;}
 get profile(){return VocationProfiles.get(this.ctx?.player.vocation||this.run.vocation);}
 get initialWeapon(){return root.InitialPowers.profile(this.run,this.ctx?.player.vocation||this.run.vocation);}
 get attackSpeed(){return this.basicAttackTiming().animationSpeed;}
 get duration(){return this.elapsed/(this.mode.pace??1);}
 get movementScale(){return this.run.stats().movement*(this.slimeCombat.playerSlow||1)*(this.forest?.movementFactor?.(...this.ctx.bodyCenter())||1);}
 get areaScale(){return 1.15*this.run.powerStats(this.run.initialPower).area*this.initialWeapon.area;}
 prepareAttack(shot){const s={...this.run.powerStats(this.run.initialPower),area:this.areaScale},w=this.initialWeapon;shot.initialPower=w.id;shot.initialStats=w;shot.initialHitIds=new Set();shot.initialPierce=w.pierce;shot.bodyAtCast=[...this.ctx.bodyCenter()];const timing=this.basicAttackTiming(w,s);shot.initialCount=timing.count;shot.initialSpacing=timing.spacing;shot.speedScale=s.projectileSpeed*w.speed;shot.life=1.4/s.projectileSpeed;shot.screenBounded=shot.vocation!=='knight';shot.areaScale=s.area;if(shot.vocation==='knight'){const c=this.ctx.bodyCenter(),scale=p=>[c[0]+(p[0]-c[0])*s.area,c[1]+(p[1]-c[1])*s.area];shot.cutPath=shot.cutPath.map(scale);shot.finish=scale(shot.finish);shot.spot=scale(shot.spot);shot.trail=shot.trail.map(p=>({...p,point:scale(p.point)}));shot.visualSize=shot.size*s.area;}return shot;}
 follow(){if(!this.ctx)return;const p=this.ctx.player;this.camera.x=clamp(p.x-this.viewport.width/2,0,this.terrain.width-this.viewport.width);this.camera.y=clamp(p.y-this.viewport.height/2,0,this.terrain.height-this.viewport.height);}
 projectMove(x,y,dx,dy){const p={x,y};this.terrain.move(p,dx,dy);return p;}
 prepareGhostDash(){
  const {dash,player}=this.ctx,[x,y]=this.ctx.bodyCenter(),[dx,dy]=dash.direction;
  const radius=player.size*.20,reach=dash.config.distance*dash.distanceScale;
  if(!this.terrain.canStand(x,y,radius))return;
  let landing=0;
  for(let i=1,steps=Math.ceil(reach/2);i<=steps;i++){
   const distance=reach*i/steps,px=x+dx*distance,py=y+dy*distance;
   if(this.terrain.boundaryClearance(px,py)<radius)break;
   if(this.terrain.canStand(px,py,radius))landing=distance;
  }
  dash.distanceScale=landing/dash.config.distance;
  this.ghostDashSafe={x:player.x,y:player.y};
 }
 moveGhostDash(player,dx,dy){
  const [x,y]=this.ctx.bodyCenter(),radius=player.size*.20;
  if(this.terrain.boundaryClearance(x+dx,y+dy)>=radius){
   player.x+=dx;
   player.y+=dy;
   if(this.terrain.canStand(x+dx,y+dy,radius))this.ghostDashSafe={x:player.x,y:player.y};
  }
  if(this.ctx.dash.active)return;
  Object.assign(player,this.ghostDashSafe);
  this.ghostDashSafe=null;
  this.move(player,0,0);
 }
 resolveLethalHit(source,damage,attacker=null){
  if(this.hp>0)return false;
  const rank=this.run.rank('return-seed');
  if(rank&&!this.run.returnSeedSpent){
   this.run.returnSeedSpent=true;
   this.hp=Math.min(this.run.stats().maxHp,[15,25,35,40,50][rank-1]);
   this.hurt=Math.max(this.hurt,1);
   const [x,y]=this.ctx.bodyCenter();
   this.number(x,y-70,this.run.entry('return-seed').name,'#b9ef8d');
   this.hud();
   return false;
  }
  this.fatalDamage={source,damage,attacker,kingPhase:this.forest?.kingEncounter?.phase};
  this.end('dead');
  return true;
 }
 moveEnemy(e,p,pace,dt){
  const crossing=e.obstacleCrossing;
  if(crossing){
   crossing.age+=dt;
   const t=Math.min(1,crossing.age/.45),q=t*t*(3-2*t);
   e.x=crossing.x+(crossing.to.x-crossing.x)*q;
   e.y=crossing.y+(crossing.to.y-crossing.y)*q;
   e.jumpTimer=crossing.age;e.jumpZ=Math.sin(t*Math.PI)*.42;
   if(t===1){
    if(!this.terrain.canStand(e.x,e.y,e.radius)){e.x=crossing.x;e.y=crossing.y;}
    e.obstacleCrossing=null;e.jumping=false;e.jumpZ=0;
    e.actionLocked=e.enemyKind==='spider';
   }
   return;
  }
  if(!this.slimeCombat.before(e,p,pace,dt)){e.obstacleProbe=null;return;}
  this.navigation.move(e,p,pace,dt);
  if(!e.elite||pace<=0||e.jumping||e.action||e.spiderCast)return;
  const probe=e.obstacleProbe??={x:e.x,y:e.y,time:this.elapsed};
  if(this.elapsed-probe.time<1.25)return;
  e.obstacleProbe=null;
  if(Math.hypot(e.x-probe.x,e.y-probe.y)>18)return;
  const dx=p[0]-e.x,dy=p[1]-e.y,distance=Math.hypot(dx,dy),safeGap=e.radius+34;
  if(distance<safeGap+35)return;
  const reach=Math.min(150,distance-safeGap);
  if(this.navigation.clear(e,{x:e.x+dx*reach/distance,y:e.y+dy*reach/distance},e.radius))return;
  const heading=Math.atan2(dy,dx);
  for(let step=56;step<=Math.min(300,distance-safeGap);step+=16){
   for(const angle of [heading,heading+.35,heading-.35,heading+.65,heading-.65]){
    const to={x:e.x+Math.cos(angle)*step,y:e.y+Math.sin(angle)*step};
    if(!this.terrain.canStand(to.x,to.y,e.radius+3)||this.navigation.clear(e,to,e.radius))continue;
    if(Math.hypot(to.x-p[0],to.y-p[1])>distance-30)continue;
    e.obstacleCrossing={x:e.x,y:e.y,to,age:0};
    e.navPoint=null;e.hop=null;e.actionLocked=true;e.jumping=true;
    e.jumpTimer=0;e.jumpDuration=.45;
    e.angle=angle-Math.PI/2;
    return;
   }
  }
 }
 move(player,dx,dy){const p=this.ctx.bodyCenter(),actor=this.playerCollider??={x:p[0],y:p[1]};actor.x=p[0];actor.y=p[1];actor.collisionRadius=player.size*.20;this.terrain.move(actor,dx,dy);player.x+=actor.x-p[0];player.y+=actor.y-p[1];}
 spawn(x,y,overrides={}){const profile=SlimeProfiles[overrides.slimeType||'normal'];if(profile.enemyKind==='bat'? !root.BatFlight.clear(this.terrain,x,y):!this.terrain.canStand(x,y,overrides.radius??profile.radius))return null;const enemy={id:++this.serial,x,y,hp:config.slimeHp,maxHp:config.slimeHp,radius:18,age:0,angle:0,jumping:false,jumpZ:0,jumpTimer:0,jumpCooldown:.6,jumpDuration:.88,flash:0,poison:0,poisonTick:.5,poisonDamage:5,slow:0,root:0,dead:false,death:0,stun:0,freeze:0,animationAge:0,pushTime:0,pushVX:0,pushVY:0,...profile,...overrides};enemy.speed*=this.mode.movement;if(enemy.walkSpeed)enemy.walkSpeed*=this.mode.movement;
 if(this.mode.endless){
  const hpScale=this.mode.enemyHp+this.duration/60*this.mode.enemyHpPerMinute;
  enemy.maxHp=Math.round(enemy.maxHp*hpScale);
  enemy.hp=Math.round(enemy.hp*hpScale);
 }this.slimeCombat.init(enemy);this.enemies.push(enemy);return enemy;}
 spawnAround(){return this.director.ambient();}
 number(x,y,text,color){this.numbers.push({x,y,text:String(text),color,life:.65});}
 applyStatus(enemy,type,seconds){if(enemy.dead||((enemy.elite||enemy.kind==='king-puzzle')&&type!=='zap')||!['stun','freeze','zap','root','slow'].includes(type)||seconds<=0)return false;if(type==='zap'){this.feedback.emit('zap',enemy.x,enemy.y,{life:.22});root.GameAudio?.play('zap',{x:enemy.x,y:enemy.y,volume:.35,cooldown:.16});return true;}const fresh=(enemy[type]||0)<=0;enemy[type]=Math.max(enemy[type]||0,seconds);if(fresh){if(type==='freeze')root.GameAudio?.play('freeze',{x:enemy.x,y:enemy.y,volume:.28,cooldown:.25});if(type==='root')root.GameAudio?.play('roots',{x:enemy.x,y:enemy.y,volume:.22,cooldown:.6});}return true;}
 stunFromAmber(enemy,duration){
  if(enemy.dead)return false;
  const resist=enemy.elite||enemy.kind==='king-puzzle';
  enemy.stun=Math.max(enemy.stun||0,resist?Math.min(.65,duration):duration);
  this.feedback.emit('amber-stun',enemy.x,enemy.y-(enemy.kind==='king-puzzle'?78:26),{size:resist?1.2:1,life:Math.min(.55,enemy.stun)});
  return true;
 }
 push(enemy,origin,distance){if(!origin||distance<=0||enemy.dead||enemy.elite||enemy.kind==='king-puzzle'||enemy.enemyKind==='bat'||['bomb-air','stomp-prep','stomp-air','spit'].includes(enemy.action?.kind))return;const dx=enemy.x-origin[0],dy=enemy.y-origin[1],n=Math.hypot(dx,dy);if(n<.001)return;enemy.pushTime=.12;enemy.pushVX=dx/n*distance*(enemy.knockbackMult??1)/.12;enemy.pushVY=dy/n*distance*(enemy.knockbackMult??1)/.12;this.feedback.emit('push',enemy.x,enemy.y,{angle:Math.atan2(dy,dx),life:.16});}
 damage(enemy,amount,source,origin,knockback=10,critical=false){if(source!=='trap'&&source!=='spikes'&&source!=='trap-arrow')amount*=this.run.outgoingEquipmentMultiplier(source);if(enemy.kind==='witch-frog'&&!['knight','archer','sorcerer','druid'].includes(source))return false;if(enemy.environment){this.forest.hit(enemy,amount,this,source,critical);return;}if(enemy.dead||!Number.isFinite(amount)||amount<=0)return false;amount=this.slimeCombat.mitigate(enemy,amount,source);amount*=1-(enemy.eliteDefense??0);if(amount<=0){this.number(enemy.x,enemy.y-25,'Bloqueio','#b3c9da');return false;}const effectiveDamage=Math.min(enemy.hp,amount);enemy.hp=Math.max(0,enemy.hp-amount);this.applyLifesteal(effectiveDamage,source,enemy);enemy.flash=['poison','burn'].includes(source)?.035:.065;this.feedback.impact(source,enemy.x,enemy.y,origin);if(critical)this.feedback.emit('critical',enemy.x,enemy.y,{life:.32,size:1.15});root.ArcanePilot?.contact(this.powers,source,enemy.x,enemy.y,origin);root.GameAudio?.play(source==='archer'?'arrow-hit':'hit',{x:enemy.x,y:enemy.y,volume:['poison','burn'].includes(source)?.15:.42,cooldown:['poison','burn'].includes(source)?.3:.09});this.number(enemy.x,enemy.y-25,(critical?'✦ ':'')+Math.round(amount),source==='poison'?'#aef79a':source==='burn'?'#efad58':critical?'#ffd070':['sorcerer','arcane-spark'].includes(source)?'#c7a0e7':'#fff0bc');this.push(enemy,origin,source==='poison'?0:knockback);if(enemy.hp<=0){enemy.dead=true;enemy.death=.25;this.kills++;root.GameAudio?.play('death',{x:enemy.x,y:enemy.y,volume:.4,cooldown:.1});this.dropEnemyRewards(enemy);}this.slimeCombat.onHit(enemy,origin,source);return true;}

 hit(enemy,base,source,{origin,canCrit=true,knockback=10}={}){const id=InitialPowers.ids[source]||source;const roll=this.run.roll(base,canCrit,id);const dealt=this.damage(enemy,roll.amount,source,origin,knockback,roll.critical);if(source==='storm-call'&&!enemy.dead&&!enemy.environment){this.applyStatus(enemy,'zap',.22);this.applyStatus(enemy,'stun',.22);}return dealt;}
 poison(enemy,duration,tickDamage,firstTick=config.poisonInterval){if(enemy.environment)return;enemy.playerPoison=true;const fresh=enemy.poison<=0;enemy.poison=Math.max(enemy.poison,duration);enemy.poisonDamage=Math.max(fresh?0:enemy.poisonDamage,tickDamage);if(fresh)enemy.poisonTick=firstTick;}
 basicHit(shot,enemy,point){const profile=VocationProfiles.get(shot.vocation),st=this.run.powerStats(InitialPowers.ids[shot.vocation]),w=shot.initialStats||this.initialWeapon;
  const dealt=this.hit(enemy,profile.basicDamage*w.damage,shot.vocation,{origin:shot.origin,knockback:profile.knockback*w.knockback});
  if(dealt===false||enemy.environment)return dealt;this.initialAttackMetrics.hits++;
  if(shot.vocation==='druid'){
   if(!enemy.dead)this.poison(enemy,w.duration*st.duration,w.poison*st.damage,w.firstTick);
   const events=this.powers.poisonEvents.length;root.PoisonPowerArt.contact(this.powers,...point,Math.atan2(shot.direction[1],shot.direction[0]));
   for(const e of this.powers.poisonEvents.slice(events))e.visualScale=.65*shot.areaScale;
   if(w.infection)for(const other of this.enemies)if(other!==enemy&&!other.dead&&Math.hypot(other.x-enemy.x,other.y-enemy.y)<=w.infection*shot.areaScale+other.radius)this.poison(other,w.duration*st.duration,w.poison*st.damage,w.firstTick);
  }
  if(w.splash){const radius=w.splash*shot.areaScale;for(const other of this.enemies)if(other!==enemy&&!other.dead&&Math.hypot(other.x-enemy.x,other.y-enemy.y)<=radius)this.hit(other,profile.basicDamage*w.damage*(w.splashFraction??profile.splashFraction),shot.vocation,{origin:point,knockback:profile.knockback*.5,canCrit:false});}
  return dealt;
 }
 updateInitialAttacks(dt){
  const ready=[];for(const pending of this.initialBursts){pending.remaining-=dt;if(pending.remaining<=0)ready.push(pending);}
  this.initialBursts=this.initialBursts.filter(p=>p.remaining>0);
  for(const pending of ready){const old=pending.shot;if(old.vocation!==this.ctx.player.vocation)continue;
   const shot={...old,initialExtra:true,initialHitIds:new Set(),sceneryHits:new Set(),initialPierce:old.initialStats.pierce,spent:false,collisionAge:0};
   if(shot.vocation==='knight'){const c=this.ctx.bodyCenter(),dx=c[0]-old.bodyAtCast[0],dy=c[1]-old.bodyAtCast[1],translate=p=>[p[0]+dx,p[1]+dy];shot.origin=translate(old.origin);shot.finish=translate(old.finish);shot.spot=translate(old.spot);shot.cutPath=old.cutPath.map(translate);shot.trail=old.trail.map(p=>({...p,point:translate(p.point)}));shot.bodyAtCast=c;}
   else{const api=CharacterAim.wrap(root.VocationAttackReview.sources.casters),pl=this.ctx.player,pose=VocationAttackFX.pose(api,pl.vocation,pl.mode,pl.phase,pl.attackTime);shot.origin=VocationAttackFX.socket(api,pl.vocation,pose,pl.x,pl.y,pl.size,this.ctx.facing()).point;shot.direction=[...old.direction];}
   const entry=this.ctx.world.spawn(shot);this.initialAttackMetrics.extra++;this.onAttack(entry);
  }
  for(const shot of this.ctx.world.shots){if(shot.initialPower!=='poison-spores')continue;
   const speed=VocationAttackFX.settings.druid.speed*shot.size/150*shot.speedScale;
   const visual={origin:{x:shot.origin[0],y:shot.origin[1]},angle:Math.atan2(shot.direction[1],shot.direction[0]),age:shot.age,speed,screenBounded:true,nextPoisonTrailAt:shot.nextPoisonTrailAt};
   const at=this.powers.poisonEvents.length;root.PoisonPowerArt.trail(this.powers,visual);shot.nextPoisonTrailAt=visual.nextPoisonTrailAt;for(const e of this.powers.poisonEvents.slice(at))e.visualScale=.55*shot.areaScale;
  }
 }
 slashContact(shot){
  const center=shot.bodyAtCast??this.ctx.bodyCenter(),[dx,dy]=shot.direction;
  // Fill the inside of the visible sweep without extending its outer reach.
  const reach=Math.max(...(shot.cutPath?.length?shot.cutPath:[shot.origin]).map(point=>
   Math.hypot(point[0]-center[0],point[1]-center[1])));
  return target=>{
   const arc=VocationAttackFX.hitTest(shot,target);
   if(arc.hit)return arc;
   const x=target.x-center[0],y=target.y-center[1];
   const forward=x*dx+y*dy,side=x*-dy+y*dx;
   // Project to the nearest point of the 90-degree sector before testing the target radius.
   const distance=Math.hypot(forward,side);
   if(distance<=reach&&Math.abs(side)<=forward)return{hit:true,point:[target.x,target.y]};
   if(distance>reach+(target.radius||0))return arc;
   const angle=Math.max(-Math.PI/4,Math.min(Math.PI/4,Math.atan2(side,forward)));
   const c=Math.cos(angle),s=Math.sin(angle);
   const depth=clamp(forward*c+side*s,0,reach);
   const along=c*depth,across=s*depth;
   if(Math.hypot(forward-along,side-across)>(target.radius||0))return arc;
   return{hit:true,point:[center[0]+dx*along-dy*across,center[1]+dy*along+dx*across]};
  };
 }


 chargeRoyalMedallion(){
  const medal=this.royalMedallion,now=this.elapsed;
  if(!medal||medal.hits>=3||now<medal.readyAt||now-medal.lastHit<1)return;
  medal.lastHit=now;
  if(++medal.hits===3){
   const [x,y]=this.ctx.bodyCenter();
   this.number(x,y-40,'Medalhão carregado','#c8df8e');
  }
 }
 releaseRoyalMedallion(){
  const medal=this.royalMedallion;
  if(!medal||medal.hits<3)return;
  medal.hits=0;
  medal.readyAt=this.elapsed+12;
  const origin=this.ctx.bodyCenter(),[x,y]=origin;
  this.feedback.emit('royal-medallion',x,y,{life:.45});
  for(const enemy of this.enemies){
   if(enemy.dead||enemy.elite||Math.hypot(enemy.x-x,enemy.y-y)>100)continue;
   this.push(enemy,origin,32);
   enemy.royalMedallionSlowUntil=this.elapsed+2;
  }
 }
 onAttack(shot){if(!this.active)return;if(!shot.initialExtra){this.releaseRoyalMedallion();this.initialAttackMetrics.released++;
  const count=shot.initialCount||1,spacing=shot.initialSpacing??.11;
  for(let i=1;i<count;i++)this.initialBursts.push({remaining:i*spacing,shot});this.initialBursts=this.initialBursts.slice(-64);}root.GameAudio?.play(shot.vocation==='knight'?'sword':shot.vocation==='archer'?'bow':'magic',{x:shot.origin[0],y:shot.origin[1],volume:.55,cooldown:.08});if(shot.vocation!=='knight')return;const contact=this.slashContact(shot);for(const e of this.damageTargets()){if(e.dead)continue;const h=contact(e);if(h.hit){if(this.slimeCombat.tryEvade(e,{...shot,origin:this.ctx.bodyCenter()},to=>!contact({...e,...to}).hit))continue;const dealt=this.hit(e,this.profile.basicDamage*(shot.initialStats?.damage||1),'knight',{origin:this.ctx.bodyCenter(),knockback:this.profile.knockback*(shot.initialStats?.knockback||1)});if(dealt!==false&&!e.environment)this.initialAttackMetrics.hits++;this.ctx.world.hitCount++;this.ctx.world.impacts.push({point:h.point,size:shot.size,age:0,attackId:shot.id,targetId:e.id});}}}
 segmentHit(shot,target,from,to){
  const scale=shot.size/150,area=scale*(shot.areaScale||1);
  const speed=VocationAttackFX.settings[shot.vocation].speed*scale*(shot.speedScale||1);
  const [ux,uy]=shot.direction;
  const pose=(time,offset=0)=>({x:shot.origin[0]+ux*(speed*time+offset),y:shot.origin[1]+uy*(speed*time+offset)});
  const a=pose(from),b=pose(to);
  let contact,offset=0;
  if(shot.vocation==='archer'){
   // The arrow sprite extends 16 pixels behind its pivot and 32 ahead of it.
   const tail=-12*area,tip=28*area,radius=4*area;
   const caps=[tail,tip].map(offset=>RunPowers.movingSegment(pose(from,offset),pose(to,offset),target,radius));
   const relative=(point,x,y)=>[(x-point.x)*ux+(y-point.y)*uy,(y-point.y)*ux-(x-point.x)*uy];
   const start=relative(a,target.previousX??target.x,target.previousY??target.y);
   const end=relative(b,target.x,target.y);
   const reach=target.radius+radius;
   let enter=0,exit=1;
   for(const [axis,min,max] of [[0,tail,tip],[1,-reach,reach]]){
    const delta=end[axis]-start[axis];
    if(delta===0){if(start[axis]<min||start[axis]>max)exit=-1;continue;}
    const left=(min-start[axis])/delta,right=(max-start[axis])/delta;
    enter=Math.max(enter,Math.min(left,right));exit=Math.min(exit,Math.max(left,right));
   }
   if(enter<=exit)caps.push({hit:true,q:enter});
   const q=Math.min(...caps.filter(hit=>hit.hit).map(hit=>hit.q));
   contact={hit:Number.isFinite(q),q:Number.isFinite(q)?q:1};
   if(contact.hit)offset=clamp(start[0]+(end[0]-start[0])*q,tail,tip);
  }else{
   const radius=(shot.vocation==='sorcerer'?9:7)*area;
   contact=RunPowers.movingSegment(a,b,target,radius);
  }
  return {...contact,point:[a.x+(b.x-a.x)*contact.q+ux*offset,a.y+(b.y-a.y)*contact.q+uy*offset]};
 }
 update(dt){if(!this.active)return;
 if(this.phase==='king-treasure'){this.follow();return;}
 if(this.openEarnedChoices())return;
 if(!this.mode.endless&&!this.devManualSpawns&&!this.training&&!this.exploration&&!this.forest.kingEncounter&&this.elapsed+dt>=config.roundSeconds){
  this.elapsed=config.roundSeconds;
  if(this.forest.startKingEncounter)this.forest.startKingEncounter(this);else this.end('won');
  return;
 }
 const position=this.ctx.bodyCenter(),previous=this.previousAttackPosition||position;
 this.playerVelocity=dt>0?position.map((value,i)=>(value-previous[i])/dt):[0,0];
 this.previousAttackPosition=position;
 const leechRank=this.run.rank('lifesteal');
 const leechPerSecond=leechRank?.75+.35*leechRank:0;
 this.lifestealBudget=Math.min(leechPerSecond,this.lifestealBudget+leechPerSecond*dt);this.feedback.step(dt);this.elapsed+=dt;
 if(this.mode.endless){
  const duration=this.duration;
  this.run.enemyPressure=this.mode.enemyDamage+duration/60*this.mode.enemyDamagePerMinute;
  if(this.run.frenzyBoost&&duration>=this.frenzyBoostUntil)this.run.frenzyBoost=null;
 }
 const st=this.run.powerStats(this.run.initialPower);this.attackCooldown=Math.max(0,this.attackCooldown-dt);this.pickupFlash=Math.max(0,this.pickupFlash-dt);this.hp=Math.min(st.maxHp,this.hp+st.healthRegen*dt);this.hurt=Math.max(0,this.hurt-dt);for(const n of this.numbers)n.life-=dt;this.numbers=this.numbers.filter(n=>n.life>0).slice(-140);const p=this.ctx.bodyCenter(),alive=this.enemies.filter(e=>!e.dead);this.slimeCombat.advanceAuras(dt);this.navigation.begin(dt,p,alive,{camera:this.camera,viewport:this.viewport});
 for(const e of this.enemies){e.previousX=e.x;e.previousY=e.y;e.age+=dt;e.flash=Math.max(0,e.flash-dt);if(e.dead){e.death-=dt;continue;}const wasFrozen=e.freeze>0;e.stun=Math.max(0,(e.stun||0)-dt);e.freeze=Math.max(0,(e.freeze||0)-dt);if(wasFrozen&&e.freeze<=0)this.feedback.emit('freeze-end',e.x,e.y,{life:.25});if(e.stun<=0&&e.freeze<=0)e.animationAge=(e.animationAge||0)+dt;const pushing=e.pushTime>0;if(pushing){const pushDt=Math.min(dt,e.pushTime);if(!e.hop)this.terrain.move(e,e.pushVX*pushDt,e.pushVY*pushDt);e.pushTime=Math.max(0,e.pushTime-dt);}e.slow=Math.max(0,e.slow-dt);e.root=Math.max(0,e.root-dt);if(e.poison>0){const duration=Math.min(dt,e.poison);e.poison-=duration;e.poisonTick-=duration;while(e.poisonTick<=1e-8&&!e.dead){this.damage(e,e.poisonDamage,'poison');e.poisonTick+=config.poisonInterval;}}if(e.dead||e.stun>0)continue;
  const pace=(e.root>0||e.stun>0||e.freeze>0||pushing?0:e.slow>0?.5:e.royalMedallionSlowUntil>this.elapsed?.8:1);this.moveEnemy(e,p,pace,dt);this.slimeCombat.after(e,e.x-e.previousX,e.y-e.previousY,dt);
  if(!this.devGodMode&&e.slimeType!=='volatile'&&!e.dead&&!e.actionLocked&&e.stun<=0&&e.freeze<=0&&e.jumpZ<.45&&this.hurt<=0&&Math.hypot(e.x-p[0],e.y-p[1])<e.radius+17){const damage=Math.max(1,Math.round((e.touchDamage??config.contactDamage)*st.incoming));this.hp=Math.max(0,this.hp-damage);this.director.onPlayerHit();this.hurt=config.contactInterval;this.feedback.emit('player-hit',p[0],p[1],{angle:Math.atan2(e.y-p[1],e.x-p[0]),life:.24});root.GameAudio?.play('hurt',{volume:.8,cooldown:.4,priority:true});this.number(p[0],p[1]-45,'−'+damage,'#ff9b81');if(this.resolveLethalHit('contact',damage,e.milestoneElite||e.slimeType))return;}
 }
 if(this.mode.endless){
  // Keep each movement substep; resolve crowd overlap at 60 Hz of simulation.
  const interval=1/60;
  this.separationTime+=dt;
  if(this.separationTime+1e-8>=interval){
   this.separationTime=Math.max(0,this.separationTime-interval);
   this.navigation.separate();
  }
 }else this.navigation.separate();
 this.slimeCombat.update(dt);if(!this.active)return;
 const attackTargets=this.ctx.world.shots.length?this.damageTargets():[];for(const shot of this.ctx.world.shots){if(shot.spent)continue;const from=shot.collisionAge??0,to=shot.age,hits=[];shot.sceneryHits??=new Set();for(const e of attackTargets){if(e.dead||shot.sceneryHits.has(e.id)||shot.initialHitIds?.has(e.id)||this.slimeCombat.ignores(e,shot))continue;const h=this.segmentHit(shot,e,from,to);if(h.hit&&this.slimeCombat.tryEvade(e,shot))continue;if(h.hit)hits.push({e,...h});}shot.collisionAge=to;hits.sort((a,b)=>a.q-b.q);for(const h of hits){if(h.e.dead)continue;this.basicHit(shot,h.e,h.point);shot.initialHitIds?.add(h.e.id);this.ctx.world.hitCount++;this.ctx.world.impacts.push({point:h.point,size:80,age:0,attackId:shot.id,targetId:h.e.id});if(h.e.environment&&h.e.kind!=='king-puzzle')shot.sceneryHits.add(h.e.id);else if((shot.initialPierce||0)>0){shot.initialPierce--;}else{shot.spent=true;break;}}}

 this.ctx.world.shots=this.ctx.world.shots.filter(s=>!s.spent);this.updateInitialAttacks(dt);this.powers.update(dt);this.poisonSustainActive=st.poisonSustain>0&&this.enemies.some(e=>!e.dead&&e.poison>0&&e.playerPoison);if(this.poisonSustainActive){const healed=Math.min(st.maxHp-this.hp,st.poisonSustain*dt);this.hp+=healed;this.nativeHealing+=healed;}this.forest.step(dt,this);if(!this.active)return;this.enemies=this.enemies.filter(e=>!e.dead||e.death>0);
 const attraction=this.run.rank('pickup-range');
const pickupDelay=attraction>0?.05:.15;
for(const gem of this.gems){
 gem.age+=dt;
 const dx=p[0]-gem.x,dy=p[1]-gem.y,d=Math.hypot(dx,dy);
 if(gem.age>=pickupDelay&&d<=st.pickupRange)gem.attracted=true;
 if(!gem.attracted)continue;
 const pullTime=gem.pullTime||0;
 const travel=(gem.magnet?Math.max(980,d*1.7):370+165*attraction+Math.min(760+100*attraction,pullTime*(1350+220*attraction)))*dt;
 gem.pullTime=pullTime+dt;
 if(d<=Math.max(14,travel)){
  this.rewardXP(gem.value);
  gem.collected=true;
 }else{
  gem.x+=dx/d*travel;gem.y+=dy/d*travel;
 }
}
this.gems=this.gems.filter(g=>!g.collected);
 if(this.openEarnedChoices())return;

 if(this.forest.kingEncounter){this.director.refreshPopulation(this.elapsed,this.ctx.bodyCenter());}else this.director.update();
 if(!this.devManualSpawns&&!this.forest.kingEncounter&&!this.director.pending&&this.elapsed>=this.nextSpawn){
 const {interval}=this.director.ambientPace();
 const hasRoom=this.director.count()<this.director.populationLimit();
 const arrived=hasRoom&&this.director.replenish();
 this.nextSpawn=this.elapsed+(hasRoom&&!arrived?Math.min(1.5,interval):interval);
}
const foot=this.lastFoot,actual=Math.hypot(this.ctx.player.x-foot.x,this.ctx.player.y-foot.y);if(actual<100&&this.ctx.player.mode!=='idle'&&!this.ctx.dash.active){foot.distance+=actual;if(foot.distance>=45){foot.distance%=45;const surface=this.forest.footSound?.(p)||'step';this.forest.footstep?.(this,p);root.GameAudio?.play(surface,{volume:surface==='mud-step'?.08:this.ctx.player.mode==='run'?.22:.15,cooldown:.18});}}foot.x=this.ctx.player.x;foot.y=this.ctx.player.y;this.follow();}
 drawGround(ctx,w,h){this.follow();this.forest.light=this.atmosphere.state(this);this.terrain.draw(ctx,this.camera,w,h);this.enemyDrawList=this.enemies.filter(e=>e.x>=this.camera.x-150&&e.x<=this.camera.x+w+150&&e.y>=this.camera.y-150&&e.y<=this.camera.y+h+150).sort((a,b)=>a.y-b.y);}
 damageTargets(){return [...this.enemies,...(this.forest?.damageables()||[])];}
 drawScenery(ctx,front){this.forest.solids(ctx,this.camera,this.viewport.width,this.viewport.height,front,this.ctx.bodyCenter());}
 applyLifesteal(damage,source,enemy){
  const rank=this.run.rank('lifesteal');
  const poison=source==='poison';
  if(!rank||poison&&(this.run.vocation!=='druid'||!enemy.playerPoison))return;
  const healed=Math.min(this.run.stats().maxHp-this.hp,this.lifestealBudget,damage*.01*rank*(poison?.5:1));
  if(healed<=0)return;
  this.hp+=healed;
  this.lifestealBudget-=healed;
  if(this.feedback.time-(this.lastLifestealFx??-Infinity)>=.35){
   this.lastLifestealFx=this.feedback.time;
   const [x,y]=this.ctx.bodyCenter();
   this.feedback.emit('lifesteal',x,y,{life:.4,size:.85});
  }
 }
 openEarnedChoices(){
  if(!this.run.pending)return false;
  if(this.training){this.run.pending=0;return false;}
  return this.openChoices();
 }
 rewardXP(amount,elite=false){
  const gained=this.run.gainXP(amount);
  root.GameAudio?.play(gained?'level':'xp',{volume:gained?.32:.24,cooldown:gained?.3:.09});
  this.collectedXP+=amount;
  this.pickupFlash=.24;
  const [x,y]=this.ctx.bodyCenter();
  const label=elite?'+'+gained+(gained===1?' nível':' níveis'):'+'+amount+' XP';
  this.number(x,y-28,label,'#9ae9ff');
 }
 dropEnemyRewards(enemy){
  if(enemy.elite&&!this.training&&!this.exploration){
   const roll=this.random();
   const levels=roll<.60?1:roll<.90?2:3;
   this.rewardXP(this.run.xpForLevels(levels),true);
  }else{
   this.gems.push({x:enemy.x,y:enemy.y,value:Math.round((enemy.xp??8)*(this.mode.xp??1)),age:0});
   if(this.gems.length>512){const gem=this.gems.shift();this.gems[0].value+=gem.value;}
  }
  this.dropEliteLoot(enemy);
 }
 dropEliteGold(enemy){
  this.forest.addLoot({kind:'gold',x:enemy.x,y:enemy.y,age:0,value:3+Math.floor(this.random()*5)});
 }
 dropEliteLoot(enemy){
  if(this.mode.endless&&enemy.milestoneElite){this.dropEliteGold(enemy);return;}
  if(!enemy.elite&&enemy.slimeType!=='big')return;
  const roll=this.random();
  if(roll>=.40)return;
  const heart=roll<.15;
  this.forest.addLoot({kind:heart?'health':'gold',x:enemy.x,y:enemy.y,
   age:0,fullHeal:heart,value:heart?0:3+Math.floor(this.random()*5)});
 }
 drawRunGround(ctx){this.forest.ground(ctx,this.camera,this.viewport.width,this.viewport.height);for(const gem of this.gems){if(gem.x<this.camera.x-40||gem.x>this.camera.x+this.viewport.width+40||gem.y<this.camera.y-40||gem.y>this.camera.y+this.viewport.height+40)continue;const bob=Math.sin(gem.age*3)*1.5,z=Math.max(0,1-gem.age/.28)*10,scale=clamp(Math.sqrt(gem.value/8),.55,2.8);ctx.save();ctx.fillStyle='#07162077';ctx.beginPath();ctx.ellipse(gem.x+2,gem.y+5,8*scale,4*scale,0,0,Math.PI*2);ctx.fill();ctx.translate(gem.x,gem.y-3-bob-z);ctx.scale(scale,scale);ctx.fillStyle='#163954';ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,0);ctx.lineTo(0,8);ctx.lineTo(-7,0);ctx.closePath();ctx.fill();ctx.fillStyle='#58c8f4';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,0);ctx.lineTo(0,5);ctx.lineTo(-5,0);ctx.closePath();ctx.fill();ctx.fillStyle='#dcffff';ctx.fillRect(-2,-5,2,5);ctx.fillStyle='#297cad';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(5,0);ctx.lineTo(0,5);ctx.closePath();ctx.fill();ctx.restore();}this.powers.drawGround(ctx);this.slimeCombat.drawGround(ctx);}
 drawEnemies(ctx,front){const center=this.ctx.bodyCenter();for(const e of this.enemyDrawList||[...this.enemies].sort((a,b)=>a.y-b.y)){if((e.y>=center[1])!==front)continue;if(e.x<this.camera.x-150||e.x>this.camera.x+this.viewport.width+150||e.y<this.camera.y-150||e.y>this.camera.y+this.viewport.height+150)continue;const size=e.renderSize||58;ctx.save();ctx.globalAlpha=e.dead?Math.max(0,e.death/.25):1;this.slimeCombat.drawShadow(ctx,e);this.feedback.ground(ctx,e);if(e.enemyKind!=='bat')this.slimeCombat.drawEnemy(ctx,e);ctx.filter='none';this.feedback.status(ctx,e);
 ctx.restore();}}
 hud(){if(!this.ctx)return;root.ExpeditionHud193?.updateControls(this);if(!this.active&&this.phase==='welcome'&&this.run.vocation!==this.ctx.player.vocation){this.run.setVocation(this.ctx.player.vocation);this.hp=this.run.stats().maxHp;}const st=this.run.stats(),profile=this.profile;if($('vocation-traits'))$('vocation-traits').textContent=profile.strong+' '+profile.weak;$('vocation').title=profile.strong+' '+profile.weak;if($('hp')){$('hp').max=st.maxHp;$('hp').value=this.hp;}$('hp-text').textContent=Math.ceil(this.hp)+' / '+st.maxHp;const clock=$('clock'),seconds=this.mode.endless?Math.floor(this.duration+1e-8):Math.max(0,Math.ceil(config.roundSeconds-this.elapsed));
 const clockLabel=this.mode.endless?'Tempo sobrevivido':'Tempo restante';
 if(clock.parentElement.getAttribute('aria-label')!==clockLabel)clock.parentElement.setAttribute('aria-label',clockLabel);
 clock.textContent=this.training?'Treino':String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');$('kills').textContent=this.kills;$('enemy-count').textContent=this.enemies.filter(e=>!e.dead).length;this.ui?.hud();}
 status(player,dash,playing){const name={knight:'Knight',archer:'Archer',sorcerer:'Sorcerer',druid:'Druid'}[player.vocation];$('status').textContent=name+' · '+{idle:'Repouso',walk:'Caminhando',run:'Correndo'}[player.mode]+' · '+(dash.active?'Dash':dash.cooldown>0?'Dash em '+dash.cooldown.toFixed(1)+'s':'Dash pronto')+(playing&&this.active?'':' · Pausado');}
 drawOverlay(ctx){this.powers.draw(ctx);this.slimeCombat.draw(ctx);this.feedback.draw(ctx);this.forest.wetFX.drawFront(ctx,this.camera,this.viewport.width,this.viewport.height);this.forest.drawHazardProjectiles?.(ctx);this.forest.crowns(ctx,this);
 for(const e of this.enemyDrawList||this.enemies){
  if(e.enemyKind!=='bat'||e.x<this.camera.x-120||e.y<this.camera.y-120||e.x>this.camera.x+this.viewport.width+120||e.y>this.camera.y+this.viewport.height+120)continue;
  ctx.save();ctx.globalAlpha=e.dead?Math.max(0,e.death/.25):1;this.slimeCombat.drawEnemy(ctx,e);ctx.restore();
 }
 this.atmosphere.draw(ctx,this);this.forest.interactionHint(ctx,this);for(const n of this.numbers){ctx.save();ctx.globalAlpha=Math.min(1,n.life*4);ctx.fillStyle=n.color;ctx.strokeStyle='#102216';ctx.lineWidth=3;ctx.font=/^[+-0-9]+$/.test(n.text)&&document.fonts.check('11px "Rampage Pixel"')?'11px "Rampage Pixel", monospace':'bold 16px system-ui';ctx.lineJoin='round';ctx.textAlign='center';const y=n.y-(.65-n.life)*26;ctx.strokeText(n.text,n.x,y);ctx.fillText(n.text,n.x,y);ctx.restore();}this.director.draw(ctx);this.forest.hud(ctx,this);this.hud();}
 get state(){return{phase:this.phase,active:this.active,hp:this.hp,attackCooldown:this.attackCooldown,collectedXP:this.collectedXP,kills:this.kills,elapsed:this.elapsed,duration:this.duration,camera:{...this.camera},enemies:this.enemies.map(e=>({...e})),gems:this.gems.map(g=>({...g})),build:this.run.snapshot(),powers:this.powers.snapshot(),feedback:this.feedback.snapshot(),slimeCombat:this.slimeCombat.snapshot(),offers:this.offers.map(c=>c.id),vocation:this.ctx?.player.vocation,innate:{...this.profile},poisonSustainActive:this.poisonSustainActive,nativeHealing:this.nativeHealing,training:this.training,viewport:{width:this.viewport.width,height:this.viewport.height},config};}
}
root.IslandSession=new IslandRunSession();root.IslandGame={get ready(){return IslandSession.ready&&!!IslandSession.ctx},get state(){return IslandSession.state},get terrain(){return IslandSession.terrain},restart(v,options){IslandSession.restart(v,options)},spawn(x,y,o){return IslandSession.spawn(x,y,o)},clearEnemies(){IslandSession.enemies=[]},setElapsed(t){IslandSession.elapsed=t},setPlayerHp(hp){IslandSession.hp=hp},selection(){IslandSession.selection()},get controller(){return root.VocationAttackReview}};
})(window);
