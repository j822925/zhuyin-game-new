import {mixedSource} from './adventure-mixed-questions.js';
import {withDeadline} from './game-requests.js?v=20261220-health1';
import {mountLearningInput} from './adventure-battle-input.js?v=20261212-retakes1';

export function mixedBattleWidget(sourceFactory=mixedSource){
 let source,key,question,abort,dispose,previous;
 function hide(){abort?.abort();dispose?.();dispose=null;}
 function reset(){hide();previous?.remove();previous=null;source=null;key=null;question=null;}
 async function show(panel,round,answer,ready,onPause){
  hide();previous?.remove();const request=new AbortController();abort=request;
  const host=document.createElement('section'),prompt=document.createElement('strong'),note=document.createElement('p'),controls=document.createElement('div');
  previous=host;host.className='mixed-question';controls.className='study-controls';
  host.append(prompt,note,controls);panel.append(host);note.textContent='準備題目中…';
  const alive=()=>abort===request&&!request.signal.aborted&&host.isConnected;
  const verify=()=>{
   if(!alive())return false;
   if(source?.current())return true;
   // A suspended tablet may resume on a question after login expiration.
   // Clear the child-specific prompt, leaving the normal exit controls usable.
   unavailable(Error('請先回學習廣場重新登入。'));
   return false;
  };
  try{
   source??=sourceFactory();if(!source.current())throw Error('請先回學習廣場重新登入。');
   if(round!==key||!question){
    const next=await withDeadline(signal=>source.next(signal),14000,request.signal);
    if(!alive())return;
    if(!source.current())throw Error('請先回學習廣場重新登入。');
    if(!next)throw Error('題目暫時讀不到，請再試一次。');
    key=round;question=next;
   }
   host.dataset.mode=question.mode;note.textContent='';
   dispose=mountLearningInput({prompt,note,controls},question,answer,verify);
   if(source)ready?.();
  }catch(e){unavailable(e);}
  function unavailable(e){
   if(!alive())return;
   dispose?.();dispose=null;
   if(source&&!source.current()){source=null;key=null;question=null;}
   prompt.replaceChildren();prompt.textContent='';delete host.dataset.mode;
   controls.className='study-controls study-retry';
   note.textContent=e.message==='request_timeout'?'連線較慢，請再試一次。':
    /[\u3400-\u9fff]/u.test(e.message)?e.message:'讀題沒成功，請再試一次。';
   const retry=document.createElement('button');retry.textContent='重新讀題';retry.onclick=()=>{if(alive())void show(panel,round,answer,ready,onPause);};controls.replaceChildren(retry);
   if(onPause){
    const pause=document.createElement('button');pause.textContent='先休息';pause.onclick=()=>{if(alive())onPause();};
    controls.append(pause);
   }
  }
 }
 return {show,reset,hide};
}
