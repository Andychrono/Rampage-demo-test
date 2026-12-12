/* Camp entry/exit for the current game, including paused expeditions. */
(function(root){'use strict';const s=root.IslandSession,j=root.AdventureJournal;if(!s||!j)return;
function running(){return ['playing','paused','choosing','library'].includes(s.phase);}
function leave(){if(running())s.end('abandoned');j.flush();return true;}
function button(id){const a=document.createElement('a');a.id=id;a.href='index.html?camp=1';a.textContent='Voltar ao acampamento';a.className='camp-menu-return';a.onclick=navigate;return a;}
async function navigate(event){
 const a=event.currentTarget;
 event.preventDefault();
 if(a.dataset.leaving)return;
 a.dataset.leaving='true';
 leave();
 const outcome=await root.ExpeditionLoot?.settle();
 if(outcome?.ok===false){delete a.dataset.leaving;return;}
 location.href=a.href;
}
const style=document.createElement('style');style.textContent='.camp-menu-return{display:inline-block;margin:14px 8px 0;padding:10px 18px;color:#efd199;background:#17291e;border:1px solid #9a824d;border-radius:5px;text-decoration:none;font:14px/1.5 system-ui}.run-copy-controls[hidden],.run-copy-controls textarea[hidden]{display:none}.run-copy-controls button{cursor:pointer}.run-copy-feedback{margin:5px 0;font:13px system-ui}.run-copy-feedback:empty{display:none}.run-copy-controls textarea{display:block;max-width:100%;width:100%;box-sizing:border-box;margin-top:6px;resize:none}.camp-menu-return:hover,.camp-menu-return:focus-visible{background:#32452b;outline:2px solid #efd199}';document.head.append(style);
const damageNames={
 contact:'Contato',stomp:'Pisão',explosion:'Explosão',fury:'Investida',acid:'Ácido',
 'king-contact':'Contato do King Slime','king-slam':'Impacto do King Slime','king-dash':'Investida do King Slime',
 crystal:'Fragmento prismático',wasp:'Ferroada','hive-slam':'Salto da Colmeia Anciã',
 bat:'Morcego',moss:'Investida da slime de musgo',trap:'Armadilha',spikes:'Espinhos','trap-arrow':'Flecha de armadilha'
};
const enemyNames={big:'Slime grande',mini:'Minislime',normal:'Slime comum',red:'Slime vermelha',blue:'Slime azul',purple:'Slime roxa'};
function formatTime(time){
 const seconds=Math.floor(time);
 return Math.floor(seconds/60)+'min '+String(seconds%60).padStart(2,'0')+'s';
}
function expeditionReport(){
 const won=s.phase==='won';
 const build=s.run.snapshot();
 const duration=formatTime(s.duration);
 const version=document.querySelector('meta[name="game-build"]')?.content||'indisponível';
 const first=s.director.firstEliteArrival;
 const fatal=s.fatalDamage;
 const bossPhase=fatal?.kingPhase??s.forest?.kingEncounter?.phase;
 const forest=s.forest;
 const cause=fatal?.source
  ?(damageNames[fatal.source]||fatal.source)+(fatal.attacker?' · '+(enemyNames[fatal.attacker]||fatal.attacker):'')+' · '+fatal.damage+' de dano'
  :'Não registrado';
 const vocation=root.VocationProfiles.get(s.ctx.player.vocation).name;
 const modes=s.training?'Treino':s.exploration?'Exploração':s.mode?.endless?'Frenesi':'Sobrevivência';
 const cards=entries=>Object.entries(entries).filter(([,rank])=>rank>0).map(([id,rank])=>{
  const card=root.RunCardCatalog.find(card=>card.id===id);
  return (card?.name||id)+' Nv. '+rank;
 }).join(', ')||'Nenhum';
 return [
  'Adventurer Rampage · Floresta das Slimes · '+modes+' · '+(won?'Vitória':'Derrota'),
  vocation+' · '+duration+' · nível '+build.level+' · '+s.kills+' abates · '+(s.forest?.gold||0)+' ouro recolhido · '+s.collectedXP+' XP recolhida',
  'Versão: '+version,
  'Primeiro elite: '+(first?first.name+' às '+formatTime(first.time/(s.mode?.pace??1)):'Não apareceu'),
  ...(won?[]:['Dano fatal: '+cause]),
  ...(bossPhase?[ 'King Slime: fase '+bossPhase ]:[]),
  ...(forest?.kingEncounter?.rewardName?['Recompensa: '+forest.kingEncounter.rewardName]:[]),
  'Ouro no chão: '+(forest?.groundGoldDropped||0)+' caído · '+(forest?.gold||0)+' recolhido · '+(forest?.chestGold||0)+' de baús (direto na mochila)',
  'Poderes: '+cards(build.powers),
  'Passivas: '+cards(build.passives)
 ].join('\n');
}
function installCopy(panel){
 const controls=document.createElement('div');
 controls.className='run-copy-controls';
 controls.hidden=true;
 const copy=document.createElement('button');
 copy.type='button';
 copy.className='camp-menu-return';
 copy.textContent='Copiar partida';
 const feedback=document.createElement('p');
 feedback.setAttribute('role','status');
 feedback.className='run-copy-feedback';
 const manual=document.createElement('textarea');
 manual.readOnly=true;
 manual.hidden=true;
 manual.rows=4;
 manual.setAttribute('aria-label','Resumo da partida para copiar');
 controls.append(copy,feedback,manual);
 panel.append(controls);
 let report='';
 copy.onclick=async()=>{
  const text=report;
  if(!text)return;
  try{
   await navigator.clipboard.writeText(text);
   if(report!==text)return;
   manual.hidden=true;
   feedback.textContent='Partida copiada.';
  }catch{
   if(report!==text)return;
   manual.value=text;
   manual.hidden=false;
   feedback.textContent='Resumo selecionado. Pressione Ctrl+C para copiar.';
   manual.focus();
   manual.select();
  }
 };
 return text=>{
  report=text;
  controls.hidden=!text;
  feedback.textContent='';
  manual.hidden=true;
  manual.value='';
 };
}
const start=()=>{
 if(!s.ctx){requestAnimationFrame(start);return;}
 document.querySelector('#forest-pause>section')?.append(button('pause-camp-return'));
 const panel=document.querySelector('#session-overlay .panel');
 const returnLink=button('result-camp-return');
 panel.append(returnLink);
 const showCopy=installCopy(panel);
 const stats=document.createElement('dl');
 stats.className='defeat-stats';
 stats.hidden=true;
 panel.querySelector('#session-message').after(stats);
 function updateDefeat(){
  const lost=s.phase==='dead';
  panel.classList.toggle('is-defeat',lost);
  stats.hidden=!lost;
  if(!lost)return;
  const duration=Math.floor(s.duration/60)+':'+String(Math.floor(s.duration%60)).padStart(2,'0');
  panel.querySelector('#session-title').textContent='Expedição encerrada';
  panel.querySelector('#session-message').textContent=root.VocationProfiles.get(s.ctx.player.vocation).name+' · Floresta das Slimes'+(s.forest?.kingEncounter?' · King Slime, fase '+s.forest.kingEncounter.phase:'');
  panel.querySelector('#start-round').textContent='Tentar novamente';
  stats.replaceChildren();
  for(const [label,value] of [['Tempo',duration],['Nível',s.run.level],['Abates',s.kills],['XP recolhida',s.collectedXP],['Ouro recolhido',s.forest?.gold||0]]){
   const box=document.createElement('div'),name=document.createElement('dt'),number=document.createElement('dd');
   name.textContent=label;number.textContent=value;
   box.append(name,number);stats.append(box);
  }
 }

 const oldRestart=s.restart;
 s.restart=function(...args){
  this.forestPause?.hide();
  const result=oldRestart.apply(this,args);
  returnLink.hidden=true;
  showCopy('');
  updateDefeat();
  return result;
 };
 const oldEnd=s.end;
 s.end=function(...args){
  const result=oldEnd.apply(this,args);
  returnLink.hidden=false;
  updateDefeat();
  showCopy(['dead','won'].includes(this.phase)?expeditionReport():'');
  return result;
 };
};
requestAnimationFrame(start);
root.CampFlow127={leave,navigate};
})(window);
