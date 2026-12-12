(function(root){
 'use strict';
 const normal=Object.freeze({id:'normal',movement:1,projectile:1,gold:1,music:1});
 const stages=Object.freeze({
  'slime-forest':Object.freeze({
   id:'frenesi',endless:true,pace:1.25,moveSpeed:1.85,projectileSpeed:1.40,
   arrivalInterval:.55,xp:1.75,damage:1.30,enemyDamage:1.25,enemyHp:1.15,
   enemyDamagePerMinute:.12,enemyHpPerMinute:.10,gold:.75,music:1.20,requires:'king-slime'
  })
 });
 const storageKey='adventurer-rampage.frenesi.v1';
 const unlocked=new Set(['slime-forest']);
 function isUnlocked(stage){
  const mode=stages[stage];
  if(!mode)return false;
  if(mode.requires==='king-slime'&&root.AdventureJournal?.state.totals.victories>0)return true;
  if(unlocked.has(stage))return true;
  try{return root.localStorage.getItem(storageKey+'.'+stage)==='1';}
  catch{return false;}
 }
 function defeat(stage,boss){
  if(stages[stage]?.requires!==boss||isUnlocked(stage))return false;
  unlocked.add(stage);
  try{root.localStorage.setItem(storageKey+'.'+stage,'1');}catch{}
  return true;
 }
 function resolve(stage,requested){
  if(requested!=='frenesi'||!isUnlocked(stage))return normal;
  const mode=stages[stage];
  // Movement and projectile speeds are relative to real time, including the faster simulation.
  return {...mode,movement:mode.moveSpeed/mode.pace,projectile:mode.projectileSpeed/mode.pace};
 }
 root.StageModes={stages,normal,isUnlocked,defeat,resolve};
})(window);
