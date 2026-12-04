/* Cache the existing hit/freeze colour transforms. Shadows and original sprites stay intact. */
(function(root){'use strict';const Base=root.SlimeCombat,images=new WeakMap(),lru=new Map(),limit=8*1024*1024;let bytes=0,serial=0,hits=0,misses=0;
function variant(image,type){let record=images.get(image);if(!record){record={id:++serial};images.set(image,record);}const key=record.id+':'+type;if(lru.has(key)){const entry=lru.get(key);lru.delete(key);lru.set(key,entry);hits++;return entry.canvas;}
 const cv=document.createElement('canvas');cv.width=image.width;cv.height=image.height;const g=cv.getContext('2d');g.imageSmoothingEnabled=false;g.filter=type==='hit'?'brightness(1.8)':'saturate(.55) brightness(1.12)';g.drawImage(image,0,0);g.filter='none';const size=cv.width*cv.height*4;while(lru.size&&(bytes+size>limit||lru.size>=96)){const oldest=lru.keys().next().value;bytes-=lru.get(oldest).size;lru.delete(oldest);}if(size<=limit){lru.set(key,{canvas:cv,size});bytes+=size;}misses++;return cv;
}
class SlimeCombat extends Base{
 drawEnemy(g,e){const type=e.flash>0?'hit':e.freeze>0?'freeze':null;if(!type)return super.drawEnemy(g,e);const v=root.SlimePresentation.visual(e),pose=this.art[e.family||'green'][v.kind][v.frame],original=pose.material;pose.material=variant(original||pose.image,type);try{return super.drawEnemy(g,e);}finally{pose.material=original;}}
}
root.SlimeCombat=SlimeCombat;root.SlimeStatusCache={get state(){return{frames:lru.size,bytes,limit,hits,misses};}};
})(window);
