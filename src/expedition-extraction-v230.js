/* Elite death effects. */
(function(root){
'use strict';
const session=root.IslandSession;
let bursts=[];
const deathColors={big:"#b6d47a",spitter:"#c2c957",red:"#dc795d",prism:"#a5d9e9",hive:"#e4b25e"};
const restart=session.restart;
session.restart=function(...args){bursts=[];return restart.apply(this,args);};
const dropRewards=session.dropEnemyRewards;
session.dropEnemyRewards=function(enemy){
 if(enemy.milestoneElite)bursts.push({x:enemy.x,y:enemy.y,age:0,color:deathColors[enemy.slimeType]||'#a6caa5'});
 return dropRewards.call(this,enemy);
};
const update=session.update;
session.update=function(dt){
 const result=update.call(this,dt);
 if(this.active)bursts=bursts.filter(burst=>(burst.age+=dt)<.72);
 return result;
};
function paintBurst(ctx,burst){
 const t=burst.age/.72;
 ctx.save();
 ctx.translate(burst.x,burst.y);
 ctx.globalAlpha=(1-t)*.65;
 ctx.fillStyle=burst.color;
 for(let i=0;i<22;i++){
  const angle=i*2.399963,r=(15+(i%7)*8)*Math.sqrt(t);
  const x=Math.cos(angle)*r,y=Math.sin(angle)*r*.6-Math.sin(t*Math.PI)*(12+i%5*5);
  ctx.beginPath();ctx.ellipse(x,y,2+(i%4)*.9,1.4+(i%3),angle,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
const draw=session.drawOverlay;
session.drawOverlay=function(ctx){
 for(const burst of bursts)paintBurst(ctx,burst);
 return draw.call(this,ctx);
};
})(window);
