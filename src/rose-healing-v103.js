/* Fixed ground goo cures eligible slimes INSIDE the living area, not a tethered target. */
(function(root){'use strict';const rose=e=>e.slimeType==='rose',eligible=e=>!e.dead&&e.hp>0&&!e.enemyKind&&e.slimeType!=='rose',clamp=n=>Math.max(0,Math.min(1,n));
root.RoseHealingRules={version:103,radius:120,duration:1.6,growth:.28,fade:.55,rate:.075,maxPools:8};
const Base=root.SlimeCombat;
root.SlimeCombat=class extends Base{
 reset(){super.reset();this.rosePools=[];this.roseSerial=0;this.roseMetrics={casts:0,recipientSeconds:0,healed:0,interrupts:0};}
 async prepare(){await super.prepare();await root.RoseHealingArt.readyPromise;return this;}
 ally(e){if(!rose(e))return super.ally(e);return this.session.enemies.filter(a=>a!==e&&eligible(a)&&a.hp<a.maxHp-.1&&Math.hypot(a.x-e.x,a.y-e.y)<340&&this.canSee(e,[a.x,a.y])).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.id-b.id)[0];}
 cancelHeal(e,interrupted=false){const pool=this.rosePools.find(p=>p.id===e.rosePool);if(pool){pool.active=false;pool.tail=0;}e.rosePool=null;if(interrupted)this.roseMetrics.interrupts++;return super.cancelHeal(e,interrupted);}
 before(e,p,pace,dt){if(!rose(e))return super.before(e,p,pace,dt);if(e.dead||pace<=0)return false;e.specialCooldown=Math.max(0,e.specialCooldown-dt);if(e.action?.kind==='heal-channel'){e.action.age+=dt;if(e.action.age>=1.6)this.cancelHeal(e);return false;}if(e.action)return super.before(e,p,pace,dt);if(!e.jumping&&e.specialCooldown<=0){const ally=this.ally(e);e.healApproach=ally?.id??null;if(ally&&Math.hypot(ally.x-e.x,ally.y-e.y)<=90&&this.rosePools.length<8){this.begin(e,'heal-channel',1.6);e.healTarget=null;e.healApproach=null;const pool={id:++this.roseSerial,owner:e.id,x:e.x,y:e.y,radius:120,age:0,tail:0,active:true,life:1.6};e.rosePool=pool.id;this.rosePools.push(pool);this.specialMetrics.healCasts++;this.roseMetrics.casts++;return false;}}return true;}
 poolContains(pool,e){return root.RoseHealingArt.contains(pool,e)&&this.session.navigation.clear({x:pool.x,y:pool.y},{x:e.x,y:e.y},4);}
 update(dt){super.update(dt);const enemies=this.session.enemies;for(const e of enemies)e.roseHealing=Math.max(0,(e.roseHealing||0)-dt);for(const pool of this.rosePools){const owner=enemies.find(e=>e.id===pool.owner&&!e.dead&&e.hp>0);if(pool.active&&(!owner||owner.action?.kind!=='heal-channel')){pool.active=false;pool.tail=0;}pool.paused=!!(owner&&(owner.freeze>0||owner.stun>0||owner.root>0||owner.pushTime>0));if(!pool.active)pool.tail+=dt;else if(!pool.paused)pool.age+=dt;}
 for(const e of enemies){if(!eligible(e)||e.hp>=e.maxHp-.001)continue;const pool=this.rosePools.find(p=>p.active&&!p.paused&&this.poolContains(p,e));if(!pool)continue;const amount=Math.min(e.maxHp-e.hp,e.maxHp*.075*dt);e.hp+=amount;e.roseHealing=.16;this.specialMetrics.healed+=amount;this.roseMetrics.healed+=amount;this.roseMetrics.recipientSeconds+=dt;}
 this.rosePools=this.rosePools.filter(p=>p.active||p.tail<.55);
 }
 drawGround(g){super.drawGround(g);for(const pool of this.rosePools)root.RoseHealingArt.draw(g,pool);}
 drawEnemy(g,e){super.drawEnemy(g,e);if(e.roseHealing>0)root.RoseHealingArt.recipient(g,e);}
};
})(window);
