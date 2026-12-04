/* Sparse, walkable egg nests; breaking them releases brood, never gold or false kills. */
(function(root){'use strict';const Base=root.ForestScene;
root.ForestScene=class extends Base{
 async prepare(){await super.prepare();await root.SpiderArt.readyPromise;this.spiderEggs=[];const sites=[[1500,1350],[2800,1300],[4300,1150],[5600,1600],[7200,2500],[1500,4200],[3000,5000],[4400,4800],[6100,5200],[7300,4300]];for(const [sx,sy]of sites){let point=null;for(let r=0;r<=240&&!point;r+=60)for(let i=0;i<12&&!point;i++){const x=sx+Math.cos(i*Math.PI/6)*r,y=sy+Math.sin(i*Math.PI/6)*r,ruin=this.ruin;if(!this.onLand(x,y,75)||this.maze.contains(x,y,120)||this.obstacleClearance(x,y)<65||ruin&&x>ruin.left-100&&x<ruin.right+100&&y>ruin.top-100&&y<ruin.bottom+100)continue;if(this.trees.some(t=>Math.hypot(x-t.x,y-t.crownY)<t.width*.53+55)||this.spiderEggs.some(n=>Math.hypot(n.x-x,n.y-y)<750))continue;point=[x,y];}if(point)this.spiderEggs.push(root.SpiderNests.make(...point,{count:8,ambient:true}));}return this;}
 reset(){super.reset();for(const o of this.spiderEggs||[]){o.hp=o.maxHp;o.dead=false;o.phase='rest';o.age=0;o.flash=0;}this.spiderDynamicNests=[];}
 damageables(){return [...super.damageables(),...(this.spiderEggs||[]).filter(n=>!n.dead),...(this.spiderDynamicNests||[]).filter(n=>!n.dead)];}
 hit(o,damage,s){if(o.kind!=='spider-egg')return super.hit(o,damage,s);root.SpiderNests.hit(o,damage,s);}
 step(dt,s){super.step(dt,s);root.SpiderNests.step(this.spiderEggs||[],dt,s);}
};
})(window);
