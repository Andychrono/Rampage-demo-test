(function(root){'use strict';
if(!document.documentElement.classList.contains('expedition-viewport'))return;
function inExpedition(){
 return ['playing','paused','choosing','library'].includes(root.IslandSession?.phase);
}
for(const type of ['contextmenu','dragstart','selectstart']){
 document.addEventListener(type,event=>{
   if(inExpedition())event.preventDefault();
 },true);
}
root.addEventListener('keydown',event=>{
 if(!inExpedition())return;
 const browserChord=(event.ctrlKey||event.metaKey)&&['KeyW','KeyR','KeyA','KeyF','KeyP','KeyS','KeyO','KeyL'].includes(event.code);
 const browserNavigation=event.altKey&&['ArrowLeft','ArrowRight','F4'].includes(event.code);
 const choosing=root.IslandSession?.phase==='choosing';
 const reviewShortcut=/^Digit[1-4]$/.test(event.code)&&!(choosing&&event.code!=='Digit4');
 if(browserChord||browserNavigation||reviewShortcut||['F5','Backspace','BrowserBack','BrowserForward','BrowserRefresh'].includes(event.code)){
  event.preventDefault();
  event.stopImmediatePropagation();
 }
},true);
const $=id=>document.getElementById(id);
const gold=document.createElement('div');
gold.className='expedition-gold';
gold.innerHTML='<span aria-hidden="true">◆</span> <strong>0</strong> ouro';
const goldCount=gold.querySelector('strong');
const clock=$('clock').parentElement;
const kills=$('kills').parentElement;
const scoreboard=document.createElement('div');
scoreboard.className='expedition-scoreboard';
clock.before(scoreboard);
scoreboard.append(clock,kills,gold);
const mapPhoto=new Image();
mapPhoto.onload=()=>{
 const session=root.IslandSession,canvas=$('forest-map');
 if(session?.phase==='paused'&&canvas&&!canvas.hidden)drawMap(canvas,session);
};
mapPhoto.src='art/ui/slime-forest-overview-v196.webp';
function drawMap(canvas,session){
 const forest=session.forest,{width,height,boundaryInset}=forest.terrain;
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const scale=Math.min(w/width,h/height),x=(w-width*scale)/2,y=(h-height*scale)/2;
 g.fillStyle='#101b20';g.fillRect(0,0,w,h);
 if(mapPhoto.naturalWidth){
  g.drawImage(mapPhoto,x,y,width*scale,height*scale);
  g.fillStyle='#101b2033';g.fillRect(x,y,width*scale,height*scale);
 }else{
  g.fillStyle='#354632';
  g.fillRect(x+boundaryInset*scale,y+boundaryInset*scale,(width-2*boundaryInset)*scale,(height-2*boundaryInset)*scale);
 }
 const marker=(px,py,r,color)=>{
  g.beginPath();g.arc(x+px*scale,y+py*scale,r,0,2*Math.PI);
  g.fillStyle=color;g.fill();
 };
 const [px,py]=session.ctx.bodyCenter();
 marker(px,py,8,'#101b20');marker(px,py,5,'#f7f4e9');
}
function renderBuild(container,run){
 container.replaceChildren();
 for(const [label,collection] of [['Poderes',run.powers],['Passivas',run.passives]]){
  const group=document.createElement('div');
  const heading=document.createElement('h3');
  heading.textContent=label;
  group.append(heading);
  const owned=Object.entries(collection);
  if(!owned.length){
   const empty=document.createElement('p');
   empty.textContent=label==='Poderes'?'Nenhum poder adquirido.':'Nenhuma passiva adquirida.';
   group.append(empty);
  }
  for(const [id,rank] of owned){
   const card=run.entry(id),row=document.createElement('article');
   const icon=document.createElement('img');
   icon.src=card.icon;icon.alt='';
   const copy=document.createElement('div'),title=document.createElement('strong'),description=document.createElement('p');
   title.textContent=card.name+' · Nível '+rank;
   description.textContent=id===run.initialPower?root.InitialPowers.describe(run,id):card.description;
   copy.append(title,description);row.append(icon,copy);group.append(row);
  }
  container.append(group);
 }
}
root.ExpeditionHud193={
 drawMap,
 refreshBuild(session){
  const build=document.querySelector(".expedition-pause-build");
  if(build)renderBuild(build,session.run);
 },
 updateLocation(forest){
  const amount=String(forest.gold);
  if(goldCount.textContent!==amount)goldCount.textContent=amount;
 }
};
const life=document.createElement('meter');
life.id='hp';life.min=0;life.max=100;life.value=100;life.setAttribute('aria-label','Vida');
const health=document.querySelector('.health');
health.prepend(Object.assign(document.createElement('span'),{className:'expedition-heart',textContent:'♥'}));
health.firstElementChild.setAttribute('aria-hidden','true');
health.append(life);
clock.classList.add('expedition-clock');
kills.classList.add('expedition-kills');
$('enemy-count').parentElement.hidden=true;
$('xp').closest('label').classList.add('expedition-xp');
const dash=$('dash-ready'), attack=$('attack-ready');
const actions=dash.closest('label');
actions.classList.add('expedition-actions');
const dashBadge=document.createElement('span');
dashBadge.className='expedition-dash';
dashBadge.innerHTML='<span>➤ Dash</span>';
dashBadge.append(dash);
const attackBadge=document.createElement('span');
attackBadge.className='expedition-attack';
attackBadge.append('Ataque ',attack);
actions.replaceChildren(dashBadge,attackBadge);
new MutationObserver(()=>{
 dashBadge.classList.toggle('is-ready',dash.textContent==='Pronto');
}).observe(dash,{childList:true,characterData:true,subtree:true});
dashBadge.classList.add('is-ready');
$('collected-xp').parentElement.hidden=true;
const install=root.ForestPause.install;
root.ForestPause.install=function(session){
 install.call(this,session);
 const panel=$('forest-pause'),section=panel.querySelector('section');
 const menu=document.createElement('div');
 menu.className='expedition-pause-menu';
 $('forest-pause-title').textContent='Jornada em pausa';
 const map=document.createElement('div');
 map.className='expedition-pause-map';
 const legend=$('forest-map-legend');
 legend.classList.add('expedition-map-legend-hidden');
 map.append($('forest-map-message'),$('forest-map'),legend);
 const options=document.createElement('details');
 options.className='expedition-settings';
 options.innerHTML='<summary>Opções</summary><div class="expedition-options"></div>';
 const controls=options.lastElementChild;
 controls.append($('sound-toggle'),document.querySelector('.sound-volume'),$('fullscreen'));
 const help=document.createElement('details');
 help.innerHTML='<summary>Controles</summary><p>WASD ou setas · Mover<br>Shift · Correr<br>Espaço · Dash<br>Clique, segure o mouse ou J · Atacar<br>E · Abrir baú</p>';
 const portrait=document.createElement('img');
 portrait.className='expedition-pause-portrait';
 portrait.alt='';
 menu.append($('forest-pause-title'),portrait,$('forest-resume'),options,help);
 const build=document.createElement('div');
 build.className='expedition-pause-build';
 new MutationObserver(()=>{
  if(panel.hidden)return;
  renderBuild(build,session.run);
  portrait.src='art/ui/bow-camp-v125/assets/characters/'+session.ctx.player.vocation+'_idle.png';
 }).observe(panel,{attributes:true,attributeFilter:['hidden']});
 section.prepend(menu,map,build);
};
})(window);
