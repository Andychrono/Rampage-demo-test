/* Forest frog family: ordinary crawl, committed leap, directional tongue. */
(function(root){'use strict';const frog=e=>e.enemyKind==='frog',wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
root.ForestFrogPolicy={reserveWolves:true,enablePrototypeEnemies:false};
const profiles=root.FrogProfiles={
 'frog-leaper':{slimeType:'frog-leaper',enemyKind:'frog',frogRole:'leaper',frogSkin:'green',family:'green',renderSize:88,radius:22,hp:75,maxHp:75,speed:90,touchDamage:0,xp:16,knockbackMult:.8},
 'frog-tongue':{slimeType:'frog-tongue',enemyKind:'frog',frogRole:'tongue',frogSkin:'ochre',family:'green',renderSize:112,radius:29,hp:110,maxHp:110,speed:64,touchDamage:0,xp:22,knockbackMult:.6}
};Object.assign(root.SlimeProfiles,profiles);
const rules=root.FrogRules={entries:{'frog-leaper':240,'frog-tongue':480},caps:{'frog-leaper':3,'frog-tongue':2},max:5,total:80};
const Base=root.SlimeCombat;
root.SlimeCombat=class extends Base{
 async prepare(){await super.prepare();await root.FrogArt.readyPromise;return this;}
 reset(){super.reset();this.frogSlow=0;this.frogMetrics={leaps:0,landHits:0,tongues:0,tongueHits:0};}
 init(e){super.init(e);if(frog(e))Object.assign(e,{frogDistance:0,frogStuck:0,frogCooldown:.8+e.id%4*.2,jumpCooldown:Infinity,jumping:false,action:null,actionLocked:true});return e;}
 faceFrog(e,x,y,dt){const desired=Math.atan2(y-e.y,x-e.x)-Math.PI/2,delta=wrap(desired-e.angle);e.angle+=clamp(delta,-2.8*dt,2.8*dt);return Math.abs(delta);}
 frogLanding(e,p){const s=this.session,n=s.navigation,dx=p[0]-e.x,dy=p[1]-e.y,d=Math.hypot(dx,dy)||1;
  const goals=[{x:e.x+dx/d*Math.min(230,d),y:e.y+dy/d*Math.min(230,d)},n.waypoint(e,p)];
  for(const goal of goals){if(!goal)continue;const len=Math.hypot(goal.x-e.x,goal.y-e.y);for(let reach=Math.min(230,len);reach>=45;reach-=15){const to={x:e.x+(goal.x-e.x)/len*reach,y:e.y+(goal.y-e.y)/len*reach};if(!s.terrain.canStand(to.x,to.y,e.radius+5)||!n.clear(e,to,e.radius+3)||s.enemies.some(o=>o!==e&&!o.dead&&(Math.hypot(o.x-to.x,o.y-to.y)<e.radius+o.radius+10||o.action?.kind==='frog-leap'&&Math.hypot(o.action.to.x-to.x,o.action.to.y-to.y)<e.radius+o.radius+10)))continue;return to;}}
  return null;
 }
 before(e,p,pace,dt){if(!frog(e))return super.before(e,p,pace,dt);e.actionLocked=true;if(e.dead||pace<=0)return false;const s=this.session,a=e.action;e.frogCooldown=Math.max(0,e.frogCooldown-dt*pace);
  if(a?.kind==='frog-leap'){a.age+=dt*pace;const prep=a.prep??.14;if(a.age<prep)this.faceFrog(e,a.to.x,a.to.y,dt);const t=clamp((a.age-prep)/.78,0,1),u=t*t*(3-2*t);e.x=a.from.x+(a.to.x-a.from.x)*u;e.y=a.from.y+(a.to.y-a.from.y)*u;e.jumping=t>0&&t<1;e.jumpZ=Math.sin(t*Math.PI);
   if(t>=1&&!a.hit){a.hit=true;e.jumping=false;e.jumpZ=0;if(Math.hypot(e.x-p[0],e.y-p[1])<e.radius+28&&s.navigation.clear(e,{x:p[0],y:p[1]},5)&&this.hurt(14,'frog-land',e.x,e.y))this.frogMetrics.landHits++;s.feedback.emit('push',e.x,e.y,{size:1.1,life:.2});}
   if(a.age>=prep+.98){e.action=null;e.frogCooldown=2.4;e.frogStuck=0;s.terrain.safePositions.set(e,{x:e.x,y:e.y});}return false;
  }
  if(a?.kind==='frog-tongue'){const old=a.age;a.age+=dt*pace;if(a.age>=.3&&a.age<.52){const prev=clamp((old-.3)/.22,0,1),now=clamp((a.age-.3)/.22,0,1),last={x:a.from.x+(a.to.x-a.from.x)*prev,y:a.from.y+(a.to.y-a.from.y)*prev},tip={x:a.from.x+(a.to.x-a.from.x)*now,y:a.from.y+(a.to.y-a.from.y)*now};
    if(!a.hit&&root.RunPowers.segment(last,tip,{x:p[0],y:p[1],radius:17},10).hit&&s.navigation.clear(a.from,{x:p[0],y:p[1]},5)){a.hit=true;if(this.hurt(9,'frog-tongue',e.x,e.y)){this.frogSlow=Math.max(this.frogSlow,.8);this.frogMetrics.tongueHits++;}}
   }if(a.age>=.85){e.action=null;e.frogCooldown=3;}return false;
  }
  if(e.frogStuck>2.2&&e.frogCooldown<=0){const to=this.escapeLanding(e,p);if(to){const angle=Math.atan2(to.y-e.y,to.x-e.x)-Math.PI/2;e.action={kind:'frog-leap',age:0,prep:.14+Math.abs(wrap(angle-e.angle))/2.8,from:{x:e.x,y:e.y},to,hit:false};this.frogMetrics.leaps++;e.frogRecoveries=(e.frogRecoveries||0)+1;return false;}e.frogCooldown=.7;}
  const d=Math.hypot(e.x-p[0],e.y-p[1]),error=d<330&&s.navigation.clear(e,{x:p[0],y:p[1]},e.frogRole==='tongue'?6:e.radius)?this.faceFrog(e,...p,dt):Math.PI;
  if(e.frogRole==='tongue'&&d>=90&&d<330&&e.frogCooldown<=0&&error<.18&&s.navigation.clear(e,{x:p[0],y:p[1]},6)){const dx=Math.cos(e.angle+Math.PI/2),dy=Math.sin(e.angle+Math.PI/2),from={x:e.x+dx*e.renderSize*.42,y:e.y+dy*e.renderSize*.42},reach=Math.max(0,Math.min(290,d-e.renderSize*.42));e.action={kind:'frog-tongue',age:0,from,to:{x:from.x+dx*reach,y:from.y+dy*reach},hit:false};this.frogMetrics.tongues++;return false;}
  if((e.frogRole==='leaper'&&d<330||e.frogStuck>1.4)&&e.frogCooldown<=0&&error<.35){const to=this.frogLanding(e,p);if(to){e.action={kind:'frog-leap',age:0,from:{x:e.x,y:e.y},to,hit:false};this.frogMetrics.leaps++;return false;}e.frogCooldown=.5;}
  if(d<e.radius+24){this.hurt(8,'frog-contact',e.x,e.y);return false;}
  return !(e.frogRole==='tongue'&&d>120&&d<220&&s.navigation.clear(e,{x:p[0],y:p[1]},e.radius));
 }
 after(e,dx,dy,dt){if(!frog(e))return super.after(e,dx,dy,dt);if(e.action||e.freeze>0||e.root>0||e.stun>0)return;const moved=Math.hypot(dx,dy);e.frogDistance+=moved;e.frogStuck=moved<dt*8?e.frogStuck+dt:0;}
 update(dt){super.update(dt);this.frogSlow=Math.max(0,this.frogSlow-dt);if(this.frogSlow>0)this.playerSlow=Math.min(this.playerSlow,.7);}
 drawEnemy(g,e){if(!frog(e))return super.drawEnemy(g,e);root.FrogArt.draw(g,e);}
 drawShadow(g,e){if(!frog(e))return super.drawShadow(g,e);root.FrogArt.draw(g,e,true,this.session.forest.light);}
 draw(g){super.draw(g);for(const e of this.session.enemies){const a=e.action;if(!frog(e)||e.dead||a?.kind!=='frog-tongue'||a.age<.3)continue;const t=a.age<.52?clamp((a.age-.3)/.22,0,1):a.age<.62?1:clamp(1-(a.age-.62)/.23,0,1),x=a.from.x+(a.to.x-a.from.x)*t,y=a.from.y+(a.to.y-a.from.y)*t;g.save();g.lineCap='round';for(const [width,color,offset]of [[13,'#08170c66',5],[10,'#422b25',0],[7,'#a4675b',0],[2,'#d4a085',-1]]){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(a.from.x,a.from.y+offset);g.lineTo(x,y+offset);g.stroke();}g.fillStyle='#aa7064';g.beginPath();g.ellipse(x,y,7,5,e.angle,0,Math.PI*2);g.fill();g.restore();}}
 showcase(kind){if(!['frogs','frog-leaper','frog-tongue'].includes(kind))return super.showcase(kind);const s=this.session,p=s.ctx.bodyCenter();s.enemies=[];s.nextSpawn=Infinity;for(const [i,type]of (kind==='frogs'?Object.keys(profiles):[kind]).entries()){for(let r=280;r<=500;r+=25){const x=p[0]+(i?1:-1)*r,y=p[1]+70;if(s.terrain.canStand(x,y,35)){s.spawn(x,y,{...profiles[type]});break;}}}}
};
const Nav=root.EnemyNavigation;root.EnemyNavigation=class extends Nav{
 tryHop(e,p){return frog(e)?false:super.tryHop(e,p);}
 separate(){super.separate();for(const e of this.enemies){if(!frog(e)||e.dead||e.action)continue;for(const o of this.neighbours(e)){if(!frog(o)||o.dead||o.action||o.id<=e.id)continue;let dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy);const gap=(e.renderSize+o.renderSize)*.38+6;if(d>=gap)continue;if(d<.001){dx=1;dy=0;d=1;}const move=Math.min(3,(gap-d)*.5);if(e.freeze<=0&&e.stun<=0&&e.root<=0)this.terrain.move(e,dx/d*move,dy/d*move);if(o.freeze<=0&&o.stun<=0&&o.root<=0)this.terrain.move(o,-dx/d*move,-dy/d*move);}}}
 move(e,p,pace,dt){if(!frog(e))return super.move(e,p,pace,dt);if(pace<=0||e.action)return;const point=this.waypoint(e,p);if(!point)return;const desired=Math.atan2(point.y-e.y,point.x-e.x)-Math.PI/2;e.angle+=clamp(wrap(desired-e.angle),-2.8*dt,2.8*dt);const speed=e.speed*pace*(this.terrain.scenery.movementFactor?.(e.x,e.y)||1);this.terrain.move(e,Math.cos(e.angle+Math.PI/2)*speed*dt,Math.sin(e.angle+Math.PI/2)*speed*dt);}
};
const Director=root.SurvivalDirector;root.SurvivalDirector=class extends Director{
 cap(type){return rules.caps[type]??super.cap(type);}
 chooseType(){if(!root.ForestFrogPolicy.enablePrototypeEnemies)return super.chooseType();const s=this.session,types=Object.keys(profiles).filter(t=>s.elapsed>=rules.entries[t]&&s.enemies.filter(e=>!e.dead&&e.slimeType===t).length<rules.caps[t]);return types.length&&s.enemies.filter(e=>frog(e)&&!e.dead).length<rules.max&&s.random()<.14?types[Math.floor(s.random()*types.length)]:super.chooseType();}
};
})(window);
