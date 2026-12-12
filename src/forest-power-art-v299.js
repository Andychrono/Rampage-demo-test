/* Runtime registration and animation for the forest spell atlas. */
(function(root){'use strict';
const sheet=new Image(),rootSheet=new Image(),rootDive=new Image(),rootHole=new Image(),fireball=new Image(),sprites={};
const clamp=value=>Math.max(0,Math.min(1,value));
const rootGrowthFrames=6,rootWaveFrames=[5,6,7,8,7,6];
const flameFrameCount=12,flameFramesPerSecond=24,flameFrameWidth=168,flameFramePadding=12;
sheet.src='art/effects/forest-powers-v299/atlas.png';
rootSheet.src='art/effects/forest-powers-v320/roots-hd.png';
rootHole.src='art/effects/forest-powers-v323/root-burrow.png';
rootDive.src='art/effects/forest-powers-v321/dive-hd.png';
fireball.src='art/effects/forest-powers-v301/fireball.png';
const readyPromise=Promise.all([sheet.decode(),rootSheet.decode(),rootDive.decode(),rootHole.decode(),fireball.decode()]).then(()=>{
 const cell=sheet.naturalWidth/2;
 sprites.amber=trim(sheet,cell,cell,cell,cell);
 sprites.rootFrames=registerRootFrames(rootSheet,3,4,rootWaveFrames);
 sprites.rootDive=registerRootFrames(rootDive,2,2,[0,1,2,3]);
 sprites.rootHole=trim(rootHole,0,0,rootHole.naturalWidth,rootHole.naturalHeight);
 sprites.flameFrames=animateFlame(trim(fireball,0,0,fireball.naturalWidth,fireball.naturalHeight));
});
function trim(image,sourceX,sourceY,width,height){
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 g.drawImage(image,sourceX,sourceY,width,height,0,0,width,height);
 const pixels=g.getImageData(0,0,width,height).data;
 let left=width,top=height,right=-1,bottom=-1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(pixels[(y*width+x)*4+3]<72)continue;
  left=Math.min(x,left);top=Math.min(y,top);right=Math.max(x,right);bottom=Math.max(y,bottom);
 }
 if(right<0)throw Error('Sprite de poder sem pixels visíveis.');
 const sprite=document.createElement('canvas');
 sprite.width=right-left+1;sprite.height=bottom-top+1;
 sprite.getContext('2d').drawImage(canvas,left,top,sprite.width,sprite.height,0,0,sprite.width,sprite.height);
 return sprite;
}
function animateFlame(source){
 const width=flameFrameWidth,height=Math.round(width*source.height/source.width);
 const artwork=document.createElement('canvas');
 artwork.width=width;artwork.height=height;
 artwork.getContext('2d').drawImage(source,0,0,width,height);
 return Array.from({length:flameFrameCount},(_,index)=>{
  const frame=document.createElement('canvas');
  frame.width=width+2*flameFramePadding;
  frame.height=height+2*flameFramePadding;
  const g=frame.getContext('2d');
  const phase=index*Math.PI*2/flameFrameCount;
  for(let x=-flameFramePadding;x<width+flameFramePadding;x++){
   // Flame motion builds from the anchored core toward the tip of the tail.
   const tail=clamp((.76-x/width)/.76),strength=tail*tail*(3-2*tail);
   const wave=phase-tail*5;
   const sampleX=x+Math.round(strength*4*Math.sin(wave+.85));
   if(sampleX<0||sampleX>=width)continue;
   const offsetY=Math.round(strength*(7*Math.sin(wave)+3*Math.sin(wave*2+.5)));
   g.drawImage(artwork,sampleX,0,1,height,x+flameFramePadding,flameFramePadding+offsetY,1,height);
  }
  return frame;
 });
}
function sprite(ctx,id,x,y,width,height=width*sprites[id].height/sprites[id].width){
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sprites[id],Math.round(x-width/2),Math.round(y-height/2),width,height);
}
function particles(ctx,x,y,progress,radius,colors,count){
 if(progress>=1)return;
 ctx.save();
 ctx.globalAlpha*=1-progress;
 for(let i=0;i<count;i++){
  const angle=i*2.39996,distance=radius*(.28+.72*progress)*(.6+i%4*.14);
  ctx.fillStyle=colors[i%colors.length];
  ctx.fillRect(Math.round(x+Math.cos(angle)*distance),Math.round(y+Math.sin(angle)*distance*.72-Math.sin(Math.PI*progress)*(5+i%3*4)),2+i%2,2);
 }
 ctx.restore();
}
function registerRootFrames(image,columns,rows,fullPoses){
 const frames=[];
 for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){
  const x=Math.floor(image.naturalWidth*column/columns),y=Math.floor(image.naturalHeight*row/rows);
  const w=Math.floor(image.naturalWidth*(column+1)/columns)-x;
  const h=Math.floor(image.naturalHeight*(row+1)/rows)-y;
  const art=trim(image,x,y,w,h);
  frames.push({art,entry:measureRootContact(art,false),exit:measureRootContact(art,true)});
 }
 return {frames,width:Math.max(...fullPoses.map(i=>frames[i].art.width))};
}
// Measure the opaque end caps, not the full texture box or the gameplay ray.
function measureRootContact(art,end){
 const band=Math.max(1,Math.round(art.width*.075));
 const offset=end?art.width-band:0;
 const pixels=art.getContext('2d').getImageData(offset,0,band,art.height).data;
 let x=0,y=0,count=0,top=art.height,bottom=-1;
 for(let i=3;i<pixels.length;i+=4){
  if(pixels[i]<155)continue;
  const index=(i-3)/4,row=Math.floor(index/band);
  x+=offset+index%band;
  y+=row;
  count++;
  top=Math.min(top,row);
  bottom=Math.max(bottom,row);
 }
 return count?{x:x/count,y:y/count,depth:bottom-top+1}:
  {x:end?art.width-band/2:band/2,y:art.height*.57,depth:art.height*.24};
}
const rootEarth=['#765033','#ad8053','#483020'];
function rootPose(growth,age,withdraw){
 if(withdraw>0)return 9+Math.min(2,Math.floor(withdraw*3));
 if(growth<1)return Math.min(rootGrowthFrames-1,Math.floor(growth*rootGrowthFrames));
 return rootWaveFrames[Math.floor(age*8)%rootWaveFrames.length];
}
function drawRootMouth(ctx,hole,{x,y,width},rim=false){
 const height=width*hole.height/hole.width;
 const cutoff=rim?Math.floor(hole.height*.52):0;
 const fraction=cutoff/hole.height;
 ctx.drawImage(hole,0,cutoff,hole.width,hole.height-cutoff,
  x-width*.5,y+height*(fraction-.51),width,height*(1-fraction));
}
function hungryRoots(ctx,z){
 const elapsed=z.age-z.delay;
 const head=z.rootStart+elapsed*z.speed,opacity=ctx.globalAlpha;
 const endGrowth=(z.length-z.rootStart)/z.speed;
 const withdraw=clamp((elapsed-endGrowth-.52)/Math.max(.12,z.life-endGrowth-.52));
 const hole=sprites.rootHole;
 ctx.save();
 ctx.translate(z.x,z.y);
 if(z.dx<0){
  ctx.scale(-1,1);
  ctx.rotate(Math.atan2(z.dy,-z.dx));
 }else ctx.rotate(z.angle);
 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='high';
 for(const [i,{entry,exit}] of z.lanes.entries()){
  if(head<entry)break;
  const span=exit-entry,growth=clamp((head-entry)/span);
  const hasExit=i<z.lanes.length-1;
  const diveAge=(head-exit)/z.speed;
  const diving=hasExit&&diveAge>=0&&withdraw===0;
  const atlas=diving?sprites.rootDive:sprites.rootFrames;
  const phase=diving?Math.min(3,Math.floor(diveAge/.06)):rootPose(growth,Math.max(0,diveAge),withdraw);
  const frame=atlas.frames[phase];
  const {art}=frame,scale=span/atlas.width;
  const spriteX=entry-frame.entry.x*scale,spriteY=-frame.entry.y*scale;
  const mouths=[];
  for(const [contact,age] of [[frame.entry,(head-entry)/z.speed],[frame.exit,diveAge]]){
   const atExit=contact===frame.exit;
   if(age<0||(atExit&&!diving))continue;
   const opened=clamp(age/.13);
   const thickness=contact.depth*scale;
   const targetWidth=Math.min(span*.53,Math.max(span*.29,thickness*2.15));
   const width=targetWidth*(.7+.3*opened);
   mouths.push({x:spriteX+contact.x*scale,y:spriteY+contact.y*scale,width,age,
    alpha:opacity*.96*opened*clamp((1-withdraw)*3)});
  }
  for(const mouth of mouths){
   ctx.globalAlpha=mouth.alpha;
   drawRootMouth(ctx,hole,mouth);
  }
  ctx.globalAlpha=opacity*clamp(growth*5)*clamp((1-withdraw)*4);
  ctx.fillStyle='rgba(25,17,9,.28)';
  ctx.beginPath();
  const visible=art.width*scale;
  ctx.ellipse(spriteX+visible*.49,1,visible*.47,z.radius*.22,0,0,Math.PI*2);
  ctx.fill();
  ctx.drawImage(art,spriteX,spriteY,visible,art.height*scale);
  for(const mouth of mouths){
   ctx.globalAlpha=mouth.alpha;
   drawRootMouth(ctx,hole,mouth,true);
   ctx.globalAlpha=opacity;
   particles(ctx,mouth.x,mouth.y,mouth.age/.23,mouth.width*.31,rootEarth,6);
  }
 }
 ctx.restore();
}
function ground(ctx,z){
 if(!sprites.amber||(z.id==='hungry-roots'&&z.age<z.delay))return;
 ctx.save();
 if(z.id==='hungry-roots'){
  hungryRoots(ctx,z);
 }else if(z.id==='amber-seal'){
  const progress=z.triggerAge==null?null:z.triggerAge/.45;
  if(progress===null){
   ctx.globalAlpha*=.65+.35*clamp(z.age/z.delay);
   const scale=z.radius/88;
   sprite(ctx,'amber',z.x,z.y,66*scale,54*scale);
   if(z.age>=z.delay&&Math.floor(z.age*3)%3===0){
    ctx.fillStyle='#ffcc72';ctx.fillRect(Math.round(z.x),Math.round(z.y-5*scale),3*scale,3*scale);
   }
  }else{
   particles(ctx,z.x,z.y,progress,z.radius,['#ffe09a','#dd8e39','#a96430'],22);
   ctx.globalAlpha*=1-clamp(progress);
   sprite(ctx,'amber',z.x,z.y,66*z.radius/88,54*z.radius/88);
  }
 }
 ctx.restore();
}
function flame(ctx,o){
 if(!sprites.flameFrames)return;
 const frame=sprites.flameFrames[Math.floor(o.age*flameFramesPerSecond)%flameFrameCount];
 const scale=o.visualScale||1,width=84*scale,frameScale=width/flameFrameWidth;
 ctx.save();
 ctx.fillStyle='#241b13a6';
 ctx.beginPath();ctx.ellipse(o.x,o.y+5,14*scale,6*scale,0,0,Math.PI*2);ctx.fill();
 ctx.save();
 ctx.translate(o.x,o.y-5*scale);
 ctx.rotate(o.angle||0);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(frame,-width*.22-frame.width*frameScale/2,-frame.height*frameScale/2,frame.width*frameScale,frame.height*frameScale);
 ctx.restore();
 for(let i=0;i<o.trail.length;i++){
  const point=o.trail[i];
  ctx.globalAlpha=.14+.42*i/o.trail.length;
  ctx.fillStyle=i%2?'#f8c565':'#c7613c';
  ctx.fillRect(Math.round(point.x),Math.round(point.y-6-i%3*5),2,2);
 }
 ctx.restore();
}
root.ForestPowerArt299={readyPromise,ground,flame};
})(window);
