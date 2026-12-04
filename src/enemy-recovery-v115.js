/* Progress watchdog: ground actors vault an obstacle only after a failed pursuit.
   Same actor, HP and status; fixed, full-body legal landing. No damage in flight. */
(function(root){'use strict';
const Base=root.SlimeCombat;
root.SlimeCombat=class extends Base{
 before(e,p,pace,dt){
  if(e.dead)return false;
  if(e.unstuckFlight){
   e.actionLocked=true;if(pace<=0)return false;
   const a=e.unstuckFlight;a.age=Math.min(a.duration,a.age+dt*pace);
   const t=a.age/a.duration,u=t*t*(3-2*t);
   e.x=a.from.x+(a.to.x-a.from.x)*u;e.y=a.from.y+(a.to.y-a.from.y)*u;
   if(t>=1){e.x=a.to.x;e.y=a.to.y;e.unstuckFlight=null;e.actionLocked=a.locked;e.navPoint=null;e.unstuckAnchor=null;e.unstuckAfter=e.age+6;}
   return false;
  }
  const result=super.before(e,p,pace,dt);
  // A cast, snare, freeze, burrow or intended resting pose is not a failed route.
  if(!result||pace<=0||e.action||e.spiderCast||e.wolfBite||e.dead||e.enemyKind==='bat'||e.enemyKind==='wasp'){
   e.unstuckAnchor=null;e.unstuckLong=null;return result;
  }
  if(e.age<(e.unstuckAfter||0))return result;
  const s=this.session,n=s.navigation,d=Math.hypot(e.x-p[0],e.y-p[1]);
  if(d<e.radius+90&&n.clear(e,{x:p[0],y:p[1]},e.radius)){e.unstuckAnchor=null;e.unstuckLong=null;return result;}
  const a=e.unstuckAnchor;if(!a){e.unstuckAnchor={x:e.x,y:e.y,at:e.age};return result;}
  if(e.age-a.at<2.2)return result;
  const net=Math.hypot(e.x-a.x,e.y-a.y);let loop=false;
  e.unstuckLong??={x:e.x,y:e.y,at:e.age};if(e.age-e.unstuckLong.at>=6){loop=Math.hypot(e.x-e.unstuckLong.x,e.y-e.unstuckLong.y)<60;e.unstuckLong={x:e.x,y:e.y,at:e.age};}
  e.unstuckAnchor={x:e.x,y:e.y,at:e.age};
  if(!loop&&net>=24&&s.terrain.canStand(e.x,e.y,e.radius))return result;
  e.navPoint=null;
  const to=this.escapeLanding(e,p);if(!to){e.unstuckAfter=e.age+1;return result;}
  e.unstuckFlight={from:{x:e.x,y:e.y},to,age:0,duration:.85,locked:!!e.actionLocked};
  e.unstuckCount=(e.unstuckCount||0)+1;e.actionLocked=true;e.hop=null;e.jumping=false;e.jumpZ=0;
  return false;
 }
 escapeLanding(e,p){
  const s=this.session,n=s.navigation,base=n.distance[n.index(e.x,e.y)],candidates=[];
  for(let r=90;r<=600;r+=30)for(let i=0;i<24;i++){
   const angle=Math.atan2(p[1]-e.y,p[0]-e.x)+i*Math.PI/12,x=e.x+Math.cos(angle)*r,y=e.y+Math.sin(angle)*r;
   if(!s.terrain.canStand(x,y,e.radius+5))continue;
   const j=n.index(x,y),distance=n.distance[j];if(j<0||distance<0)continue;
   if(base>=0&&distance>=base-1)continue;
   // Never jump out through the stage boundary, or land on another actor.
   let inside=true;for(let k=1;k<=8;k++)if(s.terrain.boundaryClearance(e.x+(x-e.x)*k/8,e.y+(y-e.y)*k/8)<e.radius+3){inside=false;break;}
   if(!inside||s.enemies.some(o=>o!==e&&!o.dead&&Math.hypot(o.x-x,o.y-y)<e.radius+o.radius+12))continue;
   candidates.push({x,y,score:distance*32+r*.35});
  }
  candidates.sort((a,b)=>a.score-b.score);return candidates[0]||null;
 }
 after(e,dx,dy,dt){if(!e.unstuckFlight)return super.after(e,dx,dy,dt);}
 drawEnemy(g,e){if(!e.unstuckFlight)return super.drawEnemy(g,e);const a=e.unstuckFlight;g.save();g.translate(0,-Math.sin(a.age/a.duration*Math.PI)*Math.max(65,(e.renderSize||58)*.65));super.drawEnemy(g,e);g.restore();}
};
})(window);
