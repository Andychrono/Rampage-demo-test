/* Forest ground bounded by visible root barricades; no water or colour-derived coastline. */
window.IslandTerrain=class IslandTerrain{
 constructor(shore,grass){this.shore=shore;this.grass=grass;this.width=8192;this.height=6144;this.boundaryInset=144;this.chunks=new Map();this.safePositions=new WeakMap();this.build();}
 canvas(w,h){return Object.assign(document.createElement('canvas'),{width:w,height:h});}
 build(){this.mw=512;this.mh=384;this.mask=this.canvas(this.mw,this.mh);const g=this.mask.getContext('2d'),sx=this.mw/this.width,sy=this.mh/this.height;g.fillStyle='#fff';g.fillRect(this.boundaryInset*sx,this.boundaryInset*sy,(this.width-this.boundaryInset*2)*sx,(this.height-this.boundaryInset*2)*sy);}
 boundaryClearance(x,y){return Math.min(x-this.boundaryInset,y-this.boundaryInset,this.width-this.boundaryInset-x,this.height-this.boundaryInset-y);}
 landAt(x,y){return this.boundaryClearance(x,y)>=0;}
 coastDistance(x,y){return this.boundaryClearance(x,y);}
 clearance(x,y){return this.boundaryClearance(x,y);}
 movementClearance(x,y,radius=14){return Math.min(this.clearance(x,y),this.scenery?.obstacleClearance(x,y)??Infinity)-radius;}
 canStand(x,y,radius=14){return this.movementClearance(x,y,radius)>=0;}
 repair(actor){const radius=actor.collisionRadius||actor.radius||14;if(this.canStand(actor.x,actor.y,radius))return true;const safe=this.safePositions.get(actor);if(safe&&Math.hypot(actor.x-safe.x,actor.y-safe.y)<=80&&this.canStand(safe.x,safe.y,radius)){Object.assign(actor,safe);return true;}for(let r=2;r<=128;r+=2)for(let i=0;i<32;i++){const a=i*Math.PI/16,x=actor.x+Math.cos(a)*r,y=actor.y+Math.sin(a)*r;if(this.canStand(x,y,radius)){actor.x=x;actor.y=y;this.safePositions.set(actor,{x,y});return true;}}return false;}
 moveHeavy(actor,dx,dy){
  const distance=Math.hypot(dx,dy);
  if(distance<.001||!this.repair(actor))return;
  const radius=actor.collisionRadius||actor.radius||14;
  const count=Math.ceil(distance/3),x=dx/count,y=dy/count;
  for(let i=0;i<count;i++){
   if(!this.canStand(actor.x+x,actor.y+y,radius))break;
   actor.x+=x;actor.y+=y;
  }
  this.safePositions.set(actor,{x:actor.x,y:actor.y});
 }
 move(player,dx,dy){if((player.radius||0)>=42)return this.moveHeavy(player,dx,dy);if(!this.repair(player)||!Math.hypot(dx,dy))return;const radius=player.collisionRadius||player.radius||14,count=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3));for(let i=0;i<count;i++){const x=dx/count,y=dy/count,valid=(xx,yy)=>this.canStand(xx,yy,radius);if(valid(player.x+x,player.y+y)){player.x+=x;player.y+=y;}else{const d=6;let nx=this.movementClearance(player.x+d,player.y,radius)-this.movementClearance(player.x-d,player.y,radius),ny=this.movementClearance(player.x,player.y+d,radius)-this.movementClearance(player.x,player.y-d,radius),n=Math.hypot(nx,ny),slid=false;if(n>1e-5&&Number.isFinite(n)){nx/=n;ny/=n;const dot=Math.min(0,x*nx+y*ny),sx=x-dot*nx,sy=y-dot*ny;if(Math.hypot(sx,sy)>.08&&valid(player.x+sx,player.y+sy)){player.x+=sx;player.y+=sy;slid=true;}else if(Math.hypot(sx,sy)>.08&&valid(player.x+sx*.5+nx*.15,player.y+sy*.5+ny*.15)){player.x+=sx*.5+nx*.15;player.y+=sy*.5+ny*.15;slid=true;}}if(!slid){if(valid(player.x+x,player.y))player.x+=x;if(valid(player.x,player.y+y))player.y+=y;}}this.safePositions.set(player,{x:player.x,y:player.y});}}

 chunk(cx,cy){const key=cx+','+cy;if(this.chunks.has(key)){const c=this.chunks.get(key);this.chunks.delete(key);this.chunks.set(key,c);return c;}const c=this.canvas(512,512),g=c.getContext('2d'),x=cx*512,y=cy*512;g.imageSmoothingEnabled=false;for(let ty=Math.floor(y/1536)*1536;ty<y+512;ty+=1536)for(let tx=Math.floor(x/1536)*1536;tx<x+512;tx+=1536)g.drawImage(this.grass,tx-x,ty-y,1536,1536);this.chunks.set(key,c);if(this.chunks.size>32)this.chunks.delete(this.chunks.keys().next().value);return c;}
 draw(ctx,camera,w,h){ctx.imageSmoothingEnabled=false;ctx.fillStyle='#152619';ctx.fillRect(0,0,w,h);for(let cy=Math.floor(camera.y/512);cy<Math.min(this.height/512,Math.ceil((camera.y+h)/512));cy++)for(let cx=Math.floor(camera.x/512);cx<Math.min(this.width/512,Math.ceil((camera.x+w)/512));cx++)ctx.drawImage(this.chunk(cx,cy),Math.round(cx*512-camera.x),Math.round(cy*512-camera.y));}
};
