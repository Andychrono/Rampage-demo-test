(function(){
'use strict';
const $=id=>document.getElementById(id);
const modal=$('witch-modal'), wrap=$('witch-grimoire-panel');
const book=wrap.querySelector('.witch-book'), cover=$('grimoire-open');
modal.querySelector('.witch-footer').hidden=true;
const goldPill=modal.querySelector('.shop-gold-pill');
const previous=$('witch-page-previous'), next=$('witch-page-next');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const {buffs,level,price,refund}=MorgraBuffs157;
const entries=Object.entries(buffs);
const descriptions={
 'ghost-dash':'Atravesse obstáculos durante o dash. O movimento termina em terreno livre dentro do mapa.',
 dash:'Cada estrela reduz em 2 s a recarga do dash.',
 stamina:'Cada estrela reduz em 5% o gasto de stamina ao correr.',
 speed:'Cada estrela aumenta em 2% a velocidade ao andar e correr.',
 health:'Cada estrela acrescenta 6 pontos à sua vida máxima.',
 recovery:'Cada estrela aumenta em 5% a recuperação de stamina ao caminhar.',
 pickup:'Cada estrela aumenta em 6% o alcance para recolher XP e ouro.',
 reroll:'Cada estrela concede um novo sorteio na tela de escolha de habilidades. Os usos são renovados no início da próxima partida.'
};
const tips={
 'ghost-dash':'Um único encantamento vale para todas as vocações a partir da próxima expedição.',
 dash:'Com Fôlego Renovado e este bônus no máximo, a recarga chega a 4 s.',
 stamina:'Caminhe entre corridas para recuperar stamina.',
 speed:'A velocidade extra ajuda a abrir distância enquanto você recupera stamina.',
 health:'Você começa a próxima expedição com a reserva de vida maior.',
 recovery:'Combine com Fôlego da Floresta para correr por mais tempo entre caminhadas.',
 pickup:'Recolha gemas e moedas do chão mantendo distância dos inimigos.',
 reroll:'Um novo sorteio troca as ofertas disponíveis sem gastar a melhoria.'
};
const rankEffects={
 dash:n=>(20-2*n)+' s de recarga',
 stamina:n=>'-'+(5*n)+'% de gasto',
 speed:n=>'+'+(2*n)+'% de velocidade'
};
const quest=document.createElement('section');
quest.className='morgra-quest';
quest.hidden=true;
quest.innerHTML='<p class="morgra-quest-region">FLORESTA DAS SLIMES · SOBREVIVÊNCIA</p><h3>O Sapinho de Estrela</h3><p id="morgra-quest-description"></p><p>Elimine o sapinho e volte ao acampamento para falar com Morgra.</p>';
wrap.before(quest);
$('witch-chapters').hidden=true;
$('witch-total').hidden=true;
for(const id of ['witch-page-left','witch-page-right','witch-chapter-counter'])$(id).hidden=true;
const status=document.createElement('span');
status.setAttribute('role','status');
status.className='morgra-status';
const purchase=document.createElement('div');
purchase.className='morgra-buy-slot';
purchase.append(status);
purchase.hidden=true;
wrap.after(purchase);
let selectedStar=0, page=0, busy=false, timer=0, leaf=null, visit=0;

function render(){
 if(modal.hidden||wrap.hidden||!GustavEconomy142.model)return;
 const [id,buff]=entries[page];
 const {gold,morgra157,morgraPrices161}=GustavEconomy142.model.snapshot();
 const rank=level(morgra157,id), cost=price(id,rank);
 const buying=selectedStar===rank+1;
 const returning=selectedStar>0&&selectedStar===rank;
 const effect=rankEffects[id]||buff.text;
 $('witch-chapter-name').textContent=buff.name;
 const steps=Array.from({length:buff.max},(_,i)=>{
  const stars=i+1;
  return '<li><button type="button" class="morgra-rank" data-star="'+stars+'" aria-pressed="'+(stars===selectedStar)+'"'+
   (stars===rank?' aria-current="step"':'')+'>'+
   '<span class="morgra-rank-star" aria-label="'+stars+' estrelas">'+(stars<=rank?'★':'☆')+' '+stars+'</span>'+
   '<span>'+effect(stars)+'</span></button></li>';
 }).join('');
 const catalog=$('witch-catalog');
 catalog.innerHTML='<ol class="morgra-ranks" aria-label="Progressão por estrela">'+steps+'</ol>';
 for(const star of catalog.querySelectorAll('[data-star]'))star.onclick=()=>{
  if(busy)return;
  selectedStar=Number(star.dataset.star);
  status.textContent='';
  render();
  catalog.querySelector('[data-star="'+selectedStar+'"]').focus({preventScroll:true});
 };
 let selection='Escolha uma estrela para ver os detalhes.';
 if(selectedStar){
  selection='Estrela '+selectedStar+' · '+effect(selectedStar);
  if(!buying&&!returning)selection+=selectedStar>rank?' — compre a estrela anterior primeiro.':' — devolva a última estrela primeiro.';
 }
 const detail=$('witch-detail');
 detail.innerHTML='<p class="lesson-description">'+descriptions[id]+'</p>'+
  '<p class="morgra-tip">'+tips[id]+'</p>'+
  '<div class="morgra-purchase"><p class="morgra-current">'+(rank?'Atual · '+effect(rank):'Ainda sem encantamento')+'</p>'+
  '<p class="morgra-next">'+selection+'</p></div>';
 purchase.replaceChildren(status);
 if(buying||returning){
  const button=document.createElement('button');
  button.type='button';
  button.className='btn-close-shop';
  button.dataset.morgraBuff=id;
  button.disabled=busy||(buying&&gold<cost);
  button.textContent=buying?'COMPRAR · '+cost+' OURO':'DEVOLVER · +'+refund(id,rank,morgraPrices161)+' OURO';
  if(buying&&gold<cost)button.title='Faltam '+(cost-gold)+' de ouro';
  button.onclick=async()=>{
   if(busy||modal.hidden||wrap.dataset.bookState!=='open')return;
   const purchaseVisit=visit;
   busy=true;
   status.textContent='';
   button.disabled=true;
   try{
    const result=await GustavEconomy142.act(buying?'inscribeBuff':'refundBuff',id,rank);
    if(!modal.hidden&&purchaseVisit===visit){
     status.textContent=result.ok?(returning?'Estrela devolvida.':''):result.message;
     if(result.ok){
      selectedStar=0;
      if(buying)window.dispatchEvent(new Event('morgra-purchase'));
     }
    }
   }catch{
    if(!modal.hidden&&purchaseVisit===visit)status.textContent='Não foi possível concluir. Tente novamente.';
   }finally{
    busy=false;
    render();
    if(!modal.hidden&&purchaseVisit===visit)catalog.querySelector('[data-star]')?.focus({preventScroll:true});
   }
  };
  purchase.append(button);
 }
 goldPill.textContent='OURO: '+gold;
 previous.disabled=page===0;
 next.disabled=page===entries.length-1;
}

function clearTurn(){
 clearTimeout(timer);
 leaf?.remove();
 leaf=null;
 book.classList.remove('page-is-turning');
}

window.turnWitchPage=direction=>{
 const target=page+direction;
 if(modal.hidden||wrap.hidden||wrap.dataset.bookState!=='open'||busy||target<0||target>=entries.length)return;
 window.CampNPC135?.audio.play('page');
 window.CampNPC135?.neutral('witch');
 status.textContent='';
 selectedStar=0;
 if(reduced.matches){page=target;render();return;}
 wrap.dataset.bookState='turning';
 book.inert=true;
 purchase.inert=true;
 book.classList.add('page-is-turning');
 leaf=document.createElement('div');
 leaf.className='turning-leaf '+(direction<0?'leaf-back':'leaf-forward');
 leaf.setAttribute('aria-hidden','true');
 const copy=book.querySelector(direction<0?'.grimoire-index':'.grimoire-lesson').cloneNode(true);
 copy.className='leaf-copy '+(direction<0?'morgra-left-copy':'morgra-right-copy');
 copy.inert=true;
 copy.querySelectorAll('[id]').forEach(element=>element.removeAttribute('id'));
 leaf.append(copy);
 book.append(leaf);
 timer=setTimeout(()=>{
  page=target;
  render();
  timer=setTimeout(()=>{
   clearTurn();
   wrap.dataset.bookState='open';
   book.inert=false;
   purchase.inert=false;
   const arrow=direction<0?previous:next;
   (arrow.disabled?(direction<0?next:previous):arrow).focus({preventScroll:true});
  },180);
 },180);
};

cover.onclick=()=>{
 if(modal.hidden||wrap.hidden||wrap.dataset.bookState!=='closed')return;
 cover.hidden=true;
 purchase.hidden=false;
 wrap.dataset.bookState='open';
 book.inert=false;
 purchase.inert=false;
 window.CampNPC135?.say('witch','Cada compra concede um bônus permanente. Se devolver a última estrela de um encantamento, recebe 40% do que pagou.');
 render();
 (next.disabled?previous:next).focus({preventScroll:true});
};

function syncVisit(){
 visit++;
 clearTurn();
 wrap.dataset.bookState='closed';
 cover.hidden=false;
 purchase.hidden=true;
 book.inert=true;
 status.textContent='';
 if(modal.hidden)return;
 const unlocked=WitchQuest146.status()==='complete';
 modal.dataset.morgraMode=unlocked?'grimoire':'quest';
 modal.querySelector('.shop-subtext').textContent='A BRUXA DO BREJO';
 $('witch-title').textContent=unlocked?'GRIMÓRIO DE MORGRA':'MORGRA';
 goldPill.hidden=!unlocked;
 quest.hidden=unlocked;
 wrap.hidden=!unlocked;
 if(!unlocked){
  $('morgra-quest-description').textContent='Um sapinho com uma mancha de estrela vive interrompendo os meus feitiços. Só vou conseguir ajudar você depois que ele parar de me incomodar.';
  $('witch-close').focus({preventScroll:true});
 }else{
  page=0;
  selectedStar=0;
  render();
  cover.focus({preventScroll:true});
 }
}

new MutationObserver(syncVisit).observe(modal,{attributes:true,attributeFilter:['hidden']});
modal.addEventListener('keydown',event=>{
 if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
  if(wrap.dataset.bookState!=='open')return;
  event.preventDefault();
  window.turnWitchPage(event.key==='ArrowLeft'?-1:1);
 }
});
window.addEventListener('gustav-economy',render);
GustavEconomy142.ready.then(render);
})();
