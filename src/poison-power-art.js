/* Candidate Poison Spores lifecycle; basic Druid projectile remains separate. */
(function(root){'use strict';let registration,ready=false,error=null;const frames=[];
const readyPromise=fetch('art/power-rework-20261124/poison/registration.json').then(r=>{if(!r.ok)throw Error('Registro dos Esporos indisponível');return r.json();}).then(async data=>{registration=data;const image=new Image();image.src=data.sheet;await image.decode();for(const f of data.frames){const canvas=document.createElement('canvas');canvas.width=f.rect[2];canvas.height=f.rect[3];canvas.getContext('2d').drawImage(image,...f.rect,0,0,canvas.width,canvas.height);frames.push({canvas,pivot:f.pivot});}ready=true;}).catch(e=>{error=e.message;throw e;});
function draw(ctx,index,x,y,angle,width,alpha=1){const item=frames[index];if(!item)return;const h=width*item.canvas.height/item.canvas.width;ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);ctx.drawImage(item.canvas,-item.pivot[0]*width,-item.pivot[1]*h,width,h);ctx.restore();}
function shadow(ctx,x,y,width,alpha){ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle='#142016';ctx.beginPath();ctx.ellipse(x+2,y+8,width*.13,width*.045,0,0,Math.PI*2);ctx.fill();ctx.restore();}
function bolt(ctx,o){if(!ready)return;shadow(ctx,o.x,o.y,registration.width,.21);draw(ctx,4+Math.floor(o.age*16)%8,o.x,o.y,o.angle,registration.width);}
function event(engine,kind,x,y,angle,options={}){engine.poisonEvents??=[];engine.poisonEvents.push({visualScale:engine.stats?.area||1,kind,x,y,angle,age:0,life:kind==='launch'?.16:kind==='hit'?.58:.24,...options});if(engine.poisonEvents.length>256)engine.poisonEvents.shift();}
// Sample elapsed flight, not rendered frames, and never consume the build's random sequence.
function trail(engine,o){const end=o.screenBounded?o.age:Math.min(o.age,o.life);let next=o.nextPoisonTrailAt??.045;
 for(let count=0;next<=end+1e-8&&count<48;next+=.045,count++){
  const distance=next*o.speed,index=Math.round(next/.045);
  event(engine,'mist',o.origin.x+Math.cos(o.angle)*distance,o.origin.y+Math.sin(o.angle)*distance,o.angle,{age:Math.max(0,o.age-next),life:Math.min(.52,156/o.speed),seed:index});
 }
 o.nextPoisonTrailAt=next;
}
function mist(ctx,x,y,u,seed=0,opacity=1){const fade=Math.sin(Math.PI*Math.min(.999,u))**.65,spread=4+u*8;
 ctx.save();ctx.globalAlpha*=opacity*fade;ctx.translate(Math.round(x),Math.round(y-u*6));
 // Overlapping, stepped lobes: darker underside and restrained green highlights.
 const lobes=[[-.5,0,1],[.35,-.35,.8],[.3,.45,.65]];
 for(let i=0;i<lobes.length;i++){const [lx,ly,k]=lobes[i],drift=Math.sin(seed*2.1+i+u*4)*2,px=Math.round(lx*spread+drift),py=Math.round(ly*spread),r=Math.round(spread*k);
  ctx.fillStyle='#263b24';ctx.globalAlpha=opacity*fade*.28;ctx.fillRect(px-r,py-r*.5+3,r*2,r);
  ctx.fillStyle='#6f9142';ctx.globalAlpha=opacity*fade*.28;ctx.fillRect(px-r,py-r*.5,r*2,r);ctx.fillRect(px-r+2,py-r*.5-2,Math.max(2,r*2-4),r+4);
  ctx.fillStyle='#b0c875';ctx.globalAlpha=opacity*fade*.22;ctx.fillRect(px-r+2,py-r*.5-2,Math.max(2,r),2);
 }
 ctx.fillStyle='#bfd58d';ctx.globalAlpha=opacity*fade*.7;const px=Math.round(Math.sin(seed*1.7)*spread),py=Math.round(-u*12);ctx.fillRect(px,py,2,2);ctx.restore();
}
function rupture(ctx,e,u){const spread=Math.min(1,u/.42),fade=(1-u)**.75;ctx.save();
 for(let i=0;i<9;i++){const angle=e.angle+i*2.399963,r=(18+(i%3)*9)*spread,px=Math.round(e.x+Math.cos(angle)*r),py=Math.round(e.y+Math.sin(angle)*r*.7-Math.sin(spread*Math.PI)*6),w=i%3===0?4:3;
  ctx.globalAlpha=fade*.7;ctx.fillStyle='#263b24';ctx.fillRect(px+1,py+3,w+1,2);ctx.fillStyle='#739b46';ctx.fillRect(px,py,w,w);ctx.fillStyle='#c5db8a';ctx.fillRect(px,py,Math.max(1,w-2),1);
 }
 ctx.restore();for(let i=0;i<4;i++){const a=e.angle+i*1.7,r=10+spread*13;mist(ctx,e.x+Math.cos(a)*r,e.y+Math.sin(a)*r*.65,Math.min(.999,u),i,.9);}
}
function cast(engine,id,p,angle){if(id==='poison-spores')event(engine,'launch',p.x,p.y,angle);}
function contact(engine,x,y,angle){event(engine,'hit',x,y,angle);}
function fade(engine,o){event(engine,'fade',o.x,o.y,o.angle);}
function step(engine,dt){for(const e of engine.poisonEvents||[])e.age+=dt;engine.poisonEvents=(engine.poisonEvents||[]).filter(e=>e.age<e.life);}
function effects(engine,ctx){for(const original of engine.poisonEvents||[]){const scale=original.profile==='basic'?1:original.visualScale||(engine.stats?.area??1),e={...original,x:0,y:0,...(original.speed?{speed:original.speed/scale}:{})};ctx.save();ctx.translate(original.x,original.y);ctx.scale(scale,scale);try{const u=Math.min(.999,e.age/e.life);if(e.kind==='mist'){mist(ctx,e.x,e.y,u,e.seed);continue;}if(e.kind==='launch'){draw(ctx,Math.floor(u*4),e.x,e.y,e.angle,72,1-u*.3);continue;}const hit=e.kind==='hit';shadow(ctx,e.x,e.y,registration.impactWidth,(1-u)*.12);if(hit)rupture(ctx,e,u);draw(ctx,hit?12+Math.min(3,Math.floor(e.age/.08)):14+Math.min(1,Math.floor(u*2)),e.x,e.y,e.angle,hit?registration.impactWidth:100,1-u);}finally{ctx.restore();}}}
root.PoisonPowerArt={readyPromise,bolt,cast,contact,fade,trail,step,effects,get ready(){return ready},get error(){return error},get registration(){return registration}};
})(window);
