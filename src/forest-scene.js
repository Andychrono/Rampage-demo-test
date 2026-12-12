/* First forest: overhead crowns above actors, rooted bases below, traversable clearings. */
(function(root){'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const clearings=[{x:4096,y:3072,r:390},{x:2480,y:3080,r:360},{x:4200,y:1730,r:350},{x:5700,y:3000,r:390},{x:4200,y:4490,r:390},{x:2600,y:1780,r:290},{x:5650,y:4460,r:300}];
const edges=[[0,1],[0,2],[0,3],[0,4],[1,5],[5,2],[2,3],[3,6],[6,4],[4,1]];
function segmentDistance(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(x-a.x-dx*t,y-a.y-dy*t);}
class ForestScene{
 constructor(terrain){this.terrain=terrain;this.trees=[];this.props=[];this.bins=new Map();this.floorCache=new Map();this.cells=256;this.clearings=clearings;this.maze=new ForestMaze();this.paths=[...edges.map(([a,b])=>[clearings[a],clearings[b]]),[clearings[3],this.maze.entrance]];this.storageKey='bow-rampage.demo.jogo-do-arco.slime-forest.map.v1';try{this.mapUnlocked=localStorage.getItem(this.storageKey)==='1';}catch{this.mapUnlocked=false;}this.ready=this.prepare();}
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 async prepare(){const response=await fetch('art/environment/slime-forest-v3/registration-v4.json');if(!response.ok)throw Error('As peças da floresta não carregaram.');this.registration=await response.json();this.frames={};this.shadows={};for(const kind of ['trees','props','variety','varietyTrees','structures']){const d=this.registration[kind],im=new Image();im.src=d.sheet;await im.decode();this.frames[kind]=[];this.shadows[kind]=[];for(const f of d.frames){const c=document.createElement('canvas'),mip=kind==='structures'&&this.frames[kind].length===3;c.width=mip?168:f.rect[2];c.height=mip?168:f.rect[3];const g=c.getContext('2d');g.imageSmoothingEnabled=mip;g.imageSmoothingQuality='high';if(mip)g.filter='saturate(.78) brightness(.88)';g.drawImage(im,...f.rect,0,0,c.width,c.height);g.filter='none';const data=g.getImageData(0,0,c.width,c.height);for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]<this.registration.alphaCut?0:255;g.putImageData(data,0,0);this.frames[kind].push(c);const sh=document.createElement('canvas');sh.width=c.width;sh.height=c.height;const sg=sh.getContext('2d');sg.drawImage(c,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle='#09170d';sg.fillRect(0,0,sh.width,sh.height);this.shadows[kind].push(sh);}}this.build();return this;}
 onLand(x,y,pad=60){return[[0,0],[-pad,0],[pad,0],[0,-pad],[0,pad]].every(([dx,dy])=>this.terrain.landAt(x+dx,y+dy));}
 reserved(x,y,extra=0){return this.maze.contains(x,y,110+extra)||clearings.some(c=>Math.hypot(x-c.x,y-c.y)<c.r+extra)||this.paths.some(([a,b])=>segmentDistance(x,y,a,b)<150+extra);}
 add(o){o.id='forest-'+(this.trees.length+this.props.length);if(o.kind==='tree')this.trees.push(o);else this.props.push(o);const key=Math.floor(o.x/this.cells)+','+Math.floor(o.y/this.cells);if(!this.bins.has(key))this.bins.set(key,[]);this.bins.get(key).push(o);return o;}
 nearby(x,y,r){const found=[];for(let cy=Math.floor((y-r)/this.cells);cy<=Math.floor((y+r)/this.cells);cy++)for(let cx=Math.floor((x-r)/this.cells);cx<=Math.floor((x+r)/this.cells);cx++)found.push(...this.bins.get(cx+','+cy)||[]);return found;}
 build(){this.seed=26112026;for(let y=400;y<this.terrain.height-350;y+=172)for(let x=400;x<this.terrain.width-350;x+=172){const px=x+(this.random()-.5)*115,py=y+(this.random()-.5)*115;if(this.random()>.23||!this.onLand(px,py,130)||this.reserved(px,py,30))continue;const coastal=this.terrain.coastDistance(px,py)<420,pick=this.random(),variant=coastal&&pick<.75?3:pick<.43?4:Math.floor(this.random()*3),width=variant===3?190+this.random()*55:variant===4?195+this.random()*60:235+this.random()*70;if(this.trees.some(t=>Math.hypot(t.x-px,t.crownY-(py-54))<(t.width+width)*.52+24))continue;this.add({kind:'tree',x:px,y:py,variant,width,radius:variant===3?19:23+width*.025,crownY:py-54,alpha:1,solid:true});}
 for(let y=400;y<this.terrain.height-350;y+=135)for(let x=400;x<this.terrain.width-350;x+=135){const px=x+(this.random()-.5)*100,py=y+(this.random()-.5)*100;if(this.random()>.25||!this.onLand(px,py,65)||this.maze.contains(px,py,130)||clearings.some(c=>Math.hypot(px-c.x,py-c.y)<c.r*.65))continue;const low=this.reserved(px,py,10),variant=low?10+Math.floor(this.random()*4):8+Math.floor(this.random()*6);const width=variant===8?125:variant===9?105:65+this.random()*25;if(this.trees.some(t=>Math.hypot(t.x-px,t.crownY-py)<t.width*.54+width*.5+22)||this.nearby(px,py,200).some(o=>o.kind!=='tree'&&Math.hypot(o.x-px,o.y-py)<(o.width+width)*.54+22))continue;this.add({kind:'prop',x:px,y:py,variant,width,radius:variant<10?27:0,solid:variant<10});}
 // Supplies sit beside the routes, never across the combat lanes.
 for(let i=0;i<this.paths.length;i++){const [a,b]=this.paths[i];for(const q of [.28,.7]){const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),side=(i%2?1:-1),x=a.x+dx*q-dy/len*side*205,y=a.y+dy*q+dx/len*side*205;if(this.props.filter(o=>o.kind==='breakable').length<7&&this.onLand(x,y,60)&&!this.maze.contains(x,y,180)&&!this.trees.some(t=>Math.hypot(t.x-x,t.crownY-y)<t.width*.54+70)&&Math.hypot(x-4096,y-3072)>700&&Math.hypot(x-this.maze.goal.x,y-this.maze.goal.y)>350&&!this.props.some(o=>o.kind==='breakable'&&Math.hypot(o.x-x,o.y-y)<900)&&!this.nearby(x,y,90).some(o=>Math.hypot(o.x-x,o.y-y)<75))this.add({kind:'breakable',x,y,variant:i%3===0?2:i%3===1?4:6,width:i%3===0?74:65,radius:(i%3===0?74:65)*.4,solid:true,hp:18,maxHp:18,dead:false});}}
 for(const wall of this.maze.walls)this.add(wall);this.chest=this.add({kind:'chest',x:this.maze.goal.x,y:this.maze.goal.y,variant:0,width:90,radius:28,solid:true});this.reset();}
 disableChests(){
  const chest=this.chest;
  chest.solid=false;
  chest.dead=true;
  this.props=this.props.filter(prop=>prop!==chest);
  const key=Math.floor(chest.x/this.cells)+','+Math.floor(chest.y/this.cells);
  const remaining=this.bins.get(key)?.filter(prop=>prop!==chest);
  if(remaining?.length)this.bins.set(key,remaining);else this.bins.delete(key);
  this.interact=()=>false;
  this.interactionHint=()=>{};
 }
 addLoot(item){
  if(item.kind==='gold')this.groundGoldDropped+=item.value;
  this.loot.push(item);
 }
 reset(){this.unscaledGold=0;this.groundGoldDropped=0;this.chestGold=0;this.gold=0;this.loot=[];this.fragments=[];this.toast=null;for(const o of this.props)if(o.kind==='breakable'){o.hp=o.maxHp;o.dead=false;o.broken=false;}if(this.chest)this.chest.opened=this.mapUnlocked;}
 // Collision is the solid material footprint; foliage and loose roots stay walkable.
 collider(o){if(o.kind==='hedge')return{kind:'box',hx:o.w/2,hy:o.h/2};if(o.kind==='tree')return{kind:'circle',radius:o.radius};if(o.kind==='prop'&&o.variant===8){const im=this.frames.props[8],h=o.width*im.height/im.width;return{kind:'capsule',ax:-o.width*.32,ay:h*.3,bx:o.width*.32,by:-h*.3,radius:Math.min(o.width,h)*.19};}if(o.kind==='prop'&&o.variant===9){const im=this.frames.props[9],h=o.width*im.height/im.width;return{kind:'ellipse',rx:o.width*.45,ry:h*.43};}return{kind:'circle',radius:o.kind==='chest'?o.width*.43:o.radius};}
 obstacleDistance(o,x,y){const shape=this.collider(o),dx=x-o.x,dy=y-o.y;if(shape.kind==='box'){const qx=Math.abs(dx)-shape.hx,qy=Math.abs(dy)-shape.hy;return Math.hypot(Math.max(0,qx),Math.max(0,qy))+Math.min(Math.max(qx,qy),0);}if(shape.kind==='circle')return Math.hypot(dx,dy)-shape.radius;if(shape.kind==='capsule'){const vx=shape.bx-shape.ax,vy=shape.by-shape.ay,t=clamp(((dx-shape.ax)*vx+(dy-shape.ay)*vy)/(vx*vx+vy*vy),0,1);return Math.hypot(dx-shape.ax-vx*t,dy-shape.ay-vy*t)-shape.radius;}const k0=Math.hypot(dx/shape.rx,dy/shape.ry),k1=Math.hypot(dx/(shape.rx*shape.rx),dy/(shape.ry*shape.ry));return k1>1e-8?k0*(k0-1)/k1:-Math.min(shape.rx,shape.ry);}
 obstacleClearance(x,y){let distance=Infinity;for(const o of this.nearby(x,y,180))if(o.solid&&!o.dead)distance=Math.min(distance,this.obstacleDistance(o,x,y));return distance;}
 blocked(x,y,radius=14){return this.obstacleClearance(x,y)<radius;}
 solidRef(o){return o.kind==='tree'?{...this.treeFrame(o,true),width:o.variant===3?85:o.variant===4?100:120}:{kind:'props',index:o.kind==='chest'?(o.opened?1:0):o.variant,width:o.width};}
 coversBody(o,p){if(o.kind==='hedge')return Math.abs(p[0]-o.x)<o.w/2+40&&Math.abs(p[1]-o.y)<o.h/2+40;const ref=this.solidRef(o),im=this.frames[ref.kind][ref.index],h=ref.width*im.height/im.width;return Math.abs(p[0]-o.x)<ref.width/2+32&&Math.abs(p[1]-o.y)<h/2+36;}

 damageables(){return this.props.filter(o=>o.kind==='breakable'&&!o.dead).map(o=>{o.environment=true;return o;});}
 hit(o,damage,session){
  if(o.dead)return;
  o.hp=Math.max(0,o.hp-damage);o.flash=.1;
  if(o.hp>0)return;
  o.dead=true;o.broken=true;o.respawnDelay=12;
  const roll=session.random();
  const magnet=roll<.03&&!this.loot.some(drop=>drop.kind==='magnet');
  const kind=magnet?'magnet':roll<.24?'health':'gold';
  this.addLoot({kind,x:o.x,y:o.y,age:0,value:kind==='health'?15:kind==='gold'?1+Math.floor(session.random()*4):0});
  for(let i=0;i<6;i++)this.fragments.push({x:o.x,y:o.y,a:i*2.4,age:0});
  root.GameAudio?.play('hit',{x:o.x,y:o.y,volume:.35,cooldown:.08});
 }
 respawnBreakable(prop,dt,session){
  if(prop.kind!=='breakable'||!prop.broken)return;
  prop.respawnDelay=Math.max(0,prop.respawnDelay-dt);
  if(prop.respawnDelay>0)return;
  const {camera,viewport}=session;
  const margin=150;
  if(prop.x>=camera.x-margin&&prop.x<=camera.x+viewport.width+margin&&
     prop.y>=camera.y-margin&&prop.y<=camera.y+viewport.height+margin)return;
  if(prop.solid&&session.enemies.some(enemy=>!enemy.dead&&Math.hypot(enemy.x-prop.x,enemy.y-prop.y)<prop.radius+enemy.radius))return;
  Object.assign(prop,{hp:prop.maxHp,dead:false,broken:false,flash:0});
  if(prop.solid){
   this.collisionRevision=(this.collisionRevision||0)+1;
   this._visibleKey='';
  }
 }
 collectLoot(drop,session,point){
  const [x,y]=point;
  if(drop.kind==='magnet'){
   for(const gem of session.gems){gem.attracted=true;gem.magnet=true;}
   session.number(x,y-40,'Ímã de XP','#b6eaff');
  }else if(drop.kind==='health'){
   const max=session.run.stats().maxHp;
   if(drop.fullHeal&&session.hp>=max)return;
   const recovered=Math.min(max-session.hp,drop.fullHeal?max:drop.value);
   session.hp+=recovered;
   session.number(x,y-40,'+'+Math.ceil(recovered)+' vida','#b5dda0');
  }else{
   const multiplier=session.mode?.gold??1;
   const previous=Math.floor(this.unscaledGold*multiplier);
   this.unscaledGold+=drop.value;
   const amount=Math.floor(this.unscaledGold*multiplier)-previous;
   this.gold+=amount;
   if(amount>0)session.number(x,y-40,'+'+amount+' ouro','#e6c379');
  }
  drop.collected=true;
  root.GameAudio?.play(drop.kind==='magnet'?'confirm':'xp',{volume:.25,cooldown:.1});
 }

 interact(session){const p=session.ctx.bodyCenter(),c=this.chest;if(Math.hypot(p[0]-c.x,p[1]-c.y)>115||c.opened)return false;c.opened=true;this.mapUnlocked=true;try{localStorage.setItem(this.storageKey,'1');}catch{}this.toast={text:'Mapa da Floresta desbloqueado · Esc para consultar',left:5};root.GameAudio?.play('confirm',{volume:.55,cooldown:.3});return true;}
 step(dt,session){const p=session.ctx.bodyCenter();for(const o of this.trees){const ref=this.treeFrame(o),f=this.frames[ref.kind][ref.index],h=o.width*f.height/f.width,q=((p[0]-o.x)/(o.width*.48+30))**2+((p[1]-o.crownY)/(h*.48+36))**2;o.covering=q<(o.covering?1.12:1);o.alpha+=((o.covering?.20:1)-o.alpha)*(1-Math.exp(-dt*20));const target=o.y>=p[1]&&this.coversBody(o,p)?.28:1;o.solidAlpha=(o.solidAlpha??1)+(target-(o.solidAlpha??1))*(1-Math.exp(-dt*20));}for(const o of this.props){this.respawnBreakable(o,dt,session);o.flash=Math.max(0,(o.flash||0)-dt);if(o.solid&&!o.broken){const target=o.y>=p[1]&&this.coversBody(o,p)?.28:1;o.solidAlpha=(o.solidAlpha??1)+(target-(o.solidAlpha??1))*(1-Math.exp(-dt*20));}}for(const l of this.loot){
  l.age+=dt;
  const reach=45*(l.kind==='gold'?(session.goldPickupScale??1):1);
  if(l.age>.25&&Math.hypot(p[0]-l.x,p[1]-l.y)<reach)this.collectLoot(l,session,p);
 }this.loot=this.loot.filter(l=>!l.collected);for(const f of this.fragments)f.age+=dt;this.fragments=this.fragments.filter(f=>f.age<.35);if(this.toast)this.toast.left-=dt;}
 visible(camera,w,h){return this.nearby(camera.x+w/2,camera.y+h/2,Math.max(w,h)/2+400).filter(o=>o.x>camera.x-400&&o.x<camera.x+w+400&&o.y>camera.y-400&&o.y<camera.y+h+400);}
 treeFrame(o,base=false){return o.variant<3?{kind:'trees',index:o.variant+(base?3:0)}:{kind:'varietyTrees',index:(o.variant===3?0:1)+(base?3:0)};}
 propFrame(index){return index<12?{kind:'props',index}:{kind:'variety',index:index===12?2:5};}
 sprite(ctx,kind,index,x,y,width,alpha=1,shadow=false){const im=(shadow?this.shadows:this.frames)[kind][index],h=width*im.height/im.width;ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=false;if(shadow){const sun=this.light?.shadow||{dx:18,dy:25,shear:-.16,flatten:.69,stretch:1,gain:1.12};ctx.globalAlpha*=sun.gain;ctx.transform(sun.stretch,0,sun.shear,sun.flatten,x+sun.dx,y+sun.dy);}else ctx.translate(x,y);ctx.drawImage(im,-width/2,-h/2,width,h);ctx.restore();}
 floor(cx,cy){const key=cx+','+cy;if(this.floorCache.has(key))return this.floorCache.get(key);const cv=document.createElement('canvas');cv.width=cv.height=512;const g=cv.getContext('2d');for(let y=0;y<512;y+=8)for(let x=0;x<512;x+=8){const wx=cx*512+x,wy=cy*512+y,d=Math.min(...this.paths.map(([a,b])=>segmentDistance(wx,wy,a,b))),n=Math.sin(wx*12.9898+wy*78.233)*43758.5453,noise=n-Math.floor(n);if(d<45+noise*40&&this.terrain.landAt(wx,wy)){g.globalAlpha=(1-d/95)*.14*(.45+noise*.55);g.fillStyle=noise>.5?'#8b7750':'#51452e';g.fillRect(x+noise*5,y+(1-noise)*5,6+noise*10,4+noise*8);}}this.floorCache.set(key,cv);if(this.floorCache.size>32)this.floorCache.delete(this.floorCache.keys().next().value);return cv;}
 contactShadow(ctx,o){const shape=this.collider(o);ctx.save();ctx.globalAlpha=.19+(this.light?.night||0)*.04;ctx.fillStyle='#07130b';ctx.strokeStyle='#07130b';ctx.translate(o.x+2,o.y+5);if(shape.kind==='capsule'){ctx.lineCap='round';ctx.lineWidth=shape.radius*1.7;ctx.beginPath();ctx.moveTo(shape.ax,shape.ay);ctx.lineTo(shape.bx,shape.by);ctx.stroke();}else if(shape.kind==='box'){ctx.fillRect(-shape.hx,-shape.hy,shape.hx*2,shape.hy*2);}else{const rx=shape.kind==='circle'?shape.radius:shape.rx,ry=shape.kind==='circle'?shape.radius*.64:shape.ry*.78;ctx.beginPath();ctx.ellipse(0,0,rx*1.05,ry,0,0,Math.PI*2);ctx.fill();}ctx.restore();}
 ground(ctx,camera,w,h){this.borders(ctx,camera,w,h);for(let cy=Math.floor(camera.y/512);cy<Math.ceil((camera.y+h)/512);cy++)for(let cx=Math.floor(camera.x/512);cx<Math.ceil((camera.x+w)/512);cx++)ctx.drawImage(this.floor(cx,cy),cx*512,cy*512);for(const o of this.visible(camera,w,h)){if(o.solid&&!o.dead)this.contactShadow(ctx,o);if(o.kind==='tree'){const ref=this.treeFrame(o);this.sprite(ctx,ref.kind,ref.index,o.x,o.crownY,o.width,.24,true);}else if(o.kind==='hedge'){this.hedge(ctx,o,.25,true);}else{const index=o.kind==='chest'?(o.opened?1:0):o.variant+(o.broken?1:0),ref=this.propFrame(index);this.sprite(ctx,ref.kind,ref.index,o.x,o.y,o.width,.30,true);if(!o.solid||o.broken)this.sprite(ctx,ref.kind,ref.index,o.x,o.y,o.width);}}for(const l of this.loot){ctx.save();ctx.translate(l.x,l.y);ctx.fillStyle='#09170c88';ctx.beginPath();ctx.ellipse(2,5,9,4,0,0,Math.PI*2);ctx.fill();ctx.translate(0,-3-Math.sin(l.age*4)*2);if(l.fullHeal)ctx.scale(1.45,1.45);if(l.kind==='gold'){ctx.fillStyle='#a87525';ctx.beginPath();ctx.ellipse(0,0,7,6,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e4c06e';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#ffe0a0';ctx.fillRect(-2,-3,2,6);}else if(l.kind==='magnet'){
 ctx.fillStyle='#1d2630';ctx.fillRect(-10,-8,20,16);
 ctx.fillStyle='#c65b51';ctx.fillRect(-8,-7,5,11);ctx.fillRect(3,-7,5,11);ctx.fillRect(-7,3,14,5);
 ctx.fillStyle='#cae6ec';ctx.fillRect(-8,-7,5,4);ctx.fillRect(3,-7,5,4);
}else{ctx.fillStyle='#a14f43';ctx.fillRect(-6,-3,12,6);ctx.fillRect(-4,3,8,3);ctx.fillRect(-2,6,4,2);ctx.fillRect(-5,-5,4,3);ctx.fillRect(1,-5,4,3);ctx.fillStyle='#e7bba2';ctx.fillRect(-4,-4,2,2);}ctx.restore();}for(const f of this.fragments){const t=f.age/.35;ctx.fillStyle='#998463';ctx.globalAlpha=1-t;ctx.fillRect(f.x+Math.cos(f.a)*t*30,f.y+Math.sin(f.a)*t*20-Math.sin(t*Math.PI)*12,3,2);ctx.globalAlpha=1;}}
 hedge(ctx,o,alpha=1,shadow=false){const horizontal=o.w>o.h,length=horizontal?o.w:o.h,count=Math.ceil(length/70);for(let i=0;i<count;i++){const d=(i+.5)/count*length-length/2;this.sprite(ctx,'structures',3,o.x+(horizontal?d:0),o.y+(horizontal?0:d),84,alpha,shadow);}}
 borders(ctx,camera,w,h){const width=this.terrain.width,height=this.terrain.height;if(camera.y<210||camera.y+h>height-210){const ys=[];if(camera.y<210)ys.push(90);if(camera.y+h>height-210)ys.push(height-90);for(const y of ys)for(let x=Math.floor((camera.x-300)/270)*270+135;x<camera.x+w+300;x+=270){this.sprite(ctx,'structures',0,x,y,300,.18,true);this.sprite(ctx,'structures',0,x,y,300);}}
 if(camera.x<210||camera.x+w>width-210){const xs=[];if(camera.x<210)xs.push(90);if(camera.x+w>width-210)xs.push(width-90);const im=this.frames.structures[1],tileWidth=95,tileHeight=tileWidth*im.height/im.width;for(const x of xs)for(let y=Math.floor((camera.y-tileHeight)/ (tileHeight*.88))*tileHeight*.88;y<camera.y+h+tileHeight;y+=tileHeight*.88){this.sprite(ctx,'structures',1,x,y,tileWidth,.18,true);this.sprite(ctx,'structures',1,x,y,tileWidth);}}}
 solids(ctx,camera,w,h,front,player){const py=Array.isArray(player)?player[1]:player;for(const o of this.visible(camera,w,h).filter(o=>o.solid&&!o.broken&&(o.y>=py)===front).sort((a,b)=>a.y-b.y)){if(o.kind==='hedge'){this.hedge(ctx,o,front?(o.solidAlpha??1):1);continue;}const ref=this.solidRef(o);this.sprite(ctx,ref.kind,ref.index,o.x,o.y,ref.width,front?(o.solidAlpha??1):1);}}
 crowns(ctx,session){for(const o of this.visible(session.camera,session.viewport.width,session.viewport.height).filter(o=>o.kind==='tree').sort((a,b)=>a.y-b.y))this.sprite(ctx,this.treeFrame(o).kind,this.treeFrame(o).index,o.x,o.crownY,o.width,o.alpha);}
 interactionHint(ctx,session){const p=session.ctx.bodyCenter(),c=this.chest;if(!c.opened&&Math.hypot(p[0]-c.x,p[1]-c.y)<115){ctx.fillStyle='#f1d69b';ctx.strokeStyle='#142319';ctx.lineWidth=4;ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.strokeText('E · Abrir baú',c.x,c.y-65);ctx.fillText('E · Abrir baú',c.x,c.y-65);}}
 map(canvas,session){const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,s=Math.min(w/this.terrain.width,h/this.terrain.height),ox=(w-this.terrain.width*s)/2,oy=(h-this.terrain.height*s)/2;g.clearRect(0,0,w,h);g.fillStyle='#1c2418';g.fillRect(0,0,w,h);g.save();g.translate(ox,oy);g.fillStyle='#364a29';const mask=document.createElement('canvas');mask.width=this.terrain.mw;mask.height=this.terrain.mh;const mg=mask.getContext('2d');mg.drawImage(this.terrain.mask,0,0);mg.globalCompositeOperation='source-in';mg.fillStyle='#47563a';mg.fillRect(0,0,mask.width,mask.height);g.drawImage(mask,0,0,this.terrain.width*s,this.terrain.height*s);g.strokeStyle='#9c8c62';g.lineWidth=2;for(const [a,b]of this.paths){g.beginPath();g.moveTo(a.x*s,a.y*s);g.lineTo(b.x*s,b.y*s);g.stroke();}g.fillStyle='#243b22';for(const wall of this.maze.walls)g.fillRect((wall.x-wall.w/2)*s,(wall.y-wall.h/2)*s,wall.w*s,wall.h*s);g.strokeStyle='#6b5034';g.lineWidth=12;g.strokeRect(this.terrain.boundaryInset*s,this.terrain.boundaryInset*s,(this.terrain.width-2*this.terrain.boundaryInset)*s,(this.terrain.height-2*this.terrain.boundaryInset)*s);g.fillStyle='#273d28';for(const t of this.trees){g.beginPath();g.arc(t.x*s,t.y*s,t.width*s*.35,0,Math.PI*2);g.fill();}const p=session.ctx.bodyCenter();g.fillStyle='#f1ce80';g.strokeStyle='#1e2118';g.lineWidth=2;g.beginPath();g.arc(p[0]*s,p[1]*s,6,0,Math.PI*2);g.fill();g.stroke();g.restore();}
 hud(ctx,session){const c=session.camera;ctx.save();ctx.translate(c.x,c.y);ctx.fillStyle='#e3cf96';ctx.font='14px system-ui';if(root.ExpeditionHud193)root.ExpeditionHud193.updateLocation(this,session);else ctx.fillText('Ouro '+this.gold+' · '+(this.light?.label||'Dia')+' · Esc: pausa'+(this.mapUnlocked?' e mapa':''),22,session.viewport.height-38);if(this.toast?.left>0){ctx.fillStyle='#102217ed';const center=session.viewport.width/2, toastWidth=Math.min(780,session.viewport.width-40);ctx.fillRect(center-toastWidth/2,240,toastWidth,50);ctx.textAlign='center';ctx.fillStyle='#ebd4a2';ctx.font='18px system-ui';ctx.fillText(this.toast.text,center,272,toastWidth-24);}ctx.restore();}
}
root.ForestScene=ForestScene;
})(window);
