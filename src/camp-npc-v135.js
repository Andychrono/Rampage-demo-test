/* Original Bow Rampage expressions and licensed recordings, bound to current results. */
(async()=>{'use strict';
while(!window.GustavShop133||!window.Camp125)await new Promise(r=>setTimeout(r,20));
const $=id=>document.getElementById(id),events={coin:.5,deal:.32,bag:.4,error:.35,select:.3,back:.3,confirm:.35,book:.35,page:.28,cauldron:.22,hammer:.62,'forge-fire':.52};
const workshopSounds={hammer:'art/audio/camp-npc-v135/hammer.wav','forge-fire':'art/audio/camp-npc-v135/forge-fire.wav'};
let context,master,decoded=new Map(),loading=new Map(),played=0,failures=0,sequence=0;const voices=new Set(),last=new Map(),counts=new Map();
const enabled=()=>AdventureJournal.state.sound;
function volume(){try{const n=Number(localStorage.getItem('bow-rampage.demo.new-game-sfx-volume')??.45);return Number.isFinite(n)?Math.max(0,Math.min(1,n)):.45;}catch{return .45;}}
async function unlock(){if(!context){const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;context=new C();master=context.createGain();master.connect(context.destination);}master.gain.value=enabled()?volume():0;if(context.state==='suspended')await context.resume();return context.state==='running';}
function load(id){if(decoded.has(id))return Promise.resolve(decoded.get(id));if(!loading.has(id))loading.set(id,fetch(workshopSounds[id]||'art/audio/camp-npc-v135/'+id+'.wav').then(r=>{if(!r.ok)throw Error(id);return r.arrayBuffer();}).then(b=>context.decodeAudioData(b)).then(b=>{decoded.set(id,b);return b;}).catch(()=>{loading.delete(id);failures++;return null;}));return loading.get(id);}
function stop(){sequence++;for(const v of voices){try{v.stop();}catch{}}voices.clear();}
async function play(id){if(!events[id]||!enabled())return false;const t=performance.now();if(t-(last.get(id)??-1000)<100)return false;last.set(id,t);const seq=sequence;try{if(!await unlock())return false;const buffer=await load(id);if(!buffer||seq!==sequence||!enabled()||document.hidden||performance.now()-t>1500)return false;if(voices.size>=5){if(!['coin','deal','error'].includes(id))return false;const oldest=voices.values().next().value;voices.delete(oldest);try{oldest.stop();}catch{}}const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;gain.gain.value=events[id];source.connect(gain);gain.connect(master);voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();};source.start();played++;counts.set(id,(counts.get(id)||0)+1);return true;}catch{failures++;return false;}}
document.addEventListener('pointerdown',()=>{if(enabled())unlock().then(ok=>{if(ok)for(const id of Object.keys(events))load(id);}).catch(()=>{});},{capture:true});
document.addEventListener('keydown',e=>{if(enabled()&&['Enter',' '].includes(e.key))unlock().catch(()=>{});},{capture:true});
const timers=new Map(),cycles=new Map();let transactionToken=0;
function visible(npc){return npc==='gustav'?$('shop-modal').style.display==='flex':!$('witch-modal').hidden;}
function neutral(npc){clearTimeout(timers.get(npc));const p=$(npc==='gustav'?'seller-portrait':'witch-portrait');p.src='art/ui/bow-camp-v125/assets/characters/'+npc+'-neutral.png';p.classList.remove('happy','npc-pleased');p.closest('.seller-hero-frame')?.classList.remove('seller-happy');}
function say(npc,text,happy=false){neutral(npc);const p=$(npc==='gustav'?'seller-portrait':'witch-portrait'),speech=npc==='gustav'?document.querySelector('#seller-dialogue .speech-text'):$('witch-dialogue');speech.textContent=text;speech.setAttribute('aria-live','polite');speech.setAttribute('aria-atomic','true');if(happy){p.src='art/ui/bow-camp-v125/assets/characters/'+npc+'-happy.png';p.classList.add('npc-pleased');timers.set(npc,setTimeout(()=>neutral(npc),2400));}}
function choose(key,lines){const n=cycles.get(key)||0;cycles.set(key,n+1);return lines[n%lines.length];}
const greeting=()=>choose('greet',['Saudações, aventureiro! Abra sua mochila... Mostre-me o que trouxe da floresta e faremos um bom negócio!','De volta da floresta? Veja minhas mercadorias. Uma boa peça pode mudar sua próxima jornada.','Entre, entre! Pode olhar sem compromisso. Mas não deixe um bom achado escapar.']);
function transaction({kind,result}){if(!visible('gustav'))return;const token=++transactionToken;if(!result.ok){const lines={gold:'Nem promessas nem coragem pagam as contas. Traga mais ouro, aventureiro.',full:'Sua mochila está cheia! Venda uma peça antes de levar outra.',sold:'Essa já encontrou um dono. Veja o que ainda tenho na prateleira.',missing:'Essa peça não está mais na sua mochila.',save:'Não consegui guardar o negócio. Confira seus pertences antes de tentar novamente.',stale:'Um instante! Confira o negócio de novo antes de fechar.'};say('gustav',lines[result.error]||result.message||'Não conseguimos fechar o negócio desta vez.');play('error');return;}
if(kind==='sell'){say('gustav',choose('sell',[`Excelente negócio! Ouro na mão: +${result.earned} moedas!`,`Fechado! Gustav não recusa uma boa peça da floresta! (+${result.earned} ouro)`,`Muito obrigado! Esta peça ainda tem muita história pela frente. (+${result.earned} ouro)`]),true);play('coin');}
else if(kind==='buy'){say('gustav',choose('buy',['Ótima escolha! Está bem guardado na sua mochila. Que lhe sirva nas próximas aventuras!','Fechado! Mercadoria boa, negócio melhor ainda. Volte quando precisar!','Tem bom olho para negócios! Leve a peça e volte inteiro da floresta.']),true);play('coin');}
else{say('gustav',kind==='free'?'Chegou uma nova remessa! Suas aventuras estão rendendo bons contatos.':'Mandei buscar outras mercadorias. Veja se alguma lhe agrada!',true);play('bag');}
setTimeout(()=>{if(token===transactionToken&&visible('gustav'))play('deal');},200);}
window.addEventListener('gustav-transaction',e=>transaction(e.detail));
const openG=window.openShopModal;window.openShopModal=function(...a){transactionToken++;neutral('witch');const r=openG.apply(this,a);say('gustav',greeting());play('bag');return r;};
const closeG=window.closeShopModal;window.closeShopModal=function(...a){const was=visible('gustav');transactionToken++;neutral('gustav');const r=closeG.apply(this,a);if(was)play('back');return r;};
const openW=window.openWitchShop;
window.openWitchShop=function(...a){
 transactionToken++;
 neutral('gustav');
 const completed=openW.apply(this,a);
 say('witch',$('witch-dialogue').textContent);
 play('book');
 return completed;
};
const closeW=window.closeWitchShop;window.closeWitchShop=function(...a){const was=visible('witch');neutral('witch');const r=closeW.apply(this,a);if(was)play('back');return r;};
window.addEventListener('morgra-purchase',()=>{if(visible('witch')){
 say('witch','O encantamento está inscrito. Você sentirá o efeito na próxima expedição.',true);
 play('coin');
 play('deal');
}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const id=b.id;
if(id==='gustav-tab-bag'||id==='backpack-open'){say('gustav','Abra sua mochila! Escolha uma peça e eu lhe direi quanto posso pagar.');play('bag');}
else if(id==='gustav-tab-anvil'){say('gustav','Na bigorna eu separo o que ainda presta numa peça.');play('select');}
else if(id==='gustav-tab-forge'){say('gustav','Com os fragmentos certos, eu monto um equipamento novo.');play('select');}
else if(id==='gustav-tab-shop'){say('gustav',greeting());play('select');}
else if(id==='backpack-close'||id==='gustav-cancel'||id==='bag-sale-cancel'){say('gustav','Sem pressa. Pode olhar mais um pouco antes de fechar negócio.');play('back');}
else if(b.matches('[data-offer]')){const o=GustavEconomy133.model.snapshot().merchant.offers.find(o=>o.id===b.dataset.offer);if(o){const s=GustavEconomy133.model.snapshot();say('gustav',o.sold?'Essa peça já foi vendida. Tenho outras esperando por um dono.':s.gold<o.price?'Boa escolha, mas ainda faltam algumas moedas. A floresta sempre guarda oportunidades.':'Gostou dessa peça? Confira os atributos e o preço antes de levar.');}play('select');}
else if(b.matches('[data-bag-index]')){play('select');}
else if(id==='gustav-buy'||id==='bag-sell'||id==='gustav-free'||id==='gustav-paid'||id==='gustav-rope'){play('confirm');}
else if(id==='grimoire-open'){play('book');}

},{capture:true});
// Escape closes through the older camp handler; observe visibility to clean pending moods.
for(const[npc,id]of [['gustav','shop-modal'],['witch','witch-modal']]){let wasOpen=visible(npc);new MutationObserver(()=>{const open=visible(npc);if(wasOpen&&!open){neutral(npc);if(npc==='gustav')transactionToken++;play('back');}wasOpen=open;}).observe($(id),{attributes:true,attributeFilter:['hidden','style']});}
function sync(){if(master)master.gain.value=enabled()?volume():0;if(!enabled())stop();}
window.addEventListener('adventure-progress',sync);window.addEventListener('storage',sync);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});sync();
window.CampNPC135={say,neutral,audio:{play,unlock,async ready(){if(!await unlock())return false;await Promise.all(Object.keys(events).map(load));return true;},get state(){return{played,counts:Object.fromEntries(counts),decoded:decoded.size,failures,muted:!enabled(),voices:voices.size};}}};
if(visible('gustav'))say('gustav',greeting());
})().catch(e=>console.error('Reações dos NPCs:',e));
