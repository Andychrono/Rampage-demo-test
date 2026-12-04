/* Reuses credited Bow Rampage recordings. Audio never drives combat timing. */
(function(root){'use strict';
const ids=['sword','bow','magic','arrow-hit','hit','hurt','death','dash','zap','freeze','roots','xp','step','confirm','select','level','defeat','victory','mud-step','stone-step'],buffers=new Map(),pending=new Map(),last=new Map(),voices=new Set();let context,master,volume=.45,muted=false,played=0,blocked=0;
try{volume=Number(localStorage.getItem('bow-rampage.demo.new-game-sfx-volume')??.45);muted=localStorage.getItem('bow-rampage.demo.new-game-sfx-muted')==='true';}catch{}volume=Number.isFinite(volume)?Math.max(0,Math.min(1,volume)):.45;
function controls(){const b=document.getElementById('sound-toggle'),v=document.getElementById('sound-volume');if(b){b.textContent=muted?'Som desligado':'Som ligado';b.setAttribute('aria-pressed',String(muted));}if(v)v.value=Math.round(volume*100);}
async function unlock(){if(!context){const C=root.AudioContext||root.webkitAudioContext;if(!C)return false;context=new C();master=context.createGain();master.gain.value=muted?0:volume;const limiter=context.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=6;master.connect(limiter);limiter.connect(context.destination);for(const id of ids)load(id).catch(()=>{});}if(context.state==='suspended')await context.resume();return context.state==='running';}
function load(id){if(buffers.has(id))return Promise.resolve(buffers.get(id));if(pending.has(id))return pending.get(id);const p=fetch((['mud-step','stone-step'].includes(id)?'art/audio/environment-v77/':'art/audio/basic-20261124/')+id+'.wav').then(r=>{if(!r.ok)throw Error('Sound unavailable '+id);return r.arrayBuffer();}).then(a=>context.decodeAudioData(a)).then(b=>{buffers.set(id,b);return b;});pending.set(id,p);return p;}
function play(id,{x,y,volume:gain=.65,cooldown=.09,priority=false}={}){if(!context||context.state!=='running'||muted||volume<=0||!ids.includes(id))return false;const now=context.currentTime;if(now-(last.get(id)??-10)<cooldown){blocked++;return false;}const session=root.IslandSession,p=session?.ctx?.bodyCenter();let pan=0,attenuation=1;if(p&&Number.isFinite(x)&&Number.isFinite(y)){const d=Math.hypot(x-p[0],y-p[1]);if(d>1100)return false;attenuation=Math.max(.12,1-d/1300);pan=Math.max(-.8,Math.min(.8,(x-p[0])/850));}if(voices.size>=12){if(!priority){blocked++;return false;}const oldest=voices.values().next().value;voices.delete(oldest);oldest.stop();}last.set(id,now);const requested=now;
load(id).then(buffer=>{if(context.currentTime-requested>.22||muted||context.state!=='running')return;if(voices.size>=12){if(!priority){blocked++;return;}const oldest=voices.values().next().value;voices.delete(oldest);oldest.stop();}const source=context.createBufferSource(),g=context.createGain();source.buffer=buffer;g.gain.value=gain*attenuation;let panNode;if(context.createStereoPanner){panNode=context.createStereoPanner();panNode.pan.value=pan;source.connect(g);g.connect(panNode);panNode.connect(master);}else{source.connect(g);g.connect(master);}voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();g.disconnect();panNode?.disconnect();};source.start();played++;}).catch(()=>{});return true;}
function bell(notes){
 if(!context||context.state!=='running'||muted||volume<=0)return false;
 const scale=[261.63,293.66,329.63,349.23,392,440,493.88],now=context.currentTime;
 for(const {note,delay,accent} of notes){
  const start=now+delay,end=start+(accent?.22:.32);
  for(const [partial,level] of [[1,1],[2.01,.32],[3.8,.12]]){
   const oscillator=context.createOscillator(),gain=context.createGain();
   oscillator.frequency.value=scale[note]*partial*(accent?2:1);
   gain.gain.setValueAtTime(.0001,start);
   gain.gain.exponentialRampToValueAtTime(level*(accent?.033:.08),start+.008);
   gain.gain.exponentialRampToValueAtTime(.0001,end);
   oscillator.connect(gain);gain.connect(master);
   oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
   oscillator.start(start);oscillator.stop(end+.02);
  }
 }
 return true;
}
function setVolume(value){volume=Math.max(0,Math.min(1,value));if(master)master.gain.setTargetAtTime(muted?0:volume,context.currentTime,.02);try{localStorage.setItem('bow-rampage.demo.new-game-sfx-volume',String(volume));}catch{}controls();}
function setMuted(value){muted=!!value;if(master)master.gain.setTargetAtTime(muted?0:volume,context.currentTime,.02);try{localStorage.setItem('bow-rampage.demo.new-game-sfx-muted',String(muted));}catch{}controls();}
document.addEventListener('pointerdown',()=>{unlock().catch(()=>{});},{capture:true});document.addEventListener('keydown',()=>{unlock().catch(()=>{});},{capture:true});
document.getElementById('sound-toggle')?.addEventListener('click',()=>setMuted(!muted));document.getElementById('sound-volume')?.addEventListener('input',e=>setVolume(Number(e.target.value)/100));controls();
root.GameAudio={play,bell,unlock,setMuted,setVolume,ready:async()=>{await unlock();return Promise.all(ids.map(load));},get state(){return{supported:!!(root.AudioContext||root.webkitAudioContext),running:context?.state==='running',decoded:buffers.size,voices:voices.size,played,blocked,volume,muted};}};
})(window);
