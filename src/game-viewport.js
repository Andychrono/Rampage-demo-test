/* The expedition fills the window. Review pages keep their fixed framing. */
(function(root){'use strict';
const canvas=document.getElementById('stage'),main=document.querySelector('main');
const framed=!!document.querySelector('.stage-wrap');
const expedition=framed&&new URLSearchParams(location.search).get('entry')==='camp';
const html=document.documentElement;
let width=1920,height=1080,scale=1;
if(framed){html.classList.add('fixed-game-viewport');main.dataset.gameFrame='1920x1080';}
if(expedition)html.classList.add('expedition-viewport');
function fit(){
 const w=root.innerWidth,h=root.innerHeight;
 scale=Math.min(w/1920,h/1080);
 if(expedition){
  scale=Math.max(w/3840,h/3840,Math.min(h/1080,w/960));
  width=Math.round(w/scale);height=Math.round(h/scale);
  main.dataset.gameFrame=width+'x'+height;
  html.style.setProperty('--game-width',w/scale+'px');
  html.style.setProperty('--game-height',h/scale+'px');
 }
 if(canvas){
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
 }
 html.style.setProperty('--game-display-scale',String(scale));
 root.IslandSession?.ctx?.draw();
}
fit();root.addEventListener('resize',fit);document.addEventListener('fullscreenchange',fit);
if(canvas&&!expedition){
 new MutationObserver(()=>{
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
 }).observe(canvas,{attributes:true,attributeFilter:['width','height']});
}
const fullscreen=document.getElementById('fullscreen');
if(fullscreen){
 fullscreen.onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await document.documentElement.requestFullscreen();
  }catch{fullscreen.textContent='Tela cheia indisponível';}
 };
 document.addEventListener('fullscreenchange',()=>{fullscreen.textContent=document.fullscreenElement?'Sair da tela cheia':'Tela cheia';});
}
root.GameViewport=Object.freeze({
 get width(){return width;},get height(){return height;},get aspect(){return width/height;},get displayScale(){return scale;}
});
})(window);
