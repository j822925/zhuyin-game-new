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
export function destination(id,base=location.href){
 const inline=!id||id==='single'||id==='spelling';
 const url=new URL(inline?'index.html':'new-player.html',base);
 url.searchParams.set('class','main');url.searchParams.set('v','20261221-entry1');
 if(!inline){url.searchParams.set('lesson',id);url.searchParams.set('demo','1');}
 if(inline&&id)url.searchParams.set('guideFocus',id);
 return url.href;
}
// Persist accomplishments on this device, but keep *running* the guide an
// explicit choice. A normal launch, even on a shared tablet, stays live.
export function guideReturn(base=location.href){
 const url=new URL(destination(undefined,base));
 url.searchParams.set('resumeGuide','1');
 return url.href;
}
export function guideRequested(trial,params,farm){
 if(params.get('source')==='homescreen')return false;
 return params.get('startGuide')==='1'||(trial.session.getItem('guiding')==='1'&&
  (params.get('resumeGuide')==='1'||!!farm));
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
// Spoken descriptions match the regular first-attempt rules. The numbers
// awarded come from the round result, never from the instructions.
export function coinLesson({stage,advanced,mode}){
 switch(stage){
  case 'single':return '聽音辨識，答對七題有一枚，全對有兩枚。';
  case 'spelling':return '拼音工坊，答對五題有一枚，全對有三枚。';
  case 'reading':return '朗讀小舞台，讀對三題有一枚，全對有三枚。';
  case 'tone':return advanced?'這一輪聲調，答對三題有一枚，五題有兩枚，全對有三枚。':'這一輪聲調，答對五題有一枚，全對有兩枚。';
  case 'hanzi':
   if(mode==='name-writing')return '姓名全部寫對，有三枚。';
   return mode==='writing'?'寫對三題有一枚，全對有三枚。':'國字森林，拼音全對有三枚。';
  case 'arithmetic':return '加減玩，全部算對有兩枚。';
 }
 return '';
}
export function coinMessage(result,{stars,bonus,firstPractice}){
 const amount=['零','一','兩','三','四'];
 const total=stars+bonus;
 if(!total)return '';
 if(!stars)return '第一次完成，送你一枚新手星幣！'+coinLesson(result);
 const how=firstPractice?coinLesson(result):'';
 const intro=bonus?'第一次過關，多送一枚新手星幣，一共'+amount[total]+'枚！':'';
 return '你賺了'+amount[stars]+'枚練習星幣！'+intro+how+
  (firstPractice&&result.stage==='single'?'存起來，可以去島上買家具喔！':'');
}
// Only trust the signed-in response. The URL selects a destination, never a save.
export function guideAccess(profile,seat,classId,params){
 if(classId!=='main'||params.getAll('class').length>1||params.has('farmLesson')||
    params.has('dailyMode')||params.get('from')==='daily'||!seat||profile?.seat!==seat||profile.error)return null;
 // v1 has exactly one owner, the original pilot. Nobody else reads its keys.
 if(profile.newPlayerPreview===true)return {space:'legacy',first:true};
 const guide=profile.newPlayerGuide;
 if(guide?.version!==2||typeof guide.space!=='string'||!/^[a-f0-9]{32}$/.test(guide.space))return null;
 return {space:guide.space,first:guide.first===true};
}
export function createTrial(store,tab,owner,space='legacy'){
 if(space!=='legacy'&&!/^[a-f0-9]{32}$/.test(space))throw Error('invalid_guide_space');
 const scope=space==='legacy'?'chidong.inline-guide.v1.':'chidong.inline-guide.v2.'+space+'.';
 const key=scope+'run';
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
 // The island already includes the earnings present when its save was
 // written. Add only later credits, preserving purchases and other gains.
 function balance(){
  if(!current())return 0;
  const received=earned();
  let save;
  try{save=JSON.parse(disk.getItem('island'));}catch{}
  if(!save||!Number.isFinite(save.stars))return received;
  return save.stars+Math.max(0,received-(Number(save.guideAwarded)||0));
 }
 function credit(result){
  if(!current()||!lessons.some(l=>l.id===result.stage)||!result.round)return 0;
  const slot='round.'+result.stage+'.'+result.round;
  if(disk.getItem(slot)!==null)return 0;
  const stars=practiceStars(result);
  disk.setItem(slot,stars);
  return stars;
 }
 function earn(stage){
  if(!current()||!lessons.some(x=>x.id===stage)||claimed().includes(stage))return false;
  disk.setItem('done.'+stage,'yes');return true;
 }
 function settle(result){
  if(!current()||!lessons.some(x=>x.id===result?.stage)||!result.round)return null;
  if(disk.getItem('round.'+result.stage+'.'+result.round)!==null)return null;
  const stars=credit(result),bonus=Number(earn(result.stage));
  const seen='intro-paid.'+result.stage;
  const firstPractice=stars>0&&disk.getItem(seen)!=='yes';
  if(firstPractice)disk.setItem(seen,'yes');
  return {stars,bonus,firstPractice,total:stars+bonus,balance:balance()};
 }
 return {current,disk,session,claimed,earned,credit,earn,balance,settle,reset(){
  if(!current())return false;
  disk.clear();session.clear();store.setItem(key,crypto.randomUUID());
  return true;
 }};
}
