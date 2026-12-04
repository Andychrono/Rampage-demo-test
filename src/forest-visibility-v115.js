/* Keep the scenery above combat, but reveal actors and effects behind it.
   Only intersecting foreground pieces fade; collision is independent. */
(function(root){'use strict';const Base=root.ForestScene;
root.ForestScene=class extends Base{
 step(dt,s){super.step(dt,s);const p=s.ctx.bodyCenter(),c=s.camera,w=s.viewport.width,h=s.viewport.height;
  const actors=[{x:p[0],y:p[1]-12,rx:35,ry:45}];
  const b=this.padKing;if(b&&!b.dead&&!(b.action.kind==='jump'&&b.action.age>.45&&b.action.age<2.25))actors.push({x:b.x,y:b.y-15,rx:140,ry:140});
  for(const e of s.enemies)if(!e.dead&&e.x>c.x-200&&e.x<c.x+w+200&&e.y>c.y-200&&e.y<c.y+h+200)actors.push({x:e.x,y:e.y,rx:(e.renderSize||58)*.4,ry:(e.renderSize||58)*.4});
  for(const e of [...(s.powers.zones||[]),...(s.powers.objects||[]),...(s.powers.royals||[])].slice(0,120))if(Number.isFinite(e.x)&&Number.isFinite(e.y))actors.push({x:e.x,y:e.y,rx:Math.min(120,e.radius||20),ry:Math.min(120,e.radius||20)});
  for(const shot of s.ctx.world.shots||[]){if(shot.spent||!shot.origin||!shot.direction)continue;const speed=(root.VocationAttackFX.settings[shot.vocation]?.speed||800)*(shot.size||150)/150*(shot.speedScale||1);actors.push({x:shot.origin[0]+shot.direction[0]*speed*shot.age,y:shot.origin[1]+shot.direction[1]*speed*shot.age,rx:18,ry:18});}
  this.combatReveal=actors;const blend=1-Math.exp(-dt*14),old=this.revealAlpha||new Map(),next=new Map();
  const register=(kind,index,x,y,width)=>{const im=this.frames[kind]?.[index];if(!im)return;const hh=width*im.height/im.width/2,key=kind+':'+index+':'+x+':'+y,covered=actors.some(a=>Math.abs(a.x-x)<width*.43+a.rx&&Math.abs(a.y-y)<hh*.8+a.ry),previous=old.get(key)??1;next.set(key,previous+((covered?.20:1)-previous)*blend);};
  for(const o of this.visible(c,w,h)){if(o.solid&&!o.broken){if(o.kind==='hedge'){const horizontal=o.w>o.h,length=horizontal?o.w:o.h,count=Math.ceil(length/70);for(let i=0;i<count;i++){const d=(i+.5)/count*length-length/2;register('structures',3,o.x+(horizontal?d:0),o.y+(horizontal?0:d),84);}}else{const r=this.solidRef(o);register(r.kind,r.index,o.x,o.y,r.width);}}if(o.kind==='tree'){const r=this.treeFrame(o);register(r.kind,r.index,o.x,o.crownY,o.width);}}
  this.revealAlpha=next;
 }
 sprite(g,kind,index,x,y,width,alpha=1,shadow=false){
  if(this.revealPass&&!shadow)alpha=Math.min(alpha,this.revealAlpha?.get(kind+':'+index+':'+x+':'+y)??1);return super.sprite(g,kind,index,x,y,width,alpha,shadow);
 }
 solids(...args){this.revealPass=true;try{return super.solids(...args);}finally{this.revealPass=false;}}
 crowns(...args){this.revealPass=true;try{return super.crowns(...args);}finally{this.revealPass=false;}}
 visible(...args){return super.visible(...args).filter(o=>!o.vaultCleared);}
 reset(){for(const o of this.props||[])if(o.vaultCleared){o.vaultCleared=false;o.solid=true;o.broken=false;o.dead=false;}super.reset();this.revealAlpha?.clear();this.combatReveal=[];}
};
})(window);
