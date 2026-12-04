/* Authored route network, garden landmarks and a complete marsh slice. */
(function(root){'use strict';const Base=root.ForestScene,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const distance=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);};
class ForestScene extends Base{
 constructor(terrain){super(terrain);this.marsh={x:2480,y:3080,rx:840,ry:660};this.regions=[{x:4096,y:3072,r:650,name:'Clareira do acampamento'},{x:2480,y:3080,r:860,name:'Brejo das slimes'},{x:2800,y:1780,r:600,name:'Bosque antigo'},{x:6100,y:1550,r:1100,name:'Jardim abandonado'}];
  const roads=[[[4096,3072],[3520,2980],[3000,3210],[2480,3080]],[[2480,3080],[2230,2470],[2600,1780],[3330,1530],[4200,1730]],[[4200,1730],[4780,1980],[4840,2580],[5700,3000]],[[5700,3000],[5890,3610],[5650,4460],[4910,4640],[4200,4490]],[[4200,4490],[3340,4300],[2780,3760],[2480,3080]],[[4096,3072],[4080,2390],[4200,1730]],[[4096,3072],[4920,3150],[5700,3000]],[[4096,3072],[4350,3780],[4200,4490]],[[4200,1730],[4680,1210],[5075,950]],[[4096,3072],[4560,2590],[5075,2150]],[[5700,3000],[6100,2800],[6100,2575]],[[7640,750],[7750,1570],[7650,2720],[6600,3290],[5700,3000]]];this.paths=roads.flatMap(points=>points.slice(1).map((b,i)=>[{x:points[i][0],y:points[i][1]},{x:b[0],y:b[1]}]));this.enriched=new WeakSet();this.mud=[{x:2210,y:2820,width:540},{x:2780,y:3290,width:500},{x:2310,y:3530,width:440}];}
 async prepare(){await super.prepare();const response=await fetch('art/environment/forest-sites-v75/registration.json');if(!response.ok)throw Error('As novas peças da floresta não carregaram.');const data=await response.json(),im=new Image();im.src=data.sheet;await im.decode();this.siteRegistration=data;this.frames.sites=[];this.shadows.sites=[];
  for(const f of data.frames){const cv=document.createElement('canvas'),scale=Math.min(1,320/Math.max(f.rect[2],f.rect[3]));cv.width=Math.ceil(f.rect[2]*scale);cv.height=Math.ceil(f.rect[3]*scale);const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,...f.rect,0,0,cv.width,cv.height);const d=g.getImageData(0,0,cv.width,cv.height);for(let i=3;i<d.data.length;i+=4)if(d.data[i]<data.alphaCut)d.data[i]=0;g.putImageData(d,0,0);this.frames.sites.push(cv);const shadow=document.createElement('canvas');shadow.width=cv.width;shadow.height=cv.height;const sg=shadow.getContext('2d');sg.drawImage(cv,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle='#09170d';sg.fillRect(0,0,cv.width,cv.height);this.shadows.sites.push(shadow);}
  await root.PoisonPowerArt.readyPromise;this.sporeMist=[];
  for(let frame=0;frame<12;frame++){const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d'),events=[];for(let i=0;i<25;i++){const angle=i*2.399963,r=Math.sqrt((i+.5)/25)*88;events.push({kind:'mist',x:128+Math.cos(angle)*r,y:128+Math.sin(angle)*r,age:(frame/12+i*.071)%1,life:1,visualScale:2.3,seed:i});}root.PoisonPowerArt.effects({poisonEvents:events},g);this.sporeMist.push(cv);}
  return this;
 }
 reserved(x,y,extra=0){return super.reserved(x,y,extra)||(this.marsh&&((x-this.marsh.x)/(this.marsh.rx+extra))**2+((y-this.marsh.y)/(this.marsh.ry+extra))**2<1)||Math.hypot(x-3000,y-1960)<230+extra;}
 add(o){if(o.kind==='breakable'&&this.paths.some(([a,b])=>distance(o,a,b)<125))return o;if(o.kind==='prop'&&(this.mud||[]).some(m=>Math.abs(o.x-m.x)<m.width*.55+50&&Math.abs(o.y-m.y)<m.width*.46+50))return o;return super.add(o);}
 build(){super.build();
  const add=(index,x,y,width,solid=false,radius=0,kind='landmark')=>this.add({kind,site:true,variant:100+index,x,y,width,solid,radius});
  for(const [i,p]of this.maze.plazas.entries())add(i===0?5:6,p.x,p.y,i===0?145:85,true,i===0?47:25);
  add(7,3000,1960,260,true,28);add(6,4880,970,85,true,25);add(6,4880,2230,85,true,25);add(6,6250,2740,85,true,25);
  for(const [x,y,w]of [[1990,2760,78],[2090,3030,86],[2390,2720,72],[2940,3170,86],[2960,3410,80],[2580,3530,76],[2160,3650,85],[2370,3690,74]])add(4,x,y,w);
  this.sporePlants=[];for(const [x,y]of [[2070,2900],[2430,2800],[2680,3120],[2880,3490],[2230,3350],[2520,3630]]){const o=add(0,x,y,74,false,25,'spore');Object.assign(o,{hp:6,maxHp:6,environment:true,dead:false,phase:'rest',timer:0,gasTick:0});this.sporePlants.push(o);}
  this.reset();
 }
 reset(){super.reset();this.clock=0;this.gas=[];this.shortcutOpen=false;if(this.maze?.gate){Object.assign(this.maze.gate,{dead:false,broken:false,solid:true});}for(const o of this.sporePlants||[])Object.assign(o,{hp:6,dead:false,phase:'rest',timer:0,gasTick:0,variant:100});}
 propFrame(index){return index>=100?{kind:'sites',index:index-100}:super.propFrame(index);}
 solidRef(o){return o.site?{kind:'sites',index:o.variant-100,width:o.width}:super.solidRef(o);}
 collider(o){if(o.site&&o.variant===107)return{kind:'capsule',ax:-o.width*.29,ay:o.width*.25,bx:o.width*.29,by:-o.width*.25,radius:o.width*.12};return super.collider(o);}
 visible(camera,w,h){return super.visible(camera,w,h).filter(o=>!(o.gate&&o.dead));}
 damageables(){return [...super.damageables(),...(this.sporePlants||[]).filter(o=>!o.dead).map(o=>{o.environment=true;return o;})];}
 hit(o,damage,session){if(o.kind!=='spore')return super.hit(o,damage,session);if(o.dead||damage<=0)return;o.hp=Math.max(0,o.hp-damage);if(o.hp>0)return;o.dead=true;o.phase='swelling';o.timer=0;o.variant=101;o.gasTick=0;session.feedback.emit('poison-hit',o.x,o.y,{size:.6,life:.18});}
 movementFactor(x,y){for(const m of this.mud||[]){const im=this.frames.sites?.[3],h=m.width*(im?im.height/im.width:.82);if(((x-m.x)/(m.width*.32))**2+((y-m.y)/(h*.29))**2<1)return .72;}return 1;}
 openShortcut(session){if(this.shortcutOpen)return;this.shortcutOpen=true;Object.assign(this.maze.gate,{dead:true,broken:true,solid:false});session.navigation.build();this.toast={text:'Mapa liberado · Esc para consultar · saída leste aberta',left:4};}
 interact(session){const p=session.ctx.bodyCenter(),r=this.maze.room,inside=p[0]>r.left+35&&p[0]<r.left+r.width-35&&p[1]>r.top+35&&p[1]<r.top+r.height-35;const opened=super.interact(session);if(inside&&Math.hypot(p[0]-this.chest.x,p[1]-this.chest.y)<115&&this.chest.opened&&!this.shortcutOpen){this.openShortcut(session);return true;}return opened;}
 step(dt,session){super.step(dt,session);this.clock+=dt;const p=session.ctx.bodyCenter();this.gas=[];
  for(const o of this.sporePlants||[]){if(o.phase==='rest')continue;o.timer+=dt;
   if(o.phase==='swelling'&&o.timer>=.55){o.phase='gas';o.timer=0;o.variant=102;o.gasTick=0;}
   if(o.phase==='gas'){const radius=110*Math.min(1,o.timer/.3,(3-o.timer)/.4);this.gas.push({x:o.x,y:o.y,radius:Math.max(0,radius),age:o.timer});o.gasTick-=dt;if(o.gasTick<=0&&radius>0){o.gasTick=.65;if(Math.hypot(p[0]-o.x,p[1]-o.y)<radius+12)session.slimeCombat.hurt(4,'acid',o.x,o.y);for(const e of session.enemies)if(!e.dead&&Math.hypot(e.x-o.x,e.y-o.y)<radius+e.radius)session.damage(e,6,'poison',undefined,0);}
    if(o.timer>=3){o.phase='spent';o.timer=0;}
   }else if(o.phase==='spent'&&o.timer>=9)Object.assign(o,{phase:'rest',timer:0,hp:6,dead:false,variant:100});
  }
 }
 floor(cx,cy){const key=cx+','+cy;if(this.floorCache.has(key))return this.floorCache.get(key);const cv=document.createElement('canvas');cv.width=cv.height=512;const g=cv.getContext('2d');g.save();g.translate(-cx*512,-cy*512);const roads=this.paths.filter(([a,b])=>Math.max(a.x,b.x)>cx*512-100&&Math.min(a.x,b.x)<(cx+1)*512+100&&Math.max(a.y,b.y)>cy*512-100&&Math.min(a.y,b.y)<(cy+1)*512+100);
  g.globalAlpha=1;g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=false;
  // Stronger irregular dirt clusters make the authored roads readable at game scale.
  for(let y=0;y<512;y+=10)for(let x=0;x<512;x+=10){const p={x:cx*512+x,y:cy*512+y},d=Math.min(...roads.map(([a,b])=>distance(p,a,b))),n=Math.sin(p.x*12.9898+p.y*78.233)*43758.5453,noise=n-Math.floor(n);if(d<60+noise*28){g.globalAlpha=(1-d/95)*(.12+noise*.10);g.fillStyle=noise>.5?'#917952':'#5d5038';g.fillRect(p.x+noise*3,p.y+(1-noise)*3,7+noise*7,5+noise*6);}}
  g.globalAlpha=1;
  // Solid ground texture and open paving are cached in the same chunks as the trails.
  for(const p of this.maze.plazas)for(let y=p.y-125;y<p.y+125;y+=23)for(let x=p.x-125;x<p.x+125;x+=27){const n=Math.sin(x*1.9+y*2.3);if(n<-.65)continue;g.fillStyle=n>.4?'#a2966a26':'#665f462b';g.fillRect(x+n*3,y+n*2,22,17);}
  for(const m of this.mud){const im=this.frames.sites[3],h=m.width*im.height/im.width;if(m.x+m.width/2<cx*512||m.x-m.width/2>(cx+1)*512||m.y+h/2<cy*512||m.y-h/2>(cy+1)*512)continue;g.drawImage(im,m.x-m.width/2,m.y-h/2,m.width,h);}
  g.restore();this.floorCache.set(key,cv);if(this.floorCache.size>32)this.floorCache.delete(this.floorCache.keys().next().value);return cv;
 }
 ground(ctx,camera,w,h){super.ground(ctx,camera,w,h);for(const gas of this.gas||[]){if(gas.x<camera.x-150||gas.x>camera.x+w+150||gas.y<camera.y-150||gas.y>camera.y+h+150||gas.radius<=0)continue;ctx.save();const mist=this.sporeMist[Math.floor(gas.age*10)%12],width=gas.radius*2.4;ctx.globalAlpha=.9;ctx.drawImage(mist,gas.x-width/2,gas.y-width/2,width,width);for(let i=0;i<32;i++){const a=i*2.399,r=Math.sqrt((i+.5)/32)*gas.radius,x=gas.x+Math.cos(a)*r+Math.sin(this.clock*2+i)*5,y=gas.y+Math.sin(a)*r-Math.sin(gas.age*3+i)*7;ctx.globalAlpha=.16+.22*Math.sin(i+1)**2;ctx.fillStyle=i%3?'#8e9850':'#bac16c';ctx.fillRect(Math.round(x),Math.round(y),i%3?5:3,i%3?4:2);}ctx.restore();}}
 crowns(ctx,session){super.crowns(ctx,session);const c=session.camera;ctx.save();for(let i=0;i<9;i++){const x=1800+((i*193+this.clock*(7+i%3))%1500),y=2550+((i*137+Math.sin(this.clock*.5+i)*25)%1300);if(x<c.x||x>c.x+session.viewport.width||y<c.y||y>c.y+session.viewport.height)continue;ctx.fillStyle=i%2?'#a3924c88':'#59724599';ctx.fillRect(Math.round(x),Math.round(y),4,2);}ctx.restore();}
 interactionHint(ctx,session){super.interactionHint(ctx,session);const p=session.ctx.bodyCenter();if(this.chest.opened&&!this.shortcutOpen&&Math.hypot(p[0]-this.chest.x,p[1]-this.chest.y)<115){ctx.save();ctx.fillStyle='#eed4a0';ctx.font='16px system-ui';ctx.textAlign='center';ctx.fillText('E · Abrir saída do jardim',this.chest.x,this.chest.y-65);ctx.restore();}}
 map(canvas,session){super.map(canvas,session);const g=canvas.getContext('2d'),s=Math.min(canvas.width/this.terrain.width,canvas.height/this.terrain.height),ox=(canvas.width-this.terrain.width*s)/2,oy=(canvas.height-this.terrain.height*s)/2;g.save();g.translate(ox,oy);for(const m of this.mud){g.fillStyle='#6e6240';g.beginPath();g.ellipse(m.x*s,m.y*s,m.width*.32*s,m.width*.26*s,0,0,Math.PI*2);g.fill();}if(this.shortcutOpen){const gate=this.maze.gate;g.fillStyle='#47563a';g.fillRect((gate.x-gate.w/2-4)*s,(gate.y-gate.h/2-4)*s,(gate.w+8)*s,(gate.h+8)*s);g.strokeStyle='#b4a16d';g.lineWidth=2;g.beginPath();g.moveTo((gate.x-120)*s,gate.y*s);g.lineTo(this.maze.shortcut.x*s,gate.y*s);g.stroke();}g.font='12px system-ui';g.textAlign='center';g.fillStyle='#e2d1a2';for(const r of this.regions)g.fillText(r.name,r.x*s,r.y*s-14);for(const e of this.maze.entrances){g.fillStyle='#b9bd83';g.fillRect(e.x*s-3,e.y*s-3,6,6);}g.restore();}
 hud(ctx,session){super.hud(ctx,session);if(window.ExpeditionHud193)return;const p=session.ctx.bodyCenter(),region=this.regions.find(r=>Math.hypot(p[0]-r.x,p[1]-r.y)<r.r);if(region){ctx.save();ctx.translate(session.camera.x,session.camera.y);ctx.fillStyle='#ddcfa6';ctx.font='14px system-ui';ctx.fillText(region.name,22,session.viewport.height-60);ctx.restore();}}
}
root.ForestScene=ForestScene;
})(window);
