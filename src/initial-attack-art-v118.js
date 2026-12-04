/* Authored spell atlases reused at weapon-projectile scale, not full spell size. */
(function(root){'use strict';root.InitialAttackArt={
 projectile(g,shot,age){const speed=root.VocationAttackFX.settings[shot.vocation].speed*shot.size/150*(shot.speedScale||1),x=shot.origin[0]+shot.direction[0]*speed*age,y=shot.origin[1]+shot.direction[1]*speed*age,angle=Math.atan2(shot.direction[1],shot.direction[0]),area=shot.areaScale||1;
  g.save();g.translate(x,y);
  if(shot.vocation==='sorcerer'){const scale=.48*shot.size/150*area;g.scale(scale,scale);root.ArcanePilot.bolt(g,0,0,angle,age,'power',{speed:speed/scale});}
  else{const scale=.4*shot.size/150*area;g.scale(scale,scale);root.PoisonPowerArt.bolt(g,{x:0,y:0,age,angle});}
  g.restore();return[x,y];
 }
};})(window);
