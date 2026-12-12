/* Reuses credited Bow Rampage recordings. Audio never drives combat timing. */
(function(root){'use strict';
const ids=['sword','bow','magic','arrow-hit','hit','hurt','shield-block','death','dash','zap','freeze','roots','xp','step','confirm','select','level','defeat','victory','mud-step','stone-step'],buffers=new Map(),pending=new Map(),last=new Map(),voices=new Set();let context,master,volume=.45,muted=false,played=0,blocked=0;
try{volume=Number(localStorage.getItem('bow-rampage.demo.new-game-sfx-volume')??.45);muted=localStorage.getItem('bow-rampage.demo.new-game-sfx-muted')==='true';}catch{}volume=Number.isFinite(volume)?Math.max(0,Math.min(1,volume)):.45;
function controls(){const b=document.getElementById('sound-toggle'),v=document.getElementById('sound-volume');if(b){b.textContent=muted?'Som desligado':'Som ligado';b.setAttribute('aria-pressed',String(muted));}if(v)v.value=Math.round(volume*100);}
async function unlock(){if(!context){const C=root.AudioContext||root.webkitAudioContext;if(!C)return false;context=new C();master=context.createGain();master.gain.value=muted?0:volume;const limiter=context.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=6;master.connect(limiter);limiter.connect(context.destination);for(const id of ids)load(id).catch(()=>{});}if(context.state==='suspended')await context.resume();syncTheme();return context.state==='running';}
function shieldBlockBuffer(){
 const rate=context.sampleRate,length=Math.round(rate*.16),buffer=context.createBuffer(1,length,rate);
 const data=buffer.getChannelData(0);
 for(let i=0;i<length;i++){
  const t=i/rate,attack=Math.min(1,t/.0015),tail=1-i/length;
  const click=Math.sin(t*Math.PI*2*1700)*Math.exp(-t/.008)*.21;
  const ring=(Math.sin(t*Math.PI*2*725)*.50+Math.sin(t*Math.PI*2*1060)*.30)*Math.exp(-t/.039);
  data[i]=(click+ring)*attack*tail;
 }
 return buffer;
}
function load(id){if(buffers.has(id))return Promise.resolve(buffers.get(id));if(pending.has(id))return pending.get(id);if(id==='shield-block'){const buffer=shieldBlockBuffer();buffers.set(id,buffer);return Promise.resolve(buffer);}const p=fetch((['mud-step','stone-step'].includes(id)?'art/audio/environment-v77/':'art/audio/basic-20261124/')+id+'.wav').then(r=>{if(!r.ok)throw Error('Sound unavailable '+id);return r.arrayBuffer();}).then(a=>context.decodeAudioData(a)).then(b=>{buffers.set(id,b);return b;});pending.set(id,p);return p;}
function play(id,{x,y,volume:gain=.65,cooldown=.09,priority=false}={}){if(!context||context.state!=='running'||muted||volume<=0||!ids.includes(id))return false;const now=context.currentTime;if(now-(last.get(id)??-10)<cooldown){blocked++;return false;}const session=root.IslandSession,p=session?.ctx?.bodyCenter();let pan=0,attenuation=1;if(p&&Number.isFinite(x)&&Number.isFinite(y)){const d=Math.hypot(x-p[0],y-p[1]);if(d>1100)return false;attenuation=Math.max(.12,1-d/1300);pan=Math.max(-.8,Math.min(.8,(x-p[0])/850));}if(voices.size>=12){if(!priority){blocked++;return false;}const oldest=voices.values().next().value;voices.delete(oldest);oldest.stop();}last.set(id,now);const requested=now;
load(id).then(buffer=>{if(context.currentTime-requested>.22||muted||context.state!=='running')return;if(voices.size>=12){if(!priority){blocked++;return;}const oldest=voices.values().next().value;voices.delete(oldest);oldest.stop();}const source=context.createBufferSource(),g=context.createGain();source.buffer=buffer;g.gain.value=gain*attenuation;let panNode;if(context.createStereoPanner){panNode=context.createStereoPanner();panNode.pan.value=pan;source.connect(g);g.connect(panNode);panNode.connect(master);}else{source.connect(g);g.connect(master);}voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();g.disconnect();panNode?.disconnect();};source.start();played++;}).catch(()=>{});return true;}
let themeRate=0,themeSource,themeBuffer;
function forestTheme(rate){
 themeRate=rate;
 syncTheme();
}
function syncTheme(){
 const rate=context?.state==='running'&&!document.hidden&&!muted&&volume>0?themeRate:0;
 if(themeSource&&Math.abs(themeSource.playbackRate.value-rate)<1e-6)return;
 if(themeSource){themeSource.stop();themeSource.disconnect();themeSource=null;}
 if(!rate)return;
 const source=context.createBufferSource();
 source.buffer=themeBuffer??=renderForestTheme(context.sampleRate);
 source.loop=true;
 source.playbackRate.value=rate;
 const gain=context.createGain();
 gain.gain.value=.15;
 source.connect(gain);gain.connect(master);
 source.onended=()=>gain.disconnect();
 source.start();
 themeSource=source;
}
function renderForestTheme(sampleRate){
 const beat=.57;
 const melody=[
  69,null,72,74,76,null,74,72,67,null,71,72,74,null,72,71,
  65,null,69,71,72,null,69,67,64,null,67,71,69,null,67,null,
  69,72,76,74,72,null,74,76,79,null,76,74,71,null,72,74,
  77,null,76,72,69,null,72,69,67,null,68,71,69,null,null,null
 ];
 const bass=[45,43,41,40,45,43,41,40];
 const buffer=context.createBuffer(1,Math.round(sampleRate*beat*melody.length/2),sampleRate);
 const samples=buffer.getChannelData(0);
 function note(midi,start,duration,amplitude){
  const first=Math.round(start*sampleRate),count=Math.round(duration*sampleRate);
  const frequency=440*2**((midi-69)/12);
  for(let i=0;i<count&&first+i<samples.length;i++){
   const t=i/sampleRate,phase=2*Math.PI*frequency*t;
   const envelope=Math.min(1,t/.023)*Math.exp(-4*t/duration)*Math.min(1,(count-i)/(sampleRate*.025));
   samples[first+i]+=(Math.sin(phase)+.24*Math.sin(phase*2)+.09*Math.sin(phase*3))*amplitude*envelope;
  }
 }
 melody.forEach((midi,i)=>{if(midi!==null)note(midi,i*beat/2,beat*.82,.34);});
 bass.forEach((midi,i)=>{
  const start=i*4*beat;
  note(midi,start,beat*1.8,.29);
  note(midi+7,start+2*beat,beat*1.5,.20);
 });
 return buffer;
}
document.addEventListener('visibilitychange',syncTheme);
let marshBellStrike,lastBellAccent=-Infinity;
function bellStrike(){
 if(marshBellStrike)return marshBellStrike;
 const rate=context.sampleRate,length=Math.round(rate*.95);
 marshBellStrike=context.createBuffer(1,length,rate);
 const samples=marshBellStrike.getChannelData(0);
 // Short mallet contact and independently decaying metal resonances.
 const modes=[[1,.72,.26],[2,.23,.18],[2.39,.16,.085],[3.01,.09,.058],[4.19,.06,.034]];
 let seed=89413;
 for(let i=0;i<length;i++){
  const t=i/rate,attack=Math.min(1,t/.003);
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  let value=(seed/2147483648-1)*.11*Math.exp(-t/.006);
  for(const [ratio,level,decay] of modes)value+=Math.sin(t*2*Math.PI*261.6256*ratio)*level*Math.exp(-t/decay);
  samples[i]=value*attack*(1-i/length);
 }
 return marshBellStrike;
}
function bell(notes){
 if(!context||context.state!=='running'||muted||volume<=0)return false;
 const scale=[0,2,4,5,7,9,11,12],now=context.currentTime;
 for(const {note,delay=0,accent} of notes){
  if(scale[note]===undefined)continue;
  const at=accent?Math.max(now+delay,lastBellAccent+.06):now+delay;
  if(accent)lastBellAccent=at;
  const source=context.createBufferSource(),gain=context.createGain();
  source.buffer=bellStrike();
  source.playbackRate.value=2**(scale[note]/12);
  gain.gain.value=accent?.025:.095;
  source.connect(gain);gain.connect(master);
  source.onended=()=>{source.disconnect();gain.disconnect();};
  source.start(at);
 }
 return true;
}
function setVolume(value){volume=Math.max(0,Math.min(1,value));if(master)master.gain.setTargetAtTime(muted?0:volume,context.currentTime,.02);try{localStorage.setItem('bow-rampage.demo.new-game-sfx-volume',String(volume));}catch{}controls();syncTheme();}
function setMuted(value){muted=!!value;if(master)master.gain.setTargetAtTime(muted?0:volume,context.currentTime,.02);try{localStorage.setItem('bow-rampage.demo.new-game-sfx-muted',String(muted));}catch{}controls();syncTheme();}
document.addEventListener('pointerdown',()=>{unlock().catch(()=>{});},{capture:true});document.addEventListener('keydown',()=>{unlock().catch(()=>{});},{capture:true});
document.getElementById('sound-toggle')?.addEventListener('click',()=>setMuted(!muted));document.getElementById('sound-volume')?.addEventListener('input',e=>setVolume(Number(e.target.value)/100));controls();
root.GameAudio={play,bell,forestTheme,unlock,setMuted,setVolume,ready:async()=>{await unlock();return Promise.all(ids.map(load));},get state(){return{supported:!!(root.AudioContext||root.webkitAudioContext),running:context?.state==='running',decoded:buffers.size,voices:voices.size,played,blocked,volume,muted,themeRate:themeSource?.playbackRate.value||0};}};
})(window);
