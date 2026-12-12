/* Small, grounded top-down marks. No generated/rejected VFX sheets. */
(function(root){'use strict';const TAU=Math.PI*2;
class CombatFeedback{
 constructor(){this.reset();}
 reset(){this.time=0;this.events=[];this.counts={};}
 emit(kind,x,y,{angle=0,size=1,life=.22}={}){this.events.push({kind,x,y,angle,size,life,age:0});this.counts[kind]=(this.counts[kind]||0)+1;if(this.events.length>100)this.events.shift();}
 step(dt){this.time+=dt;for(const e of this.events)e.age+=dt;this.events=this.events.filter(e=>e.age<e.life);}
 impact(source,x,y,origin){const kind=source==='burn'?'fire-tick':source==='poison'?'poison-tick':['druid','poison-spores'].includes(source)?'poison-hit':['sorcerer','arcane-spark'].includes(source)?'arcane-hit':source==='storm-call'?'zap':source==='frost-crystals'?'ice-hit':'hit';this.emit(kind,x,y,{angle:origin?Math.atan2(y-origin[1],x-origin[0]):0,life:kind==='poison-tick'?.28:.2});}
 ground(ctx,e){if(e.dead||!(e.freeze>0||e.root>0||e.poison>0))return;ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y));const t=this.time;
 if(e.freeze>0){ctx.strokeStyle='#657e85';ctx.lineWidth=1;for(let i=0;i<5;i++){const a=i*TAU/5,dx=Math.round(Math.cos(a)*34),dy=Math.round(Math.sin(a)*30);ctx.fillStyle='#172d3699';ctx.fillRect(dx+2,dy+3,7,4);ctx.fillStyle='#abc6cd';ctx.beginPath();ctx.moveTo(dx,dy-5);ctx.lineTo(dx+4,dy);ctx.lineTo(dx,dy+4);ctx.lineTo(dx-3,dy);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#e0e9dc';ctx.fillRect(dx-1,dy-3,1,3);}}
 if(e.root>0){ctx.strokeStyle='#6c7550';ctx.lineWidth=2;for(let i=0;i<3;i++){const a=i*2.1;ctx.beginPath();ctx.moveTo(Math.cos(a)*28,Math.sin(a)*22);ctx.lineTo(Math.cos(a+.3)*20,Math.sin(a+.3)*16);ctx.lineTo(Math.cos(a)*13,Math.sin(a)*11);ctx.stroke();}}
 if(e.poison>0){for(let i=0;i<3;i++){const a=i*2.4+t*.8,x=Math.round(Math.cos(a)*31),y=Math.round(Math.sin(a)*28);ctx.fillStyle='#405334';ctx.fillRect(x,y,4,3);ctx.fillStyle='#a2b575';ctx.fillRect(x,y,2,1);}}
 ctx.restore();}
 status(ctx,e){if(e.dead||!(e.stun>0||e.poison>0))return;ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y));if(e.stun>0){const t=this.time*5;for(let i=0;i<3;i++){const a=t+i*TAU/3,x=Math.round(Math.cos(a)*34),y=Math.round(Math.sin(a)*31);ctx.fillStyle='#322820';ctx.fillRect(x-3,y-1,7,3);ctx.fillRect(x-1,y-3,3,7);ctx.fillStyle='#d8bf80';ctx.fillRect(x-2,y,5,1);ctx.fillRect(x,y-2,1,5);}}
 if(e.poison>0){for(let i=0;i<2;i++){const u=(this.time*1.4+i*.5)%1,x=Math.round((i?1:-1)*(24+u*7)),y=Math.round(-12-u*18);ctx.globalAlpha=(1-u)*.7;ctx.strokeStyle='#9aad75';ctx.lineWidth=1;ctx.fillStyle='#263520';ctx.fillRect(x-1,y-1,6,6);ctx.strokeRect(x,y,4,4);ctx.fillStyle='#c4cc9b';ctx.fillRect(x+1,y,2,1);}}
 ctx.restore();}
 draw(ctx){for(const e of this.events){if(e.kind==='arcane-hit'&&root.ArcanePilot?.usesAuthoredFrames)continue;const u=Math.min(1,e.age/e.life),f=Math.min(7,Math.floor(u*8)),r=[2,5,8,11,14,16,18,20][f]*e.size;ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y));ctx.rotate(e.angle);ctx.globalAlpha=1-u;
 if(e.kind==='royal-medallion'){
  const radius=22+78*u;
  ctx.strokeStyle='#c8df8e';ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(0,0,radius,0,TAU);ctx.stroke();
  ctx.globalAlpha=(1-u)*.42;ctx.fillStyle='#91ad55';ctx.fill();
 }
 else if(e.kind==='critical'){
  ctx.strokeStyle='#ffcb69';ctx.lineWidth=2;
  for(let i=0;i<5;i++){
   const a=i*TAU/5;
   ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.42,Math.sin(a)*r*.42);
   ctx.lineTo(Math.cos(a)*r*1.65,Math.sin(a)*r*1.65);ctx.stroke();
  }
  ctx.fillStyle='#fff2be';
  if(u<.5)ctx.fillRect(-2,-2,4,4);
 }
 else if(e.kind==='amber-stun'){
  ctx.fillStyle='#ffd58d';
  for(let i=0;i<3;i++){
   const angle=i*TAU/3+u;
   const x=Math.cos(angle)*r,y=Math.sin(angle)*r*.43-u*9;
   ctx.fillRect(x-1,y-3,3,7);ctx.fillRect(x-3,y-1,7,3);
  }
 }
 else if(e.kind==='lifesteal'){
  ctx.fillStyle='#a7d978';
  for(let i=0;i<5;i++){
   const angle=i*TAU/5;
   ctx.fillRect(Math.cos(angle)*r,Math.sin(angle)*r*.65-u*26,3,3);
  }
 }
 else if(e.kind==='push'){ctx.strokeStyle='#a99e7c';ctx.lineWidth=1;for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(-8-r,i*6);ctx.lineTo(-3-r*.4,i*6);ctx.stroke();}}
 else if(e.kind==='zap'){ctx.strokeStyle=f<2?'#edf0dc':'#9eafcf';ctx.lineWidth=f<3?2:1;for(let i=0;i<4;i++){const a=i*TAU/4+f*.1;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a+.35)*r*.5,Math.sin(a+.35)*r*.5);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);ctx.stroke();}}
 else if(e.kind==='freeze-end'||e.kind==='ice-hit'){ctx.fillStyle='#bacdd0';for(let i=0;i<6;i++){const a=i*2.4;ctx.fillRect(Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r),3,2);}}
 else if(e.kind==='fire-tick'){ctx.fillStyle='#d99138';for(let i=0;i<4;i++)ctx.fillRect(Math.round(Math.cos(i*2.4)*r*.6),Math.round(Math.sin(i*2.4)*r*.5-u*10),2,3);}
 else if(e.kind==='poison-hit'||e.kind==='poison-tick'){ctx.strokeStyle='#94ab68';ctx.lineWidth=1;for(let i=0;i<3;i++){const x=Math.round(Math.cos(i*2.1)*r*.7),y=Math.round(Math.sin(i*2.1)*r*.6-u*7);ctx.strokeRect(x,y,2+(i%2),2+(i%2));}}
 else if(e.kind==='player-hit'){ctx.strokeStyle='#ce9c83';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,22+7*u,-.8,.8);ctx.stroke();ctx.fillStyle='#ead4b1';ctx.fillRect(13,-1,4,2);}
 else{ctx.strokeStyle=e.kind==='arcane-hit'?'#c8a8e0':'#e2d7b7';ctx.lineWidth=2;for(let i=0;i<4;i++){const a=i*TAU/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.35,Math.sin(a)*r*.35);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);ctx.stroke();}if(f<3){ctx.fillStyle='#f0e9d1';ctx.fillRect(-2,-2,4,4);}}
 ctx.restore();}}
 snapshot(){return{events:this.events.map(e=>({...e})),counts:{...this.counts}};}
}
root.CombatFeedback=CombatFeedback;
})(window);
