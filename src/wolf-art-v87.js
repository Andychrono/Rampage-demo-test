/* Original atlas frames, registered on the torso; rigid rotation, no limb deformation. */
(function(root){'use strict';const art={families:{},ready:false,bytes:0};
art.readyPromise=(async()=>{const r=await fetch('art/enemies/wolves-v87/registration.json');if(!r.ok)throw Error('Registro dos lobos indisponível');const reg=await r.json();if(reg.families.length!==3)throw Error('Faltam folhas dos três lobos');art.registration=reg;
 for(const f of reg.families){const im=new Image();im.src=f.sheet;await im.decode();art.families[f.id]={frames:[],variants:new Map()};
  for(const p of f.frames){const k=128/f.referenceWidth,cv=document.createElement('canvas');cv.width=Math.ceil(p.rect[2]*k);cv.height=Math.ceil(p.rect[3]*k);const g=cv.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;g.drawImage(im,...p.rect,0,0,cv.width,cv.height);const d=g.getImageData(0,0,cv.width,cv.height);for(let i=3;i<d.data.length;i+=4)d.data[i]=d.data[i]<reg.alphaCut?0:255;g.putImageData(d,0,0);
   const shadow=document.createElement('canvas');shadow.width=cv.width;shadow.height=cv.height;const sg=shadow.getContext('2d');sg.drawImage(cv,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle='#0b170f';sg.fillRect(0,0,cv.width,cv.height);
   art.families[f.id].frames.push({image:cv,shadow,x:(p.rect[0]-p.anchor[0])*k,y:(p.rect[1]-p.anchor[1])*k});art.bytes+=cv.width*cv.height*8;
  }
 }art.ready=true;return art;
})();
art.pose=function(e){const mode=e.wolfMode||'idle';if(e.wolfManualFrame!==undefined)return this.families[e.wolfVariant].frames[e.wolfManualFrame];let frame;
 if(mode==='bite'){const a=e.action,u=a?Math.max(0,Math.min(.999,a.age/a.duration)):0;frame=20+(a?.kind==='wolf-prep'?0:a?.kind==='wolf-recover'?3:1+Math.min(1,Math.floor(u*2)));}
 else if(mode==='idle')frame=Math.floor((e.animationAge||0)/1.6*4)%4;
 else frame=(mode==='run'?12:4)+Math.floor((e.wolfPhase||0)*8)%8;
 return this.families[e.wolfVariant||'gray'].frames[frame];
};
art.image=function(family,pose,kind){if(!kind)return pose.image;const f=this.families[family],key=f.frames.indexOf(pose)+':'+kind;if(f.variants.has(key))return f.variants.get(key);const cv=document.createElement('canvas');cv.width=pose.image.width;cv.height=pose.image.height;const g=cv.getContext('2d');g.filter=kind==='spectral'?'grayscale(1) sepia(1) saturate(2.4) hue-rotate(152deg) brightness(1.45)':kind==='hit'?'brightness(1.7)':'saturate(.35) brightness(1.16)';g.drawImage(pose.image,0,0);g.filter='none';if(f.variants.size>=24)f.variants.delete(f.variants.keys().next().value);f.variants.set(key,cv);return cv;};
art.draw=function(g,e,shadow=false,light){const p=this.pose(e),k=(e.renderSize||128)/128;g.save();g.imageSmoothingEnabled=false;
 if(shadow){const sun=light?.shadow||{dx:18,dy:25,shear:-.16,flatten:.69,gain:1.12};g.globalAlpha*=.25*(sun.gain||1);g.translate(e.x+sun.dx*.3,e.y+sun.dy*.3);g.transform(1,0,sun.shear*.4,.78,0,0);}else g.translate(e.x,e.y);
 g.rotate(e.angle||0);const im=shadow?p.shadow:this.image(e.wolfVariant,p,e.spectral?'spectral':e.flash>0?'hit':e.freeze>0?'freeze':null);g.drawImage(im,p.x*k,p.y*k,im.width*k,im.height*k);g.restore();
};root.WolfArt=art;
})(window);
