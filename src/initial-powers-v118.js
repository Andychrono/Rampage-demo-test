/* Initial weapons are owned run powers. Rank data is captured per attack. */
(function(root){'use strict';
const ids={knight:'knight-slash',archer:'piercing-arrow',sorcerer:'arcane-spark',druid:'poison-spores'};
const rows={
 knight:[{damage:1,area:1,delay:1},{damage:1.18,area:1,delay:1},{damage:1.18,area:1.18,delay:1},{damage:1.4,area:1.18,delay:.9},{damage:1.6,area:1.35,delay:.9,knockback:1.35}],
 archer:[{damage:1,delay:1,speed:1,pierce:0},{damage:1.15,delay:.94,speed:1.1,pierce:0},{damage:1.15,delay:.94,speed:1.1,pierce:1},{damage:1.35,delay:.9,speed:1.15,pierce:2},{damage:1.5,delay:.9,speed:1.15,pierce:2,count:2}],
 sorcerer:[{damage:1,delay:1,splash:36},{damage:1.18,delay:.95,splash:36},{damage:1.18,delay:.95,splash:44,pierce:1},{damage:1.4,delay:.9,splash:54,pierce:1},{damage:1.65,delay:.9,splash:72,pierce:1}],
 druid:[{damage:1,delay:1,poison:5,duration:3},{damage:1.15,delay:.95,poison:6,duration:3.5},{damage:1.15,delay:.95,poison:6,duration:4.5,pierce:1},{damage:1.35,delay:.9,poison:8,duration:5,pierce:1},{damage:1.5,delay:.9,poison:10,duration:5,pierce:1,infection:50}]
};
const notes={
 knight:['Corte frontal com empurrão.','Mais dano no corte.','Trajetória de corte mais ampla.','Mais dano e menor intervalo.','Corte amplo e impacto mais forte.'],
 archer:['Uma flecha precisa.','Mais dano, velocidade e menor intervalo.','Atravessa um inimigo adicional.','Mais dano e atravessa até três inimigos.','Dois disparos consecutivos e perfurantes.'],
 sorcerer:['Faísca dirigida pela wand, com impacto em área.','Mais dano e menor intervalo.','Perfura um inimigo e amplia o impacto.','Mais dano e maior área de impacto.','Impacto arcano amplo e mais forte.'],
 druid:['Esporo dirigido pela rod, aplicando veneno.','Veneno mais forte e duradouro.','Perfuração e maior duração do veneno.','Mais dano direto e veneno.','O impacto também contamina inimigos próximos.']
};
root.InitialPowers={ids,notes,
 profile(build,vocation=build.vocation){const rank=Math.max(1,Math.min(5,build.powers[ids[vocation]]||1)),r=rows[vocation][rank-1];return Object.freeze({id:ids[vocation],rank,damage:1,area:1,delay:1,speed:1,pierce:0,count:1,knockback:1,...r});},
 describe(build,id){const vocation=Object.keys(ids).find(v=>ids[v]===id);if(!vocation)return '';const rank=build.powers[id]||0;return notes[vocation][Math.min(4,rank)];}
};
for(const [id,name,image,icon,description,scalesWith]of [
 ['knight-slash','Slash','art/ui/initial-powers-v152/knight-slash.png','art/ui/initial-powers-v152/knight-slash.png',notes.knight[0],['area','attack-recovery']],
 ['piercing-arrow','Flecha Perfurante','art/ui/initial-powers-v152/piercing-arrow.png','art/ui/initial-powers-v152/piercing-arrow.png',notes.archer[0],['quantity','projectile-speed']]
])root.RunCardCatalog.unshift({id,name,kind:'power',group:'Arma inicial',image,icon,description,scalesWith,starterOnly:true});
})(window);
