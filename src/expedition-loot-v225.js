/* Read-only expedition loot in the pause menu. Rewards are saved when collected. */
(function(root){
'use strict';
const session=root.IslandSession,economy=root.GustavEconomy142;
const catalog=fetch('design/catalogo-equipamentos-proposta.json').then(response=>response.json())
 .then(data=>new Map(data.itens.map(item=>[item.id,item]))).catch(()=>new Map());

root.ExpeditionLoot={settle:()=>root.MerchantRunBridge132?.flush()||Promise.resolve({ok:true})};

function install(){
 const pause=document.getElementById('forest-pause');
 const map=pause?.querySelector('.expedition-pause-map')||pause?.querySelector('section');
 if(!map){requestAnimationFrame(install);return;}
 const section=document.createElement('details');
 section.className='expedition-recovered-loot';
 const heading=document.createElement('summary');
 heading.textContent='Itens da expedição';
 const list=document.createElement('div');
 list.className='expedition-recovered-list';
 section.append(heading,list);
 map.append(section);
 let revision=0;
 async function render(){
  if(pause.hidden||!section.open)return;
  const token=++revision;
  const items=await catalog,model=await economy.ready;
  if(token!==revision||pause.hidden||!section.open)return;
  const id=root.MerchantRunBridge132?.progress?.id;
  const log=id&&model.chestSnapshot().runs[id];
  const rewards=Object.values(log||{}).filter(row=>row?.claimed&&row.kind==='item');
  if(log?.kingReward)rewards.push(log.kingReward);
  list.replaceChildren();
  if(!rewards.length){list.textContent='Nenhum equipamento recolhido nesta expedição.';return;}
  for(const reward of rewards){
   const item=ItemRarity142.resolve(items.get(reward.model),reward);
   if(!item)continue;
   const detail=document.createElement('details'),name=document.createElement('summary'),stats=document.createElement('p');
   name.textContent=item.nome+' · '+item.rarityName;
   name.style.color=item.rarityColor;
   stats.textContent=[item.vocacao||'Todas as vocações',item.atributos,item.limite].filter(Boolean).join(' · ');
   detail.append(name,stats);list.append(detail);
  }
 }
 section.addEventListener('toggle',render);
 new MutationObserver(()=>{
  if(pause.hidden){revision++;section.open=false;}else render();
 }).observe(pause,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('run-loot-change',render);
}
install();
})(window);
