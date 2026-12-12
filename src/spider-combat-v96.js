/* Forest arachnids: body poses, silk restraint, swarms and finite brood production. */
(function(root){'use strict';const spider=e=>e.enemyKind==='spider',live=e=>spider(e)&&!e.dead,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const profiles=root.SpiderProfiles={
 'spider-hunter':{enemyKind:'spider',spiderVariant:'hunter',slimeType:'spider-hunter',renderSize:112,radius:17,hp:48,maxHp:48,speed:105,touchDamage:0,biteDamage:10,xp:12,knockbackMult:.9},
 'spider-weaver':{enemyKind:'spider',spiderVariant:'weaver',slimeType:'spider-weaver',renderSize:124,radius:16,hp:42,maxHp:42,speed:78,touchDamage:0,biteDamage:7,xp:15,knockbackMult:1},
 'spider-widow':{enemyKind:'spider',spiderVariant:'widow',slimeType:'spider-widow',renderSize:110,radius:18,hp:66,maxHp:66,speed:85,touchDamage:0,biteDamage:11,xp:18,knockbackMult:.75},
 'spider-matriarch':{enemyKind:'spider',spiderVariant:'matriarch',slimeType:'spider-matriarch',renderSize:214,radius:34,hp:420,maxHp:420,speed:62,touchDamage:0,biteDamage:20,xp:75,elite:true,knockbackMult:.25},
 'spiderling':{enemyKind:'spider',spiderVariant:'hunter',slimeType:'spiderling',renderSize:40,radius:7,hp:8,maxHp:8,speed:122,touchDamage:0,biteDamage:4,xp:2,knockbackMult:1.4}
};Object.assign(root.SlimeProfiles,profiles);
root.SpiderRules={version:96,maxSpiderlings:36,maxAdults:12,maxSpiders:48,maxTotal:80,swarmSize:24,webRoot:.8,webLife:4.5};
const nests=root.SpiderNests={serial:0,
 make(x,y,options={}){return{id:'spider-egg-'+(++this.serial),kind:'spider-egg',environment:true,x,y,radius:23,width:76,hp:18,maxHp:18,dead:false,phase:'rest',age:0,count:8,...options};},
 hit(o,damage,s){if(o.dead||damage<=0)return;o.hp=Math.max(0,o.hp-damage);o.flash=.1;if(o.hp<=0)this.hatch(o,s);},
 hatch(o,s){if(o.dead)return;o.dead=true;o.phase='hatching';o.age=0;s.slimeCombat.queueBrood(o.x,o.y,o.count,{owner:o.owner});},
 step(list,dt,s){for(const o of list){o.age+=dt;o.flash=Math.max(0,(o.flash||0)-dt);if(!o.dead&&o.autoHatch!==undefined&&o.age>=o.autoHatch)this.hatch(o,s);if(o.phase==='hatching'&&o.age>.85)o.phase='spent';}},
 draw(g,o){if(o.phase==='spent'&&o.age>4.1)return;const frame=o.phase==='rest'?(o.hp<o.maxHp?1:0):o.phase==='hatching'?Math.min(3,1+Math.floor(o.age/.28)):3,alpha=o.phase==='spent'?Math.max(0,1-(o.age-.85)/3.2):1;root.SpiderArt.effect(g,2,frame,o.x,o.y,o.width,alpha,0,true);root.SpiderArt.effect(g,2,frame,o.x,o.y,o.width,alpha);}
};
const Base=root.SlimeCombat;
const matriarchBuffRadius=270,matriarchSpeedBonus=1.25,matriarchDamageBonus=1.20;
class Combat extends Base{
 install(){super.install();if(!this.session.training)return;const select=[...document.querySelectorAll('main nav select')].find(s=>s.querySelector('[value="mixed"]'));if(!select)return;for(const[id,name]of [['spiders','Aranhas · espécies e elite'],['spider-swarm','Enxame de aranhas'],['spider-eggs','Ovos de aranha']])if(!select.querySelector('[value="'+id+'"]')){const o=document.createElement('option');o.value=id;o.textContent=name;select.append(o);}const selected=new URLSearchParams(location.search).get('encounter');if(['spiders','spider-swarm','spider-eggs'].includes(selected))select.value=selected;}
 reset(){super.reset();this.spiderEggThrows=[];this.spiderShots=[];this.spiderZones=[];this.spiderNests=[];this.spiderBroods=[];this.spiderBroodClock=0;this.spiderBindUntil=0;this.spiderMetrics={webs:0,roots:0,venom:0,nests:0,broodBorn:0,melee:0,hits:0,deferred:0};}
 async prepare(){await super.prepare();await root.SpiderArt.readyPromise;return this;}
 init(e){if(!spider(e))return super.init(e);e.family='spider-'+e.spiderVariant;e.inPlaceJump=false;e.jumping=false;e.jumpZ=0;e.jumpCooldown=Infinity;e.bodyInflation=1;e.action=null;e.actionLocked=true;e.shield=false;e.spiderPhase=0;e.spiderCast=null;e.spiderCooldown=.6+(e.id%5)*.2;e.spiderSpecial=e.slimeType==='spider-matriarch'?3.5:1.3+(e.id%4)*.3;e.spiderBirth=e.spiderBirth??0;e.spiderBroodTurn=0;return e;}
 mitigate(e,amount,source){if(!spider(e))return super.mitigate(e,amount,source);if(e.spiderVariant==='matriarch'&&!['poison','burn'].includes(source))return amount*(e.spiderCast?.kind==='brood'?1.15:.8);return amount;}
 onHit(e,origin,source){if(!spider(e))return super.onHit(e,origin,source);if(e.dead)e.spiderCast=null;else e.spiderAngry=2;}
 queueBrood(x,y,count,options={}){if(this.spiderBroods.reduce((n,b)=>n+b.left,0)>=64)return false;const pending=this.spiderBroods.reduce((n,b)=>n+b.left,0);this.spiderBroods.push({x,y,left:Math.min(count,64-pending),age:0,seed:this.spiderMetrics.broodBorn+this.spiderBroods.length*17,...options});return true;}
 birthBrood(dt){const s=this.session;for(const b of this.spiderBroods)b.age+=dt;this.spiderBroodClock-=dt;if(this.spiderBroodClock>0)return;this.spiderBroodClock=.09;let budget=2;for(const b of this.spiderBroods){while(b.left>0&&budget>0){if(s.enemies.filter(e=>!e.dead&&e.slimeType==='spiderling').length>=root.SpiderRules.maxSpiderlings||s.enemies.filter(e=>!e.dead).length>=80){this.spiderMetrics.deferred++;break;}let point=null;for(let i=0;i<24;i++){const a=(b.seed++*2.399963),r=36+(b.seed%5)*15,x=b.x+Math.cos(a)*r,y=b.y+Math.sin(a)*r;if(s.terrain.canStand(x,y,10)&&s.navigation.clear({x:b.x,y:b.y},{x,y},8)&&!s.enemies.some(e=>!e.dead&&Math.hypot(e.x-x,e.y-y)<e.radius+11)){point=[x,y];break;}}if(!point)break;const e=s.spawn(...point,{...profiles.spiderling,spiderBirth:.45,spiderOwner:b.owner});if(!e)break;b.left--;budget--;this.spiderMetrics.broodBorn++;}if(!budget)break;}this.spiderBroods=this.spiderBroods.filter(b=>b.left>0&&b.age<20);}
 matriarchNearby(e){
  return e.spiderVariant!=='matriarch'&&this.session.enemies.some(other=>!other.dead&&
   other.spiderVariant==='matriarch'&&Math.hypot(e.x-other.x,e.y-other.y)<=matriarchBuffRadius);
 }
 throwMatriarchEggs(e,p){
  const s=this.session,[vx,vy]=s.playerVelocity||[0,0],speed=Math.hypot(vx,vy);
  const facing=s.ctx.facing?.();
  const heading=speed>8?Math.atan2(vy,vx):typeof facing==='number'?facing+Math.PI/2:Math.atan2(p[1]-e.y,p[0]-e.x);
  const reserved=[...this.spiderNests.filter(n=>!n.dead),...this.spiderEggThrows.map(egg=>egg.to)];
  for(const [forward,side] of [[-125,-90],[-170,0],[-125,90],[145,0]]){
   if(reserved.length>=4)break;
   const ux=Math.cos(heading),uy=Math.sin(heading);
   for(const [back,offset] of [[0,0],[0,34],[0,-34],[40,0],[-32,0]]){
    const along=forward+Math.sign(forward)*back,across=side+offset;
    const x=p[0]+ux*along-uy*across,y=p[1]+uy*along+ux*across;
    if(!s.terrain.canStand(x,y,28)||!s.navigation.clear({x:p[0],y:p[1]},{x,y},12)||reserved.some(n=>Math.hypot(n.x-x,n.y-y)<67))continue;
    const to={x,y};
    this.spiderEggThrows.push({from:{x:e.x,y:e.y},to,owner:e.id,age:0,life:.62});
    reserved.push(to);
    break;
   }
  }
 }
 beginSpider(e,kind,duration,p){e.spiderCast={kind,age:0,duration,aiming:kind!=='brood',released:false,target:[...p],origin:{x:e.x,y:e.y}};}
 before(e,p,pace,dt){if(!spider(e))return super.before(e,p,pace,dt);e.actionLocked=true;e.spiderLocomoting=false;if(e.dead||pace<=0)return false;e.spiderBirth=Math.max(0,e.spiderBirth-dt);e.spiderCooldown=Math.max(0,e.spiderCooldown-dt);e.spiderSpecial=Math.max(0,e.spiderSpecial-dt);e.spiderAngry=Math.max(0,(e.spiderAngry||0)-dt);const dx=p[0]-e.x,dy=p[1]-e.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,type=e.slimeType;
 if(e.spiderCast)return false;
 e.spiderGoal=[...p];e.spiderSpeed=e.speed;
 if(type==='spider-hunter'){e.spiderSpeed=e.speed*(d>85&&((e.age+e.id*.41)%3.2<.9||e.spiderAngry>0)?2:1);}
 if(type==='spider-weaver'||type==='spider-widow'){const range=type==='spider-weaver'?235:195;if(d<range-45)e.spiderGoal=[p[0]-ux*range,p[1]-uy*range];else if(d<range+35)e.spiderGoal=[e.x-uy*45,e.y+ux*45];if(e.spiderSpecial<=0&&d>95&&d<390&&this.session.navigation.clear(e,{x:p[0],y:p[1]},5)){this.beginSpider(e,type==='spider-weaver'?'web':'venom',.58,p);e.spiderSpecial=type==='spider-weaver'?3.8:4.2;return false;}}
 if(type==='spider-matriarch'&&e.spiderSpecial<=0&&d<500){const kind=e.spiderBroodTurn++%2===0?'brood':'web-fan';this.beginSpider(e,kind,kind==='brood'?1.15:.7,p);e.spiderSpecial=kind==='brood'?8:5.5;return false;}
 const reach=type==='spiderling'?30:type==='spider-matriarch'?90:58;if(d<reach&&e.spiderCooldown<=0&&e.spiderBirth<=0&&this.session.navigation.clear(e,{x:p[0],y:p[1]},4)){this.beginSpider(e,'bite',.25,p);e.spiderCooldown=type==='spiderling'?1:1.2;this.spiderMetrics.melee++;return false;}
 if(this.matriarchNearby(e))e.spiderSpeed*=matriarchSpeedBonus;
 e.spiderLocomoting=true;return true;}
 launchSpider(e,a){const s=this.session;if(a.kind==='bite'){const p=s.ctx.bodyCenter();if(Math.hypot(p[0]-a.target[0],p[1]-a.target[1])<25&&s.navigation.clear(a.origin,{x:p[0],y:p[1]},4)&&this.hurt(e.biteDamage*(this.matriarchNearby(e)?matriarchDamageBonus:1),'spider',e.x,e.y,e.milestoneElite||e.slimeType))this.spiderMetrics.hits++;return;}
 if(a.kind==='brood'){this.throwMatriarchEggs(e,s.ctx.bodyCenter());return;}
 const wide=a.kind==='web-fan',kind=a.kind==='venom'?'venom':'web',dx=a.target[0]-e.x,dy=a.target[1]-e.y,base=Math.atan2(dy,dx),distance=Math.min(390,Math.hypot(dx,dy));if(this.spiderShots.length<24){
  const from=[e.x+Math.cos(base)*e.renderSize*.16,e.y+Math.sin(base)*e.renderSize*.16];
  const to=[e.x+Math.cos(base)*distance,e.y+Math.sin(base)*distance];
  this.spiderShots.push({kind,wide,from,to,age:0,life:Math.max(.35,distance/340)/(this.session.mode?.projectile??1),angle:base,owner:e.id});
 }this.spiderMetrics[kind==='web'?'webs':'venom']++;}
 after(e,dx,dy,dt){if(!spider(e))return super.after(e,dx,dy,dt);if(e.dead||dt<1e-7||e.freeze>0||e.stun>0||e.root>0||e.pushTime>0)return;if(e.spiderCast){const a=e.spiderCast;if(a.aiming){const desired=Math.atan2(a.target[1]-e.y,a.target[0]-e.x)-Math.PI/2,error=wrap(desired-e.angle),turn=clamp(error,-2.2*dt,2.2*dt);e.angle+=turn;e.spiderVisualAngle=e.angle;e.spiderPhase=(e.spiderPhase+Math.abs(turn)*e.renderSize*.18/64)%1;if(Math.abs(wrap(desired-e.angle))<.20)a.aiming=false;return;}a.age+=dt;const release=a.kind==='bite'?.085:a.duration*.54;if(!a.released&&a.age>=release){a.released=true;this.launchSpider(e,a);}if(a.age>=a.duration)e.spiderCast=null;}else if(e.spiderLocomoting){const forward=Math.max(0,dx*Math.cos(e.angle+Math.PI/2)+dy*Math.sin(e.angle+Math.PI/2)),stride=e.slimeType==='spiderling'?26:e.spiderVariant==='matriarch'?105:64;e.spiderPhase=(e.spiderPhase+forward/stride)%1;}e.spiderVisualAngle=e.angle;}
 update(dt){super.update(dt);const s=this.session,p=s.ctx.bodyCenter();this.birthBrood(dt);nests.step(this.spiderNests,dt,s);
  this.spiderEggThrows=this.spiderEggThrows.filter(egg=>{
   egg.age+=dt;
   if(egg.age<egg.life)return true;
   if(s.terrain.canStand(egg.to.x,egg.to.y,28)){
    this.spiderNests.push(nests.make(egg.to.x,egg.to.y,{owner:egg.owner,count:6,autoHatch:3.2}));
    this.spiderMetrics.nests++;
   }
   return false;
  });this.spiderNests=this.spiderNests.filter(n=>!n.dead||n.age<4.1);if(s.forest)s.forest.spiderDynamicNests=this.spiderNests;for(const shot of this.spiderShots){shot.age+=dt;const t=clamp(shot.age/shot.life,0,1),x=shot.from[0]+(shot.to[0]-shot.from[0])*t,y=shot.from[1]+(shot.to[1]-shot.from[1])*t;if(!s.navigation.clear({x:shot.from[0],y:shot.from[1]},{x,y},3)){shot.done=true;continue;}if(t>=1){shot.done=true;if(this.spiderZones.length<20)this.spiderZones.push({x,y,kind:shot.kind,age:0,life:shot.kind==='web'?root.SpiderRules.webLife:3.6,radius:shot.kind==='web'?(shot.wide?83:43):46,triggered:false,tick:0});}}this.spiderShots=this.spiderShots.filter(x=>!x.done);
 for(const z of this.spiderZones){z.age+=dt;z.tick=Math.max(0,z.tick-dt);if(Math.hypot(p[0]-z.x,p[1]-z.y)>=z.radius||s.ctx.dash.active)continue;if(z.kind==='web'&&!z.triggered){const f=s.forest;if(f?.control?.({player:true,x:p[0],y:p[1]},root.SpiderRules.webRoot,s)){z.triggered=true;this.spiderBindUntil=s.elapsed+root.SpiderRules.webRoot;this.spiderMetrics.roots++;}}else if(z.kind==='venom'&&z.tick<=0){this.hurt(5,'acid',z.x,z.y);z.tick=.85;}}this.spiderZones=this.spiderZones.filter(z=>z.age<z.life);}
 drawGround(g){super.drawGround(g);for(const z of this.spiderZones){const q=z.age/z.life,frame=z.age<.15?0:z.age<.4?1:q>.82?3:2,fade=Math.min(1,z.age/.15,(z.life-z.age)/.45),row=z.kind==='web'?0:1;root.SpiderArt.effect(g,row,frame,z.x,z.y,z.radius*2.7,fade,0,true);root.SpiderArt.effect(g,row,frame,z.x,z.y,z.radius*2.7,fade);}for(const n of [...(this.session.forest?.spiderEggs||[]),...this.spiderNests]){const camera=this.session.camera,view=this.session.viewport;if(camera&&view&&(n.x<camera.x-100||n.y<camera.y-100||n.x>camera.x+view.width+100||n.y>camera.y+view.height+100))continue;nests.draw(g,n);}}
 draw(g){super.draw(g);
  for(const egg of this.spiderEggThrows){
   const t=clamp(egg.age/egg.life,0,1);
   const x=egg.from.x+(egg.to.x-egg.from.x)*t,y=egg.from.y+(egg.to.y-egg.from.y)*t;
   root.SpiderArt.effect(g,2,0,x,y-Math.sin(t*Math.PI)*118,76,1);
  }
  for(const shot of this.spiderShots){const t=clamp(shot.age/shot.life,0,1),x=shot.from[0]+(shot.to[0]-shot.from[0])*t,y=shot.from[1]+(shot.to[1]-shot.from[1])*t,row=shot.kind==='web'?3:1;root.SpiderArt.effect(g,row,shot.kind==='web'?Math.floor(shot.age*14)%4:0,x,y,shot.kind==='web'?(shot.wide?68:35):30,1,shot.angle+Math.PI/2,true);root.SpiderArt.effect(g,row,shot.kind==='web'?Math.floor(shot.age*14)%4:0,x,y,shot.kind==='web'?(shot.wide?68:35):30,1,shot.angle+Math.PI/2);}const s=this.session;if(s.forest?.hazardRoot>0&&s.elapsed<this.spiderBindUntil){const p=s.ctx.bodyCenter();root.SpiderArt.effect(g,0,1,...p,66,.7);}}
 drawShadow(g,e){if(!spider(e))return super.drawShadow(g,e);root.SpiderArt.draw(g,e,true,this.session.forest?.light?.shadow);}
 drawEnemy(g,e){if(!spider(e))return super.drawEnemy(g,e);root.SpiderArt.draw(g,e);}
 showcase(kind){if(!['spiders','spider-swarm','spider-eggs'].includes(kind))return super.showcase(kind);const s=this.session,p=s.ctx.bodyCenter();s.enemies=[];this.reset();s.nextSpawn=Infinity;if(kind==='spider-swarm'){this.queueBrood(p[0]-330,p[1],24);return;}if(kind==='spider-eggs'){this.spiderNests.push(nests.make(p[0]+140,p[1],{count:8,trainingOnly:true}));s.forest.spiderDynamicNests=this.spiderNests;return;}for(const[type,dx,dy]of [['spider-hunter',-330,-100],['spider-weaver',340,-130],['spider-widow',-100,330],['spider-matriarch',240,320]])if(s.terrain.canStand(p[0]+dx,p[1]+dy,profiles[type].radius))s.spawn(p[0]+dx,p[1]+dy,{...profiles[type]});}
}
root.SlimeCombat=Combat;
const Nav=root.EnemyNavigation;
root.EnemyNavigation=class extends Nav{
 tryHop(e,p){return spider(e)?false:super.tryHop(e,p);}
 separate(){super.separate();if(!this.enemies.some(live))return;for(let pass=0;pass<2;pass++){this.hash();for(const e of this.enemies){if(!live(e))continue;for(const o of this.neighbours(e)){if(o.id<=e.id||!live(o))continue;let dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy);const gap=a=>a.slimeType==='spiderling'?15:a.radius*1.45,space=gap(e)+gap(o)+4;if(d>=space)continue;if(d<.001){dx=Math.cos(e.id*2.4);dy=Math.sin(e.id*2.4);d=1;}const can=a=>a.freeze<=0&&a.stun<=0&&a.root<=0,a=can(e),b=can(o),share=o.radius**2/(e.radius**2+o.radius**2),overlap=space-d;if(a){const move=Math.min(6,overlap*(b?share:1));this.terrain.move(e,dx/d*move,dy/d*move);}if(b){const move=Math.min(6,overlap*(a?1-share:1));this.terrain.move(o,-dx/d*move,-dy/d*move);}}}}}
 move(e,p,pace,dt){if(!spider(e))return super.move(e,p,pace,dt);if(pace<=0||dt<1e-7)return;const target=e.spiderGoal||p,direct={x:target[0],y:target[1]},point=Math.hypot(e.x-direct.x,e.y-direct.y)<600&&this.clear(e,direct,e.radius+2)?direct:this.waypoint(e,p);if(!point)return;let dx=point.x-e.x,dy=point.y-e.y,n=Math.hypot(dx,dy);if(n<3)return;dx/=n;dy/=n;for(const o of this.neighbours(e)){if(o===e||o.dead)continue;const ox=e.x-o.x,oy=e.y-o.y,d=Math.hypot(ox,oy)||1,space=e.radius+o.radius+8;if(d<space){dx+=ox/d*(space-d)/space*.5;dy+=oy/d*(space-d)/space*.5;}}const desired=Math.atan2(dy,dx)-Math.PI/2;if(!e.spiderSteered){e.angle=desired;e.spiderSteered=true;e.spiderYaw=0;e.spiderForward=0;}const error=wrap(desired-e.angle),rate=clamp(error*4,-2.8,2.8);e.spiderYaw=(e.spiderYaw||0)+clamp(rate-(e.spiderYaw||0),-8*dt,8*dt);e.angle+=e.spiderYaw*dt;const speed=e.spiderSpeed*pace*(this.terrain.scenery?.movementFactor?.(e.x,e.y)||1)*Math.max(.15,Math.cos(Math.min(Math.PI/2,Math.abs(error))));e.spiderForward=(e.spiderForward||0)+clamp(speed-(e.spiderForward||0),-550*dt,550*dt);const distance=Math.min(n,e.spiderForward*dt),mx=Math.cos(e.angle+Math.PI/2)*distance,my=Math.sin(e.angle+Math.PI/2)*distance;if(this.terrain.canStand(e.x+mx,e.y+my,e.radius)&&this.clear(e,{x:e.x+mx,y:e.y+my},e.radius))this.terrain.move(e,mx,my);else e.spiderForward=0;}
};
const Director=root.SurvivalDirector;
root.SurvivalDirector=class extends Director{
 cap(type){return type==='spiderling'?36:type==='spider-matriarch'?1:type.startsWith('spider-')?4:super.cap(type);}
 ambient(options={}){const type=options.slimeType||this.chooseType(),profile=profiles[type];if(!profile)return super.ambient({...options,slimeType:type});const s=this.session,c=s.camera,w=s.viewport.width,h=s.viewport.height;for(let i=0;i<64;i++){const margin=110+profile.renderSize*.5+s.random()*90,edge=this.arrivalEdge(),q=s.random();let x,y;if(edge===0){x=c.x+q*w;y=c.y-margin;}else if(edge===1){x=c.x+w+margin;y=c.y+q*h;}else if(edge===2){x=c.x+q*w;y=c.y+h+margin;}else{x=c.x-margin;y=c.y+q*h;}if(!this.safeArrival(x,y,profile.radius,profile.renderSize))continue;if(this.place(x,y,{...options,slimeType:type})){this.recordEdge(edge);return true;}}return false;}
 chooseType(){const s=this.session,t=s.elapsed,adults=s.enemies.filter(e=>live(e)&&e.slimeType!=='spiderling');if(t<180||adults.length>=12)return super.chooseType();const pool=['spider-hunter',...(t>=360?['spider-weaver','spiderling']:[]),...(t>=600?['spider-widow']:[])].filter(type=>s.enemies.filter(e=>!e.dead&&e.slimeType===type).length<this.cap(type));return pool.length&&s.random()<.15?pool[Math.floor(s.random()*pool.length)]:super.chooseType();}
 place(x,y,options={}){const type=options.slimeType||this.chooseType();if(type!=='spiderling')return super.place(x,y,{...options,slimeType:type});const s=this.session;if(!this.safeArrival(x,y,9,40)||s.enemies.filter(e=>!e.dead&&e.slimeType==='spiderling').length>=36||this.count()>=46)return null;const queued=s.slimeCombat.queueBrood(x,y,24);return queued?{queued:true}:null;}
};
})(window);
