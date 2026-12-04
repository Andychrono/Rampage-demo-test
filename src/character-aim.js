/* Continuous click aim; source artwork still renders as one complete character. */
(()=>{'use strict';const cache=new WeakMap();
function angle(x,y,target,fallback=0){const dx=target[0]-x,dy=target[1]-y;return Math.hypot(dx,dy)>1e-6?Math.atan2(dy,dx)-Math.PI/2:fallback;}
function point(canvas,event){const r=canvas.getBoundingClientRect(),s=getComputedStyle(canvas),left=parseFloat(s.borderLeftWidth)||0,right=parseFloat(s.borderRightWidth)||0,top=parseFloat(s.borderTopWidth)||0,bottom=parseFloat(s.borderBottomWidth)||0;return[Math.max(0,Math.min(canvas.width,(event.clientX-r.left-left)*canvas.width/(r.width-left-right))),Math.max(0,Math.min(canvas.height,(event.clientY-r.top-top)*canvas.height/(r.height-top-bottom)))];}
function wrap(api){if(cache.has(api))return cache.get(api);const proxy=Object.create(api),rotate=(p,x,y,a)=>[x+Math.cos(a)*p[0]-Math.sin(a)*p[1],y+Math.sin(a)*p[0]+Math.cos(a)*p[1]];
proxy.sprite=(ctx,kind,i,x,y,size,direction)=>{if(typeof direction!=='number')return api.sprite(ctx,kind,i,x,y,size,direction);ctx.save();ctx.translate(x,y);ctx.rotate(direction);api.sprite(ctx,kind,i,0,0,size,'south');ctx.restore();};
proxy.framePoint=(kind,i,p,x,y,size,direction)=>typeof direction==='number'?rotate(api.framePoint(kind,i,p,0,0,size,'south'),x,y,direction):api.framePoint(kind,i,p,x,y,size,direction);
if(api.emission)proxy.emission=(kind,i,x,y,size,direction)=>{if(typeof direction!=='number')return api.emission(kind,i,x,y,size,direction);const s=api.emission(kind,i,0,0,size,'south');return{...s,point:rotate(s.point,x,y,direction),direction:[-Math.sin(direction),Math.cos(direction)]};};cache.set(api,proxy);return proxy;}
function shot(entry,point){entry.clickPoint=[...point];entry.aimMode='direction';entry.projectileFacing=entry.facing;return entry;}

window.CharacterAim={angle,point,wrap,shot};
})();
