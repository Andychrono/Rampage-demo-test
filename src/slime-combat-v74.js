/* Same v73 combat, with shared environmental presentation in map and catalogue. */
(function(root){'use strict';const Base=root.SlimeCombat,P=root.SlimePresentation;
class SlimeCombat extends Base{
 reset(){super.reset();this.landings=[];}
 async prepare(){await super.prepare();P.prepare(this.art);return this;}
 before(e,p,pace,dt){const result=super.before(e,p,pace,dt);if(pace>0&&['stomp-air','bomb-air'].includes(e.action?.kind))e.jumpZ=P.height(e.action.age/e.action.duration,true);return result;}
 after(e,dx,dy,dt){super.after(e,dx,dy,dt);if(e.freeze>0||e.stun>0||e.root>0)return;e.landingAge=(e.landingAge??999)+dt;const air=e.jumpZ||0;if((e.previousAir||0)>.001&&air<=.001){e.landingAge=0;this.landings.push({x:e.x,y:e.y,size:e.renderSize||58,age:0,heavy:e.slimeType==='big'||e.slimeType==='hive'&&Boolean(e.milestoneElite),seed:e.id||0});if(this.landings.length>40)this.landings.shift();}e.previousAir=air;}
 update(dt){super.update(dt);for(const l of this.landings)l.age+=dt;this.landings=this.landings.filter(l=>l.age<.3);}
 drawShadow(g,e){const v=P.visual(e),pose=this.art[e.family||'green'][v.kind][v.frame],light=this.session.forest?.light||this.session.atmosphere?.state(this.session);P.shadow(g,e,pose,v,light);}
 drawEnemy(g,e){
  const v=P.visual(e),a=e.action,pose=this.art[e.family||'green'][v.kind][v.frame],scale=v.size/128,image=pose.material||pose.image;
  if(a?.kind==='evade')for(let i=3;i>=1;i--){const t=Math.min(a.age,i*.025);g.save();g.globalAlpha*=.08+(3-i)*.035;g.translate(e.x-a.vx*t,e.y-a.vy*t-v.air);g.rotate(e.angle);g.drawImage(image,pose.x*scale,pose.y*scale,image.width*scale,image.height*scale);g.restore();}
  if(e.rageTime>0||e.rallyTime>0){g.save();g.strokeStyle=e.rageTime>0?'#e8a359aa':'#bca87488';g.lineWidth=2;for(let i=0;i<3;i++){const t=e.age*6+i*2,dx=Math.cos(t)*v.size*.3,dy=Math.sin(t)*v.size*.2;g.beginPath();g.moveTo(e.x+dx,e.y+dy-v.air);g.lineTo(e.x+dx-Math.sin(e.angle)*9,e.y+dy-v.air+Math.cos(e.angle)*9);g.stroke();}g.restore();}
  g.save();g.translate(e.x,e.y-v.air);g.rotate(e.angle+v.rock);g.translate(0,v.lean);g.scale(v.sx,v.sy);g.drawImage(image,pose.x*scale,pose.y*scale,image.width*scale,image.height*scale);
  if(e.shield)root.SlimeShield.draw(g,v.size*1.65,.78+.07*Math.sin(e.age*4));else if(e.shieldBrokenAt!==undefined&&e.age-e.shieldBrokenAt<.24){const q=(e.age-e.shieldBrokenAt)/.24;root.SlimeShield.draw(g,v.size*(1.65+q*.25),(1-q)*.75);}g.restore();
 }
 draw(g){super.draw(g);for(const l of this.landings){const q=l.age/.3,alpha=(1-q)*.55,n=l.heavy?10:5;g.save();g.globalAlpha*=alpha;for(let i=0;i<n;i++){const a=i*Math.PI*2/n+l.seed*.7,r=l.size*(.18+q*(l.heavy?.7:.45)),x=l.x+Math.cos(a)*r,y=l.y+Math.sin(a)*r*.5-Math.sin(q*Math.PI)*(l.heavy?10:5);g.fillStyle=i%2?'#88744d':'#243b21';const size=l.heavy?3:2;g.fillRect(Math.round(x),Math.round(y),size,size);}g.restore();}}
}
root.SlimeCombat=SlimeCombat;
})(window);
