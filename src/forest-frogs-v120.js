/* Quiet fauna shares the enemy family's appearance; it is not a combat target.
   Witch dialogue, quest acceptance and permanent unlocks remain a later step. */
(function(root){'use strict';const Base=root.ForestScene,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
root.ForestScene=class extends Base{
 async prepare(){await super.prepare();await(root.WitchFrogStar?.readyPromise||root.FrogArt.readyPromise);this.frogSitesReady=true;this.resetFrogs();return this;}
 reset(){super.reset();if(this.frogSitesReady)this.resetFrogs();}
 resetFrogs(){
  this.ambientFrogs=[];
  const site={x:1750,y:3190};
  const clear=({x,y})=>this.terrain.canStand(x,y,15)&&this.obstacleClearance(x,y)>=15;
  const cover=(this.trees||[]).map(tree=>({x:tree.x,y:tree.crownY}))
   .filter(point=>Math.hypot(point.x-site.x,point.y-site.y)<230)
   .sort((a,b)=>Math.hypot(a.x-site.x,a.y-site.y)-Math.hypot(b.x-site.x,b.y-site.y));
  let found=cover.find(clear);
  for(let r=0;r<=150&&!found;r+=20)for(let j=0;j<16;j++){
   const point={x:site.x+Math.cos(j*Math.PI/8)*r,y:site.y+Math.sin(j*Math.PI/8)*r};
   if(clear(point)){found=point;break;}
  }
  if(found)this.ambientFrogs.push({...found,id:'ambient-frog-0',renderSize:34,radius:10,frogSkin:'green',angle:0,age:0,wait:1,state:'rest',frogDistance:0,jumpZ:0,seed:9023});
 }
 frogRandom(e){e.seed=(Math.imul(e.seed,1664525)+1013904223)>>>0;return e.seed/4294967296;}
 stepAmbientFrog(e,dt,s){e.age+=dt;const p=s.ctx.bodyCenter(),near=Math.hypot(e.x-p[0],e.y-p[1])<95;
  if(e.state==='hop'){e.hopAge+=dt;const t=clamp(e.hopAge/.74,0,1),u=clamp((t-.12)/.76,0,1),travel=u*u*(3-2*u);e.x=e.from.x+(e.goal.x-e.from.x)*travel;e.y=e.from.y+(e.goal.y-e.from.y)*travel;e.jumpZ=Math.sin(u*Math.PI);e.frogFrame=8+Math.min(7,Math.floor(t*8));if(t>=1){e.jumpZ=0;e.state='rest';e.wait=.7+this.frogRandom(e)*1.7;e.frogFrame=0;}return;}
  if(!e.goal||e.state==='rest'){e.wait-=dt;if(e.wait>0&&!near)return;e.goal=null;for(let attempt=0;attempt<16;attempt++){const angle=near?Math.atan2(e.y-p[1],e.x-p[0])+(this.frogRandom(e)-.5)*1.2:this.frogRandom(e)*Math.PI*2,r=near?90:55+this.frogRandom(e)*70,goal={x:e.x+Math.cos(angle)*r,y:e.y+Math.sin(angle)*r};if(s.terrain.canStand(goal.x,goal.y,15)&&s.navigation.clear(e,goal,13)){e.goal=goal;break;}}if(!e.goal){e.wait=.7;return;}e.state='crawl';e.crawlFor=near?.05:.65+this.frogRandom(e)*.5;}
  const dx=e.goal.x-e.x,dy=e.goal.y-e.y,d=Math.hypot(dx,dy),desired=Math.atan2(dy,dx)-Math.PI/2,error=wrap(desired-e.angle);e.angle+=clamp(error,-3*dt,3*dt);if(Math.abs(error)>.3)return;
  e.crawlFor-=dt;if(e.crawlFor<=0&&d>20){e.state='hop';e.hopAge=0;e.from={x:e.x,y:e.y};return;}
  if(d<10){e.state='rest';e.goal=null;e.wait=1;e.frogFrame=0;return;}const travel=Math.min(d,24*dt),ox=e.x,oy=e.y;s.terrain.move(e,dx/d*travel,dy/d*travel);e.frogDistance+=Math.hypot(e.x-ox,e.y-oy);e.frogFrame=Math.floor(e.frogDistance/24*8)%8;
 }
 step(dt,s){super.step(dt,s);for(const e of this.ambientFrogs||[])this.stepAmbientFrog(e,dt,s);}
 ground(g,c,w,h){super.ground(g,c,w,h);for(const e of this.ambientFrogs||[])if(e.x>c.x-60&&e.x<c.x+w+60&&e.y>c.y-60&&e.y<c.y+h+60){root.FrogArt.draw(g,e,true,this.light);root.FrogArt.draw(g,e);}}
};})(window);
