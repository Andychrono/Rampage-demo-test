(async()=>{'use strict';
while(!window.CampNPC135||!window.Inventory142)await new Promise(r=>setTimeout(r,20));const e=GustavEconomy142,model=await e.ready,$=id=>document.getElementById(id),host=document.querySelector('#shop-modal .shop-right-col');
const panel=document.createElement('section');panel.id='gustav-lost-bag';panel.hidden=true;panel.innerHTML='<img src="art/ui/bow-camp-v125/assets/props/gustav-discovery-bag.png" alt="Sacolinha de couro do Gustav"><small>PERTENCES PERDIDOS</small><h3>A SACOLINHA DO GUSTAV</h3><p>Esqueci minha sacolinha em um dos baús da Floresta das Slimes. Sem ela, não consigo cuidar dos meus negócios.</p><p>Procure nos baús e traga-a de volta. Assim poderemos negociar.</p><button id="gustav-quest-forest" class="btn-close-shop">ESCOLHER EXPEDIÇÃO</button>';host.append(panel);
let opening=false;function locked(){return !model.chestSnapshot().gustavUnlocked;}
const tradingPanels=['gustav-shop','merchant-bag','merchant-anvil-panel','merchant-forge-panel'];
function presentation(){
 const lock=locked();panel.hidden=!lock;host.querySelector('.merchant-stations').hidden=lock;
 if(lock){
  for(const id of tradingPanels)$(id).hidden=true;
  Inventory142.showWorkshop('shop');
  document.querySelector('#shop-modal .shop-gold-pill').textContent='PERTENCES PERDIDOS';
 }else if(tradingPanels.every(id=>$(id).hidden))$('gustav-tab-shop').click();
}
const original=window.openShopModal;window.openShopModal=async function(...args){if(opening)return;opening=true;try{const result=await e.act('beginQuest');const r=original.apply(this,args);presentation();if(!result.ok)CampNPC135.say('gustav','Não consegui guardar nossa conversa. Tente novamente antes de partir.');else if(result.delivered){CampNPC135.say('gustav','Minha sacolinha! Excelente trabalho, aventureiro. Agora sim podemos fazer bons negócios!',true);CampNPC135.audio.play('deal');}else if(!result.unlocked)CampNPC135.say('gustav','Esqueci minha sacolinha em algum baú da Floresta das Slimes. Pode procurá-la para mim? Sem ela, meus negócios ficam parados.');return r;}finally{opening=false;}};
$('gustav-quest-forest').onclick=()=>{closeShopModal();confirmStartGame();};
window.addEventListener('gustav-economy',()=>{if($('shop-modal').style.display==='flex')presentation();});window.addEventListener('storage',()=>{if($('shop-modal').style.display==='flex')presentation();});
window.GustavQuest142={open:()=>window.openShopModal(),get locked(){return locked();}};
if($('shop-modal').style.display==='flex')window.openShopModal();
})().catch(e=>console.error('Sacolinha do Gustav:',e));
