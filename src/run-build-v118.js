/* Run-only progression. Catalogue access is shared; basic weapons stay with their vocation. */
(function(root){'use strict';
const LIMITS=Object.freeze({powers:5,passives:4,maxLevel:5});
const powerModifiers=[
 ['damage','damage',1],['attack-speed','attackSpeed',1],['area','area',1],
 ['quantity','quantity',0],['duration','duration',1],['projectile-speed','projectileSpeed',1],
 ['critical','critical',0],['attack-recovery','basicDelay',1]
];
class RunBuild {
 constructor(catalog=root.RunCardCatalog,random=Math.random){this.catalog=catalog;this.random=random;this.reset();}
 reset(){this.returnSeedSpent=false;this.powers={};this.passives={};this.level=1;this.xp=0;this.pending=0;this.totalXp=0;this.revision=0;if(this.vocation)this.seedInitial();}
 setVocation(vocation){if(vocation!==null&&!root.VocationProfiles?.all[vocation])throw Error("Vocação inválida");const previous=this.initialPower;this.vocation=vocation;this.initialPower=root.InitialPowers.ids[vocation]||null;if(previous&&previous!==this.initialPower)delete this.powers[previous];this.seedInitial();this.revision++;return this;}
 seedInitial(){this.initialPower=root.InitialPowers.ids[this.vocation]||null;if(this.initialPower&&!this.powers[this.initialPower])this.powers[this.initialPower]=1;}
 maxRank(id){return id==='quantity'?2:LIMITS.maxLevel;}
 rank(id){return Math.min(this.passives[id]||0,this.maxRank(id));}
 stats(){const n=id=>this.rank(id),base=root.VocationProfiles.get(this.vocation);return{damage:1+.15*n('damage'),attackSpeed:1+.12*n('attack-speed'),area:Math.sqrt(1+.25*n('area')),quantity:n('quantity'),duration:1+.2*n('duration'),projectileSpeed:1+.18*n('projectile-speed'),critical:.05*n('critical'),criticalMultiplier:1.75,movement:base.movement*(1+.05*n('movement')),pickupRange:48+36*n('pickup-range'),dashDistance:1+.15*n('super-dash'),dashCooldown:base.dashCooldown/(1+.15*n('dash-recovery')),basicDelay:1/(1+.10*n('attack-recovery')),maxHp:base.maxHp+20*n('health'),incoming:base.incoming/(1+.18*n('defense')),healthRegen:.45*n('health-recovery'),poisonSustain:base.poisonSustain};}
 threshold(){const n=this.level-1;return 26+12*n+2*n*n;}
 gainXP(amount){if(!Number.isFinite(amount)||amount<=0)return 0;this.xp+=amount;this.totalXp+=amount;let count=0;while(this.xp>=this.threshold()){this.xp-=this.threshold();this.level++;this.pending++;count++;}return count;}
 quantityBonus(id,baseCount=Infinity){return this.supports(id,'quantity')?Math.min(baseCount,this.rank('quantity')):0;}
 entry(id){return this.catalog.find(c=>c.id===id);}
 owned(card){return(card.kind==='power'?this.powers:this.passives)[card.id]||0;}
 canTake(id){const card=this.entry(id);if(!card||(id==='return-seed'&&this.returnSeedSpent)||card.starterOnly&&card.id!==this.initialPower)return false;const collection=card.kind==='power'?this.powers:this.passives;return(collection[id]||0)<this.maxRank(id)&&(!!collection[id]||Object.keys(collection).length<(card.kind==='power'?LIMITS.powers:LIMITS.passives));}
 take(id){if(!this.canTake(id))return false;const card=this.entry(id),collection=card.kind==='power'?this.powers:this.passives;collection[id]=(collection[id]||0)+1;this.revision++;return true;}
 supports(id,passive){return this.entry(id)?.scalesWith.includes(passive)??false;}
 powerStats(id){
  const stats=this.stats(),compatible=this.entry(id)?.scalesWith||[];
  for(const [passive,key,neutral] of powerModifiers)if(!compatible.includes(passive))stats[key]=neutral;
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
