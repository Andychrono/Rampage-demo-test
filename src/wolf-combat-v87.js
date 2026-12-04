/* Three grounded quadrupeds: actual gait frames, finite bites and local interception. */
(function(root){'use strict';const BaseCombat=root.SlimeCombat,BaseNav=root.EnemyNavigation;
const profiles={
 'wolf-gray':{enemyKind:'wolf',wolfVariant:'gray',family:'wolf-gray',slimeType:'wolf-gray',renderSize:132,radius:19,hp:64,maxHp:64,speed:158,walkSpeed:78,touchDamage:0,biteDamage:12,xp:16,knockbackMult:.9,windup:.34,recovery:.8},
 'wolf-white':{enemyKind:'wolf',wolfVariant:'white',family:'wolf-white',slimeType:'wolf-white',renderSize:148,radius:23,hp:110,maxHp:110,speed:170,walkSpeed:70,touchDamage:0,biteDamage:19,xp:26,knockbackMult:.55,windup:.42,recovery:1},
 'wolf-black':{enemyKind:'wolf',wolfVariant:'black',family:'wolf-black',slimeType:'wolf-black',renderSize:126,radius:17,hp:48,maxHp:48,speed:210,walkSpeed:95,touchDamage:0,biteDamage:10,xp:18,knockbackMult:1.1,windup:.24,recovery:.9}
};root.WolfProfiles=profiles;Object.assign(root.SlimeProfiles,profiles);
const wolf=e=>e.enemyKind==='wolf',gap=e=>wolf(e)?e.radius*1.15:(e.renderSize||58)*.43;
class Navigation extends BaseNav{
 tryHop(e,p){return wolf(e)?false:super.tryHop(e,p);}
 move(e,p,pace,dt){if(!wolf(e))return super.move(e,p,pace,dt);if(pace<=0)return;const target=e.wolfGoal||p,direct={x:target[0],y:target[1]};let point;
  if(Math.hypot(e.x-direct.x,e.y-direct.y)<500&&this.clear(e,direct,e.radius+2))point=direct;else point=this.waypoint(e,p);if(!point)return;
  let dx=point.x-e.x,dy=point.y-e.y,n=Math.hypot(dx,dy);if(n<4)return;dx/=n;dy/=n;let sx=0,sy=0;
  for(const other of this.neighbours(e)){if(other===e||other.dead)continue;const ox=e.x-other.x,oy=e.y-other.y,d=Math.hypot(ox,oy)||1,space=gap(e)+gap(other)+12;if(d<space){sx+=ox/d*(space-d)*2;sy+=oy/d*(space-d)*2;}}
  const speed=e.wolfSpeed*(this.terrain.scenery?.movementFactor?.(e.x,e.y)||1)*pace;this.face(e,[e.x+dx*80,e.y+dy*80],dt);this.terrain.move(e,(dx*speed+sx*pace)*dt,(dy*speed+sy*pace)*dt);
 }
 separate(){if(!this.enemies.some(wolf))return super.separate();for(let pass=0;pass<2;pass++){this.hash();for(const e of this.enemies){if(e.dead||e.hop)continue;for(const o of this.neighbours(e)){if(o.id<=e.id||o.dead||o.hop)continue;let dx=e.x-o.x,dy=e.y-o.y,n=Math.hypot(dx,dy),space=gap(e)+gap(o)+4;if(n>=space)continue;if(n<.001){dx=Math.cos(e.id*2.4);dy=Math.sin(e.id*2.4);n=1;}const can=a=>a.stun<=0&&a.freeze<=0&&a.root<=0&&!a.jumping&&(wolf(a)?!a.action:!a.actionLocked),a=can(e),b=can(o),share=a&&b?.5:1,move=Math.min(8,(space-n)*share);if(a)this.terrain.move(e,dx/n*move,dy/n*move);if(b)this.terrain.move(o,-dx/n*move,-dy/n*move);}}}}
}
class Combat extends BaseCombat{
 reset(){super.reset();this.wolfMotion=null;this.wolfVelocity=[0,0];this.wolfMetrics={bites:0,hits:0,misses:0};}
 async prepare(){await super.prepare();await root.WolfArt.readyPromise;return this;}
 init(e){if(!wolf(e))return super.init(e);e.family='wolf-'+e.wolfVariant;e.inPlaceJump=false;e.jumping=false;e.jumpZ=0;e.jumpCooldown=Infinity;e.wolfPhase=0;e.wolfMode='idle';e.wolfCooldown=1.2+(e.id%5)*.17;e.shield=false;e.evadeCooldown=0;e.action=null;e.actionLocked=true;e.bodyInflation=1;return e;}
 advanceAuras(dt){super.advanceAuras(dt);for(const e of this.session.enemies)if(wolf(e)){e.rageTime=0;e.rallyTime=0;e.moveSpeedFactor=1;}}
 mitigate(e,amount,source){if(!wolf(e))return super.mitigate(e,amount,source);return amount*(e.wolfVariant==='white'&&!['poison','burn'].includes(source)?.8:1);}
 beginWolf(e,kind,duration,extra={}){e.action={kind,age:0,duration,...extra};e.actionLocked=true;e.wolfMode='bite';}
 before(e,p,pace,dt){if(!wolf(e))return super.before(e,p,pace,dt);if(e.dead||pace<=0)return false;const s=this.session;
  if(!this.wolfMotion||s.elapsed-this.wolfMotion.time>.12){if(this.wolfMotion){const d=s.elapsed-this.wolfMotion.time;this.wolfVelocity=[0,1].map(i=>Math.max(-240,Math.min(240,(p[i]-this.wolfMotion.p[i])/d))*.55+this.wolfVelocity[i]*.45);}this.wolfMotion={time:s.elapsed,p:[...p]};}
  e.wolfCooldown=Math.max(0,e.wolfCooldown-dt);const a=e.action;
  if(a){a.age+=dt;e.wolfMode='bite';
   if(a.kind==='wolf-prep'&&a.age>=a.duration){this.beginWolf(e,'wolf-bite',.2,{dx:a.dx,dy:a.dy,hit:false});this.wolfMetrics.bites++;return false;}
   if(a.kind==='wolf-bite'){
    s.terrain.move(e,a.dx*155*dt*pace,a.dy*155*dt*pace);
    if(!a.hit&&a.age>=.08){a.hit=true;const mx=e.x+a.dx*e.renderSize*.31,my=e.y+a.dy*e.renderSize*.31;if(Math.hypot(mx-p[0],my-p[1])<32&&s.navigation.clear(e,{x:p[0],y:p[1]},3)){if(this.hurt(e.biteDamage,'wolf-bite',e.x,e.y))this.wolfMetrics.hits++;else this.wolfMetrics.misses++;}else this.wolfMetrics.misses++;}
    if(a.age>=a.duration){this.beginWolf(e,'wolf-recover',e.recovery,{dx:a.dx,dy:a.dy});return false;}
   }else if(a.kind==='wolf-recover'){
    if(e.wolfVariant!=='white')s.terrain.move(e,-a.dx*30*dt,-a.dy*30*dt);
    if(a.age>=a.duration){e.action=null;e.wolfCooldown=1+(e.id%3)*.15;e.wolfMode='idle';}
   }return false;
  }
  const dx=p[0]-e.x,dy=p[1]-e.y,d=Math.hypot(dx,dy),ux=dx/(d||1),uy=dy/(d||1);
  if(d<(e.wolfVariant==='white'?94:86)&&e.wolfCooldown<=0&&s.navigation.clear(e,{x:p[0],y:p[1]},4)){
   e.angle=Math.atan2(dy,dx)-Math.PI/2;this.beginWolf(e,'wolf-prep',e.windup,{dx:ux,dy:uy});return false;
  }
  const side=e.id%2?1:-1,cycle=(e.age+e.id*.63)%(e.wolfVariant==='black'?4:4.8),commit=e.wolfCooldown<=0&&cycle<2.5,offset=e.wolfVariant==='white'||commit?0:e.wolfVariant==='black'?145:90;
  const lead=e.wolfVariant==='black'?.4:e.wolfVariant==='gray'?.18:0;
  e.wolfGoal=[p[0]-uy*offset*side+this.wolfVelocity[0]*lead,p[1]+ux*offset*side+this.wolfVelocity[1]*lead];
  const running=(d>200||commit)&&cycle<2.8;e.wolfMode=running?'run':'walk';e.wolfSpeed=running?e.speed:e.walkSpeed;return true;
 }
 after(e,dx,dy,dt){if(!wolf(e))return super.after(e,dx,dy,dt);if(e.freeze>0||e.stun>0||e.root>0)return;const d=Math.hypot(dx,dy);if(!e.action){if(d<.02)e.wolfMode='idle';else e.wolfPhase=(e.wolfPhase+d/(e.wolfMode==='run'?88:52))%1;}}
 drawEnemy(g,e){if(!wolf(e))return super.drawEnemy(g,e);root.WolfArt.draw(g,e);}
 drawShadow(g,e){if(!wolf(e))return super.drawShadow(g,e);root.WolfArt.draw(g,e,true,this.session.forest?.light||this.session.atmosphere?.state(this.session));}
 showcase(kind){if(kind!=='wolves')return super.showcase(kind);const s=this.session,p=s.ctx.bodyCenter();s.enemies=[];this.reset();s.nextSpawn=Infinity;
  for(const [i,type]of Object.keys(profiles).entries())for(let trial=0;trial<20;trial++){const a=i*Math.PI*2/3+trial*.13,x=p[0]+Math.cos(a)*(340+trial*12),y=p[1]+Math.sin(a)*(340+trial*12);if(s.terrain.canStand(x,y,28)){s.spawn(x,y,{...profiles[type]});break;}}
 }
 install(){super.install();const select=[...document.querySelectorAll('main nav select')].find(s=>s.querySelector('[value="mixed"]'));if(select&&!select.querySelector('[value="wolves"]')){const o=document.createElement('option');o.value='wolves';o.textContent='Lobos · três versões';select.append(o);if(new URLSearchParams(location.search).get('encounter')==='wolves')select.value='wolves';const button=select.parentElement.nextElementSibling;if(button?.tagName==='BUTTON')button.textContent='Testar encontro';}}
}
root.EnemyNavigation=Navigation;root.SlimeCombat=Combat;
const BaseDirector=root.SurvivalDirector;
class Director extends BaseDirector{
 cap(type){return type==='wolf-gray'?3:type==='wolf-black'?2:type==='wolf-white'?1:super.cap(type);}
 chooseType(){const s=this.session,t=s.elapsed;if(t<240)return super.chooseType();const wolves=s.enemies.filter(e=>!e.dead&&wolf(e));if(wolves.length>=6)return super.chooseType();const types=['wolf-gray',...(t>=480?['wolf-black']:[]),...(t>=720?['wolf-white']:[])].filter(type=>wolves.filter(e=>e.slimeType===type).length<this.cap(type));return types.length&&s.random()<.18?types[Math.floor(s.random()*types.length)]:super.chooseType();}
}
root.SurvivalDirector=Director;
})(window);
