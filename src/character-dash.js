/* Shared movement ability; distances are world units, independent of facing/FPS. */
(()=>{'use strict';
const defaults=Object.freeze({distance:140,duration:.16,cooldown:.65});
class CharacterDash{
 constructor(config={}){this.config=Object.freeze({...defaults,...config});this.reset();}
 reset(){this.elapsed=this.config.duration;this.cooldown=0;this.direction=[0,0];this.count=0;this.distanceScale=1;}
 get remaining(){return Math.max(0,this.config.duration-this.elapsed);}
 get active(){return this.remaining>1e-9;}
 start(dx,dy){const length=Math.hypot(dx,dy);if(this.active||this.cooldown>1e-9||length<1e-9)return false;this.direction=[dx/length,dy/length];this.elapsed=0;this.distanceScale=1;this.cooldown=this.config.cooldown;this.count++;return true;}
 travelBetween(from,to){const a=Math.max(0,Math.min(1,from/this.config.duration)),b=Math.max(0,Math.min(1,to/this.config.duration));return this.config.distance*this.distanceScale*((1-a)**3-(1-b)**3);}
 step(dt){this.cooldown=Math.max(0,this.cooldown-dt);if(!this.active)return{dx:0,dy:0};const before=this.elapsed;this.elapsed=Math.min(this.config.duration,this.elapsed+dt);const distance=this.travelBetween(before,this.elapsed);return{dx:this.direction[0]*distance,dy:this.direction[1]*distance};}

 get state(){return{active:this.active,progress:Math.min(1,this.elapsed/this.config.duration),remaining:this.remaining,cooldown:this.cooldown,direction:[...this.direction],count:this.count};}
}
window.CharacterDash=CharacterDash;
})();
