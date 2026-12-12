/* Run-only progression. Catalogue access is shared; basic weapons stay with their vocation. */
(function(root){'use strict';
const LIMITS=Object.freeze({powers:5,passives:4,maxLevel:5});
const powerModifiers=[
 ['damage','damage',1],['attack-speed','attackSpeed',1],['area','area',1],
 ['quantity','quantity',0],['duration','duration',1],['projectile-speed','projectileSpeed',1],
 ['critical','critical',0],['attack-recovery','basicDelay',1]
];
const equipmentFields={
 'def':'defense','vida':'health','vida maxima':'health','dano aa':'basicDamage',
 'dano direto aa':'basicDamage','dano direto do aa':'basicDamage','dano aa do arco':'basicDamage',
 'dano causado':'damage','dano recebido':'incoming','movimento':'movement',
 'coleta':'pickup','alcance de coleta':'pickup','recarga do dash':'dashCooldown',
 'cadencia':'attackSpeed','cadencia do aa':'basicSpeed','intervalo do aa':'basicDelay',
 'duracao':'duration','duracao de efeitos':'duration','dano de veneno':'poisonDamage',
 'regeneracao':'regen','critico':'critical','critico do aa':'basicCritical',
 'area do aa':'basicArea','area dos impactos do aa':'basicArea','area':'area',
 'velocidade de projetil':'projectileSpeed','velocidade de projetil do aa':'basicProjectileSpeed'
};
function equipmentStats(items){
 const stats={};
 for(const item of Object.values(items)){
  for(const {key,unit,value} of root.ItemRarity142.attributes(item)){
   const field=equipmentFields[key];
   if(!field)continue;
   stats[field]=(stats[field]||0)+(unit==='%'||unit==='p.p.'?value/100:value);
  }
 }
 return Object.freeze(stats);
}
const equipmentFactor=value=>Math.max(.1,1+(value||0));
class RunBuild {
 constructor(catalog=root.RunCardCatalog,random=Math.random){this.catalog=catalog;this.random=random;this.mode=null;this.reset();}
 reset(){this.frenzyBoost=null;this.enemyPressure=1;this.equipment={};this.returnSeedSpent=false;this.powers={};this.passives={};this.level=1;this.xp=0;this.pending=0;this.totalXp=0;this.revision=0;if(this.vocation)this.seedInitial();}
 setVocation(vocation){if(vocation!==null&&!root.VocationProfiles?.all[vocation])throw Error("Vocação inválida");const previous=this.initialPower;this.vocation=vocation;this.initialPower=root.InitialPowers.ids[vocation]||null;if(previous&&previous!==this.initialPower)delete this.powers[previous];this.seedInitial();this.revision++;return this;}
 seedInitial(){this.initialPower=root.InitialPowers.ids[this.vocation]||null;if(this.initialPower&&!this.powers[this.initialPower])this.powers[this.initialPower]=1;}
 maxRank(id){return id===this.initialPower?1:id==='quantity'?2:LIMITS.maxLevel;}
 rank(id){return Math.min(this.passives[id]||0,this.maxRank(id));}
 setEquipment(items){this.equipment=equipmentStats(items);}
 outgoingEquipmentMultiplier(source){
  const gear=this.equipment;
  return equipmentFactor(gear.damage)*
   (source===this.vocation?equipmentFactor(gear.basicDamage):1)*
   (source==='poison'?equipmentFactor(gear.poisonDamage):1);
 }
 stats(){const n=id=>this.rank(id),base=root.VocationProfiles.get(this.vocation),gear=this.equipment;return{damage:1+.15*n('damage'),attackSpeed:1+.12*n('attack-speed'),area:Math.sqrt(1+.40*n('area')),quantity:n('quantity'),duration:1+.2*n('duration'),projectileSpeed:1+.18*n('projectile-speed'),critical:.06*n('critical'),criticalMultiplier:1.75,movement:(this.mode?.movement??1)*base.movement*(1+.05*n('movement'))*equipmentFactor(gear.movement),pickupRange:Math.max(14,68+48*n('pickup-range')+(gear.pickup||0)),dashDistance:1+.15*n('super-dash'),dashCooldown:base.dashCooldown/(1+.15*n('dash-recovery')),basicDelay:1/(1+.10*n('attack-recovery')),maxHp:Math.max(1,base.maxHp+20*n('health')+(gear.health||0)),incoming:base.incoming*this.enemyPressure*equipmentFactor(gear.incoming)/(1+.18*n('defense')+.05*Math.max(0,gear.defense||0)),healthRegen:.45*n('health-recovery')+(gear.regen||0),poisonSustain:base.poisonSustain};}
 threshold(level=this.level){const n=level-1;return Math.round(26+10*n+1.35*n*n);}
 gainXP(amount){if(!Number.isFinite(amount)||amount<=0)return 0;this.xp+=amount;this.totalXp+=amount;let count=0;while(this.xp>=this.threshold()){this.xp-=this.threshold();this.level++;this.pending++;count++;}return count;}
 xpForLevels(count){
  let amount=0;
  for(let offset=0;offset<count;offset++)amount+=this.threshold(this.level+offset);
  return amount;
 }
 quantityBonus(id,baseCount=Infinity){return this.supports(id,'quantity')?Math.min(baseCount,this.rank('quantity')):0;}
 entry(id){return this.catalog.find(c=>c.id===id);}
 owned(card){return(card.kind==='power'?this.powers:this.passives)[card.id]||0;}
 canTake(id){const card=this.entry(id);if(!card||(id==='return-seed'&&this.returnSeedSpent)||card.starterOnly&&card.id!==this.initialPower)return false;const collection=card.kind==='power'?this.powers:this.passives;return(collection[id]||0)<this.maxRank(id)&&(!!collection[id]||Object.keys(collection).length<(card.kind==='power'?LIMITS.powers:LIMITS.passives));}
 take(id){if(!this.canTake(id))return false;const card=this.entry(id),collection=card.kind==='power'?this.powers:this.passives;collection[id]=(collection[id]||0)+1;this.revision++;return true;}
 supports(id,passive){
  const card=this.entry(id);
  if(!card||card.kind!=='power')return false;
  if(passive==='critical')return true;
  if(id===this.initialPower){
   return ['damage','attack-recovery'].includes(passive)||
    (passive==='area'&&['knight','sorcerer'].includes(this.vocation))||
    (passive==='projectile-speed'&&this.vocation!=='knight')||
    (passive==='duration'&&this.vocation==='druid');
  }
  return card.scalesWith.includes(passive);
 }
 powerStats(id){
  const stats=this.stats();
  for(const [passive,key,neutral] of powerModifiers)if(!this.supports(id,passive))stats[key]=neutral;
   const gear=this.equipment,basic=id===this.initialPower;
   stats.attackSpeed*=equipmentFactor(gear.attackSpeed)*equipmentFactor(basic?gear.basicSpeed:0);
   stats.area*=equipmentFactor(gear.area)*equipmentFactor(basic?gear.basicArea:0);
   stats.duration*=equipmentFactor(gear.duration);
   stats.projectileSpeed*=(this.mode?.projectile??1)*equipmentFactor(gear.projectileSpeed)*equipmentFactor(basic?gear.basicProjectileSpeed:0);
   stats.critical=Math.max(0,Math.min(1,(basic?stats.critical*.5:stats.critical)+(gear.critical||0)+(basic?gear.basicCritical||0:0)));
   if(basic){
    stats.damage=1+(stats.damage-1)*.4;
    stats.area=1+(stats.area-1)*.55;
    stats.basicDelay=Math.max(.73,(1-.045*this.rank('attack-recovery'))*equipmentFactor(gear.basicDelay));
   }
   stats.damage*=this.mode?.damage??1;
   if(!basic&&this.frenzyBoost==='frenzy-damage')stats.damage*=1.35;
   return stats;
 }
 useful(card){
  return card.kind==='power'||!powerModifiers.some(([id])=>id===card.id)||
   Object.keys(this.powers).some(id=>this.supports(id,card.id));
 }
 offers(vocation,{starter=false,avoid=[]}={}){const pool=this.catalog.filter(c=>this.canTake(c.id)&&(starter?c.kind==='power':this.useful(c,vocation))),chosen=[];while(pool.length&&chosen.length<3){const fresh=pool.some(c=>!avoid.includes(c.id)),weights=pool.map(c=>fresh&&avoid.includes(c.id)?0:this.owned(c)?1.25:1),total=weights.reduce((a,b)=>a+b,0);let roll=this.random()*total,index=pool.length-1;for(let i=0;i<pool.length;i++){roll-=weights[i];if(roll<0){index=i;break;}}chosen.push(pool.splice(index,1)[0]);}return chosen;}
 roll(base,canCrit=true,powerId){const s=powerId?this.powerStats(powerId):this.stats(),critical=canCrit&&this.random()<s.critical;return{amount:Math.max(1,Math.round(base*s.damage*(critical?s.criticalMultiplier:1))),critical};}
 snapshot(){return{vocation:this.vocation||null,initialPower:this.initialPower||null,level:this.level,xp:this.xp,threshold:this.threshold(),pending:this.pending,totalXp:this.totalXp,powers:{...this.powers},passives:{...this.passives},stats:this.stats(),limits:LIMITS};}
}
RunBuild.limits=LIMITS;root.RunBuild=RunBuild;
if(typeof module!=='undefined')module.exports=RunBuild;
})(typeof window!=='undefined'?window:globalThis);
