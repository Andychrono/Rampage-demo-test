/* Gradual arrivals and adaptive invasions for the forest expedition. */
(function(root){'use strict';
// Same original green22-frame animation used by mini/normal/big in Bow Rampage.
const profiles={mini:{slimeType:'mini',renderSize:36,radius:11,hp:14,maxHp:14,speed:108,touchDamage:8,knockbackMult:1.3,xp:4,hopDuration:.72,hopBoost:1.75,jumpRest:3,jumpSpread:2},normal:{slimeType:'normal',renderSize:58,radius:18,hp:40,maxHp:40,speed:68,touchDamage:10,knockbackMult:1,xp:8,hopDuration:.88,hopBoost:1.6,jumpRest:4,jumpSpread:2.5},big:{slimeType:'big',renderSize:91,radius:28,hp:120,maxHp:120,speed:40,touchDamage:22,knockbackMult:.35,xp:20,hopDuration:1.1,hopBoost:1.35,jumpRest:6,jumpSpread:3}};
Object.assign(profiles,root.SlimeEncounterProfiles);root.SlimeProfiles=profiles;
const eliteMilestones=[
 {at:200,slimeType:'big',milestoneElite:'Brutamontes Verde',renderSize:190,radius:52,hp:800,speed:104,touchDamage:17,eliteDefense:0.25,xp:75},
 {at:380,slimeType:'spitter',milestoneElite:'Cuspidora Ácida',renderSize:202,radius:50,hp:1000,speed:77,touchDamage:13,eliteDefense:0.28,xp:100},
 {at:550,slimeType:'red',milestoneElite:'Fúria Rubra',renderSize:214,radius:53,hp:1200,speed:108,touchDamage:19,eliteDefense:0.30,xp:130},
 {at:720,slimeType:'prism',milestoneElite:'Gigante Prismático',renderSize:226,radius:55,hp:1600,speed:86,touchDamage:18,eliteDefense:0.33,xp:160},
 {at:900,slimeType:'hive',milestoneElite:'Colmeia Anciã',renderSize:240,radius:58,hp:2100,speed:86,touchDamage:20,eliteDefense:0.36,xp:200},
 {at:1080,slimeType:'spider-matriarch',milestoneElite:'Matriarca das Aranhas',renderSize:285,radius:48,hp:2600,speed:70,touchDamage:0,eliteDefense:0.28,xp:240}
];
class SurvivalDirector{
 constructor(session){this.session=session;this.reset();}
 reset(){this.frenzyEliteWave=0;this.frenzyElitesQueued=0;this.frenzyEliteAt=80;this.firstEliteArrival=null;this.nextElite=0;this.eliteRetryAt=0;this.nextEvent=240;this.introducedTypes=new Set();this.eventIndex=0;this.pending=null;this.history=[];this.notice=null;this.lastHit=0;this.recoveryUntil=0;this.comfortSince=null;this.nextSample=0;this.samples=[];this.state=null;this.returnClock=0;this.nextPopulation=0;this.replacements=0;this.lastMotion=null;this.heading=null;this.arrivalEdges=[];this.returnHistory=[];this.pursuitMetrics={retired:0,replaced:0,returned:0,deferred:0};this.topology=null;}
 count(){return this.session.enemies.filter(e=>!e.dead).length;}
 outside(x,y,margin=42){const s=this.session,c=s.camera;return x<c.x-margin||x>c.x+s.viewport.width+margin||y<c.y-margin||y>c.y+s.viewport.height+margin;}
 cap(type){return {mini:3,big:2,spitter:2,volatile:3,guardian:1,blue:3,purple:3,red:3}[type]||(type==="normal"?Math.max(46,this.populationLimit()-18):46);}
 populationLimit(){
  const t=this.session.elapsed;
  if(this.session.training)return 46;
  if(this.session.mode?.endless)return Math.min(130,18+Math.floor(t/6));
  if(t<60)return 8+Math.floor(t/12);
  if(t<180)return 13+Math.floor((t-60)/10);
  return Math.min(100,25+Math.floor((t-180)/14.4));
 }
 ambientPace(){
  const t=this.session.elapsed;
  // Shorten the interval smoothly while keeping every arrival separate.
  return {count:1,interval:(0.55+3.35/(1+t/140))*(this.session.mode?.arrivalInterval??1)};
 }
 chooseType(){
  const t=this.session.elapsed,pool=[['normal',65],['mini',10]];
  const introductions=[[90,'blue',12],[180,'purple',10],[210,'big',4],[240,'red',9],[285,'spitter',8],[330,'volatile',9],[390,'guardian',3]];
  for(const [at,type,weight] of introductions){
   if(t<at)break;
   if(!this.introducedTypes.has(type))return type;
   pool.push([type,weight*Math.min(1,.35+(t-at)/120)]);
  }
  const eligible=pool.filter(([type])=>this.session.enemies.filter(e=>!e.dead&&e.slimeType===type).length<this.cap(type));
  let n=this.session.random()*eligible.reduce((sum,e)=>sum+e[1],0);
  for(const [type,w] of eligible){n-=w;if(n<=0)return type;}
  return 'normal';
 }
 place(x,y,options={}){const s=this.session,type=options.slimeType||this.chooseType(),profile=profiles[type];if(!profile)return null;const radius=options.radius??profile.radius,gap=radius+30;if((!options.milestoneElite&&(this.count()>=this.populationLimit()||s.enemies.filter(e=>!e.dead&&e.slimeType===type).length>=this.cap(type)))||!this.outside(x,y)||!s.terrain.canStand(x,y,radius+4)||this.protectedArea(x,y)||!this.connected(x,y,radius+3)||Math.hypot(x-s.ctx.bodyCenter()[0],y-s.ctx.bodyCenter()[1])<360||s.enemies.some(e=>!e.dead&&Math.hypot(e.x-x,e.y-y)<e.radius+gap))return null;const hp=Math.round(profile.hp*(1+s.elapsed*.003));const enemy=s.spawn(x,y,{...profile,hp,maxHp:hp,jumpCooldown:1.8+s.random()*3,...options});if(enemy){this.introducedTypes.add(type);enemy.arrivalGraceUntil=s.elapsed+24;}return enemy;}
 ambient(options={}){const s=this.session,c=s.camera,w=s.viewport.width,h=s.viewport.height,type=options.slimeType||this.chooseType(),profile=profiles[type];if(!profile)return false;for(let i=0;i<64;i++){const margin=100+(options.renderSize??profile.renderSize)*.5+s.random()*90,edge=this.arrivalEdge(),q=s.random();let x,y;if(edge===0){x=c.x+q*w;y=c.y-margin;}else if(edge===1){x=c.x+w+margin;y=c.y+q*h;}else if(edge===2){x=c.x+q*w;y=c.y+h+margin;}else{x=c.x-margin;y=c.y+q*h;}if(!this.safeArrival(x,y,options.radius??profile.radius,options.renderSize??profile.renderSize))continue;if(this.place(x,y,{...options,slimeType:type})){this.recordEdge(edge);return true;}}return false;}
 replenish(){
  const arrived=this.ambient();
  if(arrived&&this.replacements>0){
   this.replacements--;
   this.pursuitMetrics.replaced++;
  }
  return arrived;
 }
 persistent(e){return !!(e.elite||e.boss||e.persistentPursuer||e.slimeType==='big'||e.slimeType==='guardian');}
 recordEdge(edge){this.arrivalEdges.push(edge);if(this.arrivalEdges.length>2)this.arrivalEdges.shift();}
 arrivalEdge(){const normals=[[0,-1],[1,0],[0,1],[-1,0]],h=this.heading,weights=normals.map(([x,y],edge)=>{let w=1+(h?2*Math.max(0,x*h.x+y*h.y):0);if(this.arrivalEdges.length===2&&this.arrivalEdges.every(e=>e===edge))w*=.12;return w;});let roll=this.session.random()*weights.reduce((a,b)=>a+b,0);for(let i=0;i<4;i++){roll-=weights[i];if(roll<=0)return i;}return 3;}
 protectedArea(x,y){const f=this.session.forest,r=f?.ruin;if(r&&x>r.left-70&&x<r.right+70&&y>r.top-70&&y<r.bottom+70)return true;return !!f?.maze?.contains(x,y,70);}
 connected(x,y,radius){const n=this.session.navigation;if(!n?.open)return true;const revision=n.signature??0;if(!this.topology||this.topology.revision!==revision){const labels=new Uint16Array(n.open.length),queue=new Int32Array(n.open.length);let component=0;for(let start=0;start<n.open.length;start++){if(!n.open[start]||labels[start])continue;component++;let head=0,tail=1;queue[0]=start;labels[start]=component;while(head<tail){const i=queue[head++],cx=i%n.cols,cy=Math.floor(i/n.cols);for(const j of [cx>0?i-1:-1,cx<n.cols-1?i+1:-1,cy>0?i-n.cols:-1,cy<n.rows-1?i+n.cols:-1])if(j>=0&&n.open[j]&&!labels[j]){labels[j]=component;queue[tail++]=j;}}}this.topology={revision,labels};}
  const p=this.session.ctx.bodyCenter(),from=n.nearest(...p),to=n.nearest(x,y);if(from<0||to<0||!this.topology.labels[from]||this.topology.labels[from]!==this.topology.labels[to])return false;const point={x:(to%n.cols+.5)*32,y:(Math.floor(to/n.cols)+.5)*32};return n.clear({x,y},point,radius);
 }
 safeArrival(x,y,radius=18,size=58){const s=this.session,p=s.ctx.bodyCenter();if(!this.outside(x,y,90+size*.5)||Math.hypot(x-p[0],y-p[1])<360||this.protectedArea(x,y)||!s.terrain.canStand(x,y,radius+5))return false;if(s.enemies.some(e=>!e.dead&&Math.hypot(e.x-x,e.y-y)<(e.renderSize||58)*.5+size*.5+35))return false;return this.connected(x,y,radius+3);}
 observeMotion(t,p){if(this.lastMotion){const elapsed=t-this.lastMotion.t,dx=p[0]-this.lastMotion.x,dy=p[1]-this.lastMotion.y,d=Math.hypot(dx,dy);if(elapsed>0&&d>3&&d<300){const x=dx/d,y=dy/d,previous=this.heading;let hx=previous?previous.x*.45+x*.55:x,hy=previous?previous.y*.45+y*.55:y,n=Math.hypot(hx,hy)||1;this.heading={x:hx/n,y:hy/n,at:t};}else if(this.heading&&t-this.heading.at>1)this.heading=null;}this.lastMotion={x:p[0],y:p[1],t};}
 returnElite(e,t){const s=this.session,c=s.camera,w=s.viewport.width,h=s.viewport.height;for(let i=0;i<72;i++){const edge=this.arrivalEdge(),q=.08+s.random()*.84,margin=180+s.random()*100;let x,y;if(edge===0){x=c.x+q*w;y=c.y-margin;}else if(edge===1){x=c.x+w+margin;y=c.y+q*h;}else if(edge===2){x=c.x+q*w;y=c.y+h+margin;}else{x=c.x-margin;y=c.y+q*h;}if(!this.safeArrival(x,y,e.radius,e.renderSize))continue;
   const from=[e.x,e.y],p=s.ctx.bodyCenter();Object.assign(e,{x,y,previousX:x,previousY:y,navPoint:null,hop:null,jumping:false,jumpZ:0,previousAir:0,landingAge:999,pushTime:0,trailDistance:0,angle:Math.atan2(p[1]-y,p[0]-x)-Math.PI/2,offscreenSince:null,repositionAfter:t+14,returnPending:false,jumpCooldown:Math.max(e.jumpCooldown||0,.8),specialCooldown:Math.max(e.specialCooldown||0,1.2)});this.returnClock=t+3;this.recordEdge(edge);this.pursuitMetrics.returned++;this.returnHistory.push({id:e.id,type:e.slimeType,time:t,from,to:[x,y],hp:e.hp,edge});if(this.returnHistory.length>24)this.returnHistory.shift();return true;
  }e.returnPending=true;e.retryReturnAt=t+1;this.pursuitMetrics.deferred++;return false;
 }
 refreshPopulation(t,p){if(t<this.nextPopulation)return;this.nextPopulation=t+.25;this.observeMotion(t,p);let retired=0;
  for(const e of this.session.enemies){if(e.dead)continue;const margin=this.persistent(e)?300:350;if(!this.outside(e.x,e.y,margin+(e.renderSize||58)*.5)){e.offscreenSince=null;continue;}e.offscreenSince??=t;
   if(this.persistent(e)){if(t-e.offscreenSince<2||t<(e.repositionAfter||0)||t<this.returnClock||t<(e.retryReturnAt||0)||e.jumping||e.action||e.freeze>0||e.stun>0||e.root>0)continue;this.returnElite(e,t);}
   else if(retired<2&&e.behaviour!=='rush'&&t>=(e.arrivalGraceUntil||0)&&t-e.offscreenSince>=6&&!e.action&&!e.jumping){e.dead=true;e.death=0;e.retired=true;retired++;this.replacements=Math.min(8,this.replacements+1);this.pursuitMetrics.retired++;}
  }
 }

 onPlayerHit(){this.session.chargeRoyalMedallion?.();const t=this.session.elapsed;this.lastHit=t;this.recoveryUntil=t+24;this.comfortSince=null;if(this.pending&&!this.pending.dev){this.pending.record.cancelled=true;this.pending=null;}this.nextEvent=Math.max(this.nextEvent,t+38);}
 comfort(){const s=this.session,t=s.elapsed,p=s.ctx.bodyCenter(),hp=s.hp/s.run.stats().maxHp;let near=0,around=0,gap=Infinity;for(const e of s.enemies)if(!e.dead){const d=Math.hypot(e.x-p[0],e.y-p[1]);gap=Math.min(gap,d-e.radius-30);if(d<170)near++;if(d<320)around++;}this.samples.push({time:t,kills:s.kills});this.samples=this.samples.filter(x=>x.time>=t-16);const kills=s.kills-(this.samples[0]?.kills??s.kills);let exits=0;for(let i=0;i<8;i++){const a=i*Math.PI/4;if([75,150].every(r=>s.terrain.canStand(p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r,31)))exits++;}const safe=hp>=.85&&t-this.lastHit>=14&&near<=1&&around<=5&&gap>=90&&this.count()<=48&&exits>=3&&s.terrain.boundaryClearance(p[0],p[1])>280,doingWell=safe&&(kills>=3||t-this.lastHit>=24);if(doingWell){if(this.comfortSince===null)this.comfortSince=t;}else this.comfortSince=null;return this.state={time:t,hp,near,around,nearestGap:Number.isFinite(gap)?gap:null,kills16s:kills,exits,comfortable:doingWell,comfortableFor:this.comfortSince===null?0:t-this.comfortSince};}
 // Encounters are staged beyond the view, never announced or dropped on the player.
 beginEncounter(type){const s=this.session,c={...s.camera},w=s.viewport.width,h=s.viewport.height,p=s.ctx.bodyCenter(),queue=[];
  const limit=Math.min(this.populationLimit()-this.count(),s.elapsed<240?5:s.elapsed<420?7:9);
  if(limit<3)return false;
  if(type==='rush'){const sides=[0,1,2,3].filter(k=>k===0?c.x>280:k===1?c.x+w<s.terrain.width-280:k===2?c.y>280:c.y+h<s.terrain.height-280);if(!sides.length)return false;const side=sides[Math.floor(s.random()*sides.length)],horizontal=side<2,ux=side===0?1:side===1?-1:0,uy=side===2?1:side===3?-1:0,offset=(s.random()-.5)*100;for(let row=0;row<2;row++)for(let lane=0;lane<5;lane++){const spread=(lane-2)*76+offset,x=horizontal?(side===0?c.x-110-row*70:c.x+w+110+row*70):p[0]+spread,y=horizontal?p[1]+spread:(side===2?c.y-110-row*70:c.y+h+110+row*70);queue.push({x,y,at:s.elapsed+row*.6+Math.abs(lane-2)*.09,options:{slimeType:'mini',behaviour:'rush',speed:185,rushX:ux,rushY:uy,rushAge:0,rushLife:(horizontal?w:h)/185+5,jumpCooldown:0}});}}
  else if(['poison-flank','volatile-gap','guarded-pack'].includes(type)){const side=s.random()<.5?-1:1,baseX=side<0?c.x-140:c.x+w+140;const types=type==='poison-flank'?['normal','spitter','normal','mini','normal']:type==='volatile-gap'?['normal','volatile','normal','volatile','normal']:['normal','guardian','normal','purple','normal'];for(let i=0;i<types.length;i++)queue.push({x:baseX-Math.abs(i-2)*side*60,y:p[1]+(i-2)*140,at:s.elapsed+i*.45,options:{slimeType:types[i],formation:type,jumpCooldown:2}});}
  else{const cx=c.x+w/2,cy=c.y+h/2,r=Math.hypot(w/2,h/2)+110,a=s.random()*Math.PI*2;for(let i=0;i<16;i++){if(i>=13)continue;const angle=a+i*Math.PI/8;queue.push({x:cx+Math.cos(angle)*r,y:cy+Math.sin(angle)*r,at:s.elapsed+(i%4)*.4,options:{formation:'encirclement',slimeType:'normal'}});}}
  queue.sort((a,b)=>a.at-b.at);queue.splice(limit);queue.forEach((arrival,i)=>{arrival.at=s.elapsed+i*.85;});const record={type,at:s.elapsed,spawned:0,planned:queue.length,comfort:{...this.state},cancelled:false};this.history.push(record);this.history=this.history.slice(-12);this.pending={queue,record};this.comfortSince=null;this.nextEvent=s.elapsed+85+s.random()*22;return true;
 }
 introduceFrenzyElite(t){
  if(t<this.frenzyEliteAt||t<this.eliteRetryAt)return false;
  this.eliteRetryAt=t+1.25;
  if(this.session.enemies.filter(enemy=>enemy.milestoneElite&&!enemy.dead).length>=8)return false;
  if(!this.frenzyElitesQueued){
   this.frenzyElitesQueued=Math.min(5,1+Math.floor(this.frenzyEliteWave/2));
   this.frenzyEliteWave++;
  }
  const milestone=eliteMilestones[this.nextElite%eliteMilestones.length];
  if(!this.ambient({...milestone,maxHp:milestone.hp,elite:true,persistentPursuer:true,
   specialCooldown:1.8,knockbackMult:.22}))return false;
  this.firstEliteArrival??={name:milestone.milestoneElite,time:t};
  this.nextElite++;
  this.frenzyElitesQueued--;
  if(!this.frenzyElitesQueued)this.frenzyEliteAt=t+Math.max(38,96-5*this.frenzyEliteWave);
  return true;
 }
 introduceElite(t){
  if(this.session.mode?.endless)return this.introduceFrenzyElite(t);
  const milestone=eliteMilestones[this.nextElite];
  if(!milestone||t<milestone.at||t<this.eliteRetryAt)return false;
  this.eliteRetryAt=t+1.25;
  if(!this.ambient({...milestone,maxHp:milestone.hp,elite:true,persistentPursuer:true,
   specialCooldown:1.8,knockbackMult:.22}))return false;
  this.firstEliteArrival??={name:milestone.milestoneElite,time:t};
  this.nextElite++;
  const interval=this.ambientPace().interval;
  this.eliteRetryAt=t+interval;
  this.session.nextSpawn=t+interval;
  if(this.pending?.queue.length)this.pending.queue[0].at=Math.max(this.pending.queue[0].at,t+interval);
  return true;
 }
 get milestones(){return eliteMilestones;}
 setTestTime(t){
  this.reset();
  const index=eliteMilestones.findIndex(elite=>elite.at>=t);
  this.nextElite=index<0?eliteMilestones.length:index;
  this.nextEvent=Math.max(240,t);
 }
 update(){
  const s=this.session;
  if(!s.active||s.training||s.exploration)return;
  const t=s.elapsed,p=s.ctx.bodyCenter();
  this.refreshPopulation(t,p);
  if(!s.devManualSpawns&&this.introduceElite(t))return;
  if(s.devManualSpawns&&!this.pending?.dev)return;
  if(t<this.nextSample)return;
  this.nextSample=t+.25;
  const state=this.comfort();
  if(this.pending){
   const {queue,record}=this.pending;
   if(!this.pending.dev&&(!state.comfortable||t<this.recoveryUntil)){record.cancelled=true;this.pending=null;return;}
   if(queue[0]?.at<=t){
    const arrival=queue.shift();
    if(this.place(arrival.x,arrival.y,arrival.options))record.spawned++;
    s.nextSpawn=t+this.ambientPace().interval;
    if(queue.length)queue[0].at=Math.max(queue[0].at,s.nextSpawn);
    else this.pending=null;
   }
   return;
  }
  if(t<this.nextEvent||t<this.recoveryUntil||t<240&&s.run.level<3)return;
  if(!state.comfortable||state.comfortableFor<10)return;
  this.nextEvent=t+12;
  const patterns=['rush','ring','poison-flank','volatile-gap','guarded-pack'];
  if(this.beginEncounter(patterns[this.eventIndex%patterns.length]))this.eventIndex++;
 }
 draw(){} // No banner, timer, sound cue or other announcement.
}
root.SurvivalDirector=SurvivalDirector;
})(window);
