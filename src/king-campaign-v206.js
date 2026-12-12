/* Campaign King Slime. Each phase has its own full health bar. */
(function(root){'use strict';
const Boss=root.KingPadBoss, Art=root.KingPadArt, Base=root.ForestScene;
const phaseHealth=[600,600,600], chaosSize=50;
const firstPhaseDamageMultiplier=2.5;
const jumpSequences=[{count:3,tempo:.85},{count:5,tempo:1.02},{count:7,tempo:1.20},{count:10,tempo:1.40}];
const jumpRestSeconds=7, phaseOneDamageFraction=.25;
const padNames={blue:'azul',red:'vermelho',green:'verde',purple:'roxo',black:'preto'};
const padHintKey='bow-rampage.demo.slime-forest.king-pads-tutorial.v328';
const hud=document.createElement('section');
hud.className='king-encounter-hud';
hud.hidden=true;
hud.innerHTML='<header><strong>King Slime</strong></header><progress aria-label="Vida do King Slime" max="100"></progress><footer></footer>';
document.querySelector('main').append(hud);
const bar=hud.querySelector('progress'),status=hud.querySelector('footer');
const panel=document.createElement('dialog');
panel.className='king-finale-panel';
panel.addEventListener('cancel',event=>event.preventDefault());
document.body.append(panel);
function text(tag,content){const element=document.createElement(tag);element.textContent=content;return element;}
function revealBuild(f,s){
 const run=s.run,encounter=f.kingEncounter;
 const basic=run.initialPower;
 const basicRank=run.powers[basic]||1;
 const extraPowers=Object.fromEntries(Object.entries(run.powers).filter(([id])=>id!==basic));
 const basicName=run.catalog.find(item=>item.id===basic)?.name||'Ataque básico';
 panel.classList.add('king-build-panel');
 const heading=text('h2','Selo do Rei');
 heading.id='king-seal-title';
 panel.setAttribute('aria-labelledby',heading.id);
 const basicCard=run.entry(basic);
 const kept=text('p','Ataque mantido: '+basicName+' Nv. '+basicRank);
 kept.className='king-kept';
 if(basicCard){
  const icon=document.createElement('img');icon.src=basicCard.icon;icon.alt='';
  kept.prepend(icon);
 }
 panel.replaceChildren(heading,text('p','O impacto do King Slime deixou você atordoado. Escolha as habilidades que levará para o confronto.'),kept);
 const form=document.createElement('form');
 const selections=[];
 for(const [label,type,items,maximum] of [['Poder extra','radio',extraPowers,1],['Passivas','checkbox',run.passives,3]]){
  const group=document.createElement('fieldset');
  const counter=text('span','');
  counter.className='king-selection-count';
  const legend=text('legend',label);
  legend.append(counter);group.append(legend);
  const options=document.createElement('div');
  options.className='king-choice-grid';
  group.append(options);
  const inputs=[];
  for(const [id,rank] of Object.entries(items)){
   const card=run.entry(id);
   if(!card||rank<=0)continue;
   const option=text('label','');
   const input=document.createElement('input');
   input.type=type;input.name=label;input.value=id;
   const icon=document.createElement('img');icon.src=card.icon;icon.alt='';
   const copy=text('span','');
   copy.append(text('strong',card.name),text('small','Nível '+rank));
   option.append(input,icon,copy);
   options.append(option);inputs.push(input);
  }
  const count=Math.min(maximum,inputs.length);
  selections.push({items,inputs,count,counter});
  if(!inputs.length)options.append(text('span','Nenhuma habilidade adquirida'));
  form.append(group);
 }
 const confirm=text('button','Enfrentar King Slime');
 confirm.type='submit';confirm.className='king-confirm';
 form.append(confirm);
 form.onchange=()=>{
  for(const {inputs,count,counter} of selections){
   const checked=inputs.filter(input=>input.checked).length;
   counter.textContent=checked+' / '+count;
   for(const input of inputs){
    if(input.type==='checkbox')input.disabled=checked>=count&&!input.checked;
   }
  }
  confirm.disabled=selections.some(({inputs,count})=>inputs.filter(input=>input.checked).length!==count);
 };
 form.onsubmit=event=>{
  event.preventDefault();
  if(confirm.disabled||f.kingEncounter!==encounter)return;
  const [powers,passives]=selections.map(({items,inputs})=>Object.fromEntries(inputs.filter(input=>input.checked).map(input=>[input.value,items[input.value]])));
  Object.assign(run,{powers:{[basic]:basicRank,...powers},passives,pending:0,revision:run.revision+1});
  s.hp=Math.min(s.hp,run.stats().maxHp);
  s.powers.reset();
  const landing=Boss.target(s,f.padKing,300)||f.padKing.action.from;
  Object.assign(f.padKing,landing);
  s.hurt=Math.max(s.hurt,1);
  encounter.stage='fight';
  f.enterKingPhase(s,1);
  panel.close();panel.classList.remove('king-build-panel');s.phase='playing';s.active=true;s.ctx.clearInput();
  root.ExpeditionHud193?.refreshBuild(s);
  root.VocationAttackReview.resume();
 };
 form.onchange();
 panel.append(form);
 panel.showModal();
}
function arrive(f,s){
 const encounter=f.kingEncounter,b=f.padKing,jump=b.action;
 let last=performance.now();
 function animate(now){
  if(f.kingEncounter!==encounter||s.phase!=='king-intro')return;
  const dt=Math.min(.05,(now-last)/1000);last=now;
  jump.age+=dt;b.age+=dt;
  for(const enemy of s.enemies)enemy.death-=dt;
  if(s.enemies.length&&s.enemies.every(enemy=>enemy.death<=0)){s.enemies=[];s.enemyDrawList=[];}
  if(jump.age>=2.25&&!jump.hit){
   jump.hit=true;
   Object.assign(b,jump.target);
   f.padImpact={...jump.target,age:0};
   root.GameAudio?.play('hurt',{volume:.65,priority:true});
  }
  if(jump.hit){
   f.padImpact.age+=dt;
   encounter.pulse=Math.min(1,(jump.age-2.25)/.8);
   if(encounter.pulse>=1){revealBuild(f,s);return;}
  }
  s.ctx.draw();
  requestAnimationFrame(animate);
 }
 requestAnimationFrame(animate);
}
function updateHUD(f,s){
 const encounter=f.kingEncounter,b=f.padKing;
 hud.hidden=encounter?.stage!=='fight'||b.dead||!s.active;
 if(hud.hidden)return;
 const healthPercent=100*b.hp/b.maxHp;
 if(bar.value!==healthPercent)bar.value=healthPercent;
 const vulnerable=f.kingPads.phase==='vulnerable'||encounter.exposed>0;
 hud.classList.toggle('is-vulnerable',vulnerable);
 hud.classList.toggle('is-guarded',!vulnerable);
 let detail=vulnerable?'Vulnerável':'Invulnerável';
 if(encounter.phase===2&&!vulnerable){
  const color=padNames[b.action.padColor];
  detail=color?
   (encounter.padHint?'Atraia o salto até o piso '+color+' e desvie. Esc abre o mapa.':'Salto · piso '+color):
   (encounter.padHint?'Observe a cor antes do salto. Esc abre o mapa.':'Aguardando o salto');
 }
 if(encounter.phase===3)detail=vulnerable?'Vulnerável':'Monstros restantes · '+remaining(encounter);
 if(status.textContent!==detail)status.textContent=detail;
}
function remaining(e){return e.pending+e.wave.filter(mob=>!mob.dead).length;}
function summon(s,e){
 if(e.pending===0)return;
 const [x,y]=s.ctx.bodyCenter();
 const type=['normal','blue','red','purple'][(e.pending+e.waveIndex-1)%4];
 const profile=root.SlimeProfiles[type];
 const hp=Math.round(profile.hp*(1+(e.waveIndex-1)*.3));
 const touchDamage=Math.round((profile.touchDamage??10)*(1+(e.waveIndex-1)*.15));
 for(let i=0;i<48;i++){
  const angle=s.random()*Math.PI*2,radius=250+s.random()*650;
  const px=x+Math.cos(angle)*radius,py=y+Math.sin(angle)*radius;
  if(!s.director.connected(px,py,profile.radius)||s.enemies.some(m=>!m.dead&&Math.hypot(m.x-px,m.y-py)<m.radius+profile.radius))continue;
  const mob=s.spawn(px,py,{slimeType:type,hp,maxHp:hp,touchDamage,persistentPursuer:true,kingSummon:true});
  if(!mob)continue;
  e.wave.push(mob);
  e.pending--;
  return;
 }
}
function staggerAway(b,s,dt){
 const [px,py]=s.ctx.bodyCenter(),away=Math.atan2(b.y-py,b.x-px);
 const heading=away+Math.sin(b.age*5.2)*.73;
 const speed=165+Math.sin(b.age*9)*19,x=b.x,y=b.y;
 for(const offset of [0,.7,-.7,1.35,-1.35]){
  const angle=heading+offset;
  if(Math.cos(angle-away)<.08)continue;
  Boss.moveBody(b,s,Math.cos(angle)*speed*dt,Math.sin(angle)*speed*dt);
  if(Math.hypot(b.x-x,b.y-y)>.02)break;
 }
 const dx=b.x-x,dy=b.y-y,distance=Math.hypot(dx,dy);
 b.moving=distance>.02;b.distance+=distance;
 Boss.face(b,dx,dy,dt);
}
root.ForestScene=class extends Base{
 async prepare(){await super.prepare();await Promise.all([Art.loadKing(),Boss.prepare()]);return this;}
 reset(){
  super.reset();
  this.clearKingEncounter();
 }
 clearKingEncounter(){
  if(panel.open)panel.close();
  panel.classList.remove('king-build-panel');
  this.kingEncounter=null;this.padKing=null;this.padKingNav=null;this.padImpact=null;
  this.padInvasions=[];
  if(this.kingPads){this.kingPads.damagePerPad=false;this.kingPads.reset();}
  hud.hidden=true;
 }
 startKingEncounter(s){
  if(s.mode?.endless)return;
  this.padKing=Boss.make();
  const [px,py]=s.ctx.bodyCenter(),b=this.padKing;
  let from={x:px,y:py};
  for(const distance of [360,240]){
   for(let i=0;i<16;i++){
    const angle=i*Math.PI/8,x=px+Math.cos(angle)*distance,y=py+Math.sin(angle)*distance;
    if(!s.terrain.canStand(x,y,b.radius+6))continue;
    from={x,y};break;
   }
   if(from.x!==px||from.y!==py)break;
  }
  Object.assign(b,from,{displayAngle:Math.atan2(py-from.y,px-from.x)-Math.PI/2,
   moving:false,action:{kind:'jump',age:0,from,target:{x:px,y:py},hit:false}});
  this.padInvasions=[];this.padInvasionAt=0;this.padReturnAt=0;this.padReturnUrgentUntil=0;
  this.padReturnMetrics={returned:0,deferred:0};this.padInvasionMetrics={queued:0,spawned:0};
  this.padImpact=null;
  this.kingEncounter={stage:'intro',phase:1};
  for(const enemy of s.enemies){enemy.dead=true;enemy.death=.35;}
  s.initialBursts=[];s.ctx.world.shots=[];s.ctx.world.impacts=[];
  s.ctx.player.attackTime=null;s.ctx.dash.reset();
  s.slimeCombat.reset();s.powers.reset();
  this.kingPads.reset();
  s.active=false;s.phase='king-intro';s.ctx.clearInput();
  root.VocationAttackReview.pause();
  arrive(this,s);
 }
 enterKingPhase(s,phase){
  const b=this.padKing,e=this.kingEncounter,q=this.kingPads;
  Object.assign(e,{phase,wave:[],waveIndex:1,pending:phase===3?chaosSize:0,exposed:0,time:0,nextSpawn:0,jumpSequence:0,jumps:0,restLeft:0,restFloor:0});
  Object.assign(b,{maxHp:phaseHealth[phase-1],hp:phaseHealth[phase-1],speed:[145,195,195][phase-1]*(s.mode?.movement??1),
   jumpOnly:phase<=2,jumpTempo:1,
   lastJump:b.age,jumpEvery:[8.5,13,10][phase-1],actionDelay:[2.5,3.6,2.8][phase-1],
   chargeTime:[.9,.8,.72][phase-1],dashSpeed:[620,740,750][phase-1]*(s.mode?.movement??1),
   slamRecovery:phase===2?2.6:.85,dashRecovery:[.6,1.7,.65][phase-1]});
  q.reset();q.deferVulnerability=false;q.damagePerPad=phase===2;q.bossLanding=phase===2;
  this.padInvasions=[];
  if(phase===2){
   e.padHint=true;
   try{e.padHint=localStorage.getItem(padHintKey)!=='1';}catch{}
   q.start();
  }
  if(phase===3)s.enemies=[];
  if(phase===1)this.startKingJumpSequence(s);
  else Boss.startChase(b,2.4);
 }
 startKingJumpSequence(s,advance=false){
  const b=this.padKing,e=this.kingEncounter,q=this.kingPads;
  if(advance)e.jumpSequence=Math.min(e.jumpSequence+1,jumpSequences.length-1);
  e.jumps=0;
  e.restLeft=0;
  q.phase='passive';
  q.remaining=0;
  b.jumpTempo=jumpSequences[e.jumpSequence].tempo;
  Boss.startChase(b,0);
  Boss.jump(b,s);
 }
 step(dt,s){
  super.step(dt,s);
  const e=this.kingEncounter,b=this.padKing,q=this.kingPads;
  if(e?.stage!=='fight'||b.dead)return;
  e.time+=dt;
  if(e.pending&&e.time>=e.nextSpawn){e.nextSpawn=e.time+.065;summon(s,e);}
  if(b.stun>0){
   b.stun=Math.max(0,b.stun-dt);
   b.age+=dt;
   b.moving=false;
   return;
  }
  if(e.phase===3){
   if(e.exposed>0){
    b.age+=dt;staggerAway(b,s,dt);
   }else if(remaining(e)===0){
    e.exposed=1;
    b.action={kind:'chase',age:0};b.vx=b.vy=0;b.moving=false;
   }else Boss.step(this,dt,s);
  }else if(e.phase===1){
   if(e.restLeft>0){
    e.restLeft=Math.max(0,e.restLeft-dt);
    if(e.restLeft===0){
     this.startKingJumpSequence(s,true);
    }
   }
   const previous=b.action;
   Boss.step(this,dt,s);
   if(previous.kind==='jump'&&previous.hit&&b.action!==previous){
    if(++e.jumps>=jumpSequences[e.jumpSequence].count){
     e.restLeft=jumpRestSeconds;
     e.restFloor=Math.max(0,b.hp-b.maxHp*phaseOneDamageFraction);
     q.phase='vulnerable';q.remaining=Infinity;
     b.action={kind:'rest',age:0};b.vx=b.vy=0;b.moving=false;
    }else Boss.jump(b,s);
   }
  }else{
   if(q.phase==='vulnerable'&&e.padHint){
    e.padHint=false;
    try{localStorage.setItem(padHintKey,'1');}catch{}
   }
   Boss.step(this,dt,s);
   Boss.invasions(this,dt,s);
  }
 }
 ground(g,camera,w,h){
  super.ground(g,camera,w,h);
  const e=this.kingEncounter;
  if(!e)return;
  const b=this.padKing;
  if(b?.guardLabel&&(this.kingPads.phase==='vulnerable'||e.exposed>0)){
   b.guardLabel.life=0;
   b.guardLabel=null;
  }
  Boss.draw(g,this,root.IslandSession);
  if(e.pulse>0&&e.pulse<1){
   g.save();g.globalAlpha=(1-e.pulse)*.8;g.strokeStyle='#d5bcff';g.lineWidth=8;
   g.beginPath();g.ellipse(this.padKing.x,this.padKing.y,30+e.pulse*330,20+e.pulse*205,0,0,Math.PI*2);g.stroke();
   g.globalAlpha=1-e.pulse*.4;g.fillStyle='#ffe099';g.font='bold 18px system-ui';
   g.textAlign='center';g.fillText('ATORDOADO',this.padKing.x,this.padKing.y-155);g.restore();
  }
  if(e.chest){
   const chest=e.chest,frame=this.frames.treasure142?.[chest.open?1:0];
   g.save();
   const glow=g.createRadialGradient(chest.x,chest.y,4,chest.x,chest.y,72);
   glow.addColorStop(0,'#ffcc6866');glow.addColorStop(1,'#ffcc6800');
   g.fillStyle=glow;g.fillRect(chest.x-72,chest.y-72,144,144);
   if(frame){
    const width=115,height=width*frame.height/frame.width;
    g.filter='sepia(.7) saturate(1.55) brightness(1.47)';
    g.drawImage(frame,chest.x-width/2,chest.y-height*.8,width,height);
   }
   g.restore();
  }
 }
 kingChestHint(g,s){
  const chest=this.kingEncounter?.chest;
  if(!chest||chest.open||Math.hypot(chest.x-s.ctx.bodyCenter()[0],chest.y-s.ctx.bodyCenter()[1])>140)return;
  g.save();g.font='bold 16px system-ui';g.textAlign='center';g.strokeStyle='#221b15';g.lineWidth=4;g.fillStyle='#ffdf90';
  g.strokeText('E · Abrir baú dourado',chest.x,chest.y-65);g.fillText('E · Abrir baú dourado',chest.x,chest.y-65);g.restore();
 }
 async openKingChest(s){
  const encounter=this.kingEncounter,chest=encounter?.chest;
  if(!chest||chest.busy||chest.open||s.phase!=='king-treasure')return false;
  const [x,y]=s.ctx.bodyCenter();
  if(Math.hypot(chest.x-x,chest.y-y)>140)return false;
  chest.busy=true;
  const runId=root.MerchantRunBridge132?.progress?.id;
  let result;
  try{result=await root.GustavEconomy142.act('claimKingReward',runId);}
  catch{result=null;}
  if(this.kingEncounter!==encounter)return false;
  chest.busy=false;
  if(!result?.ok){
   s.number(chest.x,chest.y-55,'Falha ao guardar. Tente novamente.','#ffd38a');
   return false;
  }
  chest.open=true;s.active=false;s.ctx.clearInput();root.VocationAttackReview.pause();
  root.GameAudio?.play('confirm',{priority:true});
  const reward=result.reward,rarity=root.ItemRarity142.get(reward.rarity);
  encounter.rewardName=reward.name+' · '+rarity.name;
  const icon=document.createElement('canvas');icon.width=icon.height=120;
  const name=text('h2',reward.name);name.style.color=rarity.color;
  panel.replaceChildren(text('p','Baú do King Slime'),icon,name,text('p',rarity.name+' · Guardado no inventário'));
  panel.showModal();
  root.ForestChests142?.equipmentArt().then(()=>{
   if(icon.isConnected)root.EquipmentArt123.draw(icon.getContext('2d'),reward.model,60,60,106);
  }).catch(()=>{});
  setTimeout(()=>{
   if(this.kingEncounter!==encounter)return;
   panel.close();s.active=true;s.end('won');
   root.ExpeditionLoot?.settle()?.catch(console.error);
  },3800);
  return true;
 }
 damageables(){
  const others=super.damageables();
  return this.kingEncounter?.stage==='fight'&&!this.padKing.dead?[...others,this.padKing]:others;
 }
 hit(target,damage,s,source,critical=false){
  if(target!==this.padKing||!this.kingEncounter)return super.hit(target,damage,s,source);
  const e=this.kingEncounter;
  if(e.stage!=='fight'||target.dead||!Number.isFinite(damage)||damage<=0)return;
  const [px,py]=s.ctx.bodyCenter();
  const angle=Math.atan2(py-target.y,px-target.x);
  const vulnerable=e.phase===3?e.exposed>0:this.kingPads.phase==='vulnerable';
  if(!vulnerable){
   if(target.age-(target.damageFxAt??-Infinity)<.42)return;
   if(target.age-(target.guardFxAt??-Infinity)>=.5){
    target.guardFxAt=target.age;
    target.guardFxAngle=angle;
    s.number(target.x,target.y-142,'Invulnerável','#b9efee');
    target.guardLabel=s.numbers.at(-1);
    root.GameAudio?.play('shield-block',{x:target.x,y:target.y,volume:.48,cooldown:.5});
   }
   return;
  }
  const applied=damage*(e.phase===1?firstPhaseDamageMultiplier:1);
  if(target.guardLabel){target.guardLabel.life=0;target.guardLabel=null;}
  const floor=e.phase===1?e.restFloor:e.phase===2?target.maxHp*(5-this.kingPads.index)/5:
   e.phase===3?target.maxHp*(4-e.waveIndex)/4:0;
  const effectiveDamage=Math.min(target.hp-floor,applied);
  if(effectiveDamage<=0)return;
  target.hp=Math.max(floor,target.hp-effectiveDamage);
  target.damageFxAt=target.age;
  target.damageFxAngle=angle;
  if(critical)s.feedback.emit('critical',target.x,target.y-45,{life:.32,size:1.35});
  s.applyLifesteal?.(effectiveDamage,source,target);
  if(e.phase===1||target.age-(target.damageLabelAt??-Infinity)>.22){
   s.number(target.x,target.y-135,Math.max(1,Math.round(effectiveDamage)),'#fff0a8');
   target.damageLabelAt=target.age;
  }
  if(target.hp>0){
   if(target.hp===floor){
    if(e.phase===1){
     this.startKingJumpSequence(s,true);
     return;
    }
    if(e.phase===2)this.kingPads.nextDamagePad();
    if(e.phase===3){
     e.exposed=0;e.wave=[];e.waveIndex++;e.pending=chaosSize;e.nextSpawn=e.time;
    }
    Boss.startChase(target,1);
   }
   return;
  }
  if(e.phase<3){this.enterKingPhase(s,e.phase+1);return;}
  target.dead=true;
  hud.hidden=true;
  if(!s.training&&!s.exploration){
   s.frenzyUnlocked=root.StageModes?.defeat('slime-forest','king-slime')??false;
 }
  e.stage='reward';e.chest={x:target.x,y:target.y,open:false};
  s.enemies=[];s.enemyDrawList=[];s.powers.reset();s.slimeCombat.reset();
  s.phase='king-treasure';s.active=true;s.ctx.clearInput();
  s.number(target.x,target.y-85,'Baú dourado','#ffdf90');
 }
};
const sync=()=>{const s=root.IslandSession;if(s?.forest?.kingEncounter)updateHUD(s.forest,s);requestAnimationFrame(sync);};
requestAnimationFrame(sync);
})(window);
