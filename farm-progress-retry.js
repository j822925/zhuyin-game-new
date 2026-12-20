import {farmRoundScore} from './farm-rounds.js';

// Only after a confirmed practice save. Keep just the original first-answer
// flags needed for crop growth. Never store a recording, answer, token or name.
export function farmProgressReceipt(payload){
 const score=farmRoundScore(payload);
 if(!score||!['single','spelling','tone','reading'].includes(payload.mode)||
    !/^\d{1,6}$/.test(String(payload.seat))||typeof payload.roundId!=='string'||!payload.roundId)return null;
 const results=payload.results.filter(r=>!r.tutorReviewOf&&!r.tutorSpacer).map(({firstCorrect})=>({firstCorrect}));
 return {roundId:payload.roundId,mode:payload.mode,seat:String(payload.seat),total:score.total,results};
}

export function createFarmProgressRetry({scope,storage,owner,apply,notify}){
 const memory=new Map();
 const keyFor=seat=>'zhuyin.farm-confirmed.v1:'+scope+':'+seat;
 function read(seat){
  if(memory.has(seat))return memory.get(seat);
  const rows=new Map();
  try{
   const saved=JSON.parse(storage?.getItem(keyFor(seat))||'[]');
   if(Array.isArray(saved))for(const raw of saved){
    const receipt=farmProgressReceipt(raw);
    if(receipt?.seat===seat)rows.set(receipt.roundId,receipt);
   }
  }catch{/* Private browsing can still retry in the current page. */}
  memory.set(seat,rows);return rows;
 }
 function persist(seat,rows){
  try{
   if(rows.size)storage?.setItem(keyFor(seat),JSON.stringify([...rows.values()]));
   else storage?.removeItem(keyFor(seat));
  }catch{/* Leave memory intact. */}
 }
 function settle(receipt){
  const {seat,roundId}=receipt;
  if(seat!==owner())return;
  const rows=read(seat);
  let result;
  try{result=apply(receipt);}catch{result={status:'storage-error'};}
  if(!result||result.status==='storage-error'){
   rows.set(roundId,receipt);persist(seat,rows);
  }else if(rows.delete(roundId))persist(seat,rows);
  return result;
 }
 function display(seat){
  if(!seat||seat!==owner())return;
  notify(read(seat).size?()=>{if(owner()===seat)restore();}:null);
 }
 function restore(){
  const seat=owner();if(!seat)return;
  for(const receipt of [...read(seat).values()])settle(receipt);
  display(seat);
 }
 function confirmed(payload){
  const receipt=farmProgressReceipt(payload);
  if(!receipt)return;
  if(receipt.seat!==owner()){
   // A response can arrive just after a switch. Revisit it only on that
   // student's next login. The farm will still require the original ticket.
   const rows=read(receipt.seat);rows.set(receipt.roundId,receipt);persist(receipt.seat,rows);
   return;
  }
  const result=settle(receipt);
  display(receipt.seat);
  return result;
 }
 return {confirmed,restore};
}
