/* Expedition loot can be rearranged while paused and is settled once on exit. */
(function(root){
'use strict';
const session=root.IslandSession,economy=root.GustavEconomy142;
const progress=()=>root.MerchantRunBridge132?.progress;
let selected=-1, dragged=-1, pending=null, applying=false, pausedBag, resultBag;
const names=fetch('design/catalogo-equipamentos-proposta.json').then(r=>r.json())
 .then(data=>new Map(data.itens.map(item=>[item.id,item.nome]))).catch(()=>new Map());
const label=(item,catalog)=>item.kind==='gold'?item.gold+' ouro':catalog.get(item.model)||item.model;
function params(){return {runId:progress()?.id,groundGold:session.forest?.gold||0};}
function settle(forfeit=session.phase==='abandoned'){
 if(!pending&&progress()){
  const data={...params(),finish:true,forfeit};
  const saving=economy.act('arrangeLoot',data).catch(()=>({ok:false}));
  pending=saving;
  saving.then(outcome=>{if(!outcome.ok&&pending===saving)pending=null;});
 }
 return pending||Promise.resolve({ok:true});
}
root.ExpeditionLoot={settle};
const restart=session.restart;
session.restart=function(...args){
 if(progress()&&this.elapsed>0)settle(!['dead','won','extracted'].includes(this.phase));
 pending=null;
 selected=dragged=-1;

 if(resultBag){resultBag.open=false;resultBag.hidden=true;}
 return restart.apply(this,args);
};
const end=session.end;
session.end=function(...args){
 this.forestPause?.hide();
 const result=end.apply(this,args);
 if(progress()){
  if(resultBag){
   resultBag.hidden=false;
   resultBag.querySelector('.loot-body').textContent='Conferindo o saque…';
  }
  const current=progress().id;
  settle().then(outcome=>{if(progress()?.id===current)renderResult(outcome);});
 }
 return result;
};
function details(title){
 const box=document.createElement('details');
 box.className='expedition-loot';
 const summary=document.createElement('summary');
 summary.textContent=title;
 const body=document.createElement('div');
 body.className='loot-body';
 box.append(summary,body);
 return box;
}
async function renderPaused(){
 if(!pausedBag||pausedBag.closest("#forest-pause").hidden||applying)return;
 const data=params();
 if(!data.runId){pausedBag.querySelector('.loot-body').textContent='Disponível em Sobrevivência.';return;}
 applying=true;
 try{
  const outcome=await economy.act('arrangeLoot',data);
  const catalog=await names;
  if(progress()?.id!==data.runId)return;
  const body=pausedBag.querySelector('.loot-body');
  body.replaceChildren();
  selected=dragged=-1;
  if(!outcome.ok){body.textContent='Não foi possível abrir a sacolinha.';return;}
  const grid=document.createElement('div');
  grid.className='loot-grid';
  async function move(from,to){
   if(applying||from===to||progress()?.id!==data.runId)return;
   selected=-1;
   applying=true;
   try{await economy.act('arrangeLoot',{...params(),from,to});}
   finally{applying=false;}
   renderPaused();
  }
  outcome.slots.forEach((item,index)=>{
   const button=document.createElement('button');
   button.type='button';
   const color=index===0?'dourado':index<=2?'roxo':'verde';
   button.dataset.color=color;
   const description=item?label(item,catalog):'Espaço vazio';
   button.title=description;
   button.setAttribute('aria-label',description+', espaço '+color+' '+(index+1));
   button.setAttribute('aria-pressed','false');
   if(item){
    button.draggable=true;
    button.addEventListener('dragstart',event=>{
     dragged=index;
     event.dataTransfer.effectAllowed='move';
     event.dataTransfer.setData('text/plain',String(index));
    });
    button.addEventListener('dragend',()=>{dragged=-1;});
    if(item.kind==='gold'){
     const coin=document.createElement('span'),quantity=document.createElement('strong');
     coin.className='loot-coin';
     quantity.className='loot-quantity';
     quantity.textContent=item.gold;
     button.append(coin,quantity);
    }else{
     const icon=document.createElement('canvas');
     icon.width=icon.height=96;
     button.append(icon);
     root.ForestChests142?.equipmentArt().then(()=>{
      if(icon.isConnected)root.EquipmentArt123.draw(icon.getContext('2d'),item.model,48,48,88);
     }).catch(()=>{});
    }
   }
   button.addEventListener('dragover',event=>{
    if(dragged<0||dragged===index)return;
    event.preventDefault();
    event.dataTransfer.dropEffect='move';
    button.dataset.drop='true';
   });
   button.addEventListener('dragleave',()=>{delete button.dataset.drop;});
   button.addEventListener('drop',event=>{
    if(dragged<0)return;
    event.preventDefault();
    delete button.dataset.drop;
    const from=dragged;
    dragged=-1;
    move(from,index);
   });
   button.onclick=()=>{
    if(applying||progress()?.id!==data.runId)return;
    if(selected>=0&&selected!==index){move(selected,index);return;}
    selected=selected===index?-1:item?index:-1;
    [...grid.children].forEach((slot,i)=>slot.setAttribute('aria-pressed',String(i===selected)));
   };
   grid.append(button);
  });
  const bag=document.createElement('div');
  bag.className='loot-satchel';
  bag.append(grid);
  body.append(bag);
 }finally{applying=false;}
}
async function renderResult(outcome){
 if(!resultBag)return;
 const catalog=await names;
 const body=resultBag.querySelector('.loot-body');
 if(!outcome.ok){body.textContent='Não foi possível guardar o saque.';return;}
 const entries=(outcome.result||[]).filter(Boolean);
 if(!entries.length){body.textContent='Nenhum saque nesta expedição.';return;}
 const list=document.createElement('ul');
 for(const item of entries){
  const line=document.createElement('li');
  const status=item.kind==='gold'?'Recuperado '+item.kept+' de '+item.gold+' ouro':label(item,catalog)+(item.kept?' · recuperado':' · perdido');
  line.textContent=status;
  list.append(line);
 }
 body.replaceChildren(list);
}
function install(){
 const pause=document.querySelector('#forest-pause');
 const map=pause?.querySelector('.expedition-pause-map');
 const result=document.querySelector('#session-overlay .panel');
 if(!map||!result){requestAnimationFrame(install);return;}
 pausedBag=document.createElement('section');
 pausedBag.className='expedition-loot map-loot';
 pausedBag.setAttribute('aria-label','Sacolinha de saque');
 const heading=document.createElement('strong');
 heading.textContent='Sacolinha de saque';
 const help=document.createElement('button');
 help.type='button';
 help.className='loot-help';
 help.textContent='Como funciona';
 help.setAttribute('aria-expanded','false');
 help.setAttribute('aria-controls','loot-help-text');
 const instructions=document.createElement('p');
 instructions.id='loot-help-text';
 instructions.hidden=true;
 instructions.textContent='Arraste para trocar os saques de espaço. O dourado garante o saque. O roxo protege melhor que o verde. Se o espaço quebrar, o equipamento se perde ou só metade do ouro volta.';
 help.onclick=()=>{
  instructions.hidden=!instructions.hidden;
  help.setAttribute('aria-expanded',String(!instructions.hidden));
 };
 const body=document.createElement('div');
 body.className='loot-body';
 pausedBag.append(heading,help,body,instructions);
 map.append(pausedBag);
 new MutationObserver(renderPaused).observe(pause,{attributes:true,attributeFilter:['hidden']});
 resultBag=details('Resultado do saque');
 resultBag.hidden=true;
 result.append(resultBag);
 root.addEventListener('run-loot-change',renderPaused);
}
const style=document.createElement('style');
style.textContent=`
.expedition-loot{margin:8px auto;color:#efd199;font:14px/1.35 system-ui;max-width:480px}
.expedition-viewport #forest-pause .expedition-pause-map #forest-map{max-height:calc(var(--game-height) * .42)}
.expedition-viewport #forest-pause .map-loot{width:100%;max-height:none;padding:4px 0;margin:6px auto 0;background:none;border:0;box-shadow:none}
.loot-help{margin-left:8px;padding:2px 7px;font:inherit;color:#efd199;background:#242131;border:1px solid #81683e;border-radius:4px;cursor:pointer}
#forest-pause .map-loot p{max-width:34ch;margin:5px auto;font-size:12px}
.expedition-loot summary{cursor:pointer;width:max-content;margin:auto;color:#efd199}
.loot-satchel{--satchel:url("art/ui/expedition-loot/satchel.png");position:relative;isolation:isolate;aspect-ratio:2;width:min(100%,285px);margin:5px auto 2px}
.loot-satchel::after{content:"";position:absolute;inset:0;z-index:-2;background:var(--satchel) center/100% 100% no-repeat;clip-path:polygon(0 0,100% 0,100% 100%,56% 100%,56% 77%,44% 77%,44% 100%,0 100%);pointer-events:none}
.loot-satchel::before{content:"";position:absolute;inset:77% 44% 0;z-index:-1;background:var(--satchel) 67% 100%/833.333% 434.783% no-repeat;pointer-events:none}
.loot-grid{position:absolute;inset:18% 20% 20%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));justify-items:center;gap:6px}
.loot-grid button{--aura:#388152;position:relative;display:grid;height:100%;max-width:100%;aspect-ratio:1;min-width:0;min-height:0;place-items:center;padding:0;border:1px solid var(--aura);border-radius:7px;background:radial-gradient(ellipse at 50% 65%,color-mix(in srgb,var(--aura) 46%,#171518),#1c1718 88%);box-shadow:inset 0 0 0 2px #110d0b,inset 0 0 10px var(--aura);cursor:pointer}
.loot-grid button::after{content:"";position:absolute;inset:4px;border:1px dashed color-mix(in srgb,var(--aura) 75%,#c99456);border-radius:4px;pointer-events:none}
.loot-grid button[draggable=true]{cursor:grab}
.loot-grid [data-color=dourado]{--aura:#dca844}
.loot-grid [data-color=roxo]{--aura:#a16ad8}
.loot-grid [aria-pressed=true],.loot-grid [data-drop=true],.loot-grid button:focus-visible{outline:2px solid #fff0cb;outline-offset:1px}
.loot-grid canvas{width:auto;height:94%;max-width:90%;object-fit:contain;pointer-events:none}
.loot-coin{width:52%;max-width:30px;aspect-ratio:1;border-radius:50%;box-sizing:border-box;border:2px solid #fff09e;background:radial-gradient(circle at 36% 29%,#ffe08b,#d89427 56%,#84491a 78%);box-shadow:inset 0 0 0 2px #a76320,0 2px 3px #100c08;pointer-events:none}
.loot-coin::after{content:"";display:block;width:24%;height:52%;margin:15% auto;border:2px solid #985118;border-radius:50%;background:#d99836;box-shadow:1px 1px #ffeaa0}
.loot-quantity{position:absolute;bottom:2px;right:4px;font:bold 12px system-ui;color:#fff0bc;text-shadow:1px 1px #17100b,-1px 1px #17100b;pointer-events:none}
.loot-body ul{margin:5px 0}
`;
document.head.append(style);
requestAnimationFrame(install);
})(window);
