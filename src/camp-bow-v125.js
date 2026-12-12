(async()=>{'use strict';
const $=id=>document.getElementById(id),J=AdventureJournal,E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),data=await(await fetch('src/camp-data-v124.json?v=329')).json();
const ids=['knight','sorcerer','druid','archer'],power=Object.fromEntries(ids.map(vocation=>[vocation,RunCardCatalog.find(card=>card.id===InitialPowers.ids[vocation]).name])),weapons={knight:'ESPADA',archer:'ARCO',sorcerer:'WAND',druid:'ROD'};
let selected=J.state.vocation,catalogReady=false;
const cache=new Map();function load(src){if(!cache.has(src))cache.set(src,new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error(src));im.src=src;}));return cache.get(src);}
async function cropped(art,{cleanEdges=false}={}){
 const im=await load(art.sheet),c=document.createElement('canvas');
 const [x,y,width,height]=art.rect;
 const padding=cleanEdges?4:0;
 c.width=width+padding*2;
 c.height=height+padding*2;
 const context=c.getContext('2d');
 context.drawImage(im,x,y,width,height,padding,padding,width,height);
 if(cleanEdges){
  const pixels=context.getImageData(padding,padding,width,height);
  for(let alpha=3;alpha<pixels.data.length;alpha+=4){
   if(pixels.data[alpha]<16)pixels.data[alpha]=0;
  }
  context.putImageData(pixels,padding,padding);
 }
 return c.toDataURL();
}
const revealArt={knight:'knight-slash.png',archer:'archer-arrow.png',sorcerer:'sorcerer-arcane.png',druid:'druid-spores-hand-v2.png'};
for(const id of ids){const card=document.querySelector('.card-'+id);card.querySelector('img').src='art/ui/bow-camp-v125/assets/characters/'+id+'_idle.png';card.querySelector('.hero-role-badge').textContent=power[id];}
document.querySelector('.secret-stamp').textContent='PODER INICIAL';
const roster=document.querySelector('.characters-roster');
const camp=document.querySelector('.arcade-wrapper');
const routes=document.createElement('div');
routes.className='camp-roster-routes';
const merchantRoute=$('camp-to-merchant'), witchRoute=$('camp-to-witch');
merchantRoute.innerHTML='<span class="camp-arrow" aria-hidden="true">‹</span><span class="camp-guide"><span class="camp-guide-face" aria-hidden="true"></span><strong>Gustav</strong><small>O Mercador</small></span>';
witchRoute.innerHTML='<span class="camp-guide"><span class="camp-guide-face" aria-hidden="true"></span><strong>Morgra</strong><small>A Bruxa</small></span><span class="camp-arrow" aria-hidden="true">›</span>';
roster.before(routes);
routes.append(merchantRoute,roster,witchRoute);
for(const [id,right,close] of [
 ['shop-modal',true,()=>window.closeShopModal()],
 ['witch-modal',false,()=>window.closeWitchShop()]
]){
 const back=document.createElement('button');
 back.type='button';
 back.className='camp-path btn-shop-open camp-side-return';
 const label='<span class="camp-guide"><span class="camp-guide-face camp-guide-camp" aria-hidden="true"></span><strong>Acampamento</strong></span>';
 const arrow='<span class="camp-arrow" aria-hidden="true">'+(right?'›':'‹')+'</span>';
 back.innerHTML=right?label+arrow:arrow+label;
 back.onclick=close;
 $(id).append(back);
}
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let departureTimer;
function resetCamp(){
 clearTimeout(departureTimer);
 document.body.dataset.camp='center';
 camp.inert=false;
 $('shop-modal').style.display='none';
 $('witch-modal').hidden=true;
 for(const id of ['shop-modal','witch-modal'])$(id).classList.remove('camp-arriving','camp-departing');
}
function arriveAt(place,id){
 document.body.dataset.camp=place;
 camp.inert=true;
 const modal=$(id);
 modal.classList.add('camp-arriving');
 modal.querySelector('.shop-header .btn-close-shop')?.focus({preventScroll:true});
}
function returnToCamp(id,route){
 const modal=$(id);
 if(modal.classList.contains('camp-departing'))return;
 const finish=()=>{resetCamp();if($('stage-modal').hidden)route.focus({preventScroll:true});};
 if(motion.matches){finish();return;}
 document.body.dataset.camp='center';
 modal.classList.remove('camp-arriving');
 modal.classList.add('camp-departing');
 departureTimer=setTimeout(finish,650);
}
window.selectHero=name=>{selected=name.toLowerCase();J.choose(selected);const p=VocationProfiles.get(selected);$('rev-name').textContent=p.name;$('rev-badge-title').textContent='VOCAÇÃO • '+weapons[selected];$('rev-image').src='art/ui/vocation-reveal-v126/'+revealArt[selected];$('rev-image').alt=p.name;$('rev-weapon-title').textContent=power[selected];$('rev-desc').innerHTML=E(InitialPowers.notes[selected][0])+'<br><br>'+E(p.strong)+'<br>'+E(p.weak);document.querySelector('.stats-grid').innerHTML=[['VIDA',p.maxHp+' PV'],['ATAQUE',p.basicInterval.toFixed(2)+' s'],['DASH',p.dashCooldown.toFixed(2)+' s'],['PODERES','Inicial + 4']].map(([name,value])=>'<div class="stat-item"><span class="stat-label">'+name+'</span><strong class="current-stat">'+value+'</strong></div>').join('');$('reveal-screen').style.display='flex';};
window.closeReveal=()=>{$('reveal-screen').style.display='none';};
const stageArt='art/ui/bow-camp-v125/assets/maps/slime-forest-selection.png';
let stageMode='normal';
function renderStageModes(){
 const unlocked=StageModes.isUnlocked('slime-forest');
 const mode=StageModes.stages['slime-forest'];
 const options=$('stage-mode-options');
 options.replaceChildren();
 for(const [id,label] of [['normal','Sobrevivência'],['frenesi','Frenesi']]){
  const button=document.createElement('button');
  button.type='button';
  button.className='stage-mode'+(id===stageMode?' selected':'');
  button.setAttribute('aria-pressed',String(id===stageMode));
  button.textContent=label;
  button.disabled=id==='frenesi'&&!unlocked;
  button.onclick=()=>{stageMode=id;renderStageModes();options.querySelector('[aria-pressed="true"]').focus();};
  options.append(button);
 }
 const pct=value=>new Intl.NumberFormat('pt-BR',{style:'percent',signDisplay:'exceptZero'}).format(value-1);
 $('stage-mode-info').textContent=stageMode==='frenesi'
  ?('Sobrevivência sem limite de tempo. Elites chegam em grupos cada vez maiores. A fase termina quando você cair. '+pct(mode.moveSpeed)+' movimento · '+pct(mode.projectileSpeed)+' velocidade de projéteis · '+pct(mode.xp)+' XP de monstros comuns · '+pct(mode.damage)+' dano causado · '+pct(mode.gold)+' ouro.')
  :unlocked?'Sobreviva 20 minutos e enfrente King Slime.':'Sobreviva 20 minutos e derrote King Slime para desbloquear o Frenesi.';
}
window.confirmStartGame=()=>{$('stage-modal').hidden=false;$('stage-options').hidden=false;$('stage-details').hidden=true;$('stage-options').innerHTML='<button class="stage-card" id="forest-choice"><span class="stage-card-art"><img src="'+stageArt+'" alt="Floresta das Slimes"></span><span class="stage-card-caption"><strong>FLORESTA DAS SLIMES</strong><small>PRIMEIRA REGIÃO</small></span></button>';$('forest-choice').onclick=()=>{stageMode='normal';$('stage-options').hidden=true;$('stage-details').hidden=false;$('stage-preview-art').src=stageArt;$('stage-preview-title').textContent='Floresta das Slimes';$('stage-region').textContent='PRIMEIRA REGIÃO';renderStageModes();$('stage-note').textContent=VocationProfiles.get(selected).name+' começa com '+power[selected]+'. Novas escolhas aparecem ao evoluir.';};};
$('stage-back').onclick=()=>{if(!$('stage-details').hidden){$('stage-details').hidden=true;$('stage-options').hidden=false;}else $('stage-modal').hidden=true;};
const stageContinue=$('stage-continue');
stageContinue.onclick=()=>{
 if(stageContinue.disabled)return;
 J.choose(selected);
 J.flush();
 stageContinue.disabled=true;
 $('stage-modal').hidden=true;
 window.ExpeditionLoading191?.show();
 location.href='island-play.html?v=334&entry=camp&autostart=1&vocation='+selected+'&mode='+stageMode;
};
window.addEventListener('pageshow',event=>{
 if(!event.persisted||!stageContinue.disabled)return;
 stageContinue.disabled=false;
 window.ExpeditionLoading191?.hide();
});
function enterMerchant(){resetCamp();$('shop-modal').style.display='flex';arriveAt('merchant','shop-modal');}
window.openShopModal=()=>{enterMerchant();prepareCatalog().catch(console.error);};
const questSpeech = {
 hunt: 'Um sapinho com uma mancha de estrela vive interrompendo meus feitiços na Floresta das Slimes. Elimine-o no modo Sobrevivência e volte aqui. Só depois vou poder ajudar você.',
 defeated: 'Você encontrou o sapinho, mas ainda não consegui guardar o fim da quest. Volte a falar comigo.',
 complete: 'Você eliminou o sapinho de estrela! Agora posso terminar meus feitiços e ajudar você.'
};
window.closeShopModal=()=>returnToCamp('shop-modal',merchantRoute);
window.openWitchShop=()=>{
 resetCamp();
 const completed=WitchQuest146.complete();
 const status=WitchQuest146.status();
 $('witch-dialogue').textContent=questSpeech[status];
 $('witch-progress-label').textContent=status==='complete'?'Quest concluída':'Quest: O Sapinho de Estrela';
 $('witch-modal').hidden=false;
 arriveAt('witch','witch-modal');

 return completed;
};
window.closeWitchShop=()=>returnToCamp('witch-modal',witchRoute);
document.querySelector('#shop-modal .shop-subtext').textContent='EQUIPAMENTOS PARA AS PRÓXIMAS JORNADAS';for(const pill of document.querySelectorAll('#shop-modal .shop-gold-pill'))pill.textContent='SERVIÇOS EM PREPARAÇÃO';$('bag-occupancy-val').textContent='12';$('bag-total-val').textContent='128';
$('item-inspect-panel').innerHTML='<div class="catalog-copy"><h3>Catálogo do Gustav</h3><p>Examine os modelos de equipamentos. Compra, venda e fabricação serão adicionadas depois.</p><a href="equipment-art-review-v123.html">VER TODAS AS ARTES</a></div>';
$('backpack-open').onclick=()=>{$('backpack-interior').hidden=false;$('backpack-open').hidden=true;$('backpack-open').setAttribute('aria-expanded','true');};$('backpack-close').onclick=()=>{$('backpack-interior').hidden=true;$('backpack-open').hidden=false;$('backpack-open').setAttribute('aria-expanded','false');};
async function prepareCatalog(){if(catalogReady)return;catalogReady=true;const items=(await(await fetch('design/catalogo-equipamentos-proposta.json')).json()).itens;await new Promise((ok,no)=>{if(window.EquipmentArt123)return ok();const s=document.createElement('script');s.src='src/equipment-art-v123.js';s.onload=ok;s.onerror=no;document.body.append(s);});await EquipmentArt123.readyPromise;const grid=$('backpack-grid-container');for(const item of items.slice(0,12)){const b=document.createElement('button');b.className='catalog-slot';b.title=item.nome;b.setAttribute('aria-label',item.nome);const cv=document.createElement('canvas');cv.width=cv.height=96;b.append(cv);grid.append(b);EquipmentArt123.draw(cv.getContext('2d'),item.id,48,48,96);b.onclick=()=>{$('item-inspect-panel').innerHTML='<div class="catalog-copy"><h3>'+E(item.nome)+'</h3><p>'+E(item.atributos)+'</p><p>'+E(item.limite)+'</p><p>Modelo proposto. Ainda não é um item adquirido.</p><a href="equipment-art-review-v123.html">CATÁLOGO COMPLETO</a></div>';};}}
const witch = $('witch-modal');
$('witch-title').textContent = 'GRIMÓRIO DE MORGRA';
witch.querySelector('.shop-subtext').textContent = 'A BRUXA DO BREJO';
witch.querySelector('.seller-name-label').textContent = 'MORGRA';
witch.querySelector('.seller-sub-label').textContent = 'A Bruxa do Brejo';
witch.querySelector('.shop-gold-pill').hidden = true;
$('witch-grimoire-panel').removeAttribute('role');
$('witch-grimoire-panel').removeAttribute('aria-labelledby');
$('witch-grimoire-panel').setAttribute('aria-label', 'Grimório dos encantamentos');

const bestiary=BestiaryAlbum151.mount(data.entries,RunCardCatalog,J,cropped,E);
window.openBestiary=bestiary.open;
window.closeBestiary=bestiary.close;
function enter(){document.documentElement.classList.add('skip-start');$('start-screen').hidden=true;}$('start-play').onclick=enter;const options=document.createElement('dialog');
options.id='camp-options';
options.setAttribute('aria-labelledby','camp-options-title');
options.innerHTML='<h2 id="camp-options-title">OPÇÕES</h2><label><input type="checkbox" id="camp-sound"> Som do jogo</label><form method="dialog"><button class="btn-close-shop">VOLTAR</button></form>';
document.body.append(options);
const sound=$('camp-sound');
sound.onchange=()=>{
 J.sound(sound.checked);
 try{localStorage.setItem('bow-rampage.demo.new-game-sfx-muted',String(!sound.checked));}catch{}
};
function openOptions(){
 sound.checked=J.state.sound;
 options.showModal();
}
const startOptions=$('start-audio');
startOptions.textContent='OPÇÕES';
startOptions.onclick=openOptions;
const campOptions=document.createElement('button');
campOptions.type='button';
campOptions.className='camp-achievements';
campOptions.textContent='OPÇÕES';
campOptions.onclick=openOptions;
const campLinks=document.createElement('div');
campLinks.className='camp-secondary-actions';
const campBestiary=document.querySelector('.camp-achievements');
campBestiary.before(campLinks);
campLinks.append(campBestiary,campOptions);
$('start-credit-content').textContent='Criação e direção: Andy Chrono.';$('start-credit-open').onclick=()=>$('start-credits').showModal();$('start-credit-close').onclick=()=>$('start-credits').close();document.addEventListener('keydown',e=>{if(options.open)return;if(e.key==='Enter'&&!document.documentElement.classList.contains('skip-start'))enter();if(e.key==='Escape'){if(!$('bestiary-modal').hidden)closeBestiary();else if(!$('stage-modal').hidden)$('stage-modal').hidden=true;else if($('reveal-screen').style.display==='flex')closeReveal();else if(document.body.dataset.camp==='merchant')closeShopModal();else if(document.body.dataset.camp==='witch')closeWitchShop();else if(!$('shop-modal').classList.contains('camp-departing')&&!$('witch-modal').classList.contains('camp-departing'))resetCamp();}});
const last=J.state.runs.at(-1);if(last){const line=document.createElement('p');line.className='journal-note';const time=Math.floor(last.seconds/60)+':'+String(last.seconds%60).padStart(2,'0');line.textContent='Última expedição: '+(VocationProfiles.get(last.vocation).name||last.vocation)+' · '+time+' · '+last.kills+' derrotados · '+({won:'Concluída',dead:'Derrota',abandoned:'Encerrada no acampamento'}[last.result]||'Encerrada');line.classList.add('stage-journal-note');$('stage-options').before(line);}window.Camp125={data,enterMerchant,get selected(){return selected;},book:bestiary.render};
})().catch(e=>{console.error(e);const p=document.createElement('p');p.className='camp-load-error';p.textContent='Não foi possível carregar o acampamento. Atualize a página.';document.body.append(p);});
