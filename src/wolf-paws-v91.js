/* Replace only the two ambiguous folded-paw poses. Keep all other frame objects intact. */
(function(root){'use strict';const art=root.WolfArt,ready=art.readyPromise;
art.readyPromise=(async()=>{await ready;const r=await fetch('art/enemies/wolves-paws-v91/registration.json');if(!r.ok)throw Error('A correção das patas não carregou');const registration=await r.json();
for(const f of registration.families){const family=art.families[f.id],im=new Image();im.src=f.sheet;await im.decode();const k=128/f.referenceWidth;
for(const p of f.frames){const cv=document.createElement('canvas');cv.width=Math.ceil(p.rect[2]*k);cv.height=Math.ceil(p.rect[3]*k);const g=cv.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=true;g.drawImage(im,...p.rect,0,0,cv.width,cv.height);const d=g.getImageData(0,0,cv.width,cv.height);for(let i=3;i<d.data.length;i+=4)d.data[i]=d.data[i]<registration.alphaCut?0:255;g.putImageData(d,0,0);const shadow=document.createElement('canvas');shadow.width=cv.width;shadow.height=cv.height;const sg=shadow.getContext('2d');sg.drawImage(cv,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle='#0b170f';sg.fillRect(0,0,cv.width,cv.height);
const index=family.steadyStart+p.playbackIndex,old=family.frames[index];art.bytes-=old.image.width*old.image.height*8;art.bytes+=cv.width*cv.height*8;family.frames[index]={image:cv,shadow,x:(p.rect[0]-p.anchor[0])*k,y:(p.rect[1]-p.anchor[1])*k};family.variants.delete(index+':hit');family.variants.delete(index+':freeze');}}
art.pawFixRegistration=registration;return art;})();
})(window);
