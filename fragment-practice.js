import {readGameJson} from './game-requests.js?v=20261220-health1';
import {celebrateReward} from './reward-sparkle.js?v=20261201-sparkle1';
import {classStorageKey} from './class-context.js?v=20261023-exam1';
import {trialFragments,fragmentSession} from './fragment-wallet.js?v=20261201-fragments1';
import {checkKaiShape} from './fragment-shape.js?v=20261201-fragments1';
const maskParts=new Map();
async function trialGrade(ch,strokes,pad,kind){
  if(kind===1)return pad.grade({mode:'practice',gradingPolicy:'automatic-v1'}).correct===true;
  const part=ch.codePointAt(0)%32;
  if(!maskParts.has(part))maskParts.set(part,readGameJson('data/fragment-practice/'+part+'.json').catch(e=>{maskParts.delete(part);throw e;}));
  return checkKaiShape(strokes,(await maskParts.get(part))[ch]);
}
export function practiceFragments({ch,kind,pad,client,demo,owner,belongs,current,ink,isTracing}){
  const submit=document.getElementById('send-writing'),progress=document.getElementById('fragment-progress'),note=document.getElementById('feedback');
  const seat=demo?(fragmentSession(true)?.seat||'01'):owner?.seat;
  const key=classStorageKey('fragments.pending.v1:'+new URL('.',location.href).pathname+':'+(demo?'trial:':'live:')+seat+':'+ch);
  let busy=false,revision=0,count=null;
  let pending=null;try{pending=JSON.parse(sessionStorage.getItem(key));}catch{}
  function show(){
    if(!current())return;
    const traced=isTracing(),state=ink();
    submit.textContent=pending?'確認上次送出':count===5?'確認寫好了':'寫好了，送出';
    submit.disabled=busy||!belongs()||(!pending&&(traced||!state?.strokeCount||state.isDrawing));
    progress.textContent=!belongs()?'登入學生帳號後，就可以領碎片。':ch+'　'+(count??'…')+' / 5 個碎片';
  }
  function remember(value){
    try{if(value)sessionStorage.setItem(key,JSON.stringify(value));
    else if(JSON.parse(sessionStorage.getItem(key)||'null')?.payload?.requestId===pending?.payload?.requestId)sessionStorage.removeItem(key);
    }catch{/* Keep the request ID in this tab even if storage is full. */}
    pending=value;
  }
  function lockPad(value){
    pad.setDisabled(value);
    for(const id of ['trace','order','clear','undo'])document.getElementById(id).disabled=value;
  }
  function request(op,data,correct){
    return demo?trialFragments(seat,op,data,correct):client.request('fragment-'+op,{...data,seat});
  }
  async function load(){
    const rev=revision;
    try{const result=await request('status',{character:ch});if(rev===revision&&current()&&belongs()){count=result.count;show();}}catch{}
  }
  submit.onclick=async()=>{
    if(busy||!current()||!belongs())return;
    const retry=Boolean(pending);
    if(!retry&&(isTracing()||ink()?.isDrawing||!ink()?.strokeCount))return;
    if(!retry&&(ink().inputInterrupted||ink().inputTooComplex)){note.textContent='這一筆沒有寫完整，請按「重寫」再試一次。';return;}
    busy=true;revision++;show();lockPad(true);
    try{
      if(!pending){
        const payload={requestId:crypto.randomUUID(),character:ch,mode:'independent',inputInterrupted:false,strokes:pad.getStrokes()};
        if(!payload.strokes.length)return;
        const trialCorrect=demo&&await trialGrade(ch,payload.strokes,pad,kind);
        remember({payload,trialCorrect});
      }
      const receipt=pending.payload.requestId;
      const result=await request('write',pending.payload,pending.trialCorrect);
      remember(null);if(!current()||!belongs())return;
      count=result.count;
      if(result.correct){
        pad.clear();
        if(result.credited)celebrateReward('fragment',1,receipt,{anchor:note});
        note.textContent=result.credited?'寫對了！星星碎片 ＋1'+(count===5?'，這個字集滿了！':'。'):'寫對了！這個字的 5 個碎片都集滿了。';
      }else note.textContent='再試一次，看看筆畫的位置和順序。也可以開底字練習。';
    }catch{if(current())note.textContent=pending?'還沒確認結果，連線後再按一次。':'暫時無法送出，請再試一次。';}
    finally{busy=false;if(current()){lockPad(Boolean(pending));show();}}
  };
  if(pending)lockPad(true);
  show();if(belongs())void load();return show;
}
