/* Render the existing pixel-art arrow through stable, native-size directional textures. */
window.ArcherArrowSprite={
 async create(spec){
  const image=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Falha ao carregar flecha em pixel art'));i.src=spec.asset;});
  const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const [sx,sy,sw,sh]=spec.crop;
  let mip=make(sw,sh);mip.getContext('2d').drawImage(image,sx,sy,sw,sh,0,0,sw,sh);
  // Area filtering in steps preserves ivory feathers and brown wood when reducing 2003px.
  while(mip.width>spec.length*8){const next=make(Math.ceil(mip.width/2),Math.ceil(mip.height/2)),g=next.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(mip,0,0,next.width,next.height);mip=next;}
  const vectors={east:[1,0],west:[-1,0],north:[0,-1],south:[0,1],northeast:[Math.SQRT1_2,-Math.SQRT1_2],northwest:[-Math.SQRT1_2,-Math.SQRT1_2],southeast:[Math.SQRT1_2,Math.SQRT1_2],southwest:[-Math.SQRT1_2,Math.SQRT1_2]},frames={};
  for(const [direction,[vx,vy]]of Object.entries(vectors)){
   const corners=[[-spec.restFromTail,-spec.height/2],[-spec.restFromTail,spec.height/2],[spec.length-spec.restFromTail,-spec.height/2],[spec.length-spec.restFromTail,spec.height/2]].map(([x,y])=>[x*vx-y*vy,x*vy+y*vx]);
   const left=Math.floor(Math.min(...corners.map(p=>p[0])))-2,top=Math.floor(Math.min(...corners.map(p=>p[1])))-2,right=Math.ceil(Math.max(...corners.map(p=>p[0])))+2,bottom=Math.ceil(Math.max(...corners.map(p=>p[1])))+2;
   const width=right-left,height=bottom-top,hi=make(width*4,height*4),g=hi.getContext('2d');g.scale(4,4);g.translate(-left,-top);g.rotate(Math.atan2(vy,vx));g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(mip,-spec.restFromTail,-spec.height/2,spec.length,spec.height);
   const canvas=make(width,height),c=canvas.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(hi,0,0,width,height);
   if(spec.readability){const p=c.getImageData(0,0,width,height),r=spec.readability;for(let i=0;i<p.data.length;i+=4){if(!p.data[i+3])continue;for(let k=0;k<3;k++)p.data[i+k]=Math.min(255,p.data[i+k]*r.brightness+r.lift);p.data[i+3]=255*Math.pow(p.data[i+3]/255,r.alphaPower);}c.putImageData(p,0,0);}
   frames[direction]={canvas,pivotX:-left,pivotY:-top};
  }
  return{frames,draw(ctx,direction,x,y){const f=frames[direction];ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(f.canvas,Math.round(x)-f.pivotX,Math.round(y)-f.pivotY);ctx.restore();}};
 }
};
