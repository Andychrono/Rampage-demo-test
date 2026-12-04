/* Cached ground rings and separate foreground droplets; no runtime filters. */
(function(root){'use strict';const waves=[],splashes=[];
for(let frame=0;frame<16;frame++){
 const u=frame/15,cv=document.createElement('canvas');cv.width=160;cv.height=112;const g=cv.getContext('2d'),r=20+u*54;g.translate(80,56);g.lineWidth=2;
 for(const [a,b]of [[.1,1.5],[1.8,3.5],[3.9,5.9]]){g.strokeStyle='#18251fce';g.beginPath();g.ellipse(1,3,r,r*.63,0,a,b);g.stroke();g.strokeStyle='#b7bd938f';g.beginPath();g.ellipse(0,0,r,r*.63,0,a,b);g.stroke();}
 waves.push(cv);
 const sp=document.createElement('canvas');sp.width=128;sp.height=110;const s=sp.getContext('2d');s.translate(64,68);
 if(u<.8)for(let i=0;i<9;i++){const a=i*2.39996,d=12+u*(44+i%3*10),x=Math.cos(a)*d,y=Math.sin(a)*d*.62-Math.sin(u/.8*Math.PI)*(12+i%4*5),size=i%3===0?6:4;s.fillStyle='#18251fde';s.fillRect(Math.round(x)+1,Math.round(y)+2,size,size+1);s.fillStyle=i%3?'#b3bda5':'#d3d0b6';s.fillRect(Math.round(x),Math.round(y),size,size);s.fillStyle='#d6d4b8';s.fillRect(Math.round(x),Math.round(y),2,1);}
 splashes.push(sp);
}
const sole=document.createElement('canvas');sole.width=24;sole.height=32;const sg=sole.getContext('2d');sg.fillStyle='#25271cbb';sg.beginPath();sg.ellipse(12,11,5,8,0,0,Math.PI*2);sg.fill();sg.fillRect(8,20,8,5);
class ForestFootFX{
 constructor(){this.reset();}
 reset(){this.waves=[];this.marks=[];this.side=1;this.metrics={steps:0,entries:0,slimeRipples:0};}
 ripple(x,y,size=1,kind='step'){this.waves.push({x,y,size,age:0,kind});if(this.waves.length>64)this.waves.shift();if(kind==='entry')this.metrics.entries++;if(kind==='slime')this.metrics.slimeRipples++;}
 step(x,y,angle){this.side*=-1;const fx=x-Math.sin(angle)*25+Math.cos(angle)*this.side*30,fy=y+Math.cos(angle)*25+Math.sin(angle)*this.side*30;this.ripple(fx,fy,1.12);this.marks.push({x:fx,y:fy,angle,age:0});if(this.marks.length>64)this.marks.shift();this.metrics.steps++;}
 update(dt){for(const w of this.waves)w.age+=dt;for(const m of this.marks)m.age+=dt;this.waves=this.waves.filter(w=>w.age<.85);this.marks=this.marks.filter(m=>m.age<1.8);}
 visible(o,c,w,h){return o.x>c.x-100&&o.x<c.x+w+100&&o.y>c.y-100&&o.y<c.y+h+100;}
 draw(g,c,w,h){for(const m of this.marks){if(!this.visible(m,c,w,h))continue;g.save();g.globalAlpha*=.7*(1-m.age/1.8);g.translate(m.x,m.y);g.rotate(m.angle);g.drawImage(sole,-12,-16);g.restore();}for(const o of this.waves){if(!this.visible(o,c,w,h))continue;g.save();g.globalAlpha*=Math.min(1,(.85-o.age)*2.4);const size=o.size;g.drawImage(waves[Math.min(15,Math.floor(o.age/.85*16))],o.x-80*size,o.y-56*size,160*size,112*size);g.restore();}}
 drawFront(g,c,w,h){for(const o of this.waves){if(o.age>.48||!this.visible(o,c,w,h))continue;g.save();g.globalAlpha*=Math.min(1,(.48-o.age)*6);const z=o.size;g.drawImage(splashes[Math.min(15,Math.floor(o.age/.6*16))],o.x-64*z,o.y-68*z,128*z,110*z);g.restore();}}
 snapshot(){return{waves:this.waves.length,marks:this.marks.length,...this.metrics};}
}
root.ForestFootFX=ForestFootFX;
})(window);
