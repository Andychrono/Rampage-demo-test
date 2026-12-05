/* Wandering Flames candidate: traveling fire, grounded burn loop and extinction. */
(function(root){'use strict';let registration,ready=false,error=null;const frames=[];
const readyPromise=fetch('art/power-rework-20261124/wandering-flames/registration.json').then(r=>{if(!r.ok)throw Error('Registro das Chamas indisponível');return r.json();}).then(async data=>{registration=data;const image=new Image();image.src=data.sheet;await image.decode();for(const f of data.frames){const canvas=document.createElement('canvas');canvas.width=f.rect[2];canvas.height=f.rect[3];canvas.getContext('2d').drawImage(image,...f.rect,0,0,canvas.width,canvas.height);frames.push({canvas,pivot:f.pivot});}ready=true;}).catch(e=>{error=e.message;throw e;});
function draw(ctx,index,x,y,angle,width,alpha=1,heightRatio=1){const f=frames[index];if(!f)return;const h=width*f.canvas.height/f.canvas.width*heightRatio;ctx.save();ctx.globalAlpha*=alpha;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);ctx.imageSmoothingEnabled=false;ctx.drawImage(f.canvas,-f.pivot[0]*width,-f.pivot[1]*h,width,h);ctx.restore();}
function shadow(ctx,x,y,width,alpha=.2){ctx.save();ctx.fillStyle='#23170f';ctx.globalAlpha*=alpha;ctx.beginPath();ctx.ellipse(x+2,y+7,width*.16,width*.045,0,0,Math.PI*2);ctx.fill();ctx.restore();}
function embers(ctx,x,y,angle,age,speed){const length=Math.min(90,Math.max(0,age*speed));ctx.save();for(let i=0;i<6;i++){const u=(age*2+i/6)%1,d=length*u,side=Math.sin(i*2.4+age*5)*(2+u*5),px=x-Math.cos(angle)*d-Math.sin(angle)*side,py=y-Math.sin(angle)*d+Math.cos(angle)*side-u*4;ctx.globalAlpha=(1-u)*.55;ctx.fillStyle=i%2?'#d18a45':'#efc477';ctx.fillRect(Math.round(px),Math.round(py),i%3?2:3,2);}ctx.restore();}
function hotTrail(ctx,o){const length=Math.min(110,o.age*o.speed);if(length<3)return;ctx.save();ctx.translate(Math.round(o.x),Math.round(o.y));ctx.rotate(o.angle);
 for(const [width,color,alpha] of [[8,'#6e2819',.5],[4.5,'#ce692e',.6],[1.5,'#efb85c',.65]]){ctx.fillStyle=color;ctx.globalAlpha=alpha;ctx.beginPath();for(const side of [1,-1])for(let j=0;j<=14;j++){const u=side===1?j/14:1-j/14,x=-length*u,y=Math.sin(o.age*23-u*10)*3*Math.sin(u*Math.PI)+side*width*(1-u)**.8;if(side===1&&j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fill();}ctx.restore();}
function bolt(ctx,o){if(!ready)return;shadow(ctx,o.x,o.y,registration.flightWidth);hotTrail(ctx,o);embers(ctx,o.x,o.y,o.angle,o.age,o.speed);draw(ctx,4+Math.floor(o.age*16)%4,o.x,o.y,o.angle,registration.flightWidth);}
function ground(engine,ctx,z){
 if(!ready)return;
 const t=z.age-z.delay,left=z.life-t;
 if(t<0||left<=0)return;
 const fade=Math.min(1,t/.10,left/.26);
 const scale=z.radius/23, width=registration.groundWidth*scale;
 const from=z.trailFrom;
 if(from&&from.expires>engine.time){
  const dx=z.x-from.x,dy=z.y-from.y,length=Math.hypot(dx,dy);
  if(length>0&&length<z.radius*3){
   const heat=fade*Math.min(1,(from.expires-engine.time)/.26);
   ctx.save();
   ctx.globalAlpha*=heat;
   ctx.translate(from.x,from.y);
   ctx.rotate(Math.atan2(dy,dx));
   ctx.fillStyle='#642615';
   ctx.beginPath();
   ctx.ellipse(length*.5,0,length*.64,6*scale,0,0,Math.PI*2);
   ctx.fill();
   ctx.fillStyle='#d95a27';
   ctx.beginPath();
   ctx.ellipse(length*.5,0,length*.55,2.8*scale,0,0,Math.PI*2);
   ctx.fill();
   ctx.fillStyle='#ffb24a';
   ctx.fillRect(length*.24,-scale,length*.52,1.4*scale);
   ctx.restore();
  }
 }
 const phase=((Math.floor(z.x*.11+z.y*.17)%4)+4)%4;
 const index=left<.32?12+Math.min(3,Math.floor((.32-left)/.08)):8+(Math.floor(t*12)+phase)%4;
 shadow(ctx,z.x,z.y,width,.16*fade);
 draw(ctx,index,z.x,z.y,0,width*(.9+phase*.06),fade,registration.groundHeightRatio*(.85+phase*.1));
 ctx.save();
 ctx.fillStyle='#ffd18a';
 for(let i=0;i<2;i++){
  const rise=(t*1.7+phase*.21+i*.46)%1;
  ctx.globalAlpha=fade*(1-rise)*.72;
  ctx.fillRect(Math.round(z.x+(-6+i*12+rise*7)*scale),Math.round(z.y-(5+rise*16)*scale),2,2);
 }
 ctx.restore();
}
function emit(engine,kind,x,y,angle){engine.flameEvents??=[];engine.flameEvents.push({visualScale:engine.stats?.area||1,kind,x,y,angle,age:0,life:kind==='launch'?.16:.22});if(engine.flameEvents.length>64)engine.flameEvents.shift();}
function cast(engine,id,p,angle){if(id==='wandering-flames')emit(engine,'launch',p.x,p.y,angle);}
function contact(engine,x,y,angle){emit(engine,'contact',x,y,angle);}
function step(engine,dt){for(const e of engine.flameEvents||[])e.age+=dt;engine.flameEvents=(engine.flameEvents||[]).filter(e=>e.age<e.life);}
function effects(engine,ctx){for(const original of engine.flameEvents||[]){const scale=original.profile==='basic'?1:original.visualScale||(engine.stats?.area??1),e={...original,x:0,y:0,...(original.speed?{speed:original.speed/scale}:{})};ctx.save();ctx.translate(original.x,original.y);ctx.scale(scale,scale);try{const u=e.age/e.life;if(e.kind==='launch')draw(ctx,Math.min(3,Math.floor(u*4)),e.x,e.y,e.angle,72,1-u*.25);else{ctx.save();for(let i=0;i<6;i++){const a=e.angle+i*2.399963,r=4+u*(10+i%3*5);ctx.globalAlpha=1-u;ctx.fillStyle=i%2?'#e5ae66':'#b65b2f';ctx.fillRect(Math.round(e.x+Math.cos(a)*r),Math.round(e.y+Math.sin(a)*r*.7-u*5),2,2);}ctx.restore();}}finally{ctx.restore();}}}
root.FlamePowerArt={readyPromise,bolt,ground,cast,contact,step,effects,get ready(){return ready},get error(){return error},get registration(){return registration}};
})(window);
