/* Ruin courtyards, breakable optional shortcuts and bounded wet-ground feedback. */
(function(root){'use strict';const Base=root.ForestScene,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const distance=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);};
class ForestScene extends Base{
 constructor(terrain){super(terrain);this.ruin={left:5050,right:6350,top:3920,bottom:5080};this.regions.unshift({x:5700,y:4500,r:790,name:'Ruínas do bosque'});this.shortcuts=[{x:5800,y:3920,west:5650,east:5950,top:3600,mid:3650,half:150,a:{x:5800,y:3650},b:{x:5800,y:4350}}];
  const roads=[[[6350,4450],[6630,4320],[6650,3750],[5700,3000]],[[5650,5080],[5650,5280],[4700,5200],[4200,4490]],[[4700,5200],[3350,5000],[2780,3760]]];this.paths.push(...roads.flatMap(points=>points.slice(1).map((b,i)=>[{x:points[i][0],y:points[i][1]},{x:b[0],y:b[1]}])));this.paved=new WeakSet();}
 async prepare(){await super.prepare();const response=await fetch('art/environment/forest-ruins-v76/registration.json');if(!response.ok)throw Error('As peças das ruínas não carregaram.');const data=await response.json(),im=new Image();im.src=data.sheet;await im.decode();this.frames.ruins=[];this.shadows.ruins=[];
  for(const f of data.frames){const cv=document.createElement('canvas'),scale=Math.min(1,320/Math.max(f.rect[2],f.rect[3]));cv.width=Math.ceil(f.rect[2]*scale);cv.height=Math.ceil(f.rect[3]*scale);const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,...f.rect,0,0,cv.width,cv.height);const d=g.getImageData(0,0,cv.width,cv.height);for(let i=3;i<d.data.length;i+=4)if(d.data[i]<data.alphaCut)d.data[i]=0;g.putImageData(d,0,0);this.frames.ruins.push(cv);const sh=document.createElement('canvas');sh.width=cv.width;sh.height=cv.height;const sg=sh.getContext('2d');sg.drawImage(cv,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle='#09170d';sg.fillRect(0,0,sh.width,sh.height);this.shadows.ruins.push(sh);}
  for(const o of this.props)if(o.ruin&&o.drawHeight){const im=this.frames.ruins[o.ruinIndex];o.width=o.drawHeight*im.width/im.height;}
  this.buildSolidIndex();return this;
 }
 reserved(x,y,extra=0){const r=this.ruin;return super.reserved(x,y,extra)||(r&&x>r.left-180-extra&&x<r.right+180+extra&&y>r.top-180-extra&&y<r.bottom+180+extra);}
 add(o){const r=this.ruin;if(o.kind==='prop'&&r&&o.x>r.left-100&&o.x<r.right+100&&o.y>r.top-100&&o.y<r.bottom+100)return o;return super.add(o);}

 build(){super.build();const tile=(index,x,y,width,extra={})=>this.add({kind:'ruin',ruin:true,ruinIndex:index,variant:200+index,x,y,width,radius:0,solid:true,...extra});
  const horizontal=(a,b,y)=>{const n=Math.ceil((b-a)/160);for(let i=0;i<n;i++)tile(0,a+(i+.5)*(b-a)/n,y,(b-a)/n+20);};
  const vertical=(x,a,b)=>{const n=Math.ceil((b-a)/160);for(let i=0;i<n;i++)tile(1,x,a+(i+.5)*(b-a)/n,65,{drawHeight:(b-a)/n+20});};
  horizontal(5050,5650,3920);horizontal(5950,6350,3920);horizontal(5050,5500,5080);horizontal(5800,6350,5080);vertical(5050,3920,4000);vertical(5050,4280,4450);vertical(5050,4750,4800);vertical(5050,5020,5080);vertical(6350,3920,4000);vertical(6350,4280,4300);vertical(6350,4600,4720);vertical(6350,4960,5080);
  tile(2,5290,4770,150);tile(5,5490,4350,95,{solid:false});tile(5,3850,2780,100,{solid:false});
  // One blocked entrance in an existing landmark. No standalone fences, pockets or new rewards.
  this.brambles=[tile(6,5800,3920,330,{kind:'bramble',radius:135,hp:48,maxHp:48,environment:true,dead:false})];
  // Broken side rooms leave the four exits and the central crossing open.
  vertical(5400,3980,4030);vertical(5400,4270,4380);vertical(5400,4780,4810);vertical(5400,5030,5070);horizontal(5100,5350,4750);
  vertical(6000,3980,4030);vertical(6000,4270,4380);vertical(6000,4640,4710);vertical(6000,4940,5010);
  tile(2,5180,4110,145);tile(2,6200,4050,125);tile(4,6200,5000,110);
  const features=this.props.filter(o=>o.shortcutAnchor||o.kind==='bramble');this.trees=this.trees.filter(t=>!features.some(o=>o.kind==='hedge'?(Math.abs(t.x-o.x)<o.w/2+t.width*.54+22&&Math.abs(t.crownY-o.y)<o.h/2+t.width*.54+22):Math.hypot(t.x-o.x,t.crownY-o.y)<t.width*.54+o.width*.5+22));this.props=this.props.filter(o=>!(o.kind==='prop'&&o.variant>=10&&features.some(f=>Math.hypot(f.x-o.x,f.y-o.y)<(f.width+o.width)*.5+12)));this.bins.clear();for(const o of [...this.trees,...this.props]){const key=Math.floor(o.x/this.cells)+','+Math.floor(o.y/this.cells);if(!this.bins.has(key))this.bins.set(key,[]);this.bins.get(key).push(o);}
  this.reset();
 }
 reset(){super.reset();this.wetFX??=new root.ForestFootFX();this.wetFX.reset();this.wetActors=new Map();this.wasWet=false;this._visibleKey='';this.collisionRevision=(this.collisionRevision||0)+1;for(const b of this.brambles||[])Object.assign(b,{hp:48,dead:false,broken:false,solid:true,ruinIndex:6,variant:206});}
 propFrame(index){return index>=200?{kind:'ruins',index:index-200}:super.propFrame(index);}
 solidRef(o){return o.ruin?{kind:'ruins',index:o.ruinIndex,width:o.width}:super.solidRef(o);}
 collider(o){if(!o.ruin)return super.collider(o);const im=this.frames.ruins?.[o.ruinIndex],h=im?o.width*im.height/im.width:(o.drawHeight||o.width*.4);if(o.ruinIndex===2)return{kind:'capsule',ax:-o.width*.28,ay:h*.28,bx:o.width*.28,by:-h*.28,radius:o.width*.16};if(o.ruinIndex===4)return{kind:'box',hx:o.width*.39,hy:h*.39};return{kind:'box',hx:o.width*(o.kind==='bramble'?.44:.46),hy:h*(o.kind==='bramble'?.32:.44)};}
 buildSolidIndex(){this.solidBins=new Map();this.solidCols=Math.ceil(this.terrain.width/256);for(const o of [...this.trees,...this.props])if(o.solid){const shape=this.collider(o),rx=shape.hx??shape.rx??(shape.kind==='capsule'?Math.max(Math.abs(shape.ax),Math.abs(shape.bx))+shape.radius:shape.radius),ry=shape.hy??shape.ry??(shape.kind==='capsule'?Math.max(Math.abs(shape.ay),Math.abs(shape.by))+shape.radius:shape.radius);for(let y=Math.floor((o.y-ry-180)/256);y<=Math.floor((o.y+ry+180)/256);y++)for(let x=Math.floor((o.x-rx-180)/256);x<=Math.floor((o.x+rx+180)/256);x++){const key=y*this.solidCols+x;if(!this.solidBins.has(key))this.solidBins.set(key,[]);this.solidBins.get(key).push(o);}}}
 obstacleClearance(x,y){if(!this.solidBins)return super.obstacleClearance(x,y);let d=Infinity;for(const o of this.solidBins.get(Math.floor(y/256)*this.solidCols+Math.floor(x/256))||[])if(o.solid&&!o.dead)d=Math.min(d,this.obstacleDistance(o,x,y));return d;}
 visible(camera,w,h){const key=[camera.x,camera.y,w,h,this.clock,this.collisionRevision].join('|');if(key!==this._visibleKey){this._visibleKey=key;this._visibleList=super.visible(camera,w,h);}return this._visibleList;}
 openShortcut(session){this._visibleKey='';super.openShortcut(session);}
 damageables(){return[...super.damageables(),...(this.brambles||[]).filter(o=>!o.dead)];}
 hit(o,damage,session){if(o.kind!=='bramble'){const dead=o.dead;super.hit(o,damage,session);if(!dead&&o.dead&&o.solid)this.collisionRevision++;return;}if(o.dead||damage<=0)return;o.hp=Math.max(0,o.hp-damage);o.ruinIndex=o.hp>24?6:o.hp>0?7:8;o.variant=200+o.ruinIndex;session.feedback.emit('push',o.x,o.y,{size:.8,life:.18});if(o.hp<=0){o.dead=true;o.broken=false;o.solid=false;this.collisionRevision++;for(let i=0;i<8;i++)this.fragments.push({x:o.x,y:o.y,a:i*2.4,age:0});root.GameAudio?.play('roots',{x:o.x,y:o.y,volume:.3,cooldown:.15});}}
 movementFactor(x,y){let factor=1;for(const m of this.mud||[]){const im=this.frames.sites?.[3],h=m.width*(im?im.height/im.width:.82),q=Math.hypot((x-m.x)/(m.width*.32),(y-m.y)/(h*.29));if(q<1){const t=clamp((q-.68)/.32),smooth=t*t*(3-2*t);factor=Math.min(factor,.72+.28*smooth);}}return factor;}
 footSound(p){const r=this.ruin;return this.movementFactor(...p)<.99?'mud-step':r&&p[0]>r.left&&p[0]<r.right&&p[1]>r.top&&p[1]<r.bottom?'stone-step':'step';}
 footstep(session,p){if(this.movementFactor(...p)<.99)this.wetFX.step(p[0],p[1],session.ctx.facing?.()||0);}
 step(dt,session){super.step(dt,session);this.wetFX.update(dt);const p=session.ctx.bodyCenter(),wet=this.movementFactor(...p)<.99;if(wet&&!this.wasWet)this.wetFX.ripple(p[0],p[1],1.1,'entry');this.wasWet=wet;
  const tracked=new Set();let used=0;for(const e of session.enemies){if(used>=12)break;if(e.dead||Math.hypot(e.x-p[0],e.y-p[1])>700||this.movementFactor(e.x,e.y)>=.99)continue;used++;tracked.add(e.id);const old=this.wetActors.get(e.id)||{x:e.x,y:e.y,z:e.jumpZ||0,time:0};old.time+=dt;const moved=Math.hypot(e.x-old.x,e.y-old.y),landed=old.z>.01&&(e.jumpZ||0)<=.01;if((landed||(!e.jumping&&moved>14&&old.time>.32))&&this.wetFX.waves.length<56){this.wetFX.ripple(e.x,e.y,Math.min(1.4,(e.renderSize||58)/65),'slime');old.x=e.x;old.y=e.y;old.time=0;}old.z=e.jumpZ||0;this.wetActors.set(e.id,old);}for(const id of this.wetActors.keys())if(!tracked.has(id))this.wetActors.delete(id);
 }
 floor(cx,cy){const cv=super.floor(cx,cy);if(this.paved.has(cv))return cv;this.paved.add(cv);const r=this.ruin,g=cv.getContext('2d');g.save();g.globalAlpha=1;g.translate(-cx*512,-cy*512);if(r&&cx*512<r.right&&(cx+1)*512>r.left&&cy*512<r.bottom&&(cy+1)*512>r.top){
   // World-aligned, broken paving: mortar, top face and a dark chipped edge. Baked once per chunk.
   for(let y=Math.max(r.top+64,Math.floor(cy*512/40)*40);y<Math.min(r.bottom-64,(cy+1)*512);y+=40)for(let x=Math.max(r.left+64,Math.floor(cx*512/48)*48);x<Math.min(r.right-64,(cx+1)*512);x+=48){
    const n=(Math.sin(x*.173+y*.391)*43758.5453)%1,k=Math.abs(n),patio=x>5480&&x<5950&&y>4220&&y<4850,room=x<5380||x>6030;
    if(k<(patio?.14:room?.26:.72))continue;
    const tex=this.frames.ruins?.[1];if(!tex)continue;const dx=x+4+k*3,dy=y+3,tw=36+k*5,th=25+k*3;
    g.save();g.beginPath();g.moveTo(dx+4,dy);g.lineTo(dx+tw-5,dy);g.lineTo(dx+tw,dy+5);g.lineTo(dx+tw-2,dy+th-3);g.lineTo(dx+tw-9,dy+th);g.lineTo(dx+2,dy+th-2);g.lineTo(dx,dy+7);g.closePath();g.clip();g.globalAlpha=.62;g.drawImage(tex,30,k>.66?12:k>.33?80:166,47,29,dx,dy,tw,th);g.fillStyle='#32412b35';g.fillRect(dx,dy,tw,th);g.restore();
   }
  }
  for(const s of this.shortcuts||[])for(const [a,b]of [[{x:s.x,y:s.mid},{x:s.x,y:s.y+160}]]){g.lineWidth=30;g.strokeStyle='#7d6e4222';g.setLineDash([14,8]);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();}g.restore();return cv;
 }
 ground(g,c,w,h){super.ground(g,c,w,h);this.wetFX.draw(g,c,w,h);}
 map(canvas,session){super.map(canvas,session);const g=canvas.getContext('2d'),s=Math.min(canvas.width/this.terrain.width,canvas.height/this.terrain.height),ox=(canvas.width-this.terrain.width*s)/2,oy=(canvas.height-this.terrain.height*s)/2;g.save();g.translate(ox,oy);g.fillStyle='#7a7963';for(const o of this.props)if(o.ruin&&o.kind!=='bramble'&&o.solid){const sh=this.collider(o);g.fillRect((o.x-(sh.hx||o.width*.3))*s,(o.y-(sh.hy||o.width*.2))*s,(sh.hx||o.width*.3)*2*s,(sh.hy||o.width*.2)*2*s);}g.strokeStyle='#a18d58';g.lineWidth=1;g.setLineDash([3,3]);for(const o of this.shortcuts){g.beginPath();g.moveTo(o.x*s,o.mid*s);g.lineTo(o.x*s,(o.y+160)*s);g.stroke();}g.restore();}
 hud(g,session){super.hud(g,session);if(this.movementFactor(...session.ctx.bodyCenter())<.99){g.save();g.translate(session.camera.x,session.camera.y);g.font='13px system-ui';g.fillStyle='#d7c193';g.fillText('Lama',210,session.viewport.height-60);g.restore();}}
}
root.ForestScene=ForestScene;
})(window);
