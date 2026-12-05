/* Forest ecology: sticky resin, visible camouflage cues, reactive spores and finite defensive wasps. */
(function(root){'use strict';const kinds=['sap','moss','fungal','hive'],forest=e=>kinds.includes(e.slimeType),wasp=e=>e.slimeType==='forest-wasp',clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),fire=s=>['burn','wandering-flames','meteor','repulsion-seal','demon-fire'].includes(s);
const profiles=root.ForestSlimeProfiles={
 sap:{slimeType:'sap',family:'sap',renderSize:96,radius:29,hp:90,maxHp:90,speed:44,touchDamage:12,knockbackMult:.65,xp:22,hopDuration:1,jumpRest:8,jumpSpread:2},
 moss:{slimeType:'moss',family:'moss',renderSize:68,radius:21,hp:50,maxHp:50,speed:74,touchDamage:10,knockbackMult:1,xp:16,hopDuration:.82,jumpRest:5,jumpSpread:2},
 fungal:{slimeType:'fungal',family:'fungal',renderSize:88,radius:27,hp:74,maxHp:74,speed:52,touchDamage:10,knockbackMult:.8,xp:22,hopDuration:.95,jumpRest:7,jumpSpread:2},
 hive:{slimeType:'hive',family:'hive',renderSize:108,radius:33,hp:135,maxHp:135,speed:36,touchDamage:14,knockbackMult:.45,xp:28,hopDuration:1.05,jumpRest:8,jumpSpread:2}
};const waspProfile=root.ForestWaspProfile={slimeType:'forest-wasp',family:'green',enemyKind:'wasp',renderSize:38,radius:7,hp:8,maxHp:8,speed:175,touchDamage:0,xp:1,knockbackMult:1.2};Object.assign(root.SlimeProfiles,profiles,{'forest-wasp':waspProfile});
root.ForestSlimeRules={version:104,entries:{moss:360,sap:480,fungal:720,hive:960},caps:{moss:3,sap:2,fungal:2,hive:1},maxWasps:12,total:80};
for(const[type,p]of Object.entries(profiles))root.SlimeSizes.profiles[type]={size:p.renderSize,radius:p.radius,label:{sap:'Seiva âmbar',moss:'Musgo camuflada',fungal:'Fúngica',hive:'Colmeia'}[type],group:type==='hive'?'Grande':'Especial'};
const Base=root.SlimeCombat;
root.SlimeCombat=class extends Base{
 reset(){super.reset();this.sapPools=[];this.forestClouds=[];this.leafBursts=[];this.sapExposure=0;this.sporePoison=0;this.sporeTick=.75;this.forestMetrics={stickyRoots:0,hardenings:0,reveals:0,ambushes:0,sporeBursts:0,wasps:0,waspHits:0,waspsRetired:0,hiveSlams:0,hiveSlamHits:0};}
 async prepare(){await super.prepare();const art=await root.ForestSlimeArt.readyPromise;if(!art.prepared){root.SlimePresentation.prepare(art.families);for(const family of Object.values(art.families))for(const cycle of Object.values(family))for(const pose of cycle)art.bytes+=pose.image.width*pose.image.height*8;for(const cycle of Object.values(art.families.sap))for(const pose of cycle)art.hardened(pose);art.prepared=true;}Object.assign(this.art,art.families);return this;}
 init(e){super.init(e);if(forest(e)){e.forestCD=e.specialCooldown??1.5;e.mossRevealed=e.slimeType!=='moss';e.mossAmbush=true;e.sapDistance=0;e.sapHard=0;e.sapHardCD=0;e.hiveBudget=e.milestoneElite?30:6;e.hiveSlamCD=1.4;e.hiveRanged=0;e.fungalReady=false;e.hiveReady=false;}if(wasp(e)){e.waspAge=0;e.waspStruck=false;e.waspReturning=false;e.actionLocked=true;e.jumping=true;e.jumpZ=.6;e.waspPhase=(e.id*.37)%1;}}
 reveal(e){if(e.mossRevealed)return;e.mossRevealed=true;e.actionLocked=false;this.forestMetrics.reveals++;this.leafBursts.push({x:e.x,y:e.y,age:0,life:.55,angle:e.angle});if(this.leafBursts.length>16)this.leafBursts.shift();}
 sapPool(x,y,owner){if(this.sapPools.length>=18)this.sapPools.shift();this.sapPools.push({x,y,owner,radius:34,age:0,life:5,hard:false});}
 harden(e){if(e.sapHardCD>0)return;e.sapPending=true;e.sapHardCD=7;for(const z of this.sapPools)if(z.owner===e.id){z.hard=true;z.life=Math.min(z.life,z.age+1.5);}this.forestMetrics.hardenings++;}
 launchWasps(e){
  const s=this.session,elite=Boolean(e.milestoneElite),living=s.enemies.filter(o=>!o.dead);
  const limit=Math.min(elite?10:3,e.hiveBudget,(elite?16:6)-living.filter(wasp).length,80-living.length);
  const p=s.ctx.bodyCenter(),base=Math.atan2(p[1]-e.y,p[0]-e.x);
  let born=0;
  for(let i=0;i<limit;i++){
   const angle=base+(elite?i*Math.PI*2/limit:(i-1)*.65);
   for(let j=0;j<8;j++){
    const heading=angle+j*.35,ring=elite?e.radius*.8:26;
    const x=e.x+Math.cos(heading)*ring,y=e.y+Math.sin(heading)*ring;
    if(!s.terrain.canStand(x,y,8))continue;
    const profile=elite?{...waspProfile,hp:42,maxHp:42,speed:235,renderSize:44,knockbackMult:.7}:waspProfile;
    const child=s.spawn(x,y,{...profile,waspOwner:e.id,angle:heading-Math.PI/2,
     waspFlank:elite?angle:null,waspCommitAt:1.05+i%2*.32});
    if(child){born++;break;}
   }
  }
  e.hiveBudget-=born;this.forestMetrics.wasps+=born;
  e.hiveReady=false;e.hiveRanged=0;e.forestCD=elite?(born?4.6:1.2):8;
 }
 before(e,p,pace,dt){if(wasp(e)){if(e.dead||pace<=0)return false;e.waspAge+=dt;e.actionLocked=true;e.jumping=true;e.jumpZ=.6;const owner=this.session.enemies.find(o=>o.id===e.waspOwner&&!o.dead);if((!owner||e.waspAge>(e.waspFlank==null?3:4.2))&&!e.waspReturning){e.waspReturning=true;e.waspReturnAt=e.waspAge;}if(e.waspReturning&&((owner&&e.waspAge>.7&&Math.hypot(e.x-owner.x,e.y-owner.y)<24)||e.waspAge-(e.waspReturnAt||0)>1.6)){e.dead=true;e.death=0;e.retired=true;this.forestMetrics.waspsRetired++;return false;}if(e.waspReturning)e.waspGoal=owner?[owner.x,owner.y]:[e.x-Math.sin(e.angle)*180,e.y+Math.cos(e.angle)*180];
  else if(e.waspFlank==null)e.waspGoal=p;
  else if(e.waspAge<.32)e.waspGoal=[e.x+Math.cos(e.waspFlank)*140,e.y+Math.sin(e.waspFlank)*140];
  else{
   const around=Math.atan2(e.y-p[1],e.x-p[0]),delta=wrap(e.waspFlank-around);
   const flank=[p[0]+Math.cos(e.waspFlank)*108,p[1]+Math.sin(e.waspFlank)*108];
   const inPosition=Math.hypot(e.x-flank[0],e.y-flank[1])<48;
   if(e.waspStrikeTarget||e.waspAge>=2.4||inPosition&&e.waspAge>=e.waspCommitAt)e.waspGoal=e.waspStrikeTarget??=[...p];
   else if(Math.hypot(e.x-p[0],e.y-p[1])<160&&Math.abs(delta)>.55){
    const arc=around+clamp(delta,-.65,.65);
    e.waspGoal=[p[0]+Math.cos(arc)*112,p[1]+Math.sin(arc)*112];
   }else e.waspGoal=flank;
  }
  return true;}
 if(!forest(e))return super.before(e,p,pace,dt);if(e.dead||pace<=0)return false;
  if(e.slimeType==='hive'&&e.milestoneElite)e.hiveSlamCD=Math.max(0,e.hiveSlamCD-dt);
  e.forestCD=Math.max(0,e.forestCD-dt);e.sapHardCD=Math.max(0,e.sapHardCD-dt);
 if(e.slimeType==='moss'&&!e.mossRevealed){e.actionLocked=true;if(Math.hypot(e.x-p[0],e.y-p[1])<=110)this.reveal(e);else return false;}
 const a=e.action;
 if(a?.kind==='hive-slam-prep'){
  a.age+=dt;
  if(a.age>=a.duration){
   this.begin(e,'hive-slam-air',.72,{from:[e.x,e.y],to:a.to});
   e.jumping=true;
  }
  return false;
 }
 if(a?.kind==='hive-slam-air'){
  a.age+=dt;
  const q=clamp(a.age/a.duration,0,1),travel=q*q*(3-2*q);
  this.session.terrain.move(e,a.from[0]+(a.to[0]-a.from[0])*travel-e.x,a.from[1]+(a.to[1]-a.from[1])*travel-e.y);
  e.jumping=true;e.jumpDuration=a.duration;e.jumpTimer=a.age;e.jumpZ=root.SlimePresentation.height(q,true);
  if(q===1){
   this.forestMetrics.hiveSlams++;
   if(Math.hypot(e.x-p[0],e.y-p[1])<e.radius+32&&this.canSee(e,p)&&this.hurt(26,'hive-slam',e.x,e.y))this.forestMetrics.hiveSlamHits++;
   root.GameAudio?.play('hit',{x:e.x,y:e.y,volume:.65,cooldown:.15});
   this.begin(e,'recover',.58,{after:'stomp'});
   e.hiveSlamCD=3.4;
  }
  return false;
 }
 if(a?.kind==='sap-descend'){a.age+=dt;const q=Math.min(1,a.age/a.duration);e.jumping=true;e.jumpTimer=a.age;e.jumpDuration=a.duration;e.jumpZ=1-q;if(q>=1){e.jumping=false;e.jumpZ=0;e.action=null;e.actionLocked=false;e.jumpCooldown=2;}return false;}if(a?.kind==='moss-leap'){a.age+=dt;const q=Math.min(1,a.age/a.duration),u=q*q*(3-2*q);this.session.terrain.move(e,a.from[0]+(a.to[0]-a.from[0])*u-e.x,a.from[1]+(a.to[1]-a.from[1])*u-e.y);e.jumping=true;e.jumpTimer=a.age;e.jumpDuration=a.duration;e.jumpZ=root.SlimePresentation.height(q,true);if(q>=1){e.jumping=false;e.jumpZ=0;if(Math.hypot(e.x-p[0],e.y-p[1])<e.radius+25&&this.canSee(e,p))this.hurt(11,'moss',e.x,e.y);this.begin(e,'recover',.5);}return false;}
 if(a&&['sap-drip','sap-harden','fungal-swell','hive-open'].includes(a.kind)){a.age+=dt;if(['fungal-swell','hive-open'].includes(a.kind))e.bodyInflation=1+Math.sin(Math.min(1,a.age/a.duration)*Math.PI)*(a.kind==='fungal-swell'?.07:.04);if(a.kind==='sap-harden')e.sapHard=Math.max(0,a.duration-a.age);if(a.age<a.duration)return false;if(a.kind==='sap-drip'){const r=e.renderSize*.3;this.sapPool(e.x-Math.sin(e.angle)*r,e.y+Math.cos(e.angle)*r,e.id);e.forestCD=4.8;}if(a.kind==='fungal-swell'){if(this.forestClouds.length>=8)this.forestClouds.shift();this.forestClouds.push({x:e.x,y:e.y,radius:90,age:0,life:2.8});this.forestMetrics.sporeBursts++;e.fungalReady=false;e.forestCD=6.5;}if(a.kind==='hive-open')this.launchWasps(e);e.bodyInflation=1;e.action=null;e.actionLocked=false;e.jumpCooldown=1.5;return false;}
 if(!e.action&&!e.jumping){if(e.slimeType==='moss'&&e.mossAmbush&&Math.hypot(e.x-p[0],e.y-p[1])<230){e.mossAmbush=false;const to=this.leapTarget(e,p,165);this.begin(e,'moss-leap',.58,{from:[e.x,e.y],to});e.angle=Math.atan2(to[1]-e.y,to[0]-e.x)-Math.PI/2;e.jumping=true;this.forestMetrics.ambushes++;return false;}if(e.slimeType==='sap'&&e.sapPending){e.sapPending=false;e.sapHard=2.8;this.begin(e,'sap-harden',2.8);return false;}if(e.slimeType==='sap'&&e.forestCD<=0&&Math.hypot(e.x-p[0],e.y-p[1])<280){this.begin(e,'sap-drip',.5);return false;}if(e.slimeType==='fungal'&&e.fungalReady){this.begin(e,'fungal-swell',.65);return false;}if(e.slimeType==='hive'&&(e.hiveReady||e.milestoneElite&&e.hiveBudget>0&&e.forestCD<=0&&Math.hypot(e.x-p[0],e.y-p[1])<430)){this.begin(e,'hive-open',e.milestoneElite?.65:.35);return false;}
  if(e.slimeType==='hive'&&e.milestoneElite&&e.hiveSlamCD<=0&&Math.hypot(e.x-p[0],e.y-p[1])<345&&this.canSee(e,p)){
   const to=this.leapTarget(e,p,305);
   e.angle=Math.atan2(to[1]-e.y,to[0]-e.x)-Math.PI/2;
   this.begin(e,'hive-slam-prep',.62,{to});
   return false;
  }
 }
 return super.before(e,p,pace,dt);
 }
 after(e,dx,dy,dt){if(wasp(e)){if(e.dead||e.freeze>0||e.stun>0||e.root>0||e.pushTime>0)return;e.waspPhase=(e.waspPhase+dt*12)%1;if(!e.waspStruck&&!e.waspReturning&&(e.waspFlank==null?e.waspAge>.22:e.waspStrikeTarget)){const p=this.session.ctx.bodyCenter(),x=e.x-dx,y=e.y-dy,n=dx*dx+dy*dy,q=clamp(((p[0]-x)*dx+(p[1]-y)*dy)/(n||1),0,1);if(Math.hypot(x+dx*q-p[0],y+dy*q-p[1])<24){e.waspStruck=true;e.waspReturning=true;e.waspReturnAt=e.waspAge;if(this.hurt(e.waspFlank==null?3:8,'wasp',e.x,e.y))this.forestMetrics.waspHits++;}}return;}if(e.slimeType==='moss'&&!e.mossRevealed){if(e.freeze<=0&&e.stun<=0&&e.root<=0)e.crawlAge+=dt*.09;return;}super.after(e,dx,dy,dt);if(e.slimeType==='sap'&&!e.dead&&!e.jumping&&!e.action&&e.freeze<=0&&e.stun<=0&&e.root<=0){e.sapDistance+=Math.hypot(dx,dy);if(e.sapDistance>=72){e.sapDistance=0;this.sapPool(e.x,e.y,e.id);}}}
 addTrail(e,scale){super.addTrail(e,scale);if(forest(e)&&this.gooTrail.length)this.gooTrail[this.gooTrail.length-1].family={sap:'orange',moss:'green',fungal:'acid',hive:'orange'}[e.slimeType];}
 mitigate(e,amount,source){const value=super.mitigate(e,amount,source);return e.slimeType==='sap'&&(e.sapHard>0||e.sapPending)&&!['poison','burn'].includes(source)?value*1.35:value;}
 onHit(e,origin,source){if(!forest(e))return super.onHit(e,origin,source);if(e.dead)return;if(e.slimeType==='sap'&&fire(source))this.harden(e);if(e.slimeType==='moss')this.reveal(e);if(['burn','poison'].includes(source))return;if(e.slimeType==='fungal'&&e.forestCD<=0)e.fungalReady=true;if(e.slimeType==='hive'&&e.forestCD<=0&&e.hiveBudget>0){const close=source==='knight'||origin&&Math.hypot(origin[0]-e.x,origin[1]-e.y)<130;e.hiveRanged++;if(close||e.hiveRanged>=3)e.hiveReady=true;}}
 update(dt){super.update(dt);const s=this.session,p=s.ctx.bodyCenter();let sticky=false;const fires=[...(s.powers?.objects||[]).filter(o=>['wandering-flames','demon-fire'].includes(o.id)),...(s.powers?.zones||[]).filter(o=>o.id==='meteor'&&o.age>=(o.delay||0))];for(const z of this.sapPools){z.age+=dt;if(!z.hard&&fires.some(o=>Math.hypot(o.x-z.x,o.y-z.y)<z.radius+(o.radius||15))){z.hard=true;z.life=Math.min(z.life,z.age+1.5);}if(!z.hard&&!s.ctx.dash.active&&Math.hypot(z.x-p[0],z.y-p[1])<z.radius+12)sticky=true;}this.sapPools=this.sapPools.filter(z=>z.age<z.life);if(sticky){this.playerSlow=Math.min(this.playerSlow,.65);this.sapExposure+=dt;if(this.sapExposure>=.8){if(s.forest?.control?.({player:true,x:p[0],y:p[1]},.5,s))this.forestMetrics.stickyRoots++;this.sapExposure=0;}}else this.sapExposure=0;
 for(const z of this.forestClouds){z.age+=dt;if(Math.hypot(z.x-p[0],z.y-p[1])<z.radius&&this.session.navigation.clear(z,{x:p[0],y:p[1]},4)&&!s.ctx.dash.active)this.sporePoison=Math.max(this.sporePoison,2);}this.forestClouds=this.forestClouds.filter(z=>z.age<z.life);if(this.sporePoison>0){this.sporePoison=Math.max(0,this.sporePoison-dt);this.sporeTick-=dt;if(this.sporeTick<=0){this.sporeTick=.75;this.hurt(3,'acid',p[0],p[1]);s.feedback.emit('poison-hit',p[0],p[1],{size:.45,life:.2});}}else this.sporeTick=.75;for(const f of this.leafBursts)f.age+=dt;this.leafBursts=this.leafBursts.filter(f=>f.age<f.life);
 }
 drawGround(g){super.drawGround(g);for(const z of this.sapPools)root.ForestSlimeArt.effect(g,0,z.hard?2:1,z.x,z.y,z.radius*2,Math.min(1,z.age/.18,(z.life-z.age)/.6)*.88);}
 draw(g){super.draw(g);for(const z of this.forestClouds){const u=z.age/z.life,frame=u<.15?0:u<.4?1:u<.8?2:3;root.ForestSlimeArt.effect(g,2,frame,z.x,z.y-8,z.radius*2,Math.min(1,z.age/.2,(z.life-z.age)/.6)*.74);}for(const f of this.leafBursts)root.ForestSlimeArt.effect(g,1,Math.min(3,Math.floor(f.age/f.life*4)),f.x,f.y,85,1-f.age/f.life,f.angle);}
 drawShadow(g,e){if(wasp(e)){root.ForestSlimeArt.effect(g,3,Math.floor(e.waspPhase*4)%4,e.x,e.y,e.renderSize,1,e.angle,true);return;}g.save();if(e.slimeType==='moss'&&!e.mossRevealed)g.globalAlpha*=.45;super.drawShadow(g,e);g.restore();}
 drawEnemy(g,e){if(wasp(e)){root.ForestSlimeArt.effect(g,3,Math.floor(e.waspPhase*4)%4,e.x,e.y-8,e.renderSize,e.flash>0?.7:1,e.angle);return;}g.save();if(e.slimeType==='moss'&&!e.mossRevealed)g.globalAlpha*=.48;let pose,old;if(e.slimeType==='sap'&&(e.sapHard>0||e.sapPending)){const v=root.SlimePresentation.visual(e);pose=this.art.sap[v.kind][v.frame];old=pose.material;pose.material=root.ForestSlimeArt.hardened(pose);}try{super.drawEnemy(g,e);}finally{if(pose)pose.material=old;g.restore();}}
 install(){super.install();if(!this.session.training)return;const select=[...document.querySelectorAll('main nav select')].find(s=>s.querySelector('[value="mixed"]'));if(!select)return;for(const[id,label]of [['forest-slimes','Slimes · floresta'],['sap','Seiva âmbar'],['moss','Musgo camuflada'],['fungal','Esporo fúngica'],['hive','Colmeia e vespas']]){const o=document.createElement('option');o.value=id;o.textContent=label;select.append(o);}const kind=new URLSearchParams(location.search).get('encounter');if(['forest-slimes',...kinds].includes(kind))select.value=kind;}
 showcase(kind){if(!['forest-slimes',...kinds].includes(kind))return super.showcase(kind);const s=this.session,p=s.ctx.bodyCenter();s.enemies=[];this.reset();s.nextSpawn=Infinity;s.director.batPending=null;const types=kind==='forest-slimes'?kinds:[kind];for(let i=0;i<types.length;i++)for(let j=0;j<32;j++){const a=i*Math.PI*2/types.length+j*.15,r=230+j*8,x=p[0]+Math.cos(a)*r,y=p[1]+Math.sin(a)*r,profile=profiles[types[i]];if(!s.terrain.canStand(x,y,profile.radius+4))continue;s.spawn(x,y,{...profile,specialCooldown:.3,jumpCooldown:2});break;}}
};
const Nav=root.EnemyNavigation;
root.EnemyNavigation=class extends Nav{
 neighbours(e){const all=super.neighbours(e);return wasp(e)?all.filter(wasp):all.filter(o=>!wasp(o));}
 move(e,p,pace,dt){if(!wasp(e))return super.move(e,p,pace,dt);if(pace<=0)return;const goal=e.waspGoal||p,base=Math.atan2(goal[1]-e.y,goal[0]-e.x),clear=(x,y)=>root.BatFlight?root.BatFlight.clear(this.terrain,x,y,e.radius):this.terrain.canStand(x,y,e.radius);let desired=null;for(const offset of [0,.5,-.5,1.1,-1.1,1.57,-1.57]){const a=base+offset;if(clear(e.x+Math.cos(a)*22,e.y+Math.sin(a)*22)){desired=a-Math.PI/2;break;}}if(desired===null)return;e.angle+=clamp(wrap(desired-e.angle),-5*dt,5*dt);const distance=e.speed*dt*pace,x=e.x-Math.sin(e.angle)*distance,y=e.y+Math.cos(e.angle)*distance;if(clear(x,y)){e.x=x;e.y=y;}}
 separate(){const all=this.enemies;this.enemies=all.filter(e=>!wasp(e));try{super.separate();}finally{this.enemies=all;this.hash();}}
};
const Director=root.SurvivalDirector;
root.SurvivalDirector=class extends Director{
 place(x,y,options={}){if(options.slimeType!=='sap')return super.place(x,y,options);const f=this.session.forest,tree=f?.nearby?.(x,y,320).find(o=>(o.kind==='tree'||o.crownY!==undefined)&&Math.hypot(o.x-x,o.y-y)<Math.max(150,(o.width||180)*.6));if(!tree)return null;const e=super.place(x,y,options);if(e){this.session.slimeCombat.begin(e,'sap-descend',.55);e.jumping=true;e.jumpZ=1;}return e;}
 cap(type){return type==='forest-wasp'?12:root.ForestSlimeRules.caps[type]??super.cap(type);}
 chooseType(){const s=this.session,types=kinds.filter(type=>s.elapsed>=root.ForestSlimeRules.entries[type]&&s.enemies.filter(e=>!e.dead&&e.slimeType===type).length<this.cap(type));return types.length&&s.random()<.12?types[Math.floor(s.random()*types.length)]:super.chooseType();}
};
})(window);
