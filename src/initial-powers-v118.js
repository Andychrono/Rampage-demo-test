/* Initial weapons are owned run powers. Rank data is captured per attack. */
(function(root){'use strict';
const ids={knight:'knight-slash',archer:'piercing-arrow',sorcerer:'arcane-spark',druid:'poison-spores'};
const weapons={
 knight:{area:1.1},
 archer:{speed:1},
 sorcerer:{splash:38},
 druid:{poison:2,duration:2,firstTick:.30}
};
const notes={
 knight:['Golpeia à frente com a espada e empurra os inimigos atingidos.'],
 archer:['Atira uma flecha na direção do cursor.'],
 sorcerer:['Dispara magia na direção do cursor. O impacto também atinge inimigos próximos.'],
 druid:['Dispara um esporo na direção do cursor e envenena o alvo.']
};
root.InitialPowers={ids,notes,
 profile(build,vocation=build.vocation){
  return {id:ids[vocation],rank:1,damage:1,area:1,delay:1,speed:1,pierce:0,count:1,knockback:1,...weapons[vocation]};
 },
 describe(build,id){const vocation=Object.keys(ids).find(v=>ids[v]===id);return notes[vocation]?.[0]||'';}
};
for(const [id,name,image,icon,description,scalesWith]of [
 ['knight-slash','Corte Frontal','art/ui/initial-powers-v152/knight-slash.png','art/ui/initial-slash-v118.svg',notes.knight[0],['area','attack-recovery']],
 ['piercing-arrow','Tiro de Flecha','art/ui/initial-powers-v152/piercing-arrow.png','art/ui/initial-arrow-v118.svg',notes.archer[0],['quantity','projectile-speed']]
])root.RunCardCatalog.unshift({id,name,kind:'power',group:'Arma inicial',image,icon,description,scalesWith,starterOnly:true});
})(window);
