/* Extraction portal for survival elites. */
(function(root){
'use strict';
const session=root.IslandSession;
let portal=null,bursts=[];
const deathColors={big:"#b6d47a",spitter:"#c2c957",red:"#dc795d",prism:"#a5d9e9",hive:"#e4b25e"};
const dialog=document.createElement('dialog');
dialog.className='expedition-extraction';
dialog.setAttribute('aria-labelledby','extraction-title');
dialog.innerHTML='<h2 id="extraction-title">Portal de extração</h2><button type="button" data-extract>Retornar ao acampamento</button><button type="button" data-continue autofocus>Continuar</button>';
document.body.append(dialog);
const style=document.createElement('style');
style.textContent='.expedition-extraction{max-width:calc(100% - 36px);padding:22px;background:#151324;color:#efd199;border:2px solid #b38a55;border-radius:8px;box-shadow:0 0 34px #9355dc54;text-align:center}.expedition-extraction::backdrop{background:#0d09135c}.expedition-extraction h2{font-size:19px;margin:0 0 14px}.expedition-extraction button{margin:4px;padding:8px 10px;color:inherit;background:#292138;border:1px solid #8766a5;border-radius:4px;cursor:pointer}';
document.head.append(style);
dialog.addEventListener('cancel',event=>event.preventDefault());
function prompt(){
 session.phase='extracting';
 session.active=false;
 session.ctx.clearInput();
 root.VocationAttackReview.pause();
 dialog.showModal();
}
dialog.querySelector('[data-continue]').onclick=()=>{
 const closing=portal;
 const started=performance.now();
 dialog.close();
 function animate(now){
  if(portal!==closing||session.phase!=='extracting')return;
  closing.scale=Math.max(0,1-(now-started)/450);
  session.ctx.draw();
  if(closing.scale>0){requestAnimationFrame(animate);return;}
  portal=null;
  for(const enemy of closing.rewards)dropRewards.call(session,enemy);
  session.phase='playing';
  session.active=true;
  session.ctx.clearInput();
  root.VocationAttackReview.resume();
 }
 requestAnimationFrame(animate);
};
dialog.querySelector('[data-extract]').onclick=async()=>{
 dialog.close();
 portal=null;
 session.active=true;
 session.end('extracted');
 const outcome=await root.ExpeditionLoot.settle();
 if(outcome.ok)location.href='index.html?camp=1';
};
const restart=session.restart;
session.restart=function(...args){
 if(dialog.open)dialog.close();
 portal=null;bursts=[];
 return restart.apply(this,args);
};
const dropRewards=session.dropEnemyRewards;
session.dropEnemyRewards=function(enemy){
 if(enemy.milestoneElite)bursts.push({x:enemy.x,y:enemy.y,age:0,color:deathColors[enemy.slimeType]||'#a6caa5'});
 if(!enemy.milestoneElite||!root.MerchantRunBridge132?.progress||this.forest.kingEncounter){
  return dropRewards.call(this,enemy);
 }
 if(!portal)portal={x:enemy.x,y:enemy.y,age:0,scale:1,rewards:[]};
 portal.rewards.push({x:enemy.x,y:enemy.y,xp:enemy.xp,elite:enemy.elite,slimeType:enemy.slimeType});
};
const update=session.update;
session.update=function(dt){
 const result=update.call(this,dt);
 if(this.active)bursts=bursts.filter(burst=>(burst.age+=dt)<.72);
 if(this.forest.kingEncounter)portal=null;
 if(portal&&this.active&&this.phase==='playing'){
  portal.age+=dt;
  const [x,y]=this.ctx.bodyCenter();
  if(portal.age>=1.62&&Math.hypot(portal.x-x,portal.y-y)<32)prompt();
 }
 return result;
};
const ease=value=>{const q=Math.max(0,Math.min(1,value));return q*q*(3-2*q);};
// Use the same weathered arch and engraved stone as the forest ruins.
const ruinsAtlas=new Image();
ruinsAtlas.src='art/environment/forest-ruins-v76/ruins-brambles-atlas-v1.png';
function opening(ctx){
 ctx.beginPath();
 ctx.moveTo(-28,0);
 ctx.lineTo(-28,-25);
 ctx.quadraticCurveTo(-29,-43,-17,-53);
 ctx.quadraticCurveTo(-7,-59,5,-58);
 ctx.quadraticCurveTo(23,-57,31,-42);
 ctx.lineTo(31,0);
 ctx.closePath();
}
function paintDoor(ctx,portal){
 if(!ruinsAtlas.complete||!ruinsAtlas.naturalWidth)return;
 const {age,scale}=portal;
 const formed=ease((age-.22)/.85)*ease(scale*2);
 const open=ease((age-.92)/.68)*ease((scale-.35)/.65);
 ctx.save();
 ctx.translate(portal.x,portal.y);
 const shadow=ctx.createRadialGradient(0,0,5,0,0,65);
 shadow.addColorStop(0,'rgba(10,13,9,'+(.74*formed)+')');
 shadow.addColorStop(1,'#0a0d0900');
 ctx.save();
 ctx.scale(1,.26);
 ctx.fillStyle=shadow;
 ctx.fillRect(-67,-66,134,132);
 ctx.restore();
 if(open>0){
  const spill=ctx.createRadialGradient(0,0,2,0,0,60);
  spill.addColorStop(0,'rgba(128,204,235,'+(.6*open)+')');
  spill.addColorStop(.42,'rgba(64,134,177,'+(.29*open)+')');
  spill.addColorStop(1,'#3d789c00');
  ctx.save();
  ctx.scale(1,.45);
  ctx.fillStyle=spill;
  ctx.fillRect(-61,-61,122,122);
  ctx.restore();
 }
 if(scale===1&&age<1.3){
  ctx.save();
  ctx.globalAlpha=Math.sin(Math.min(1,age/1.3)*Math.PI)*.75;
  ctx.fillStyle='#9ccbe3';
  for(let i=0;i<18;i++){
   const t=(age*1.8+i*.137)%1,x=Math.sin(i*9+age*2)*(24+i%5*7);
   ctx.fillRect(x,-130*formed*t,1+i%2,2);
  }
  ctx.restore();
 }
 ctx.beginPath();
 ctx.rect(-105,-132*formed,210,132*formed+6);
 ctx.clip();
 ctx.scale(1,1.35);
 ctx.translate(Math.sin(age*21)*.42*open,0);
 ctx.save();
 opening(ctx);
 ctx.clip();
 const depth=ctx.createRadialGradient(0,-19,0,0,-23,60);
 depth.addColorStop(0,'#d2eff5');
 depth.addColorStop(.24,'#80b7cf');
 depth.addColorStop(.65,'#224e69');
 depth.addColorStop(1,'#111d29');
 ctx.fillStyle=depth;
 ctx.fillRect(-32,-65,66,66);
 ctx.globalAlpha=.25*open;
 for(let i=0;i<3;i++){
  const x=Math.sin(age*1.2+i*2)*21,y=-8-i*15;
  const mist=ctx.createRadialGradient(x,y,1,x,y,24);
  mist.addColorStop(0,'#c8e7ee');mist.addColorStop(1,'#c8e7ee00');
  ctx.fillStyle=mist;ctx.fillRect(x-24,y-24,48,48);
 }
 ctx.globalAlpha=1;
 // Two stone leaves slide behind the arch, as if pulled into the old masonry.
 for(const side of [-1,1]){
  const travel=open*33*side,x=(side<0?-33:0)+travel;
  ctx.drawImage(ruinsAtlas,side<0?546:627,529,81,190,x,-64,33,65);
  ctx.fillStyle='rgba(17,24,21,.37)';
  ctx.fillRect(x,-65,33,66);
 }
 ctx.restore();
 ctx.drawImage(ruinsAtlas,16,493,387,267,-73,-97,146,103);
 if(open>0){
  ctx.fillStyle='rgba(188,227,238,'+(.6*open)+')';
  for(let i=0;i<6;i++){
   const x=Math.sin(age*(.8+i*.11)+i*2.1)*25;
   const y=-3-(age*(12+i)+i*11)%49;
   ctx.fillRect(x,y,1.2,1.35);
  }
 }
 ctx.restore();
}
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
 if(portal&&portal.scale>0&&['playing','paused','extracting'].includes(this.phase))paintDoor(ctx,portal);
 return draw.call(this,ctx);
};
})(window);
