(function(root){
'use strict';
const session=root.IslandSession;
const {buffs,level}=MorgraBuffs157;
const maxStamina=100, recovery=20, drain=25, resumeAt=25;
let levels={}, stamina=maxStamina, exhausted=false;
const bonus=id=>buffs[id].perRank*level(levels,id);
Object.defineProperty(session,'ghostDashUnlocked',{get:()=>level(levels,'ghost-dash')>0});
Object.defineProperty(session,'goldPickupScale',{get:()=>Math.max(14,45+(session.run.equipment.pickup||0))/45*(1+bonus('pickup'))});
const label=document.createElement('label');
label.className='expedition-stamina';
label.textContent='Stamina ';
const meter=document.createElement('meter');
meter.max=maxStamina;
meter.setAttribute('aria-label','Stamina de corrida');
const amount=document.createElement('strong');
label.append(meter,' ',amount);
document.querySelector('.resources').append(label);
function hud(){
 const rounded=Math.ceil(stamina);
 if(meter.value!==rounded)meter.value=rounded;
 if(amount.textContent!==String(rounded))amount.textContent=String(rounded);
}
session.refillStamina=()=>{stamina=maxStamina;exhausted=false;hud();};
const stats=session.run.stats;
session.run.stats=function(){
 const result=stats.call(this);
 const dashRank=Math.min(5,this.rank('dash-recovery'));
 result.dashCooldown=Math.max(4,(20-2*level(levels,'dash'))*(1-.12*dashRank)*(1+(this.equipment.dashCooldown||0)));
 result.movement*=1+.02*level(levels,'speed');
 result.maxHp+=bonus('health');
 result.pickupRange*=1+bonus('pickup');
 return result;
};
const restart=session.restart;
session.restart=function(...args){
 try{
  levels=root.WitchQuest146.status()==='complete'
   ?JSON.parse(localStorage.getItem('bow-rampage.demo.slime-forest.inventory.v1')||'{}')?.morgra157||{}:{};
 }catch{levels={};}
 this.refillStamina();
 const result=restart.apply(this,args);
 this.rerollsRemaining=this.training||this.exploration?0:level(levels,'reroll');
 return result;
};
const motion=session.motion;
session.motion=function(intent,dt,dashing){
 const next=motion.call(this,intent,dt,dashing);
 if(dashing||!Math.hypot(next.dx,next.dy))return next;
 const running=next.mode==='run'&&!exhausted&&stamina>0;
 if(running){
  stamina=Math.max(0,stamina-dt*drain*(1-.05*level(levels,'stamina')));
  if(stamina===0)exhausted=true;
 }else{
  stamina=Math.min(maxStamina,stamina+dt*recovery*(1+bonus('recovery')));
  if(stamina>=resumeAt)exhausted=false;
 }
 hud();
 return running?next:{...next,mode:'walk'};
};
hud();
})(window);
