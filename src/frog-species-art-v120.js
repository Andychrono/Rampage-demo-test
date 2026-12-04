/* Candidate assets only. Full generated poses, stable roots, shared material caches. */
(function(root){'use strict';const art=root.FrogSpeciesArt={species:{},bytes:0,ready:false};
art.readyPromise=(async()=>{const response=await fetch('art/enemies/frog-species-v120/registration.json');if(!response.ok)throw Error('As folhas dos sapos não carregaram.');const reg=await response.json();
 for(const[id,set]of Object.entries(reg.species)){const im=new Image();im.src=set.sheet;await im.decode();const frames=[];for(const[findex,f]of set.frames.entries()){
   const k=128/set.referenceWidth,cv=document.createElement('canvas');cv.width=Math.ceil(f.rect[2]*k);cv.height=Math.ceil(f.rect[3]*k);const g=cv.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;g.drawImage(im,...f.rect,0,0,cv.width,cv.height);const d=g.getImageData(0,0,cv.width,cv.height),x=(f.rect[0]-f.anchor[0])*k,y=(f.rect[1]-f.anchor[1])*k;
   for(let i=0;i<d.data.length;i+=4){if(d.data[i+3]<reg.alphaCut){d.data[i+3]=0;continue;}if(id==='glass'){
     const px=i/4%cv.width+x,py=Math.floor(i/4/cv.width)+y,core=(px/13)**2+((py+12)/20)**2<1,eyes=py>22&&d.data[i]>d.data[i+1]*1.1;
     const phase=findex<8?.64:[.64,.60,.50,.38,.32,.44,.56,.64][findex-8];if(!core&&!eyes)d.data[i+3]*=phase;
   }}g.putImageData(d,0,0);
   const sh=document.createElement('canvas');sh.width=cv.width+8;sh.height=cv.height+8;const sg=sh.getContext('2d');sg.filter='blur(.8px)';sg.drawImage(cv,4,4);sg.filter='none';sg.globalCompositeOperation='source-in';sg.fillStyle='#07140c';sg.fillRect(0,0,sh.width,sh.height);art.bytes+=(cv.width*cv.height+sh.width*sh.height)*4;
   frames.push({image:cv,shadow:sh,x,y});
  }art.species[id]={frames,registration:set};
 }art.registration=reg;art.ready=true;return art;
})();
art.draw=function(g,id,frame,x,y,size,angle=0,{shadow=false,opacity=1}={}){const p=this.species[id]?.frames[frame];if(!p)return;const k=size/128;g.save();g.translate(x,y);g.globalAlpha*=opacity;if(shadow){g.translate(5,8);g.scale(1,.62);g.globalAlpha*=.29;}g.rotate(angle);g.imageSmoothingEnabled=false;const im=shadow?p.shadow:p.image;g.drawImage(im,(p.x-(shadow?4:0))*k,(p.y-(shadow?4:0))*k,im.width*k,im.height*k);g.restore();};
})(window);
