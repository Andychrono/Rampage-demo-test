(async()=>{'use strict';
const $=id=>document.getElementById(id),escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const economy=await GustavEconomy133.ready;while(!window.Inventory131)await new Promise(r=>setTimeout(r,20));await Inventory131.artReady();Inventory131.refreshStorage();
const byId=new Map(Inventory131.items.map(i=>[i.id,i])),nav=document.querySelector('.merchant-stations'),host=document.querySelector('#shop-modal .shop-right-col');
const tab=document.createElement('button');tab.id='gustav-tab-shop';tab.setAttribute('role','tab');tab.setAttribute('aria-controls','gustav-shop');tab.textContent='LOJA';nav.prepend(tab);
const panel=document.createElement('section');panel.id='gustav-shop';panel.hidden=true;panel.setAttribute('role','tabpanel');panel.innerHTML=`<header class="gustav-stock-heading"><div><h3>ACHADOS DO GUSTAV</h3></div><strong id="gustav-wallet"></strong></header><div class="gustav-display"><div id="gustav-offers"></div><button id="gustav-rope" type="button" aria-describedby="gustav-rope-note"><span class="gustav-rope-line" aria-hidden="true"></span><span class="gustav-rope-handle" aria-hidden="true"></span><span class="gustav-rope-tag" aria-hidden="true">PUXE</span></button></div><div class="gustav-rope-info"><span id="gustav-rope-note"></span><span id="gustav-rope-time"></span></div><section id="gustav-inspect" aria-live="polite"></section><p id="gustav-message" class="gustav-result" role="status"></p>`;host.append(panel);
let state,selected=null,busy=false,lastPull=-1000;const names={simple:'SIMPLES',good:'BOM',great:'ÓTIMO'};
const icon=id=>'<canvas width="128" height="128" data-shop-icon="'+escape(id)+'" aria-hidden="true"></canvas>';
const shelfBounds134=new Map();
function paint(){for(const c of panel.querySelectorAll('canvas')){const id=c.dataset.shopIcon,frame=EquipmentArt123.frames[id];if(!frame)continue;if(c.hasAttribute('data-appraisal')){const g=c.getContext('2d');g.clearRect(0,0,128,128);EquipmentArt123.draw(g,id,64,64,120);continue;}let bottom=shelfBounds134.get(id);if(bottom===undefined){const pixels=frame.getContext('2d').getImageData(0,0,128,128).data;bottom=127;outer:for(let y=127;y>=0;y--)for(let x=0;x<128;x++)if(pixels[(y*128+x)*4+3]>=32){bottom=y;break outer;}shelfBounds134.set(id,bottom);}const g=c.getContext('2d');g.clearRect(0,0,128,128);g.imageSmoothingEnabled=false;g.drawImage(frame,0,124-bottom);}}

function render(){state=economy.snapshot();const m=state.merchant;$('gustav-wallet').textContent=state.gold+' OURO';document.querySelector('#shop-modal .shop-gold-pill').textContent='OURO: '+state.gold;$('gustav-offers').innerHTML=m.offers.map(o=>'<button title="'+escape(byId.get(o.model).nome)+' · '+names[o.grade]+'" aria-label="'+escape(byId.get(o.model).nome)+' · '+(o.sold?'vendido':o.price+' ouro')+'" class="gustav-offer '+o.grade+(o.sold?' is-sold':'')+'" data-offer="'+o.id+'"'+ItemRarityAura144.attributes(o)+' aria-pressed="'+(selected===o.id)+'">'+icon(o.model)+'<span class="gustav-grade">'+names[o.grade]+'</span><strong>'+escape(byId.get(o.model).nome)+'</strong><span class="gustav-price">'+(o.sold?'VENDIDO':o.price+' ouro')+'</span></button>').join('');for(const b of $('gustav-offers').children)b.onclick=()=>{selected=b.dataset.offer;render();};
const o=m.offers.find(o=>o.id===selected),i=o&&byId.get(o.model);$('gustav-inspect').innerHTML=GustavAppraisal141.html(o,i,state);
if($('gustav-buy'))$('gustav-buy').onclick=()=>act('buy',o.id,m.rotation);
const sec=Math.ceil(m.untilCheckMs/1000),cost=m.freeReady?'GRÁTIS':m.paidPrice+' OURO',rope=$('gustav-rope');$('gustav-rope-note').textContent='Puxe para renovar · '+cost;$('gustav-rope-time').textContent=m.freeReady?'Remessa pronta':Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+' até a próxima chance';rope.setAttribute('aria-label','Puxar cordinha: renovar mercadorias por '+(m.freeReady?'grátis':m.paidPrice+' ouro'));rope.title='Troca as cinco ofertas. '+(m.freeReady?'Usa sua remessa gratuita.':'Custa '+m.paidPrice+' ouro.')+' A cada 8 minutos ativos de sobrevivência, 65% de chance de remessa grátis; após uma falha, a próxima tentativa é garantida.';rope.disabled=busy||(!m.freeReady&&state.gold<m.paidPrice);rope.setAttribute('aria-disabled',String(rope.disabled));rope.classList.toggle('rope-ready',m.freeReady);paint();}
function message(text,error=false){$('gustav-message').textContent=text;$('gustav-message').classList.toggle('is-error',error);}
async function act(kind,id,rotation){if(busy)return;busy=true;if($('gustav-buy'))$('gustav-buy').disabled=true;try{const result=await GustavEconomy133.act(kind==='buy'?'buy':'rotate',kind==='buy'?id:kind,rotation);window.dispatchEvent(new CustomEvent('gustav-transaction',{detail:{kind,result}}));message(result.ok?(kind==='buy'?'Item guardado na mochila.':'Novas mercadorias na prateleira.'):(result.message||'Não foi possível concluir.'),!result.ok);if(result.ok&&kind!=='buy')selected=null;}finally{busy=false;render();}}
function canPull(){const s=economy.snapshot();return !busy&&(s.merchant.freeReady||s.gold>=s.merchant.paidPrice);}
function pull(start=0){const now=performance.now();if(!canPull()||now-lastPull<650)return;lastPull=now;const m=economy.snapshot().merchant;const rope=$('gustav-rope');rope.classList.remove('is-pulled');rope.style.setProperty('--pull-start',start+'px');rope.style.setProperty('--pull-peak',Math.max(26,start)+'px');void rope.offsetWidth;rope.classList.add('is-pulled');setTimeout(()=>rope.classList.remove('is-pulled'),610);act(m.freeReady?'free':'paid',null,m.rotation);}
const rope=$('gustav-rope');let pointer=null,startY=0,pullDistance=0,dragReleased=-1000;
rope.onpointerdown=e=>{if(e.button!==0||!canPull())return;pointer=e.pointerId;startY=e.clientY;pullDistance=0;rope.setPointerCapture(e.pointerId);};
rope.onpointermove=e=>{if(e.pointerId!==pointer)return;if(!canPull()){pointer=null;rope.style.removeProperty('--rope-pull');return;}pullDistance=Math.max(0,Math.min(24,e.clientY-startY));rope.style.setProperty('--rope-pull',pullDistance+'px');};
rope.onpointerup=e=>{if(e.pointerId!==pointer)return;pointer=null;rope.style.removeProperty('--rope-pull');if(pullDistance>=10){dragReleased=performance.now();pull(pullDistance);}};
rope.onpointercancel=()=>{pointer=null;rope.style.removeProperty('--rope-pull');};rope.onlostpointercapture=()=>{pointer=null;rope.style.removeProperty('--rope-pull');};
rope.onclick=()=>{if(performance.now()-dragReleased>400)pull();};
function show(){Inventory131.showWorkshop('shop');panel.hidden=false;$('merchant-bag').hidden=true;$('merchant-anvil-panel').hidden=true;$('merchant-forge-panel').hidden=true;for(const b of nav.children){b.setAttribute('aria-selected',String(b===tab));b.setAttribute('aria-pressed',String(b===tab));}render();}
tab.onclick=show;for(const id of ['gustav-tab-bag','gustav-tab-anvil','gustav-tab-forge'])$(id).addEventListener('click',()=>{panel.hidden=true;});
document.querySelector('#shop-modal .speech-text').textContent='Uma boa peça pode mudar sua jornada. São só cinco ofertas; escolha com cuidado. Minhas remessas mudam com suas aventuras.';
const oldOpen=window.openShopModal;window.openShopModal=()=>{oldOpen();show();};
function storageChanged(){render();Inventory131.refreshStorage();}window.addEventListener('gustav-economy',storageChanged);window.addEventListener('storage',storageChanged);window.addEventListener('adventure-progress',()=>{if(!panel.hidden)render();});
const grid=$('backpack-grid-container');
grid.addEventListener('click',event=>{
 const button=event.target.closest('[data-bag-uid]');
 if(button?.dataset.fragmentKey){inspectFragment(button.dataset.fragmentKey);return;}
 if(button?.dataset.bagUid)inspectOwned(button.dataset.bagUid);
});
function inspectFragment(key,note=''){
 const stack=economy.fragmentStacks(economy.snapshot().materials).find(row=>row.key===key);
 const target=$('item-inspect-panel');
 if(!stack){
  target.textContent=note;
  return;
 }
 const rank=ItemRarity142.get(stack.rarity);
 target.innerHTML='<div class="bag-storage-info bag-sale-card"><h3>'+escape(Inventory131.fragmentName(stack.category))+'</h3><p>'+escape(rank.name)+' · '+stack.quantity+' na mochila</p><button id="bag-sell" class="btn-close-shop">VENDER 1 · '+stack.price+' OURO</button><p role="status">'+escape(note)+'</p></div>';
 $('bag-sell').onclick=async()=>{
  if(busy)return;
  busy=true;$('bag-sell').disabled=true;
  try{
   const result=await GustavEconomy133.act('sellFragment',key,stack.price);
   window.dispatchEvent(new CustomEvent('gustav-transaction',{detail:{kind:'sell',result}}));
   inspectFragment(key,result.ok?'Fragmento vendido.':result.message||'Não foi possível vender.');
  }finally{busy=false;}
 };
}
function inspectOwned(uid,note=''){
 const row=economy.snapshot().items.find(i=>i.uid===uid);
 if(!row)return;
 const item=byId.get(row.model),price=economy.resale(row);
 $('item-inspect-panel').innerHTML='<div class="bag-storage-info bag-sale-card"><h3>'+escape(item.nome)+'</h3><p>Mais informações acesse o inventário.</p><button id="bag-sell" class="btn-close-shop">VENDER · '+price+' OURO</button><p role="status">'+escape(note)+'</p></div>';
 $('bag-sell').onclick=async()=>{if(busy)return;busy=true;$('bag-sell').disabled=true;try{const result=await GustavEconomy133.act('sell',uid,price);window.dispatchEvent(new CustomEvent('gustav-transaction',{detail:{kind:'sell',result}}));if(result.ok){Inventory131.refreshStorage();$('item-inspect-panel').replaceChildren();}else inspectOwned(uid,result.message||'Não foi possível vender.');}finally{busy=false;}};}
window.GustavShop136=window.GustavShop133={open:()=>window.openShopModal(),refresh:render};
window.GustavShop132={open:()=>window.openShopModal(),refresh:render};render();if(new URLSearchParams(location.search).get('shop')==='1')window.openShopModal();
})().catch(e=>{console.error('Loja do Gustav:',e);});
