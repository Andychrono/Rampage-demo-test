/* Animated lilac spore smoke, baked once at pixel-art resolution. No gameplay changes. */
(function(root){'use strict';const Base=root.ForestScene,frames=[],count=36,W=144,H=132;
const clamp=n=>Math.max(0,Math.min(1,n));
function lobe(g,x,y,r,seed,color,alpha){
 g.fillStyle=color;g.globalAlpha=alpha;g.beginPath();
 for(let j=0;j<18;j++){const a=j*Math.PI/9,k=1+.13*Math.sin(j*2.1+seed)+.08*Math.cos(j*3.7-seed),px=Math.round(x+Math.cos(a)*r*k),py=Math.round(y+Math.sin(a)*r*.66*k);if(j===0)g.moveTo(px,py);else g.lineTo(px,py);}
 g.closePath();g.fill();
}
function prepare(){if(frames.length)return;
 for(let n=0;n<count;n++){
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),t=n/(count-1)*3,spread=clamp(t/.3),fade=clamp((3-t)/.4),breathe=.96+.04*Math.sin(t*4);
  // Cohesive low cloud: separate overlapping plumes, darker underside, lit upper curls.
  for(let i=0;i<22;i++){
   const a=i*2.399963,r=Math.sqrt((i+.5)/22)*44*spread*fade,life=(t*.6+i*.147)%1;
   const x=72+Math.cos(a)*r+Math.sin(t*1.8+i)*3*spread,y=73+Math.sin(a)*r*.91-5*spread-Math.sin(life*Math.PI)*7;
   const size=(10+(i%4)*1.7)*spread*fade*breathe,alpha=(.23+.08*Math.sin(life*Math.PI))*Math.min(1,t/.12);
   lobe(g,x+2,y+5,size*.94,i,'#30243e',alpha*.48);
   lobe(g,x,y,size,i,'#654b78',alpha*.78);
   lobe(g,x-1,y-2,size*.81,i+1,'#9a78ad',alpha);
   lobe(g,x-2,y-4,size*.45,i+3,'#c5a9d0',alpha*.47);
  }
  // Wisps drift upward within the cloud, then break into individual spores.
  for(let i=0;i<12;i++){
   const u=(t*.43+i*.083)%1,a=i*2.399963,r=(12+u*32)*spread*fade,x=72+Math.cos(a)*r+Math.sin(t*2+i)*4,y=70+Math.sin(a)*r*.8-u*12;
   const alpha=Math.sin(Math.PI*u)*.27*spread*fade;lobe(g,x,y,(4+u*4)*spread*fade,i+7,'#b59ac6',alpha);
   g.globalAlpha=alpha*1.6;g.fillStyle=i%3?'#cdb4db':'#866394';g.fillRect(Math.round(x-1),Math.round(y-3),1+i%2,1);
  }
  frames.push(cv);
 }
}
const fx={prepare,frames,get bytes(){return frames.length*W*H*4;},draw(g,gas){
 if(gas.age<0||gas.age>=3||gas.radius<=0)return;prepare();const f=clamp(gas.age/3)*(count-1),i=Math.floor(f),blend=f-i,width=264,height=width*H/W;
 g.save();g.imageSmoothingEnabled=false;g.globalAlpha*=1-blend;g.drawImage(frames[i],gas.x-width/2,gas.y-height*73/H,width,height);g.restore();
 if(blend>0&&i+1<count){g.save();g.imageSmoothingEnabled=false;g.globalAlpha*=blend;g.drawImage(frames[i+1],gas.x-width/2,gas.y-height*73/H,width,height);g.restore();}
}};
class ForestScene extends Base{
 async prepare(){await super.prepare();fx.prepare();return this;}
 ground(g,c,w,h){super.ground(g,c,w,h);for(const gas of this.paralyticGas||[])if(gas.x>=c.x-150&&gas.x<=c.x+w+150&&gas.y>=c.y-150&&gas.y<=c.y+h+150)fx.draw(g,gas);}
}
root.ParalyticSporeFX=fx;root.ForestScene=ForestScene;
})(window);
