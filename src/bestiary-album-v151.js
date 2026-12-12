(function(root){
  'use strict';
  function mount(monsters,cards,journal,crop,escape){
    const $=id=>document.getElementById(id);
    const modal=$('bestiary-modal'),list=$('book-list'),detail=$('book-detail'),dialog=$('book-card');
    const search=$('book-search'),family=$('book-family'),unknown=$('book-all');
    const prev=$('book-prev'),next=$('book-next'),limits=journal.limits;
    const portraits=new Map();
    const tabs=modal.querySelector('.album-sections');
    const preview=false;
    let section='monster',entries=monsters,discovered=new Set();
    const pageSize=6;
    let spread=0,visibleEntries=[],records={},opener=null,selected=null;
    const normalize=text=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
    const locked=(kills,threshold)=>kills+' / '+threshold+' abates para revelar';
    const field=(title,text)=>'<div><dt>'+title+'</dt><dd>'+escape(text)+'</dd></div>';
    const known=entry=>preview||(section==='monster'?records[entry.id]?.seen:discovered.has(entry.id));
    function frame(entry){
      if(section==='monster')return '<span class="monster-art" data-stage="'+escape(entry.stage??'slime-forest')+'"><img hidden alt="" data-portrait="'+entry.id+'"></span>';
      const passive=section==='passive';
      const framed=passive||entry.image.includes('/initial-powers-v152/');
      const art='<img alt="" src="'+escape(passive?entry.icon:entry.image)+'" loading="lazy">';
      return '<span class="monster-art album-spell-art">'+
        (framed?'<span class="power-card-frame'+(passive?' passive-card-frame':'')+'">'+art+'</span>':art)+'</span>';
    }

    for(const name of new Set(entries.map(entry=>entry.family)))family.add(new Option(name,name));

    function paint(container){
      for(const img of container.querySelectorAll('[data-portrait]')){
        const entry=entries.find(item=>item.id===img.dataset.portrait);
        if(!portraits.has(entry.id))portraits.set(entry.id,crop(entry.art,{cleanEdges:true}));
        portraits.get(entry.id).then(url=>{
          if(!img.isConnected)return;
          img.src=url;
          img.hidden=false;
        }).catch(()=>portraits.delete(entry.id));
      }
    }

    function thumbnail(entry){
      if(!known(entry))return '<div class="monster-card monster-card-back"><span aria-hidden="true">?</span><small>DESCONHECIDO</small></div>';
      const kills=records[entry.id]?.kills??0;
      return '<button type="button" class="monster-card" data-creature="'+entry.id+'" data-family="'+escape(entry.family??section)+'" aria-haspopup="dialog">'+
        frame(entry)+'<strong>'+escape(entry.name)+'</strong>'+
        (section==='monster'?'<small>'+kills+(kills===1?' ABATE':' ABATES')+'</small>':'<small>'+escape(entry.group)+'</small>')+'</button>';
    }

    function leaf(page){
      const cards=visibleEntries.slice(page*pageSize,(page+1)*pageSize);
      const blanks='<div class="album-empty-slot" aria-hidden="true"></div>'.repeat(pageSize-cards.length);
      return '<section class="album-leaf" aria-label="Página '+(page+1)+'"><div>'+cards.map(thumbnail).join('')+blanks+'</div>'+
        '<span class="album-folio" aria-hidden="true">'+(cards.length?page+1:'')+'</span></section>';
    }

    function renderCard(){
      if(section!=='monster'){
        const type=section==='power'?'Poder':'Passiva';
        detail.dataset.family=section;
        detail.innerHTML='<header><p>'+type+' · '+escape(selected.group)+'</p><h2 id="book-entry-title">'+escape(selected.name)+'</h2></header>'+
          frame(selected)+'<dl>'+field('Efeito',selected.description)+'</dl>';
        return;
      }
      const {kills=0,hpMin,hpMax,xp}=records[selected.id]??{};
      const life=hpMin==null?'Ainda sem observação':(hpMax!=null&&hpMax!==hpMin?hpMin+'–'+hpMax:hpMin)+' PV';
      detail.dataset.family=selected.family;
      detail.innerHTML='<header><p>'+escape(selected.family)+' · '+kills+(kills===1?' abate':' abates')+'</p><h2 id="book-entry-title">'+escape(selected.name)+'</h2></header>'+
        frame(selected)+'<dl>'+field('Dano base',(preview||kills>=limits.behavior)?selected.damage:locked(kills,limits.behavior))+
        field('Vida observada',(preview||kills>=limits.health)?life:locked(kills,limits.health))+
        field('Comportamento',(preview||kills>=limits.behavior)?selected.behavior:locked(kills,limits.behavior))+
        field('Saque e experiência',(preview||kills>=limits.loot)?selected.eliteLoot?[selected.loot,'Elite: 1 a 3 níveis diretos e ouro ou baú com equipamento raro ou superior.'].filter(Boolean).join(' '):selected.loot+(xp!=null?' '+xp+' XP por abate.':''):locked(kills,limits.loot))+'</dl>';
      paint(detail);
    }

    function render(){
      const focused=list.contains(document.activeElement)?document.activeElement.dataset.creature:null;
      const state=journal.state;
      records=state.records;
      discovered=new Set(state.cards);
      family.hidden=section!=='monster';
      unknown.closest('label').hidden=preview;
      search.placeholder=section==='monster'?'Buscar monstro':section==='power'?'Buscar poder':'Buscar passiva';
      search.setAttribute('aria-label',search.placeholder);
      const query=normalize(search.value.trim());
      visibleEntries=entries.filter(entry=>(known(entry)||unknown.checked)&&
        (section!=='monster'||!family.value||entry.family===family.value)&&(!query||(known(entry)&&normalize(entry.name).includes(query))));
      const pages=Math.ceil(visibleEntries.length/pageSize);
      const spreads=Math.max(1,Math.ceil(pages/2));
      spread=Math.min(spread,spreads-1);
      const first=spread*2;
      list.innerHTML=pages?leaf(first)+leaf(first+1):'<p class="album-empty">Nenhuma carta corresponde aos filtros.</p>';
      paint(list);
      if(focused)list.querySelector('[data-creature="'+focused+'"]')?.focus();
      const found=entries.filter(known).length;
      $('book-counter').textContent=preview?entries.length+' cartas · Modo desenvolvedor':found+' de '+entries.length+' cartas descobertas';
      prev.disabled=spread===0;
      next.disabled=spread>=spreads-1;
      $('book-page').textContent=pages?'Páginas '+(first+1)+(first+1<pages?'–'+(first+2):'')+' de '+pages:'Sem páginas';
      if(dialog.open&&known(selected))renderCard();
    }

    function turn(step){
      if(step<0?prev.disabled:next.disabled)return;
      spread+=step;
      render();
    }

    function close(){
      if(dialog.open){dialog.close();return;}
      modal.hidden=true;
      opener?.focus();
    }
    function open(){
      opener=document.activeElement;
      modal.hidden=false;
      render();
      $('book-close').focus();
    }

    tabs.onclick=event=>{
      const button=event.target.closest('[data-album-section]');
      if(!button||button.dataset.albumSection===section)return;
      section=button.dataset.albumSection;
      entries=section==='monster'?monsters:cards.filter(card=>card.kind===section);
      for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab===button));
      search.value='';
      spread=0;
      render();
    };
    $('book-close').onclick=close;
    $('book-card-close').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{
      const id=selected?.id;
      selected=null;
      (list.querySelector('[data-creature="'+id+'"]')||$('book-close')).focus();
    });
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
    prev.onclick=()=>turn(-1);
    next.onclick=()=>turn(1);
    search.oninput=family.onchange=unknown.onchange=()=>{spread=0;render();};
    list.onclick=event=>{
      const button=event.target.closest('[data-creature]');
      if(!button)return;
      selected=entries.find(entry=>entry.id===button.dataset.creature);
      renderCard();
      dialog.showModal();
    };
    modal.addEventListener('keydown',event=>{
      if(dialog.open||event.target.matches('input,select'))return;
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
        event.preventDefault();
        turn(event.key==='ArrowLeft'?-1:1);
      }
    });
    root.addEventListener('adventure-progress',()=>{if(!modal.hidden)render();});
    return {open,close,render};
  }
  root.BestiaryAlbum151={mount};
})(window);
