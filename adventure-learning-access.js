import {withDeadline} from './game-requests.js?v=20261220-health1';
import {createStudentSession} from './student-session.js';
import {normalizeConfig} from './core.js';
import {splitBopomofo} from './hanzi-bank.js';
import {battleWordPool,markTarget} from './adventure-word-context.js';
import {islandMathQuestions} from './adventure-arithmetic-scope.js';
import {writingWordParts} from './adventure-writing-prompt.js';
export function taughtReading(reading,config){
 if(!config)return false;
 try{
  const {initial,rime}=splitBopomofo(reading),enabled=[...config.symbols,...config.compounds];
  return (!initial||enabled.includes(initial))&&(!rime||enabled.includes(rime));
 }catch{return false;}
}
export function approvedWords(mode,data,config){
  const writing=mode==='writing';
  const ready=writing?new Set(data.writingReadyItemIds||[]):null;
  return battleWordPool(data,mode)
    .filter(q=>!writing||ready.has(q.itemId))
    .filter(q=>mode!=='reading'||config===undefined||taughtReading(q.bopomofo,config));
}
export function questionsFor(mode,data,config,approved){
  if(mode==='name'){
    const group=(data.groups||[]).flatMap(g=>g.items).filter(i=>/^name:\d+$/.test(i.id));
    return group.length&&group.every(i=>i.canWrite&&i.reading)?group.map(i=>({character:i.character,prompt:i.reading})):[];
  }
  if(mode==='math')return islandMathQuestions(data);
  const writing=mode==='writing';
  const pool=approved??approvedWords(mode,data,config);
  if(!pool.length)return [];
  const deck=pool.slice();
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  return Array.from({length:3},(_,i)=>{const q=deck[i%deck.length];
    const prompt=writing?writingWordParts(q).join(''):markTarget(q.word,q.targetIndex);
    const similar=writing?[...new Set(data.catalog.items.filter(item=>item?.character&&item.character!==q.character&&item.strokeCount===q.strokeCount).map(item=>item.character))].slice(0,6):[];
    return {...q,similar,prompt};
  });
}

export function studentAccess(){
  const forest=globalThis.ForestStudent;
  if(!forest?.seat||!forest.classId)throw Error('請先回學習廣場登入，再來挑戰。');
  const suffix=forest.classId==='main'?'':':class:'+forest.classId;
  let storage;try{storage=globalThis.sessionStorage;}catch{}
  const auth=createStudentSession({storage,key:'zhuyin.student-session.v1:'+new URL('.',location.href).pathname+':live'+suffix});
  const initial=auth.read();
  function current(){const s=auth.read();return !!initial&&s?.seat===forest.seat&&s.token===initial.token&&globalThis.ForestStudent===forest;}
  async function read(route,signal){
    if(!current())throw Error('請先重新登入。');
    const config=route==='config',url=new URL(config?'api':route,'https://zhuyin-api.j822925.workers.dev/');
    if(config){url.searchParams.set('api','config');url.searchParams.set('class',forest.classId);}
    const unavailable=()=>Object.assign(Error('題目暫時讀不到，請稍後再試。'),{temporaryBank:!config});
    try{
      // Leave time for a single authorised listening question within the 14s turn.
      const data=await withDeadline(async requestSignal=>{
        const response=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error',signal:requestSignal,...(config?{}:{method:'POST',headers:{Authorization:'Bearer '+initial.token,'Content-Type':'application/json'},body:JSON.stringify({classId:forest.classId})})});
        if(!current()||response.status===401)throw Error('請先重新登入。');
        if(response.status===403)return {};
        if(response.status>=500)throw unavailable();
        if(!response.ok)throw Error('題目暫時讀不到，請稍後再試。');
        const value=await response.json();
        if(!value||typeof value!=='object'||Array.isArray(value))throw unavailable();
        if(value.error)throw Error('題目暫時讀不到，請稍後再試。');
        return value;
      },6000,signal);
      if(!current())throw Error('請先重新登入。');
      return config?{symbols:data.symbols,compounds:data.compounds,spellingApproved:data.spellingApproved}:data;
    }catch(error){
      if(signal?.aborted||!current())throw Error('請重新進入挑戰。');
      if(error.message==='request_timeout'||error instanceof SyntaxError||error instanceof TypeError)throw unavailable();
      throw error;
    }
  }
  return {current,read,async load(mode,signal){
    const route=mode==='name'?'hanzi/copy/classroom-choices':mode==='math'?'arithmetic/island-scope':'hanzi/bootstrap';
    const config=mode==='reading'?normalizeConfig(await read('config',signal)):undefined;
    return questionsFor(mode,await read(route,signal),config);
  }};
}
