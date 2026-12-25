// The story trial never writes its data into the existing cloud chapter.
// Only the teacher build imports this module. Entitlements and cards still
// come from the signed-in game; a local save cannot grant trial access.
import {freshChapter,cleanChapter,QUESTS} from './adventure-chapter-model.js';
import {postRoute} from './data/baisha-mail-story.js';
import {shoreEnemies} from './data/baisha-enemies.js';
export const issue='post1';
export const slotName=owner=>owner?'zhuyin.baisha.mail.'+issue+':'+owner:null;
// A completed keepsake survives a story restart on this browser. No new
// equipment, points or friend entitlements are added to the server save.
function extras(raw){
 const keeps=raw.keeps?.earned===true;
 const paths=['intro','ending','watchLens',...postRoute.flatMap(k=>['meet-'+k,'item-'+k,'end-'+k])];
 return {keeps:{earned:keeps,worn:keeps&&!!raw.keeps.worn,placed:keeps&&!!raw.keeps.placed},
  steps:Object.fromEntries(paths.filter(k=>Number.isInteger(raw.steps?.[k])&&raw.steps[k]>=0&&raw.steps[k]<32).map(k=>[k,raw.steps[k]])),
  bow:Array.isArray(raw.bow)?raw.bow.filter(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=900)).slice(0,200):[]};
}
export function freshMail(){
 return {...freshChapter(),...extras({}),lamps:[],held:null,films:[],met:[],pending:null,ended:false,bridgeReady:false,letterIntro:false};
}
export function unlocked(c,id){
 if(id==='fog')return ['star','clear'].includes(c.phase);
 const q=QUESTS.find(q=>q.id===id);
 return c.phase==='clear'&&!!q&&q.requires.every(k=>c.quests[k]==='done');
}
export function alignRun(c){
 if(c.phase==='clear'){
   c.stars=3;c.seals.fog=true;
   for(const q of QUESTS)if(unlocked(c,q.id))c.quests[q.id]??='active';
 }
 return c;
}
export const stageFor=(c,id)=>!unlocked(c,id)?'locked':c.battle?.id===id?'battle':
 id==='fog'?(c.phase==='clear'?'done':c.bridgeReady?'active':'bridge'):c.quests[id];
export function borrow(c,id){
 if(id==='fog'&&c.phase==='promise'){c.phase='star';c.stars=0;}
 if(!unlocked(c,id)||c.battle)return false;
 if(!c.lamps.includes(id))c.lamps.push(id);
 c.held=id;
 return true;
}
export function markDelivered(c,id){
 if(stageFor(c,id)!=='item')return false;
 c.quests[id]='done';c.pending={id,step:'deliver'};alignRun(c);return true;
}
export function restoreMail(raw){
 if(raw?.version!==1||!raw.mail||!raw.quests)return freshMail();
 const c=cleanChapter({...raw,battle:null});
 const ids=xs=>Array.isArray(xs)?postRoute.filter(id=>xs.includes(id)):[];
 c.bridgeReady=raw.bridgeReady===true;
 c.letterIntro=raw.letterIntro===true;
 c.lamps=ids(raw.lamps).filter(id=>unlocked(c,id));
 c.held=c.lamps.includes(raw.held)?raw.held:null;
 c.met=ids(raw.met);Object.assign(c,extras(raw));
 c.films=Array.from({length:52},(_,i)=>i).filter(i=>Array.isArray(raw.films)&&raw.films.includes(i));
 c.ended=c.quests.deep==='done'&&raw.ended===true;
 c.mail.partner=c.ended&&raw.mail.partner===true;
 c.pending=null;
 if(raw.pending&&postRoute.includes(raw.pending.id)&&['seal','deliver'].includes(raw.pending.step)){
   const id=raw.pending.id,expected=raw.pending.step==='seal'&&id!=='fog'?'item':'done';
   if(stageFor(c,id)===expected)c.pending={id,step:raw.pending.step};
 }
 const b=raw.battle;
 if(b&&postRoute.includes(b.id)&&b.balanceVersion===2&&Number.isSafeInteger(b.hp)&&b.hp>0){
   // Clean ordinary battle fields without truncating an enchanted opponent.
   const max=shoreEnemies[b.id].hp;
   const checked=cleanChapter({...raw,battle:{...b,hp:Math.min(b.hp,max),question:null}}).battle;
   if(checked&&unlocked(c,b.id)){
     if(c.held!==b.id&&b.lampMax===b.hp&&b.hp>max){checked.hp=b.hp;checked.lampMax=b.hp;}
     c.battle=checked;
   }
 }
 if(c.report?.id==='empress')delete c.report;
 if(c.report)c.report.wrong=raw.report.wrong===true;
 if(raw.baishaDrinks)c.baishaDrinks=Object.fromEntries(['cactus','kumquat'].map(k=>[k,Math.min(9999,Math.max(0,Number(raw.baishaDrinks[k])|0))]));
 return alignRun(c);
}
export function createMailTrial(api,storage,slot){
 let s=null,local=false;
 function reset(){
  const source=api.state();
  const chapter=freshMail();
  if(source.chapter?.baishaDrinks)chapter.baishaDrinks=structuredClone(source.chapter.baishaDrinks);
  s={...source,expedition:{...source.expedition},life:structuredClone(source.life),chapter};
 }
 function save(){
  const {chapter,life,stars,expedition}=s;
  // No text of questions, handwriting, names or credentials in this slot.
  const c=chapter.battle?{...chapter,battle:{...chapter.battle,question:null}}:chapter;
  try{
   if(slot&&storage) {
    storage.setItem(slot,JSON.stringify({chapter:c,stars,hp:expedition.hp,
     nutrition:life.nutrition,harvest:life.harvest,fish:life.fish}));
    local=true;return true;
   }
  }catch{}
  if(local){api.toast('儲存空間不足，這一步還沒存好。請稍後重試。');return false;}
  if(!s.notified){api.toast('這台裝置無法儲存，進度只保留到關閉分頁。');s.notified=true;}
  return true;
 }
 function state(){
   if(!s){
    reset();
    try{
     const raw=slot&&storage&&JSON.parse(storage.getItem(slot));
     if(raw?.chapter){
      s.chapter=restoreMail(raw.chapter);
      if(Number.isSafeInteger(raw.stars)&&raw.stars>=0)s.stars=raw.stars;
      if(Number.isSafeInteger(raw.hp)&&raw.hp>=0)s.expedition.hp=raw.hp;
      if(raw.nutrition?.meals&&Number.isFinite(raw.nutrition.energy))s.life.nutrition=raw.nutrition;
      for(const key of ['harvest','fish'])if(raw[key]&&typeof raw[key]==='object')s.life[key]=raw[key];
      local=true;
     }
    }catch{reset();}
   }
   const src=api.state();
   for(const k of ['outfit','wand','companions'])s[k]=src[k];
   for(const k of ['level','xp','cards'])s.expedition[k]=src.expedition[k];
   return s;
 }
 return {...api,state,save,changed:()=>{},restart(){const old=state();reset();s.chapter.keeps={...old.chapter.keeps};if(save())return true;s=old;return false;}};
}
