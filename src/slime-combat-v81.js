/* Current feedback: forward hops, readable wet contact and a punishable dodge recovery. */
(function(root){'use strict';const Base=root.SlimeCombat;
class SlimeCombat extends Base{
 reset(){super.reset();this.gooTrail=[];this.trailClock=0;}
 init(e){super.init(e);e.inPlaceJump=false;e.trailDistance=0;e.trailAt=0;return e;}
 tryEvade(e,attack,validEnd){if(e.jumping)return false;const success=super.tryEvade(e,attack,validEnd);if(success)e.evadeCooldown=2.4;return success;}
 before(e,p,pace,dt){const result=super.before(e,p,pace,dt);if(pace>0&&['stomp-prep','inflate','stomp-air','bomb-air'].includes(e.action?.kind)){const target=e.milestoneElite?e.action.to||p:p;const desired=Math.atan2(target[1]-e.y,target[0]-e.x)-Math.PI/2,delta=Math.atan2(Math.sin(desired-e.angle),Math.cos(desired-e.angle));e.angle+=delta*(1-Math.exp(-18*dt));}return result;}
 after(e,dx,dy,dt){const wasAir=e.previousAir||0;super.after(e,dx,dy,dt);if(e.dead||e.freeze>0||e.stun>0||e.root>0)return;const p=this.session.ctx?.bodyCenter?.();if(p&&Math.hypot(e.x-p[0],e.y-p[1])>1250)return;
  const landed=wasAir>.001&&(e.jumpZ||0)<=.001;if(landed)this.addTrail(e,.85);else if(!e.jumping&&!e.actionLocked){e.trailDistance+=Math.hypot(dx,dy);if(e.trailDistance>22&&this.trailClock-e.trailAt>.18){e.trailDistance=0;e.trailAt=this.trailClock;this.addTrail(e,.58);}}
 }
 addTrail(e,scale){const direction=e.angle+Math.PI/2,size=(e.renderSize||58)*scale;this.gooTrail.push({x:e.x-Math.cos(direction)*(e.renderSize||58)*.18,y:e.y-Math.sin(direction)*(e.renderSize||58)*.18,angle:e.angle,size,family:e.family,variant:(e.id||0)%4,age:0});if(this.gooTrail.length>180)this.gooTrail.shift();}
 update(dt){super.update(dt);this.trailClock+=dt;for(const t of this.gooTrail)t.age+=dt;this.gooTrail=this.gooTrail.filter(t=>t.age<1.35);}
 drawGround(g){super.drawGround(g);const camera=this.session.camera,w=this.session.viewport?.width||1920,h=this.session.viewport?.height||1080;for(const t of this.gooTrail){if(camera&&(t.x<camera.x-80||t.x>camera.x+w+80||t.y<camera.y-80||t.y>camera.y+h+80))continue;const image=(root.SlimePresence.decals[t.family]||root.SlimePresence.decals.green)[t.variant];g.save();g.globalAlpha*=.6*Math.min(1,(1.35-t.age)/.65);g.translate(t.x,t.y);g.rotate(t.angle);g.drawImage(image,-t.size*.65,-t.size*.45,t.size*1.3,t.size*.9);g.restore();}}
}
root.SlimeCombat=SlimeCombat;
})(window);
