/* Physical heading drives displacement and rendered heading together. Slimes unchanged. */
(function(root){'use strict';
const wolf=e=>e.enemyKind==='wolf',wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),approach=(a,b,d)=>a+clamp(b-a,-d,d);
root.WolfLocomotion={version:93,walkTurn:1.7,runTurn:2.2};
const Nav=root.EnemyNavigation;
root.EnemyNavigation=class extends Nav{
 move(e,p,pace,dt){
  if(!wolf(e))return super.move(e,p,pace,dt);
  if(pace<=0||dt<1e-7)return;
  const goal=e.wolfGoal||p,direct={x:goal[0],y:goal[1]};
  const point=Math.hypot(e.x-direct.x,e.y-direct.y)<500&&this.clear(e,direct,e.radius+2)?direct:this.waypoint(e,p);
  if(!point)return;
  let dx=point.x-e.x,dy=point.y-e.y,n=Math.hypot(dx,dy);
  if(n<4){e.wolfForwardSpeed=0;e.wolfYawRate=0;return;}
  dx/=n;dy/=n;let sx=0,sy=0;
  for(const o of this.neighbours(e)){if(o===e||o.dead)continue;const ox=e.x-o.x,oy=e.y-o.y,d=Math.hypot(ox,oy)||1,space=e.radius*1.15+(wolf(o)?o.radius*1.15:(o.renderSize||60)*.43)+12;if(d<space){sx+=ox/d*(space-d)/space;sy+=oy/d*(space-d)/space;}}
  const avoid=Math.hypot(sx,sy);if(avoid>0){const k=Math.min(.7,avoid)/avoid;dx+=sx*k;dy+=sy*k;}
  const desired=Math.atan2(dy,dx)-Math.PI/2;
  if(!e.wolfSteeringReady){e.angle=desired;e.wolfVisualAngle=desired;e.wolfSteeringReady=true;e.wolfYawRate=0;e.wolfForwardSpeed=0;}
  const running=e.wolfMode==='run',maxTurn=running?2.2:1.7,accel=running?8:6;
  let error=wrap(desired-e.angle);
  if(Math.abs(error)>2.5&&!e.wolfTurnSide)e.wolfTurnSide=Math.sign(error)||1;
  if(Math.abs(error)<1.4)e.wolfTurnSide=0;
  if(e.wolfTurnSide&&Math.abs(error)>2.2)error=e.wolfTurnSide*Math.abs(error);
  const rate=Math.abs(error)<.015?0:clamp(error*3,-maxTurn,maxTurn),old=e.angle;
  e.wolfYawRate=approach(e.wolfYawRate||0,rate,accel*dt);
  const turn=e.wolfYawRate*dt;e.angle+=turn;
  e.wolfTurnDistance=Math.abs(e.angle-old)*e.renderSize*.2;
  const alignment=Math.max(.12,Math.cos(Math.min(Math.PI/2,Math.abs(error))));
  const speed=e.wolfSpeed*(this.terrain.scenery?.movementFactor?.(e.x,e.y)||1)*pace;
  e.wolfForwardSpeed=approach(e.wolfForwardSpeed||0,speed*alignment,(running?900:350)*dt);
  const distance=Math.min(n,e.wolfForwardSpeed*dt),mx=Math.cos(e.angle+Math.PI/2)*distance,my=Math.sin(e.angle+Math.PI/2)*distance;
  const next={x:e.x+mx,y:e.y+my};
  // Stop at solid geometry instead of sliding the rear sideways along a wall.
  if(this.terrain.canStand(next.x,next.y,e.radius)&&this.clear(e,next,e.radius)){this.terrain.move(e,mx,my);}else e.wolfForwardSpeed=0;
  const px=e.x-p[0],py=e.y-p[1],pd=Math.hypot(px,py);
  if(pd<58&&pd>.001)this.terrain.move(e,px/pd*(58-pd),py/pd*(58-pd));
 }
};
const Combat=root.SlimeCombat;
root.SlimeCombat=class extends Combat{
 after(e,dx,dy,dt){super.after(e,dx,dy,dt);if(!wolf(e)||dt<1e-7||e.dead||e.freeze>0||e.stun>0||e.root>0)return;
  e.wolfVisualAngle=e.angle;
  const forward=Math.max(0,dx*Math.cos(e.angle+Math.PI/2)+dy*Math.sin(e.angle+Math.PI/2)),turnStep=Math.max(0,(e.wolfTurnDistance||0)-forward);
  if(e.wolfLocomoting&&!(e.pushTime>0)&&turnStep>.0001){if(e.wolfVisualMode==='idle')e.wolfVisualMode='walk';e.wolfVisualPhase=((e.wolfVisualPhase||0)+turnStep/(e.wolfVisualMode==='run'?root.WolfGait.runStride:root.WolfGait.walkStride))%1;}
  e.wolfTurnDistance=0;
 }
};
})(window);
