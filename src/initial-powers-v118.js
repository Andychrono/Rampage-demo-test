/* Initial weapons are owned run powers. Rank data is captured per attack. */
(function(root){'use strict';
const ids={knight:'knight-slash',archer:'piercing-arrow',sorcerer:'arcane-spark',druid:'poison-spores'};
const rows={
 knight:[
  {damage:1,area:1,delay:1.08},
  {damage:1.12,area:1.12,delay:1.02},
  {damage:1.25,area:1.22,delay:.94},
  {damage:1.4,area:1.29,delay:.88},
  {damage:1.65,area:1.38,delay:.83,knockback:1.35}
 ],
 archer:[
  {damage:1,delay:1.08,speed:1,pierce:1},
  {damage:1.16,delay:.99,speed:1.14,pierce:1},
  {damage:1.22,delay:.93,speed:1.14,pierce:2},
  {damage:1.38,delay:.89,speed:1.2,pierce:3},
  {damage:1.5,delay:.86,speed:1.2,pierce:3,count:2}
 ],
 sorcerer:[
  {damage:1,delay:1.08,splash:36},
  {damage:1.16,delay:1.01,splash:46},
  {damage:1.26,delay:.94,splash:46,pierce:1},
  {damage:1.42,delay:.89,splash:56,pierce:1},
  {damage:1.65,delay:.85,splash:74,splashFraction:.55,pierce:1}
 ],
 druid:[
  {damage:1,delay:1.08,poison:5,duration:3,firstTick:.30},
  {damage:1.15,delay:1.02,poison:6,duration:3.5,firstTick:.22},
  {damage:1.25,delay:.96,poison:7,duration:4,pierce:1,firstTick:.22},
  {damage:1.35,delay:.9,poison:8,duration:4.5,pierce:1,firstTick:.18,infection:32},
  {damage:1.5,delay:.85,poison:10,duration:5,pierce:1,firstTick:.15,infection:57}
 ]
};
const notes={
 knight:['Corte frontal com empurrão.','Corte mais amplo e mais forte.','O corte alcança ainda mais longe.','Corte mais amplo, mais forte e com menor intervalo.','Corte maior com empurrão reforçado.'],
 archer:['A flecha atravessa até dois inimigos.','Flecha mais veloz e disparos mais frequentes.','Atravessa até três inimigos.','Atravessa até quatro inimigos e causa mais dano.','Dispara duas flechas perfurantes em sequência.'],
 sorcerer:['Faísca dirigida pela wand, com impacto em área.','A explosão alcança inimigos mais afastados do impacto.','Perfura o primeiro inimigo e pode explodir em um segundo.','Disparos mais frequentes com uma explosão maior.','A explosão fica maior e causa mais dano aos alvos próximos.'],
 druid:['Esporo dirigido pela rod, com a primeira pulsação de veneno mais rápida.','Veneno mais rápido, forte e duradouro.','O esporo atravessa o primeiro inimigo e envenena um segundo.','O impacto começa a contaminar inimigos próximos.','O contágio alcança uma área maior e o veneno fica mais forte.']
};
root.InitialPowers={ids,notes,
 profile(build,vocation=build.vocation){const rank=Math.max(1,Math.min(5,build.powers[ids[vocation]]||1)),r=rows[vocation][rank-1];return Object.freeze({id:ids[vocation],rank,damage:1,area:1,delay:1,speed:1,pierce:0,count:1,knockback:1,...r});},
 describe(build,id){const vocation=Object.keys(ids).find(v=>ids[v]===id);if(!vocation)return '';const rank=build.powers[id]||0;return notes[vocation][Math.min(4,rank)];}
};
for(const [id,name,image,icon,description,scalesWith]of [
 ['knight-slash','Slash','art/ui/initial-powers-v152/knight-slash.png','art/ui/initial-slash-v118.svg',notes.knight[0],['area','attack-recovery']],
 ['piercing-arrow','Flecha Perfurante','art/ui/initial-powers-v152/piercing-arrow.png','art/ui/initial-arrow-v118.svg',notes.archer[0],['quantity','projectile-speed']]
])root.RunCardCatalog.unshift({id,name,kind:'power',group:'Arma inicial',image,icon,description,scalesWith,starterOnly:true});
})(window);
