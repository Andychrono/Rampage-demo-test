/* Shared ground routes, short obstacle hops, and crowd spacing. No per-enemy A*. */
(function(root){'use strict';
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
class EnemyNavigation{
 constructor(terrain){this.terrain=terrain;this.cell=32;this.cols=Math.ceil(terrain.width/32);this.rows=Math.ceil(terrain.height/32);this.open=new Uint8Array(this.cols*this.rows);this.distance=new Int32Array(this.open.length);this.queue=new Int32Array(this.open.length);this.reset();this.build();}
 reset(){this.clock=0;this.nextField=0;this.goal=-1;this.signature='';this.bins=new Map();this.fieldBuilds=0;}
 build(){for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)this.open[y*this.cols+x]=this.terrain.canStand((x+.5)*32,(y+.5)*32,33)?1:0;this.nextField=0;this.goal=-1;if(Number.isFinite(this.terrain.scenery.collisionRevision))this.signature=this.terrain.scenery.collisionRevision;}
 index(x,y){const cx=Math.floor(x/32),cy=Math.floor(y/32);return cx<0||cy<0||cx>=this.cols||cy>=this.rows?-1:cy*this.cols+cx;}
 nearest(x,y){let best=-1,score=Infinity;const cx=Math.floor(x/32),cy=Math.floor(y/32);for(let r=0;r<=4;r++){for(let yy=cy-r;yy<=cy+r;yy++)for(let xx=cx-r;xx<=cx+r;xx++){if(xx<0||yy<0||xx>=this.cols||yy>=this.rows)continue;const i=yy*this.cols+xx;if(!this.open[i])continue;const d=Math.hypot((xx+.5)*32-x,(yy+.5)*32-y);if(d<score){score=d;best=i;}}if(best>=0)return best;}return -1;}
 field(x,y){this.distance.fill(-1);const start=this.nearest(x,y);this.goal=start;if(start<0)return;let head=0,tail=1;this.queue[0]=start;this.distance[start]=0;while(head<tail){const i=this.queue[head++],cx=i%this.cols,cy=Math.floor(i/this.cols);for(const [dx,dy]of dirs){const xx=cx+dx,yy=cy+dy;if(xx<0||yy<0||xx>=this.cols||yy>=this.rows)continue;const j=yy*this.cols+xx;if(this.open[j]&&this.distance[j]<0){this.distance[j]=this.distance[i]+1;this.queue[tail++]=j;}}}this.fieldBuilds++;}
 begin(dt,target,enemies,view){this.view=view;this.clock+=dt;this.enemies=enemies;if(!enemies.length){this.bins.clear();return;}const signature=this.terrain.scenery.collisionRevision??this.terrain.scenery.props.filter(o=>o.kind==='breakable').map(o=>o.dead?1:0).join('');if(signature!==this.signature){this.signature=signature;this.build();}if(this.clock>=this.nextField&&(this.goal!==this.nearest(...target)||this.fieldBuilds===0)){this.field(...target);this.nextField=this.clock+.55;}this.enemies=enemies;this.hash();}
 hash(){this.bins.clear();for(const e of this.enemies){const k=Math.floor(e.x/96)+','+Math.floor(e.y/96);if(!this.bins.has(k))this.bins.set(k,[]);this.bins.get(k).push(e);}}
 neighbours(e){const result=[],cx=Math.floor(e.x/96),cy=Math.floor(e.y/96);for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++)result.push(...this.bins.get(x+','+y)||[]);return result;}
 clear(a,b,r=19){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/12));for(let i=1;i<=n;i++)if(!this.terrain.canStand(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r))return false;return true;}
 waypoint(e,target){const direct={x:target[0],y:target[1]};if(Math.hypot(e.x-direct.x,e.y-direct.y)<260&&this.clear(e,direct,e.radius))return direct;let i=this.index(e.x,e.y);if(i<0||this.distance[i]<0)i=this.nearest(e.x,e.y);if(i<0||this.distance[i]<0)return null;let point={x:(i%this.cols+.5)*32,y:(Math.floor(i/this.cols)+.5)*32};for(let step=0;step<6;step++){let next=i,best=this.distance[i];const cx=i%this.cols,cy=Math.floor(i/this.cols);for(const [dx,dy]of dirs){const xx=cx+dx,yy=cy+dy;if(xx<0||yy<0||xx>=this.cols||yy>=this.rows)continue;const j=yy*this.cols+xx;if(this.distance[j]>=0&&this.distance[j]<best){next=j;best=this.distance[j];}}if(next===i)break;const p={x:(next%this.cols+.5)*32,y:(Math.floor(next/this.cols)+.5)*32};if(!this.clear(e,p,e.radius))break;point=p;i=next;}return point;}
 heavyWaypoint(e,target){
  const point=this.waypoint(e,target);
  if(point&&Math.hypot(point.x-e.x,point.y-e.y)>14&&this.clear(e,point,e.radius))return point;
  const heading=Math.atan2(target[1]-e.y,target[0]-e.x);
  let best=null,score=Infinity;
  for(const angle of [0,.55,-.55,1,-1,1.55,-1.55,2.2,-2.2,Math.PI]){
   const x=e.x+Math.cos(heading+angle)*72,y=e.y+Math.sin(heading+angle)*72;
   if(!this.clear(e,{x,y},e.radius+1))continue;
   const field=this.distance[this.index(x,y)];
   const cost=(field>=0?field*32:Math.hypot(x-target[0],y-target[1])+300)+Math.abs(angle)*14;
   if(cost<score){best={x,y};score=cost;}
  }
  return best;
 }
 tryHop(e,target){if(e.jumpCooldown>0||e.jumping)return false;const dx=target[0]-e.x,dy=target[1]-e.y,d=Math.hypot(dx,dy);if(d<80)return false;const ux=dx/d,uy=dy/d,f=this.terrain.scenery;let crossed=false;for(let s=12;s<=Math.min(220,d-30);s+=6){const x=e.x+ux*s,y=e.y+uy*s;if(this.terrain.boundaryClearance(x,y)<e.radius)return false;const obstacles=f.nearby(x,y,180).filter(o=>o.solid&&!o.dead&&f.obstacleDistance(o,x,y)<e.radius+2);if(obstacles.some(o=>o.kind!=='prop'||![8,9].includes(o.variant)))return false;if(obstacles.length)crossed=true;else if(crossed&&s>50&&this.terrain.canStand(x,y,e.radius+5)){if(this.neighbours({x,y}).some(o=>o!==e&&Math.hypot(o.x-x,o.y-y)<(e.renderSize||58)*.43+(o.renderSize||58)*.43+4))return false;e.hop={from:{x:e.x,y:e.y},to:{x,y}};e.jumping=true;e.jumpTimer=0;e.jumpDuration=e.hopDuration||.88;e.jumpZ=0;return true;}}return false;}
 move(e,target,pace,dt){if(pace<=0)return;const dx=target[0]-e.x,dy=target[1]-e.y,d=Math.hypot(dx,dy)||1;e.jumpCooldown-=dt;
  const rushing=e.behaviour==='rush';if(rushing){e.rushAge=(e.rushAge||0)+dt;if(e.rushAge>e.rushLife){const v=this.view,c=v?.camera,out=v&&(e.x<c.x-90||e.y<c.y-90||e.x>c.x+v.viewport.width+90||e.y>c.y+v.viewport.height+90);if(out){e.dead=true;e.death=0;return;}e.behaviour='chase';e.speed=root.SlimeProfiles.mini.speed;e.navPoint=null;}target=[e.x+e.rushX*400,e.y+e.rushY*400];}

  if(e.hop){e.jumpTimer=Math.min(e.jumpDuration,e.jumpTimer+dt*pace);const t=e.jumpTimer/e.jumpDuration;e.x=e.hop.from.x+(e.hop.to.x-e.hop.from.x)*t;e.y=e.hop.from.y+(e.hop.to.y-e.hop.from.y)*t;e.jumpZ=Math.sin(t*Math.PI);e.angle=Math.atan2(e.hop.to.y-e.hop.from.y,e.hop.to.x-e.hop.from.x)-Math.PI/2;if(t>=1){e.hop=null;e.jumping=false;e.jumpZ=0;e.jumpCooldown=(e.jumpRest||4)+(e.id%7)/7*(e.jumpSpread||2.5);}return;}
  if(!e.inPlaceJump&&this.tryHop(e,target))return;
  if(e.inPlaceJump&&e.jumping){e.jumpTimer=Math.min(e.jumpDuration,e.jumpTimer+dt*pace);e.jumpZ=SlimePresentation.height(e.jumpTimer/e.jumpDuration);if(e.jumpTimer>=e.jumpDuration){e.jumping=false;e.jumpZ=0;e.jumpCooldown=(e.jumpRest||4)+(e.id%7)/7*(e.jumpSpread||2.5);}return;}
  if(e.jumping){e.jumpTimer+=dt*pace;e.jumpZ=Math.sin(clamp(e.jumpTimer/e.jumpDuration,0,1)*Math.PI);if(e.jumpTimer>=e.jumpDuration){e.jumping=false;e.jumpZ=0;e.jumpCooldown=(e.jumpRest||4)+(e.id%7)/7*(e.jumpSpread||2.5);}}
  else if(e.jumpCooldown<=0&&d>70&&d<460){e.jumping=true;e.jumpTimer=0;e.jumpDuration=e.hopDuration||.88;if(e.inPlaceJump)return;}
  if((!e.navPoint&&e.radius<42)||this.clock>=(e.navAt||0)||e.navPoint&&Math.hypot(e.navPoint.x-e.x,e.navPoint.y-e.y)<12){if(rushing){let best=null,bestScore=-Infinity;const a=Math.atan2(e.rushY,e.rushX);for(const turn of [0,.4,-.4,.8,-.8,1.25,-1.25]){const q={x:e.x+Math.cos(a+turn)*90,y:e.y+Math.sin(a+turn)*90},score=1-Math.abs(turn);if(score>bestScore&&this.clear(e,q,e.radius)){best=q;bestScore=score;}}e.navPoint=best;}else e.navPoint=e.radius>=42?this.heavyWaypoint(e,target):this.waypoint(e,target);e.navAt=this.clock+(e.radius>=42?.55:.22+(e.id%5)*.015);}
  const p=e.navPoint;if(!p)return;
  if(e.radius>=42){
   const dx=p.x-e.x,dy=p.y-e.y,distance=Math.hypot(dx,dy);
   const travel=Math.min(distance,(e.speed??68)*(e.moveSpeedFactor||1)*pace*dt);
   if(d<=e.radius+17||travel<.01)return;
   const x=e.x,y=e.y;
   this.terrain.move(e,dx/distance*travel,dy/distance*travel);
   const mx=e.x-x,my=e.y-y;
   if(Math.hypot(mx,my)>.1){
    const angle=Math.atan2(my,mx)-Math.PI/2;
    const turn=Math.atan2(Math.sin(angle-e.angle),Math.cos(angle-e.angle));
    e.angle+=clamp(turn,-3*dt,3*dt);
   }
   return;
  }
  const vx=p.x-e.x,vy=p.y-e.y,n=Math.hypot(vx,vy)||1,spacing=(e.renderSize||58)*.43;
  let sx=0,sy=0;
  for(const other of this.neighbours(e)){
   if(other===e||other.dead)continue;
   let ox=e.x-other.x,oy=e.y-other.y;
   const squared=ox*ox+oy*oy,gap=spacing+(other.renderSize||58)*.43+12;
   if(squared>=gap*gap)continue;
   let length=Math.sqrt(squared);
   if(length<.001){ox=Math.cos(e.id*2.4);oy=Math.sin(e.id*2.4);length=1;}
   const force=(gap-length)*2/length;
   sx+=ox*force;sy+=oy*force;
  }
  const speed=d>e.radius+17?(e.speed??68)*(e.moveSpeedFactor||1)*(e.jumping?1:(this.terrain.scenery?.movementFactor?.(e.x,e.y)||1))*(e.jumping?(e.hopBoost||1.6):1)*pace:0;e.angle=Math.atan2(vy,vx)-Math.PI/2;this.terrain.move(e,(vx/n*speed+sx*pace)*dt,(vy/n*speed+sy*pace)*dt);
 }
 separate(){
  for(let pass=0;pass<2;pass++){
   this.hash();
   for(const e of this.enemies){
    if(e.dead||e.hop)continue;
    const spacing=(e.renderSize||58)*.43;
    for(const o of this.neighbours(e)){
     if(o.id<=e.id||o.dead||o.hop)continue;
     let dx=e.x-o.x,dy=e.y-o.y;
     const squared=dx*dx+dy*dy,gap=spacing+(o.renderSize||58)*.43+4;
     if(squared>=gap*gap)continue;
     const a=e.radius<42&&e.stun<=0&&e.freeze<=0&&e.root<=0&&!e.jumping&&!e.actionLocked;
     const b=o.radius<42&&o.stun<=0&&o.freeze<=0&&o.root<=0&&!o.jumping&&!o.actionLocked;
     if(!a&&!b)continue;
     let distance=Math.sqrt(squared);
     if(distance<.001){dx=Math.cos(e.id*2.4);dy=Math.sin(e.id*2.4);distance=1;}
     const move=Math.min(8,(gap-distance)*(a&&b?.5:1))/distance;
     if(a)this.terrain.move(e,dx*move,dy*move);
     if(b)this.terrain.move(o,-dx*move,-dy*move);
    }
   }
  }
 }
}
root.EnemyNavigation=EnemyNavigation;
})(window);
