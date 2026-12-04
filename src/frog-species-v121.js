/* Whole-pose animation and bounded encounters. Timing values are provisional, not balance. */
(function(root){'use strict';
const is=e=>e.enemyKind==='forest-frog',clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const profiles=root.ForestFrogProfiles={};
for(const [id,size,radius,hp,speed,xp] of [['glass',88,22,64,105,16],['gold',72,18,55,155,18],['croaker',92,23,78,90,20],['horned',128,32,130,68,26]])profiles['frog-'+id]={slimeType:'frog-'+id,enemyKind:'forest-frog',frogSpecies:id,family:'green',renderSize:size,radius,hp,maxHp:hp,speed,xp,touchDamage:0,knockbackMult:.65};
Object.assign(root.SlimeProfiles,profiles);
root.FrogMotion121={
 pose(e,value,dt){const a=e.frogPose??={from:0,to:0,age:1,mix:1};if(value!==a.to){a.from=a.mix<.5?a.from:a.to;a.to=value;a.age=0;}a.age+=dt;a.mix=clamp(a.age/.075,0,1);a.mix=a.mix*a.mix*(3-2*a.mix);},
 drawFrames:root.FrogPoseBlend121,

 draw(g,e,shadow,light){const a=e.frogPose||{from:0,to:0,mix:1},birth=Math.min(1,(e.frogBirth??1)/.25),fade=e.dead?clamp((e.death||0)/.25,0,1):e.frogClone?Math.min(1,(e.cloneLife||0)/.4):1;this.drawFrames(g,root.FrogSpeciesArt.species[e.frogSpecies].frames,a,e.x,e.y,e.renderSize,e.angle,shadow,birth*fade*(e.frogClone?.76:1));}
};
const Base=root.SlimeCombat;
root.SlimeCombat=class extends Base{
 snapshot(){return {...super.snapshot(),forestFrogs:{metrics:{...this.frogStats},waves:this.frogWaves?.length||0,binding:this.frogBinding?{owner:this.frogBinding.owner.id,remaining:this.frogBinding.life-this.frogBinding.age}:null}};}
 install(){super.install();const select=[...document.querySelectorAll('main nav select')].find(s=>s.querySelector('[value="mixed"]'));if(!select)return;for(const[id,label]of [['frog-species','Sapos · quatro espécies'],['frog-glass','Sapo-de-Vidro'],['frog-gold','Sapo-Dourado'],['frog-croaker','Perereca do Coaxo'],['frog-horned','Sapo-Chifrudo']])if(!select.querySelector('[value="'+id+'"]')){const o=document.createElement('option');o.value=id;o.textContent=label;select.append(o);}const chosen=new URLSearchParams(location.search).get('encounter');if(chosen==='frog-species'||profiles[chosen])select.value=chosen;}
 async prepare(){await super.prepare();await root.FrogSpeciesArt.readyPromise;return this;}
 reset(){super.reset();this.frogWaves=[];this.frogMotes=[];this.frogBinding=null;this.frogStats={clones:0,stolenXP:0,stolenGold:0,waves:0,waveHits:0,pulls:0};}
 init(e){super.init(e);if(!is(e))return e;Object.assign(e,{actionLocked:true,action:null,shield:false,inPlaceJump:false,jumpCooldown:Infinity,jumpZ:0,frogPhase:0,frogBirth:0,frogCooldown:1+(e.id%4)*.3,frogGoal:null,frogPose:{from:0,to:0,age:1,mix:1},cargoXP:0,cargoGold:0});return e;}
 onHit(e,origin,source){if(!is(e))return super.onHit(e,origin,source);if(!e.dead)return;e.frogCast=null;
  const s=this.session;if(e.frogClone){s.kills=Math.max(0,s.kills-1);const i=s.gems.findLastIndex(g=>g.x===e.x&&g.y===e.y&&g.value===0);if(i>=0)s.gems.splice(i,1);return;}
  if(!e.cargoReturned){e.cargoReturned=true;if(e.cargoXP)s.gems.push({x:e.x-12,y:e.y,value:e.cargoXP,age:0});if(e.cargoGold)s.forest.loot.push({kind:'gold',x:e.x+12,y:e.y,value:e.cargoGold,age:0});}
 }
 turnFrog(e,to,dt){const delta=wrap(Math.atan2(to[1]-e.y,to[0]-e.x)-Math.PI/2-e.angle);e.angle+=clamp(delta,-2.6*dt,2.6*dt);return Math.abs(delta);}
 before(e,p,pace,dt){if(!is(e))return super.before(e,p,pace,dt);e.actionLocked=true;e.frogMoving=false;if(e.dead||pace<=0)return false;const s=this.session;e.frogBirth+=dt;e.frogCooldown=Math.max(0,e.frogCooldown-dt);if(e.frogClone){e.cloneLife-=dt;if(e.cloneLife<=0){e.dead=true;e.death=.25;return false;}}
  if(this.frogBinding?.owner===e&&!e.frogCast)return false;
  if(e.frogCast){const a=e.frogCast;a.age+=dt;if(!a.released&&a.age>=a.release){a.released=true;this.releaseFrog(e,a);}if(a.age>=a.duration){e.frogCast=null;e.frogCooldown=a.kind==='steal'?.12:e.frogSpecies==='glass'?8:e.frogSpecies==='horned'?5:4;}return false;}
  const d=Math.hypot(e.x-p[0],e.y-p[1]);e.frogGoal=[...p];e.frogSpeed=e.speed;
  if(e.frogSpecies==='gold'){
   let target=null,best=520;for(const item of [...s.gems,...(s.forest.loot||[]).filter(l=>l.kind==='gold')]){if(item.collected)continue;const dist=Math.hypot(item.x-e.x,item.y-e.y);if(dist<best&&s.terrain.canStand(item.x,item.y,e.radius+3)&&s.navigation.clear(e,item,e.radius+3)){target=item;best=dist;}}
   if(target){e.frogGoal=[target.x,target.y];if(best<e.radius+17&&e.frogCooldown<=0){const gold=target.kind==='gold';target.collected=true;if(gold){e.cargoGold+=target.value;this.frogStats.stolenGold+=target.value;s.forest.loot=s.forest.loot.filter(l=>l!==target);}else{e.cargoXP+=target.value;this.frogStats.stolenXP+=target.value;s.gems=s.gems.filter(l=>l!==target);}this.frogMotes.push({from:[target.x,target.y],owner:e,age:0,life:.24,gold});this.beginFrog(e,'steal',.7,.35,p);return false;}}
   else{e.goldWanderFor=(e.goldWanderFor||0)-dt;if(!e.goldWander||e.goldWanderFor<=0||Math.hypot(e.goldWander.x-e.x,e.goldWander.y-e.y)<24){e.goldWander=null;for(let i=0;i<20;i++){e.goldSeed=(Math.imul(e.goldSeed??(e.id*7919),1664525)+1013904223)>>>0;const a=e.goldSeed/4294967296*Math.PI*2,r=220+(i%5)*45,q={x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r};if(s.terrain.canStand(q.x,q.y,e.radius+4)&&s.navigation.clear(e,q,e.radius+4)){e.goldWander=q;e.goldWanderFor=6;break;}}}if(!e.goldWander)return false;e.frogGoal=[e.goldWander.x,e.goldWander.y];}
  }else if(!e.frogClone&&e.frogCooldown<=0&&d<490&&s.navigation.clear(e,{x:p[0],y:p[1]},5)){
   const error=this.turnFrog(e,p,dt);if(error<.16){if(e.frogSpecies==='glass'){this.beginFrog(e,'clone',1.4,.82,p);return false;}if(e.frogSpecies==='croaker'&&d>100){this.beginFrog(e,'croak',1.15,.62,p);return false;}if(e.frogSpecies==='horned'&&d>75&&d<350){this.beginFrog(e,'tongue',1.15,.38,p);return false;}}
  }
  if(d<e.radius+22&&e.frogSpecies!=='gold'){this.hurt(e.frogClone?5:8,'frog-contact',e.x,e.y);return false;}
  if(e.frogSpecies==='croaker'&&d>200&&d<310)return false;
  e.frogMoving=true;return true;
 }
 beginFrog(e,kind,duration,release,p){e.frogCast={kind,age:0,duration,release,released:false,from:[e.x,e.y],target:[...p],angle:e.angle};}
 releaseFrog(e,a){const s=this.session;if(a.kind==='clone'){
   const count=s.enemies.filter(o=>is(o)&&!o.dead&&o.frogClone).length;let made=0;for(let i=0;i<12&&made<2&&count+made<8&&s.enemies.filter(o=>!o.dead).length<80;i++){const angle=e.angle+i*2.399963,r=65+i%3*22,x=e.x+Math.cos(angle)*r,y=e.y+Math.sin(angle)*r;if(!s.terrain.canStand(x,y,e.radius+5)||!s.navigation.clear(e,{x,y},e.radius)||s.enemies.some(o=>!o.dead&&Math.hypot(o.x-x,o.y-y)<o.radius+e.radius+6))continue;s.spawn(x,y,{...profiles['frog-glass'],frogClone:true,cloneLife:7,cloneOwner:e.id,hp:1,maxHp:1,xp:0,angle:e.angle});made++;this.frogStats.clones++;}
  }else if(a.kind==='croak'&&this.frogWaves.length<12){const theta=a.angle+Math.PI/2;this.frogWaves.push({x:e.x+Math.cos(theta)*32,y:e.y+Math.sin(theta)*32,angle:theta,age:0,life:1.4,hit:false});this.frogStats.waves++;}
  else if(a.kind==='tongue'){a.origin=[e.x+Math.cos(a.angle+Math.PI/2)*e.renderSize*.28,e.y+Math.sin(a.angle+Math.PI/2)*e.renderSize*.28];const dx=a.target[0]-a.origin[0],dy=a.target[1]-a.origin[1],d=Math.hypot(dx,dy)||1;a.tip=[a.origin[0]+dx/d*Math.min(330,d+35),a.origin[1]+dy/d*Math.min(330,d+35)];}
 }
 after(e,dx,dy,dt){if(!is(e))return super.after(e,dx,dy,dt);if(e.dead||e.freeze>0||e.stun>0||e.root>0||e.pushTime>0)return;const a=e.frogCast;let frame=this.frogBinding?.owner===e?9:0;
  if(a){const t=clamp(a.age/a.duration,0,1);frame=a.kind==='tongue'?(a.age<.25?8+Math.floor(a.age/.125):9):8+Math.min(7,Math.floor(t*8));if(a.kind==='tongue'&&a.origin&&a.age<.7&&!a.hit){const old=clamp((a.age-dt-a.release)/.18,0,1),q=clamp((a.age-a.release)/.18,0,1),from={x:a.origin[0]+(a.tip[0]-a.origin[0])*old,y:a.origin[1]+(a.tip[1]-a.origin[1])*old},to={x:a.origin[0]+(a.tip[0]-a.origin[0])*q,y:a.origin[1]+(a.tip[1]-a.origin[1])*q},s=this.session,p=s.ctx.bodyCenter();if(root.RunPowers.segment(from,to,{x:p[0],y:p[1],radius:17},7).hit&&s.navigation.clear(e,{x:p[0],y:p[1]},6)){a.hit=true;if(!this.frogBinding&&s.forest.control({player:true,x:p[0],y:p[1]},2.75,s)){this.frogBinding={owner:e,age:0,life:2.75};this.frogStats.pulls++;this.hurt(7,'frog-tongue',e.x,e.y);}}}
  }else if(e.frogMoving){e.frogPhase=(e.frogPhase+Math.hypot(dx,dy)/({glass:80,gold:95,croaker:85,horned:95}[e.frogSpecies]))%1;frame=Math.floor(e.frogPhase*8);}
  root.FrogMotion121.pose(e,frame,dt);
 }
 update(dt){super.update(dt);const s=this.session,p=s.ctx.bodyCenter();for(const w of this.frogWaves){const old={x:w.x,y:w.y};w.age+=dt;w.x+=Math.cos(w.angle)*380*dt;w.y+=Math.sin(w.angle)*380*dt;if(!s.navigation.clear(old,w,4)){w.age=w.life;continue;}if(!w.hit&&root.RunPowers.segment(old,w,{x:p[0],y:p[1],radius:17},28+Math.min(22,w.age*24)).hit){w.hit=true;if(this.hurt(10,'frog-sound',w.x,w.y)){this.frogStats.waveHits++;this.playerSlow=Math.min(this.playerSlow,.65);}}}this.frogWaves=this.frogWaves.filter(w=>w.age<w.life);
  if(this.frogBinding){const b=this.frogBinding,e=b.owner;b.age+=dt;const interrupted=e.dead||e.freeze>0||e.stun>0||s.ctx.dash.active||!s.navigation.clear(e,{x:p[0],y:p[1]},8);if(interrupted||b.age>=b.life){if(s.forest.hazardRoot<=b.life-b.age+dt+.03)s.forest.hazardRoot=0;this.frogBinding=null;}else if(b.age<.55){const dx=e.x-p[0],dy=e.y-p[1],d=Math.hypot(dx,dy)||1,travel=Math.min(Math.max(0,d-e.radius-33),260*dt);if(travel>0){const next=s.projectMove(s.ctx.player.x,s.ctx.player.y,dx/d*travel,dy/d*travel);s.ctx.player.x=next.x;s.ctx.player.y=next.y;}}}
  for(const m of this.frogMotes)m.age+=dt;this.frogMotes=this.frogMotes.filter(m=>m.age<m.life).slice(-16);
 }
 drawEnemy(g,e){if(!is(e))return super.drawEnemy(g,e);root.FrogMotion121.draw(g,e,false);}
 drawShadow(g,e){if(!is(e))return super.drawShadow(g,e);root.FrogMotion121.draw(g,e,true,this.session.forest.light);}
 draw(g){super.draw(g);for(const w of this.frogWaves){const fade=Math.min(1,w.age/.07,(w.life-w.age)/.2);g.save();g.translate(w.x,w.y);g.rotate(w.angle);for(let i=0;i<3;i++){g.strokeStyle=i===0?'#c7d7b7':'#729c91';g.globalAlpha=fade*(.75-i*.17);g.lineWidth=i===0?2.5:1.5;g.beginPath();g.ellipse(-i*17,0,18+i*4,30+Math.min(22,w.age*24),0,-Math.PI*.48,Math.PI*.48);g.stroke();}g.restore();}
  for(const e of this.session.enemies){const a=e.frogCast;if(!is(e)||e.dead||a?.kind!=='tongue'||!a.origin)continue;const b=this.frogBinding?.owner===e?this.session.ctx.bodyCenter():null,q=b?1:a.age<.65?clamp((a.age-a.release)/.18,0,1):clamp((a.duration-a.age)/.5,0,1);this.drawFrogTongue(g,a.origin,b||[a.origin[0]+(a.tip[0]-a.origin[0])*q,a.origin[1]+(a.tip[1]-a.origin[1])*q]);}
  const b=this.frogBinding;if(b&&!b.owner.frogCast){const e=b.owner;this.drawFrogTongue(g,[e.x+Math.cos(e.angle+Math.PI/2)*e.renderSize*.28,e.y+Math.sin(e.angle+Math.PI/2)*e.renderSize*.28],this.session.ctx.bodyCenter());}
  for(const m of this.frogMotes){const t=m.age/m.life,x=m.from[0]+(m.owner.x-m.from[0])*t,y=m.from[1]+(m.owner.y-m.from[1])*t;g.save();g.globalAlpha=Math.sin(t*Math.PI);g.fillStyle=m.gold?'#dab769':'#8ac3d4';g.fillRect(Math.round(x)-2,Math.round(y)-3,4,6);g.restore();}
 }
 drawFrogTongue(g,from,to){g.save();g.lineCap='round';for(const [width,color,dy]of [[11,'#10190d60',4],[8,'#57372e',0],[5,'#b47c6c',0],[1,'#dfb69a',-1]]){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(from[0],from[1]+dy);g.lineTo(to[0],to[1]+dy);g.stroke();}g.restore();}
 showcase(kind){const list=kind==='frog-species'?Object.keys(profiles):profiles[kind]?[kind]:null;if(!list)return super.showcase(kind);const s=this.session,p=s.ctx.bodyCenter();s.enemies=[];s.nextSpawn=Infinity;this.frogWaves=[];this.frogBinding=null;for(const [i,type]of list.entries()){const angle=i*Math.PI/2+.25;for(let r=280;r<600;r+=25){const x=p[0]+Math.cos(angle)*r,y=p[1]+Math.sin(angle)*r;if(s.terrain.canStand(x,y,profiles[type].radius+5)){s.spawn(x,y,{...profiles[type],angle:angle+Math.PI/2});if(type==='frog-gold'){s.gems.push({x:x+85,y,value:12,age:1});s.forest.loot.push({x:x+50,y:y+50,kind:'gold',value:3,age:1});}break;}}}
 }
};
const Nav=root.EnemyNavigation;root.EnemyNavigation=class extends Nav{
 separate(){super.separate();const list=this.enemies.filter(e=>is(e)&&!e.dead);for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const e=list[i],o=list[j];let dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy);const gap=(e.renderSize+o.renderSize)*.34+5;if(d>=gap)continue;if(d<.001){dx=Math.cos(e.id*2.4);dy=Math.sin(e.id*2.4);d=1;}for(const[a,sign]of [[e,1],[o,-1]])if(!a.frogCast&&a.freeze<=0&&a.stun<=0&&a.root<=0){const n=Math.min(2,(gap-d)*.5);this.terrain.move(a,sign*dx/d*n,sign*dy/d*n);}}}
 move(e,p,pace,dt){if(!is(e))return super.move(e,p,pace,dt);if(!e.frogMoving||pace<=0||e.frogCast)return;const goal=e.frogGoal||p,point=this.clear(e,{x:goal[0],y:goal[1]},e.radius)?{x:goal[0],y:goal[1]}:this.waypoint(e,goal);if(!point)return;const desired=Math.atan2(point.y-e.y,point.x-e.x)-Math.PI/2;e.angle+=clamp(wrap(desired-e.angle),-2.6*dt,2.6*dt);const factor=Math.max(.15,Math.cos(wrap(desired-e.angle))),speed=(e.frogSpeed||e.speed)*pace*factor;this.terrain.move(e,Math.cos(e.angle+Math.PI/2)*speed*dt,Math.sin(e.angle+Math.PI/2)*speed*dt);}
 tryHop(e,p){return is(e)?false:super.tryHop(e,p);}
};
const Director=root.SurvivalDirector;root.SurvivalDirector=class extends Director{
 persistent(e){return e.frogSpecies==='gold'||super.persistent(e);}
 returnElite(e,t){if(e.frogSpecies==='gold'){e.offscreenSince=null;return false;}return super.returnElite(e,t);}
 cap(type){return profiles[type]?2:super.cap(type);}
 chooseType(){const s=this.session,types=Object.keys(profiles).filter((t,i)=>s.elapsed>=[300,360,480,600][i]&&s.enemies.filter(e=>!e.dead&&e.slimeType===t&&!e.frogClone).length<2);if(types.length&&s.enemies.filter(e=>is(e)&&!e.dead&&!e.frogClone).length<6&&s.random()<.14)return types[Math.floor(s.random()*types.length)];return super.chooseType();}
};
})(window);
