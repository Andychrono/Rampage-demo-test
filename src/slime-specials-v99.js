/* Three distinct slime roles; fixed burrow destination, finite retaliation and interruptible support. */
(function(root){'use strict';const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),rare=e=>['gray','prism','rose'].includes(e.slimeType),sub=e=>e.slimeType==='gray'&&e.action?.kind==='burrow-travel',wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const profiles=root.SlimeSpecialProfiles={
 gray:{slimeType:'gray',family:'gray',renderSize:65,radius:20,hp:68,maxHp:68,speed:58,touchDamage:12,knockbackMult:.7,xp:16,hopDuration:.9,jumpRest:7,jumpSpread:2},
 prism:{slimeType:'prism',family:'prism',renderSize:62,radius:19,hp:62,maxHp:62,speed:59,touchDamage:10,knockbackMult:.85,xp:17,hopDuration:.9,jumpRest:6,jumpSpread:2},
 rose:{slimeType:'rose',family:'rose',renderSize:61,radius:18,hp:44,maxHp:44,speed:64,touchDamage:7,knockbackMult:1.1,xp:18,hopDuration:.9,jumpRest:8,jumpSpread:2}
};Object.assign(root.SlimeProfiles,profiles);Object.assign(root.SlimeEncounterProfiles,profiles);
root.SlimeSpecialRules={version:99,entries:{gray:300,prism:540,rose:420},caps:{gray:3,prism:2,rose:2},burrowReach:265,shardDamage:7,shardSpeed:260,healReach:195,healDuration:1.6,healCooldown:5.5};
const Base=root.SlimeCombat;
class Combat extends Base{
 reset(){super.reset();this.crystalShots=[];this.dirtTraces=[];this.crystalDust=[];this.specialMetrics={burrows:0,emerges:0,crystalVolleys:0,shardHits:0,healCasts:0,healed:0,interrupts:0};this.specialClock=0;}
 async prepare(){await super.prepare();await root.SlimeSpecialArt.readyPromise;return this;}
 init(e){super.init(e);if(rare(e)){e.crystalTier=0;e.crystalQueue=[];e.crystalDelay=0;e.healTarget=null;e.burrowTrail=0;e.observedPlayer=null;e.specialCooldown=e.specialCooldown??2;}return e;}
 ally(e){const list=this.session.enemies;return list.filter(a=>a!==e&&!a.dead&&!a.enemyKind&&a.slimeType!=='rose'&&a.hp>0&&a.hp<a.maxHp-.1&&Math.hypot(a.x-e.x,a.y-e.y)<340&&this.canSee(e,[a.x,a.y])&&!list.some(o=>o!==e&&!o.dead&&o.action?.kind==='heal-channel'&&o.healTarget===a.id)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.id-b.id)[0];}
 cancelHeal(e,interrupted=false){if(e.action?.kind!=='heal-channel')return;e.action=null;e.actionLocked=false;e.healTarget=null;e.specialCooldown=interrupted?3:5.5;e.jumpCooldown=1.5;if(interrupted){this.specialMetrics.interrupts++;this.session.feedback.emit('hit',e.x,e.y,{size:.6,life:.15});}}
 burrowStart(e,p){const previous=e.observedPlayer,dt=previous?Math.max(.001,this.specialClock-previous.time):1,vx=previous?clamp((p[0]-previous.x)/dt,-260,260):0,vy=previous?clamp((p[1]-previous.y)/dt,-260,260):0,desired=[p[0]+vx*.28,p[1]+vy*.28],dx=desired[0]-e.x,dy=desired[1]-e.y,n=Math.hypot(dx,dy)||1,reach=Math.min(265,n);let to=null;for(let d=reach;d>=65;d-=15){const q=[e.x+dx/n*d,e.y+dy/n*d];if(this.session.terrain.canStand(...q,e.radius+4)&&this.session.navigation.clear(e,{x:q[0],y:q[1]},e.radius+3)){to=q;break;}}if(!to){e.specialCooldown=1;return false;}e.angle=Math.atan2(dy,dx)-Math.PI/2;this.begin(e,'burrow-sink',.52,{from:[e.x,e.y],to});e.burrowVisible=0;this.specialMetrics.burrows++;return true;}
 before(e,p,pace,dt){if(!rare(e))return super.before(e,p,pace,dt);if(e.dead||pace<=0)return false;e.specialCooldown=Math.max(0,e.specialCooldown-dt);if(e.slimeType==='prism'){
  if(e.milestoneElite&&e.specialCooldown<=0&&!e.crystalQueue.length&&Math.hypot(p[0]-e.x,p[1]-e.y)<460){
   e.specialCooldown=4.6;e.crystalQueue.push(1);e.crystalDelay=.55;
   this.crystalDust.push({x:e.x,y:e.y,age:0,life:.55,angle:e.angle});
   if(this.crystalDust.length>12)this.crystalDust.shift();
  }
  e.crystalDelay=Math.max(0,e.crystalDelay-dt);if(e.crystalQueue.length&&e.crystalDelay<=0){this.releaseCrystals(e,e.crystalQueue.shift());e.crystalDelay=.52;}}
 const a=e.action;
 if(a?.kind?.startsWith('burrow-')){a.age+=dt;e.hop=null;e.jumping=false;e.jumpZ=0;e.actionLocked=true;
  if(a.kind==='burrow-sink'&&a.age>=a.duration){this.begin(e,'burrow-travel',1.08,{from:a.from,to:a.to});return false;}
  if(a.kind==='burrow-travel'){const q=clamp(a.age/a.duration),x=a.from[0]+(a.to[0]-a.from[0])*q,y=a.from[1]+(a.to[1]-a.from[1])*q;this.session.terrain.move(e,x-e.x,y-e.y);e.burrowTrail+=dt;if(e.burrowTrail>=.065){e.burrowTrail=0;this.dirtTraces.push({x:e.x,y:e.y,angle:e.angle,age:0,life:.65,seed:e.id});if(this.dirtTraces.length>90)this.dirtTraces.shift();}if(q>=1){this.begin(e,'burrow-emerge',.62,{struck:false});this.specialMetrics.emerges++;}return false;}
  if(a.kind==='burrow-emerge'&&!a.struck&&a.age>=.28){a.struck=true;if(Math.hypot(e.x-p[0],e.y-p[1])<e.radius+27&&this.canSee(e,p))this.hurt(12,'earth',e.x,e.y);}
  if(a.age>=a.duration){if(a.kind==='burrow-sink')return false;e.action=null;e.actionLocked=false;e.specialCooldown=6.5;e.jumpCooldown=2;e.burrowVisible=0;}return false;
 }
 if(a?.kind==='heal-channel'){const target=this.session.enemies.find(o=>o.id===e.healTarget&&!o.dead&&o.hp>0);if(!target||Math.hypot(target.x-e.x,target.y-e.y)>225||!this.canSee(e,[target.x,target.y])||target.hp>=target.maxHp-.01){this.cancelHeal(e);return false;}a.age+=dt;const amount=Math.min(target.maxHp-target.hp,target.maxHp*.075*dt);target.hp+=amount;this.specialMetrics.healed+=amount;e.angle+=wrap(Math.atan2(target.y-e.y,target.x-e.x)-Math.PI/2-e.angle)*(1-Math.exp(-8*dt));if(a.age>=a.duration)this.cancelHeal(e);return false;}
 if(e.action)return super.before(e,p,pace,dt);
 if(!e.jumping&&e.specialCooldown<=0){if(e.slimeType==='gray'&&Math.hypot(e.x-p[0],e.y-p[1])<440&&Math.hypot(e.x-p[0],e.y-p[1])>85){if(this.burrowStart(e,p))return false;}
 if(e.slimeType==='rose'){const ally=this.ally(e);e.healApproach=ally?.id??null;if(ally&&Math.hypot(ally.x-e.x,ally.y-e.y)<195){this.begin(e,'heal-channel',1.6);e.healTarget=ally.id;this.specialMetrics.healCasts++;return false;}}}
 if(!e.observedPlayer||this.specialClock-e.observedPlayer.time>.12)e.observedPlayer={x:p[0],y:p[1],time:this.specialClock};
 // Base handles normal crawling and hops, without decrementing the cooldown twice.
 const cool=e.specialCooldown;const result=super.before(e,p,pace,dt);e.specialCooldown=cool;return result;
 }
 mitigate(e,amount,source){if(sub(e)&&!['poison','burn'].includes(source))return 0;const base=super.mitigate(e,amount,source);return e.slimeType==='prism'&&!['poison','burn'].includes(source)?base*(e.crystalTier===0?.85:e.crystalTier===2?1.15:1):base;}
 ignores(e,shot){return sub(e)||super.ignores(e,shot);}
 tryEvade(e,...args){if(sub(e))return false;return super.tryEvade(e,...args);}
 onHit(e,origin,source){if(!rare(e))return super.onHit(e,origin,source);if(e.slimeType==='rose'){if(e.action?.kind==='heal-channel')this.cancelHeal(e,true);e.healApproach=null;return;}if(e.slimeType!=='prism')return;if(e.dead){e.crystalQueue=[];return;}const fraction=e.hp/e.maxHp;while(e.crystalTier<2&&fraction<=[.75,.4][e.crystalTier]){e.crystalTier++;e.crystalChangedAt=e.age;e.crystalQueue.push(e.crystalTier);e.crystalDelay=Math.max(e.crystalDelay,.26);}}
 releaseCrystals(e,tier){if(e.dead||this.crystalShots.length+(e.milestoneElite?20:12)>96)return;const start=e.angle+Math.PI/2+(tier===1?.25:Math.PI/4);const count=e.milestoneElite?20:12,speed=(e.milestoneElite?335:260)*(this.session.mode?.projectile??1);for(let i=0;i<count;i++){const a=start+i*Math.PI*2/count;this.crystalShots.push({x:e.x+Math.cos(a)*e.radius,y:e.y+Math.sin(a)*e.radius,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,damage:e.milestoneElite?12:7,size:e.milestoneElite?36:32,radius:e.milestoneElite?10:8,angle:a,age:0,life:2.15,owner:e.id,hit:false});}this.specialMetrics.crystalVolleys++;this.crystalDust.push({x:e.x,y:e.y,age:0,life:.4,angle:start});if(this.crystalDust.length>12)this.crystalDust.shift();}
 update(dt){super.update(dt);this.specialClock+=dt;const s=this.session,p=s.ctx.bodyCenter();for(const t of this.dirtTraces)t.age+=dt;this.dirtTraces=this.dirtTraces.filter(t=>t.age<t.life);for(const t of this.crystalDust)t.age+=dt;this.crystalDust=this.crystalDust.filter(t=>t.age<t.life);for(const a of this.crystalShots){const x=a.x,y=a.y;a.age+=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;if(!s.terrain.canStand(a.x,a.y,a.radius??4)||!s.navigation.clear({x,y},{x:a.x,y:a.y},3)){a.done=true;continue;}const dx=a.x-x,dy=a.y-y,n=dx*dx+dy*dy,q=clamp(((p[0]-x)*dx+(p[1]-y)*dy)/(n||1));if(Math.hypot(x+dx*q-p[0],y+dy*q-p[1])<16+(a.radius??4)){a.done=true;if(this.hurt(a.damage??7,'crystal',a.x,a.y))this.specialMetrics.shardHits++;}}this.crystalShots=this.crystalShots.filter(a=>!a.done&&a.age<a.life);}
 after(e,dx,dy,dt){if(e.action?.kind?.startsWith('burrow-')||e.action?.kind==='heal-channel')return;return super.after(e,dx,dy,dt);}
 drawGround(g){super.drawGround(g);for(const t of this.dirtTraces)root.SlimeSpecialArt.dirt(g,t);}
 drawShadow(g,e){if(e.action?.kind?.startsWith('burrow-')){root.SlimeSpecialArt.burrow(g,e,true);return;}if(e.slimeType==='prism'&&e.crystalTier>0){root.SlimeSpecialArt.prism(g,e,true,this.session.forest?.light);return;}return super.drawShadow(g,e);}
 drawEnemy(g,e){if(e.action?.kind?.startsWith('burrow-')){root.SlimeSpecialArt.burrow(g,e);return;}if(e.slimeType==='prism'&&e.crystalTier>0){root.SlimeSpecialArt.prism(g,e);return;}super.drawEnemy(g,e);if(e.action?.kind==='heal-channel')root.SlimeSpecialArt.healer(g,e,this.session.enemies.find(a=>a.id===e.healTarget));}
 draw(g){super.draw(g);for(const a of this.crystalShots)root.SlimeSpecialArt.shard(g,a);for(const a of this.crystalDust)root.SlimeSpecialArt.fracture(g,a);}
 install(){super.install();if(!this.session.training)return;const select=[...document.querySelectorAll('main nav select')].find(s=>s.querySelector('[value="mixed"]'));if(!select)return;for(const[id,label]of [['special-slimes','Slimes · três novas'],['gray','Cinza escavadora'],['prism','Prismática fragmentadora'],['rose','Rosa restauradora']]){const o=document.createElement('option');o.value=id;o.textContent=label;select.append(o);}const chosen=new URLSearchParams(location.search).get('encounter');if(['special-slimes','gray','prism','rose'].includes(chosen))select.value=chosen;}
 showcase(kind){if(!['special-slimes','gray','prism','rose'].includes(kind))return super.showcase(kind);const s=this.session,p=s.ctx.bodyCenter();s.enemies=[];this.reset();s.nextSpawn=Infinity;s.director.batPending=null;const types=kind==='special-slimes'?['gray','prism','rose','big','normal']:kind==='rose'?['rose','big','normal']:[kind];for(let i=0;i<types.length;i++){const type=types[i];for(let j=0;j<30;j++){const a=i*1.15+j*.17,r=230+j*7,x=p[0]+Math.cos(a)*r,y=p[1]+Math.sin(a)*r;if(!s.terrain.canStand(x,y,35))continue;const e=s.spawn(x,y,{...root.SlimeProfiles[type],specialCooldown:.4,jumpCooldown:2});if(e&&['big','normal'].includes(type))e.hp*=.45;break;}}}
}
root.SlimeCombat=Combat;
const Nav=root.EnemyNavigation;
root.EnemyNavigation=class extends Nav{
 neighbours(e){return super.neighbours(e).filter(o=>!sub(o));}
 tryHop(e,p){if(rare(e)&&(e.action||e.slimeType==='rose'&&e.healApproach))return false;return super.tryHop(e,p);}
 move(e,p,pace,dt){if(e.slimeType==='rose'&&e.healApproach){const ally=this.enemies.find(a=>a.id===e.healApproach&&!a.dead&&a.hp<a.maxHp-.1);if(ally)return super.move(e,[ally.x,ally.y],pace,dt);e.healApproach=null;}return super.move(e,p,pace,dt);}
 separate(){const all=this.enemies;this.enemies=all.filter(e=>!sub(e));try{super.separate();}finally{this.enemies=all;this.hash();}}
};
const Director=root.SurvivalDirector;
root.SurvivalDirector=class extends Director{
 cap(type){return root.SlimeSpecialRules.caps[type]??super.cap(type);}
 chooseType(){const s=this.session,eligible=Object.keys(profiles).filter(type=>s.elapsed>=root.SlimeSpecialRules.entries[type]&&s.enemies.filter(e=>!e.dead&&e.slimeType===type).length<this.cap(type));return eligible.length&&s.random()<.14?eligible[Math.floor(s.random()*eligible.length)]:super.chooseType();}
};
})(window);
