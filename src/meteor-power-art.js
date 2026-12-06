/* Two independent animations share one contact: sky rock, then flat molten ground. */
(function(root){'use strict';let registration,ready=false,error=null;const frames=[],groundContacts=[];
async function loadGroup(path,limit,offset=0){const r=await fetch(path);if(!r.ok)throw Error('Animacao do Meteoro indisponivel');const data=await r.json(),image=new Image();image.src=data.sheet;await image.decode();const selected=limit?data.frames.slice(offset,offset+limit):data.frames.slice(offset);return{data,selected,prepared:selected.map(f=>{const canvas=document.createElement('canvas');canvas.width=f.rect[2];canvas.height=f.rect[3];const g=canvas.getContext('2d');g.drawImage(image,...f.rect,0,0,canvas.width,canvas.height);const pixels=g.getImageData(0,0,canvas.width,canvas.height);for(let i=3;i<pixels.data.length;i+=4)if(pixels.data[i]<96)pixels.data[i]=0;g.putImageData(pixels,0,0);return{canvas,pivot:f.pivot};})};}
const readyPromise=Promise.all([loadGroup('art/power-rework-20261124/meteor/flames-registration-v39.json'),loadGroup('art/power-rework-20261124/meteor/fiery-registration-v38.json',4,4),loadGroup('art/power-rework-20261124/meteor/ground-registration-v37.json')]).then(([fall,strike,ground])=>{frames.push(...fall.prepared,...strike.prepared,...ground.prepared);groundContacts.push(...frames.map((frame,index)=>{if(index<8)return null;const canvas=document.createElement('canvas');canvas.width=frame.canvas.width;canvas.height=frame.canvas.height;const g=canvas.getContext('2d');g.drawImage(frame.canvas,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#493b29';g.fillRect(0,0,canvas.width,canvas.height);return canvas;}));registration={falling:fall.data.sheet,impact:strike.data.sheet,ground:ground.data.sheet,frames:[...fall.selected,...strike.selected,...ground.selected],fallFrames:4,impactFrames:4,groundFrames:16};ready=true;}).catch(e=>{error=e.message;throw e;});
const clamp=v=>Math.max(0,Math.min(1,v));
function phase(z){const t=z.age-z.delay,left=z.life-t;if(t<0)return{stage:'fall',layer:'sky',index:Math.min(3,Math.floor(clamp(z.age/z.delay)*4)),alpha:1};if(t<.28)return{stage:'impact',layer:'ground',index:8+Math.min(3,Math.floor(t/.28*4)),alpha:1};if(left>.8)return{stage:'magma',layer:'ground',index:12+Math.floor((t-.28)*8)%8,alpha:1};return{stage:'cool',layer:'ground',index:20+Math.min(3,Math.floor((.8-left)/.8*4)),alpha:clamp(left/.18)};}
function skyPhase(z){const t=z.age-z.delay;if(t<0)return phase(z);if(t<.28)return{stage:'strike',layer:'sky',index:4+Math.min(3,Math.floor(t/.28*4)),alpha:clamp((.28-t)/.07)};return null;}
function position(z){const q=clamp(z.age/z.delay);if(q>=1)return{x:z.x,y:z.y};const start=Number.isFinite(z.skyStartY)?z.skyStartY:(root.IslandSession?.camera?.y??z.y-540)-100*z.radius/78;const descent=Math.pow(q,2.1);return{x:z.x-175*(1-descent)*z.radius/78,y:start+(z.y-start)*descent};}
function sprite(ctx,p,at,width){const f=frames[p.index],height=width*f.canvas.height/f.canvas.width;ctx.save();ctx.globalAlpha*=p.alpha;ctx.imageSmoothingEnabled=false;ctx.drawImage(f.canvas,Math.round(at.x-f.pivot[0]*width),Math.round(at.y-f.pivot[1]*height),width,height);ctx.restore();}
function ground(ctx,z){
 if(!ready||!z.fired||z.age<z.delay)return;
 const p=phase(z),scale=z.radius/78;
 if(p.alpha<=0)return;
 const f=frames[p.index],w=204*scale,h=w*f.canvas.height/f.canvas.width;
 ctx.save();
 ctx.globalAlpha*=p.alpha*.38;
 ctx.globalCompositeOperation='multiply';
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(groundContacts[p.index],Math.round(z.x-f.pivot[0]*w),Math.round(z.y+4-f.pivot[1]*h),w,h);
 ctx.restore();
 sprite(ctx,p,z,196*scale);
}
function upper(ctx,z){if(!ready)return;const p=skyPhase(z);if(!p||p.alpha<=0||(z.age>=z.delay&&!z.fired))return;sprite(ctx,p,z.age<z.delay?position(z):z,(z.age<z.delay?200:196)*z.radius/78);}
root.MeteorPowerArt={readyPromise,phase,skyPhase,position,ground,upper,get ready(){return ready},get error(){return error},get registration(){return registration}};
})(window);
