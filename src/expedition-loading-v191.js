(function(root){
 'use strict';
 if(!document.documentElement.classList.contains('expedition-loading'))return;
 const screen=document.getElementById('expedition-loading-screen');
 const status=document.getElementById('expedition-load-status');
 const charge=document.querySelector('.expedition-charge');
 const trail=charge.querySelector('.expedition-charge-fill');
 const track=charge.querySelector('.expedition-slime-track');
 const readout=document.getElementById('expedition-load-percent');
 const back=document.getElementById('expedition-load-back');
 const reducedMotion=root.matchMedia('(prefers-reduced-motion: reduce)');
 // The on-screen percentage is choreography, independent of asset progress.
 const visualLoadMs=20000;
 let motion=[],stops=[],frame=0,failed=false;

 function move(nextStops,duration,easing='linear'){
  stops=nextStops;
  const options={duration,easing,fill:'forwards'};
  const animations=[
   track.animate(stops.map(({amount,offset})=>({offset,transform:'translateX('+amount+'%)'})),options),
   trail.animate(stops.map(({amount,offset})=>({offset,transform:'scaleX('+amount/100+')'})),options)
  ];
  const startTime=document.timeline.currentTime;
  for(const animation of animations)animation.startTime=startTime;
  for(const animation of motion)animation.cancel();
  motion=animations;
 }
 function display(){
  const progress=motion[0].effect.getComputedTiming().progress??0;
  const endIndex=Math.max(1,stops.findIndex(stop=>stop.offset>=progress));
  const before=stops[endIndex-1],after=stops[endIndex];
  const fraction=(progress-before.offset)/(after.offset-before.offset);
  const distance=before.amount+(after.amount-before.amount)*fraction;
  const whole=Math.min(100,Math.floor(distance+.0001));
  if(charge.getAttribute('aria-valuenow')!==String(whole)){
   charge.setAttribute('aria-valuenow',whole);
   readout.textContent=whole+'%';
  }
  return distance;
 }
 function tick(){
  display();
  frame=root.requestAnimationFrame(tick);
 }
 move([
  {amount:0,offset:0},{amount:85,offset:.2},{amount:96,offset:.5},{amount:99,offset:1}
 ],visualLoadMs*5);
 frame=root.requestAnimationFrame(tick);

 async function enter(start){
  if(failed)return;
  const current=display();
  const duration=reducedMotion.matches?0:Math.max(160,Math.min(750,(100-current)*11));
  move([{amount:current,offset:0},{amount:100,offset:1}],duration,'cubic-bezier(.48,.18,.78,.62)');
  await motion[0].finished.catch(()=>{});
  if(failed)return;
  display();
  root.cancelAnimationFrame(frame);
  start();
  document.documentElement.classList.remove('expedition-loading');
  screen.hidden=true;
 }
 function fail(){
  failed=true;
  root.cancelAnimationFrame(frame);
  for(const animation of motion)animation.pause();
  screen.classList.add('expedition-load-failed');
  status.textContent='A fase não pôde ser carregada.';
  back.hidden=false;
  back.focus();
 }
 root.ExpeditionLoading191={enter,fail};
 root.addEventListener('load',()=>{if(!root.IslandGame||!root.AdventureJournal)fail();},{once:true});
})(window);
