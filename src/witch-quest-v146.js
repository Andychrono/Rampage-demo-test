/* The forest records the defeat; Morgra completes the quest on return. */
(function(root){
  'use strict';
  const key = 'bow-rampage.demo.slime-forest.witch-quest.v146';

  function status(){
    try {
      const saved = localStorage.getItem(key);
      if(saved === 'defeated' || saved === 'complete') return saved;
    } catch {}
    return 'hunt';
  }

  function save(next){
    try {
      localStorage.setItem(key, next);
      return true;
    } catch {
      return false;
    }
  }

  function recordDefeat(session){
    if(!session.active || session.phase !== 'playing' || session.training || session.exploration || status() !== 'hunt') return false;
    if(!save('defeated')) return false;
    const notice = document.createElement('div');
    notice.className = 'witch-quest-notice';
    notice.setAttribute('role', 'status');
    notice.textContent = 'Sapinho de estrela eliminado. Volte ao acampamento e fale com Morgra.';
    document.body.append(notice);
    setTimeout(() => notice.remove(), 6500);
    return true;
  }

  function complete(){
    return status() === 'defeated' && save('complete');
  }

  root.WitchQuest146 = Object.freeze({status, recordDefeat, complete});
})(window);
