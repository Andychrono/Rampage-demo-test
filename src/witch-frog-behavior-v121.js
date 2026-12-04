/* One elusive environmental frog. Star identity stays in all whole-body poses. */
(function(root){'use strict';const Base=root.ForestScene,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
root.ForestScene=class extends Base{
 resetFrogs(){super.resetFrogs();for(const e of this.ambientFrogs)Object.assign(e,{kind:'witch-frog',environment:true,hp:24,maxHp:24,dead:false,death:0,flee:0,goalClock:0,frogBlend:{from:0,to:0,age:1,mix:1}});const quest=root.WitchQuest146?.status();
  this.witchFrogDefeated=quest==='defeated'||quest==='complete';
  if(this.witchFrogDefeated){
   const star=this.ambientFrogs.find(e=>e.id==='ambient-frog-0');
   if(star)Object.assign(star,{dead:true,hp:0});
  }}
 damageables(){return [...super.damageables(),...(this.ambientFrogs||[]).filter(e=>!e.dead)];}
 hit(e,damage,s,source){if(e.kind!=='witch-frog')return super.hit(e,damage,s);if(e.dead||!Number.isFinite(damage)||damage<=0)return;s.feedback.impact(source||'archer',e.x,e.y,s.ctx.bodyCenter());root.GameAudio?.play('hit',{x:e.x,y:e.y,volume:.3,cooldown:.1});e.hp=Math.max(0,e.hp-damage);e.flee=3;e.goalClock=0;if(!e.hp){e.dead=true;e.death=.35;this.witchFrogDefeated=true;if(e.id==='ambient-frog-0')root.WitchQuest146?.recordDefeat(s);}}
 frogGoal121(e,p,s,flee){let best=null,score=-Infinity;const angle=Math.atan2(e.y-p[1],e.x-p[0]);
  const candidates=(this.trees||[]).filter(t=>Math.hypot(t.x-e.x,t.crownY-e.y)<760).map(t=>({x:t.x,y:t.crownY}));
  for(let i=0;i<16;i++){const a=angle+(i%2?1:-1)*Math.ceil(i/2)*.23;candidates.push({x:e.x+Math.cos(a)*(flee?210:160),y:e.y+Math.sin(a)*(flee?210:160)});}
  for(const q of candidates){if(!Number.isFinite(q.y)||!s.terrain.canStand(q.x,q.y,15)||!s.navigation.clear(e,q,15))continue;const d=Math.hypot(q.x-e.x,q.y-e.y),away=Math.hypot(q.x-p[0],q.y-p[1]);if(d<30||flee&&away<Math.hypot(e.x-p[0],e.y-p[1])+30)continue;const covered=(this.trees||[]).some(t=>Math.hypot(q.x-t.x,q.y-t.crownY)<t.width*.32),value=(covered?350:0)+Math.min(600,away)*(flee?1:.3)-d*.4;if(value>score){score=value;best=q;}}
  return best;
 }
 stepAmbientFrog(e,dt,s){if(e.dead){e.death=Math.max(0,e.death-dt);e.jumpZ=Math.max(0,(e.jumpZ||0)-dt*6);return;}const p=s.ctx.bodyCenter(),near=Math.hypot(e.x-p[0],e.y-p[1])<250;e.age+=dt;e.flee=near?2.4:Math.max(0,e.flee-dt);e.goalClock-=dt;
  if(e.state==='hop'){e.hopAge+=dt;const t=clamp(e.hopAge/e.hopDuration,0,1),u=t*t*(3-2*t);e.x=e.from.x+(e.goal.x-e.from.x)*u;e.y=e.from.y+(e.goal.y-e.from.y)*u;e.jumpZ=Math.sin(t*Math.PI);e.frogFrame=8+Math.min(7,Math.floor(t*8));if(t>=1){e.jumpZ=0;e.state='crawl';e.goal=null;e.goalClock=0;e.frogFrame=0;}this.blendWitch121(e,dt);return;}
  if((!e.goal||e.goalClock<=0)&&(e.flee>0||e.wait<=0)){e.goal=this.frogGoal121(e,p,s,e.flee>0);e.goalClock=e.flee>0?.65:3;e.state=e.goal?'crawl':'rest';}
  if(!e.goal){e.wait=Math.max(0,e.wait-dt);e.frogFrame=0;this.blendWitch121(e,dt);return;}
  const d=Math.hypot(e.goal.x-e.x,e.goal.y-e.y);if(d<14){e.goal=null;e.state='rest';e.wait=e.flee>0?0:2+this.frogRandom(e)*3;e.frogFrame=0;this.blendWitch121(e,dt);return;}
  const waypoint=e.goal;if(!waypoint){e.goal=null;return;}const dx=waypoint.x-e.x,dy=waypoint.y-e.y,len=Math.hypot(dx,dy)||1,delta=wrap(Math.atan2(dy,dx)-Math.PI/2-e.angle);e.angle+=clamp(delta,-4*dt,4*dt);
  if(e.flee>0&&Math.abs(delta)<.2&&len>85){const reach=Math.min(135,len),to={x:e.x+dx/len*reach,y:e.y+dy/len*reach};if(s.terrain.canStand(to.x,to.y,15)&&s.navigation.clear(e,to,15)){e.from={x:e.x,y:e.y};e.goal=to;e.state='hop';e.hopAge=0;e.hopDuration=.48;this.blendWitch121(e,dt);return;}}
  const speed=(e.flee>0?205:48)*Math.max(0,Math.cos(delta)),travel=Math.min(len,speed*dt),x=e.x,y=e.y;s.terrain.move(e,Math.cos(e.angle+Math.PI/2)*travel,Math.sin(e.angle+Math.PI/2)*travel);const moved=Math.hypot(e.x-x,e.y-y);e.frogDistance+=moved;e.frogWalkPhase=((e.frogWalkPhase||0)+moved/(e.flee>0?100:48))%1;e.frogFrame=Math.floor(e.frogWalkPhase*8);this.blendWitch121(e,dt);
 }
 blendWitch121(e,dt){const a=e.frogBlend;if(a.to!==e.frogFrame){a.from=a.mix<.5?a.from:a.to;a.to=e.frogFrame;a.age=0;}a.age+=dt;a.mix=clamp(a.age/.045,0,1);a.mix=a.mix*a.mix*(3-2*a.mix);}
};
const original=root.FrogArt.draw;root.FrogArt.draw=function(g,e,shadow,light){if(e.dead&&e.death<=0)return;if(e.id!=='ambient-frog-0'||!e.frogBlend||!root.WitchFrogStar.ready)return original.call(this,g,e,shadow,light);const fade=e.dead?clamp(e.death/.35,0,1):1;root.FrogMotion121.drawFrames(g,root.WitchFrogStar.frames,e.frogBlend,e.x,e.y-(shadow?0:(e.jumpZ||0)*18),e.renderSize,e.angle,shadow,fade);};
})(window);
