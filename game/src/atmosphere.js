// Decorative effects never intercept board or model interactions.
const mapSurface=board.closest('.boardwrap');
const fragmentLayer=document.createElement('div');
fragmentLayer.className='map-fragments';
fragmentLayer.setAttribute('aria-hidden','true');

// Uneven sizes and phases follow the scuffed ink and dust in the board art.
for(let i=0;i<28;i++){
 const shard=document.createElement('i');
 const dust=i%3!==0;
 const duration=(dust?18:13)+(i*7)%11;
 const size=dust?2+(i*13)%4:5+(i*13)%5;
 const opacity=dust ? .36+(i%4)*.07 : .56;
 shard.className='map-fragment';
 shard.dataset.tone=dust?(i%5===0?'chalk':'ash'):'oxide';
 shard.style.cssText=`
  --start:${(i*37)%101-2}%;
  --duration:${duration}s;
  --delay:${-(i*7.35%duration)}s;
  --drift:${22+(i*43)%86}px;
  --size:${size}px;
  --roll:${(i*61)%140-70}deg;
  --ink-opacity:${opacity};`;
 fragmentLayer.append(shard);
}
mapSurface.append(fragmentLayer);

let mapOnScreen=false;
function syncMapMotion(){mapSurface.classList.toggle('map-motion-paused',!mapOnScreen||document.hidden)}
syncMapMotion();
new IntersectionObserver(([entry])=>{
 mapOnScreen=entry.isIntersecting;
 syncMapMotion();
}).observe(mapSurface);
document.addEventListener('visibilitychange',syncMapMotion);

const displacedFlecks=[[17,-18,3],[34,-9,4],[38,10,5],[21,21,3],[9,-26,3],[27,27,2]];
board.addEventListener('click',event=>{
 const tile=event.target.closest('.cell.can-move');
 if(!tile||tile.disabled||motionPreference.matches)return;
 const from=players[active].pos,to=Array.prototype.indexOf.call(board.children,tile);
 const across=Math.sign(to%5-from%5),down=Math.sign(Math.floor(to/5)-Math.floor(from/5));
 const tileBox=tile.getBoundingClientRect(),surfaceBox=mapSurface.getBoundingClientRect();
 const x=tileBox.left-surfaceBox.left+tileBox.width*.5;
 const y=tileBox.top-surfaceBox.top+tileBox.height*.7;
 const scale=Math.max(.72,Math.min(1.2,tileBox.width/102));
 displacedFlecks.forEach(([forward,side,size],i)=>{
  const dx=(forward*across-side*down)*scale;
  const dy=(forward*down+side*across)*scale;
  const fleck=document.createElement('i');
  fleck.className='map-fleck';
  fleck.dataset.tone=i%2===0?'oxide':'chalk';
  fleck.style.cssText=`left:${x+dx*.15}px;top:${y+dy*.15}px;--size:${size*scale}px`;
  fragmentLayer.append(fleck);
  const flight=fleck.animate([
   {transform:'translate(0,0) rotate(-14deg)',opacity:0},
   {opacity:.84,offset:.23},
   {transform:`translate(${dx}px,${dy}px) rotate(${31+i*11}deg)`,opacity:0}
  ],{delay:pawnTravelMs-118+i*6,duration:215+i*18,easing:'cubic-bezier(.18,.58,.35,1)'});
  const remove=()=>fleck.remove();
  flight.finished.then(remove,remove);
 });
},true);
function chainArtwork(className,portrait=false){
 const svg=document.createElementNS(svgNS,'svg');
 svg.setAttribute('viewBox',portrait?'0 0 100 178':'0 0 100 100');
 svg.setAttribute('preserveAspectRatio',portrait?'xMidYMid meet':'none');
 svg.setAttribute('class',className);
 svg.setAttribute('aria-hidden','true');
 const centerY=portrait?102:50;
 const reach=portrait?110:72;
 const scale=portrait?.64:1;
 for(const angle of portrait?[36,-31]:[38,-38]){
  const strand=document.createElementNS(svgNS,'g');
  strand.setAttribute('transform',`translate(50 ${centerY}) rotate(${angle}) scale(${scale})`);
  if(portrait)strand.setAttribute('opacity','.78');
  for(let x=-reach,i=0;x<=reach;x+=10,i++){
   const link=document.createElementNS(svgNS,'rect');
   link.setAttribute('x',x);
   link.setAttribute('y',i%2?-2.4:-3.4);
   link.setAttribute('width','15');
   link.setAttribute('height',i%2?'4.8':'6.8');
   link.setAttribute('rx','3.1');
   link.setAttribute('fill','#17191ac9');
   link.setAttribute('stroke',i%2?'#787b79':'#bbb5a7');
   link.setAttribute('stroke-width','1.6');
   strand.append(link);
  }
  svg.append(strand);
 }
 const lock=document.createElementNS(svgNS,'g');
 lock.innerHTML='<path d="M43 47v-7a7 7 0 0 1 14 0v7" fill="none" stroke="#c6b99b" stroke-width="4"/><rect x="39" y="46" width="22" height="20" rx="2" fill="#292923" stroke="#ad9873" stroke-width="2"/><circle cx="50" cy="54" r="2.5" fill="#d3c6a9"/><path d="M50 56v4" stroke="#d3c6a9" stroke-width="2"/>';
 if(portrait)lock.setAttribute('transform',`translate(50 ${centerY}) scale(.84) translate(-50 -50)`);
 svg.append(lock);
 return svg;
}
const portraitCover=document.createElement('span');portraitCover.className='portrait-restraint';get('activePortrait').before(portraitCover);portraitCover.append(get('activePortrait'),chainArtwork('portrait-chain',true));
get('characterModel').append(chainArtwork('detail-chain',true));
for(const piece of pieces){
 const artwork=chainArtwork('pawn-chain');
 artwork.setAttribute('x','11');artwork.setAttribute('y','17');
 artwork.setAttribute('width','32');artwork.setAttribute('height','42');
 piece.querySelector('.pawn-number').before(artwork);
}
function hasSkillSeal(p){return !!p&&p.disableUntil>0&&p.turns<=p.disableUntil}
function syncRestraints(){
 portraitCover.classList.toggle('ability-bound',hasSkillSeal(players[active]));
 pieces.forEach((piece,id)=>piece.classList.toggle('ability-bound',hasSkillSeal(players[id])));
 for(const tile of board.querySelectorAll('.cell')){const sealed=tile.classList.contains('locked');if(sealed&&!tile.querySelector('.room-chain'))tile.append(chainArtwork('room-chain'));if(!sealed)tile.querySelector('.room-chain')?.remove();}
}
const syncBeforeAtmosphere=syncMovement;
syncMovement=function(note){
 const previous=pieces.find(piece=>piece.dataset.active==='true');
 const next=winners.length?null:pieces[active];
 const switching=previous!==next;
 const settling=switching&&mapOnScreen&&!motionPreference.matches
  ? previous?.querySelector('.pawn-face') : null;
 const drift=settling&&getComputedStyle(settling).transform;
 if(switching){
  next?.querySelector('.pawn-face').getAnimations().find(animation=>animation.id==='pawn-land')?.cancel();
 }
 syncBeforeAtmosphere(note);
 // Preserve the live bob offset while the just-released chip returns to the board.
 if(drift&&drift!=='none'){
  settling.animate([{transform:drift},{transform:'translateY(0)'}],{
   id:'pawn-land',duration:250,easing:'cubic-bezier(.19,.76,.32,1)'
  });
 }
 syncRestraints();
};
const characterBeforeRestraints=openCharacter;openCharacter=function(id,trigger){characterBeforeRestraints(id,trigger);get('characterModel').classList.toggle('ability-bound',!mainRoot.hidden&&hasSkillSeal(players[id]));};

// The title bar moves only the encounter window; WebGL controls keep their gestures.
const dragHead=dialog.querySelector('.model-head');dragHead.classList.add('drag-handle');
const windowControls=document.createElement('div');windowControls.className='window-controls';
const dragNote=document.createElement('span');dragNote.textContent='拖曳標題列查看地圖';
const centerButton=document.createElement('button');centerButton.type='button';centerButton.className='center-window';centerButton.textContent='↺';centerButton.title='視窗回到中央';centerButton.setAttribute('aria-label','視窗回到中央');windowControls.append(dragNote,centerButton);dragHead.append(windowControls);
function placeEncounter(x,y){const r=dialog.getBoundingClientRect();dialog.style.left=Math.max(100-r.width,Math.min(innerWidth-100,x))+'px';dialog.style.top=Math.max(0,Math.min(innerHeight-48,y))+'px';}
function centerEncounter(){if(!dialog.open)return;dialog.classList.add('window-positioned');const r=dialog.getBoundingClientRect();placeEncounter((innerWidth-r.width)/2,Math.max(10,(innerHeight-r.height)/2))}
centerButton.onclick=centerEncounter;
let dragSession=null;
dragHead.addEventListener('pointerdown',event=>{if(event.button!==0||event.target.closest('button,a,input,select'))return;const r=dialog.getBoundingClientRect();dragSession={id:event.pointerId,x:event.clientX,y:event.clientY,left:r.left,top:r.top};dragHead.setPointerCapture(event.pointerId);dialog.classList.add('window-dragging');event.preventDefault()});
dragHead.addEventListener('pointermove',event=>{if(!dragSession||event.pointerId!==dragSession.id)return;placeEncounter(dragSession.left+event.clientX-dragSession.x,dragSession.top+event.clientY-dragSession.y)});
function endWindowDrag(event){if(!dragSession||event.pointerId!==dragSession.id)return;dragSession=null;dialog.classList.remove('window-dragging');if(dragHead.hasPointerCapture(event.pointerId))dragHead.releasePointerCapture(event.pointerId)}
for(const eventName of ['pointerup','pointercancel','lostpointercapture'])dragHead.addEventListener(eventName,endWindowDrag);
dragHead.addEventListener('dblclick',event=>{if(!event.target.closest('button'))centerEncounter()});
const openBeforeDragging=openRoomModel;openRoomModel=function(...args){const wasOpen=dialog.open;openBeforeDragging(...args);if(!wasOpen&&dialog.open)centerEncounter()};
dialog.addEventListener('close',()=>{dragSession=null;dialog.classList.remove('window-dragging','window-positioned');dialog.style.removeProperty('left');dialog.style.removeProperty('top')});
window.addEventListener('resize',()=>{if(dialog.open)centerEncounter()});
