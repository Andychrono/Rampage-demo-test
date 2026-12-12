/* Five walkable environmental plates. No tutorial, ordered markers or HUD clues. */
(function(root){'use strict';
const colors=['blue','red','green','purple','black'],rgb=[[42,92,185],[162,39,36],[43,129,61],[113,47,153],[30,35,40]],trial=location.pathname.endsWith('king-pads-trial-v119.html');
class KingPadPuzzle{
 constructor(pads,random=Math.random){this.pads=pads;this.random=random;this.reset();}
 reset(){this.bossLanding=false;this.phase='passive';this.sequence=[];this.index=0;this.remaining=0;this.last=null;this.clock=0;this.metrics={steps:0,correct:0,wrong:0,solved:0};this.events=[];this.flash=0;this.nextFlash=0;for(const p of this.pads){p.glow=0;p.occupied=false;p.latched=false;p.litFor=0;}}
 start(excludedFirst=null){const previous=this.sequence?.join(',');this.sequence=colors.slice();for(let i=4;i>0;i--){const j=Math.floor(this.random()*(i+1));[this.sequence[i],this.sequence[j]]=[this.sequence[j],this.sequence[i]];}if(this.sequence[0]===excludedFirst){const j=1+Math.floor(this.random()*4);[this.sequence[0],this.sequence[j]]=[this.sequence[j],this.sequence[0]];}if(this.sequence.join(',')===previous){const j=1+(this.sequence[1]===excludedFirst?1:0);[this.sequence[0],this.sequence[j]]=[this.sequence[j],this.sequence[0]];}for(const p of this.pads){p.latched=false;p.litFor=0;p.glow=0;}this.index=0;this.phase='sealed';this.remaining=0;this.flash=.95;this.nextFlash=this.clock+10;}
 get visibleColor(){return !this.bossLanding&&this.phase==='sealed'&&(this.damagePerPad||this.flash>0)?this.color:null;}
 open(){this.phase='vulnerable';this.remaining=12;this.flash=0;}
 get color(){return this.phase==='sealed'?this.sequence[this.index]:null;}
 nextDamagePad(){this.phase='sealed';this.remaining=0;}
 land(x,y){
  if(!this.bossLanding||this.phase!=='sealed')return;
  const pad=this.pads.find(p=>Math.hypot(x-p.x,y-p.y)<p.radius);
  if(pad)this.enter(pad,true);
 }
 enter(p,fromBoss=false){if(this.bossLanding&&!fromBoss)return;p.litFor=5;p.glow=1;this.metrics.steps++;if(this.phase!=='sealed')return;
  if(this.damagePerPad){
   if(p.latched&&!this.bossLanding)return;
   if(p.color!==this.color){
    this.metrics.wrong++;this.last='wrong';this.events.push({kind:'wrong',color:p.color});
    return;
   }
   p.latched=true;this.index++;this.metrics.correct++;this.last='correct';
   if(this.index===this.sequence.length)this.metrics.solved++;
   this.phase='vulnerable';this.remaining=Infinity;
   return;
  }
  if(p.color!==this.color){this.metrics.wrong++;this.events.push({kind:'wrong',color:p.color});this.start(p.color);p.litFor=.8;p.glow=1;this.last='wrong';return;}
  p.latched=true;p.litFor=0;this.index++;this.metrics.correct++;this.last='correct';if(this.index===5){if(this.deferVulnerability)this.phase='pending';else this.open();this.metrics.solved++;this.last='solved';}
 }
 step(dt,point){this.clock+=dt;this.flash=Math.max(0,this.flash-dt);if(this.phase==='sealed'&&this.clock>=this.nextFlash){this.flash=.95;this.nextFlash=this.clock+10;}if(this.phase==='vulnerable'){this.remaining=Math.max(0,this.remaining-dt);if(this.remaining===0)this.start();}for(const p of this.pads){p.litFor=Math.max(0,p.litFor-dt);p.glow=p.latched?1:Math.min(1,p.litFor/.4);const inside=Math.hypot(point[0]-p.x,point[1]-p.y)<p.radius;if(inside&&!p.occupied)this.enter(p);p.occupied=inside;}}
}
function tint(c,color){const g=c.getContext('2d',{willReadFrequently:true});
  if(color!=='normal'){const d=g.getImageData(0,0,320,320),target=rgb[colors.indexOf(color)];for(let i=0;i<d.data.length;i+=4){if(d.data[i+3]<8)continue;const x=(i/4)%320,y=Math.floor(i/4/320),r=d.data[i],gr=d.data[i+1],b=d.data[i+2];
   // Keep crown metal and inset jewels. This is a cached gameplay material,
   // not a replacement or edit of the original character PNG.
   const crownRegion=((x-160)/70)**2+((y-112)/74)**2<1.1&&((x-160)/47)**2+((y-100)/25)**2>1,gold=r>70&&r>gr*.95&&gr>b*1.15,jewel=crownRegion&&r>gr*1.4&&b>gr*1.2;if(crownRegion&&(gold||jewel))continue;
   const lum=(r*.25+gr*.55+b*.2)/255,shine=Math.max(0,(lum-.55)/.45),shade=.18+lum*1.55;for(let j=0;j<3;j++)d.data[i+j]=Math.min(255,target[j]*shade*(1-shine)+225*shine);
  }g.putImageData(d,0,0);}return c;}
const Art={ready:null,pads:[],kings:null,lights:[],async load(){for(const color of [...rgb.slice(0,4),[145,160,170]]){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,4,64,64,64);r.addColorStop(0,'rgba('+color.join(',')+',1)');r.addColorStop(.38,'rgba('+color.join(',')+',.65)');r.addColorStop(1,'rgba('+color.join(',')+',0)');g.fillStyle=r;g.fillRect(0,0,128,128);this.lights.push(c);}const im=new Image();im.src='art/environment/king-pads-v113/pads.png';await im.decode();for(let i=0;i<10;i++){const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');g.imageSmoothingEnabled=false;const col=i%5,row=Math.floor(i/5);g.drawImage(im,col*im.width/5,row*im.height/2,im.width/5,im.height/2,0,0,192,192);this.pads.push(c);}if(trial)await this.loadKing();},async loadKing(){
 const record=await(await fetch('art/enemies/king-slime-radial-v112/registration.json')).json(),im=new Image();im.src='art/enemies/king-slime-radial-v112/recovery.png';await im.decode();this.kings={};
 for(const color of [...colors,'normal']){const list=[];for(const n of [8,9,10,11,12,13,15]){const f=record.frames[n],c=document.createElement('canvas');c.width=c.height=320;const g=c.getContext('2d',{willReadFrequently:true}),k=280/record.referenceWidth;g.imageSmoothingEnabled=false;g.drawImage(im,...f.rect,160+(f.rect[0]-f.cellX-f.anchor[0])*k,190+(f.rect[1]-f.cellY-f.anchor[1])*k,f.rect[2]*k,f.rect[3]*k);
tint(c,color);list.push(c);}this.kings[color]=list;
 }
 },drawPad(g,p){const i=colors.indexOf(p.color),w=190;g.save();if(p.glow>0){g.globalCompositeOperation='lighter';g.globalAlpha=p.glow*.75;g.drawImage(this.lights[i],p.x-200,p.y-170,400,340);g.globalAlpha=1;g.globalCompositeOperation='source-over';}g.imageSmoothingEnabled=false;g.drawImage(this.pads[i],p.x-w/2,p.y-w/2,w,w);if(p.glow>0){g.globalAlpha=Math.sin(Math.min(1,p.glow)*Math.PI/2);g.drawImage(this.pads[i+5],p.x-w/2,p.y-w/2,w,w);}g.restore();},drawKing(g,king,puzzle){if(!this.kings||king.dead)return;const color=puzzle.visibleColor||'normal',frames=this.kings[color],f=puzzle.phase==='vulnerable'?Math.floor(puzzle.clock*7)%6:6;g.save();g.fillStyle='#03100865';g.beginPath();g.ellipse(king.x,king.y+8,105,70,0,0,Math.PI*2);g.fill();g.drawImage(frames[f],king.x-160,king.y-190);g.fillStyle='#172014';g.fillRect(king.x-120,king.y-176,240,8);g.fillStyle='#a4b86e';g.fillRect(king.x-119,king.y-175,238*king.hp/king.maxHp,6);g.restore();}}
Art.tint=tint;Art.ready=Art.load();
const Base=root.ForestScene;
root.ForestScene=class extends Base{
 async prepare(){await super.prepare();await Art.ready;if(trial)await root.KingPadBoss.prepare();const sites=[[1400,1400],[6800,1400],[6800,4700],[4200,5000],[1400,4700]],pads=[];
  for(let i=0;i<5;i++){let found=null;for(let r=0;r<=640&&!found;r+=40)for(let a=0;a<16&&!found;a++){const x=sites[i][0]+Math.cos(a*Math.PI/8)*r,y=sites[i][1]+Math.sin(a*Math.PI/8)*r;if(!this.onLand(x,y,110)||this.obstacleClearance(x,y)<105||this.maze.contains(x,y,130))continue;if(this.trees.some(t=>Math.hypot(t.x-x,t.crownY-y)<t.width*.54+95))continue;if(pads.some(p=>Math.hypot(p.x-x,p.y-y)<230))continue;found={x,y,color:colors[i],radius:58};}if(!found)throw Error('Não foi possível encaixar uma laje no terreno.');pads.push(found);}
  this.kingPads=new KingPadPuzzle(pads);this.kingTrial=trial;this.resetKingPads();return this;
 }
 resetKingPads(){if(!this.kingPads)return;this.kingPads.reset();if(this.kingTrial){this.kingPads.start();this.kingPads.deferVulnerability=true;this.padKing=root.KingPadBoss.make();this.padKingNav?.reset();this.padInvasions=[];this.padInvasionAt=0;this.padReturnAt=0;this.padReturnUrgentUntil=0;this.padReturnMetrics={returned:0,deferred:0};this.padInvasionMetrics={queued:0,spawned:0};this.padImpact=null;this.padTrialFirst=true;}}
 reset(){super.reset();this.resetKingPads();}
 step(dt,s){super.step(dt,s);if(!this.kingPads)return;if(this.kingTrial&&this.padTrialFirst){this.padTrialFirst=false;s.ctx.player.x=4096;s.ctx.player.y=3280;}this.kingPads.step(dt,s.ctx.bodyCenter());if(this.kingTrial){root.KingPadBoss.step(this,dt,s);root.KingPadBoss.invasions(this,dt,s);}}
 ground(g,camera,w,h){super.ground(g,camera,w,h);for(const p of this.kingPads?.pads||[])if(p.x>camera.x-110&&p.x<camera.x+w+110&&p.y>camera.y-110&&p.y<camera.y+h+110)Art.drawPad(g,p);if(this.kingTrial)root.KingPadBoss.draw(g,this,safeSession());}
 damageables(){const list=super.damageables();return this.kingTrial&&this.padKing&&!this.padKing.dead?[...list,this.padKing]:list;}
 hit(o,damage,s){if(o.kind!=='king-puzzle')return super.hit(o,damage,s);if(this.kingPads.phase!=='vulnerable'||o.dead)return;o.hp=Math.max(0,o.hp-damage);s.feedback.impact('knight',o.x,o.y,s.ctx.bodyCenter());if(o.hp===0){o.dead=true;this.kingPads.reset();this.kingPads.phase='finished';s.active=false;s.showOverlay('King Slime','Ensaio concluído.','Recomeçar');}}
};
function safeSession(){return root.IslandSession;}
const Atmosphere=root.ForestAtmosphere;root.ForestAtmosphere=class extends Atmosphere{sources(session,state=this.state(session)){const lights=super.sources(session,state),camera=session.camera;for(const p of session.forest.kingPads?.pads||[])if(p.glow>0&&p.x>camera.x-220&&p.x<camera.x+session.viewport.width+220&&p.y>camera.y-220&&p.y<camera.y+session.viewport.height+220)lights.push({kind:'king-pad',stamp:Art.lights[colors.indexOf(p.color)],x:p.x,y:p.y,radius:310,strength:p.glow*(.2+1.05*state.night)});return lights;}};
root.KingPadPuzzle=KingPadPuzzle;root.KingPadArt=Art;root.KingPadTrial=trial;
})(window);
