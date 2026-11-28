
const layout=[
 ['pool','y2k','urban','retro','exit'],
 ['cyber','retro','pool','y2k','urban'],
 ['retro','urban','cyber','pool','retro'],
 ['y2k','pool','y2k','urban','cyber'],
 ['start','cyber','retro','cyber','pool']
];
const rooms={
 pool:{name:'池核空間',code:'POOLROOMS',low:'所有玩家向下強制移動一格，無法移動者停留。',high:'你下一次進入普通房間時免擲骰，直接觸發該房間高點效果，然後消耗此狀態。再次獲得時刷新狀態。'},
 y2k:{name:'千禧年空間',code:'Y2K',low:'強制回到上一個正常回合結束時所在格；若已在該格則停留。首輪以入口為準。',high:'獲得一次當輪額外移動；當輪已經獲得過則不再獲得。'},
 urban:{name:'怪談空間',code:'URBAN LEGEND',low:'所有玩家向左強制移動一格，無法移動者停留。',high:'選擇一名其他玩家：其下個正常回合不能移動，留在屆時房間重新擲骰結算。'},
 cyber:{name:'賽博朋克空間',code:'CYBERPUNK',low:'自己向下強制移動一格，無法移動者停留。',high:'選擇一名其他玩家：其下個正常回合只能向下移動；不能向下時留在當前房間重新擲骰。'},
 retro:{name:'復古未來主義空間',code:'RETROFUTURE',low:'封禁自己的身份能力，持續至自己接下來的兩個正常回合結束。',high:'封禁一名其他玩家的身份能力，持續至其接下來的兩個正常回合結束。封禁不疊加或延長。'},
 start:{name:'入口',code:'ENTRY',description:'左下角為安全出生點，不放置房間牌，也不觸發效果。'},
 exit:{name:'出口',code:'EXIT',description:'右上角為出口。任何玩家到達即結束遊戲，同一效果同時到達者並列第一。'},
 hidden:{name:'未知空間',code:'UNKNOWN',description:'暗置普通房間牌；只有棋子進入時才翻開。'}
};
const roles=[
 {id:'adventurer',name:'冒險家',color:'#e74439',tagline:'RED / THE ADVENTURER',art:'roles/adventurer.jpg',ability:'每局兩次：在正常移動前，偷偷查看上下左右相鄰最多四格暗牌。每局一次：房間效果結算時，取消該效果對自己的影響。'},
 {id:'prospector',name:'淘金客',color:'#e4b642',tagline:'GOLD / THE PROSPECTOR',art:'roles/prospector.jpg',ability:'每實際移動一格獲得一枚金幣，強制移動也計算。正常回合效果結算後，每回合可花 4 金幣強制其他玩家走一格，或花 8 金幣獲得額外移動，二選一。'},
 {id:'locksmith',name:'鎖匠',color:'#5794d7',tagline:'BLUE / THE LOCKSMITH',art:'roles/locksmith.jpg',ability:'每局最多三次：正常移動後，可鎖住剛離開的普通房間。鎖持續到鎖匠下個正常回合開始；強制移動仍可進入。'},
 {id:'clown',name:'小丑',color:'#73c86b',tagline:'GREEN / THE CLOWN',art:'roles/clown.jpg',ability:'每局最多兩次，可在任意玩家擲骰後、結算前，把點數改為指定的 1 至 6 點。'}
];
let concealed=true,selected=20,turnOrder=[],turnCursor=0,roundNumber=0,active=0,players=[],phase='intro',usedExtra=false,extraAvailable=false,goldUsedThisTurn=false,departure=null,lock=null,winners=[],pendingKind=null,pendingRoll=null,adventurerCancelQueued=false,gamblerUsedThisRoll=false,turnNote='';
let turnStarted=false,drawTimer=null,discardedCards=[],reserveCards=[],drawnKind=null,currentModelKind=null,modelTrigger=null,disposeModel=()=>{},tripoViewerReady;
const cardArt={urban:'cards/urban.jpg',pool:'cards/pool.jpg',retro:'cards/retro.jpg',y2k:'cards/y2k.jpg',cyber:'cards/cyber.jpg'};
const identityBackArt='roles/back.jpg';
const roomKinds=Object.keys(cardArt),roomSlots=layout.flat().map((kind,i)=>roomKinds.includes(kind)?i:-1).filter(i=>i>=0),roundCards=new Map(),revealedRooms=new Set(),galleryCards=new Map(),events=[];
const get=id=>document.getElementById(id),board=get('board'),svgNS='http://www.w3.org/2000/svg';
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const flat=layout.flat(),pawnStart=flat.indexOf('start'),pawnExit=flat.indexOf('exit'),steps={up:[-1,0],down:[1,0],left:[0,-1],right:[0,1]};
const roomCoordinate=i=>(5-Math.floor(i/5))+' 行 '+(i%5+1)+' 列',isOrdinary=i=>i!==pawnStart&&i!==pawnExit;
const center=k=>(k+.5)*(100-4*.79)/5+k*.79;
const pawnTravelMs=330;
board.style.setProperty('--pawn-travel-time',`${pawnTravelMs}ms`);
for(const [kind,art] of Object.entries(cardArt)){
 get('gameMain').style.setProperty(`--room-print-${kind}`,`url("${art}")`);
}
function shuffled(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function freshRoundOrder(previous){let order=shuffled(roles.map((_,i)=>i));if(previous&&order.every((id,i)=>id===previous[i]))[order[0],order[1]]=[order[1],order[0]];return order}
function resetRoomDeck(){
 const extra=shuffled(roomKinds),balanced=roomKinds.flatMap(kind=>[kind,kind,kind,kind]),opening=shuffled([...balanced,...extra.slice(0,3)]);
 roundCards.clear();roomSlots.forEach((slot,i)=>roundCards.set(slot,opening[i]));reserveCards=extra.slice(3);discardedCards=[];revealedRooms.clear();
 for(const card of galleryCards.values())card.dataset.drawn='false';
}
function nameAt(index){const fixed=layout[Math.floor(index/5)][index%5];if(!roomKinds.includes(fixed)||!concealed)return fixed;return revealedRooms.has(index)?roundCards.get(index):'hidden'}
function roomAt(index){return roundCards.get(index)||layout[Math.floor(index/5)][index%5]}
function refreshRoomDeck(emptied){for(const index of emptied){discardedCards.push(roundCards.get(index));if(!reserveCards.length){reserveCards=shuffled(discardedCards);discardedCards=[]}roundCards.set(index,reserveCards.pop());revealedRooms.delete(index);refreshTile(index)}}
function logEvent(message){events.unshift('R'+roundNumber+' · '+message);if(events.length>14)events.length=14;renderEvents()}
function renderEvents(){const box=get('eventLog');if(!box)return;box.replaceChildren(...events.map(text=>{const p=document.createElement('p');p.textContent=text;return p}))}
function createPawn(role,id){
 const piece=document.createElementNS(svgNS,'svg');
 const tag=(parent,name,attributes)=>{
  const node=document.createElementNS(svgNS,name);
  for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
  parent.append(node);
  return node;
 };
 piece.setAttribute('class','board-pawn');
 piece.setAttribute('viewBox','0 0 80 80');
 piece.setAttribute('aria-hidden','true');
 piece.dataset.player=id+1;
 piece.style.setProperty('--pawn-ink',role.color);
 const cut='M17 15H63L70 22V53L62 61H10V22Z';
 const clipId='pawn-art-'+id;
 const clip=tag(tag(piece,'defs',{}),'clipPath',{id:clipId});
 tag(clip,'path',{d:cut});
 tag(piece,'ellipse',{class:'pawn-shadow',cx:40,cy:61,rx:29,ry:5});
 const lift=tag(piece,'g',{class:'pawn-lift'});
 const face=tag(lift,'g',{class:'pawn-face'});
 tag(face,'path',{class:'pawn-stock',d:cut});
 tag(face,'image',{class:'pawn-portrait',x:10,y:15,width:34,height:46,
  preserveAspectRatio:'xMidYMin slice','clip-path':`url(#${clipId})`});
 tag(face,'path',{class:'pawn-seam',d:'M44 16V60'});
 tag(face,'text',{class:'pawn-number',x:56.5,y:39,'dominant-baseline':'central','text-anchor':'middle'}).textContent=String(id+1);
 tag(face,'path',{class:'pawn-edge',d:cut});
 return piece;
}
const pieces=roles.map(createPawn);
function roleCard(id,slot,stack=0){const role=roles[id],button=document.createElement('button');button.type='button';button.className='identity-card';button.style.setProperty('--slot',slot);button.style.setProperty('--stack',stack);button.setAttribute('aria-label',role.name+'身份牌');button.dataset.role=id;button.innerHTML='<span class="card-face back"><img src="'+identityBackArt+'" alt="身份牌背面"></span><span class="card-face front"><img src="'+role.art+'" alt="'+role.name+'身份牌"></span><span class="role-caption"><span class="role-label">'+role.name+'</span><span class="role-code">'+role.id.toUpperCase()+'</span></span>';button.addEventListener('click',()=>openCharacter(id,button));return button}
function resetIntro(){get('gameMain').hidden=true;get('identityIntro').hidden=false;const deck=get('roleDeck');deck.dataset.dealt='false';deck.replaceChildren(...roles.map((_,id)=>roleCard(id,0,id)));get('dealStatus').textContent='';get('dealRoles').hidden=false;get('enterBoard').hidden=true;turnOrder=[]}
function dealIdentities(){turnOrder=freshRoundOrder();const deck=get('roleDeck');deck.dataset.dealt='true';deck.replaceChildren(...turnOrder.map((id,slot)=>{const card=roleCard(id,slot,slot);card.dataset.flipped='true';return card}));get('dealStatus').textContent='本局行動順序 · '+turnOrder.map(id=>roles[id].name).join(' → ');get('dealRoles').hidden=true;get('enterBoard').hidden=false}
function openCharacter(id,trigger){const role=roles[id];trigger?.classList.add('flash');setTimeout(()=>trigger?.classList.remove('flash'),480);get('characterName').textContent=role.name;get('characterOrder').textContent=turnOrder.length?'本局順序 '+(turnOrder.indexOf(id)+1)+' / '+roles.length:'身份檔案';get('characterArt').src=role.art;get('characterArt').alt=role.name+'人物立繪';get('characterAbility').textContent=role.ability;get('characterDialog').showModal()}
function createPlayers(){players=roles.map((role,id)=>({role:id,pos:pawnStart,last:pawnStart,coins:0,peekUsed:0,cancelUsed:0,rerollsUsed:0,locksUsed:0,turns:0,disableUntil:0,stayPending:false,downPending:false,stayThisTurn:false,downThisTurn:false,skipNextHigh:false}));active=turnOrder[0]??0;turnCursor=0;roundNumber=1;phase='normal';usedExtra=false;extraAvailable=false;goldUsedThisTurn=false;departure=null;turnNote='';lock=null;winners=[];pendingKind=null;pendingRoll=null;adventurerCancelQueued=false;gamblerUsedThisRoll=false;turnStarted=false;events.length=0}
function beginGame(){get('identityIntro').hidden=true;get('gameMain').hidden=false;concealed=true;get('previewRooms').checked=false;resetRoomDeck();createPlayers();render();startTurn();logEvent('新局開始，次序：'+turnOrder.map(id=>roles[id].name).join(' → '))}
function mountPawns(){
 pieces.forEach((piece,id)=>{
  // The refined UI maps the two renamed role files before the first render.
  piece.querySelector('.pawn-portrait').setAttribute('href',roles[id].art);
 });
 board.append(...pieces);
}
function stepFrom(i,d){const [dy,dx]=steps[d],r=Math.floor(i/5)+dy,c=i%5+dx;return r<0||r>4||c<0||c>4?i:r*5+c}
function manhattan(a,b){return Math.abs(Math.floor(a/5)-Math.floor(b/5))+Math.abs(a%5-b%5)}
function abilityDisabled(p){return p.turns>0&&p.turns<=p.disableUntil}
function legalDestinations(){if(phase!=='normal'&&phase!=='extra'||winners.length)return [];if(phase==='normal'&&players[active]?.stayThisTurn)return [];const restrict=phase==='normal'&&players[active]?.downThisTurn?'down':'none',from=players[active]?.pos??pawnStart;const dirs=restrict==='down'?['down']:Object.keys(steps);return dirs.map(d=>stepFrom(from,d)).filter(i=>i!==from&&!(lock?.cell===i&&lock.owner!==active))}
function occupancyIndex(){const m=new Map();players.forEach((p,id)=>{if(!m.has(p.pos))m.set(p.pos,[]);m.get(p.pos).push(id)});return m}
function syncMovement(note){
 if(note!==undefined)get('moveNote').textContent=note;
 const legal=legalDestinations(),preview=get('previewRooms').checked,waiting=drawTimer!==null,occupants=occupancyIndex();
 players.forEach((p,id)=>{
  const piece=pieces[id],group=occupants.get(p.pos),slot=group.indexOf(id);
  const columnOffset=group.length===1?0:(slot%2===0?-3.75:3.75);
  const rowOffset=group.length<=2?4.5:(slot<2?-.6:6.6);
  piece.style.left=(center(p.pos%5)+columnOffset)+'%';
  piece.style.top=(center(Math.floor(p.pos/5))+rowOffset)+'%';
  piece.dataset.active=String(id===active&&!winners.length);
 });
 board.querySelectorAll('button').forEach((tile,i)=>{
  const canMove=!preview&&legal.includes(i),locked=lock?.cell===i;
  tile.disabled=!preview&&!canMove;
  tile.classList.toggle('can-move',canMove);
  tile.classList.toggle('occupied',occupants.has(i));
  tile.classList.toggle('locked',locked);
  tile.querySelector('.tile-lock')?.remove();
  if(locked){
   const badge=document.createElement('span');
   badge.className='tile-lock';
   badge.textContent='LOCK';
   tile.append(badge);
  }
 });
 const p=players[active],role=roles[active];get('pawnStatus').textContent=winners.length?'遊戲已結束 · '+winners.map(id=>roles[id].name).join('、')+' 到達出口':role.name+'棋子 · '+roomCoordinate(p?.pos??pawnStart)+' · '+(phase==='normal'?'選擇相鄰一格':phase==='extra'?'額外移動一格':phase==='await-roll'?'等待房間效果結算':phase==='resolved'?'效果已結算':'');
 get('caption').textContent=waiting?'正在翻開房間牌…':preview?'房間預覽 · 點選格子查看房間資訊':phase==='await-roll'?'查看房間並擲骰':'棋子只能移到亮起的相鄰格。';
 get('show').setAttribute('aria-pressed',String(!concealed));get('hide').setAttribute('aria-pressed',String(concealed));get('legend').hidden=concealed;
 get('endTurn').disabled=preview||winners.length>0||phase!=='resolved';
 const canPeek=p&&roles[p.role].id==='adventurer'&&!abilityDisabled(p)&&p.peekUsed<2&&phase==='normal';get('peekAdjacent').disabled=!canPeek;get('peekAdjacent').textContent='冒險家 · 查看相鄰暗牌 '+(p?.peekUsed??0)+'/2';
 get('lockDeparture').disabled=preview||winners.length>0||phase!=='resolved'||!p||roles[p.role].id!=='locksmith'||abilityDisabled(p)||departure===null||!isOrdinary(departure)||!!lock||p.locksUsed>=3;get('lockDeparture').textContent='鎖匠 · 鎖住房間 '+(p?.locksUsed??0)+'/3';
 const others=players.map((_,id)=>id).filter(id=>id!==active),goldTarget=get('goldTarget'),old=goldTarget.value;goldTarget.replaceChildren(...others.map(id=>{const option=document.createElement('option');option.value=String(id);option.textContent=roles[id].name+'（'+roomCoordinate(players[id].pos)+'）';return option}));if(others.includes(Number(old)))goldTarget.value=old;syncGoldDirections();
 const prospector=p&&roles[p.role].id==='prospector'&&!abilityDisabled(p);get('takeExtraMove').disabled=preview||phase!=='resolved'||!extraAvailable||usedExtra||winners.length>0;get('goldForce').disabled=preview||phase!=='resolved'||!prospector||p.coins<4||goldUsedThisTurn||winners.length>0;get('goldExtra').disabled=preview||phase!=='resolved'||!prospector||p.coins<8||goldUsedThisTurn||usedExtra||extraAvailable||winners.length>0;
 get('goldForce').textContent='淘金客 · 花 4 金幣強制移動（'+(p?.coins??0)+'）';get('goldExtra').textContent='淘金客 · 花 8 金幣額外移動（'+(p?.coins??0)+'）';
 get('abilityStatus').textContent=p?role.name+'能力：'+(abilityDisabled(p)?'封禁中 · '+Math.max(0,p.disableUntil-p.turns+1)+' 個正常回合':role.ability.split('。')[0]+'。'):'等待身份牌';
 updatePlayerSummary();updateOrderStrip();
}
function updatePlayerSummary(){const root=get('playerSummary');root.replaceChildren(...players.map((p,id)=>{const box=document.createElement('div');box.className='player-chip';box.dataset.active=String(id===active);box.style.setProperty('--role',roles[id].color);const title=document.createElement('strong');title.textContent=roles[id].name+' · '+(id===active?'行動中':'待命');const detail=document.createElement('span');detail.textContent=roomCoordinate(p.pos)+(roles[id].id==='prospector'?' · '+p.coins+' 金':'')+(abilityDisabled(p)?' · 能力封禁':'')+(lock?.owner===id?' · 持有房鎖':'');box.append(title,detail);return box}))}
function syncGoldDirections(){const target=players[Number(get('goldTarget').value)],select=get('goldDir');if(!target)return;const previous=select.value,dirs=Object.keys(steps).filter(dir=>stepFrom(target.pos,dir)!==target.pos);select.replaceChildren(...dirs.map(dir=>{const option=document.createElement('option');option.value=dir;option.textContent={up:'上',down:'下',left:'左',right:'右'}[dir];return option}));select.value=dirs.includes(previous)?previous:dirs[0]}
function updateOrderStrip(){const strip=get('turnOrder');strip.replaceChildren(...turnOrder.map((id,slot)=>{const chip=document.createElement('div');chip.className='turn-chip';chip.dataset.active=String(!winners.length&&id===active);chip.style.setProperty('--role',roles[id].color);chip.textContent=(slot+1)+' · '+roles[id].name;const small=document.createElement('i');small.textContent=slot===turnCursor?'NOW':'UP NEXT';chip.append(small);return chip}));get('roundLabel').textContent=roundNumber?'第 '+roundNumber+' 輪 · 每輪重新洗出行動順序':'等待身份牌翻開';get('sideTurn').textContent=winners.length?'終局已揭曉':roles[active].name+'行動 · '+roomCoordinate(players[active]?.pos??pawnStart)}
function movePieces(targets){
 turnStarted=true;const before=players.map(p=>p.pos);
 players.forEach((p,id)=>{if(targets.has(id)){const dest=targets.get(id),distance=manhattan(p.pos,dest);p.pos=dest;if(distance&&roles[p.role].id==='prospector'&&!abilityDisabled(p))p.coins+=distance}});
 winners=players.map((p,id)=>p.pos===pawnExit?id:-1).filter(id=>id!==-1);
 const emptied=[...new Set(before)].filter(i=>isOrdinary(i)&&!players.some(p=>p.pos===i));refreshRoomDeck(emptied);return emptied;
}
function refreshMessage(emptied){return emptied.length?' 無人停留的 '+emptied.map(roomCoordinate).join('、')+' 已棄置並補入暗牌。':''}
function normalStep(i){
 if(!legalDestinations().includes(i))return;
 const isNormal=phase==='normal',from=players[active].pos;if(isNormal)departure=from;phase='moving';pendingKind=null;pendingRoll=null;
 const emptied=movePieces(new Map([[active,i]]));select(i);
 if(winners.length){phase='finished';syncMovement('到達出口，遊戲立即結束。');finishGame(winners);return}
 if(isOrdinary(i)){pendingKind=roundCards.get(i);phase='await-roll';revealOnArrival(i,true);syncMovement((isNormal?'正常移動完成。':'額外移動完成。')+' 擲骰後揭曉房間結果。'+refreshMessage(emptied))}
 else{phase='resolved';syncMovement((i===pawnStart?'到達安全入口，不觸發房間效果。':'抵達出口。')+refreshMessage(emptied))}
}
function currentCellRoll(){const here=players[active].pos;if(!isOrdinary(here)){phase='resolved';pendingKind=null;syncMovement('留在安全入口，不擲骰。');return}pendingKind=roomAt(here);phase='await-roll';revealOnArrival(here,false);syncMovement('無法正常移動：留在當前房間重新擲骰並結算。')}
function startTurn(){
 if(winners.length)return;turnNote='';const p=players[active];p.turns++;phase='normal';usedExtra=false;extraAvailable=false;goldUsedThisTurn=false;departure=null;turnNote='';pendingKind=null;pendingRoll=null;adventurerCancelQueued=false;gamblerUsedThisRoll=false;
 if(lock?.owner===active){logEvent('鎖匠下個正常回合開始，解除 '+roomCoordinate(lock.cell)+' 的鎖。');lock=null}
 if(p.stayPending){p.stayPending=false;p.stayThisTurn=true;p.downThisTurn=false;currentCellRoll();return}
 if(p.downPending){p.downPending=false;p.downThisTurn=true;p.stayThisTurn=false;if(!legalDestinations().length){currentCellRoll();return}}
 else{p.downThisTurn=false;p.stayThisTurn=false}
 if(!legalDestinations().length){currentCellRoll();return}
 syncMovement('輪到'+roles[active].name+'：選擇亮起的相鄰格移動。');
}
function finishTurn(){if(phase!=='resolved'||winners.length)return;const p=players[active];p.last=p.pos;p.stayThisTurn=false;p.downThisTurn=false;if(turnCursor<turnOrder.length-1){turnCursor++}else{const previous=turnOrder;turnOrder=freshRoundOrder(previous);turnCursor=0;roundNumber++}active=turnOrder[turnCursor];startTurn()}
function startExtraMove(source){if(phase!=='resolved'||usedExtra||winners.length||!extraAvailable)return false;usedExtra=true;extraAvailable=false;phase='extra';pendingKind=null;pendingRoll=null;syncMovement(source+' · 額外移動一格。');if(!legalDestinations().length){phase='resolved';syncMovement('沒有可走的相鄰格，額外移動結束。');return false}return true}
function beginRollAgainAtCurrent(){if(drawTimer!==null)return;currentCellRoll()}
function revealOnArrival(index,afterMove=true){const kind=roundCards.get(index);if(!kind)return;const firstReveal=!revealedRooms.has(index);const openCard=()=>{drawTimer=null;revealedRooms.add(index);refreshTile(index);select(index);drawnKind=kind;get('drawCoordinate').textContent=roomCoordinate(index)+' · '+(firstReveal?'新揭曉房間牌':'已揭曉房間 · 再次結算');get('drawTitle').textContent=rooms[kind].name;get('drawArt').src=cardArt[kind];get('drawArt').alt=rooms[kind].name+'房間卡';for(const [room,card] of galleryCards)card.dataset.drawn=String(room===kind);get('drawDialog').showModal()};if(afterMove&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)drawTimer=setTimeout(openCard,470);else openCard()}
function refreshTile(index){
 const tile=board.children[index];
 if(!tile||tile.tagName!=='BUTTON')return;
 const kind=nameAt(index),room=rooms[kind];
 tile.className='cell '+kind;
 tile.classList.toggle('occupied',players.some(p=>p.pos===index));
 tile.toggleAttribute('data-room-print',Object.hasOwn(cardArt,kind));
 if(Object.hasOwn(cardArt,kind))tile.style.setProperty('--tile-print',`var(--room-print-${kind})`);
 else tile.style.removeProperty('--tile-print');
 tile.setAttribute('aria-label',roomCoordinate(index)+'：'+room.name);
 tile.replaceChildren();
 const words={pool:['POOLROOMS'],urban:['URBAN','LEGEND'],y2k:['Y2K','SPACE'],retro:['RETRO','FUTURE'],cyber:['CYBER','PUNK'],start:['ENTRY'],exit:['EXIT']}[kind];
 if(!words)return;
 const title=document.createElement('strong');
 title.lang='en';
 for(const word of words){
  const line=document.createElement('span');
  line.className='tile-line';
  line.textContent=word;
  title.append(line);
 }
 tile.append(title);
}
function select(i){selected=i;const row=5-Math.floor(i/5),col=1+i%5,kind=nameAt(i),room=rooms[kind];board.querySelectorAll('button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));get('coordinate').textContent='第 '+row+' 行 / 第 '+col+' 列';get('roomtitle').textContent=room.name;get('detail').replaceChildren();const p=document.createElement('p');p.textContent=room.description||'房間牌保持暗置。移動進入後點選翻開的卡牌可查看 3D 模型，並在模型畫面擲骰結算。';get('detail').append(p)}
function render(){get('show').setAttribute('aria-pressed',String(!concealed));get('hide').setAttribute('aria-pressed',String(concealed));board.replaceChildren(...layout.flat().map((_,index)=>{const tile=document.createElement('button');tile.type='button';tile.addEventListener('click',()=>{if(get('previewRooms').checked)select(index);else normalStep(index)});return tile}));layout.flat().forEach((_,index)=>refreshTile(index));mountPawns();get('printnote').textContent=concealed?'對局棋盤 · 入口在左下，出口在右上。':'示例棋盤 · 五種房間的示例排布。';get('legend').innerHTML=Object.keys(rooms).slice(0,5).map(k=>'<span>'+rooms[k].name+'<i>'+layout.flat().filter(x=>x===k).length+'</i></span>').join('');select(selected);syncMovement()}
function setBoardPreview(preview){if(drawTimer!==null){clearTimeout(drawTimer);drawTimer=null;if(isOrdinary(selected))revealedRooms.add(selected)}get('previewRooms').checked=preview;concealed=!preview;render()}
function renderRoomGallery(){for(const kind of roomKinds){const card=document.createElement('article');card.className='room-gallery-card';card.setAttribute('aria-label',rooms[kind].name+'房間卡');const art=document.createElement('img');art.src=cardArt[kind];art.alt='';const label=document.createElement('span');label.lang='en';label.textContent=rooms[kind].code;card.append(art,label);galleryCards.set(kind,card);get('roomCardRow').append(card)}}

// Tripo GLB viewer and per-room dice console.
const roomModels={pool:'models/pool.glb',urban:'models/urban.glb',retro:'models/retro.glb',cyber:'models/cyber.glb',y2k:'models/y2k.glb'},dialog=get('room3d'),stage=get('modelStage'),foot=get('modelFoot');
function modelResource(resource,mime){if(!resource.startsWith('data:'))return{url:new URL(resource,document.baseURI).href,dispose(){}};const encoded=resource.slice(resource.indexOf(',')+1),bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),url=URL.createObjectURL(new Blob([bytes],{type:mime}));return{url,dispose:()=>URL.revokeObjectURL(url)}}
function loadTripoViewer(){if(!tripoViewerReady){const module=modelResource('models/model-viewer.min.js','text/javascript');tripoViewerReady=import(module.url).catch(error=>{tripoViewerReady=undefined;throw error}).finally(module.dispose)}return tripoViewerReady}
function renderTripoRoom(kind,onSettled=()=>{}){
 const source=modelResource(roomModels[kind],'model/gltf-binary');
 const status=document.createElement('p');
 status.className='tripo-message';
 status.setAttribute('role','status');
 status.textContent='正在載入 Tripo 模型…';
 stage.replaceChildren(status);
 const download=document.createElement('a');
 download.href=source.url;
 download.download=kind==='urban'?'urban-legend.glb':kind+'.glb';
 download.textContent='下載 GLB';
 const hint=document.createElement('p');
 hint.textContent='Tripo 導入 · 拖曳旋轉，滾輪或雙指縮放';
 foot.replaceChildren(hint,download);
 const viewer=document.createElement('model-viewer');
 const attributes={alt:rooms[kind].name+'的 Tripo 模型','camera-controls':'',
  'camera-orbit':'-35deg 58deg auto','field-of-view':'30deg','min-camera-orbit':'auto auto 0.01m',
  'environment-image':'neutral','touch-action':'pan-y','interaction-prompt':'none'};
 for(const [name,value] of Object.entries(attributes))viewer.setAttribute(name,value);
 let closed=false;
 const showError=()=>{
  if(closed)return;
  status.textContent='這個瀏覽器無法顯示模型。可用視窗下方連結下載 GLB。';
  stage.replaceChildren(status);
  foot.hidden=false;
  onSettled();
 };
 viewer.addEventListener('load',()=>{
  if(closed)return;
  status.remove();
  frameRoomModel(viewer,kind);
  onSettled();
 },{once:true});
 viewer.addEventListener('error',showError,{once:true});
 loadTripoViewer().then(()=>{
  if(closed)return;
  viewer.setAttribute('src',source.url);
  stage.append(viewer);
 }).catch(showError);
 return()=>{closed=true;source.dispose()};
}
function openRoomModel(kind,trigger){if(!Object.hasOwn(roomModels,kind))return;currentModelKind=kind;modelTrigger=trigger;get('modelTitle').textContent=rooms[kind].name+' / '+rooms[kind].code;dialog.showModal();disposeModel=renderTripoRoom(kind);setupRollConsole(kind)}
dialog.addEventListener('close',()=>{disposeModel();disposeModel=()=>{};stage.replaceChildren();foot.replaceChildren();modelTrigger?.focus();modelTrigger=null;currentModelKind=null});
get('drawScene').onclick=()=>openRoomModel(drawnKind,get('drawScene'));
get('drawDialog').querySelector('form').addEventListener('submit',e=>{if(phase==='await-roll'){e.preventDefault();openRoomModel(pendingKind,get('drawScene'))}});
get('drawDialog').addEventListener('cancel',e=>{if(phase==='await-roll')e.preventDefault()});
function setupRollConsole(kind){const inCurrentGame=phase==='await-roll'&&pendingKind===kind;get('roomRollConsole').hidden=false;get('rollDice').hidden=false;get('rollDice').disabled=!inCurrentGame;get('diceResult').textContent=inCurrentGame?'擲骰後揭曉 '+rooms[kind].name+' 的規則':'只在當前翻開的房間卡中擲骰';get('roomRuleReveal').hidden=true;get('roomTargetControls').hidden=true;get('gamblerControls').hidden=true;get('adventurerControls').hidden=true;get('executeEffect').hidden=true;get('returnBoard').hidden=true;pendingRoll=null;adventurerCancelQueued=false;gamblerUsedThisRoll=false;if(inCurrentGame&&players[active].skipNextHigh){players[active].skipNextHigh=false;pendingRoll=6;get('rollDice').hidden=true;showRollResult(6,true)}}
const dieSides=[
 {normal:[0,0,1],across:[1,0,0],down:[0,1,0],pips:[4]},
 {normal:[0,-1,0],across:[1,0,0],down:[0,0,1],pips:[0,8]},
 {normal:[1,0,0],across:[0,0,-1],down:[0,1,0],pips:[0,4,8]},
 {normal:[-1,0,0],across:[0,0,1],down:[0,1,0],pips:[0,2,6,8]},
 {normal:[0,1,0],across:[1,0,0],down:[0,0,-1],pips:[0,2,4,6,8]},
 {normal:[0,0,-1],across:[-1,0,0],down:[0,1,0],pips:[0,2,3,5,6,8]}
];
const dieAngles=[[0,0],[270,0],[0,270],[0,90],[90,0],[0,180]];
const dieCanvas=get('diceCube'),dieContext=dieCanvas.getContext('2d'),dieWidth=136,dieHeight=120;
const dieDensity=Math.min(3,Math.max(2,Math.ceil(window.devicePixelRatio||1)));
dieCanvas.width=dieWidth*dieDensity;dieCanvas.height=dieHeight*dieDensity;
dieContext?.scale(dieDensity,dieDensity);
function dieRotation(axis,angle){
 const rad=angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
 if(axis==='x')return([x,y,z])=>[x,y*c-z*s,y*s+z*c];
 if(axis==='y')return([x,y,z])=>[x*c+z*s,y,-x*s+z*c];
 return([x,y,z])=>[x*c-y*s,x*s+y*c,z];
}
function renderDie([pitch,yaw,twist=0],dx=0,dy=0){
 const ctx=dieContext;
 if(!ctx)return;
 const rotations=[dieRotation('y',yaw),dieRotation('x',pitch),dieRotation('z',twist),dieRotation('y',-32),dieRotation('x',-27)];
 const rotate=point=>rotations.reduce((v,rotation)=>rotation(v),point);
 const project=point=>{const [x,y,z]=rotate(point),scale=25*7/(7-z);return[dieWidth/2+dx+x*scale,dieHeight/2+dy+y*scale]};
 const outline=points=>{ctx.beginPath();ctx.moveTo(...points[0]);for(const point of points.slice(1))ctx.lineTo(...point);ctx.closePath()};
 ctx.clearRect(0,0,dieWidth,dieHeight);
 dieSides.forEach(({normal,across,down,pips},i)=>{
  const [nx,ny,nz]=rotate(normal);
  if(nz*7<=1)return;
  const surface=(u,v)=>project(normal.map((n,axis)=>n+u*across[axis]+v*down[axis]));
  const corners=[surface(-1,-1),surface(1,-1),surface(1,1),surface(-1,1)];
  const shade=.64+.36*Math.max(0,-.46*nx-.72*ny+.52*nz);
  const tint=light=>'rgb('+[252,232,199].map(c=>Math.min(255,Math.round(c*light))).join(',')+')';
  const gradient=ctx.createLinearGradient(0,16+dy,0,107+dy);
  gradient.addColorStop(0,tint(shade+.08));gradient.addColorStop(1,tint(shade-.04));
  outline(corners);ctx.fillStyle=gradient;ctx.fill();
  ctx.strokeStyle='#4b382aba';ctx.lineWidth=.85;ctx.stroke();
  for(const pip of pips){
   const u=(pip%3-1)*.53,v=(Math.floor(pip/3)-1)*.53,r=i===0?.16:.135;
   const dot=Array.from({length:20},(_,j)=>{const a=j*Math.PI/10;return surface(u+r*Math.cos(a),v+r*Math.sin(a))});
   outline(dot);ctx.fillStyle=i===0?'#882d26':'#1d1814';ctx.fill();
  }
 });
}
let diceValue=1;
function setDieValue(value){diceValue=value;renderDie(dieAngles[value-1])}
setDieValue(diceValue);
async function animateDie(value){
 const old=dieAngles[diceValue-1],next=dieAngles[value-1];
 if(dieContext&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const spin=next.map((angle,axis)=>360+(angle-old[axis]+360)%360);
  await new Promise(resolve=>{
   let started;
   function step(now){
    started??=now;
    const t=Math.min(1,(now-started)/1250),turn=1-(1-t)**2.3;
    if(t===1){resolve();return}
    const bounce=t<.62?13*Math.sin(Math.PI*t/.62):5*Math.sin(Math.PI*(t-.62)/.38);
    renderDie([old[0]+spin[0]*turn,old[1]+spin[1]*turn,360*turn],10*Math.sin(2*Math.PI*t)*(1-t),-bounce);
    requestAnimationFrame(step);
   }
   requestAnimationFrame(step);
  });
 }
 setDieValue(value);
}
function effectText(kind,value){const high=value>3;return(high?rooms[kind].high:rooms[kind].low)}
function needsTarget(kind,value){return value>3&&['urban','cyber','retro'].includes(kind)}
function affectsCurrent(kind,value){if(value>3)return ['pool','y2k'].includes(kind);return ['pool','y2k','urban','cyber','retro'].includes(kind)}
function showRollResult(value,free=false){pendingRoll=value;const high=value>3;get('diceResult').textContent=(free?'池核狀態免擲骰 · ':'骰子落定 · ')+value+' 點 · '+(high?'HIGH / 高點':'LOW / 低點');const box=get('roomRuleReveal'),heading=document.createElement('h3'),band=document.createElement('p'),copy=document.createElement('p');heading.textContent=rooms[currentModelKind].name+' · '+(high?'HIGH RESULT':'LOW RESULT');band.className='dice-band';band.textContent=high?'04—06 / 高點效果':'01—03 / 低點效果';copy.textContent=effectText(currentModelKind,value);box.replaceChildren(heading,band,copy);box.hidden=false;
 const targetNeeded=needsTarget(currentModelKind,value),targetBox=get('roomTargetControls'),target=get('roomTarget'),others=players.map((_,id)=>id).filter(id=>id!==active),old=target.value;target.replaceChildren(...others.map(id=>{const option=document.createElement('option');option.value=String(id);option.textContent=roles[id].name+' · '+roomCoordinate(players[id].pos);return option}));if(others.includes(Number(old)))target.value=old;targetBox.hidden=!targetNeeded;
 const clown=players.findIndex(p=>roles[p.role].id==='clown'&&!abilityDisabled(p)&&p.rerollsUsed<2);get('gamblerControls').hidden=gamblerUsedThisRoll||clown<0;get('gamblerUses').textContent=clown>=0?'小丑剩餘 '+(2-players[clown].rerollsUsed)+' 次':'本局改骰機會已用完';
 const p=players[active],canCancel=roles[p.role].id==='adventurer'&&!abilityDisabled(p)&&p.cancelUsed<1&&affectsCurrent(currentModelKind,value);get('adventurerControls').hidden=!canCancel;get('cancelEffect').setAttribute('aria-pressed',String(adventurerCancelQueued));get('cancelEffect').textContent=adventurerCancelQueued?'已選擇：免受此效果 · 再點取消選擇':'冒險家：取消本次效果對自己生效';get('cancelStatus').textContent=canCancel?'每局一次 · 其他玩家仍照常受影響':'';
 get('executeEffect').hidden=false;get('executeEffect').disabled=targetNeeded&&!others.length;get('executeEffect').textContent='結算 '+(high?'高點':'低點')+' 房間效果';get('returnBoard').hidden=true;
}
get('rollDice').onclick=async()=>{if(get('rollDice').disabled||phase!=='await-roll'||!currentModelKind)return;get('rollDice').disabled=true;get('diceResult').textContent='骰子翻滾中…';const value=1+Math.floor(Math.random()*6);await animateDie(value);showRollResult(value);get('rollDice').disabled=false};
get('changeDice').onclick=async()=>{if(pendingRoll===null||gamblerUsedThisRoll)return;const clown=players.findIndex(p=>roles[p.role].id==='clown'&&!abilityDisabled(p)&&p.rerollsUsed<2);if(clown<0)return;players[clown].rerollsUsed++;gamblerUsedThisRoll=true;const value=Number(get('gamblerValue').value);get('changeDice').disabled=true;await animateDie(value);showRollResult(value);logEvent('小丑改骰：'+roles[clown].name+' 將點數改為 '+value+'。');syncMovement();get('changeDice').disabled=false};
get('cancelEffect').onclick=()=>{adventurerCancelQueued=!adventurerCancelQueued;get('cancelEffect').setAttribute('aria-pressed',String(adventurerCancelQueued));get('cancelEffect').textContent=adventurerCancelQueued?'已選擇：免受此效果 · 再點取消選擇':'冒險家：取消本次效果對自己生效'};
function resolveRoomEffect(){if(phase!=='await-roll'||pendingRoll===null||!currentModelKind)return;const kind=currentModelKind,value=pendingRoll,high=value>3,target=Number(get('roomTarget').value),targets=new Map(),p=players[active],immune=adventurerCancelQueued&&roles[p.role].id==='adventurer'&&!abilityDisabled(p);
 if(immune){p.cancelUsed++;adventurerCancelQueued=false;logEvent('冒險家取消了 '+rooms[kind].name+' 對自己的效果。')}
 const push=(id,d)=>targets.set(id,stepFrom(players[id].pos,d));
 if(kind==='pool'){
  if(high){if(!immune)p.skipNextHigh=true;logEvent(immune?'池核高點效果被取消。':'池核高點：'+roles[active].name+' 獲得下次免擲骰高點狀態。')}
  else{players.forEach((_,id)=>{if(!(immune&&id===active))push(id,'down')});logEvent('池核低點：所有棋子向下強制移動。')}
 }
 if(kind==='y2k'){
  if(high){if(!immune&&!usedExtra&&!extraAvailable){extraAvailable=true;turnNote='獲得一次額外移動';logEvent('Y2K 高點：'+roles[active].name+' 獲得一次額外移動。')}else logEvent(immune?'Y2K 高點效果被冒險家取消。':'Y2K 高點：額外移動已用過。')}
  else{if(!immune)targets.set(active,p.last);logEvent(immune?'Y2K 回退效果被冒險家取消。':'Y2K 低點：'+roles[active].name+' 強制回到上個正常回合結束格。')}
 }
 if(kind==='urban'){
  if(high){players[target].stayPending=true;logEvent('怪談高點：'+roles[target].name+' 下個正常回合留在房間重擲。')}
  else{players.forEach((_,id)=>{if(!(immune&&id===active))push(id,'left')});logEvent('怪談低點：所有棋子向左強制移動。')}
 }
 if(kind==='cyber'){
  if(high){players[target].downPending=true;logEvent('賽博朋克高點：'+roles[target].name+' 下個正常回合只能向下。')}
  else{if(!immune)push(active,'down');logEvent(immune?'賽博朋克下墜被冒險家取消。':'賽博朋克低點：自己向下強制移動。')}
 }
 if(kind==='retro'){
  const affected=high?target:active,affectedPlayer=players[affected];if(high||!immune){if(!abilityDisabled(affectedPlayer))affectedPlayer.disableUntil=affectedPlayer.turns+2;logEvent('復古未來：'+roles[affected].name+' 的身份能力封禁兩個正常回合。')}else logEvent('復古未來封禁被冒險家取消。')
 }
 const emptied=targets.size?movePieces(targets):[];if(winners.length){phase='finished';get('roomRuleReveal').insertAdjacentHTML('beforeend','<p><b>強制移動觸及出口，遊戲立即結束。</b></p>');get('executeEffect').hidden=true;get('returnBoard').hidden=false;syncMovement('強制移動到達出口，遊戲立即結束。');finishGame(winners);return}
 phase='resolved';pendingKind=null;pendingRoll=null;get('executeEffect').hidden=true;get('returnBoard').hidden=false;get('rollDice').hidden=true;get('gamblerControls').hidden=true;get('adventurerControls').hidden=true;get('roomTargetControls').hidden=true;get('diceResult').textContent='效果已結算 · '+(high?'HIGH':'LOW');if(targets.size)select(players[active].pos);get('roomRuleReveal').insertAdjacentHTML('beforeend','<p><b>結算完成。</b>'+(turnNote?' '+turnNote:'')+'</p>');syncMovement(refreshMessage(emptied));
}
get('executeEffect').onclick=resolveRoomEffect;
get('returnBoard').onclick=()=>{if(dialog.open)dialog.close();if(get('drawDialog').open)get('drawDialog').close();syncMovement()};

// Identity abilities and turn controls.
get('peekAdjacent').onclick=()=>{const p=players[active];if(!p||roles[p.role].id!=='adventurer'||abilityDisabled(p)||p.peekUsed>=2||phase!=='normal')return;p.peekUsed++;const here=p.pos,near=Object.entries(steps).map(([d])=>[d,stepFrom(here,d)]).filter(([,i])=>i!==here&&isOrdinary(i)),box=get('peekCards');box.replaceChildren(...near.map(([d,i])=>{const card=document.createElement('div');card.className='peek-card';const dir=document.createElement('b');dir.textContent=d.toUpperCase()+' · '+roomCoordinate(i);const name=document.createElement('span');name.textContent=rooms[roundCards.get(i)].name;card.append(dir,name);return card}));if(!near.length){const empty=document.createElement('p');empty.textContent='相鄰格沒有普通房間牌';box.replaceChildren(empty)}get('peekDialog').showModal();logEvent('冒險家查看了周圍最多四間房，暗牌仍保持原樣。');syncMovement('冒險家私下查看相鄰暗牌。')};
get('lockDeparture').onclick=()=>{const p=players[active];if(!p||roles[p.role].id!=='locksmith'||abilityDisabled(p)||p.locksUsed>=3||departure===null||!isOrdinary(departure)||lock||phase!=='resolved')return;lock={cell:departure,owner:active};p.locksUsed++;logEvent('鎖匠鎖住 '+roomCoordinate(departure)+'，持續至下個鎖匠正常回合開始。');syncMovement('已鎖住剛離開的房間 '+roomCoordinate(departure)+'。')};
get('goldForce').onclick=()=>{const p=players[active];if(!p||roles[p.role].id!=='prospector'||abilityDisabled(p)||p.coins<4||goldUsedThisTurn||phase!=='resolved')return;const target=Number(get('goldTarget').value),dir=get('goldDir').value;if(!Number.isInteger(target)||target===active)return;p.coins-=4;goldUsedThisTurn=true;const emptied=movePieces(new Map([[target,stepFrom(players[target].pos,dir)]]));logEvent('淘金客花 4 金幣，強制 '+roles[target].name+' 向'+dir+'移動一格。');if(winners.length){phase='finished';syncMovement('淘金客強制移動觸及出口。');finishGame(winners);return}syncMovement('淘金客強制移動完成，不揭曉目的地房間。'+refreshMessage(emptied))};
get('takeExtraMove').onclick=()=>startExtraMove('房間效果');
get('goldExtra').onclick=()=>{const p=players[active];if(!p||roles[p.role].id!=='prospector'||abilityDisabled(p)||p.coins<8||goldUsedThisTurn||usedExtra||extraAvailable||phase!=='resolved')return;p.coins-=8;goldUsedThisTurn=true;extraAvailable=true;startExtraMove('淘金客花 8 金幣')};
get('goldTarget').onchange=syncGoldDirections;get('endTurn').onclick=finishTurn;
get('resetPawn').onclick=()=>{cancelDraw();if(dialog.open)dialog.close();if(get('characterDialog').open)get('characterDialog').close();if(get('winnerDialog').open)get('winnerDialog').close();resetIntro()};
get('playAgain').onclick=()=>{get('winnerDialog').close();resetIntro()};
get('show').onclick=()=>setBoardPreview(true);get('hide').onclick=()=>setBoardPreview(false);get('print').onclick=()=>window.print();get('previewRooms').onchange=()=>setBoardPreview(get('previewRooms').checked);
function finishGame(ids){phase='finished';winners=ids;const order=[...new Set([...ids,...players.map((_,id)=>id).filter(id=>!ids.includes(id)).sort((a,b)=>score(players[b].pos)-score(players[a].pos))])];const rankById=new Map();order.forEach((id,index)=>{const previous=order[index-1],tied=index>0&&!ids.includes(id)&&!ids.includes(previous)&&score(players[id].pos)===score(players[previous].pos);rankById.set(id,ids.includes(id)?1:tied?rankById.get(previous):index+1)});if(dialog.open)dialog.close();if(get('drawDialog').open)get('drawDialog').close();const first=ids[0],role=roles[first];get('winnerArt').src=role.art;get('winnerArt').alt=role.name+'身份牌';get('winnerIdentity').textContent=role.tagline;get('winnerTitle').textContent=ids.length>1?'DRAW / WINNERS':'WINNER';get('winnerSub').textContent=ids.length>1?ids.map(id=>roles[id].name).join(' / ')+' 同時抵達出口':role.name+'率先抵達出口';const list=get('finalRanking');list.replaceChildren(...order.map((id,rank)=>{const li=document.createElement('li'),place=document.createElement('b'),name=document.createElement('span'),points=document.createElement('small');place.textContent=String(rankById.get(id)).padStart(2,'0');name.textContent=roles[id].name+(ids.includes(id)?' · WINNER':'');points.textContent=ids.includes(id)?'EXIT':score(players[id].pos)+' 分';li.append(place,name,points);return li}));get('winnerDialog').showModal();syncMovement('結算完成。'+role.name+'獲勝。');logEvent(role.name+'率先抵達出口，遊戲結束。')}
function score(pos){return(5-Math.floor(pos/5))+(pos%5+1)}
function cancelDraw(){clearTimeout(drawTimer);drawTimer=null;if(get('drawDialog')?.open)get('drawDialog').close()}
function renderDrawCards(){renderRoomGallery();for(const [kind,card] of galleryCards)card.dataset.drawn='false'}
get('dealRoles').onclick=dealIdentities;get('enterBoard').onclick=beginGame;
renderDrawCards();resetIntro();
