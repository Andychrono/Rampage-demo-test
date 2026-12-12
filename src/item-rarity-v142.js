(function(root){'use strict';
const ranks=[['damaged','Danificado','#9a9183',.8,.5,18],['common','Comum','#c9c4b5',1,1,50],['uncommon','Incomum','#9bbc79',1.1,1.5,20],['rare','Raro','#8bafd0',1.2,2.2,8],['epic','Épico','#bd96ce',1.3,3.5,3],['legendary','Lendário','#dcb35f',1.45,6,1]].map(([id,name,color,factor,price,weight])=>({id,name,color,factor,price,weight}));
function get(id){return ranks.find(r=>r.id===id)||ranks[1];}
function roll(random,minimum='damaged'){
 const pool=ranks.slice(ranks.indexOf(get(minimum)));
 let n=random()*pool.reduce((sum,rank)=>sum+rank.weight,0);
 for(const rank of pool){n-=rank.weight;if(n<0)return rank.id;}
 return pool.at(-1).id;
}
function resolve(item,instance){if(!item)return null;const r=get(instance?.rarity);const attrs=item.atributos.split(';').map(part=>{const m=part.trim().match(/^(Def|Vida(?: máxima)?|Dano[^;]*?)\s+([+]?\d+(?:[.,]\d+)?)\s*(%|PV)?$/i);if(!m||/cr[ií]tic|quantidade|cura|recarga|cad[eê]ncia/i.test(m[1]))return part;const value=Number(m[2].replace(',','.'));if(value<=0)return part;const scaled=/^Def$/i.test(m[1])?Math.round(value*r.factor):Math.round(value*r.factor*100)/100;return m[1]+' '+(m[2].startsWith('+')?'+':'')+scaled+(m[3]||'');}).join(';');return{...item,atributos:attrs,instanceUid:instance?.uid,rarity:r.id,rarityName:r.name,rarityColor:r.color};}
function attributes(item){
 return [item.atributos,item.limite].flatMap(raw=>(raw||'').split(';')).flatMap(part=>{
  const match=part.trim().replace(/−/g,'-').match(/^(.+?)\s+([+-]?\d+(?:[.,]\d+)?)\s*(%|p\.p\.|PV\/s|inimigo)?$/i);
  if(!match)return[];
  const [,label,number,unit='']=match;
  const key=label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return [{label,key,unit,value:Number(number.replace(',','.'))}];
 });
}
const api={ranks,get,roll,resolve,attributes};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.ItemRarity142=api;
})(typeof window!=='undefined'?window:globalThis);
