export const lessons=[
 ['single','👂','聽音辨識','聽一聽，找注音','index.html'],
 ['spelling','🧩','拼音工坊','拼出聽到的音','index.html'],
 ['tone','🎭','聲調小劇場','選出每個字的聲調','tone.html'],
 ['reading','🎙️','朗讀小舞台','大聲讀給我聽','reading.html'],
 ['arithmetic','🧮','加減玩','一起算一算','arithmetic.html'],
 ['hanzi','🌳','國字森林','認國字，練寫字','hanzi.html']
].map(([id,icon,name,hint,page])=>({id,icon,name,hint,page}));
export const entrances={
 single:'[data-mode="single"]',spelling:'[data-mode="spelling"]',tone:'#tone-entry',
 reading:'#reading-entry',arithmetic:'#arithmetic-island-entry',hanzi:'#hanzi-island-entry',island:'#forest-entry'
};
export function nextLesson(done,available=()=>true) {
 return lessons.find(s=>!done.includes(s.id)&&available(s.id))?.id||'island';
}
export function firstMove({id,index,locked,initial,final,selected={},audioReady,failed}){
 if(index!==0)return;
 if(locked)return 'next';
 if(!audioReady)return failed?'replay':null;
 if(id==='single')return 'option';
 if(selected.initial!==initial)return 'initial';
 if(selected.final!==final)return 'final';
 return 'check-spelling';
}
export function destination(id){
 const inline=!id||id==='single'||id==='spelling';
 const url=new URL(inline?'index.html':'new-player.html',location.href);
 url.searchParams.set('class','main');url.searchParams.set('v','20261219-inline1');
 if(!inline){url.searchParams.set('lesson',id);url.searchParams.set('demo','1');}
 if(inline&&id)url.searchParams.set('guideFocus',id);
 return url.href;
}
function practiceStars(result){
 if(result.stage==='tone'){
  if(result.total!==10)return 0;
  if(result.correct===10)return result.advanced?3:2;
  if(result.correct>=5)return result.advanced?2:1;
  return result.advanced&&result.correct>=3?1:0;
 }
 return Number.isSafeInteger(result.stars)&&result.stars>0?result.stars:0;
}
export function createTrial(store,tab,owner){
 // Only a single server-approved profile has this feature. Nothing is stored under a school ID.
 const scope='chidong.inline-guide.v1.',key=scope+'run';
 let id=store.getItem(key);
 if(!id||!/^[-a-z0-9]{1,64}$/.test(id)){
  id=crypto.randomUUID();store.setItem(key,id);
 }
 const prefix=scope+id+'.';
 const current=()=>owner()&&store.getItem(key)===id;
 function isolated(storage){
  const keys=()=>Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(k=>k?.startsWith(prefix));
  return {
   get length(){return keys().length;},
   key(i){return keys()[i]?.slice(prefix.length)??null;},
   getItem(k){return current()?storage.getItem(prefix+k):null;},
   setItem(k,v){if(!current())return;storage.setItem(prefix+k,String(v));},
   removeItem(k){if(current())storage.removeItem(prefix+k);},
   clear(){if(current())for(const k of keys())storage.removeItem(k);}
  };
 }
 const disk=isolated(store),session=isolated(tab);
 function claimed(){return lessons.filter(x=>disk.getItem('done.'+x.id)==='yes').map(x=>x.id);}
 function earned(){
  let total=claimed().length;
  for(let i=0,n=disk.length;i<n;i++){
   const k=disk.key(i);if(k?.startsWith('round.'))total+=Number(disk.getItem(k))||0;
  }
  return total;
 }
 return {current,disk,session,claimed,earned,credit(result){
  if(!current()||!lessons.some(l=>l.id===result.stage)||!result.round)return 0;
  const slot='round.'+result.stage+'.'+result.round;
  if(disk.getItem(slot)!==null)return 0;
  const stars=practiceStars(result);
  if(stars)disk.setItem(slot,stars);
  return stars;
 },earn(stage){
  if(!current()||!lessons.some(x=>x.id===stage)||claimed().includes(stage))return false;
  disk.setItem('done.'+stage,'yes');return true;
 },reset(){
  if(!current())return false;
  disk.clear();session.clear();store.setItem(key,crypto.randomUUID());
  return true;
 }};
}
