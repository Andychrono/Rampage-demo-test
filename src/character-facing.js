/* Presentation only: input heading, shot direction and stride clocks stay independent. */
(()=>{'use strict';const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
class CharacterFacing{
 constructor(config={}){this.config=Object.freeze({attackTurn:.065,moveTurn:.12,hold:.32,...config});this.reset();}
 reset(angle=0){this.current=this.target=this.from=wrap(angle);this.elapsed=this.duration=0;this.holdRemaining=0;this.heldAngle=null;}
 turn(angle,duration){angle=wrap(angle);if(Math.abs(wrap(angle-this.target))<1e-8)return;this.from=this.current;this.target=angle;this.elapsed=0;this.duration=duration;}
 aim(angle){this.heldAngle=wrap(angle);this.holdRemaining=this.config.hold;this.turn(angle,this.config.attackTurn);}
 step(dt,movementAngle,attackAngle=null){if(attackAngle!==null)this.aim(attackAngle);else this.holdRemaining=Math.max(0,this.holdRemaining-dt);if(attackAngle===null&&this.holdRemaining<=0&&movementAngle!==null)this.turn(movementAngle,this.config.moveTurn);this.elapsed=Math.min(this.duration,this.elapsed+dt);const u=this.duration?this.elapsed/this.duration:1,ease=u*u*(3-2*u);this.current=wrap(this.from+wrap(this.target-this.from)*ease);if(u>=1)this.current=this.target;return this.current;}
 aligned(angle=this.target){return Math.abs(wrap(angle-this.current))<1e-6;}
 get state(){return{angle:this.current,target:this.target,holdRemaining:this.holdRemaining,turning:!this.aligned(),config:this.config};}
}
window.CharacterFacing=CharacterFacing;
})();
