// Report the server's remaining time. Waking a suspended tablet must not
// start a new attempt, issue another answer, or replay a completed exam.
export function createExamClock(element,expire,now=Date.now){
 let timer=null,expired=null;
 function stop(){
  clearTimeout(timer);timer=null;
 }
 function write(text){if(element.textContent!==text)element.textContent=text;}
 function show(state,offset=0){
  stop();
  if(!state||state.finished){write('');return;}
  const ends=Number(state.exam?.ends);
  const remaining=ends-now()-offset;
  if(!Number.isFinite(remaining)){write('');return;}
  const seconds=Math.max(0,Math.ceil(remaining/1000));
  write('⏱ 剩下 '+Math.floor(seconds/60)+' 分 '+seconds%60+' 秒');
  if(remaining>0){
   timer=setTimeout(()=>show(state,offset),remaining%1000||1000);
   return;
  }
  const key=JSON.stringify([state.exam.id,state.attemptNo??1,ends]);
  // If submitting right at the deadline, the caller redraws after the
  // receipt arrives. Do not race that receipt with another request.
  if(!state.review&&expired!==key&&expire(state))expired=key;
 }
 return {stop,show};
}

export function canRecoverAnswer(state,pending){
 return !!state?.question&&!state.finished&&!state.review&&
  pending?.kind==='exam-answer'&&pending.examId===state.exam.id&&
  (pending.attemptNo??1)===(state.attemptNo??1)&&pending.index===state.question.index;
}
