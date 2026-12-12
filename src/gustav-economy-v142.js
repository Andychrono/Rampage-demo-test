/* Atomic inventory + merchant state. No combat stats or drop rates are changed. */
(function(root){'use strict';
const KEY='bow-rampage.demo.slime-forest.inventory.v1',INTERVAL=480000;
const LOW=new Set(['touca-remendada','gibao-remendado','calcas-remendadas','botas-gastas','espada-de-treino','arco-de-treino','wand-de-aprendiz','rod-de-galho','flecha-de-madeira']);
const BEST=new Set(['elmo-de-ferro','armadura-de-ferro','calcas-de-malha','botas-reforcadas','pedra-da-atracao']);
function slot(i){const c=i.categoria.toLowerCase();return c.startsWith('cabeça')?'head':c.startsWith('peito')?'chest':c.startsWith('calça')?'legs':c.startsWith('botas')?'boots':c.startsWith('flecha')?'arrows':c.startsWith('colar')?'neck':'weapon';}
const integer=(v,max=1e9)=>Number.isSafeInteger(v)&&v>=0?Math.min(v,max):0;
function create({catalog,storage,seed=Date.now()>>>0,onChange=()=>{}}){const byId=new Map(catalog.map(i=>[i.id,i])),pool=catalog.filter(i=>i.etapa===1&&!i.conjunto&&!/exclusiv/i.test(i.categoria));
function equippedForRun(vocation){
 const readObject=key=>{
  try{const value=JSON.parse(storage.getItem(key));return value&&typeof value==='object'?value:{};}
  catch{return{};}
 };
 const outfits=readObject('bow-rampage.demo.slime-forest.equipment-preview.v1');
 const refs=readObject('bow-rampage.demo.slime-forest.equipment-instances.v142');
 const items=read().items,byUid=new Map(items.map(row=>[row.uid,row]));
 const equipped={},used=new Set(),legacy=[];
 for(const voc of ['knight','archer','sorcerer','druid']){
  for(const [place,id] of Object.entries(outfits[voc]||{})){
   const model=byId.get(id),required=model?.vocacao?.trim().toLowerCase();
   if(!model||slot(model)!==place||(required&&required!==voc)||(place==='arrows'&&voc!=='archer'))continue;
   const uid=refs[voc]?.[place],row=byUid.get(uid);
   if(row?.model===id&&!used.has(uid)){
    used.add(uid);
    if(voc===vocation)equipped[place]=rarityData().resolve(model,row);
   }else if(!uid)legacy.push({voc,place,model});
  }
 }
 for(const {voc,place,model} of legacy){
  const row=items.find(item=>item.model===model.id&&!used.has(item.uid));
  if(!row)continue;
  used.add(row.uid);
  if(voc===vocation)equipped[place]=rarityData().resolve(model,row);
 }
 return equipped;
}
function grade(id){return LOW.has(id)?'simple':BEST.has(id)?'great':'good';}
function rng(m){m.seed=(Math.imul(m.seed,1664525)+1013904223)>>>0;return m.seed/4294967296;}
function offers(m,previous=[]){const used=new Set(),old=new Set(previous.map(o=>o.model)),rows=[];const great=m.drought>=2||rng(m)<.22;for(let n=0;n<5;n++){const g=n===0?'simple':n===1||n===2?'good':n===4&&great?'great':rng(m)<.72?'good':'simple';let candidates=pool.filter(i=>!used.has(i.id)&&grade(i.id)===g&&(n!==1||slot(i)==='weapon')&&(n!==0||slot(i)!=='weapon'));let fresh=candidates.filter(i=>!old.has(i.id));if(fresh.length)candidates=fresh;if(!candidates.length)candidates=pool.filter(i=>!used.has(i.id)&&grade(i.id)===g);if(!candidates.length)candidates=pool.filter(i=>!used.has(i.id));const item=candidates[Math.floor(rng(m)*candidates.length)];if(!item)throw Error('Catálogo insuficiente');used.add(item.id);const category=slot(item),mult={weapon:1.2,chest:1.35,boots:.8,arrows:.55,neck:1.1}[category]||1,price=Math.max(1,Math.round(({simple:5,good:16,great:34}[grade(item.id)])*mult*(.9+rng(m)*.2)));rows.push({id:'r'+m.rotation+'-'+n,model:item.id,grade:grade(item.id),price,sold:false});}m.drought=rows.some(o=>o.grade==='great')?0:m.drought+1;return rows;}
function read(){let s;try{s=JSON.parse(storage.getItem(KEY)||'null');}catch{s=null;}if(!s||s.version!==1)s={version:1,gold:0,materials:{},items:[]};s.gold=integer(s.gold);s.materials=s.materials&&typeof s.materials==='object'&&!Array.isArray(s.materials)?s.materials:{};const seen=new Set();s.items=(Array.isArray(s.items)?s.items:[]).filter(i=>i&&typeof i.uid==='string'&&!seen.has(i.uid)&&byId.has(i.model)&&(seen.add(i.uid),true));let m=s.merchant;if(!m||m.version!==132)m=s.merchant={version:132,seed:seed>>>0,rotation:0,meter:0,totalMs:0,freeReady:false,dryChecks:0,paidCount:0,drought:0,counter:0,runs:{},offers:[]};for(const k of ['rotation','meter','totalMs','dryChecks','paidCount','drought','counter'])m[k]=integer(m[k]);m.seed=(Number(m.seed)||seed)>>>0;m.freeReady=!!m.freeReady;m.runs=m.runs&&typeof m.runs==='object'&&!Array.isArray(m.runs)?m.runs:{};if(!Array.isArray(m.offers)||m.offers.length!==5||new Set(m.offers.map(o=>o.id)).size!==5||m.offers.some(o=>!pool.some(i=>i.id===o.model)||!Number.isSafeInteger(o.price)||o.price<1||!['simple','good','great'].includes(o.grade)))m.offers=offers(m);return s;}
function write(s){try{storage.setItem(KEY,JSON.stringify(s));onChange();return{ok:true};}catch{return{ok:false,error:'save',message:'Não foi possível salvar. Nenhum ouro foi gasto.'};}}
function snapshot(){const s=read();return JSON.parse(JSON.stringify({...s,merchant:{...s.merchant,paidPrice:Math.min(60,12+s.merchant.paidCount*8),untilCheckMs:s.merchant.freeReady?0:Math.max(0,INTERVAL-s.merchant.meter)}}));}
const starters=['touca-remendada','gibao-remendado','calcas-remendadas','botas-gastas','espada-de-treino','arco-de-treino','wand-de-aprendiz','rod-de-galho'];
function forestState(s){let f=s.forest142;if(!f||f.version!==142)f=s.forest142={version:142,mapUnlocked:false,bagFound:false,gustavUnlocked:false,questStarted:false,bagMisses:0,runs:{}};try{f.mapUnlocked=f.mapUnlocked||storage.getItem('bow-rampage.demo.jogo-do-arco.slime-forest.map.v1')==='1';}catch{}f.runs||={};return f;}
function initialize(){
 const s=read();forestState(s);
 const savedPending=Array.isArray(s.starterPending133)?s.starterPending133:[];
 const pending=s.starterItems133?savedPending:starters;
 for(const id of starters){
  if(pending.includes(id)&&!s.items.some(row=>row.model===id)){
   s.items.push({uid:'starter-v133-'+id,model:id,quantity:1,source:'starter'});
  }
 }
 delete s.starterPending133;
 s.starterItems133=true;
 return write(s);
}
function referencePrice(id){const i=byId.get(id);if(!i)return 0;const mult={weapon:1.2,chest:1.35,boots:.8,arrows:.55,neck:1.1}[slot(i)]||1;return Math.max(1,Math.round({simple:5,good:16,great:34}[grade(id)]*mult));}
function resale(row){const rarity=(typeof ItemRarity142!=='undefined'?ItemRarity142.get(row.rarity):{price:1});return Math.floor((Number.isSafeInteger(row.purchasePrice)&&row.purchasePrice>0?row.purchasePrice:referencePrice(row.model)*rarity.price)*.4);}
function sell(uid,expectedPrice){const s=read();if(!forestState(s).gustavUnlocked)return{ok:false,error:'quest',message:'Encontre a sacolinha do Gustav na floresta para negociar.'};const index=s.items.findIndex(i=>i.uid===uid);if(index<0)return{ok:false,error:'missing',message:'Este item não está mais na mochila.'};const row=s.items[index],price=resale(row);if(price!==expectedPrice)return{ok:false,error:'stale',message:'O valor mudou. Confira antes de vender.'};s.items.splice(index,1);s.gold+=price;const result=write(s);return result.ok?{ok:true,sold:row,earned:price}:result;}
function buy(id,rotation){const s=read();if(!forestState(s).gustavUnlocked)return{ok:false,error:'quest',message:'Encontre a sacolinha do Gustav na floresta para negociar.'};const m=s.merchant,o=m.offers.find(o=>o.id===id);if(rotation!==m.rotation||!o)return{ok:false,error:'stale',message:'A remessa mudou. Confira as ofertas.'};if(o.sold)return{ok:false,error:'sold',message:'Este item já foi vendido.'};if(s.gold<o.price)return{ok:false,error:'gold',message:'Ouro insuficiente.'};const row={uid:'gustav-'+m.rotation+'-'+(++m.counter),model:o.model,quantity:1,source:'gustav',purchasePrice:o.price};s.gold-=o.price;s.items.push(row);o.sold=true;const result=write(s);return result.ok?{ok:true,item:row,spent:o.price}:result;}
function rotate(mode,rotation){const s=read();if(!forestState(s).gustavUnlocked)return{ok:false,error:'quest',message:'Encontre a sacolinha do Gustav na floresta para negociar.'};const m=s.merchant;if(rotation!==m.rotation)return{ok:false,error:'stale',message:'A remessa já mudou.'};if(mode==='free'){if(!m.freeReady)return{ok:false,error:'not-ready',message:'Jogue mais tempo para receber uma nova remessa.'};m.freeReady=false;m.paidCount=0;}else if(mode==='paid'){const price=Math.min(60,12+m.paidCount*8);if(s.gold<price)return{ok:false,error:'gold',message:'Ouro insuficiente.'};s.gold-=price;m.paidCount++;}else return{ok:false,error:'mode',message:'Rotação inválida.'};const previous=m.offers;m.rotation++;m.offers=offers(m,previous);return write(s);}
function recordRun({id,ms,gold}){if(typeof id!=='string'||!/^run-[a-z0-9-]{1,120}$/.test(id))return{ok:false,error:'run'};ms=integer(ms,1800000);gold=integer(gold,1e6);const s=read(),m=s.merchant,old=m.runs[id]||{ms:0,gold:0},delta=Math.max(0,ms-integer(old.ms)),gain=Math.max(0,gold-integer(old.gold));if(!delta&&!gain)return{ok:true,unchanged:true};m.runs[id]={ms:Math.max(ms,integer(old.ms)),gold:Math.max(gold,integer(old.gold))};s.gold+=gain;m.totalMs+=delta;if(!m.freeReady){m.meter+=delta;while(m.meter>=INTERVAL&&!m.freeReady){m.meter-=INTERVAL;const success=rng(m)<.65||m.dryChecks>=1;if(success){m.freeReady=true;m.meter=0;m.dryChecks=0;m.paidCount=0;}else m.dryChecks++;}}const ids=Object.keys(m.runs);if(ids.length>512)for(const k of ids.slice(0,ids.length-512))delete m.runs[k];return write(s);}
function beginQuest(){const s=read(),f=forestState(s);f.questStarted=true;const delivered=f.bagFound&&!f.gustavUnlocked;if(delivered)f.gustavUnlocked=true;const result=write(s);return result.ok?{ok:true,delivered,unlocked:f.gustavUnlocked}:result;}
function chestSnapshot(){return JSON.parse(JSON.stringify(forestState(read())));}
function openChest({runId,chestId,lootBag=false,direct=false,mode}){const elite=(lootBag||direct)&&/^elite-[0-5]$/.test(chestId);if(!/^run-[a-z0-9-]{1,120}$/.test(runId||'')||(!elite&&!['maze','oldwood','marsh','ruins'].includes(chestId)))return{ok:false,error:'chest',message:'Expedição inválida.'};const s=read(),f=forestState(s),m=s.merchant;const journal=f.runs[runId]||(f.runs[runId]={});if(lootBag&&journal.lootResult)return{ok:false,error:"ended"};let entry=journal[chestId];if(entry?.claimed)return{ok:false,error:'claimed',message:'Este baú já foi aberto nesta expedição.'};
if(!entry){let kind;if(elite)kind='item';else if(chestId==='maze'&&!f.mapUnlocked)kind='map';else if(!f.bagFound&&f.bagMisses>=3)kind='bag';else{const choices=[['gold',45],['item',40],...(!f.mapUnlocked?[['map',7]]:[]),...(!f.bagFound?[['bag',18]]:[])];let n=rng(m)*choices.reduce((a,v)=>a+v[1],0);kind=choices.at(-1)[0];for(const[k,w]of choices){n-=w;if(n<0){kind=k;break;}}}entry={kind,claimed:false};if(kind==='item'){entry.model=pool[Math.floor(rng(m)*pool.length)].id;const rarity=typeof ItemRarity142!=='undefined'?ItemRarity142:require('./item-rarity-v142.js');entry.rarity=rarity.roll(()=>rng(m),elite?'rare':undefined);entry.uid='chest-'+runId+'-'+chestId;if(elite)entry.source='elite-chest';}if(kind==='gold')entry.gold=Math.floor((12+Math.floor(rng(m)*19))*(root.StageModes?.resolve('slime-forest',mode).gold??1));journal[chestId]=entry;if(!elite&&kind!=='map'&&!f.bagFound)f.bagMisses=kind==='bag'?0:f.bagMisses+1;}
if(lootBag&&entry.kind==='item'){
 const slots=journal.lootSlots||(journal.lootSlots=Array(6).fill(null));
 const index=freeLootSlot(slots);
 if(index<0){
  if(elite){const saved=write(s);if(!saved.ok)return saved;}
  return{ok:false,error:'full',message:'Sacolinha de saque cheia.'};
 }
 slots[index]={...entry};
}else if(entry.kind==='item')s.items.push({uid:entry.uid,model:entry.model,rarity:entry.rarity,source:entry.source||'forest-chest',quantity:1});else if(entry.kind==='gold'&&!lootBag)s.gold+=entry.gold;else if(entry.kind==='map')f.mapUnlocked=true;else if(entry.kind==='bag')f.bagFound=true;entry.claimed=true;if(lootBag&&entry.kind==='gold'){entry.inLootBag=true;mergeLootGold(journal);}const ids=Object.keys(f.runs);if(ids.length>256)for(const id of ids.slice(0,ids.length-256))delete f.runs[id];const saved=write(s);return saved.ok?{ok:true,reward:JSON.parse(JSON.stringify(entry)),mapUnlocked:f.mapUnlocked,bagFound:f.bagFound}:saved;}
function inscribeBuff(id,expectedRank){
 const config=root.MorgraBuffs157;
 if(!config||!Object.hasOwn(config.buffs,id)||storage.getItem('bow-rampage.demo.slime-forest.witch-quest.v146')!=='complete')return{ok:false,message:'Conclua a missão da Morgra.'};
 const s=read(),ranks=s.morgra157||{},rank=config.level(ranks,id),cost=config.price(id,rank);
 if(rank!==expectedRank||rank>=config.buffs[id].max)return{ok:false,message:'Encantamento indisponível.'};
 if(s.gold<cost)return{ok:false,message:'Ouro insuficiente.'};
 s.gold-=cost;
 s.morgra157={...ranks,[id]:rank+1};
 const prices=s.morgraPrices161||{};
 s.morgraPrices161={...prices,[id]:{...prices[id],[rank]:cost}};
 return write(s);
}
function refundBuff(id,expectedRank){
 const config=root.MorgraBuffs157;
 if(!config||!Object.hasOwn(config.buffs,id)||storage.getItem('bow-rampage.demo.slime-forest.witch-quest.v146')!=='complete')return{ok:false,message:'Conclua a missão da Morgra.'};
 const s=read(),ranks=s.morgra157||{},rank=config.level(ranks,id);
 if(!rank||rank!==expectedRank)return{ok:false,message:'Estrela indisponível.'};
 const gold=config.refund(id,rank,s.morgraPrices161);
 if(s.gold+gold>1e9)return{ok:false,message:'Limite de ouro atingido.'};
 s.gold+=gold;
 s.morgra157={...ranks,[id]:rank-1};
 if(s.morgraPrices161?.[id])delete s.morgraPrices161[id][rank-1];
 return write(s);
}
function freeLootSlot(slots){return [3,4,5,1,2,0].find(i=>!slots[i])??-1;}
function mergeLootGold(journal,groundGold){
 const slots=journal.lootSlots||(journal.lootSlots=Array(6).fill(null));
 const previous=slots.filter(v=>v?.kind==='gold');
 const chestGold=Object.values(journal).reduce((sum,v)=>sum+(v?.inLootBag&&v.claimed&&v.kind==='gold'?v.gold:0),0);
 const legacyGold=previous.reduce((sum,v)=>sum+(v.chestGold===undefined&&!v.ground?v.gold:0),integer(journal.legacyLootGold));
 journal.legacyLootGold=legacyGold;
 const ground=Math.max(integer(groundGold,1000000),integer(journal.groundLootGold),...previous.map(v=>v.ground?integer(v.gold):0));
 journal.groundLootGold=ground;
 const gold=ground+chestGold+legacyGold;
 if(!gold)return;
 const existing=slots.findIndex(v=>v?.kind==='gold');
 const target=existing>=0?existing:freeLootSlot(slots);
 if(target<0)return;
 for(let i=0;i<slots.length;i++)if(slots[i]?.kind==='gold')slots[i]=null;
 slots[target]={kind:'gold',gold,chestGold};
}
function lootState(runId){const journal=forestState(read()).runs[runId];return {slots:journal?.lootSlots||Array(6).fill(null),result:journal?.lootResult||null};}
function arrangeLoot({runId,groundGold,from,to,finish=false,forfeit=false}){
 if(!/^run-[a-z0-9-]{1,120}$/.test(runId||''))return{ok:false,error:'run'};
 const s=read(),runs=forestState(s).runs,journal=runs[runId]||(runs[runId]={});
 if(journal.lootResult)return{ok:true,slots:journal.lootSlots,result:journal.lootResult};
 const slots=journal.lootSlots||(journal.lootSlots=Array(6).fill(null));
 if(slots.length>6){
  for(const loot of slots.splice(6)){
   const target=freeLootSlot(slots);
   if(loot&&target>=0)slots[target]=loot;
  }
 }
 mergeLootGold(journal,groundGold);
 if(Number.isInteger(from)&&Number.isInteger(to)&&from>=0&&from<6&&to>=0&&to<6){
  [slots[from],slots[to]]=[slots[to],slots[from]];
 }
 if(finish){
  journal.lootResult=slots.map((loot,i)=>{
   if(!loot)return null;
   const saved=!forfeit&&(i===0||rng(s.merchant)<(i<=2?.76:.50));
   if(loot.kind==='gold'){
    const kept=forfeit?0:saved?loot.gold:Math.floor(loot.gold/2);
    s.gold+=kept;
    return {...loot,kept};
   }
   if(saved)s.items.push({uid:loot.uid,model:loot.model,rarity:loot.rarity,source:loot.source||'forest-chest',quantity:1});
   return {...loot,kept:saved?1:0};
  });
 }
 const saved=write(s);
 return saved.ok?{ok:true,slots,result:journal.lootResult||null}:saved;
}
const fragmentCategories=['chest','weapon','legs','boots','head','neck'],forgeCost=3;
function fragmentKey(category,rarity){return 'fragment-'+category+'-'+rarity;}
function rarityData(){return root.ItemRarity142||require('./item-rarity-v142.js');}
function fragmentStacks(materials){
 return fragmentCategories.flatMap(category=>rarityData().ranks.flatMap((rank,index)=>{
  const key=fragmentKey(category,rank.id),quantity=integer(materials[key]);
  return quantity?[{key,category,rarity:rank.id,quantity,price:[1,2,3,5,8,12][index]}]:[];
 }));
}
function sellFragment(key,expectedPrice){
 const s=read();
 if(!forestState(s).gustavUnlocked)return{ok:false,error:'quest',message:'Desbloqueie Gustav para negociar.'};
 const stack=fragmentStacks(s.materials).find(fragment=>fragment.key===key);
 if(!stack||stack.price!==expectedPrice)return{ok:false,error:'stale',message:'Confira os fragmentos da mochila.'};
 if(s.gold+stack.price>1e9)return{ok:false,error:'limit',message:'Limite de ouro atingido.'};
 if(stack.quantity===1)delete s.materials[key];else s.materials[key]=stack.quantity-1;
 s.gold+=stack.price;
 const saved=write(s);
 return saved.ok?{ok:true,gold:s.gold,price:stack.price}:saved;
}
function equippedUids(s){
 let outfits,refs;
 try{
  outfits=JSON.parse(storage.getItem('bow-rampage.demo.slime-forest.equipment-preview.v1')||'{}')||{};
  refs=JSON.parse(storage.getItem('bow-rampage.demo.slime-forest.equipment-instances.v142')||'{}')||{};
 }catch{return new Set();}
 const result=new Set();
 for(const [v,outfit] of Object.entries(outfits)){
  for(const [place,id] of Object.entries(outfit||{})){
   const item=byId.get(id),required=item?.vocacao?.trim().toLowerCase();
   if(!item||slot(item)!==place||(required&&required!==v))continue;
   const row=s.items.find(i=>i.model===id&&i.uid===refs[v]?.[place])||s.items.find(i=>i.model===id);
   if(row)result.add(row.uid);
  }
 }
 return result;
}
function fragment(uid){
 const s=read();
 if(!forestState(s).gustavUnlocked)return{ok:false,error:'quest',message:'Desbloqueie Gustav para usar a bigorna.'};
 const index=s.items.findIndex(row=>row.uid===uid);
 if(index<0)return{ok:false,error:'missing',message:'Este equipamento já saiu da mochila.'};
 if(equippedUids(s).has(uid))return{ok:false,error:'equipped',message:'Desequipe a peça antes de fragmentar.'};
 const row=s.items[index],item=byId.get(row.model),category=slot(item);
 if(!fragmentCategories.includes(category))return{ok:false,error:'category',message:'Este item não gera fragmentos.'};
 const rarity=rarityData().get(row.rarity).id,key=fragmentKey(category,rarity);
 const current=integer(s.materials[key]);
 if(current>=1e9)return{ok:false,error:'limit',message:'Limite de fragmentos atingido.'};
 s.items.splice(index,1);
 s.materials[key]=current+1;
 const saved=write(s);
 return saved.ok?{ok:true,category,rarity,name:item.nome}:saved;
}
const forgeVocations=['knight','archer','sorcerer','druid'];
function forgeCandidates(category,vocation=''){
 return pool.filter(item=>{
  if(slot(item)!==category)return false;
  const required=item.vocacao?.trim().toLowerCase();
  return category!=='weapon'||!vocation||!required||required===vocation;
 });
}
function forge(category,rarity,vocation=''){
 if(vocation&&!forgeVocations.includes(vocation))return{ok:false,error:'recipe',message:'Escolha uma vocação válida.'};
 const s=read();
 if(!forestState(s).gustavUnlocked)return{ok:false,error:'quest',message:'Desbloqueie Gustav para usar a forja.'};
 if(!fragmentCategories.includes(category)||!rarityData().ranks.some(rank=>rank.id===rarity))return{ok:false,error:'recipe',message:'Escolha uma categoria e raridade.'};
 const key=fragmentKey(category,rarity),count=integer(s.materials[key]);
 if(count<forgeCost)return{ok:false,error:'materials',message:'Fragmentos insuficientes.'};
 
 const options=forgeCandidates(category,vocation);
 const owned=new Set(s.items.filter(row=>rarityData().get(row.rarity).id===rarity).map(row=>row.model));
 const fresh=options.filter(item=>!owned.has(item.id));
 const candidates=fresh.length?fresh:options;
 if(!candidates.length)return{ok:false,error:'recipe',message:'Sem equipamento disponível dessa categoria.'};
 const item=candidates[Math.floor(rng(s.merchant)*candidates.length)];
 let serial=integer(s.forgeSerial);
 do{serial++;}while(s.items.some(row=>row.uid==='forge-'+serial));
 s.forgeSerial=serial;
 const reward={uid:'forge-'+serial,model:item.id,rarity,source:'forge',quantity:1};
 s.items.push(reward);
 if(count===forgeCost)delete s.materials[key];else s.materials[key]=count-forgeCost;
 const saved=write(s);
 return saved.ok?{ok:true,reward,name:item.nome}:saved;
}
function claimKingReward(runId){
 if(!/^run-[a-z0-9-]{1,120}$/.test(runId||''))return{ok:false,error:'run'};
 const s=read(),runs=forestState(s).runs,run=runs[runId]||(runs[runId]={});
 if(run.kingReward)return{ok:true,reward:run.kingReward};
 const prizes=catalog.filter(item=>item.etapa===1&&/King Slime/i.test(item.obtencao||''));
 if(!prizes.length)return{ok:false,error:'reward'};
 const item=prizes[Math.floor(rng(s.merchant)*prizes.length)];
 const rarity=root.ItemRarity142||require('./item-rarity-v142.js');
 const reward={uid:'king-'+runId,model:item.id,name:item.nome,rarity:rarity.roll(()=>rng(s.merchant)),source:'king-slime',quantity:1};
 s.items.push(reward);run.kingReward=reward;
 const saved=write(s);
 return saved.ok?{ok:true,reward}:saved;
}
return{equippedForRun,fragment,forge,forgeCandidates,forgeVocations,fragmentStacks,sellFragment,forgeCost,fragmentCategories,fragmentKey,claimKingReward,lootState,arrangeLoot,inscribeBuff,refundBuff,beginQuest,chestSnapshot,openChest,key:KEY,intervalMs:INTERVAL,starters,resale,referencePrice,sell,pool:pool.map(i=>i.id),grade,slot,initialize,snapshot,buy,rotate,recordRun};}
if(typeof module!=='undefined'&&module.exports)module.exports={create,KEY,INTERVAL};
if(root.document){const api=root.GustavEconomy142=root.GustavEconomy133=root.GustavEconomy132={};api.ready=(async()=>{const catalog=await(await fetch('design/catalogo-equipamentos-proposta.json')).json();const seed=(root.crypto?.getRandomValues(new Uint32Array(1))[0]||Date.now())>>>0;api.model=create({catalog:catalog.itens,storage:root.localStorage,seed,onChange:()=>root.dispatchEvent(new Event('gustav-economy'))});const result=api.model.initialize();if(!result.ok)api.error=result.message;return api.model;})();api.act=async(method,...args)=>{const model=await api.ready;const go=()=>model[method](...args);return root.navigator?.locks?root.navigator.locks.request(KEY,go):go();};}
})(typeof window!=='undefined'?window:globalThis);
