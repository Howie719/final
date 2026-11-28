// Mount the board and its existing controls in reading order.
// The supplied JPG names are reversed for these two identities.
const goldRole=roles.find(role=>role.id==='prospector'),greenRole=roles.find(role=>role.id==='clown');
[goldRole.art,greenRole.art]=[greenRole.art,goldRole.art];
const mainRoot=get('gameMain'),oldContent=document.createElement('div');
mainRoot.style.setProperty('--identity-back-art',`url("${identityBackArt}")`);
oldContent.hidden=true;
while(mainRoot.firstChild)oldContent.append(mainRoot.firstChild);
mainRoot.append(oldContent);
const shell=document.createElement('div');shell.className='game-shell';
shell.innerHTML=`<header class="game-top">
 <h1 class="game-brand">閾限之間</h1>
 <div class="game-meta"><span id="mapRound"></span><button id="newGameCompact" class="quiet-button" type="button">重新開始</button></div>
</header>
<div class="game-layout">
 <section class="turn-context" aria-labelledby="activeName">
  <div class="identity-heading">
   <img id="activePortrait" alt="">
   <div class="identity-caption"><h2 id="activeName"></h2><p id="activePosition"></p><p id="currentInstruction" role="status"></p></div>
  </div>
 </section>
 <section class="map-panel" id="mapMount" aria-label="棋盤"></section>
 <section class="player-controls" aria-labelledby="skillHeading">
  <div class="skill-heading"><h2 id="skillHeading">身份技能</h2><span id="skillAvailability"></span></div>
  <div id="skillCopy"></div><div id="currentStates"></div>
  <div id="activeSkills"></div><div id="extraMount"></div><div id="endMount" hidden></div>
 </section>
 <section class="order-block"><h2>行動順序</h2><div id="orderMount"></div></section>
 <div class="table-scene" aria-hidden="true"></div>
 <section class="history-block"><h2>歷史記錄</h2><div id="historyMount"></div></section>
</div>`;
const tableScene=shell.querySelector('.table-scene');
mainRoot.append(shell);
get('mapMount').append(oldContent.querySelector('.boardwrap'));
get('orderMount').append(get('turnOrder'));get('historyMount').append(get('eventLog'));
const roleActions={};
for(const id of ['adventurer','locksmith','prospector','clown']){const box=document.createElement('div');box.className='identity-actions';box.dataset.identity=id;roleActions[id]=box;get('activeSkills').append(box)}
roleActions.adventurer.append(get('peekAdjacent'));roleActions.locksmith.append(get('lockDeparture'));
const goldFields=document.createElement('div');goldFields.className='gold-fields';goldFields.append(get('goldTarget').closest('label'),get('goldDir').closest('label'));roleActions.prospector.append(goldFields,get('goldForce'),get('goldExtra'));
get('extraMount').append(get('takeExtraMove'));get('endMount').append(get('endTurn'));
get('newGameCompact').onclick=()=>{if(confirm('結束當前對局並重新抽取身份？'))get('resetPawn').click()};
const skillDescriptions={adventurer:['窺視 · 移動前查看相鄰暗牌，每局 2 次。','避險 · 房間結算前免受一次效果，每局 1 次。'],locksmith:['封鎖 · 移動後鎖住剛離開的房間，每局 3 次。','鎖在你的下個回合開始時解除，強制移動仍可通過。'],prospector:['淘金 · 每實際移動一格獲得 1 金幣。','每回合可選一次：4 金幣移動其他玩家，或 8 金幣額外移動。'],clown:['改骰 · 擲骰後、結算前，可把任意玩家的點數改為指定的 1 至 6 點。','每局可改骰 2 次，每次結果最多改 1 次。']};
function renderActiveUI(){
 const p=players[active];if(!p)return;const role=roles[p.role],blocked=abilityDisabled(p);
 const location=nameAt(p.pos),shownRoom=Object.hasOwn(cardArt,location);
 get('activeName').textContent=role.name;get('activePortrait').src=role.art;get('activePortrait').alt=role.name;
 get('activePosition').textContent=rooms[location].name+' · '+roomCoordinate(p.pos);
 if(tableScene.dataset.location!==location){
  const previous=tableScene.dataset.location;
  tableScene.dataset.location=location;
  tableScene.toggleAttribute('data-revealed',shownRoom);
  if(shownRoom)tableScene.style.setProperty('--scene-art',`var(--room-print-${location})`);
  else tableScene.style.removeProperty('--scene-art');
  tableScene.getAnimations().forEach(animation=>animation.cancel());
  if(previous&&!motionPreference.matches)tableScene.animate([{opacity:.22,offset:0}],{duration:290,easing:'ease-out'});
 }
 get('mapRound').textContent='第 '+roundNumber+' 輪';
 for(const [id,box] of Object.entries(roleActions))box.hidden=id!==role.id;
 get('skillCopy').replaceChildren(...skillDescriptions[role.id].map(text=>{const p=document.createElement('p');p.textContent=text;return p}));
 get('skillAvailability').textContent=blocked?'能力封禁':role.id==='prospector'?p.coins+' 金幣':role.id==='clown'?'剩餘 '+(2-p.rerollsUsed)+' 次':role.id==='locksmith'?'剩餘 '+(3-p.locksUsed)+' 次':'避險剩餘 '+(1-p.cancelUsed)+' 次';
 get('peekAdjacent').textContent='查看相鄰暗牌 · '+(2-p.peekUsed)+'/2';get('lockDeparture').textContent='鎖住剛離開的房間';get('goldForce').textContent='4 金幣 · 移動他人';get('goldExtra').textContent='8 金幣 · 額外移動';
 get('takeExtraMove').hidden=!extraAvailable||usedExtra;get('takeExtraMove').textContent='使用額外移動 →';
 const notes=[];if(blocked)notes.push('技能封禁 · 剩餘 '+Math.max(0,p.disableUntil-p.turns+1)+' 回合');if(p.skipNextHigh)notes.push('下次房間直接觸發 ＞3');if(p.stayPending||p.stayThisTurn)notes.push('下回合停留'.replace('下回合',p.stayThisTurn?'本回合':'下回合'));if(p.downPending||p.downThisTurn)notes.push((p.downThisTurn?'本回合':'下回合')+'只能向下');if(lock?.owner===active)notes.push('房鎖生效中');
 get('currentStates').replaceChildren(...notes.map(text=>{const s=document.createElement('span');s.textContent=text;return s}));
 const instruction=winners.length?'對局結束':phase==='resolved'?(extraAvailable&&!usedExtra?'可使用額外移動，或結束回合。':'可以結束回合。'):phase==='await-roll'?'擲骰並結算房間效果。':phase==='extra'?'請選擇相鄰格，進行額外移動。':'選擇有角標的相鄰格。';
 get('currentInstruction').textContent=instruction;
 const endTurn=get('endTurn');endTurn.textContent='結束回合';get('endMount').hidden=endTurn.disabled;
}
const originalSync=syncMovement;syncMovement=function(note){originalSync(note);renderActiveUI()};
updateOrderStrip=function(){
 get('turnOrder').replaceChildren(...turnOrder.map((id,slot)=>{
  const chip=document.createElement('div'),role=roles[id],acting=id===active&&!winners.length;
  chip.className='compact-turn';
  chip.dataset.active=String(acting);
  if(acting){chip.setAttribute('aria-current','step');chip.style.setProperty('--role',role.color)}
  chip.innerHTML='<img class="order-portrait" alt=""><span class="order-number"></span><span class="order-name"></span>';
  chip.querySelector('.order-portrait').src=role.art;
  chip.querySelector('.order-number').textContent=slot+1;
  chip.querySelector('.order-name').textContent=role.name;
  return chip;
 }));
};
renderEvents=function(){get('eventLog').replaceChildren(...events.map(text=>{const p=document.createElement('p');p.textContent=text;return p}));};

// Each arrival owns one result. Closing/reopening cannot grant another roll.
let diceBusy=false;
dialog.classList.add('focused-dice');
dialog.querySelector('.model-head form').remove();
dialog.querySelector('.model-head .mono').remove();
get('modelStage').hidden=false;get('modelFoot').hidden=true;
const encounterSplit=document.createElement('div');encounterSplit.className='encounter-split';
const roomShowcase=document.createElement('section');roomShowcase.className='room-showcase';roomShowcase.setAttribute('aria-label','當前房間 3D 模型');
const roomScene=document.createElement('div');roomScene.className='room-scene';
const sceneHint=document.createElement('p');sceneHint.className='scene-hint';sceneHint.textContent='拖曳旋轉 · 滾輪或雙指縮放';
const roomConsole=get('roomRollConsole');
roomShowcase.append(roomScene,sceneHint);encounterSplit.append(roomShowcase,roomConsole);dialog.querySelector('.model-head').after(encounterSplit);
const cardTransition=document.createElement('div');cardTransition.className='room-card-transition';cardTransition.hidden=true;
const roomCard=document.createElement('article');roomCard.className='room-reveal-card';
const cardImage=document.createElement('img');cardImage.className='room-reveal-art';cardImage.alt='';
const cardPosition=document.createElement('p');cardPosition.className='room-reveal-position';
roomCard.append(cardImage,cardPosition);cardTransition.append(roomCard);roomScene.append(stage,cardTransition);
const diceStage=dialog.querySelector('.dice-stage');diceStage.removeAttribute('aria-hidden');diceStage.setAttribute('role','button');diceStage.tabIndex=0;diceStage.setAttribute('aria-label','點選骰子搖出房間命運');
const diceBody=document.createElement('div');diceBody.className='dice-focus';
const diceFeedback=document.createElement('div');diceFeedback.className='dice-feedback';diceFeedback.append(get('diceResult'),get('roomRuleReveal'),get('roomTargetControls'));diceBody.append(diceStage,diceFeedback);
const reaction=document.createElement('details');reaction.className='reaction-details';reaction.innerHTML='<summary>小丑技能 · 修改本次點數</summary>';reaction.append(get('gamblerControls'));diceFeedback.append(reaction,get('adventurerControls'));
const diceActions=document.createElement('div');diceActions.className='dice-actions';diceActions.append(get('rollDice'),get('executeEffect'),get('returnBoard'));roomConsole.replaceChildren(diceBody,diceActions);
dialog.addEventListener('cancel',e=>e.preventDefault());
let roomReveal=null;
function clearRoomReveal(){
 const job=roomReveal;
 if(!job)return;
 roomReveal=null;
 clearTimeout(job.minimumTimer);
 clearTimeout(job.deadlineTimer);
 job.entry?.cancel();
 job.cardExit?.cancel();
 job.fade?.cancel();
}
function showRoomCard(kind,index){
 cardImage.src=cardArt[kind];
 cardImage.alt=rooms[kind].name+'房間卡';
 cardPosition.textContent=roomCoordinate(index);
 cardTransition.hidden=false;
 stage.inert=true;
 roomConsole.inert=true;
}
function fadeToRoom(job){
 if(roomReveal!==job||!dialog.open||dialog.dataset.stage!=='card')return;
 clearTimeout(job.minimumTimer);
 clearTimeout(job.deadlineTimer);
 dialog.dataset.stage='morph';
 const duration=motionPreference.matches?90:300;
 // Lift the printed image off the shared backing before the model takes focus.
 job.cardExit=roomCard.animate([
  {opacity:1},{opacity:0,offset:.34},{opacity:0}
 ],{id:'room-card-exit',duration,fill:'forwards'});
 job.fade=cardTransition.animate([
  {opacity:1},{opacity:.43,offset:.32},{opacity:.11,offset:.65},{opacity:0}
 ],{duration,fill:'forwards'});
 job.fade.finished.then(()=>{
  if(roomReveal!==job||!dialog.open)return;
  cardTransition.hidden=true;
  clearRoomReveal();
  stage.inert=false;
  roomConsole.inert=false;
  dialog.dataset.stage=dialog.dataset.result==='true'?'result':'scene';
  setDieEnabled(dialog.dataset.stage==='scene'&&!get('rollDice').disabled);
 },()=>{});
}
function setDieEnabled(enabled){diceStage.setAttribute('aria-disabled',String(!enabled));diceStage.tabIndex=enabled?0:-1;}
openRoomModel=function(kind,trigger,index=players[active]?.pos??pawnStart){
 if(!Object.hasOwn(roomModels,kind)||dialog.open)return;
 clearRoomReveal();
 currentModelKind=kind;modelTrigger=trigger;
 get('modelTitle').textContent=rooms[kind].name;
 stage.hidden=false;
 foot.hidden=true;
 dialog.dataset.result='false';dialog.dataset.stage='card';dialog.dataset.room=kind;
 reaction.open=false;
 showRoomCard(kind,index);
 const origin=trigger?.getBoundingClientRect();
 dialog.showModal();
 setupRollConsole(kind);
 const job={started:performance.now()};
 roomReveal=job;
 if(!motionPreference.matches){
  const frame=roomScene.getBoundingClientRect();
  const x=origin?Math.max(-50,Math.min(50,(origin.x+origin.width/2-frame.x-frame.width/2)*.15)):0;
  const y=origin?Math.max(-32,Math.min(32,(origin.y+origin.height/2-frame.y-frame.height/2)*.13)):14;
  job.entry=roomCard.animate([
   {transform:`translate(${x}px,${y}px) scale(.91)`,opacity:.68},
   {transform:'translate(0,0) scale(1)',opacity:1}
  ],{duration:230,easing:'cubic-bezier(.19,.78,.28,1)'});
 }
 job.deadlineTimer=setTimeout(()=>fadeToRoom(job),1040);
 disposeModel=renderTripoRoom(kind,()=>{
  if(roomReveal!==job||dialog.dataset.stage!=='card')return;
  clearTimeout(job.deadlineTimer);
  const minimum=motionPreference.matches?0:430;
  job.minimumTimer=setTimeout(()=>fadeToRoom(job),Math.max(0,minimum-(performance.now()-job.started)));
 });
};
revealOnArrival=function(index,afterMove=true){
 const kind=roundCards.get(index);
 if(!kind)return;
 const open=()=>{drawTimer=null;revealedRooms.add(index);refreshTile(index);select(index);drawnKind=kind;openRoomModel(kind,board.children[index],index);};
 if(afterMove&&!motionPreference.matches)drawTimer=setTimeout(open,pawnTravelMs+90);
 else open();
};
const originalSetup=setupRollConsole;setupRollConsole=function(kind){diceBusy=false;originalSetup(kind);get('diceResult').textContent=pendingRoll===null?'擲出點數，揭曉房間效果':get('diceResult').textContent;get('rollDice').textContent='擲骰子';reaction.hidden=get('gamblerControls').hidden;setDieEnabled(false);};
const originalShowResult=showRollResult;
showRollResult=function(value,free=false){
 originalShowResult(value,free);
 if(diceValue!==value)setDieValue(value);
 dialog.dataset.result='true';
 if(!free||dialog.dataset.stage!=='card')dialog.dataset.stage='result';
 get('rollDice').hidden=true;get('rollDice').disabled=true;
 setDieEnabled(false);
 get('diceResult').textContent=(free?'免擲骰 · ':'')+value+' 點';
 get('roomRuleReveal').replaceChildren();
 const band=document.createElement('span');band.className='result-band';band.textContent=value>3?'高點效果 / 4–6':'低點效果 / 1–3';
 const copy=document.createElement('p');copy.textContent=effectText(currentModelKind,value);
 get('roomRuleReveal').append(band,copy);
 get('executeEffect').textContent='下一步 →';
 reaction.hidden=get('gamblerControls').hidden;
 if(!free)get('executeEffect').focus();
};
function activateDie(){if(dialog.dataset.stage==='scene'&&diceStage.getAttribute('aria-disabled')!=='true')get('rollDice').click()}
diceStage.addEventListener('click',activateDie);diceStage.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&!event.repeat){event.preventDefault();activateDie()}});
get('rollDice').onclick=async()=>{if(dialog.dataset.stage!=='scene'||diceBusy||pendingRoll!==null||phase!=='await-roll'||!currentModelKind||get('rollDice').disabled)return;dialog.dataset.stage='rolling';setDieEnabled(false);diceBusy=true;get('rollDice').disabled=true;get('rollDice').textContent='擲骰中…';get('diceResult').textContent='擲骰中…';get('roomRuleReveal').replaceChildren();const value=1+Math.floor(Math.random()*6);pendingRoll=value;await animateDie(value);diceBusy=false;showRollResult(value);};
get('changeDice').onclick=async()=>{if(dialog.dataset.stage!=='result'||diceBusy||pendingRoll===null||gamblerUsedThisRoll||phase!=='await-roll')return;const clown=players.findIndex(p=>roles[p.role].id==='clown'&&!abilityDisabled(p)&&p.rerollsUsed<2);if(clown<0)return;diceBusy=true;players[clown].rerollsUsed++;gamblerUsedThisRoll=true;get('changeDice').disabled=true;get('executeEffect').disabled=true;dialog.dataset.stage='rolling';get('diceResult').textContent='擲骰中…';const value=Number(get('gamblerValue').value);await animateDie(value);diceBusy=false;showRollResult(value);logEvent('小丑使用改骰，將點數改為 '+value+'。');syncMovement();get('changeDice').disabled=false;};
dialog.addEventListener('close',()=>{
 clearRoomReveal();
 cardTransition.hidden=true;
 stage.inert=false;
 roomConsole.inert=false;
 dialog.dataset.stage='';
});
get('executeEffect').onclick=async()=>{
 if(dialog.dataset.stage!=='result'||diceBusy||pendingRoll===null||phase!=='await-roll')return;
 get('executeEffect').disabled=true;
 resolveRoomEffect();
 if(winners.length)return;
 get('returnBoard').hidden=true;
 dialog.dataset.stage='leaving';
 roomConsole.inert=true;
 if(!motionPreference.matches){
  const fade=dialog.animate([{opacity:1},{opacity:0}],{duration:156,easing:'ease-in',fill:'forwards'});
  await fade.finished.catch(()=>{});
  fade.cancel();
 }
 if(dialog.open&&dialog.dataset.stage==='leaving'){
  dialog.close();
  syncMovement();
  get('endTurn').focus();
 }
};
get('returnBoard').hidden=true;


// Frame the actual model bounds instead of using a shared automatic orbit.
function frameRoomModel(viewer,kind){
 const views={pool:[-35,55],urban:[-35,58],retro:[-35,58],cyber:[35,60],y2k:[-35,55]};
 const [theta,phi]=views[kind]||[-35,58],t=theta*Math.PI/180,p=phi*Math.PI/180;
 const size=viewer.getDimensions(),center=viewer.getBoundingBoxCenter();
 const normal=[Math.sin(p)*Math.sin(t),Math.cos(p),Math.sin(p)*Math.cos(t)],right=[Math.cos(t),0,-Math.sin(t)],up=[-Math.cos(p)*Math.sin(t),Math.sin(p),-Math.cos(p)*Math.cos(t)];
 const fit=()=>{if(!viewer.isConnected)return;const rect=viewer.getBoundingClientRect();if(rect.width<1||rect.height<1)return;const v=Math.tan(15*Math.PI/180),h=v*rect.width/rect.height;let distance=0;for(const x of [-size.x/2,size.x/2])for(const y of [-size.y/2,size.y/2])for(const z of [-size.z/2,size.z/2]){const c=[x,y,z],dot=a=>a.reduce((n,b,i)=>n+b*c[i],0);distance=Math.max(distance,dot(normal)+Math.abs(dot(up))/v,dot(normal)+Math.abs(dot(right))/h)}viewer.cameraTarget=`${center.x}m ${center.y}m ${center.z}m`;viewer.cameraOrbit=`${theta}deg ${phi}deg ${distance*1.06}m`;viewer.jumpCameraToGoal();};
 requestAnimationFrame(()=>requestAnimationFrame(fit));
 // Only fit on viewport changes; dragging/zooming stays under the player's control.
 let last='';const observer=new ResizeObserver(()=>{const r=viewer.getBoundingClientRect(),key=Math.round(r.width)+':'+Math.round(r.height);if(key!==last){last=key;fit()}});observer.observe(viewer);
 dialog.addEventListener('close',()=>observer.disconnect(),{once:true});
}


