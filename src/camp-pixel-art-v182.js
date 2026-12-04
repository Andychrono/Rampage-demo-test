(function(root){
'use strict';
// Render portraits at the same resolution as the original Bow Rampage.
function attach(portrait){
 if(!portrait||portrait.classList.contains('npc-pixel-bound'))return;
 const pixels=document.createElement('canvas');
 const context=pixels.getContext('2d');
 if(!context)return;
 portrait.classList.add('npc-pixel-bound');
 pixels.className=portrait.classList.contains('seller-avatar-img')?'seller-avatar-img npc-pixels':'inventory-art-pixels';
 pixels.setAttribute('aria-hidden','true');
 pixels.hidden=true;
 portrait.after(pixels);
 function render(){
  if(!portrait.naturalWidth)return;
  pixels.width=Math.min(192,portrait.naturalWidth);
  pixels.height=Math.round(pixels.width*portrait.naturalHeight/portrait.naturalWidth);
  context.imageSmoothingQuality='high';
  context.drawImage(portrait,0,0,pixels.width,pixels.height);
  pixels.style.filter=getComputedStyle(portrait).filter;
  pixels.hidden=false;
  portrait.classList.add('npc-pixel-source');
 }
 portrait.addEventListener('load',render);
 if(portrait.complete)render();
}
root.CampPixelArt={attach};
for(const id of ['seller-portrait','witch-portrait','gardener-portrait'])attach(document.getElementById(id));
})(window);
