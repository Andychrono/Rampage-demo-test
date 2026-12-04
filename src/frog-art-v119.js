/* One intact generated atlas, whole poses, one scale, cached skin/status/shadows. */
(function(root){'use strict';const art=root.FrogArt={frames:[],bytes:0,ready:false};
art.readyPromise=(async()=>{const reg=await(await fetch('art/enemies/frogs-v119/registration.json')).json(),im=new Image();im.src=reg.sheet;await im.decode();art.registration=reg;
 for(const f of reg.frames){const k=128/reg.referenceWidth,cv=document.createElement('canvas');cv.width=Math.ceil(f.rect[2]*k);cv.height=Math.ceil(f.rect[3]*k);const g=cv.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;g.drawImage(im,...f.rect,0,0,cv.width,cv.height);const images={};
  for(const skin of ['green','ochre'])for(const status of ['normal','hit','freeze']){const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const cg=c.getContext('2d');cg.drawImage(cv,0,0);const d=cg.getImageData(0,0,c.width,c.height);for(let i=0;i<d.data.length;i+=4){if(d.data[i+3]<reg.alphaCut){d.data[i+3]=0;continue;}let r=d.data[i],green=d.data[i+1],b=d.data[i+2];if(skin==='ochre'&&green>r*1.05&&green>b*1.25){r=green*.88;green*=.77;b*=.9;}if(status==='hit'){r=r*1.35+12;green=green*1.35+12;b=b*1.35+12;}if(status==='freeze'){const l=r*.3+green*.5+b*.2;r=l*.65;green=l*.95;b=l*1.25;}d.data[i]=r;d.data[i+1]=green;d.data[i+2]=b;}cg.putImageData(d,0,0);images[skin+'-'+status]=c;art.bytes+=c.width*c.height*4;}
  const shadow=document.createElement('canvas');shadow.width=cv.width+8;shadow.height=cv.height+8;const sg=shadow.getContext('2d');sg.filter='blur(1px)';sg.drawImage(images['green-normal'],4,4);sg.filter='none';sg.globalCompositeOperation='source-in';sg.fillStyle='#07120c';sg.fillRect(0,0,shadow.width,shadow.height);art.bytes+=shadow.width*shadow.height*4;
  art.frames.push({images,shadow,x:(f.rect[0]-f.anchor[0])*k,y:(f.rect[1]-f.anchor[1])*k});
 }art.ready=true;return art;})();
art.pose=e=>e.frogFrame??(e.action?.kind==='frog-leap'?8+Math.min(7,Math.floor(Math.max(0,(e.action.age-(e.action.prep??.14))/.78)*8)):e.action?.kind==='frog-tongue'?8:Math.floor((e.frogDistance||0)/55*8)%8);
art.draw=function(g,e,shadow=false,light={}){const p=this.frames[this.pose(e)];if(!p)return;const k=(e.renderSize||34)/128;
 g.save();g.translate(e.x,e.y);if(shadow){g.globalAlpha*=.33;g.translate((light.shadow?.dx||14)*.24,7+(e.jumpZ||0)*10);g.scale(1,.64);g.rotate(e.angle||0);g.drawImage(p.shadow,(p.x-4)*k,(p.y-4)*k,p.shadow.width*k,p.shadow.height*k);g.restore();return;}
 g.translate(0,-(e.jumpZ||0)*(e.enemyKind==='frog'?65:18));g.rotate(e.angle||0);g.imageSmoothingEnabled=false;const im=p.images[(e.frogSkin||'green')+'-'+(e.flash>0?'hit':e.freeze>0?'freeze':'normal')];g.drawImage(im,p.x*k,p.y*k,im.width*k,im.height*k);g.restore();
};
})(window);
