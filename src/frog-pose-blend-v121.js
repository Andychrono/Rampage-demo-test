/* Premultiplied whole-pose crossfade: constant opacity, one shared scratch, no readback. */
(function(root){'use strict';let scratch;
root.FrogPoseBlend121=function(g,frames,a,x,y,size,angle,shadow,opacity=1){
  const pair=[[frames[a.from],1-a.mix],[frames[a.to],a.mix]].filter(([p,w])=>p&&w>.001);if(!pair.length)return;
  const pad=shadow?4:0,left=Math.floor(Math.min(...pair.map(([p])=>p.x-pad))),top=Math.floor(Math.min(...pair.map(([p])=>p.y-pad))),right=Math.ceil(Math.max(...pair.map(([p])=>p.x-pad+(shadow?p.shadow:p.image).width))),bottom=Math.ceil(Math.max(...pair.map(([p])=>p.y-pad+(shadow?p.shadow:p.image).height)));
  scratch??=Object.assign(document.createElement('canvas'),{width:384,height:512});const c=scratch,ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=false;for(const[p,w]of pair){ctx.globalAlpha=w;ctx.drawImage(shadow?p.shadow:p.image,p.x-pad-left,p.y-pad-top);}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  const k=size/128;g.save();g.translate(x,y);g.globalAlpha*=opacity;if(shadow){g.translate(5,8);g.scale(1,.62);g.globalAlpha*=.29;}g.rotate(angle);g.imageSmoothingEnabled=false;g.drawImage(c,0,0,right-left,bottom-top,left*k,top*k,(right-left)*k,(bottom-top)*k);g.restore();
 };
})(window);
