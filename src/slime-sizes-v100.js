/* Shared, fixed species sizes. Original sprites, timings, HP, powers and random sequence stay intact. */
(function(root){'use strict';
const sizes=root.SlimeSizes={version:100,profiles:{
 mini:{size:28,radius:9,label:'Verde pequena',group:'Pequena'},
 purple:{size:42,radius:13,label:'Roxa evasiva',group:'Pequena'},
 rose:{size:46,radius:14,label:'Rosa restauradora',group:'Pequena'},
 volatile:{size:52,radius:16,label:'Laranja explosiva',group:'Compacta'},
 normal:{size:58,radius:18,label:'Verde comum',group:'Média'},
 blue:{size:66,radius:20,label:'Azul protegida',group:'Média'},
 prism:{size:72,radius:22,label:'Prismática',group:'Média'},
 red:{size:78,radius:24,label:'Vermelha furiosa',group:'Grande'},
 spitter:{size:84,radius:26,label:'Oliva cuspidora',group:'Grande'},
 gray:{size:92,radius:28,label:'Cinza escavadora',group:'Grande'},
 guardian:{size:112,radius:34,label:'Guardiã azul',group:'Elite'},
 big:{size:132,radius:40,label:'Brutamontes verde',group:'Elite'}
},previous:{}};
for(const[type,p]of Object.entries(sizes.profiles)){const current=root.SlimeProfiles[type];sizes.previous[type]={size:current.renderSize,radius:current.radius};for(const table of [root.SlimeProfiles,root.SlimeEncounterProfiles,root.SlimeSpecialProfiles])if(table?.[type])Object.assign(table[type],{renderSize:p.size,radius:p.radius});}
const Base=root.SlimeCombat;
root.SlimeCombat=class extends Base{
 install(){super.install();if(!this.session.training)return;const select=[...document.querySelectorAll('main nav select')].find(s=>s.querySelector('[value="mixed"]'));if(!select)return;const o=document.createElement('option');o.value='slime-sizes';o.textContent='Slimes · tamanhos';select.append(o);if(new URLSearchParams(location.search).get('encounter')==='slime-sizes')select.value=o.value;}
 showcase(kind){if(kind!=='slime-sizes')return super.showcase(kind);const s=this.session,p=s.ctx.bodyCenter();s.enemies=[];this.reset();s.nextSpawn=Infinity;if(s.director)s.director.batPending=null;const types=Object.keys(sizes.profiles);for(let i=0;i<types.length;i++){const type=types[i],profile=root.SlimeProfiles[type];for(let j=0;j<40;j++){const a=i*Math.PI*2/types.length+j*.08,r=350+Math.floor(j/8)*24,x=p[0]+Math.cos(a)*r,y=p[1]+Math.sin(a)*r;if(!s.terrain.canStand(x,y,profile.radius+5)||s.enemies.some(e=>Math.hypot(e.x-x,e.y-y)<(e.renderSize+profile.renderSize)*.5+15))continue;s.spawn(x,y,{...profile,specialCooldown:2,jumpCooldown:2});break;}}}
};
})(window);
