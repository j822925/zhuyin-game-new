import {approvedWords,questionsFor,studentAccess} from './adventure-learning-access.js';
import {createCatalog,normalizeConfig,optionsFor,poolFor,shuffle,spellingParts} from './core.js';
import {tileChoices} from './practice-pools.js?v=20261220-health1';
import {weeklyExample} from './adventure-word-context.js';
import {teacherToneDeck,toneTargetLabel} from './adventure-tone-question.js';
import {islandMathQuestions} from './adventure-arithmetic-scope.js';
import {createQuestionLoader} from './adventure-question-loader.js';

const catalog=createQuestionLoader('data/syllables.json?v=20261212-retakes1',createCatalog);
export const battleModes=['single','spelling','tone','reading','writing','name','weekly','math'];
// Defer one third of name draws. Other modes keep their shuffled order, and
// a class with only name writing available can still practice it.
export function battleModeOrder(rng=Math.random){
 const order=shuffle(battleModes,rng);
 if(rng()<1/3){
  order.splice(order.indexOf('name'),1);
  order.push('name');
 }
 return order;
}
export function mixedSource(access=studentAccess(),rng=Math.random){
 const cache=new Map(),prepared=new Map(),pick=items=>items[Math.floor(rng()*items.length)];
 function derive(key,prepare){
  if(!prepared.has(key))prepared.set(key,prepare());
  return prepared.get(key);
 }
 async function read(route,signal){
  if(signal.aborted||!access.current())throw Error('請重新進入挑戰。');
  const entry=cache.get(route);
  const age=entry?Date.now()-entry.time:Infinity;
  if(age>=0&&age<60000)return entry.data;
  const data=await access.read(route,signal);
  // A timed-out fetch can finish after the retry. Never let its old scope
  // overwrite the fresh one, or reuse a question from another student.
  if(signal.aborted||!access.current())throw Error('請重新進入挑戰。');
  if(entry)prepared.clear();
  cache.set(route,{time:Date.now(),data});return data;
 }
 async function settings(signal){
  const scope=await read('config',signal);
  return derive('config',()=>normalizeConfig(scope));
 }
 async function question(mode,signal){
  if(mode==='single'||mode==='spelling'){
   const config=await settings(signal);
   if(mode==='spelling'&&!config.spellingApproved)return;
   const rows=mode==='single'?[]:await catalog();
   if(signal.aborted||!access.current())throw Error('請重新進入挑戰。');
   const pool=derive(mode,()=>poolFor(mode,config,rows).filter(q=>!q.reviewRequired));
   const q=pick(pool);if(!q)return;
   if(mode==='single')return {mode,prompt:'聽一聽，選出注音',audio:q.audio,choices:optionsFor(q,pool,4,rng).map(x=>x.label),answer:q.label};
   const parts=spellingParts(q);return {mode,prompt:'聽一聽，拼出注音',audio:q.audio,parts:tileChoices(q,pool,rng),initial:parts.initial,final:parts.final};
  }
  if(mode==='tone'){
   const {deck:[q]}=await teacherToneDeck(1,rng);
   return {mode,prompt:toneTargetLabel(q)+'是第幾聲？',audio:q.audio,label:q.label,targetIndex:q.targetIndex,choices:['一聲','ˊ','ˇ','ˋ','˙'],answer:['一聲','ˊ','ˇ','ˋ','˙'][q.tone-1]};
  }
  if(mode==='math'){
   const [item]=islandMathQuestions(await read('arithmetic/island-scope',signal),rng);
   return item&&{mode,...item};
  }
  if(mode==='weekly'){
   const cards=(await read('hanzi/weekly-set',signal)).cards||[];
   if(!cards.length)return;
   const bank=await read('hanzi/bootstrap',signal),config=await settings(signal);
   const taught=derive('reading',()=>approvedWords('reading',bank,config));
   const eligible=derive('weekly',()=>cards.map(c=>weeklyExample(c,taught)).filter(Boolean));
   const q=pick(eligible);
   if(q)return {...q,mode};
   return;
  }
  if(mode==='name'){
   const status=await read('hanzi/copy/bootstrap',signal);
   if(!status.nameReady)return;
   const groups=(await read('hanzi/copy/classroom-choices',signal)).groups||[];
   const q=pick(groups.flatMap(g=>g.items).filter(i=>i.canWrite&&i.reading&&/^name:\d+$/.test(i.id)));
   if(q)return {mode,character:q.character,prompt:q.reading};
   return;
  }
  const config=mode==='reading'?await settings(signal):undefined;
  const bank=await read('hanzi/bootstrap',signal);
  const pool=derive(mode,()=>approvedWords(mode,bank,config));
  const q=pick(questionsFor(mode,bank,config,pool));if(q)return {...q,mode};
 }
 return {current:access.current,async next(signal,preferHanzi=false){
  const order=battleModeOrder(rng);
  // On the first guided island challenge use an already taught character
  // when available. Keep the same pool checks and fall back to normal play.
  const modes=preferHanzi?['reading','writing',...order.filter(m=>m!=='reading'&&m!=='writing')]:order;
  for(const mode of modes){
   if(signal.aborted||!access.current())throw Error('請重新進入挑戰。');
   let q;
   try{q=await question(mode,signal);}
   catch(error){
    // One temporarily unreachable school subject must not strand a battle.
    // Only use the existing listening pool under the active class configuration.
    // Never substitute a default demo question or hide a cancelled/expired session.
    if(signal.aborted||!access.current()||!error?.temporaryBank||mode==='single')throw error;
    q=await question('single',signal);
    if(!q)throw error;
   }
   if(signal.aborted||!access.current())throw Error('請重新進入挑戰。');
   if(q)return q;
  }
  throw Error('目前沒有開放的題目，請回學習廣場查看。');
 }};
}
