/* Candidate inventory images only; this module is not loaded by gameplay. */
(function(root){'use strict';const art=root.EquipmentArt123={ready:false,frames:{},bytes:0};
art.readyPromise=(async()=>{const r=await fetch('art/equipment-v123/registration.json');if(!r.ok)throw Error('Não foi possível carregar o índice das artes.');const reg=await r.json();art.registration=reg;
 for(const[group,atlas]of Object.entries(reg.atlases)){const im=new Image();im.src=atlas.file;await im.decode();for(const id of atlas.items){const item=reg.items[id],c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;const k=120/Math.max(item.rect[2],item.rect[3]),w=item.rect[2]*k,h=item.rect[3]*k;g.drawImage(im,...item.rect,(128-w)/2,(128-h)/2,w,h);const data=g.getImageData(0,0,128,128);for(let i=3;i<data.data.length;i+=4)if(data.data[i]<reg.alphaCut)data.data[i]=0;g.putImageData(data,0,0);art.frames[id]=c;art.bytes+=128*128*4;}}
 for(const [id,model] of [['elmo-da-guarda-gelatinosa','elmo-de-ferro'],['botas-da-corte-gelatinosa','botas-reforcadas']]){
  if(!art.frames[model])continue;
  const frame=document.createElement('canvas');frame.width=frame.height=128;
  const ctx=frame.getContext('2d');ctx.filter='sepia(.5) hue-rotate(45deg) saturate(1.6)';
  ctx.drawImage(art.frames[model],0,0);art.frames[id]=frame;
 }
 art.ready=true;return art;})();
art.draw=function(g,id,x,y,size){if(!art.frames[id])return;g.save();g.imageSmoothingEnabled=false;g.drawImage(art.frames[id],x-size/2,y-size/2,size,size);g.restore();};
})(window);
