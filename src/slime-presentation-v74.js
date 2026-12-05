/* Cached material/contact shadows and visual jump weight. No camera zoom or live filters. */
(function(root){'use strict';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
function height(phase,full=false){const t=clamp((phase-(full?0:.2))/(full?1:.55));if(t===0||t===1)return 0;return t<.4?1-Math.pow(1-t/.4,2):1-Math.pow((t-.4)/.6,2.6);}
const contact=document.createElement('canvas');contact.width=128;contact.height=64;const cg=contact.getContext('2d');cg.scale(1,.5);const gradient=cg.createRadialGradient(64,64,8,64,64,62);gradient.addColorStop(0,'#07120be0');gradient.addColorStop(.5,'#08170f90');gradient.addColorStop(1,'#08170f00');cg.fillStyle=gradient;cg.fillRect(0,0,128,128);
function prepare(art){for(const family of Object.values(art))for(const cycle of Object.values(family))for(const pose of cycle){
 const original=pose.image,shadow=document.createElement('canvas');shadow.width=original.width;shadow.height=original.height;const g=shadow.getContext('2d');g.drawImage(original,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#09170d';g.fillRect(0,0,shadow.width,shadow.height);pose.shadow=shadow;
 // Keep the source palette and its wet highlights; only a subtle earth-toned material shade.
 const lit=document.createElement('canvas');lit.width=original.width;lit.height=original.height;const l=lit.getContext('2d');l.drawImage(original,0,0);l.globalCompositeOperation='source-atop';const material=l.createLinearGradient(0,0,0,lit.height);material.addColorStop(0,'#e4d7b00b');material.addColorStop(.45,'#25392b03');material.addColorStop(1,'#10211739');l.fillStyle=material;l.fillRect(0,0,lit.width,lit.height);pose.material=lit;
}}
function visual(e){const a=e.action,preparing=a&&['stomp-prep','spit','fury-prep','hive-slam-prep'].includes(a.kind),recovering=a?.kind==='recover'&&a.after==='stomp',kind=e.jumping||preparing||recovering?'hop':'crawl',phase=preparing?clamp(a.age/a.duration)*.18:recovering?.83+clamp(a.age/a.duration)*.17:e.jumping?(['stomp-air','bomb-air','hive-slam-air'].includes(a?.kind)?.18+clamp(e.jumpTimer/e.jumpDuration)*.65:clamp(e.jumpTimer/e.jumpDuration)):((e.crawlAge||0)/1.2)%1;
 const size=(e.renderSize||58)*(e.bodyInflation||1),z=clamp(e.jumpZ||0),heavy=e.slimeType==='big'||e.slimeType==='hive'&&Boolean(e.milestoneElite),air=z*(heavy?42:a?.kind==='bomb-air'?34:20)*size/58,zoom=1+z*(heavy?.075:.11),age=e.landingAge??999,settle=age<.25?Math.sin(clamp(age/.25)*Math.PI)*Math.exp(-age*5):0;
 let squash=0,lean=0,rock=0;
 const progress=a?clamp(a.age/a.duration):0;
 switch(a?.kind){
  case 'hive-slam-prep':
  case 'stomp-prep': {
   const weight=Math.sin(progress*Math.PI*.82);
   squash=weight*.24;
   lean=-size*.045*weight;
   break;
  }
  case 'hive-slam-air':
  case 'stomp-air':
   squash=-.13*Math.sin(progress*Math.PI);
   break;
  case 'fury-prep':
   squash=.23*progress;
   lean=-size*.10*progress;
   break;
  case 'fury':
   squash=-.21*Math.sin(progress*Math.PI);
   lean=size*.09*Math.sin(progress*Math.PI);
   break;
  case 'spit': {
   const breath=Math.sin(progress*Math.PI/2);
   squash=breath*.19;
   lean=-size*.12*breath;
   break;
  }
  case 'recover':
   if(a.after==='spit'){
    const recoil=Math.pow(1-progress,2);
    squash=-.18*recoil;
    lean=size*.12*recoil;
   }
   break;
  case 'inflate':
   squash=.12*progress+.045*progress*Math.sin(progress*Math.PI*6);
   rock=.075*progress*Math.sin(progress*Math.PI*5);
   break;
  case 'bomb-air':
   squash=-.16*Math.sin(progress*Math.PI);
   break;
 }
 return{kind,frame:Math.min(15,Math.floor(phase*16)),size,air,z,zoom,lean,rock,
  sx:zoom*(1+settle*(heavy?.17:.11)+squash*.85),
  sy:zoom*(1-settle*(heavy?.14:.09)-squash)};
}
function shadow(g,e,pose,v,light){const sun=light?.shadow||{dx:18,dy:25,shear:-.16,flatten:.69,stretch:1,gain:1.12},scale=v.size/128,offset=v.size/150+v.air/100;
 g.save();g.globalAlpha*=clamp(.3*sun.gain*(1-v.z*.55),0,.45);g.translate(e.x+sun.dx*offset,e.y+sun.dy*offset);g.transform(sun.stretch,0,sun.shear,sun.flatten,0,0);g.rotate(e.angle+(v.rock||0));g.translate(0,v.lean||0);g.scale(v.sx/v.zoom||1,v.sy/v.zoom||1);g.drawImage(pose.shadow||pose.image,pose.x*scale,pose.y*scale,pose.image.width*scale,pose.image.height*scale);g.restore();
 const w=v.size*(1-v.z*.25),compression=Math.max(0,1-(v.sy/v.zoom||1));
 g.save();g.globalAlpha*=(.72+compression*.22)*(1-v.z*.83);g.drawImage(contact,e.x-w*.56,e.y-w*.24,w*1.12,w*.48);g.restore();
}
root.SlimePresentation={height,prepare,visual,shadow};
})(window);
