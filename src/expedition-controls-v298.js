/* Expedition input, saved per player browser. */
(function(root){'use strict';
if(!document.documentElement.classList.contains('expedition-viewport'))return;
const storageKey='bow-rampage.demo.slime-forest.expedition-controls.v298';
const mouseOptions=['Clique esquerdo','Clique do meio','Clique direito'];
const actions={
 up:{label:'Mover para cima',codes:['KeyW','ArrowUp']},
 down:{label:'Mover para baixo',codes:['KeyS','ArrowDown']},
 left:{label:'Mover para a esquerda',codes:['KeyA','ArrowLeft']},
 right:{label:'Mover para a direita',codes:['KeyD','ArrowRight']},
 sprint:{label:'Correr',codes:['ShiftLeft','ShiftRight']},
 dash:{label:'Dash',codes:['Space']},
 attack:{label:'Atacar',codes:['KeyJ']},
 interact:{label:'Interagir',codes:['KeyE']}
};
const allowed=/^(Key[A-Z]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right))$/;
const names={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'Shift esq.',ShiftRight:'Shift dir.',Space:'Espaço'};
const name=code=>names[code]||code.replace(/^Key/,'');
let custom={};
let mouseAttack=0;
try{
 const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');
 for(const id of Object.keys(actions))if(typeof saved?.[id]==='string'&&allowed.test(saved[id]))custom[id]=saved[id];
 if(Number.isInteger(saved?.mouseAttack)&&mouseOptions[saved.mouseAttack])mouseAttack=saved.mouseAttack;
}catch{}
const codes=id=>custom[id]?[custom[id]]:actions[id].codes;
const match=(id,code)=>codes(id).includes(code);
const held=(keys,id)=>codes(id).some(code=>keys.has(code));
const describe=id=>codes(id).map(name).join(' / ');
let pending=null;
function save(){try{localStorage.setItem(storageKey,JSON.stringify({...custom,...(mouseAttack?{mouseAttack}:{})}));}catch{}}
function mount(details,panel,session){
 const rows=document.createElement('dl');
 rows.className='expedition-keybinds';
 const buttons=new Map();
 const status=document.createElement('p');
 status.className='expedition-keybind-status';
 status.setAttribute('role','status');
 const footer=document.createElement('p');
 footer.className='expedition-keybind-help';
 footer.textContent='Esc abre a pausa. 1–3 escolhem cartas. Enter confirma.';
 const reset=document.createElement('button');
 reset.type='button';
 reset.className='expedition-keybind-reset';
 reset.textContent='Restaurar teclas padrão';
 function render(){
  for(const [id,button] of buttons){
   button.textContent=pending?.id===id?'Pressione uma tecla':describe(id);
   button.setAttribute('aria-label',actions[id].label+' · '+button.textContent);
   button.setAttribute('aria-pressed',String(pending?.id===id));
  }
 }
 function finish(message=''){
  pending=null;
  status.textContent=message;
  session.ctx.clearInput();
  render();
 }
 for(const [id,action] of Object.entries(actions)){
  const row=document.createElement('div'),label=document.createElement('dt'),value=document.createElement('dd');
  label.textContent=action.label;
  const button=document.createElement('button');
  button.type='button';
  button.onclick=()=>{
   if(pending?.id===id){finish();return;}
   session.ctx.clearInput();
   pending={id,details,panel,finish,status};
   status.textContent='Pressione a nova tecla. Esc cancela.';
   render();
  };
  buttons.set(id,button);
  value.append(button);row.append(label,value);rows.append(row);
 }
 const mouseRow=document.createElement('div'),mouseLabel=document.createElement('dt'),mouseValue=document.createElement('dd');
 const mouse=document.createElement('select');
 mouse.setAttribute('aria-label','Botão do mouse para atacar');
 mouseLabel.textContent='Atacar com mouse';
 mouseOptions.forEach((label,index)=>mouse.add(new Option(label,index)));
 mouse.value=String(mouseAttack);
 mouse.onchange=()=>{mouseAttack=Number(mouse.value);save();finish('Botão do mouse alterado.');};
 mouseValue.append(mouse);mouseRow.append(mouseLabel,mouseValue);rows.append(mouseRow);
 reset.onclick=()=>{custom={};mouseAttack=0;mouse.value='0';save();finish('Controles padrão restaurados.');};
 details.addEventListener('toggle',()=>{if(!details.open&&pending?.details===details)finish();});
 new MutationObserver(()=>{if(panel.hidden&&pending?.details===details)finish();})
  .observe(panel,{attributes:true,attributeFilter:['hidden']});
 details.append(rows,status,reset,footer);
 render();
}
root.addEventListener('keydown',event=>{
 if(!pending)return;
 const {id,details,panel,finish,status}=pending;
 if(!details.open||panel.hidden){finish();return;}
 event.preventDefault();
 event.stopImmediatePropagation();
 if(event.repeat)return;
 if(event.code==='Escape'){finish('Alteração cancelada.');return;}
 if(event.ctrlKey||event.altKey||event.metaKey||!allowed.test(event.code)){
  status.textContent='Use uma letra, seta, Espaço ou Shift.';
  return;
 }
 const conflict=Object.keys(actions).find(other=>other!==id&&match(other,event.code));
 if(conflict){status.textContent=name(event.code)+' já está em uso em '+actions[conflict].label+'.';return;}
 custom[id]=event.code;
 save();
 finish(actions[id].label+' · '+name(event.code));
},true);
root.ExpeditionControls={
 match,held,describe,mount,
 attackButton:()=>mouseAttack,
 describeMouse:()=>mouseOptions[mouseAttack].toLowerCase(),
 known:code=>Object.keys(actions).some(id=>match(id,code))
};
})(window);
