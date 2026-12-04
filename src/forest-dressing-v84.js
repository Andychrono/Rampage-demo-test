/* Regional set dressing using the original forest art. Combat lanes remain open. */
(function(root){'use strict';const Base=root.ForestScene;
const zones=[
 {id:'bosque',name:'Bosque de folhas antigas',x:1250,y:1160,rx:900,ry:660,trees:10,plants:28,theme:'wood'},
 {id:'pomar',name:'Pomar silvestre',x:1090,y:2650,rx:660,ry:780,trees:8,plants:26,theme:'fruit'},
 {id:'prado',name:'Prado das flores',x:1380,y:4680,rx:960,ry:850,trees:5,plants:38,theme:'flowers'},
 {id:'clareira',name:'Clareiras do sul',x:3570,y:5430,rx:1230,ry:390,trees:4,plants:27,theme:'flowers'},
 {id:'samambaias',name:'Bosque das samambaias',x:6860,y:3250,rx:740,ry:650,trees:7,plants:28,theme:'fern'},
 {id:'troncos',name:'Bosque de troncos antigos',x:7160,y:4870,rx:620,ry:750,trees:10,plants:30,theme:'wood'},
 {id:'alto',name:'Mata do norte',x:3720,y:690,rx:1440,ry:290,trees:6,plants:24,theme:'fern'}
];
const dist=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);};
class ForestScene extends Base{
 async prepare(){await super.prepare();this.dressingZones=zones.map(z=>({...z}));this.dressing=[];this.groundPatches=[];this.dressedFloors=new WeakSet();this.dressingSeed=841127;this.populate();return this;}
 dressRandom(){this.dressingSeed=(Math.imul(this.dressingSeed,1664525)+1013904223)>>>0;return this.dressingSeed/4294967296;}
 routeDistance(x,y){let best=Infinity;for(const [a,b]of this.paths)best=Math.min(best,dist(x,y,a,b));return best;}
 protectedDressing(x,y,r=0){const b=this.ruin;return !this.onLand(x,y,r+100)||this.maze.contains(x,y,r+220)||
  (x>b.left-r-200&&x<b.right+r+200&&y>b.top-r-200&&y<b.bottom+r+200)||
  Math.hypot(x-4096,y-3072)<580+r||this.clearings.some(c=>Math.hypot(x-c.x,y-c.y)<c.r*.78+r)||
  this.hazards.some(h=>dist(x,y,{x:h.x,y:h.y},{x:h.endX??h.x,y:h.y})<150+r)||
  [...this.sporePlants,...this.paralyticPlants].some(p=>Math.hypot(x-p.x,y-p.y)<135+r)||
  this.mud.some(m=>Math.hypot((x-m.x)/(m.width*.65+r),(y-m.y)/(m.width*.52+r))<1);
 }
 sampleZone(z){const a=this.dressRandom()*Math.PI*2,r=Math.sqrt(this.dressRandom());return{x:z.x+Math.cos(a)*r*z.rx,y:z.y+Math.sin(a)*r*z.ry};}
 addDressing(o,z){o.dressing=true;o.zone=z.id;this.add(o);if(![...this.props,...this.trees].includes(o))return false;this.dressing.push(o);return true;}
 populate(){
  // Trees anchor each region; their entire crown is kept away from paths and props.
  for(const z of this.dressingZones){let placed=0;for(let n=0;n<350&&placed<z.trees;n++){
   const p=this.sampleZone(z),width=205+this.dressRandom()*40,cr=width*.6;
   if(this.protectedDressing(p.x,p.y,cr)||this.routeDistance(p.x,p.y)<cr+150)continue;
   if(this.trees.some(t=>Math.hypot(t.x-p.x,t.crownY-(p.y-54))<(t.width+width)*.56+45))continue;
   if(this.nearby(p.x,p.y,width+100).some(o=>o.kind!=='tree'&&(o.solid||o.environment||o.site||o.ruin)&&Math.hypot(o.x-p.x,o.y-(p.y-54))<cr+o.width*.55+32))continue;
   const variant=z.theme==='fruit'?4:z.id==='samambaias'&&placed%3===0?3:placed%3;
   this.addDressing({...p,kind:'tree',variant,width,radius:variant===3?19:23+width*.025,crownY:p.y-54,alpha:1,solid:true},z);placed++;
  }z.placedTrees=placed;}
  // Redistribute old low foliage instead of stacking a new crown over it.
  const anchors=this.dressing.filter(o=>o.kind==='tree'),oldCount=this.props.length;
  this.props=this.props.filter(o=>!(o.kind==='prop'&&!o.solid&&o.variant>=10&&o.variant<=13&&anchors.some(t=>Math.hypot(t.x-o.x,t.crownY-o.y)<t.width*.6+o.width*.55+32)));
  this.redistributedLowPlants=oldCount-this.props.length;
  this.bins.clear();for(const o of [...this.trees,...this.props]){const key=Math.floor(o.x/this.cells)+','+Math.floor(o.y/this.cells);if(!this.bins.has(key))this.bins.set(key,[]);this.bins.get(key).push(o);}
  // Small, separated compositions. No scatter of solids across escape routes.
  for(const z of this.dressingZones){let placed=0;for(let n=0;n<450&&placed<z.plants;n++){
   const p=this.sampleZone(z),width=52+this.dressRandom()*34;
   if(this.protectedDressing(p.x,p.y,width*.5)||this.routeDistance(p.x,p.y)<115)continue;
   if(this.trees.some(t=>Math.hypot(t.x-p.x,t.crownY-p.y)<t.width*.57+width*.6+25))continue;
   if(this.nearby(p.x,p.y,180).some(o=>o.kind!=='tree'&&Math.hypot(o.x-p.x,o.y-p.y)<(o.width+width)*.56+24))continue;
   const pick=this.dressRandom(),variant=z.theme==='flowers'?(pick<.5?12:13):z.theme==='fern'?(pick<.75?10:11):z.theme==='fruit'?(pick<.45?12:pick<.7?11:10):(pick<.6?10:11);
   if(this.addDressing({...p,kind:'prop',variant,width,radius:0,solid:false},z))placed++;
  }z.placedPlants=placed;
   // Low moss, old leaves and soil scuffs are baked into bounded floor chunks.
   for(let i=0;i<22;i++){const p=this.sampleZone(z);if(this.protectedDressing(p.x,p.y,40)||this.routeDistance(p.x,p.y)<100)continue;this.groundPatches.push({...p,rx:85+this.dressRandom()*100,ry:45+this.dressRandom()*50,theme:z.theme,seed:i+this.dressingZones.indexOf(z)*131});}
  }
  // A few pieces of fallen wood, well off the lanes. Existing art and colliders.
  for(const z of this.dressingZones.filter(z=>['wood','fern'].includes(z.theme))){let placed=0;for(let n=0;n<650&&placed<2;n++){
   const p=this.sampleZone(z),width=115+this.dressRandom()*35;
   if(this.protectedDressing(p.x,p.y,width)||this.routeDistance(p.x,p.y)<220||this.obstacleClearance(p.x,p.y)<150)continue;
   if(this.trees.some(t=>Math.hypot(t.x-p.x,t.crownY-p.y)<t.width*.6+width*.6+30))continue;
   if(this.nearby(p.x,p.y,230).some(o=>o.kind!=='tree'&&(o.solid||o.environment||o.site||o.ruin)&&Math.hypot(o.x-p.x,o.y-p.y)<(o.width+width)*.6+65))continue;
   this.addDressing({...p,kind:'prop',variant:8,width,radius:27,solid:true},z);placed++;
  }}
  const logs=this.dressing.filter(o=>o.kind==='prop'&&o.variant===8),beforeLogs=this.props.length;
  this.props=this.props.filter(o=>!(o.kind==='prop'&&!o.solid&&o.variant>=10&&o.variant<=13&&logs.some(t=>Math.hypot(t.x-o.x,t.y-o.y)<(t.width+o.width)*.6+25)));
  this.redistributedLowPlants+=beforeLogs-this.props.length;
  const kept=new Set([...this.props,...this.trees]);this.dressing=this.dressing.filter(o=>kept.has(o));
  this.bins.clear();for(const o of kept){const key=Math.floor(o.x/this.cells)+','+Math.floor(o.y/this.cells);if(!this.bins.has(key))this.bins.set(key,[]);this.bins.get(key).push(o);}
  // Trail-side flowers/ferns also connect the enriched outer regions to the centre.
  for(const [i,[a,b]]of this.paths.entries())for(const sign of [-1,1]){
   const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<300)continue;
   const t=.25+this.dressRandom()*.5,x=a.x+dx*t-dy/len*sign*195,y=a.y+dy*t+dx/len*sign*195,width=55+this.dressRandom()*20;
   if(this.protectedDressing(x,y,50)||this.routeDistance(x,y)<125||this.trees.some(o=>Math.hypot(o.x-x,o.crownY-y)<o.width*.57+width*.6+25))continue;
   if(this.nearby(x,y,150).some(o=>o.kind!=='tree'&&Math.hypot(o.x-x,o.y-y)<(o.width+width)*.56+24))continue;
   this.addDressing({kind:'prop',x,y,width,variant:i%3?10:13,radius:0,solid:false},{id:'trilhas'});
  }
  for(const z of this.dressingZones){z.placedPlants=this.dressing.filter(o=>o.zone===z.id&&!o.solid).length;z.placedLogs=this.dressing.filter(o=>o.zone===z.id&&o.variant===8&&o.kind==='prop').length;}
  this.regions.push(...this.dressingZones.map(z=>({x:z.x,y:z.y,r:Math.min(z.rx,z.ry),name:z.name})));
  this.buildSolidIndex();this.collisionRevision++;this._visibleKey='';this.floorCache.clear();
  this.dressingSummary={trees:this.dressing.filter(o=>o.kind==='tree').length,plants:this.dressing.filter(o=>!o.solid).length,logs:this.dressing.filter(o=>o.kind==='prop'&&o.variant===8).length,patches:this.groundPatches.length,redistributedLowPlants:this.redistributedLowPlants};
 }
 floor(cx,cy){const cv=super.floor(cx,cy);if(!this.groundPatches||this.dressedFloors.has(cv))return cv;this.dressedFloors.add(cv);const g=cv.getContext('2d');g.save();g.translate(-cx*512,-cy*512);
  for(const p of this.groundPatches){if(p.x+p.rx<cx*512||p.x-p.rx>(cx+1)*512||p.y+p.ry<cy*512||p.y-p.ry>(cy+1)*512)continue;
   for(let i=0;i<75;i++){const a=i*2.399963+Math.sin(p.seed),r=Math.sqrt((i+.5)/75),x=p.x+Math.cos(a)*r*p.rx,y=p.y+Math.sin(a)*r*p.ry,k=(i+p.seed)%5;
    g.globalAlpha=(1-r*.65)*.36;g.fillStyle=p.theme==='wood'?['#5c4c30','#77613b','#89804a','#34442c','#5c5a31'][k]:p.theme==='flowers'?['#71733c','#4a5e30','#728344','#46512b','#667749'][k]:['#36472a','#536637','#647143','#3e5532','#68704a'][k];
    g.fillRect(Math.round(x),Math.round(y),k===0?9:4+k,2+k%3);
   }
  }g.restore();return cv;
 }
}
root.ForestScene=ForestScene;
})(window);
