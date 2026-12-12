/* Read-only observations and post-damage death facts, never training credit. */
(function(root){'use strict';const s=root.IslandSession,j=root.AdventureJournal;if(!s||!j)return;let clock=0,runId=null;const credited=new WeakSet(),allowed=()=>!s.training&&!s.exploration;const id=e=>e?.kind==='king-puzzle'?'king-slime':e?.slimeType;
function eligible(e){return e&&!e.frogClone&&!e.retired&&!e.environment&&!!e.slimeType;}
const damage=s.damage;s.damage=function(e,...args){const alive=e&&!e.dead&&e.hp>0,result=damage.call(this,e,...args);if(allowed()&&alive&&eligible(e)&&e.dead&&e.hp===0&&!credited.has(e)){credited.add(e);j.kill(id(e),{maxHp:e.maxHp,xp:e.xp});}return result;};
const update=s.update;s.update=function(dt){const active=this.active;const result=update.call(this,dt);if(active&&allowed()){clock+=dt;if(clock>=.4){clock=0;const c=this.camera,v=this.viewport;for(const e of this.enemies)if(eligible(e)&&!e.dead&&e.x>=c.x&&e.y>=c.y&&e.x<=c.x+v.width&&e.y<=c.y+v.height)j.seen(id(e),{maxHp:e.maxHp,xp:e.xp});}}return result;};
const takeCard=s.takeCard;
s.takeCard=function(cardId){
 const acquired=takeCard.call(this,cardId);
 if(acquired&&runId&&allowed())j.discoverCard(cardId);
 return acquired;
};
const restart=s.restart;s.restart=function(...args){const r=restart.apply(this,args);runId=allowed()?Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10):null;clock=0;if(runId&&this.active)j.discoverCard(this.run.initialPower);return r;};
const end=s.end;s.end=function(phase){const active=this.active||['paused','choosing','library'].includes(this.phase);let r;if(phase==='abandoned'){this.active=false;this.phase='abandoned';this.ui?.hide();this.ctx.clearInput();this.forestPause?.hide();}else r=end.call(this,phase);if(active&&allowed()&&runId)j.finish({id:runId,vocation:this.ctx.player.vocation,result:phase,seconds:this.duration,kills:this.kills});return r;};
const link=document.createElement('a');link.href='index.html?camp=1';link.textContent='Acampamento';link.className='camp-return';link.style.cssText='position:fixed;right:18px;bottom:48px;z-index:20;background:#17291e;color:#edd09a;border:1px solid #89764e;padding:8px 14px;border-radius:4px;font:14px system-ui;text-decoration:none';link.onclick=e=>{if(root.CampFlow127)return root.CampFlow127.navigate(e);if(s.active&&!root.confirm('Voltar ao acampamento e encerrar esta expedição?')){e.preventDefault();return;}if(s.active)s.end('abandoned');j.flush();};document.body.append(link);
const query=new URLSearchParams(location.search);if(query.get('entry')==='camp'){
 document.body.classList.add('entry-camp');const style=document.createElement('style');style.textContent='.entry-camp main>header>a,.entry-camp .run-links,.entry-camp main>nav>label:first-child,.entry-camp #attack,.entry-camp #dash,.entry-camp #reset,.entry-camp #choose-vocation,.entry-camp #open-library,.entry-camp .sound-volume{display:none!important}.entry-camp main>nav{width:auto!important;left:auto!important;right:20px!important}.entry-camp #enemy-count{display:none}';document.head.append(style);
 if(query.get('autostart')==='1'){const start=()=>{if(!root.IslandGame?.ready){if(!s.error)root.requestAnimationFrame(start);return;}const enter=()=>{root.GameAudio?.setMuted(!j.state.sound);s.restart(query.get('vocation')||j.state.vocation);s.ctx.draw();};if(root.ExpeditionLoading191)root.ExpeditionLoading191.enter(enter).catch(error=>{console.error(error);root.ExpeditionLoading191.fail();});else enter();};root.requestAnimationFrame(start);}
}
})(window);
