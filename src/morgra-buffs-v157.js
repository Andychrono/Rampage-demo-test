(function(root){
'use strict';
const buffs={
 'ghost-dash':{name:'Dash Fantasma',max:1,base:120,text:()=> 'Dash atravessa obstáculos'},
 dash:{name:'Passo das Sombras',max:5,base:20, text:n=>(20-2*n)+' s de recarga do dash'},
 stamina:{name:'Fôlego de Corredor',max:5,base:16,text:n=>'-'+(5*n)+'% de gasto ao correr'},
 speed:{name:'Passo Leve',max:5,base:24,text:n=>'+'+(2*n)+'% de velocidade de movimento'},
 health:{name:'Coração Vigoroso',max:5,base:30,perRank:6,text:n=>'+'+(6*n)+' de vida máxima'},
 recovery:{name:'Descanso Ativo',max:5,base:22,perRank:.05,text:n=>'+'+(5*n)+'% de recuperação'},
 pickup:{name:'Alcance de Coleta',max:5,base:24,perRank:.06,text:n=>'+'+(6*n)+'% de alcance'},
 reroll:{name:'Novo Sorteio',max:5,base:120,text:n=>n+(n===1?' novo sorteio':' novos sorteios')+' por partida'}
};
const level=(levels,id)=>Math.max(0,Math.min(buffs[id].max,Math.floor(Number(levels?.[id])||0)));
const price=(id,rank)=>Math.ceil(buffs[id].base*1.4**rank);
const legacyBase={dash:20,stamina:16,speed:24,health:30,recovery:22,pickup:24};
const refund=(id,rank,prices)=>{
 const paid=prices?.[id]?.[rank-1];
 return Math.floor(.4*(Number.isSafeInteger(paid)&&paid>0?paid:Math.ceil((legacyBase[id]??buffs[id].base)*1.4**(rank-1))));
};
root.MorgraBuffs157={buffs,level,price,refund};
})(window);
