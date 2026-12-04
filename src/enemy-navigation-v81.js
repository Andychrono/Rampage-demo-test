/* Forward hops use a validated local path; landing targets stay fixed during flight. */
(function(root){'use strict';const Base=root.EnemyNavigation,clamp=x=>Math.max(0,Math.min(1,x));
class EnemyNavigation extends Base{
 tryHop(e,target){
  if(e.jumpCooldown>0||e.jumping)return false;
  if(super.tryHop(e,target))return true;
  const distance=Math.hypot(target[0]-e.x,target[1]-e.y);if(distance<=75||distance>=460)return false;
  const point=e.behaviour==='rush'?{x:e.x+e.rushX*150,y:e.y+e.rushY*150}:this.waypoint(e,target);if(!point){e.jumpCooldown=.3;return false;}
  const dx=point.x-e.x,dy=point.y-e.y,n=Math.hypot(dx,dy),duration=e.hopDuration||.88,max=Math.min(155,(e.speed??68)*(e.moveSpeedFactor||1)*(e.hopBoost||1.6)*duration*.85,n,distance-e.radius-30);
  for(let reach=max;reach>=32;reach-=12){const to={x:e.x+dx/n*reach,y:e.y+dy/n*reach};if(!this.terrain.canStand(to.x,to.y,e.radius+4)||!this.clear(e,to,e.radius+3))continue;if(this.neighbours(to).some(o=>o!==e&&!o.dead&&Math.hypot(o.x-to.x,o.y-to.y)<(e.renderSize||58)*.35+(o.renderSize||58)*.35))continue;
   e.hop={from:{x:e.x,y:e.y},to,approach:true};e.jumping=true;e.jumpTimer=0;e.jumpDuration=duration;e.jumpZ=0;e.angle=Math.atan2(dy,dx)-Math.PI/2;return true;
  }
  e.jumpCooldown=.3;return false;
 }
 move(e,target,pace,dt){
  if(pace<=0)return;
  if(e.hop?.approach){const h=e.hop;e.jumpCooldown-=dt;e.jumpTimer=Math.min(e.jumpDuration,e.jumpTimer+dt*pace);const phase=e.jumpTimer/e.jumpDuration,q=clamp((phase-.2)/.55),travel=q*q*(3-2*q);this.terrain.move(e,h.from.x+(h.to.x-h.from.x)*travel-e.x,h.from.y+(h.to.y-h.from.y)*travel-e.y);e.jumpZ=root.SlimePresentation.height(phase);this.face(e,target,dt);if(phase>=1){e.hop=null;e.jumping=false;e.jumpZ=0;e.jumpCooldown=(e.jumpRest||4)+(e.id%7)/7*(e.jumpSpread||2.5);}return;}
  const angle=e.angle;super.move(e,target,pace,dt);if(e.jumping){e.angle=angle;this.face(e,e.behaviour==='rush'&&e.hop?[e.hop.to.x,e.hop.to.y]:target,dt);}
 }
 face(e,p,dt){const desired=Math.atan2(p[1]-e.y,p[0]-e.x)-Math.PI/2,delta=Math.atan2(Math.sin(desired-e.angle),Math.cos(desired-e.angle));e.angle+=delta*(1-Math.exp(-18*dt));}
}
root.EnemyNavigation=EnemyNavigation;
})(window);
