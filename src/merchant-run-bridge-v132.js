/* Credit only actual active survival simulation, never menus, pause or training. */
(function(root){'use strict';const s=root.IslandSession,e=root.GustavEconomy132;if(!s||!e)return;let run=null,lastSave=0;
const eligible=()=>!s.training&&!s.exploration&&new URLSearchParams(location.search).get('trial')!=='king-pads';
function begin(){run=eligible()?{id:'run-'+(root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)),ms:0,gold:0}:null;lastSave=0;s._merchantGoldCheckpoint=0;}
function flush(){if(!run)return Promise.resolve({ok:true});run.gold=Math.max(run.gold,s.forest?.gold||0);const copy={...run,ms:Math.floor(run.ms)};lastSave=run.ms;return e.act('recordRun',copy).catch(error=>{console.error('Falha ao guardar progresso do Gustav',error);return {ok:false};});}
const restart=s.restart;s.restart=function(...args){flush();const result=restart.apply(this,args);begin();return result;};
const update=s.update;s.update=function(dt){const active=this.active&&this.phase==='playing'&&eligible()&&!document.hidden,before=this.duration;const result=update.call(this,dt);if(active&&run){const delta=Math.min(.25,Math.max(0,Number(dt)||0),Math.max(0,this.duration-before));run.ms+=delta*1000;run.gold=Math.max(run.gold,s.forest?.gold||0);if(run.gold>(this._merchantGoldCheckpoint||0)||run.ms-lastSave>=5000||!this.active){this._merchantGoldCheckpoint=run.gold;flush();}}return result;};
const end=s.end;s.end=function(...args){const result=end.apply(this,args);flush();return result;};
root.addEventListener('pagehide',()=>{if(run&&e.model)e.model.recordRun({...run,ms:Math.floor(run.ms),gold:Math.max(run.gold,s.forest?.gold||0)});});document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
root.MerchantRunBridge132={flush,get progress(){return run?{...run}:null;}};
})(window);
