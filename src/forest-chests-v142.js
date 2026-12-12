/* Four persistent-claim chests per survival expedition. No rewards in training/exploration. */
(async()=>{'use strict';
const e=window.GustavEconomy142;if(!e)return;const model=await e.ready;
while(!window.IslandGame?.ready)await new Promise(r=>setTimeout(r,25));
const s=IslandSession,f=s.forest;let busy=false,cache=model.chestSnapshot(),runId=null,reachability=null;
const eliteChests=[];
const mazeHome={x:f.chest.x,y:f.chest.y};const chests=[Object.assign(f.chest,{treasureId:'maze'})];
const presets={maze:[[mazeHome.x,mazeHome.y],[6100,2800],[7160,3300]],oldwood:[[2600,1780],[1450,1160],[3500,1320]],marsh:[[2230,3650],[1480,4680],[2900,4350]],ruins:[[5650,4460],[6700,4870],[4700,4500]]};
function accessible(p){if(!reachability)return true;return [[95,0],[-95,0],[0,95],[0,-95]].some(([dx,dy])=>{const q={x:p.x+dx,y:p.y+dy},id=reachability.nearest(q.x,q.y);if(id<0||reachability.distance[id]<0||!s.terrain.canStand(q.x,q.y,18))return false;return reachability.clear(q,{x:(id%reachability.cols+.5)*32,y:(Math.floor(id/reachability.cols)+.5)*32},18);});}
function spot(x,y){for(let radius=0;radius<=600;radius+=25)for(let a=0;a<(radius?24:1);a++){const angle=a*Math.PI/12,xx=x+Math.cos(angle)*radius,yy=y+Math.sin(angle)*radius;if(s.terrain.canStand(xx,yy,95)&&[[100,0],[-100,0],[0,100],[0,-100]].filter(([dx,dy])=>s.terrain.canStand(xx+dx,yy+dy,18)).length>=3&&accessible({x:xx,y:yy}))return{x:xx,y:yy};}throw Error('Não há espaço seguro para o baú.');}
for(const[id,x,y]of [['oldwood',2600,1780],['marsh',2230,3650],['ruins',5650,4460]])chests.push(f.add({kind:'chest',treasureId:id,...spot(x,y),variant:0,width:90,radius:28,solid:true,opened:false}));
const registration=await(await fetch('art/environment/forest-chests-v142/registration.json')).json(),sheet=new Image();sheet.src=registration.file;await sheet.decode();const cw=Math.max(...registration.rects.map(r=>r[2])),ch=Math.max(...registration.rects.map(r=>r[3]));f.frames.treasure142=[];f.shadows.treasure142=[];for(const rect of registration.rects){const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const g=cv.getContext('2d');g.drawImage(sheet,...rect,(cw-rect[2])/2,ch-rect[3],rect[2],rect[3]);f.frames.treasure142.push(cv);const sh=document.createElement('canvas');sh.width=cw;sh.height=ch;const sg=sh.getContext('2d');sg.drawImage(cv,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle='#09170d';sg.fillRect(0,0,cw,ch);f.shadows.treasure142.push(sh);}
const solidRef=f.solidRef;f.solidRef=function(o){if(o.treasureId&&(o.treasureId!=='maze'||cache.mapUnlocked))return{kind:'treasure142',index:o.opened?1:0,width:o.width};return solidRef.call(this,o);};
function sync(){cache=model.chestSnapshot();f.mapUnlocked=cache.mapUnlocked;for(const c of [...chests,...eliteChests]){
 const opened=!!cache.runs[runId]?.[c.treasureId]?.claimed;
 if(opened&&!c.opened&&c.treasureId.startsWith('elite-'))c.openedAt=performance.now();
 c.opened=opened;
}}
function placeChests(){let seed=2166136261;for(const c of runId||'preview')seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const solids=chests.map(c=>c.solid);for(const c of chests)c.solid=false;try{if(!reachability){reachability=new EnemyNavigation(s.terrain);reachability.field(4096,3072);}const choices=chests.map(c=>{if(c.treasureId==='maze'&&!cache.mapUnlocked)return[mazeHome];const points=[];for(const[x,y]of presets[c.treasureId])try{points.push(spot(x,y));}catch{}for(let n=points.length-1;n>0;n--){const j=Math.floor(random()*(n+1));[points[n],points[j]]=[points[j],points[n]];}return points;});const chosen=[];function pick(index){if(index===chests.length)return true;for(const p of choices[index]){if(chosen.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<1500))continue;chosen.push(p);if(pick(index+1))return true;chosen.pop();}return false;}if(!pick(0))return;
for(const[key,list]of f.bins){const rest=list.filter(o=>!chests.includes(o));if(rest.length)f.bins.set(key,rest);else f.bins.delete(key);}for(let n=0;n<chests.length;n++){const c=chests[n];Object.assign(c,chosen[n]);const key=Math.floor(c.x/f.cells)+','+Math.floor(c.y/f.cells);if(!f.bins.has(key))f.bins.set(key,[]);f.bins.get(key).push(c);}f.collisionRevision=(Number(f.collisionRevision)||0)+1;}finally{chests.forEach((c,n)=>c.solid=solids[n]);}s.navigation.reset();}
function newRun(){eliteChests.length=0;runId=MerchantRunBridge132.progress?.id||null;busy=false;sync();placeChests();}

const restart=s.restart;s.restart=function(...a){const result=restart.apply(this,a);newRun();return result;};newRun();s.navigation.reset();
const card=document.createElement('div');card.id='forest-chest-reward';card.hidden=true;card.setAttribute('role','status');card.setAttribute('aria-live','polite');card.innerHTML='<div class="chest-reward-icon"></div><div><small>BAÚ DA FLORESTA</small><strong></strong><p></p></div>';document.body.append(card);let hideTimer;
function announce(reward,error){clearTimeout(hideTimer);const title=card.querySelector('strong'),text=card.querySelector('p'),icon=card.querySelector('.chest-reward-icon');icon.replaceChildren();card.style.removeProperty('--loot-color');if(error){title.textContent='Baú fechado';text.textContent=error;}else if(reward.kind==='item'){const item=modelCatalog.get(reward.model),rarity=ItemRarity142.get(reward.rarity);title.textContent=item.nome;text.textContent=rarity.name+' · Guardado na mochila';card.style.setProperty('--loot-color',rarity.color);const cv=document.createElement('canvas');cv.width=cv.height=128;icon.append(cv);equipmentArt().then(()=>{if(cv.isConnected)EquipmentArt123.draw(cv.getContext('2d'),item.id,64,64,120);}).catch(()=>{});}else if(reward.kind==='bag'){const img=new Image();img.src='art/ui/bow-camp-v125/assets/props/gustav-discovery-bag.png';img.alt='';icon.append(img);title.textContent='Sacolinha do Gustav';text.textContent='Encontrada! Leve de volta ao mercador no acampamento.';}else if(reward.kind==='map'){title.textContent='Mapa da Floresta';text.textContent='Desbloqueado para sempre · Esc para consultar';icon.textContent='✦';}else{title.textContent='+'+reward.gold+' ouro';text.textContent='Guardado na mochila';icon.textContent='◆';}card.hidden=false;hideTimer=setTimeout(()=>{card.hidden=true;},6000);}
const catalog=(await(await fetch('design/catalogo-equipamentos-proposta.json')).json()).itens,modelCatalog=new Map(catalog.map(i=>[i.id,i]));let artPromise;
function equipmentArt(){if(!artPromise)artPromise=(async()=>{if(!window.EquipmentArt123)await new Promise((ok,no)=>{const script=document.createElement('script');script.src='src/equipment-art-v123.js?v=239';script.onload=ok;script.onerror=no;document.body.append(script);});await EquipmentArt123.readyPromise;})();return artPromise;}
const dropEliteLoot=s.dropEliteLoot;
s.dropEliteLoot=function(enemy){
 if(!runId||this.training||this.exploration||f.kingEncounter||!enemy.milestoneElite)return dropEliteLoot.call(this,enemy);
 const index=this.director.milestones.findIndex(elite=>elite.milestoneElite===enemy.milestoneElite);
 if(index<0)return dropEliteLoot.call(this,enemy);
 if(eliteChests.some(c=>c.treasureId==='elite-'+index)||this.random()>=.30){
  f.addLoot({kind:'gold',x:enemy.x,y:enemy.y,age:0,value:3+Math.floor(this.random()*5)});
  return;
 }
 const [px,py]=this.ctx.bodyCenter(),toward=Math.atan2(py-enemy.y,px-enemy.x);
 let position={x:enemy.x,y:enemy.y};
 for(const offset of [0,Math.PI/2,-Math.PI/2,Math.PI]){
  const angle=toward+offset,x=enemy.x+Math.cos(angle)*76,y=enemy.y+Math.sin(angle)*76;
  if(this.terrain.canStand(x,y,20)){position={x,y};break;}
 }
 eliteChests.push({...position,treasureId:'elite-'+index,opened:false});
};
const ground=f.ground;
f.ground=function(ctx,camera,w,h){
 ground.call(this,ctx,camera,w,h);
 const now=performance.now();
 for(const c of eliteChests){
  const age=c.opened?now-c.openedAt:0;
  if(age>=5000)continue;
  if(c.x<camera.x-80||c.y<camera.y-80||c.x>camera.x+w+80||c.y>camera.y+h+80)continue;
  const frame=this.frames.treasure142[c.opened?1:0];
  if(!frame)continue;
  ctx.save();
  if(!c.opened){
   const glow=ctx.createRadialGradient(c.x,c.y,6,c.x,c.y,55);
   glow.addColorStop(0,'#bd8bf360');glow.addColorStop(1,'#bd8bf300');
   ctx.fillStyle=glow;ctx.fillRect(c.x-55,c.y-55,110,110);
  }
  ctx.globalAlpha*=Math.min(1,(5000-age)/550);
  ctx.filter='hue-rotate(230deg) saturate(1.5) brightness(1.25)';
  const height=92*frame.height/frame.width;
  ctx.drawImage(frame,c.x-46,c.y-height*.8,92,height);
  ctx.restore();
 }
};
const near=()=>{const p=s.ctx.bodyCenter();return [...chests,...eliteChests].filter(c=>!c.opened&&Math.hypot(p[0]-c.x,p[1]-c.y)<=115).sort((a,b)=>Math.hypot(p[0]-a.x,p[1]-a.y)-Math.hypot(p[0]-b.x,p[1]-b.y))[0];};
f.interact=async session=>{if(f.kingEncounter?.chest)return f.openKingChest(session);const c=near();if(!c||busy||!session.active||session.phase!=='playing')return false;if(session.training||session.exploration||!runId){announce(null,'Tesouros são recolhidos no modo Sobrevivência.');return false;}busy=true;const currentRun=runId;try{const result=await e.act('openChest',{runId:currentRun,chestId:c.treasureId,direct:true,mode:session.mode?.id});if(runId!==currentRun)return false;sync();if(!result.ok){if(result.error!=='claimed')announce(null,result.message||'Não foi possível guardar a recompensa.');return false;}if(result.reward.kind==='map')try{localStorage.setItem(f.storageKey,'1');}catch{}if(result.reward.kind==='gold')f.chestGold+=result.reward.gold;announce(result.reward);window.dispatchEvent(new Event("run-loot-change"));GameAudio?.play('confirm',{volume:.55,cooldown:.3});session.ctx.draw();return true;}finally{busy=false;}};
f.interactionHint=(ctx,session)=>{if(f.kingEncounter?.chest)return f.kingChestHint(ctx,session);const c=near();if(!c)return;ctx.save();ctx.fillStyle='#f1d69b';ctx.strokeStyle='#142319';ctx.lineWidth=4;ctx.font='bold 16px system-ui';ctx.textAlign='center';const text=busy?'Abrindo…':c.treasureId.startsWith('elite-')?'E · Abrir baú de elite':'E · Abrir baú';ctx.strokeText(text,c.x,c.y-65);ctx.fillText(text,c.x,c.y-65);ctx.restore();};
window.addEventListener('gustav-economy',sync);window.addEventListener('storage',sync);
window.ForestChests142={chests,get eliteChests(){return [...eliteChests];},presets,accessible,sync,equipmentArt,get runId(){return runId;},get ready(){return true;}};
})().catch(error=>console.error('Baús da floresta:',error));
