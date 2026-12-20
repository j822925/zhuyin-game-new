import {currentClass,classStorageKey} from './class-context.js?v=20261023-exam1';
import {createStudentSession} from './student-session.js?v=20261009-accounts1';
import {createHanziClient} from './hanzi-client.js?v=20261201-fragments1';
import {STARTERS} from './characters.js?v=20261123-starenvoys1';

export const fragmentIcon='<img src="star-fragment.svg" width="26" height="26" alt="" style="vertical-align:middle">';
export function fragmentSession(demo=false){
  const base=new URL('.',location.href).pathname;
  let storage;try{storage=globalThis.sessionStorage;}catch{}
  return createStudentSession({storage,key:classStorageKey('zhuyin.student-session.v1:'+base+(demo?':demo':':live'))}).read();
}
export function coinClient(){
  const endpoint=['127.0.0.1','localhost'].includes(location.hostname)?location.origin:'https://zhuyin-api.j822925.workers.dev';
  return createHanziClient({endpoint,classId:currentClass,getSession:()=>fragmentSession()});
}
// Teacher trial and the trial gacha share only their original local trial wallet.
export async function trialFragments(seat,op,{character,requestId}={},correct=false){
  const key=classStorageKey('zhuyin.demo.wallet.v1.'+seat);
  const update=()=>{
    const w=JSON.parse(localStorage.getItem(key)||'null')||{stars:0,candies:0,owned:[...STARTERS],credited:[],practiceRounds:0,spellingRounds:0};
    w.fragmentWriting??={};w.fragmentCoins??=[];
    const ids=w.fragmentWriting[character]||[];
    let credited=false;
    if(op==='write'&&correct){
      if(!ids.includes(requestId)&&ids.length<5){ids.push(requestId);w.fragmentWriting[character]=ids;w.candies++;}
      credited=ids.includes(requestId);
    }
    if(op==='coin'){
      if(!w.fragmentCoins.includes(requestId)&&w.candies>=5){w.fragmentCoins.push(requestId);w.candies-=5;w.stars++;}
      credited=w.fragmentCoins.includes(requestId);
    }
    if(op!=='status')localStorage.setItem(key,JSON.stringify(w));
    return {correct,credited,count:ids.length,candies:w.candies,stars:w.stars};
  };
  return navigator.locks?navigator.locks.request(key,update):update();
}
