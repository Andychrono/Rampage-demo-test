/* Finite crossing flocks. Captured headings, scenery overflight, no homing or ground shoves. */
(function(root){'use strict';const bat=e=>e.enemyKind==='bat',alive=e=>bat(e)&&!e.dead,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const profile=root.BatProfile={enemyKind:'bat',slimeType:'bat',family:'bat',renderSize:84,radius:11,hp:14,maxHp:14,speed:278,touchDamage:0,biteDamage:8,xp:3,knockbackMult:1,behaviour:'rush'};Object.assign(root.SlimeProfiles,{bat:profile});
root.BatRules={version:98,flockSize:18,maxAlive:24,maxTotal:80,firstPass:240,minCooldown:70,maxCooldown:95};
const flight=root.BatFlight={clear(terrain,x,y){
 return x>=-200&&y>=-200&&x<=terrain.width+200&&y<=terrain.height+200;
}};
const Base=root.SlimeCombat;
class Combat extends Base{
 reset(){super.reset();this.batMetrics={spawned:0,passes:0,contacts:0,retired:0,blocked:0};}
 async prepare(){await super.prepare();await root.BatArt.readyPromise;return this;}
 init(e){if(!bat(e))return super.init(e);e.action=null;e.actionLocked=true;e.inPlaceJump=false;e.jumping=true;e.jumpZ=.6;e.jumpCooldown=Infinity;e.batPhase=(e.id*.381966)%1;e.batLift=42;e.batFlightAge=0;e.batStruck=false;e.batBlocked=0;e.batVisible=false;const d=e.batDir||[0,1],n=Math.hypot(...d)||1;e.batDir=[d[0]/n,d[1]/n];e.angle=Math.atan2(d[1],d[0])-Math.PI/2;e.shield=false;e.bodyInflation=1;this.batMetrics.spawned++;return e;}
 mitigate(e,amount,source){return bat(e)?amount:super.mitigate(e,amount,source);}
 onHit(e,origin,source){if(!bat(e))return super.onHit(e,origin,source);}
 before(e,p,pace,dt){if(!bat(e))return super.before(e,p,pace,dt);e.actionLocked=true;e.jumping=true;e.jumpZ=.6;if(e.dead||pace<=0)return false;e.batFlightAge+=dt;const s=this.session,c=s.camera,v=s.viewport,out=e.x<c.x-160||e.y<c.y-160||e.x>c.x+v.width+160||e.y>c.y+v.height+160,visible=e.x>=c.x-50&&e.y>=c.y-50&&e.x<=c.x+v.width+50&&e.y<=c.y+v.height+50;e.batVisible||=visible;if(e.batFlightAge>1&&(e.batVisible&&out||e.batBlocked>1&&out)){e.dead=true;e.death=0;e.retired=true;this.batMetrics.retired++;return false;}return true;}
 after(e,dx,dy,dt){if(!bat(e))return super.after(e,dx,dy,dt);if(e.dead||dt<1e-7||e.freeze>0||e.stun>0||e.root>0||e.pushTime>0)return;e.batPhase=(e.batPhase+dt*3.2)%1;e.batLift=42+Math.sin(e.batPhase*Math.PI*2)*1.5;if(e.batStruck)return;const p=this.session.ctx.bodyCenter(),ax=e.x-dx,ay=e.y-dy,vx=dx,vy=dy,length=vx*vx+vy*vy,t=length?clamp(((p[0]-ax)*vx+(p[1]-ay)*vy)/length,0,1):0,near=Math.hypot(ax+vx*t-p[0],ay+vy*t-p[1]);if(near<e.radius+17){e.batStruck=true;if(this.hurt(e.biteDamage,'bat',e.x,e.y))this.batMetrics.contacts++;}}
 drawShadow(g,e){if(!bat(e))return super.drawShadow(g,e);root.BatArt.draw(g,e,true,this.session.forest?.light?.shadow);}
 drawEnemy(g,e){if(!bat(e))return super.drawEnemy(g,e);root.BatArt.draw(g,e);}
 install(){super.install();if(!this.session.training)return;const select=[...document.querySelectorAll('main nav select')].find(s=>s.querySelector('[value="mixed"]'));if(!select)return;for(const[id,name]of [['bats','Bando de morcegos'],['bat-flight','Morcego · voo individual']]){const o=document.createElement('option');o.value=id;o.textContent=name;select.append(o);}const current=new URLSearchParams(location.search).get('encounter');if(['bats','bat-flight'].includes(current))select.value=current;}
 showcase(kind){if(!['bats','bat-flight'].includes(kind))return super.showcase(kind);const s=this.session,p=s.ctx.bodyCenter();s.enemies=[];this.reset();s.director.batPending=null;s.nextSpawn=Infinity;if(kind==='bats')s.director.beginBatPass({force:true});else s.spawn(p[0]-340,p[1],{...profile,batDir:[1,0]});}
}
root.SlimeCombat=Combat;
const Nav=root.EnemyNavigation;
root.EnemyNavigation=class extends Nav{
 neighbours(e){const list=super.neighbours(e);return bat(e)?list.filter(bat):list.filter(o=>!bat(o));}
 tryHop(e,p){return bat(e)?false:super.tryHop(e,p);}
 move(e,p,pace,dt){
  if(!bat(e))return super.move(e,p,pace,dt);
  if(pace<=0)return;
  const travel=e.speed*pace*dt,x=e.x+e.batDir[0]*travel,y=e.y+e.batDir[1]*travel;
  if(flight.clear(this.terrain,x,y)){e.x=x;e.y=y;e.batBlocked=0;}
  else e.batBlocked+=dt;
 }
 separate(){const all=this.enemies;this.enemies=all.filter(e=>!bat(e));try{super.separate();}finally{this.enemies=all;this.hash();}for(const e of all){if(!alive(e))continue;for(const o of this.neighbours(e)){if(!alive(o)||o.id<=e.id)continue;let dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy);if(d>=25)continue;if(d<.001){dx=Math.cos(e.id);dy=Math.sin(e.id);d=1;}const move=Math.min(2,(25-d)*.5),can=a=>a.freeze<=0&&a.stun<=0&&a.root<=0;if(can(e)&&flight.clear(this.terrain,e.x+dx/d*move,e.y+dy/d*move,e.radius)){e.x+=dx/d*move;e.y+=dy/d*move;}if(can(o)&&flight.clear(this.terrain,o.x-dx/d*move,o.y-dy/d*move,o.radius)){o.x-=dx/d*move;o.y-=dy/d*move;}}}}
};
const Director=root.SurvivalDirector;
root.SurvivalDirector=class extends Director{
 reset(){super.reset();this.batPending=null;this.nextBatPass=240;this.batSerial=0;this.batHistory=[];}
 beginBatPass({force=false,side:given}={}){const s=this.session,p=s.ctx.bodyCenter(),v=s.viewport,c=s.camera;if(this.batPending||s.enemies.filter(alive).length>6||s.enemies.filter(e=>!e.dead).length+18>80)return false;const first=Math.floor(s.random()*4),sides=given!==undefined?[given]:[0,1,2,3].map(i=>(first+i)%4);for(const side of sides){const dir=side===0?[1,0]:side===1?[-1,0]:side===2?[0,1]:[0,-1],u=dir,normal=[-u[1],u[0]],center=side===0?[c.x-145,p[1]]:side===1?[c.x+v.width+145,p[1]]:side===2?[p[0],c.y-145]:[p[0],c.y+v.height+145],queue=[];for(let row=0;row<3;row++)for(let lane=0;lane<6;lane++){const spread=(lane-2.5)*70+Math.sin((lane+row*6)*2.1)*8,back=row*82+Math.abs(lane-2.5)*15,x=center[0]+normal[0]*spread-u[0]*back,y=center[1]+normal[1]*spread-u[1]*back;if(!flight.clear(s.terrain,x,y))continue;queue.push({x,y,at:s.elapsed+row*.22+lane*.025,options:{...profile,speed:270+(lane%3)*8,batDir:[...dir],batGroup:this.batSerial+1}});}if(queue.length<8)continue;const record={id:++this.batSerial,at:s.elapsed,side,planned:queue.length,spawned:0,cancelled:false};this.batPending={queue,record,startHit:this.lastHit};this.batHistory.push(record);if(this.batHistory.length>64)this.batHistory.shift();s.slimeCombat.batMetrics.passes++;this.nextBatPass=s.elapsed+70+s.random()*25;return true;}return false;}
 update(){const s=this.session;if(s.devManualSpawns){super.update();return;}if(this.batPending&&!s.training)this.nextEvent=Math.max(this.nextEvent,s.elapsed+.6);super.update();if(s.active===false||s.exploration&&!this.batPending)return;if(this.batPending){const q=this.batPending;if(!s.training&&(this.lastHit>q.startHit||s.hp/s.run.stats().maxHp<.55)){q.record.cancelled=true;this.batPending=null;return;}while(q.queue.length&&q.queue[0].at<=s.elapsed){const item=q.queue[0];if(s.enemies.filter(alive).length>=24||s.enemies.filter(e=>!e.dead).length>=80)break;q.queue.shift();if(flight.clear(s.terrain,item.x,item.y,profile.radius)&&s.spawn(item.x,item.y,item.options))q.record.spawned++;}if(!q.queue.length)this.batPending=null;return;}if(s.training||s.exploration||s.elapsed<this.nextBatPass||this.pending)return;const state=this.state;if(state?.comfortable&&state.comfortableFor>=10)this.beginBatPass();else this.nextBatPass=s.elapsed+3;}
};
})(window);
