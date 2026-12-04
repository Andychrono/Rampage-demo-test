/* Innate vocation identity. These traits never consume run card slots. */
(function(root){'use strict';
const neutral=Object.freeze({maxHp:100,movement:1,incoming:1,dashCooldown:1.25,poisonSustain:0});
const all={
 knight:{name:'Knight (EK)',maxHp:100,movement:.95,incoming:.9,dashCooldown:1.5,basicDamage:42,basicInterval:.70,knockback:20,poisonSustain:0,splashRadius:0,splashFraction:0,strong:'Mais resistente, corte em área e empurrão forte.',weak:'Precisa chegar perto; movimento e dash mais lentos.'},
 archer:{name:'Archer',maxHp:60,movement:1.08,incoming:1,dashCooldown:.95,basicDamage:22,basicInterval:.45,knockback:10,poisonSustain:0,splashRadius:0,splashFraction:0,strong:'Ataques frequentes, movimento ágil e dash com recarga curta.',weak:'Pouca vida; sofre ao ser cercado.'},
 sorcerer:{name:'Sorcerer',maxHp:65,movement:1,incoming:1,dashCooldown:1.35,basicDamage:44,basicInterval:.85,knockback:10,poisonSustain:0,splashRadius:36,splashFraction:.4,strong:'Impacto forte com pequena explosão entre inimigos próximos.',weak:'Pouca vida e intervalo maior entre disparos.'},
 druid:{name:'Druid',maxHp:80,movement:1,incoming:1,dashCooldown:1.25,basicDamage:12,basicInterval:.75,knockback:10,poisonSustain:.5,splashRadius:0,splashFraction:0,strong:'Veneno e recuperação de vida enquanto mantém inimigos envenenados.',weak:'Pouco dano imediato; precisa de tempo para resolver ameaças.'}
};
for(const v of Object.values(all))Object.freeze(v);Object.freeze(all);
root.VocationProfiles={all,neutral,get(vocation){return all[vocation]||neutral;}};
if(typeof module!=='undefined')module.exports=root.VocationProfiles;
})(typeof window!=='undefined'?window:globalThis);
