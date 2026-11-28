// Tilt only the artwork; the pointer target and identity caption remain stable.
const tiltDeck=get('roleDeck');
function prepareIdentityTilt(){
 for(const card of tiltDeck.querySelectorAll('.identity-card:not([data-tilt-ready])')){
  card.dataset.tiltReady='true';
  const surface=document.createElement('span');surface.className='identity-tilt-surface';
  surface.append(...card.querySelectorAll('.card-face'));card.prepend(surface);
  let frame=0,px=0,py=0;
  function resetTilt(){cancelAnimationFrame(frame);frame=0;card.classList.remove('tilt-tracking');surface.style.removeProperty('--tilt-x');surface.style.removeProperty('--tilt-y')}
  card.addEventListener('pointermove',event=>{
   if(event.pointerType!=='mouse'||motionPreference.matches||document.querySelector('dialog[open]'))return;
   const rect=card.getBoundingClientRect();
   px=Math.max(-1,Math.min(1,2*(event.clientX-rect.left)/rect.width-1));
   py=Math.max(-1,Math.min(1,2*(event.clientY-rect.top)/rect.height-1));
   if(frame)return;
   frame=requestAnimationFrame(()=>{frame=0;if(!card.isConnected)return;card.classList.add('tilt-tracking');surface.style.setProperty('--tilt-x',(-py*14).toFixed(2)+'deg');surface.style.setProperty('--tilt-y',(px*18).toFixed(2)+'deg')});
  });
  for(const name of ['pointerleave','pointercancel','click','blur'])card.addEventListener(name,resetTilt);
 }
}
prepareIdentityTilt();
new MutationObserver(prepareIdentityTilt).observe(tiltDeck,{childList:true});
function clearIdentityTilts(){for(const card of tiltDeck.querySelectorAll('.tilt-tracking'))card.dispatchEvent(new Event('pointerleave'))}
window.addEventListener('blur',clearIdentityTilts);
motionPreference.addEventListener('change',clearIdentityTilts);

