/* Physical, limited reactions to visible basic projectiles. No damage immunity. */
(function(root){'use strict';const Base=root.ForestScene,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
root.ForestScene=class extends Base{
 resetFrogs(){super.resetFrogs();for(const e of this.ambientFrogs)Object.assign(e,{projectileDodgeCooldown:0,projectileReaction:null,projectileDodgeActive:false,projectileDodgeCount:0,lastThreatShot:null});}
 witchThreat122(e,s){for(const shot of s.ctx.world.shots){if(shot.spent||!['archer','sorcerer','druid'].includes(shot.vocation)||!shot.origin||!shot.direction)continue;const speed=root.VocationAttackFX.settings[shot.vocation].speed*(shot.size||150)/150*(shot.speedScale||1),age=shot.age||0,from={x:shot.origin[0]+shot.direction[0]*speed*age,y:shot.origin[1]+shot.direction[1]*speed*age},to={x:from.x+shot.direction[0]*speed*.4,y:from.y+shot.direction[1]*speed*.4};if(Math.hypot(from.x-e.x,from.y-e.y)>620)continue;if(root.RunPowers.segment(from,to,e,12*(shot.areaScale||1)).hit)return {shot,from};}return null;}
 witchDodgeGoal122(e,shot,s){const [ux,uy]=shot.direction,preferred=e.projectileDodgeCount%2?1:-1;for(const reach of [90,70,55])for(const sign of [preferred,-preferred]){const q={x:e.x-uy*reach*sign,y:e.y+ux*reach*sign};if(s.terrain.canStand(q.x,q.y,15)&&s.navigation.clear(e,q,15))return q;}return null;}
 stepAmbientFrog(e,dt,s){if(e.dead)return super.stepAmbientFrog(e,dt,s);e.projectileDodgeCooldown=Math.max(0,e.projectileDodgeCooldown-dt);
  if(e.projectileDodgeActive&&e.state==='hop'){const desired=Math.atan2(e.goal.y-e.y,e.goal.x-e.x)-Math.PI/2;e.angle+=clamp(wrap(desired-e.angle),-4*dt,4*dt);super.stepAmbientFrog(e,dt,s);if(e.state!=='hop')e.projectileDodgeActive=false;return;}
  if(e.projectileReaction){const a=e.projectileReaction;e.flee=Math.max(e.flee,3);a.age+=dt;e.age+=dt;e.frogFrame=8;this.blendWitch121(e,dt);if(a.age<a.delay)return;e.projectileReaction=null;e.projectileDodgeCooldown=3.5;
   if(s.terrain.canStand(a.to.x,a.to.y,15)&&s.navigation.clear(e,a.to,15)){e.from={x:e.x,y:e.y};e.goal=a.to;e.state='hop';e.hopAge=0;e.hopDuration=.4;e.projectileDodgeActive=true;e.projectileDodgeCount++;e.goalClock=0;return;}
  }
  const threat=this.witchThreat122(e,s);if(threat){e.flee=Math.max(e.flee,3);e.wait=0;if(e.state!=='hop'&&e.lastThreatShot!==threat.shot.id){e.lastThreatShot=threat.shot.id;e.goalClock=0;if(e.projectileDodgeCooldown<=0){const to=this.witchDodgeGoal122(e,threat.shot,s);if(to){e.projectileReaction={age:0,delay:.15,to};return;}e.projectileDodgeCooldown=.8;}}}
  super.stepAmbientFrog(e,dt,s);
 }
};})(window);
