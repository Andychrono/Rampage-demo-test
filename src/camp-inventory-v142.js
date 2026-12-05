/* Camp equipment screen. Storage, preview loadouts and run builds stay distinct. */
(async()=>{'use strict';
const $=id=>document.getElementById(id),E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const items=(await(await fetch('design/catalogo-equipamentos-proposta.json?v=184')).json()).itens,byId=new Map(items.map(i=>[i.id,i]));
const slots={head:'Cabeça',neck:'Colar',weapon:'Arma',chest:'Peito',arrows:'Flechas',legs:'Calça',boots:'Botas'},vocNames={knight:'Knight',archer:'Archer',sorcerer:'Sorcerer',druid:'Druid'},previewKey='bow-rampage.demo.slime-forest.equipment-preview.v1',storageKey='bow-rampage.demo.slime-forest.inventory.v1';
function slot(i){const c=i.categoria.toLowerCase();return c.startsWith('cabeça')?'head':c.startsWith('peito')?'chest':c.startsWith('calça')?'legs':c.startsWith('botas')?'boots':c.startsWith('flecha')?'arrows':c.startsWith('colar')?'neck':'weapon';}
let bagPage=0,bagSelection=null;let outfits={},storage={version:1,gold:0,materials:{},items:[]},vocation=AdventureJournal.state.vocation,activeSlot=null,page=0,lastFocus,artPromise,selected=null;
try{const old=JSON.parse(localStorage.getItem(previewKey)||'{}');for(const v of Object.keys(vocNames)){outfits[v]={};for(const[s,id]of Object.entries(old[v]||{}))if(slots[s]&&byId.has(id)&&slot(byId.get(id))===s)outfits[v][s]=id;}}catch{}for(const v of Object.keys(vocNames))outfits[v]||={};
try{const old=JSON.parse(localStorage.getItem(storageKey)||'null');if(old?.version===1){storage.gold=Math.max(0,Math.floor(Number(old.gold)||0));const seen=new Set();storage.items=(Array.isArray(old.items)?old.items:[]).filter(i=>i&&typeof i.uid==='string'&&!seen.has(i.uid)&&byId.has(i.model)&&(seen.add(i.uid),true));for(const[id,n]of Object.entries(old.materials||{}))if(/^[a-z0-9-]+$/.test(id)&&Number.isSafeInteger(n)&&n>0)storage.materials[id]=n;}}catch{}
while(!window.Camp125)await new Promise(ok=>setTimeout(ok,20));
await GustavEconomy133.ready;storage=GustavEconomy133.model.snapshot();
const canEquipSlot=(v,place)=>place!=='arrows'||v==='archer';
function canEquip(v,item){
 if(!item||!canEquipSlot(v,slot(item)))return false;
 const required=item.vocacao?.trim().toLowerCase();
 return !required||required===v;
}
const refsKey='bow-rampage.demo.slime-forest.equipment-instances.v142';let instanceRefs={};try{instanceRefs=JSON.parse(localStorage.getItem(refsKey)||'{}');}catch{}if(!instanceRefs||typeof instanceRefs!=='object'||Array.isArray(instanceRefs))instanceRefs={};for(const v of Object.keys(vocNames))instanceRefs[v]||={};
function itemForInstance(uid){const row=storage.items.find(i=>i.uid===uid);return row?ItemRarity142.resolve(byId.get(row.model),row):null;}
function equipped(v,place){if(!canEquipSlot(v,place))return null;const id=outfits[v]?.[place];if(!canEquip(v,byId.get(id)))return null;const row=storage.items.find(i=>i.uid===instanceRefs[v]?.[place]&&i.model===id)||storage.items.find(i=>i.model===id);return row?itemForInstance(row.uid):null;}
function prune(){
 let changed=false;
 const used=new Set(),unresolved=[];
 for(const [v,outfit] of Object.entries(outfits)){
  const refs=instanceRefs[v];
  for(const [place,id] of Object.entries(outfit)){
   const item=byId.get(id);
   if(!canEquip(v,item)||slot(item)!==place){delete outfit[place];changed=true;continue;}
   const row=storage.items.find(i=>i.uid===refs[place]&&i.model===id&&!used.has(i.uid));
   if(row)used.add(row.uid);
   else if(!refs[place])unresolved.push({outfit,refs,place,id});
   else{delete outfit[place];changed=true;}
  }
 }
 for(const {outfit,refs,place,id} of unresolved){
  const row=storage.items.find(i=>i.model===id&&!used.has(i.uid));
  if(row){refs[place]=row.uid;used.add(row.uid);}else delete outfit[place];
  changed=true;
 }
 for(const [v,refs] of Object.entries(instanceRefs)){
  for(const place of Object.keys(refs||{})){
   if(outfits[v]?.[place])continue;
   delete refs[place];changed=true;
  }
 }
 if(changed)save();
}
function usedByAnother(uid,v){
 return Object.entries(instanceRefs).some(([other,refs])=>other!==v&&Object.values(refs||{}).includes(uid));
}
prune();
function save(){try{localStorage.setItem(previewKey,JSON.stringify(outfits));localStorage.setItem(refsKey,JSON.stringify(instanceRefs));}catch{$('inv-save').textContent='Não foi possível guardar a combinação.';}}
async function artReady(){if(!artPromise)artPromise=(async()=>{if(!window.EquipmentArt123)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='src/equipment-art-v123.js';s.onload=ok;s.onerror=no;document.body.append(s);});await EquipmentArt123.readyPromise;})();return artPromise;}
function icon(id){return '<canvas width="128" height="128" data-inv-icon="'+E(id)+'" aria-hidden="true"></canvas>';}
function paint(host){for(const c of host.querySelectorAll('[data-inv-icon]')){const g=c.getContext('2d');g.clearRect(0,0,128,128);EquipmentArt123.draw(g,c.dataset.invIcon,64,64,128);}}
const aliases={'def':'Defesa','vida':'Vida máxima','vida maxima':'Vida máxima','dano aa':'Dano do ataque básico','dano aa do arco':'Dano do ataque básico','coleta':'Alcance de coleta','dano direto aa':'Dano do ataque básico','dano direto do aa':'Dano do ataque básico','area do aa':'Área do ataque básico','area dos impactos do aa':'Área do ataque básico','cadencia do aa':'Cadência do ataque básico','duracao de efeitos':'Duração de efeitos','duracao':'Duração de efeitos'};
function totals(outfit){const result={},contributions=[];for(const [place,value]of Object.entries(outfit)){const item=typeof value==='object'?value:(equipped(vocation,place)?.id===value?equipped(vocation,place):byId.get(value));const id=item?.id;if(!item)continue;for(const {label,key:norm,unit:rawUnit,value} of ItemRarity142.attributes(item)){const name=aliases[norm]||label.replace(/^./,c=>c.toUpperCase()),unit=rawUnit||(/^vida/.test(norm)?'PV':norm==='def'?'pontos':''),key=name+'|'+unit;result[key]??={name,unit,value:0};result[key].value+=value;contributions.push({id,name,unit,value});}}return{rows:Object.values(result).map(r=>({...r,value:Math.round(r.value*1000)/1000})),contributions};}
const modal=document.createElement('div');modal.id='camp-inventory';modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','inv-title');modal.innerHTML=`<section class="shop-box inventory-box"><header class="shop-header"><div class="shop-title-wrap"><h2 id="inv-title" class="shop-title">INVENTÁRIO</h2><div class="shop-subtext">EQUIPAMENTOS E ATRIBUTOS DO AVENTUREIRO</div></div><button id="inv-close" class="btn-close-shop">✕ VOLTAR AO ACAMPAMENTO</button></header><div class="inventory-room"><figure class="inventory-scene"><img src="art/ui/inventory-v131/armory.png" alt="Arsenal do acampamento com armaduras, armas e equipamentos"><figcaption><strong>ARSENAL DO ACAMPAMENTO</strong><span>Prepare seu equipamento antes da jornada.</span></figcaption></figure><section class="inventory-desk"><div class="inventory-top"><label>VOCAÇÃO <select id="inv-vocation">${Object.entries(vocNames).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')}</select></label></div><div class="inventory-equipment"><div id="inv-slots" class="inventory-slots" aria-label="Espaços de equipamento"></div><section id="inv-detail" class="inventory-detail"></section></div><section class="inventory-stats" id="inv-attributes" popover aria-label="Atributos dos itens"><header><h3>Atributos dos itens</h3><span id="inv-equipped-count"></span></header><div id="inv-totals" aria-live="polite"></div><p id="inv-sets"></p></section><p id="inv-save" class="inventory-note">Os atributos dos equipamentos são aplicados na próxima expedição de Sobrevivência.</p><section id="inv-picker" class="inventory-picker" hidden><header><h3>MOCHILA</h3></header><div class="inventory-satchel"><div class="backpack-open-art" aria-hidden="true"></div><div id="inv-candidates"></div></div><nav class="inventory-pages"><button id="inv-prev" class="btn-close-shop">ANTERIOR</button><span id="inv-page"></span><button id="inv-next" class="btn-close-shop">PRÓXIMA</button></nav></section></section></div></section>`;document.body.append(modal);
window.CampPixelArt?.attach(modal.querySelector('.inventory-scene > img'));
const equipment=modal.querySelector('.inventory-equipment');
equipment.append($('inv-picker'));
const rack=document.createElement('section');
rack.className='inventory-rack';
rack.append(modal.querySelector('.inventory-top'),$('inv-slots'));
equipment.prepend(rack);
const inspection=document.createElement('section');
inspection.className='inventory-inspection';
equipment.after(inspection);
const inspectionFooter=document.createElement('div');
inspectionFooter.className='inventory-inspection-footer';
const actionSlot=document.createElement('div');
actionSlot.className='inventory-action-slot';
inspectionFooter.append(actionSlot);
const attributeButton=document.createElement('button');
attributeButton.type='button';
attributeButton.className='btn-close-shop inventory-attributes-toggle';
attributeButton.setAttribute('popovertarget','inv-attributes');
attributeButton.textContent='ATRIBUTOS';
rack.querySelector('.inventory-top').append(attributeButton);
$('inv-attributes').addEventListener('beforetoggle',event=>{
 if(event.newState!=='open')return;
 const anchor=attributeButton.getBoundingClientRect();
 const panel=$('inv-attributes');
 panel.style.left=Math.max(10,Math.min(anchor.left,innerWidth-300))+'px';
 panel.style.top=(anchor.bottom+6)+'px';
 panel.style.maxHeight=Math.max(80,innerHeight-anchor.bottom-16)+'px';
});
inspection.append($('inv-detail'),inspectionFooter, $('inv-save'));
const desk=equipment.parentElement;
const deskContents=document.createElement('div');
deskContents.className='inventory-desk-contents';
deskContents.append(...desk.children);
desk.append(deskContents);
let fitFrame;
function fitDesk(){
 cancelAnimationFrame(fitFrame);
 fitFrame=requestAnimationFrame(()=>{
  if(modal.hidden)return;
  const style=getComputedStyle(desk);
  const height=desk.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
  const layoutHeight=desk.clientWidth<=480?820:620;
  deskContents.style.transform='scale('+Math.max(.1,Math.min(1,height/layoutHeight))+')';
 });
}
const deskResize=new ResizeObserver(fitDesk);
deskResize.observe(desk);



$('inv-detail').setAttribute('aria-live','polite');
$('inv-picker').hidden=false;
const button=document.createElement('button');
button.type='button';
button.id='camp-inventory-open';
button.hidden=true;
function inventoryUnlocked(){
 return window.GustavEconomy142?.model?.chestSnapshot().gustavUnlocked===true;
}
function syncInventoryAccess(){
 button.hidden=!inventoryUnlocked();
}
window.addEventListener('gustav-economy',syncInventoryAccess);
window.addEventListener('storage',syncInventoryAccess);
window.GustavEconomy142.ready.then(syncInventoryAccess);
button.className='camp-path btn-shop-open';
button.innerHTML='<span class="camp-arrow" aria-hidden="true">‹</span><span class="camp-guide"><span class="camp-guide-face" aria-hidden="true"></span><strong>Inventário</strong></span>';
const gustavModal=$('shop-modal');
const narrowGustav=matchMedia('(max-width: 1400px)');
function placeInventoryRoute(){
 (narrowGustav.matches?gustavModal.querySelector('.shop-header-actions'):gustavModal).prepend(button);
}
placeInventoryRoute();
narrowGustav.addEventListener('change',placeInventoryRoute);
const sideReturn=document.createElement('button');
sideReturn.type='button';
sideReturn.className='camp-path btn-shop-open camp-side-return';
sideReturn.innerHTML='<span class="camp-guide"><span class="camp-guide-face camp-guide-gustav" aria-hidden="true"></span><strong>Gustav</strong><small>O Mercador</small></span><span class="camp-arrow" aria-hidden="true">›</span>';
modal.append(sideReturn);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let fromGustav=false, candidateUid=null, closing=false;
function statList(value,css=''){
 const parts=value?.split(';').map(part=>part.trim()).filter(part=>part&&part!=='—'&&part!=='-'&&!/^sem penalidade numérica$/i.test(part))||[];
 return parts.length?'<ul class="inventory-affixes '+css+'">'+parts.map(part=>'<li>'+E(part.replace(/^Def (?=\d)/i,'Defesa '))+'</li>').join('')+'</ul>':'';
}
const slotIcons={
 head:'touca-remendada', neck:'pedra-da-atracao', weapon:'espada-de-treino',
 chest:'gibao-remendado', arrows:'flecha-de-madeira', legs:'calcas-remendadas', boots:'botas-gastas'
};
function render(){prune();const outfit=outfits[vocation];$('inv-slots').innerHTML=Object.entries(slots).filter(([place])=>canEquipSlot(vocation,place)).map(([s,n])=>'<button class="inventory-slot inv-'+s+'" data-inv-slot="'+s+'"'+(outfit[s]?ItemRarityAura144.attributes(equipped(vocation,s)):'')+' aria-pressed="'+(s===activeSlot)+'" title="'+E(n+(outfit[s]?' · '+byId.get(outfit[s]).nome:''))+'"><span>'+n+'</span>'+(outfit[s]?icon(outfit[s]):'<span class="inventory-slot-ghost" aria-hidden="true">'+icon(slotIcons[s])+'</span>')+'</button>').join('');paint($('inv-slots'));for(const b of $('inv-slots').querySelectorAll('[data-inv-slot]')){b.onclick=()=>{activeSlot=b.dataset.invSlot;selected=outfit[activeSlot]||null;candidateUid=null;render();$('inv-slots').querySelector('[aria-pressed=true]').focus({preventScroll:true});};b.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-inventory-model'))e.preventDefault();};b.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData('application/x-inventory-model');if(byId.has(id)&&slot(byId.get(id))===b.dataset.invSlot){equip(id,e.dataTransfer.getData('application/x-inventory-uid'));}};}
const sum=totals(outfit),count=Object.keys(outfit).length;$('inv-equipped-count').textContent=count+' / '+(vocation==='archer'?7:6)+' espaços';$('inv-totals').innerHTML=sum.rows.length?sum.rows.map(r=>'<div class="inventory-stat"><span>'+E(r.name)+'</span><strong class="'+(r.value<0?'negative':'')+'">'+(r.value>0&&r.name!=='Defesa'?'+':'')+r.value.toLocaleString('pt-BR')+(r.unit==='%'?'%':r.unit==='pontos'&&Math.abs(r.value)===1?' ponto':r.unit?' '+r.unit:'')+'</strong></div>').join(''):'<p>Nenhum bônus de equipamento.</p>';const sets={};for(const id of Object.values(outfit)){const set=byId.get(id)?.conjunto;if(set)sets[set]=(sets[set]||0)+1;}$('inv-sets').textContent=Object.entries(sets).map(([set,n])=>set+' · '+n+'/4 peças').join(' • ');renderCandidates();}
function equip(id,uid){const item=byId.get(id),row=storage.items.find(i=>i.model===id&&(!uid||i.uid===uid)&&!usedByAnother(i.uid,vocation));if(!row||!canEquip(vocation,item))return;activeSlot=slot(item);outfits[vocation][activeSlot]=id;instanceRefs[vocation][activeSlot]=row.uid;save();candidateUid=null;render();$('inv-slots').querySelector('[data-inv-slot="'+activeSlot+'"]').focus();}
function renderCandidates(){
 const equippedUids=new Set(Object.keys(outfits[vocation]).map(place=>instanceRefs[vocation][place]));
 const list=storage.items.filter(row=>!equippedUids.has(row.uid)&&!usedByAnother(row.uid,vocation)).map(row=>({...itemForInstance(row.uid),uid:row.uid}));
 page=Math.max(0,Math.min(page,Math.max(0,Math.ceil(list.length/12)-1)));const visibleItems=list.slice(page*12,page*12+12);
$('inv-candidates').innerHTML=Array.from({length:12},(_,index)=>{
 const item=visibleItems[index];
 return item?'<button'+ItemRarityAura144.attributes(item)+' data-inv-model="'+E(item.id)+'" data-inv-uid="'+E(item.uid)+'" aria-label="'+E(item.nome)+'">'+icon(item.id)+'</button>':'<span class="inventory-empty-pocket" aria-hidden="true"></span>';
}).join('');
paint($('inv-candidates'));for(const b of $('inv-candidates').querySelectorAll('[data-inv-model]')){b.type='button';b.setAttribute('aria-pressed',String(b.dataset.invUid===candidateUid));b.onclick=()=>{candidateUid=b.dataset.invUid;for(const card of $('inv-candidates').querySelectorAll('[data-inv-uid]'))card.setAttribute('aria-pressed',String(card===b));renderCandidatePreview();};b.draggable=canEquip(vocation,byId.get(b.dataset.invModel));b.ondragstart=e=>{e.dataTransfer.setData('application/x-inventory-model',b.dataset.invModel);e.dataTransfer.setData('application/x-inventory-uid',b.dataset.invUid);};}$('inv-page').textContent=(list.length?page+1:0)+' / '+Math.ceil(list.length/12);$('inv-prev').disabled=page===0;$('inv-next').disabled=(page+1)*12>=list.length;$('inv-page').parentElement.hidden=list.length<=12;if(!list.slice(page*12,page*12+12).some(item=>item.uid===candidateUid))candidateUid=null;renderCandidatePreview();}
function renderCandidatePreview(){
 const panel=$('inv-detail');
 actionSlot.replaceChildren();
 if(!activeSlot&&!candidateUid){
  panel.innerHTML='<p class="inventory-inspect-empty">Selecione uma peça para examinar seus atributos.</p>';
  return;
 }
 const candidate=candidateUid&&itemForInstance(candidateUid);
 const place=candidate?slot(candidate):activeSlot;
 const current=equipped(vocation,place);
 const item=candidate||current;
 if(!item){
  panel.innerHTML='<div><h3>'+E(slots[place])+'</h3><p>Espaço vazio. Selecione uma peça da mochila para ver seus atributos.</p></div>';
  return;
 }
 const compatible=canEquip(vocation,item);
 const remove=!candidate||candidateUid===instanceRefs[vocation][place];
 const next=remove?null:item;
 const before=totals(current?{[place]:current}:{}).rows;
 const after=totals(next?{[place]:next}:{}).rows;
 const key=row=>row.name+'|'+row.unit;
 const keys=new Map([...before,...after].map(row=>[key(row),row]));
 const diffs=[];
 for(const [id,row] of keys){
  const oldValue=before.find(entry=>key(entry)===id)?.value||0;
  const newValue=after.find(entry=>key(entry)===id)?.value||0;
  const delta=Math.round((newValue-oldValue)*1000)/1000;
  if(delta)diffs.push('<li><span>'+E(row.name)+'</span><strong class="'+(delta>0?'inv-up':'inv-down')+'">'+(delta>0?'+':'')+delta.toLocaleString('pt-BR')+(row.unit==='%'?'%':row.unit?' '+E(row.unit):'')+'</strong></li>');
 }
 panel.innerHTML='<div class="inventory-detail-piece">'+icon(item.id)+'</div><div><h3>'+E(item.nome)+'</h3>'+
  '<span class="item-rarity-label" style="color:'+item.rarityColor+'">'+E(item.rarityName)+'</span>'+
  '<p>'+E(item.vocacao||'Todas as vocações')+' · '+E(slots[place])+(candidate&&!remove?' · Equipado: '+E(current?.nome||'Espaço vazio'):' · Equipado')+'</p>'+
  statList(item.atributos)+statList(item.limite,'inventory-penalty')+
  (item.conjunto?'<p>Conjunto · '+E(item.conjunto)+'</p>':'')+
  '</div><div class="inventory-compare">'+
  (item.afinidade?'<p class="inventory-item-description">'+E(item.afinidade)+'</p>':'')+
  (item.id==='medalhao-do-rei-gelatinoso'&&item.poder_exclusivo?'<p>'+E(item.poder_exclusivo)+'</p>':'')+
  (compatible
   ?'<h4>'+(remove?'Ao desequipar':'Ao equipar')+'</h4>'+
    (diffs.length?'<ul>'+diffs.join('')+'</ul>':'<p>Sem alteração nos atributos.</p>')
   :'<p>Equipamento exclusivo de '+E(item.vocacao||'Archer')+'.</p>')+
  '</div>';
 paint(panel);
 if(!compatible)return;
 const action=document.createElement('button');
 action.type='button';
 action.id=remove?'inv-remove':'inv-equip';
 action.className='btn-close-shop';
 action.textContent=remove?'DESEQUIPAR':'EQUIPAR';
 actionSlot.append(action);
 if(remove)$('inv-remove').onclick=()=>{
  delete outfits[vocation][place];
  delete instanceRefs[vocation][place];
  activeSlot=place;
  candidateUid=null;
  save();
  render();
  $('inv-slots').querySelector('[aria-pressed=true]').focus({preventScroll:true});
 };
 else $('inv-equip').onclick=()=>equip(item.id,candidateUid);
}
async function open(gustavRoute=false){
 await window.GustavEconomy142.ready;
 if(!inventoryUnlocked())return false;
 lastFocus=document.activeElement;
 await artReady();
 if(!inventoryUnlocked())return false;
 fromGustav=gustavRoute;
 sideReturn.hidden=!fromGustav;
 vocation=AdventureJournal.state.vocation;
 $('inv-vocation').value=vocation;
 modal.hidden=false;
 if(fromGustav){gustavModal.inert=true;modal.classList.add('camp-arriving');}
 $('inv-close').textContent=fromGustav?'× VOLTAR AO GUSTAV':'× VOLTAR AO ACAMPAMENTO';
 candidateUid=null;
 activeSlot=null;
 render();
 $('inv-close').focus();
 return true;
}
function close(){
 if(closing||modal.hidden)return;
 $('inv-attributes').hidePopover();
 const finish=()=>{
  modal.hidden=true;
  modal.classList.remove('camp-arriving','camp-departing');
  if(fromGustav)gustavModal.inert=false;
  fromGustav=false;
  closing=false;
  lastFocus?.focus({preventScroll:true});
 };
 if(!fromGustav){finish();return;}
 if(reducedMotion.matches){finish();return;}
 closing=true;
 modal.classList.remove('camp-arriving');
 modal.classList.add('camp-departing');
 setTimeout(finish,650);
}
sideReturn.onclick=close;
sideReturn.hidden=true;
button.onclick=async()=>{
 if(button.getAttribute('aria-busy')==='true')return;
 button.setAttribute('aria-busy','true');
 try{await open(true);}catch(error){console.error(error);}
 finally{button.removeAttribute('aria-busy');}
};
$('inv-close').onclick=close;$('inv-vocation').onchange=e=>{vocation=e.target.value;candidateUid=null;activeSlot=null;render();};$('inv-prev').onclick=()=>{page--;renderCandidates();};$('inv-next').onclick=()=>{page++;renderCandidates();};modal.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if($('inv-attributes').matches(':popover-open'))$('inv-attributes').hidePopover();else close();}if(e.key==='Tab'){const all=[...modal.querySelectorAll('button:not(:disabled),select,input')].filter(el=>el.getClientRects().length);if(e.shiftKey&&document.activeElement===all[0]){all.at(-1).focus();e.preventDefault();}else if(!e.shiftKey&&document.activeElement===all.at(-1)){all[0].focus();e.preventDefault();}}});
// Gustav keeps storage and forging; equipment lives at the camp's Inventory.
const host=document.querySelector('#shop-modal .shop-right-col');
const bag=document.createElement('section');
bag.className='merchant-backpack-panel';bag.id='merchant-bag';
while(host.firstChild)bag.append(host.firstChild);
host.append(bag);
const nav=document.createElement('nav');
nav.className='merchant-stations';
nav.setAttribute('role','tablist');
nav.setAttribute('aria-label','Ofícios do Gustav');
nav.innerHTML='<button id="gustav-tab-bag" role="tab" aria-controls="merchant-bag">MOCHILA</button><button id="gustav-tab-anvil" role="tab" aria-controls="merchant-anvil-panel">BIGORNA</button><button id="gustav-tab-forge" role="tab" aria-controls="merchant-forge-panel">FORJA</button>';
host.prepend(nav);
const anvil=document.createElement('section'),forge=document.createElement('section');
anvil.id='merchant-anvil-panel';forge.id='merchant-forge-panel';
for(const panel of [anvil,forge]){
 panel.className='merchant-forge-panel';panel.hidden=true;
 panel.setAttribute('role','tabpanel');host.append(panel);
}
anvil.setAttribute('aria-labelledby','gustav-tab-anvil');
forge.setAttribute('aria-labelledby','gustav-tab-forge');
for(const [panel,id,label] of [[anvil,'anvil','FRAGMENTAR'],[forge,'forge','FORJAR']]){
 panel.innerHTML=`<div class="workbench-bag">
  <div class="workbench-satchel">
   <div class="backpack-open-art" aria-hidden="true"></div>
   <div id="${id}-pockets" class="workbench-pockets" aria-label="Mochila"></div>
  </div>
  ${id==='forge'?`<div class="workbench-pages">
   <button type="button" id="forge-recipes-open" class="btn-close-shop">Receitas da Forja</button>
   <label id="forge-vocation-label" hidden>Vocação da arma <select id="forge-vocation"></select></label>
  </div>
  <dialog id="forge-recipes" aria-labelledby="forge-recipes-title">
   <header class="forge-recipes-header">
    <h2 id="forge-recipes-title">Receitas da Forja</h2>
    <form method="dialog"><button class="btn-close-shop" autofocus>Fechar</button></form>
    <p>Use 3 fragmentos do mesmo tipo e raridade. A peça sorteada mantém a raridade dos fragmentos. A Forja prioriza modelos que você ainda não possui nessa raridade.</p>
   </header>
   <div class="forge-recipes-body">
    <div id="forge-recipes-list"></div>
    <aside id="forge-recipe-details" aria-live="polite" aria-atomic="true"></aside>
   </div>
  </dialog>`:''}
  <footer class="workbench-footer">
   <nav id="${id}-pages" class="workbench-pages" aria-label="Páginas da mochila">
    <button type="button" class="btn-close-shop" aria-label="Página anterior">‹</button>
    <span></span>
    <button type="button" class="btn-close-shop" aria-label="Próxima página">›</button>
   </nav>
   <p id="${id}-status" role="status"></p>
   <button type="button" id="${id==='anvil'?'forge-break':'forge-craft'}" class="btn-close-shop">${label}</button>
  </footer>
 </div>`;
}
const portraitFrame=$('seller-hero-frame');
const stationScene=document.createElement('div');
stationScene.className='gustav-workbench-scene';
stationScene.hidden=true;
stationScene.innerHTML=`<img class="workbench-anvil-art" src="art/ui/gustav-workbenches-v261/anvil.webp" alt="Bigorna vista de cima">
 <img class="workbench-forge-art" src="art/ui/gustav-workbenches-v261/furnace.webp" alt="Boca da fornalha do Gustav">
 <button type="button" id="anvil-socket" class="workbench-socket" aria-label="Espaço de equipamento na bigorna"></button>
 <div id="forge-sockets" class="workbench-sockets" aria-label="Espaços de fragmentos na fornalha"></div>`;
const workshopFx=document.createElement('div');
workshopFx.className='workbench-fx';
workshopFx.hidden=true;
stationScene.append(workshopFx);
portraitFrame.append(stationScene);
function clearWorkshopFx(){
 workshopFx.hidden=true;
 workshopFx.replaceChildren();
 delete workshopFx.dataset.effect;
}
function revealWorkshopResult(method,outcome){
 const anvilResult=method==='fragment';
 if(portraitFrame.dataset.workbench!==(anvilResult?'anvil':'forge'))return;
 clearWorkshopFx();
 const effect=document.createElement('span');
 effect.className='workbench-impact';
 effect.setAttribute('aria-hidden','true');
 const reward=document.createElement('div');
 reward.className='workbench-reward';
 reward.style.setProperty('--workbench-rarity',ItemRarity142.get(outcome.rarity||outcome.reward.rarity).color);
 if(anvilResult){
  const image=document.createElement('img');
  image.src=fragmentArt[outcome.category];image.alt=fragmentName(outcome.category);
  reward.append(image);
 }else{
  reward.innerHTML=icon(outcome.reward.model);
  reward.setAttribute('aria-label',outcome.name);
  if(window.EquipmentArt123?.ready)paint(reward);
 }
 workshopFx.append(effect,reward);
 workshopFx.dataset.effect=anvilResult?'hammer':'fire';
 workshopFx.hidden=false;
 window.CampNPC135?.audio.play(anvilResult?'hammer':'forge-fire');
}
function showWorkshop(id){
 const active=id==='anvil'||id==='forge';
 if(portraitFrame.dataset.workbench!==id)clearWorkshopFx();
 stationScene.hidden=!active;
 if(active)portraitFrame.dataset.workbench=id;else delete portraitFrame.dataset.workbench;
}
const forgeModel=GustavEconomy142.model;
const forgeVocation=$('forge-vocation'),recipesDialog=$('forge-recipes');
for(const id of forgeModel.forgeVocations)forgeVocation.add(new Option(vocNames[id],id));
forgeVocation.value=AdventureJournal.state.vocation;
if(!forgeVocation.value)forgeVocation.selectedIndex=0;
function showRecipeItem(button){
 const details=$('forge-recipe-details');
 const previous=recipeList.querySelector('.forge-recipe-item[aria-pressed="true"]');
 if(previous===button)return;
 previous?.setAttribute('aria-pressed','false');
 button.setAttribute('aria-pressed','true');
 const model=byId.get(button.dataset.recipeModel);
 const rarity=placedRecipe?.category===slot(model)?placedRecipe.rarity:'common';
 const item=ItemRarity142.resolve(model,{rarity});
 details.innerHTML=`<div class="forge-recipe-preview">${icon(item.id)}</div>
  <h3>${E(item.nome)}</h3>
  <p><span style="color:${item.rarityColor}">${E(item.rarityName)}</span> · ${E(vocNames[item.vocacao?.toLowerCase()]||item.vocacao||'Todas as vocações')}</p>
  ${statList(item.atributos)}${statList(item.limite?.replace(/\.$/,''),'inventory-penalty')}`;
 if(window.EquipmentArt123?.ready)paint(details);
}
function recipeRow(category,vocation){
 const pieces=forgeModel.forgeCandidates(category,vocation);
 if(!pieces.length)return '';
 const buttons=pieces.map(item=>`<button type="button" class="forge-recipe-item" data-recipe-model="${E(item.id)}"
  aria-label="${E(item.nome)}" aria-controls="forge-recipe-details" aria-pressed="false">${icon(item.id)}</button>`).join('');
 const items=`<div class="forge-recipe-items">${buttons}</div>`;
 return vocation?`<div><h4>${E(vocNames[vocation])}</h4>${items}</div>`:items;
}
const recipeList=$('forge-recipes-list');
$('forge-recipes-open').onclick=()=>{
 recipeList.innerHTML=forgeModel.fragmentCategories.map(category=>`<section class="forge-recipe-group">
  <h3><img src="${fragmentArt[category]}" alt="">${E(fragmentName(category))}</h3>
  ${category==='weapon'?'<div class="forge-recipe-vocations">'+forgeModel.forgeVocations.map(vocation=>recipeRow(category,vocation)).join('')+'</div>':recipeRow(category)}
 </section>`).join('');
 for(const button of recipeList.querySelectorAll('.forge-recipe-item')){
  button.onpointerenter=()=>showRecipeItem(button);
  button.onfocus=()=>showRecipeItem(button);
  button.onclick=()=>showRecipeItem(button);
 }
 $('forge-recipe-details').innerHTML='<p class="forge-recipe-hint">Passe o mouse sobre um equipamento para ver seus atributos.</p>';
 recipesDialog.showModal();
 recipeList.scrollTop=0;
 artReady().then(()=>paint(recipesDialog)).catch(console.error);
};
recipesDialog.addEventListener('cancel',event=>event.stopPropagation());
recipesDialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();});
const fragmentArt={
 chest:'art/ui/gustav-fragments-v255/chest.webp',weapon:'art/ui/gustav-fragments-v255/weapon.webp',
 legs:'art/ui/gustav-fragments-v255/legs.webp',boots:'art/ui/gustav-fragments-v255/boots.webp',
 head:'art/ui/gustav-fragments-v255/head.webp',neck:'art/ui/gustav-fragments-v255/neck.webp'
};
const fragmentNames={chest:'Armadura',weapon:'Arma',legs:'Calça',boots:'Bota',head:'Capacete',neck:'Colar'};
let forgeBusy=false,placedItem='',placedRecipe=null;
const workshopPages={anvil:0,forge:0};
const anvilSocket=$('anvil-socket'),forgeSockets=$('forge-sockets');
function fragmentName(category){return 'Fragmento de '+fragmentNames[category].toLowerCase();}
function refreshForgeItems(){renderForge();}
function availableEquipment(){
 const equippedIds=new Set(Object.keys(vocNames).flatMap(v=>Object.keys(slots).map(place=>equipped(v,place)?.instanceUid)));
 return storage.items.filter(row=>!equippedIds.has(row.uid)&&byId.has(row.model)&&forgeModel.fragmentCategories.includes(slot(byId.get(row.model))));
}
const dragType='application/x-gustav-workbench';

function putOnWorkbench(id,key,index){
 if(forgeBusy||portraitFrame.dataset.workbench!==id||!inventoryUnlocked())return;
 if(id==='anvil'){
  if(!availableEquipment().some(row=>row.uid===key))return;
  placedItem=key;
 }else{
  const stack=forgeModel.fragmentStacks(storage.materials).find(row=>row.key===key);
  if(!stack)return;
  if(placedRecipe&&placedRecipe.key!==key){
   $('forge-status').textContent='Use fragmentos da mesma categoria e raridade.';
   return;
  }
  const occupied=placedRecipe?.slots||Array(forgeModel.forgeCost).fill(false);
  const target=index??occupied.indexOf(false);
  if(target<0||occupied[target]||occupied.filter(Boolean).length>=stack.quantity)return;
  occupied[target]=true;placedRecipe={...stack,slots:occupied};
 }
 clearWorkshopFx();
 $(id+'-status').textContent='';
 renderForge();
}
function connectSocket(socket,id,index){
 socket.ondragover=event=>{
  if(event.dataTransfer.types.includes(dragType)){event.preventDefault();event.dataTransfer.dropEffect='move';}
 };
 socket.ondrop=event=>{
  event.preventDefault();
  putOnWorkbench(id,event.dataTransfer.getData(dragType),index);
 };
}
connectSocket(anvilSocket,'anvil');
anvilSocket.onclick=()=>{if(!forgeBusy){placedItem='';renderForge();}};
for(let i=0;i<forgeModel.forgeCost;i++){
 const socket=document.createElement('button');
 socket.type='button';socket.className='workbench-socket';
 socket.setAttribute('aria-label','Espaço de fragmento '+(i+1));
 connectSocket(socket,'forge',i);
 socket.onclick=()=>{
  if(forgeBusy||!placedRecipe?.slots[i])return;
  placedRecipe.slots[i]=false;
  if(!placedRecipe.slots.includes(true))placedRecipe=null;
  renderForge();
 };
 forgeSockets.append(socket);
}
for(const id of ['anvil','forge']){
 const [previous,,next]=$(`${id}-pages`).children;
 previous.onclick=()=>{workshopPages[id]--;renderForge();};
 next.onclick=()=>{workshopPages[id]++;renderForge();};
}
function renderWorkshopBag(id,rows){
 const pages=Math.max(1,Math.ceil(rows.length/12)),page=workshopPages[id]=Math.max(0,Math.min(workshopPages[id],pages-1));
 const [previous,counter,next]=$(id+'-pages').children;
 previous.disabled=page===0;next.disabled=page===pages-1;
 counter.textContent=(page+1)+' / '+pages;
 $(id+'-pages').hidden=pages===1;
 const host=$(id+'-pockets');
 host.replaceChildren(...Array.from({length:12},(_,i)=>{
  const row=rows[page*12+i];
  if(!row){const empty=document.createElement('span');empty.className='workbench-pocket-empty';return empty;}
  const button=document.createElement('button'),key=row.key||row.uid;
  const rank=ItemRarity142.get(row.rarity);
  button.type='button';button.className='workbench-pocket';
  button.dataset.workbenchKey=key;
  button.style.setProperty('--fragment-rarity',rank.color);
  button.setAttribute('aria-label',row.key?fragmentName(row.category)+' '+rank.name:byId.get(row.model).nome);
  button.draggable=!forgeBusy;
  if(row.key){
   const image=document.createElement('img');image.src=fragmentArt[row.category];image.alt='';image.draggable=false;
   const count=document.createElement('strong');count.textContent=row.quantity;
   button.append(image,count);
  }else button.innerHTML=icon(row.model);
  button.onclick=()=>putOnWorkbench(id,key);
  button.ondragstart=event=>{event.dataTransfer.setData(dragType,key);event.dataTransfer.effectAllowed='move';};
  return button;
 }));
 if(window.EquipmentArt123?.ready)paint(host);
}
function renderForge(){
 const equipment=availableEquipment(),stacks=forgeModel.fragmentStacks(storage.materials);
 const onAnvil=equipment.find(row=>row.uid===placedItem);
 if(!onAnvil)placedItem='';
 const current=placedRecipe&&stacks.find(row=>row.key===placedRecipe.key);
 if(!current||placedRecipe.slots.filter(Boolean).length>current.quantity)placedRecipe=null;
 anvilSocket.innerHTML=onAnvil?icon(onAnvil.model):'<span>+</span>';
 anvilSocket.setAttribute('aria-disabled',String(forgeBusy||!onAnvil));
 if(onAnvil&&window.EquipmentArt123?.ready)paint(anvilSocket);
 for(const [i,socket] of [...forgeSockets.children].entries()){
  const occupied=placedRecipe?.slots[i];
  socket.innerHTML=occupied?'<img src="'+fragmentArt[placedRecipe.category]+'" alt="">':'<span>+</span>';
  socket.setAttribute('aria-disabled',String(forgeBusy||!occupied));
 }
 $('forge-vocation-label').hidden=placedRecipe?.category!=='weapon';
 forgeVocation.disabled=forgeBusy;
 $('forge-break').disabled=forgeBusy||!inventoryUnlocked()||!onAnvil;
 $('forge-craft').disabled=forgeBusy||!inventoryUnlocked()||!placedRecipe?.slots.every(Boolean);
 if(!anvil.hidden)renderWorkshopBag('anvil',equipment.filter(row=>row.uid!==placedItem));
 if(!forge.hidden)renderWorkshopBag('forge',stacks.map(row=>row.key===placedRecipe?.key?{...row,quantity:row.quantity-placedRecipe.slots.filter(Boolean).length}:row).filter(row=>row.quantity>0));
}
async function forgeAction(method,...args){
 if(forgeBusy)return;
 forgeBusy=true;renderForge();
 const status=$(method==='fragment'?'anvil-status':'forge-status');
 try{
  const outcome=await GustavEconomy142.act(method,...args);
  if(outcome.ok){
   if(method==='fragment')placedItem='';else placedRecipe=null;
   const rarity=ItemRarity142.get(outcome.rarity||outcome.reward.rarity).name;
   status.textContent=method==='fragment'?outcome.name+' desmontado. Fragmento '+rarity+' guardado.':outcome.name+' · '+rarity+' guardado na mochila.';
   revealWorkshopResult(method,outcome);
  }else status.textContent=outcome.message||'Não foi possível concluir.';
 }catch{status.textContent='Não foi possível concluir.';}
 finally{forgeBusy=false;refreshForgeItems();}
}
$('forge-break').onclick=()=>forgeAction('fragment',placedItem);
$('forge-craft').onclick=()=>{if(placedRecipe?.slots.every(Boolean))forgeAction('forge',placedRecipe.category,placedRecipe.rarity,placedRecipe.category==='weapon'?forgeVocation.value:'');};
function station(id){showWorkshop(id);bag.hidden=id!=='bag';anvil.hidden=id!=='anvil';forge.hidden=id!=='forge';for(const b of nav.children){const active=b.id==='gustav-tab-'+id;b.setAttribute('aria-selected',String(active));b.setAttribute('aria-pressed',String(active));}if(id==='bag')renderBag();else refreshForgeItems();}
nav.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...nav.children],index=e.key==='Home'?0:e.key==='End'?tabs.length-1:(tabs.indexOf(document.activeElement)+(e.key==='ArrowLeft'?tabs.length-1:1))%tabs.length;tabs[index].click();tabs[index].focus();};$('gustav-tab-bag').onclick=()=>station('bag');$('gustav-tab-forge').onclick=()=>station('forge');$('gustav-tab-anvil').onclick=()=>station('anvil');
const bagPages=document.createElement('nav');bagPages.className='bag-pages';bagPages.innerHTML='<button id="bag-prev" class="btn-close-shop">ANTERIOR</button><span id="bag-page"></span><button id="bag-next" class="btn-close-shop">PRÓXIMA</button>';$('backpack-interior').append(bagPages);$('bag-prev').onclick=()=>{bagPage=Math.max(0,bagPage-1);renderBag();};$('bag-next').onclick=()=>{bagPage=Math.min(Math.ceil((storage.items.length+forgeModel.fragmentStacks(storage.materials).length)/12)-1,bagPage+1);renderBag();};
function renderBag(){const contents=[...storage.items,...forgeModel.fragmentStacks(storage.materials).map(fragment=>({...fragment,uid:fragment.key}))];const firstPageFull=contents.length>=12;bagPages.hidden=!firstPageFull;if(!firstPageFull)bagPage=0;if(!contents.some(i=>i.uid===bagSelection))bagSelection=null;const pageCount=Math.max(1,Math.ceil(contents.length/12));bagPage=Math.min(bagPage,pageCount-1);$('bag-prev').disabled=bagPage===0;$('bag-next').disabled=bagPage>=pageCount-1;$('bag-page').textContent=(bagPage+1)+' / '+pageCount;$('bag-occupancy-val').textContent=storage.items.length;$('bag-total-val').textContent='∞';$('backpack-grid-container').innerHTML=Array.from({length:12},(_,cell)=>{const index=bagPage*12+cell,row=contents[index];if(row?.key){const rank=ItemRarity142.get(row.rarity);return '<button type="button" class="backpack-slot fragment-pocket" data-bag-uid="'+E(row.key)+'" data-fragment-key="'+E(row.key)+'" data-rarity="'+rank.id+'" style="--item-rarity:'+rank.color+'" aria-pressed="'+(bagSelection===row.key)+'" title="'+E(fragmentName(row.category)+' · '+rank.name)+'"><img src="'+fragmentArt[row.category]+'" alt="'+E(fragmentName(row.category))+'"><strong>'+row.quantity+'</strong></button>';}return '<button class="backpack-slot '+(!row?'empty':row.uid===bagSelection?'selected':'')+'" data-rarity="'+(row?ItemRarity142.get(row.rarity).id:'')+'" style="--item-rarity:'+(row?ItemRarity142.get(row.rarity).color:'transparent')+';--rarity-rgb:'+(row?ItemRarity142.get(row.rarity).color.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16)).join(','):'0,0,0')+'" aria-pressed="'+!!(row&&row.uid===bagSelection)+'" data-bag-uid="'+E(row?.uid||'')+'" title="'+(row?E(byId.get(row.model).nome)+' · '+ItemRarity142.get(row.rarity).name:'Espaço vazio')+'" data-bag-index="'+index+'" aria-label="'+(row?E(byId.get(row.model).nome):'Espaço vazio '+(index+1))+'">'+(row?icon(row.model)+'<i class="bag-rarity-mark" title="'+ItemRarity142.get(row.rarity).name+'"></i>':'<span>◇</span>')+'</button>';}).join('');if(window.EquipmentArt123?.ready)paint($('backpack-grid-container'));$('item-inspect-panel').replaceChildren();}
$('backpack-grid-container').addEventListener('click',e=>{const button=e.target.closest('[data-bag-uid]');if(!button?.dataset.bagUid)return;bagSelection=button.dataset.bagUid;for(const b of $('backpack-grid-container').children){const selected=b.dataset.bagUid===bagSelection;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));}});
document.querySelector('#shop-modal .backpack-title').textContent='MOCHILA';$('backpack-open').querySelector('span').textContent='ABRIR MOCHILA';document.querySelector('.backpack-interior-label').textContent='EQUIPAMENTOS E PERTENCES';$('backpack-close').textContent='FECHAR MOCHILA';window.openShopModal=()=>{Camp125.enterMerchant();station('bag');};$('backpack-open').onclick=()=>{$('backpack-interior').hidden=false;$('backpack-open').hidden=true;renderBag();};$('backpack-close').onclick=()=>{$('backpack-interior').hidden=true;$('backpack-open').hidden=false;};
function refreshStorage(){try{const v=JSON.parse(localStorage.getItem(storageKey)||'null');if(v?.version===1)storage={...v,items:v.items||[],materials:v.materials||{}};}catch{}prune();renderBag();if(!forge.hidden||!anvil.hidden)refreshForgeItems();if(!modal.hidden&&window.EquipmentArt123?.ready){render();}}
window.addEventListener('gustav-economy',refreshStorage);window.addEventListener('storage',refreshStorage);
window.Inventory142=window.Inventory137=window.Inventory133=window.Inventory131={open,close,items,slot,totals,artReady,refreshStorage,showWorkshop,fragmentName,async selectOwned(uid){refreshStorage();const row=storage.items.find(i=>i.uid===uid);if(!row)return;if(await open())equip(row.model,uid);},itemForInstance,equipped,get outfits(){return JSON.parse(JSON.stringify(outfits));},get storage(){return JSON.parse(JSON.stringify(storage));}};if(new URLSearchParams(location.search).get('inventory')==='1')open().catch(console.error);
})().catch(e=>{console.error(e);});
