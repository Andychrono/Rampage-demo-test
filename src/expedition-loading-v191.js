(function(root){
 'use strict';
 const html=document.documentElement;
 const screen=document.createElement('section');
 screen.id='expedition-loading-screen';
 screen.setAttribute('aria-labelledby','expedition-load-title');
 screen.innerHTML=`
  <div class="expedition-load-panel">
   <h2 id="expedition-load-title">Floresta das Slimes</h2>
   <p id="expedition-load-status" role="status">Preparando a expedição</p>
   <div class="expedition-charge" aria-hidden="true">
    <span class="expedition-charge-fill"></span>
    <span class="expedition-slime-track"><span class="expedition-slime"><span class="expedition-slime-frame"><span class="expedition-slime-strip"></span></span></span></span>
   </div>
   <a id="expedition-load-back" href="index.html?camp=1" hidden>Voltar ao acampamento</a>
  </div>`;
 document.currentScript.before(screen);

 const status=screen.querySelector('#expedition-load-status');
 const back=screen.querySelector('#expedition-load-back');
 const fill=screen.querySelector('.expedition-charge-fill');
 const track=screen.querySelector('.expedition-slime-track');
 const strip=screen.querySelector('.expedition-slime-strip');
 const arrivalKey='expedition-loading-start';
 const loadEstimateKey='expedition-loading-estimate-ms';
 const initialLoadMs=21000;
 const visualMarginMs=2000;
 const reducedMotion=root.matchMedia('(prefers-reduced-motion: reduce)');
 const now=()=>performance.timeOrigin+performance.now();
 let estimatedLoadMs=initialLoadMs;
 try{
  const saved=Number(root.localStorage.getItem(loadEstimateKey));
  if(Number.isFinite(saved)&&saved>0)estimatedLoadMs=saved;
 }catch{}
 const visualLoadMs=estimatedLoadMs+visualMarginMs;
 let startedAt=0,motion=[];
 let failed=false;

 function move(points,duration,elapsed=0,easing='linear'){
  const options={duration,fill:'both',easing};
  const next=[
   track.animate(points.map(([offset,amount])=>({offset,transform:'translateX('+amount*100+'%)'})),options),
   fill.animate(points.map(([offset,amount])=>({offset,transform:'scaleX('+amount+')'})),options)
  ];
  const start=document.timeline.currentTime-elapsed;
  for(const animation of next)animation.startTime=start;
  for(const animation of motion)animation.cancel();
  motion=next;
  return next[0];
 }
 function extend(animation,from){
  animation.finished.then(()=>{
   if(motion[0]!==animation||failed)return;
   const next=from+(1-from)*.5;
   extend(move([[0,from],[1,next]],visualLoadMs),next);
  },()=>{});
 }
 function begin(start){
  startedAt=start;
  // Leave enough distance for visible forward motion when the phase takes longer.
  const points=[[0,0],[.25,.78],[.4,.92],[.65,.975],[1,.992]];
  extend(move(points,visualLoadMs*4,Math.max(0,now()-start)),.992);
 }
 function show(){
  const start=now();
  try{root.sessionStorage.setItem(arrivalKey,String(start));}catch{}
  html.classList.add('expedition-loading');
  begin(start);
 }
 function hide(){
  for(const animation of motion)animation.cancel();
  motion=[];
  try{root.sessionStorage.removeItem(arrivalKey);}catch{}
  html.classList.remove('expedition-loading');
 }
 async function enter(start){
  if(failed)return;
  const loadedIn=now()-startedAt;
  if(loadedIn>0){
   try{root.localStorage.setItem(loadEstimateKey,String(.7*estimatedLoadMs+.3*loadedIn));}catch{}
  }
  if(!reducedMotion.matches){
   const width=track.getBoundingClientRect().width;
   const translate=new DOMMatrixReadOnly(getComputedStyle(track).transform).m41;
   const from=width?Math.max(0,Math.min(1,translate/width)):0;
   const duration=Math.min(1500,Math.max(100,(1-from)*visualLoadMs*.28));
   for(const animation of strip.getAnimations())animation.updatePlaybackRate(1.7);
   await move([[0,from],[1,1]],duration,0,'cubic-bezier(.45,.24,.7,.58)').finished;
   await new Promise(resolve=>root.requestAnimationFrame(resolve));
  }
  if(failed)return;
  start();
  hide();
 }
 function fail(){
  failed=true;
  for(const animation of motion)animation.pause();
  screen.classList.add('expedition-load-failed');
  status.textContent='A fase não pôde ser carregada.';
  back.hidden=false;
  back.focus();
 }
 root.ExpeditionLoading191={show,hide,enter,fail};
 if(html.classList.contains('expedition-loading')){
  let start=now();
  try{
   start=Number(root.sessionStorage.getItem(arrivalKey))||start;
   root.sessionStorage.removeItem(arrivalKey);
  }catch{}
  begin(start);
  root.addEventListener('load',()=>{if(!root.IslandGame||!root.AdventureJournal)fail();},{once:true});
 }
})(window);
