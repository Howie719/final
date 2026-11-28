const horrorControlTargets=':is(.deal-actions,.identity-actions,.dice-actions,.gambler-controls,.adventurer-controls) button, .model-close, #takeExtraMove, #endTurn, #playAgain';
document.querySelectorAll(horrorControlTargets).forEach(control=>control.classList.add('horror-control'));

const impactTimers=new WeakMap();
document.addEventListener('click',event=>{
 const target=event.target.closest?.('button.horror-control:not(:disabled)');
 if(!target||motionPreference.matches)return;
 clearTimeout(impactTimers.get(target));
 target.classList.remove('control-impact');
 void target.offsetWidth;
 target.classList.add('control-impact');
 impactTimers.set(target,setTimeout(()=>target.classList.remove('control-impact'),160));
},true);
