/* Run to close the gap, then brake continuously to steer and bite at close range. */
(function(root){'use strict';const Base=root.EnemyNavigation;
root.EnemyNavigation=class extends Base{
 move(e,p,pace,dt){if(e.enemyKind!=='wolf')return super.move(e,p,pace,dt);
  const speed=e.wolfSpeed,d=Math.hypot(e.x-p[0],e.y-p[1]);
  e.wolfSpeed=speed*Math.max(.3,Math.min(1,.3+Math.max(0,d-58)/180*.7));
  try{return super.move(e,p,pace,dt);}finally{e.wolfSpeed=speed;}
 }
};
})(window);
