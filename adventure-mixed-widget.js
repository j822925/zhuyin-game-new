import {mixedSource} from './adventure-mixed-questions.js';
import {withDeadline} from './game-requests.js?v=20261220-health1';
import {mountLearningInput} from './adventure-battle-input.js?v=20261212-retakes1';

export function mixedBattleWidget(sourceFactory=mixedSource){
 let source,key,question,abort,dispose,previous;
 function hide(){abort?.abort();dispose?.();dispose=null;}
 function reset(){hide();previous?.remove();previous=null;source=null;key=null;question=null;}
 async function show(panel,round,answer,ready){
  hide();previous?.remove();const request=new AbortController();abort=request;
  const host=document.createElement('section'),prompt=document.createElement('strong'),note=document.createElement('p'),controls=document.createElement('div');
  previous=host;host.className='mixed-question';controls.className='study-controls';
  host.append(prompt,note,controls);panel.append(host);note.textContent='準備題目中…';
  const alive=()=>abort===request&&!request.signal.aborted&&host.isConnected;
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
   dispose=mountLearningInput({prompt,note,controls},question,answer,()=>alive()&&source.current());
   ready?.();
  }catch(e){
   if(!alive())return;
   if(source&&!source.current()){source=null;key=null;question=null;}
   note.textContent=e.message==='request_timeout'?'連線較慢，請再試一次。':e.message;
   const retry=document.createElement('button');retry.textContent='重新讀題';retry.onclick=()=>{if(alive())void show(panel,round,answer,ready);};controls.replaceChildren(retry);
  }
 }
 return {show,reset,hide};
}
