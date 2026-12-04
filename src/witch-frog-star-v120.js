/* Only the one environmental Witch frog receives the five-point skin marking. */
(function(root){'use strict';const art=root.WitchFrogStar={frames:[],ready:false,bytes:0};
art.readyPromise=(async()=>{await root.FrogArt.readyPromise;const reg=await(await fetch('art/enemies/frog-species-v120/registration.json')).json(),set=reg.species.witch,im=new Image();im.src=set.sheet;await im.decode();
 for(const f of set.frames){const k=128/set.referenceWidth,c=document.createElement('canvas');c.width=Math.ceil(f.rect[2]*k);c.height=Math.ceil(f.rect[3]*k);const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;g.drawImage(im,...f.rect,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height);for(let i=3;i<d.data.length;i+=4)if(d.data[i]<32)d.data[i]=0;g.putImageData(d,0,0);
  const shadow=document.createElement('canvas');shadow.width=c.width+8;shadow.height=c.height+8;const sg=shadow.getContext('2d');sg.filter='blur(1px)';sg.drawImage(c,4,4);sg.filter='none';sg.globalCompositeOperation='source-in';sg.fillStyle='#07120c';sg.fillRect(0,0,shadow.width,shadow.height);art.bytes+=(c.width*c.height+shadow.width*shadow.height)*4;
  art.frames.push({image:c,shadow,x:(f.rect[0]-f.anchor[0])*k,y:(f.rect[1]-f.anchor[1])*k});
 }art.registration=set;art.ready=true;return art;
})();
const original=root.FrogArt.draw;root.FrogArt.draw=function(g,e,shadow=false,light={}){
 if(e.id!=='ambient-frog-0'||!art.ready)return original.call(this,g,e,shadow,light);const p=art.frames[root.FrogArt.pose(e)];if(!p)return;const k=(e.renderSize||34)/128;
 g.save();g.translate(e.x,e.y);if(shadow){g.globalAlpha*=.33;g.translate((light.shadow?.dx||14)*.24,7+(e.jumpZ||0)*10);g.scale(1,.64);}else g.translate(0,-(e.jumpZ||0)*18);g.rotate(e.angle||0);g.imageSmoothingEnabled=false;const im=shadow?p.shadow:p.image;g.drawImage(im,(p.x-(shadow?4:0))*k,(p.y-(shadow?4:0))*k,im.width*k,im.height*k);g.restore();
};})(window);
