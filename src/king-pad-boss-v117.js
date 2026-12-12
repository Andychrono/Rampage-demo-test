/* Isolated phase-two encounter. Main survival only receives passive plates. */
(function(root){'use strict';const trial=root.KingPadTrial,clamp=x=>Math.max(0,Math.min(1,x)),Art=root.KingPadArt,assets={};
async function atlas(name,path,metaPath,indices){const [record,im]=await Promise.all([fetch(metaPath).then(r=>r.json()),(async()=>{const i=new Image();i.src=path;await i.decode();return i;})()]);const frames=[];if(name==='fx'){const r=record['impact-fx'];for(const f of r.frames){const cv=document.createElement('canvas');cv.width=cv.height=320;const g=cv.getContext('2d'),k=320/r.cell[0];g.drawImage(im,...f.rect,160+(f.rect[0]-f.cellX-f.anchor[0])*k,160+(f.rect[1]-f.cellY-f.anchor[1])*k,f.rect[2]*k,f.rect[3]*k);frames.push(cv);}assets[name]=frames;return;}for(const index of indices){const f=record.frames[index],cv=document.createElement('canvas');cv.width=cv.height=320;const g=cv.getContext('2d'),k=280/record.referenceWidth;g.imageSmoothingEnabled=false;g.drawImage(im,...f.rect,160-f.rect[2]*k/2,274-f.rect[3]*k,f.rect[2]*k,f.rect[3]*k);frames.push(cv);}assets[name]=frames;}
function coloredFrames(frames){
 const palette={};
 for(const color of ['blue','red','green','purple','black']){
  palette[color]=frames.map(im=>{
   const c=document.createElement('canvas');
   c.width=c.height=320;
   c.getContext('2d').drawImage(im,0,0);
   return Art.tint(c,color);
  });
 }
 return palette;
}
const Boss={ready:null,prepare(){return this.ready??=Promise.all([atlas('fx','art/enemies/king-slime-impact-v109/impact-fx.png','art/enemies/king-slime-impact-v109/registration.json',[]),atlas('walk','art/enemies/king-slime-motion-v107/motion.png','art/enemies/king-slime-motion-v107/registration.json',[8,9,10,11,12,13,14,15]),atlas('jump','art/enemies/king-slime-jump-v108/actions.png','art/enemies/king-slime-jump-v108/registration.json',[3,4,5,6,7,8,9]),atlas('land','art/enemies/king-slime-radial-v112/recovery.png','art/enemies/king-slime-radial-v112/registration.json',[0,1,2,3,4,5,6,7])]).then(()=>{assets.walkColors=coloredFrames(assets.walk);assets.jumpColors=coloredFrames(assets.jump);assets.landColors=coloredFrames(assets.land);});},
 make(){return{kind:'king-puzzle',environment:true,id:-113,x:4096,y:3072,radius:88,renderSize:280,hp:600,maxHp:600,dead:false,speed:145,jumpCooldown:Infinity,angle:0,displayAngle:0,vx:0,vy:0,stuck:0,lastJump:-20,dashesSinceJump:0,age:0,distance:0,nextAction:6,turn:0,action:{kind:'chase',age:0},hits:{dash:0,slam:0,contact:0},attempts:{dash:0,jump:0}};},
 navigation(f,s){if(f.padKingNav)return f.padKingNav;const n=new root.EnemyNavigation(s.terrain);n.build=function(){const radius=f.padKing.radius+4;for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)this.open[y*this.cols+x]=this.terrain.canStand((x+.5)*32,(y+.5)*32,radius)?1:0;this.nextField=0;this.goal=-1;if(Number.isFinite(this.terrain.scenery.collisionRevision))this.signature=this.terrain.scenery.collisionRevision;};n.build();n.waypoint=function(actor,target){const radius=actor.radius+1,direct={x:target[0],y:target[1]};if(this.clear(actor,direct,radius))return direct;
 const cx=Math.floor(actor.x/32),cy=Math.floor(actor.y/32),candidates=[];for(let dy=-10;dy<=10;dy++)for(let dx=-10;dx<=10;dx++){const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=this.cols||y>=this.rows)continue;const i=y*this.cols+x;if(!this.open[i]||this.distance[i]<0)continue;const p={x:(x+.5)*32,y:(y+.5)*32},distance=Math.hypot(p.x-actor.x,p.y-actor.y);candidates.push({i,p,score:this.distance[i]+distance/32});}
 candidates.sort((a,b)=>a.score-b.score);let start=null;for(const c of candidates.slice(0,192))if(this.clear(actor,c.p,radius)){start=c;break;}if(!start)return null;let i=start.i,point=start.p;
 for(let step=0;step<8;step++){const x=i%this.cols,y=Math.floor(i/this.cols),neighbors=[x>0?i-1:-1,x<this.cols-1?i+1:-1,y>0?i-this.cols:-1,y<this.rows-1?i+this.cols:-1].filter(j=>j>=0&&this.distance[j]>=0&&this.distance[j]<this.distance[i]).sort((a,b)=>this.distance[a]-this.distance[b]);let next=null;for(const j of neighbors){const p={x:(j%this.cols+.5)*32,y:(Math.floor(j/this.cols)+.5)*32};if(this.clear(actor,p,radius)){next={i:j,p};break;}}if(!next)break;i=next.i;point=next.p;}return point;};f.padKingNav=n;return n;},
 face(b,dx,dy,dt){if(Math.hypot(dx,dy)<.02)return;const desired=Math.atan2(dy,dx)-Math.PI/2,delta=Math.atan2(Math.sin(desired-b.displayAngle),Math.cos(desired-b.displayAngle));b.displayAngle+=Math.max(-2.6*dt,Math.min(2.6*dt,delta));},
 walk(f,s,dt){const b=f.padKing,p=s.ctx.bodyCenter(),n=this.navigation(f,s);n.begin(dt,p,[b],{camera:s.camera,viewport:s.viewport});if(b.ignoreStructures){const dx=p[0]-b.x,dy=p[1]-b.y,len=Math.hypot(dx,dy)||1,speed=len<100?0:b.speed,x=b.x,y=b.y;this.moveBody(b,s,dx/len*speed*dt,dy/len*speed*dt);const moved=Math.hypot(b.x-x,b.y-y);b.distance+=moved;b.moving=moved>dt*4;this.face(b,dx,dy,dt);return;}if(Math.hypot(b.x-p[0],b.y-p[1])<245&&n.clear(b,{x:p[0],y:p[1]},b.radius)){b.vx=b.vy=0;b.moving=false;this.face(b,p[0]-b.x,p[1]-b.y,dt);return;}if(n.clock>=(b.routeAt||0)||b.routePoint&&Math.hypot(b.routePoint.x-b.x,b.routePoint.y-b.y)<18||b.routeGoal!==n.goal){b.routePoint=n.waypoint(b,p);b.routeAt=n.clock+.55;b.routeGoal=n.goal;}const point=b.routePoint;if(!point){b.stuck+=dt;b.vx=b.vy=0;b.moving=false;return;}let dx=point.x-b.x,dy=point.y-b.y,len=Math.hypot(dx,dy),speed=Math.min(b.speed,len/Math.max(dt,.001));if(len<10&&!n.clear(b,{x:p[0],y:p[1]},b.radius)){b.stuck+=dt;b.vx=b.vy=0;b.moving=false;this.face(b,p[0]-b.x,p[1]-b.y,dt);return;}if(Math.hypot(b.x-p[0],b.y-p[1])<245&&n.clear(b,{x:p[0],y:p[1]},b.radius))speed=0;const blend=1-Math.exp(-dt*9);b.vx+=((len>.01?dx/len*speed:0)-b.vx)*blend;b.vy+=((len>.01?dy/len*speed:0)-b.vy)*blend;const x=b.x,y=b.y;this.moveBody(b,s,b.vx*dt,b.vy*dt);dx=b.x-x;dy=b.y-y;const moved=Math.hypot(dx,dy);b.distance+=moved;b.moving=moved>dt*4;this.face(b,dx,dy,dt);if(speed>30&&moved<dt*8){b.stuck+=dt;b.vx=b.vy=0;b.moving=false;}else if(moved>dt*15)b.stuck=Math.max(0,b.stuck-dt*2);},
 watchProgress(b,p,n){const wantsMotion=Math.hypot(b.x-p[0],b.y-p[1])>=245||!n.clear(b,{x:p[0],y:p[1]},b.radius);if(!wantsMotion){b.progressAnchor=null;b.approachWatch=null;b.progressBlocked=0;return;}const d=Math.hypot(b.x-p[0],b.y-p[1]);let w=b.approachWatch;if(!w||Math.hypot(p[0]-w.px,p[1]-w.py)>200){w=b.approachWatch={at:b.age,best:d,start:d,px:p[0],py:p[1]};}w.best=Math.min(w.best,d);if(b.age-w.at>=4){if(w.start-w.best<45)b.approachStalledUntil=b.age+1.5;b.approachWatch={at:b.age,best:d,start:d,px:p[0],py:p[1]};}if(!b.progressAnchor){b.progressAnchor={x:b.x,y:b.y,at:b.age};return;}const elapsed=b.age-b.progressAnchor.at;if(elapsed<1)return;const net=Math.hypot(b.x-b.progressAnchor.x,b.y-b.progressAnchor.y);b.progressBlocked=net<30?(b.progressBlocked||0)+elapsed:(b.age<(b.approachStalledUntil||0)?2:0);if(net<30){b.routePoint=null;n.nextField=0;n.goal=-1;}b.progressAnchor={x:b.x,y:b.y,at:b.age};},
 recover(b,duration){b.action={kind:'recovery',age:0,duration};b.vx=b.vy=0;b.moving=false;},
 startChase(b,delay=4.8){b.routePoint=null;b.routeAt=0;b.progressAnchor=null;b.approachWatch=null;b.approachStalledUntil=0;b.progressBlocked=0;b.action={kind:'chase',age:0};b.nextAction=b.age+(b.actionDelay??delay);b.vx=b.vy=0;b.moving=false;},
 leadJump(s,b){
  const p=s.ctx.bodyCenter(),[vx,vy]=s.playerVelocity||[0,0],speed=Math.hypot(vx,vy);
  if(!Number.isFinite(speed)||speed<18)return this.target(s,b);
  const reach=Math.min(180,speed*.82),ux=vx/speed,uy=vy/speed;
  let aim=p;
  const samples=Math.ceil(reach/12);
  for(let i=1;i<=samples;i++){
   const travel=reach*i/samples,x=p[0]+ux*travel,y=p[1]+uy*travel;
   if(!s.terrain.canStand(x,y,14))break;
   aim=[x,y];
  }
  return this.target(s,b,90,aim)||this.target(s,b);
 },
 target(s,b,reach=240,p=s.ctx.bodyCenter()){if(b.ignoreStructures){const lo=s.terrain.boundaryInset+b.radius+6;return{x:Math.max(lo,Math.min(s.terrain.width-lo,p[0])),y:Math.max(lo,Math.min(s.terrain.height-lo,p[1]))};}if(reach>240){for(let r=0;r<=120;r+=30)for(let i=0;i<12;i++){const x=p[0]+Math.cos(i*Math.PI/6)*r,y=p[1]+Math.sin(i*Math.PI/6)*r;if(s.terrain.boundaryClearance(x,y)<b.radius+5)continue;const blockers=s.forest.nearby(x,y,b.radius+180).filter(o=>o.solid&&!o.dead&&s.forest.obstacleDistance(o,x,y)<b.radius+6);if(blockers.length&&blockers.every(o=>o.kind==='hedge'))return{x,y,hedges:blockers};}}
 for(let r=0;r<=reach;r+=30)for(let i=0;i<12;i++){const x=p[0]+Math.cos(i*Math.PI/6)*r,y=p[1]+Math.sin(i*Math.PI/6)*r;if(s.terrain.canStand(x,y,b.radius+5)&&s.director.connected(x,y,b.radius))return{x,y};}return null;},
 jump(b,s,recovery=false){const target=this.target(s,b,recovery?720:240);if(!target){b.nextAction=b.age+1;return;}b.action={kind:'jump',age:0,from:{x:b.x,y:b.y},target,hit:false,leadAtTakeoff:!recovery&&s.forest?.kingEncounter?.stage==='fight'};
  const pads=s.forest?.kingPads;
  if(pads?.bossLanding&&pads.color){
   b.action.padColor=pads.color;
   b.action.windupTempo=pads.index===0?.36:.50;
   b.action.leadAtTakeoff=true;
  }
  b.attempts.jump++;b.lastJump=b.age;if(recovery){b.recoveryJumps=(b.recoveryJumps||0)+1;b.lastRecovery=b.age;}b.progressBlocked=0;b.progressAnchor=null;b.routePoint=null;b.dashesSinceJump=0;b.vx=b.vy=0;b.moving=false;},
 moveBody(b,s,dx,dy){
  if(!b.ignoreStructures){s.terrain.move(b,dx,dy);return;}
  const pad=b.radius+6,lo=s.terrain.boundaryInset+pad;
  b.x=Math.max(lo,Math.min(s.terrain.width-lo,b.x+dx));b.y=Math.max(lo,Math.min(s.terrain.height-lo,b.y+dy));
 },
 forceThrough(b,s){
  const p=s.ctx.bodyCenter();if(this.navigation(s.forest,s).clear(b,{x:p[0],y:p[1]},b.radius))return false;
  b.lastForce=b.age;
  this.jump(b,s,true);
  return b.action.kind==='jump';
 },
 updateBypass(b,s,dt){if(!b.ignoreStructures)return;
  const p=s.ctx.bodyCenter(),free=b.action.kind!=='jump'&&s.terrain.canStand(b.x,b.y,b.radius+6)&&this.navigation(s.forest,s).clear(b,{x:p[0],y:p[1]},b.radius+6);
  b.ignoreClearFor=free?(b.ignoreClearFor||0)+dt:0;
  if(b.age-b.ignoreSince>=6&&b.ignoreClearFor>=2){b.ignoreStructures=false;b.ignoreClearFor=0;b.routePoint=null;b.vx=b.vy=0;s.terrain.safePositions.set(b,{x:b.x,y:b.y});}
 },
 step(f,dt,s){const b=f.padKing,q=f.kingPads;if(!b||b.dead)return;b.age+=dt;this.updateBypass(b,s,dt);if(f.padImpact){f.padImpact.age+=dt;if(f.padImpact.age>4)f.padImpact=null;}let a=b.action;a.age+=a.kind==='jump'?dt*(a.age<.45&&a.windupTempo?a.windupTempo:(b.jumpTempo??1)):dt;const grounded=a.kind!=='jump'||a.age<.45||a.age>=2.25;if(grounded&&q.phase!=='vulnerable'&&a.kind!=='dash'&&Math.hypot(b.x-s.ctx.bodyCenter()[0],b.y-s.ctx.bodyCenter()[1])<b.radius+17&&s.slimeCombat.hurt(18,'king-contact',b.x,b.y))b.hits.contact++;if(a.kind==='jump'&&q.flash>0)q.flash+=dt;
  if(q.phase==='vulnerable'){b.action={kind:'rest',age:a.kind==='rest'?a.age:0};b.vx=b.vy=0;b.moving=false;return;}
  if(a.kind==='recovery'){
   if(a.age>=a.duration)this.startChase(b);
   return;
  }
  if(a.kind==='rest'){this.startChase(b,5);a=b.action;}
  if(a.kind==='jump'){
   if(a.leadAtTakeoff){
    if(a.age<.45){
     const [px,py]=s.ctx.bodyCenter();
     this.face(b,px-b.x,py-b.y,dt);
    }else{
     a.target=(a.padColor?this.target(s,b):this.leadJump(s,b))||a.target;
     a.leadAtTakeoff=false;
    }
   }
   if(a.age>=2.25&&!a.hit){a.hit=true;for(const o of a.target.hedges||[]){o.vaultCleared=true;o.solid=false;o.broken=true;o.dead=true;}if(a.target.hedges?.length){f.collisionRevision++;f._visibleKey='';b.brokenHedges=(b.brokenHedges||0)+a.target.hedges.length;}b.x=a.target.x;b.y=a.target.y;f.padImpact={x:b.x,y:b.y,age:0};if(Math.hypot(...s.ctx.bodyCenter().map((v,i)=>v-(i?b.y:b.x)))<170&&s.slimeCombat.hurt(24,'king-slam',b.x,b.y))b.hits.slam++;if(a.padColor)q.land(b.x,b.y);}
   if(a.age>=2.95){this.startChase(b,5.5);if(q.phase==='pending')q.open();else if(b.slamRecovery)this.recover(b,b.slamRecovery);}return;
  }
  if(a.kind==='dash-charge'){
   this.face(b,a.dx,a.dy,dt);
   if(a.age>=a.duration)b.action={kind:'dash',age:.18,dx:a.dx,dy:a.dy,hit:false};
   return;
  }
  if(a.kind==='dash'){
   if(a.age>=.18&&a.age<.76){const previous={x:b.x,y:b.y};this.moveBody(b,s,a.dx*(b.dashSpeed||620)*dt,a.dy*(b.dashSpeed||620)*dt);const moved=Math.hypot(b.x-previous.x,b.y-previous.y);b.distance+=moved;this.face(b,b.x-previous.x,b.y-previous.y,dt);if(moved<620*dt*.3)a.blocked=(a.blocked||0)+dt;else a.blocked=0;if(a.blocked>.06)a.age=.85;if(!a.hit){const p=s.ctx.bodyCenter(),dx=b.x-previous.x,dy=b.y-previous.y,t=clamp(((p[0]-previous.x)*dx+(p[1]-previous.y)*dy)/(dx*dx+dy*dy||1));if(Math.hypot(p[0]-previous.x-dx*t,p[1]-previous.y-dy*t)<b.radius+20){a.hit=true;if(s.slimeCombat.hurt(20,'king-dash',b.x,b.y))b.hits.dash++;}}}
   if(a.age>=.85){this.startChase(b,4.8);if(q.phase==='pending')this.jump(b,s);else if(b.dashRecovery)this.recover(b,b.dashRecovery);}return;
  }
  if(q.phase==='pending'){this.jump(b,s);return;}
  const p=s.ctx.bodyCenter(),distance=Math.hypot(b.x-p[0],b.y-p[1]);this.walk(f,s,dt);this.watchProgress(b,p,this.navigation(f,s));
  if(!b.ignoreStructures&&(b.progressBlocked||0)>=2&&b.age-(b.lastForce??-100)>=5&&b.age>=(b.recoveryRetryAt||0)){b.recoveryRetryAt=b.age+1;if(this.forceThrough(b,s))return;}
  if(b.age>=b.nextAction){const n=this.navigation(f,s),dx=p[0]-b.x,dy=p[1]-b.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,desired=Math.atan2(dy,dx)-Math.PI/2,aligned=Math.abs(Math.atan2(Math.sin(desired-b.displayAngle),Math.cos(desired-b.displayAngle)))<.45;
   if(b.jumpOnly||b.jumpEvery&&b.age-b.lastJump>=b.jumpEvery){this.jump(b,s);return;}
   if(b.age-b.lastJump>=18&&(b.dashesSinceJump>=2||b.stuck>1.5||distance>1250)){this.jump(b,s);return;}
   const reach=b.chargeTime?120:360,end={x:b.x+ux*reach,y:b.y+uy*reach};if((b.chargeTime||aligned)&&(b.ignoreStructures||n.clear(b,end,b.radius+3))){
    b.action=b.chargeTime?{kind:'dash-charge',age:0,duration:b.chargeTime,dx:ux,dy:uy}:{kind:'dash',age:0,dx:ux,dy:uy,hit:false};b.angle=desired;b.attempts.dash++;b.dashesSinceJump++;b.vx=b.vy=0;b.moving=false;}else b.nextAction=b.age+.4;
  }

 },
 invasions(f,dt,s){const q=f.kingPads;while(q.events.length){const e=q.events.shift();if(e.kind==='wrong')f.padReturnUrgentUntil=s.elapsed+3;if(e.kind==='wrong'&&f.padInvasions.reduce((n,b)=>n+b.left,0)<24){f.padInvasions.push({color:e.color,left:8});f.padInvasionMetrics.queued++;}}
  this.returnInvaders(f,s);if(!f.padInvasions.length||q.clock<f.padInvasionAt||s.enemies.filter(e=>!e.dead).length>=80||s.enemies.filter(e=>!e.dead&&e.kingPadInvader).length>=24)return;f.padInvasionAt=q.clock+.25;const batch=f.padInvasions[0],type={blue:'blue',red:'red',green:'normal',purple:'purple',black:'normal'}[batch.color],profile=root.SlimeProfiles[type],c=s.camera;
  for(let i=0;i<48;i++){const side=Math.floor(s.random()*4),v=s.random(),margin=160+s.random()*80,x=side===1?c.x+s.viewport.width+margin:side===3?c.x-margin:c.x+v*s.viewport.width,y=side===0?c.y-margin:side===2?c.y+s.viewport.height+margin:c.y+v*s.viewport.height;if(!s.director.safeArrival(x,y,profile.radius,profile.renderSize))continue;const e=s.spawn(x,y,{slimeType:type,...(batch.color==='black'?{family:'pad-black'}:{}),kingPadInvader:true,kingPadColor:batch.color});if(e){batch.left--;f.padInvasionMetrics.spawned++;if(!batch.left)f.padInvasions.shift();break;}}
 },
 returnInvaders(f,s){const t=s.elapsed;for(const e of s.enemies){if(!e.kingPadInvader||e.dead)continue;if(!s.director.outside(e.x,e.y,160+(e.renderSize||58)/2)){e.padOffscreenSince=null;continue;}e.padOffscreenSince??=t;if(t<(f.padReturnAt||0)||t<(e.padReturnAfter||0)||t<(e.padRetryAt||0)||e.jumping||e.action)continue;if(t-e.padOffscreenSince<1.25&&t>(f.padReturnUrgentUntil||0))continue;
  if(s.director.returnElite(e,t)){e.padOffscreenSince=null;e.padReturnAfter=t+4;f.padReturnAt=t+.28;f.padReturnMetrics.returned++;}else{e.padRetryAt=t+.6;f.padReturnMetrics.deferred++;}}
 },
 draw(g,f,s){const b=f.padKing,q=f.kingPads;if(!b||b.dead||!s)return;const a=b.action;let x=b.x,y=b.y,hidden=false,shadow=1,image=null,rotation=b.displayAngle;
  if(a.kind==='jump'){const t=a.age,jump=assets.jumpColors[a.padColor]||assets.jump,land=assets.landColors[a.padColor]||assets.land;if(t<.45)image=jump[0];else if(t<.95){image=jump[Math.min(4,1+Math.floor((t-.45)/.125))];y=b.y-(b.y-s.camera.y+350)*((t-.45)/.5)**2;shadow=1-(t-.45)/.5*.9;}else if(t<1.85){hidden=true;shadow=.1+.6*(t-.95)/1.3;}else if(t<2.25){x=a.target.x;image=jump[t<2.1?5:6];const u=(t-1.85)/.4;y=s.camera.y-350+(a.target.y-s.camera.y+350)*u*u;shadow=.1+.9*(t-.95)/1.3;}else{image=land[Math.min(7,Math.floor((t-2.25)/.1))];}if(t>=.95){x=a.target.x;}}
  else if(f.kingEncounter?.exposed>0&&b.moving){image=assets.walk[Math.floor(b.distance/105*8)%8];rotation=b.displayAngle+Math.sin(b.age*5.2)*.12;}
  else if(q.phase==='vulnerable')image=Art.kings.normal[Math.floor(a.age*7)%6];else if(q.visibleColor){if(a.kind==='chase'&&b.moving)image=assets.walkColors[q.visibleColor][Math.floor(b.distance/105*8)%8];else image=Art.kings[q.visibleColor][6];rotation=b.displayAngle;}else if(a.kind==='chase'&&b.moving){image=assets.walk[Math.floor(b.distance/105*8)%8];rotation=b.displayAngle;}else{image=Art.kings.normal[6];if(a.kind==='dash')rotation=b.displayAngle;}
  const ground=a.kind==='jump'&&a.age>=.95?a.target:b;g.save();g.fillStyle='#03100888';g.beginPath();g.ellipse(ground.x,ground.y+8,112*shadow,77*shadow,0,0,Math.PI*2);g.fill();
  if(f.padImpact){const p=f.padImpact,t=p.age;g.globalAlpha=Math.min(1,t/.05)*Math.min(1,(4-t)/1.2);g.drawImage(assets.fx[t<.12?0:t<.55?1:t<1.9?2:3],p.x-190,p.y-190,380,380);if(t<.85){const u=t/.85,r=90+80*(1-(1-u)**2),i=Math.min(3,Math.floor(u*4)),w=r*2/[.49,.72,.88,.91][i];g.globalAlpha=(1-u)*.7;g.drawImage(assets.fx[4+i],p.x-w/2,p.y-w/2,w,w);}g.globalAlpha=1;}

  const campaign=f.kingEncounter?.stage==='fight';
  const vulnerable=q.phase==='vulnerable'||f.kingEncounter?.exposed>0;
  const hitAge=b.age-(b.damageFxAt??-Infinity),guardAge=b.age-(b.guardFxAt??-Infinity);
  const recoil=campaign&&hitAge<.24?(1-hitAge/.24)**2:0;
  if(!hidden&&image){
   g.save();g.translate(x,y);g.rotate(rotation);
   if(campaign&&a.kind!=='dash-charge'){
    if(recoil){
     g.scale(1+.10*recoil,1-.075*recoil);
     const flash=hitAge<.065?2.3:hitAge>=.11&&hitAge<.17?1.65:1.08+recoil*.26;
     g.filter='brightness('+flash+') saturate(1.18)';
    }else if(vulnerable){
     const pulse=Math.sin(b.age*9);
     g.scale(1+.022*pulse,1-.015*pulse);
     g.filter='brightness('+(1.13+.09*pulse)+') saturate(1.20)';
    }else g.filter='brightness(1.08) drop-shadow(0 0 3px #a1e4dfb0)';
   }
   if(a.kind==='dash-charge'){
    const tension=clamp(a.age/a.duration);
    g.scale(1+.14*tension,1-.2*tension);
    g.filter='brightness('+(1+.25*tension)+')';
   }
   g.imageSmoothingEnabled=false;g.drawImage(image,-160,-190);g.restore();
  }
  if(!hidden&&campaign){
   g.save();
   for(let i=0;i<5;i++){
    const cycle=(b.age*(vulnerable?1.6:.9)+i*.2)%1;
    const offset=Math.sin(i*2.4+b.age*1.4)*(vulnerable?53:91);
    const px=x+offset,py=y-38-cycle*(vulnerable?92:72);
    const size=(vulnerable?4:3)*(1-cycle*.65);
    g.globalAlpha=Math.sin(cycle*Math.PI)*.85;
    g.fillStyle=vulnerable?(i%2?'#fff3b7':'#eec45b'):'#b7faf1';
    g.fillRect(Math.round(px),Math.round(py),Math.ceil(size),Math.ceil(size+1));
   }
   const splash=hitAge<.40,block=!splash&&!vulnerable&&guardAge<.23;
   if(splash||block){
    const t=splash?hitAge/.40:guardAge/.23,a=splash?b.damageFxAngle:b.guardFxAngle;
    g.globalAlpha=(1-t)*.95;
    for(let i=0;i<(splash?8:4);i++){
     const direction=a+(i-(splash?3.5:1.5))*.29;
     const distance=(splash?40:82)+t*(splash?71:35);
     const px=x+Math.cos(direction)*distance,py=y-66+Math.sin(direction)*distance*.45-t*20;
     g.fillStyle=splash?(i%2?'#d9ef7f':'#fff3b3'):'#d2fff6';
     if(splash){
      const size=(4+i%3*2)*(1-t*.65);
      g.beginPath();g.ellipse(px,py,size,size*1.4,direction,0,Math.PI*2);g.fill();
      g.fillStyle='#f8ffe8';g.fillRect(Math.round(px-1),Math.round(py-size*.6),2,2);
     }else g.fillRect(Math.round(px),Math.round(py),4,4);
    }
   }
   g.restore();
  }
  if(!hidden&&vulnerable){
   for(let i=0;i<4;i++){
    const angle=b.age*5+i*Math.PI/2,cx=x+Math.cos(angle)*64,cy=y-138+Math.sin(angle)*15;
    const size=8+Math.sin(angle)*2;
    g.fillStyle=i%2?'#fff0b3':'#ffd565';g.strokeStyle='#63442a';g.lineWidth=2;
    g.beginPath();
    for(let j=0;j<8;j++){
     const r=j%2?size*.36:size,a=angle*.5+j*Math.PI/4;
     const xx=cx+Math.cos(a)*r,yy=cy+Math.sin(a)*r;
     if(j===0)g.moveTo(xx,yy);else g.lineTo(xx,yy);
    }
    g.closePath();g.stroke();g.fill();
   }
  }
  g.restore();
  if(!hidden&&!f.kingEncounter){g.fillStyle='#172014';g.fillRect(x-120,y-176,240,8);g.fillStyle='#a4b86e';g.fillRect(x-119,y-175,238*b.hp/b.maxHp,6);}
 }
};
root.KingPadBoss=Boss;
if(trial||root.KingCampaignEnabled){const Base=root.SlimeCombat;root.SlimeCombat=class extends Base{async prepare(){await super.prepare();const dark=image=>{const cv=document.createElement('canvas');cv.width=image.width;cv.height=image.height;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0);const d=g.getImageData(0,0,cv.width,cv.height);for(let i=0;i<d.data.length;i+=4){const l=(d.data[i]+d.data[i+1]+d.data[i+2])/765,shine=Math.max(0,(l-.48)/.52)**2,base=7+l*38+shine*185;d.data[i]=base;d.data[i+1]=base*1.04;d.data[i+2]=base*1.08;}g.putImageData(d,0,0);return cv;};this.art['pad-black']={};for(const kind of ['crawl','hop'])this.art['pad-black'][kind]=this.art.green[kind].map(p=>({...p,image:dark(p.image),material:dark(p.material||p.image)}));root.SlimePresence.decals['pad-black']=root.SlimePresence.decals.green.map(dark);return this;}};}
})(window);
