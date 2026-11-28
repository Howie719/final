// Keep game state language-independent; localize only presentation text and accessible labels.
let uiLanguage='zh';try{uiLanguage=localStorage.getItem('thresholds.language')==='en'?'en':'zh'}catch{}
const englishCopy={
'拖曳標題列查看地圖':'Drag the title bar to view the map','視窗回到中央':'Center this window',
'閾限之間':'Between Thresholds',
'洗牌決定這一局的行動順序。翻牌後，點選身份牌查看能力。':'Shuffle to set the turn order. Select a revealed identity to view its abilities.',
'本局行動順序 · ':'Turn order · ', '本局順序 ':'Turn order ',
'洗牌並翻開身份牌':'Shuffle & reveal identities','按此順序進入棋盤 ↗':'Enter the board ↗',
'重新開始':'New game','探索地圖':'Explore the map','行動順序':'Turn order','歷史記錄':'History','當前玩家':'Current player','身份技能':'Abilities','當前狀態':'Status',
'選擇亮起的相鄰格，進入房間。':'Choose a highlighted adjacent space to enter a room.',
'結束當前對局並重新抽取身份？':'End this game and draw new identities?',
'窺視 · 移動前查看相鄰暗牌，每局 2 次。':'Scout · Before moving, inspect adjacent hidden rooms. Twice per game.',
'避險 · 房間結算前免受一次效果，每局 1 次。':'Evade · Ignore a room effect on yourself before it resolves. Once per game.',
'封鎖 · 移動後鎖住剛離開的房間，每局 3 次。':'Lock · After moving, lock the room you just left. Three times per game.',
'鎖在你的下個回合開始時解除，強制移動仍可通過。':'The lock expires at the start of your next turn. Forced movement can pass through.',
'淘金 · 每實際移動一格獲得 1 金幣。':'Collect · Gain 1 coin per space actually moved.',
'每回合可選一次：4 金幣移動其他玩家，或 8 金幣額外移動。':'Once per turn: spend 4 coins to move another player, or 8 coins for an extra move.',
'改骰 · 擲骰後、結算前，可把任意玩家的點數改為指定的 1 至 6 點。':'Fix the die · After any player rolls and before the effect resolves, change the result to any value from 1 to 6.',
'每局可改骰 2 次，每次結果最多改 1 次。':'Twice per game. Each result can only be changed once.',
'每局兩次：在正常移動前，偷偷查看上下左右相鄰最多四格暗牌。每局一次：房間效果結算時，取消該效果對自己的影響。':'Twice per game, before your normal move, secretly inspect up to four orthogonally adjacent hidden rooms. Once per game, cancel a room effect on yourself before it resolves.',
'每實際移動一格獲得一枚金幣，強制移動也計算。正常回合效果結算後，每回合可花 4 金幣強制其他玩家走一格，或花 8 金幣獲得額外移動，二選一。':'Gain 1 coin per space actually moved, including forced movement. After resolving a room, once per turn choose either to spend 4 coins to force another player to move one space, or 8 coins to gain an extra move.',
'每局最多三次：正常移動後，可鎖住剛離開的普通房間。鎖持續到鎖匠下個正常回合開始；強制移動仍可進入。':'Up to three times per game, after a normal move, lock the ordinary room you just left. The lock lasts until your next normal turn begins. Forced movement can still enter.',
'每局最多兩次，可在任意玩家擲骰後、結算前，把點數改為指定的 1 至 6 點。':'Up to twice per game, after any player rolls and before the effect resolves, change the result to any chosen value from 1 to 6.',
'所有玩家向下強制移動一格，無法移動者停留。':'Force all players one space down. Players who cannot move stay in place.',
'你下一次進入普通房間時免擲骰，直接觸發該房間高點效果，然後消耗此狀態。再次獲得時刷新狀態。':'The next time you resolve an ordinary room, skip the roll and apply its high result. Then consume this status. Gaining it again refreshes it.',
'強制回到上一個正常回合結束時所在格；若已在該格則停留。首輪以入口為準。':'Return to the space where your previous normal turn ended. If already there, stay. On your first turn, return to the entrance.',
'獲得一次當輪額外移動；當輪已經獲得過則不再獲得。':'Gain one extra move this turn. You cannot gain another extra move during the same turn.',
'所有玩家向左強制移動一格，無法移動者停留。':'Force all players one space left. Players who cannot move stay in place.',
'選擇一名其他玩家：其下個正常回合不能移動，留在屆時房間重新擲骰結算。':'Choose another player. On their next normal turn they stay in their room and roll again to resolve it.',
'自己向下強制移動一格，無法移動者停留。':'Move yourself one space down. If you cannot move, stay in place.',
'選擇一名其他玩家：其下個正常回合只能向下移動；不能向下時留在當前房間重新擲骰。':'Choose another player. On their next normal turn they may only move down. If unable to do so, they stay and roll for their current room.',
'封禁自己的身份能力，持續至自己接下來的兩個正常回合結束。':'Disable your abilities until the end of your next two normal turns.',
'封禁一名其他玩家的身份能力，持續至其接下來的兩個正常回合結束。封禁不疊加或延長。':'Disable another player’s abilities until the end of their next two normal turns. This cannot stack or extend an existing disable.',
'池核空間':'Poolrooms','千禧年空間':'Y2K Space','怪談空間':'Urban Legend','賽博朋克空間':'Cyberpunk','復古未來主義空間':'Retrofuture',
'冒險家':'Adventurer','淘金客':'Prospector','鎖匠':'Locksmith','小丑':'Clown',
'能力封禁':'Abilities disabled','鎖住剛離開的房間':'Lock the room you left','查看相鄰暗牌 · ':'Inspect adjacent rooms · ',
'4 金幣 · 移動他人':'4 coins · Move another player','8 金幣 · 額外移動':'8 coins · Extra move','使用額外移動 →':'Use extra move →',
'技能封禁 · 剩餘 ':'Abilities disabled · Turns left: ','下次房間直接觸發 ＞3':'Next room: automatic high result',
'下回合停留':'Stay next turn','本回合停留':'Stay this turn','下回合只能向下':'Next turn: down only','本回合只能向下':'This turn: down only','房鎖生效中':'Room lock active',
'對局結束':'Game over','可使用額外移動，或結束回合。':'Use your extra move, or end your turn.',
'可以結束回合。':'You may end your turn.','擲骰並結算房間效果。':'Resolve the room roll to continue.',
'請選擇相鄰格，進行額外移動。':'Choose an adjacent space for your extra move.','選擇亮起的相鄰格移動。':'Choose a highlighted adjacent space.','選擇有角標的相鄰格。':'Move to an adjacent marked space.',
'結束回合':'End turn','結束回合 →':'End turn →','行動中':'NOW','待命':'Waiting','強制移動目標':'Target player','方向':'Direction',
'ROOM ENCOUNTER / 房間遭遇':'ROOM ENCOUNTER','當前房間 3D 模型':'Current room 3D model','房間現場 / 3D':'ROOM SCENE / 3D',
'拖曳旋轉 · 滾輪或雙指縮放':'Drag to rotate · Scroll or pinch to zoom',
'房間牌揭曉':'ROOM CARD REVEALED','點選骰子搖出房間命運':'Click the die to reveal the room’s fate',
'小丑技能 · 修改本次點數':'Clown ability · Change this result','擲出點數，揭曉房間效果':'Roll to reveal the room effect',
'擲骰子':'Roll the die','擲骰中…':'Rolling…','高點效果 / 4–6':'HIGH RESULT / 4–6','低點效果 / 1–3':'LOW RESULT / 1–3','下一步 →':'Next →','免擲骰 · ':'Automatic · ',
'指定玩家':'Choose a player','改為 ':'Set to ','使用一次改骰':'Use ability','本局改骰機會已用完':'No die changes remaining',
'已選擇：免受此效果 · 再點取消選擇':'Evade selected · Click again to undo',
'冒險家：取消本次效果對自己生效':'Adventurer: ignore this effect on yourself',
'每局一次 · 其他玩家仍照常受影響':'Once per game · Other players are still affected',
'正在載入 Tripo 模型…':'Loading room model…','這個瀏覽器無法顯示模型。可用視窗下方連結下載 GLB。':'This browser could not display the model. You can still roll and resolve the room.',
'的 Tripo 模型':' 3D model','下載 GLB':'Download GLB','身份檔案':'Identity profile','人物立繪':'character artwork','身份牌背面':'Identity card back','身份牌':' identity card',
'關閉 ×':'Close ×','收起 ×':'Close ×','相鄰暗牌':'Adjacent hidden rooms','相鄰格沒有普通房間牌':'No ordinary rooms are adjacent.',
'你只獲得情報；房間牌仍保持背面，進入時才翻開。':'For your eyes only. The rooms remain hidden until a player enters.',
'重新抽身份 · 再來一局':'Draw new identities · Play again',
'新局開始，次序：':'New game. Order: ',
'冒險家查看了周圍最多四間房，暗牌仍保持原樣。':'Adventurer inspected adjacent rooms. The cards remain hidden.',
'小丑使用改骰，將點數改為 ':'Clown changed the die to ',
'冒險家取消了 ':'Adventurer ignored the effect of ',' 對自己的效果。':' on themself.',
'池核高點效果被取消。':'Poolrooms high effect cancelled.','池核高點：':'Poolrooms high: ',' 獲得下次免擲骰高點狀態。':' gains an automatic high result for their next room.',
'池核低點：所有棋子向下強制移動。':'Poolrooms low: all players move down.',
'Y2K 高點：額外移動已用過。':'Y2K high: extra move already used.','Y2K 高點效果被冒險家取消。':'Y2K high effect cancelled by Adventurer.',
'Y2K 回退效果被冒險家取消。':'Y2K return cancelled by Adventurer.','Y2K 高點：':'Y2K high: ',' 獲得一次額外移動。':' gains an extra move.',
'Y2K 低點：':'Y2K low: ',' 強制回到上個正常回合結束格。':' returns to their previous turn’s ending space.',
'怪談高點：':'Urban Legend high: ',' 下個正常回合留在房間重擲。':' must stay and roll in their room next turn.',
'怪談低點：所有棋子向左強制移動。':'Urban Legend low: all players move left.',
'賽博朋克高點：':'Cyberpunk high: ',' 下個正常回合只能向下。':' can only move down next turn.',
'賽博朋克下墜被冒險家取消。':'Cyberpunk fall cancelled by Adventurer.','賽博朋克低點：自己向下強制移動。':'Cyberpunk low: move yourself down.',
'復古未來：':'Retrofuture: ',' 的身份能力封禁兩個正常回合。':' has their abilities disabled for two normal turns.','復古未來封禁被冒險家取消。':'Retrofuture disable cancelled by Adventurer.',
'鎖匠下個正常回合開始，解除 ':'Locksmith’s turn begins. Unlocked: ',' 的鎖。':'.','鎖匠鎖住 ':'Locksmith locked ',
'，持續至下個鎖匠正常回合開始。':', until the start of their next normal turn.',
'淘金客花 4 金幣，強制 ':'Prospector spent 4 coins to move ','移動一格。':' one space.',
' 同時抵達出口':' reached the exit together','率先抵達出口，遊戲結束。':' reached the exit first. Game over.',
'率先抵達出口':' reached the exit first','結算完成。':'Resolved. ','獲勝。':' wins.',
'5 行 5 列房間棋盤':'5 by 5 room board','棋盤':'Board','入口':'Entrance','出口':'Exit','未知空間':'Unknown room','房間卡':'room card',
'避險剩餘 ':'Evades left: ','剩餘 ':'Uses left: ',' 金幣':' coins',' 次':'',' 回合':' turns',' 點':'',' 分':' pts',
' 向':' toward ','：':': ','（':' (','）':')','。':'.',
'上':'Up','下':'Down','左':'Left','右':'Right'
};
const translatedPhrases=Object.keys(englishCopy).sort((a,b)=>b.length-a.length);
function translateUI(value){
 if(uiLanguage!=='en'||!/[\u3400-\u9fff]/.test(value))return value;
 if(Object.hasOwn(englishCopy,value))return englishCopy[value];
 let text=value.replace(/第\s*(\d+)\s*輪/g,'Round $1').replace(/(\d+)\s*行\s*(\d+)\s*列/g,'Row $1 · Col $2');
 // Long phrases take precedence; replacements do not change internal game objects.
 for(const phrase of translatedPhrases)text=text.split(phrase).join(englishCopy[phrase]);
 return text;
}
const languageBar=document.createElement('div');languageBar.className='language-switch';languageBar.setAttribute('role','group');languageBar.dataset.i18nIgnore='true';
languageBar.innerHTML='<button type="button" data-language="zh" lang="zh-Hant">繁體中文</button><button type="button" data-language="en" lang="en">English</button>';
document.querySelector('.intro-inner').prepend(languageBar);
const originalText=new WeakMap(),originalAttributes=new WeakMap();
function localizeText(node){if(node.parentElement?.closest('script,style,[data-i18n-ignore]'))return;const previous=originalText.get(node);const source=previous&&node.nodeValue===previous.output?previous.source:node.nodeValue;const output=translateUI(source);if(node.nodeValue!==output)node.nodeValue=output;originalText.set(node,{source,output});}
function localizeElement(el){if(el.closest('[data-i18n-ignore]'))return;let records=originalAttributes.get(el)||{};for(const attr of ['aria-label','alt','title']){if(!el.hasAttribute(attr))continue;const value=el.getAttribute(attr),prev=records[attr],source=prev&&value===prev.output?prev.source:value,output=translateUI(source);if(value!==output)el.setAttribute(attr,output);records[attr]={source,output}}originalAttributes.set(el,records);}
function localizeTree(root){if(root.nodeType===Node.TEXT_NODE){localizeText(root);return}if(root.nodeType!==Node.ELEMENT_NODE||root.matches('script,style,[data-i18n-ignore]'))return;localizeElement(root);const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);while(walker.nextNode()){const n=walker.currentNode;if(n.nodeType===Node.TEXT_NODE)localizeText(n);else localizeElement(n)}}
const uiObserver=new MutationObserver(records=>{uiObserver.disconnect();for(const record of records){if(record.type==='characterData')localizeText(record.target);else if(record.type==='attributes')localizeElement(record.target);else for(const node of record.addedNodes)localizeTree(node)}observeUI();});
function observeUI(){uiObserver.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','alt','title']});}
function setUILanguage(language){uiLanguage=language==='en'?'en':'zh';try{localStorage.setItem('thresholds.language',uiLanguage)}catch{}uiObserver.disconnect();languageBar.setAttribute('aria-label',uiLanguage==='en'?'Language':'語言');document.documentElement.lang=uiLanguage==='en'?'en':'zh-Hant';document.title=uiLanguage==='en'?'Between Thresholds — ESCAPE':'ESCAPE — 閾限之間';languageBar.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.language===uiLanguage)));localizeTree(document.body);observeUI();}
languageBar.addEventListener('click',event=>{const button=event.target.closest('[data-language]');if(button)setUILanguage(button.dataset.language)});
get('newGameCompact').onclick=()=>{if(confirm(translateUI('結束當前對局並重新抽取身份？')))get('resetPawn').click()};
setUILanguage(uiLanguage);

