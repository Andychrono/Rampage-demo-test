/* Sparse, physical environmental hazards. Shared by player and ground enemies. */
(function(root){'use strict';
const Base=root.ForestScene,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
function distance(x,y,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1));return Math.hypot(x-ax-dx*t,y-ay-dy*t);}
class ForestScene extends Base{
 async prepare(){
  await super.prepare();const reg=await fetch('art/environment/forest-hazards-v83/registration.json').then(r=>{if(!r.ok)throw Error('As armadilhas não carregaram.');return r.json();});
  const im=new Image();im.src=reg.sheet;await im.decode();this.frames.hazards=[];this.shadows.hazards=[];
  // One shared crop per animation row prevents frame-dependent size changes.
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
   const cv=document.createElement('canvas');cv.width=cv.height=192;const g=cv.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
   g.drawImage(im,col*im.width/4,row*im.height/4,im.width/4,im.height/4,0,0,192,192);
   const data=g.getImageData(0,0,192,192);for(let i=3;i<data.data.length;i+=4)if(data.data[i]<145)data.data[i]=0;g.putImageData(data,0,0);
   this.frames.hazards.push(cv);const sh=document.createElement('canvas');sh.width=sh.height=192;const sg=sh.getContext('2d');sg.drawImage(cv,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle='#09170d';sg.fillRect(0,0,192,192);this.shadows.hazards.push(sh);
  }
  this.trapArrow=await root.ArcherArrowSprite.create({asset:'art/archer/attack-v1/arrow.png',crop:[79,207,2003,328],length:44,height:7.2,restFromTail:15,readability:{brightness:1.12,lift:5,alphaPower:.85}});
  this.installHazards();return this;
 }
 installHazards(){
  this.hazards=[];this.paralyticPlants=[];this.extraPoison=[];
  // Choose clear ground near authored routes, without moving existing scenery.
  const place=(x,y,r=65)=>{for(const [dx,dy]of [[0,0],[80,0],[-80,0],[0,80],[0,-80],[120,80],[-120,-80]]){
   const a=x+dx,b=y+dy;if(!this.onLand(a,b,r)||this.obstacleClearance(a,b)<r||this.maze.contains(a,b,150))continue;
   if(this.trees.some(t=>Math.hypot(t.x-a,t.crownY-b)<t.width*.6+r))continue;
   if(this.hazards.some(h=>Math.hypot(h.x-a,h.y-b)<170))continue;
   if(this.nearby(a,b,r+90).some(o=>o.kind!=='tree'&&Math.hypot(o.x-a,o.y-b)<r+o.width*.48))continue;
   return{x:a,y:b};}return null;};
  for(const [x,y]of [[3370,2940],[4490,2510],[4650,5130],[3090,4200]]){const p=place(x,y);if(p)this.hazards.push({...p,kind:'bear',width:112});}
  for(const [x,y,type]of [[3180,2110,'poison'],[3530,4280,'paralytic'],[4700,1990,'paralytic'],[6460,3240,'poison'],[4630,5200,'poison'],[2800,3880,'paralytic'],[3150,2860,'paralytic'],[5580,2870,'poison']]){
   const p=place(x,y,58);if(!p)continue;const o=this.add({...p,kind:type==='poison'?'spore':'paralytic',site:true,variant:type==='poison'?100:308,width:type==='poison'?74:106,radius:25,solid:false,hp:6,maxHp:6,environment:true,dead:false,phase:'rest',timer:0,gasTick:0});
   if(type==='poison'){this.sporePlants.push(o);this.extraPoison.push(o);}else this.paralyticPlants.push(o);
  }
  // In side courts, never closing a door or creating a new solid obstacle.
  for(const [x,y,offset]of [[5550,4520,0],[5840,4770,1.6]])if(this.obstacleClearance(x,y)>85)this.hazards.push({x,y,offset,kind:'spikes',width:152});
  this.hazards.push({kind:'wire',x:5430,y:4380,endX:5960,width:100});
  this.resetHazards();
 }
 reset(){super.reset();this.resetHazards();}
 resetHazards(){this.hazardRoot=0;this.playerControlImmunity=0;this.enemyControlImmunity=new WeakMap();this.previousActors=new WeakMap();this.previousPlayer=null;this.hazardArrows=[];this.paralyticGas=[];
  for(const h of this.hazards||[])Object.assign(h,{age:0,cooldown:0,hit:new WeakSet(),playerHit:false,burst:0,shotTimer:0});
  for(const p of this.paralyticPlants||[])Object.assign(p,{hp:6,dead:false,phase:'rest',timer:0,gasTick:0,variant:308});
 }
 propFrame(index){return index>=300?{kind:'hazards',index:index-300}:super.propFrame(index);}
 solidRef(o){return o.kind==='paralytic'?{kind:'hazards',index:o.variant-300,width:o.width}:super.solidRef(o);}
 damageables(){return [...super.damageables(),...(this.paralyticPlants||[]).filter(p=>!p.dead)];}
 hit(o,damage,s){if(o.kind!=='paralytic')return super.hit(o,damage,s);if(o.dead||damage<=0)return;o.hp=Math.max(0,o.hp-damage);if(!o.hp){o.dead=true;o.phase='swelling';o.timer=0;o.variant=309;o.gasTick=0;s.feedback.emit('poison-hit',o.x,o.y,{size:.55,life:.18});}}
 control(actor,seconds,s){if(actor.player){if(this.playerControlImmunity>0||s.ctx.dash.active)return false;this.hazardRoot=seconds;this.playerControlImmunity=seconds+2.4;s.feedback.emit('push',actor.x,actor.y,{life:.18});return true;}
  if((this.enemyControlImmunity.get(actor.entity)||0)>this.clock)return false;
  s.applyStatus(actor.entity,'root',seconds);this.enemyControlImmunity.set(actor.entity,this.clock+seconds+2.4);return true;
 }
 damageActor(a,damage,source,h,s){if(a.player)return s.slimeCombat.hurt(damage,source,h.x,h.y);return s.damage(a.entity,damage,source,undefined,0);}
 step(dt,s){super.step(dt,s);if(!this.hazards)return;
  this.hazardRoot=Math.max(0,this.hazardRoot-dt);this.playerControlImmunity=Math.max(0,this.playerControlImmunity-dt);
  const p=s.ctx.bodyCenter(),prev=this.previousPlayer||p,actors=[{x:p[0],y:p[1],px:prev[0],py:prev[1],radius:21,player:true,air:s.ctx.dash.active}];
  for(const e of s.enemies)if(!e.dead){const old=this.previousActors.get(e)||[e.x,e.y];actors.push({x:e.x,y:e.y,px:old[0],py:old[1],radius:e.radius,entity:e,air:(e.jumpZ||0)>.18});this.previousActors.set(e,[e.x,e.y]);}
  // Teleports are not physical travel; swept tests apply only to actual local motion.
  for(const a of actors)if(Math.hypot(a.x-a.px,a.y-a.py)>260){a.px=a.x;a.py=a.y;}
  this.previousPlayer=[...p];
  for(const o of [...this.extraPoison,...this.paralyticPlants])if(o.phase==='rest'&&actors.some(a=>!a.air&&distance(o.x,o.y,a.px,a.py,a.x,a.y)<24+a.radius*.3))this.hit(o,6,s);
  this.paralyticGas=[];
  for(const o of this.paralyticPlants){if(o.phase==='rest')continue;o.timer+=dt;
   if(o.phase==='swelling'&&o.timer>=.55){o.phase='gas';o.timer=0;o.variant=310;}
   if(o.phase==='gas'){const radius=110*clamp(Math.min(o.timer/.3,(3-o.timer)/.4));this.paralyticGas.push({x:o.x,y:o.y,radius,age:o.timer});
    for(const a of actors)if(!a.air&&Math.hypot(a.x-o.x,a.y-o.y)<radius+a.radius*.5)this.control(a,a.player?.65:1.1,s);
    if(o.timer>=3){o.phase='spent';o.timer=0;o.variant=311;}
   }else if(o.phase==='spent'&&o.timer>=9)Object.assign(o,{hp:6,dead:false,phase:'rest',timer:0,variant:308});
  }
  for(const h of this.hazards){h.age+=dt;h.cooldown=Math.max(0,h.cooldown-dt);
   if(h.kind==='bear'){
    if(h.cooldown<=0){const a=actors.find(a=>!a.air&&distance(h.x,h.y,a.px,a.py,a.x,a.y)<24+a.radius*.35);if(a){h.cooldown=6;this.damageActor(a,a.player?8:14,'trap',h,s);this.control(a,a.player?.85:1.6,s);root.GameAudio?.play('arrow-hit',{x:h.x,y:h.y,volume:.25,cooldown:.3});}}
   }else if(h.kind==='spikes'){
    const phase=(h.age+h.offset)%5,cycle=Math.floor((h.age+h.offset)/5);if(cycle!==h.cycle){h.cycle=cycle;h.hit=new WeakSet();h.playerHit=false;}
    h.frame=phase<2.7?4:phase<2.95?5:phase<3.7?6:phase<3.95?7:4;
    if(phase>=2.95&&phase<3.7)for(const a of actors)if(!a.air&&distance(h.x,h.y,a.px,a.py,a.x,a.y)<42+a.radius*.5&&!(a.player?h.playerHit:h.hit.has(a.entity))){if(a.player)h.playerHit=true;else h.hit.add(a.entity);this.damageActor(a,a.player?8:12,'spikes',h,s);}
   }else if(h.kind==='wire'){
    if(h.cooldown<=0&&actors.some(a=>{if(a.air)return false;const t=(h.y-a.py)/(a.y-a.py||1e-12),x=a.px+(a.x-a.px)*t,cross=t>=0&&t<=1&&x>=h.x+40&&x<=h.endX;return cross||distance(a.x,a.y,h.x+40,h.y,h.endX,h.y)<a.radius*.5+3;})){
     h.cooldown=7;h.burst=3;h.shotTimer=0;
    }
    if(h.burst>0){h.shotTimer-=dt;if(h.shotTimer<=0){h.burst--;h.shotTimer=.16;this.hazardArrows.push({x:h.x+45,y:h.y,age:0,endX:h.endX,hit:new WeakSet(),playerHit:false});root.GameAudio?.play('bow',{x:h.x,y:h.y,volume:.22,cooldown:.12});}}
   }
  }
  for(const q of this.hazardArrows){const old=q.x;q.x+=730*dt;q.age+=dt;
   if(!this.terrain.canStand(q.x,q.y,2)){q.age=2;continue;}
   for(const a of actors)if(!a.air&&distance(a.x,a.y,old,q.y,q.x,q.y)<a.radius+4&&!(a.player?q.playerHit:q.hit.has(a.entity))){if(a.player)q.playerHit=true;else q.hit.add(a.entity);this.damageActor(a,a.player?8:14,'trap-arrow',q,s);q.age=2;break;}
  }
  this.hazardArrows=this.hazardArrows.filter(q=>q.age<1.1&&q.x<q.endX+15);
 }
 ground(g,c,w,h){super.ground(g,c,w,h);if(!this.hazards)return;g.save();g.imageSmoothingEnabled=false;
  for(const o of this.hazards){if(o.x<c.x-200||o.x>c.x+w+200||o.y<c.y-200||o.y>c.y+h+200)continue;
   let frame=o.kind==='spikes'?o.frame??4:o.kind==='wire'?(o.burst?14:12):o.cooldown>5.9?1:o.cooldown>.35?2:o.cooldown>0?3:0;
   if(o.kind==='wire'){g.save();g.strokeStyle=o.cooldown>0?'#6b594344':'#b6a58a99';g.lineWidth=1;g.beginPath();g.moveTo(o.x+30,o.y);g.lineTo(o.endX,o.y);g.stroke();for(const x of [o.x+30,o.endX]){g.fillStyle='#302b23';g.fillRect(x-3,o.y-5,6,9);g.fillStyle='#c0a071';g.fillRect(x-1,o.y-5,2,3);}g.restore();}
   this.sprite(g,'hazards',frame,o.x,o.y,o.width,.30,true);this.sprite(g,'hazards',frame,o.x,o.y,o.width);
  }
  for(const gas of this.paralyticGas){if(gas.x<c.x-150||gas.x>c.x+w+150||gas.y<c.y-150||gas.y>c.y+h+150)continue;for(let i=0;i<36;i++){const a=i*2.399,r=Math.sqrt((i+.5)/36)*gas.radius;g.globalAlpha=.3;g.fillStyle=i%2?'#b39ac0':'#786489';g.fillRect(Math.round(gas.x+Math.cos(a)*r+Math.sin(gas.age*2+i)*4),Math.round(gas.y+Math.sin(a)*r-Math.sin(gas.age*3+i)*6),i%3?5:3,3);}}
  g.restore();
 }
 drawHazardProjectiles(g){for(const q of this.hazardArrows||[]){g.save();g.globalAlpha=.3;this.trapArrow.draw(g,'east',q.x+5,q.y+6);g.restore();this.trapArrow.draw(g,'east',q.x,q.y-3);}}
 hud(g,s){super.hud(g,s);if(this.hazardRoot>0){g.save();g.fillStyle='#d5b9db';g.font='14px system-ui';g.fillText('Imobilizado',s.camera.x+22,s.camera.y+75);g.restore();}}
}
root.ForestScene=ForestScene;
})(window);
