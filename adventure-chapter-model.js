import {partyIds,finishPartyStrike,reconcilePartyRound} from './adventure-travel-party.js';
import {shoreEnemies} from './data/baisha-enemies.js';
import {PAINTED_ISLAND} from './adventure-island-pilot.js';
import {islandMapPoint} from './data/island-map-space.js';
import {ZONES,zoneById} from './data/adventure-zones.js';
import {enemyStats,playerStats,restoreBattleFood,MAX_HERO_LEVEL} from './adventure-expedition-model.js';
import {drinks,drinkCount,setDrinkCount,drinkRecovery} from './adventure-baisha-drinks.js';
import {fogErrands} from './data/baisha-fog-errands.js';

export const BRIDGE_END=islandMapPoint(1490,PAINTED_ISLAND?28:54), BRIDGE_RETURN=islandMapPoint(1403,75);
export const QUESTS=[
 ['bud','榕樹下的名牌','通梁榕根路','reading',[]],
 ['sand','蟹腳印和小船','通梁潮灘','math',[]],
 ['stone','會回音的路石','石岔口','echo',['bud']],
 ['sail','借風回港','風旗坡','spelling',['sand']],
 ['shell','找回珍珠歌','後寮貝棚','tone',['sail']],
 ['whale','讓夢走回家','夢灣凹地','tone',['stone']],
 ['watch','守住安全線','瞭望岸','flags',['whale']],
 ['port','為末班船留燈','後寮候船棚','single',['sail']],
 ['deep','幻潮裡的回信','白沙會合步道','guide',['shell','watch','port']]
].map(([id,name,place,mode,requires])=>({id,name,place,request:fogErrands[id].ask(shoreEnemies[id].name),mode,requires,ending:fogErrands[id].end}));
export const STARS=[[25,78],[38,65],[48,54],[55,46]];
export const POS={bud:[34,36],sand:[70,65],stone:[24,24],sail:[79,51],shell:[88,37],whale:[34,16],watch:[47,15],port:[69,26],deep:[56,11]};
export const freshChapter=()=>({version:1,phase:'friends',island:'xiyu',stars:0,quests:{},seals:{},mail:{stage:'new',letters:0,partner:false},battle:null});
export const allFriends=state=>ZONES.every(({id})=>state.expedition?.cards?.[id]?.wins>0);
// The regular chapter remains intact while the teacher plays a second journey.
export function openingForTrial(state,grant){
 const past=state.chapter;
 if(grant!=='baisha-v1:journey'||!allFriends(state)||past?.report)return null;
 const wonDuel=['promise','star','clear'].includes(past?.phase);
 if(past?.openingRun){
   const run=past.openingRun;
   if(wonDuel&&run.phase==='friends'&&!run.battle&&!run.report)return {...past,openingRun:{...run,phase:'promise'}};
   return null;
 }
 const original=cleanChapter(past);
 const run={...freshChapter(),phase:wonDuel?'promise':'friends',mail:{...original.mail}};
 return {...(past||original),seals:{...past?.seals,...original.seals},openingRun:run};
}
export function currentChapter(root,journey){
 return journey&&root?.openingRun?root.openingRun:root;
}
export function withChapterProgress(root,progress,journey){
 if(!journey||!root?.openingRun){
  const next={...progress};
  if(root?.baishaDrinks)next.baishaDrinks=root.baishaDrinks;
  if(root?.openingRun){next.openingRun={...root.openingRun,mail:progress.mail};next.seals={...root.seals,...progress.seals};}
  return next;
 }
 // The postman's friendship and the gallery belong to the same child in both journeys.
 return {...root,openingRun:progress,mail:progress.mail,seals:{...root.seals,...progress.seals}};
}
export function bridgeEntered(before,after){
 const near=p=>Math.hypot(p.x-BRIDGE_END.x,p.y-BRIDGE_END.y)<62;
 return !near(before)&&near(after)&&(after.x-before.x)*.94-(after.y-before.y)*.34>0;
}
export function questOffer(c,id){
 const q=QUESTS.find(x=>x.id===id);
 return !!q&&c.phase==='clear'&&!c.quests[id]&&q.requires.every(k=>c.quests[k]==='done');
}
export function openRoads(c){
 if(c.phase!=='clear')return [];
 return QUESTS.filter(q=>!q.requires.length||c.quests[q.id]).map(q=>q.id);
}
export function chapterEvent(c,type,id){
 if(type==='accept'&&c.phase==='promise'){c.phase='star';return true;}
 if(type==='cross'&&['star','clear'].includes(c.phase)&&c.island==='xiyu'){c.island='baisha';return true;}
 if(type==='return'&&c.island==='baisha'){c.island='xiyu';return true;}
 if(type==='light'&&c.island==='baisha'&&c.phase==='star'&&id===c.stars+1&&id<=3){c.stars=id;return true;}
 if(type==='quest'&&c.island==='xiyu'&&questOffer(c,id)&&Object.values(c.quests).filter(s=>s!=='done').length<2){c.quests[id]='active';return true;}
 if(type==='deliver'&&c.island==='baisha'&&c.quests[id]==='item'){c.quests[id]='done';return true;}
 return false;
}
export function nextFogHint(c){
 const underway=QUESTS.filter(q=>['active','item'].includes(c.quests[q.id]));
 if(underway.length)return '你接了委託，現在去白沙的'+underway.map(q=>q.place).join('或')+'就可以繼續。';
 const next=QUESTS.filter(q=>questOffer(c,q.id)).slice(0,2);
 if(next.length)return '下一步回西嶼，到'+next.map(q=>zoneById(q.id).name+'找'+zoneById(q.id).boss).join('，或到')+'。點守護者就能接任務。';
 return '白沙的霧都散了，大家已經平安回家。';
}
export function mailbox(c,action){
 const m=c.mail;
 if(action==='accept'&&m.stage==='new')m.stage='search';
 else if(['leaf','mud'].includes(action)&&m.stage==='search'){
   const bit=action==='leaf'?1:2;if(m.letters&bit)return false;m.letters|=bit;
 }else if(action==='post'&&m.stage==='search'&&m.letters===3)m.stage='sent';
 else if(action==='recruit'&&m.stage==='sent'){m.stage='friend';m.partner=true;}
 else if(action==='toggle'&&m.stage==='friend')m.partner=!m.partner;
 else return false;
 return true;
}
export function prepareSkill(state,b){
 if(b.balanceVersion===2)return false;
 const role=state.companions.active,lv=state.expedition.level;
 if(b.id!=='sand'||b.skillUsed||b.skillReady)return false;
 if(role==='fox'&&lv>=6&&b.goodDefenses>0&&b.turn==='attack')b.skillReady='fox';
 else if(role==='bear'&&lv>=4&&b.goodAttacks>0&&b.turn==='defend')b.skillReady='bear';
 else return false;return true;
}
export function beginChallenge(state,c,id){
 if(c.battle)return c.battle.id===id;
 const valid=id==='empress'?c.island==='xiyu'&&c.phase==='friends'&&allFriends(state):
   c.island==='baisha'&&(id==='fog'?c.phase==='star'&&c.stars===3:c.quests[id]==='active');
 if(!valid||id!=='empress'&&!Object.prototype.hasOwnProperty.call(shoreEnemies,id))return false;
 const hero=playerStats(state.expedition.level),foe=enemyStats(zoneById('bridge'),true);
 c.battle={id,roundId:crypto.randomUUID(),hp:id==='empress'?foe.hp:shoreEnemies[id].hp,
   heroHP:hero.hp,goodAttacks:0,goodDefenses:0,skillReady:'',skillUsed:false,shield:0,turn:'attack',transformed:false,question:null};
 if(id!=='empress')c.battle.balanceVersion=2;
 return true;
}
export function eatChapterFood(state,id,cooked,save,journey=false){
 const root=state.chapter,chapter=currentChapter(root,journey),battle=chapter?.battle;
 if(!battle||battle.turn!=='attack')return 'defend';
 const previousLife=state.life,life=structuredClone(previousLife);
 const maxHP=playerStats(state.expedition.level).hp;
 const isDrink=cooked&&Object.hasOwn(drinks,id);
 if(isDrink&&!drinkCount(root,id))return 'empty';
 const hp=isDrink?drinkRecovery(life,id,battle.heroHP,maxHP):restoreBattleFood(life,id,cooked,battle.heroHP,maxHP);
 if(hp===null)return battle.heroHP>=maxHP&&life.nutrition.energy>=100?'full':'empty';
 const next={...battle,heroHP:hp,turn:'defend',question:null};
 delete next.support;
 // Save the portion, healing and spent turn together. A rejected save can be retried.
 state.chapter=withChapterProgress(root,{...chapter,battle:next},journey);
 if(isDrink)state.chapter=setDrinkCount(state.chapter,id,drinkCount(root,id)-1);
 state.life=life;
 try{if(save())return 'used';}catch{}
 state.chapter=root;state.life=previousLife;return 'save-failed';
}
export {eatChapterFood as eatEmpressFood};
export function answerChallenge(state,c,correct,members=[]){
 const b=c.battle;if(!b?.question)return null;reconcilePartyRound(b,members,'turn');
 const shore=b.balanceVersion===2?shoreEnemies[b.id]:null;
 if(!shore&&!correct&&!['empress','fog'].includes(b.id)){b.question.retried=true;return 'retry';}
 const first=correct&&!b.question.retried;
 b.question=null;
 const hero=playerStats(state.expedition.level),foe=enemyStats(zoneById('bridge'),true);
 if(b.turn==='attack'){
   if(shore){
     if(correct)b.hp-=Math.max(1,hero.attack-shore.defense);
   }else if(b.id==='sand'&&correct){
     if(first)b.goodAttacks++;
     let amount=Math.min(20,Math.max(16,hero.attack-3));
     if(first&&b.skillReady==='fox'){amount+=12;b.skillUsed=true;b.skillReady='';}
     if(first&&b.goodAttacks===3&&c.mail.partner)amount+=9;
     b.hp-=amount;
   }else if(correct)b.hp-=b.id==='empress'?Math.max(1,hero.attack-foe.defense+(b.transformed?2:0)):1;
   const another=finishPartyStrike(b,members);
   if(b.id==='empress'&&!b.transformed&&b.hp<=Math.ceil(foe.hp*.3)){
     b.hp=Math.max(1,b.hp);b.transformed=true;b.turn=another?'attack':'defend';return 'transform';
   }
   if(b.hp<=0){
     if(b.id==='empress')c.phase='promise';
     else{if(b.id==='fog')c.phase='clear';else c.quests[b.id]='item';(c.seals??={})[b.id]=true;}
     c.battle=null;return 'won';
   }
   b.turn=another?'attack':'defend';
 }else{
   if(shore){
     const power=Math.max(1,shore.attack-hero.defense);
     b.heroHP-=correct?Math.ceil(power/4):power;
   }else{
     if(first)b.goodDefenses++;
     if(b.id==='sand'&&first&&b.skillReady==='bear'){b.shield=2;b.skillUsed=true;b.skillReady='';}
     const power=b.id==='sand'?Math.max(1,12-hero.defense-(first&&b.shield>0?6:0)):b.id==='empress'?Math.max(1,Math.ceil(foe.attack*(b.transformed?1.15:1))-hero.defense):1;
     if(b.shield>0)b.shield--;
     b.heroHP-=correct?(['empress','sand'].includes(b.id)?Math.max(1,Math.ceil(power/4)):0):power;
   }
   if(b.heroHP<=0){c.battle=null;return 'lost';}
   b.turn='attack';
 }
 return correct?'hit':'miss';
}
function reportStats(snap){
 if(!snap||!['level','hp','xp','energy','stars'].every(k=>Number.isSafeInteger(snap[k])&&snap[k]>=0)||snap.level<1||snap.level>MAX_HERO_LEVEL)return null;
 if(!['hp','attack','defense'].every(k=>Number.isSafeInteger(snap.stats?.[k])&&snap.stats[k]>=0))return null;
 return {level:snap.level,hp:snap.hp,xp:snap.xp,energy:snap.energy,stars:snap.stars,stats:{hp:snap.stats.hp,attack:snap.stats.attack,defense:snap.stats.defense}};
}
export function cleanChapter(raw){
 const c=freshChapter();if(raw?.version!==1)return c;
 if(['friends','promise','star','clear'].includes(raw.phase))c.phase=raw.phase;
 if(['star','clear'].includes(c.phase)){
   if(raw.reachedShore===true)c.reachedShore=true;
   if(raw.island==='baisha')c.island='baisha';
   if(Number.isInteger(raw.stars))c.stars=Math.min(3,Math.max(0,raw.stars));
 }
 for(const q of QUESTS)if(c.phase==='clear'&&['active','item','done'].includes(raw.quests?.[q.id]))c.quests[q.id]=raw.quests[q.id];
 // Completed legacy missions are entitled to exactly the same single display piece.
 if(c.phase==='clear')c.seals.fog=true;
 for(const q of QUESTS)if(['item','done'].includes(c.quests[q.id]))c.seals[q.id]=true;
 const report=raw.report;
 if(report&&typeof report.roundId==='string'&&report.roundId.length<=80&&typeof report.won==='boolean'&&(report.id==='empress'||Object.prototype.hasOwnProperty.call(shoreEnemies,report.id))){
  const before=reportStats(report.snapshot),after=reportStats(report.after)||before;
  if(before)c.report={roundId:report.roundId,id:report.id,won:report.won,snapshot:before,after,remainingHP:Math.min(after.stats.hp,Math.max(0,Number.isSafeInteger(report.remainingHP)?report.remainingHP:after.hp))};
 }
 if(c.report?.won&&report.repeatRelic===true)c.report.repeatRelic=true;
 if(['search','sent','friend'].includes(raw.mail?.stage))c.mail={stage:raw.mail.stage,letters:Number.isInteger(raw.mail.letters)?raw.mail.letters&3:0,partner:raw.mail.stage==='friend'&&raw.mail.partner===true};
 const b=raw.battle;
 if(b&&typeof b.roundId==='string'&&b.roundId.length<=80&&Number.isSafeInteger(b.hp)&&b.hp>0&&b.hp<2000&&Number.isSafeInteger(b.heroHP)&&b.heroHP>0&&b.heroHP<1000&&['attack','defend'].includes(b.turn)&&
   (b.id==='empress'&&c.phase==='friends'||b.id==='fog'&&c.phase==='star'&&c.stars===3||c.quests[b.id]==='active')){
   c.battle={id:b.id,roundId:b.roundId,hp:b.hp,heroHP:b.heroHP,turn:b.turn,transformed:b.transformed===true,question:null};
   if(b.balanceVersion===2&&Object.prototype.hasOwnProperty.call(shoreEnemies,b.id))c.battle.balanceVersion=2;
   if(b.turn==='attack'&&partyIds(b.support).length)c.battle.support=partyIds(b.support);
   for(const k of ['goodAttacks','goodDefenses','shield'])c.battle[k]=Number.isSafeInteger(b[k])?Math.max(0,Math.min(1000,b[k])):0;
   c.battle.skillReady=['fox','bear'].includes(b.skillReady)?b.skillReady:'';c.battle.skillUsed=b.skillUsed===true;
   const q=b.question;if(q&&typeof q.prompt==='string'&&q.prompt.length<=240&&Array.isArray(q.choices)&&q.choices.length<=12&&q.choices.every(x=>typeof x==='string'&&x.length<=48)&&q.choices.includes(q.answer)){
     c.battle.question={prompt:q.prompt,choices:q.choices.slice(),answer:q.answer,audio:typeof q.audio==='string'&&q.audio.length<200?q.audio:'',guide:q.guide===true,retried:q.retried===true};
     if(Array.isArray(q.keys))c.battle.question.keys=q.keys.filter(k=>typeof k==='string'&&/^[ㄅ-ㄩ]$/.test(k)).slice(0,20);
     if(typeof q.word==='string')c.battle.question.word=q.word.slice(0,30);
     if(typeof q.hint==='string')c.battle.question.hint=q.hint.slice(0,130);
   }
 }
 return c;
}
