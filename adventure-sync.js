import {mergeGalleryStyles} from './data/gallery-styles.js';
import {rebaseChapter,sameForestOutsideChapter} from './adventure-chapter-sync.js';
export {forestSaveKey} from './adventure-save-keys.js';
export const FOREST_SYNC_INTERVAL=60000;
const copy=s=>JSON.parse(JSON.stringify(s));
function requireReceipt(value){
 if(value?.error)throw Error(value.error);
 if(!Number.isSafeInteger(value?.revision)||value.revision<0||!Number.isSafeInteger(value.stars)||value.stars<0)throw Error('forest_unconfirmed');
 return value;
}
// One immutable operation is kept until the server acknowledges it. No tokens in storage.
export async function openForestSync({send,storage,key,fresh,onStatus=()=>{},onBalance=()=>{},onRebased=()=>{}}){
 let journal=null,lastRecord=null;
 try{lastRecord=storage.getItem(key)??null;journal=JSON.parse(lastRecord);}catch{}
 // Another tab (or the farming lesson) can update this record while we await the server.
 // Never replace that newer progress with this tab's receipt, including on pagehide.
 function writeRecord(record){
  let other;
  try{other=storage.getItem(key)??null;}catch{throw Error('storage_unavailable');}
  if(other!==lastRecord)throw Error('forest_tab_changed');
  const raw=record===null?null:JSON.stringify(record);
  if(raw===lastRecord)return;
  try{if(raw===null)storage.removeItem(key);else storage.setItem(key,raw);}
  catch{throw Error('storage_unavailable');}
  lastRecord=raw;
 }
 let remote;
 async function recoverChapter(record,latest){
  if(!record?.chapterOnly||record.operation?.delta||!latest?.enabled||!latest.state)return null;
  const merged=rebaseChapter(record.chapterBase,record.state.chapter,latest.state.chapter);if(!merged)return null;
  const state={...latest.state,stars:latest.stars,chapter:merged};
  const operation={operationId:crypto.randomUUID(),revision:latest.revision,delta:0,state};
  writeRecord({state,operation,revision:latest.revision,baseStars:latest.stars,dirty:true,chapterOnly:true,chapterBase:latest.state.chapter||null});
  return send({kind:'forest-save',...operation});
 }
 if(journal?.operation){
  const chapterSave=!!journal.operation.state?.chapter;
  remote=await send({kind:'forest-save',...journal.operation});
  if(remote.error==='forest_conflict'&&journal.chapterOnly)remote=await recoverChapter(journal,await send({kind:'forest-load'}))||remote;
  requireReceipt(remote);
  journal=null;writeRecord(null);
  // A replay receipt may contain only the saved state, without the account's
  // current trial grant. Ask the authenticated load endpoint, never the journal.
  if(remote.enabled&&(!Object.prototype.hasOwnProperty.call(remote,"harbor")||chapterSave&&!remote.state?.chapterAccess))remote=null;
 }
 remote??=await send({kind:'forest-load'});if(remote?.error)throw Error(remote.error);
 if(!remote.enabled)throw Error('forest_closed');
 requireReceipt(remote);
 let current=remote.state||fresh(),revision=remote.revision,baseStars=remote.stars,pending=null,timer=null,running=null;
 const trialGrant=remote.state?.chapterAccess;
 current={...current,stars:baseStars};delete current.chapterAccess;
 let chapterBase=journal?.chapterBase??current.chapter??null,chapterOnly=journal?.chapterOnly===true;
 if(journal?.dirty&&journal.revision!==revision){const recovered=await recoverChapter(journal,remote);if(!recovered||recovered.error)throw Error(recovered?.error||'forest_conflict');requireReceipt(recovered);current={...recovered.state,stars:recovered.stars};baseStars=recovered.stars;revision=recovered.revision;journal=null;writeRecord(null);}
 if(journal?.dirty){current=journal.state;current.stars=baseStars+(journal.state.stars-journal.baseStars);if(current.stars<0)throw Error('insufficient_stars');}
 else journal=null;
 const persist=()=>writeRecord({revision,baseStars,state:current,dirty:true,...(chapterOnly?{chapterOnly,chapterBase}:{}),...(pending?{operation:pending}:{})});
 let confirmed=null;
 // Start once at the first change, not after the last click: continuous play still saves.
 const schedule=()=>{if(!timer)timer=setTimeout(()=>void flush(),FOREST_SYNC_INTERVAL);};
 async function flush(){
  clearTimeout(timer);timer=null;if(running)return running;
  if(!journal&&!pending)return true;
  running=(async()=>{
   try{
    onStatus('saving');
    if(!confirmed){
     pending??={operationId:crypto.randomUUID(),revision,delta:current.stars-baseStars,state:copy(current)};
     persist();
     let result=await send({kind:'forest-save',...pending}),rebased=false;
     if(result?.error==='forest_conflict'&&chapterOnly){
      const latest=await send({kind:'forest-load'});
      const recovered=await recoverChapter({state:current,chapterBase,chapterOnly,operation:pending},latest);
      if(recovered&&!recovered.error){result=recovered;rebased=true;}
     }
     requireReceipt(result);
     const extra=rebased?0:current.stars-pending.state.stars;
     confirmed={revision:result.revision,baseStars:result.stars,
      state:{...(rebased?result.state:current),stars:result.stars+extra},rebased};
    }
    // If only local finalization failed, retry that write without another payment.
    const {state,rebased}=confirmed;
    writeRecord({revision:confirmed.revision,baseStars:confirmed.baseStars,state,dirty:false});
    revision=confirmed.revision;baseStars=confirmed.baseStars;current=state;
    pending=null;journal=null;confirmed=null;
    onBalance(current.stars);onStatus('saved');if(rebased)onRebased();return true;
   }catch(e){onStatus('error',e.message);return false;}
  })().finally(()=>{running=null;});
  return running;
 }
 if(journal?.dirty)schedule();
 return {trialGrant,harborAccess:remote.harbor||null,heroCombatHD:remote.heroCombatHD===true,state:copy(current),cards:remote.cards||['rabbit'],key,flush,
  get revision(){return revision;},
  publish(){if(revision===0&&!journal&&!pending)journal=true;return flush();},
  adopt(result){if(pending||running||journal)throw Error('pending_save');requireReceipt(result);
   const state={...copy(result.state),stars:result.stars};
   writeRecord({revision:result.revision,baseStars:result.stars,state,dirty:false});
   current=state;revision=result.revision;baseStars=result.stars;this.state=copy(current);onBalance(current.stars);return copy(current);},
  // Housing commits separately. Advance both wallet baselines at once so
  // the next ordinary forest save never tries to pay for the same item.
  districtBalance(stars=baseStars,peek=false){
   if((storage.getItem(key)??null)!==lastRecord)throw Error('forest_tab_changed');
   if(peek&&stars===baseStars&&!pending&&!running)return;
   if(pending||running||journal)throw Error('pending_save');
   if(!Number.isSafeInteger(stars)||stars<0)throw Error('forest_unconfirmed');
   if(stars===baseStars)return;
   const next={...current,stars};
   // A full disk must not invalidate an already confirmed receipt. A clean
   // local record is ignored next time in favour of the server wallet.
   try{writeRecord({revision,baseStars:stars,state:next,dirty:false});}
   catch(e){if(e.message!=='storage_unavailable')throw e;}
   current=next;baseStars=stars;this.state=copy(current);onBalance(stars);
  },
  get currentState(){return copy(current);},
  save(next){if(pending||running){onStatus('error','pending_save');return false;}
   // The four established room editors submit their own room layout. If a
   // displayed piece is placed back in the home, move that instance out of its case.
   if(current.gallery&&!next.gallery){
    const elsewhere=new Set(['layout','kitchenLayout','bedroomLayout','bathroomLayout'].flatMap(key=>(next[key]||[]).map(p=>p.id)));
    next={...next,gallery:{v:1,items:(current.gallery.items||[]).filter(p=>!elsewhere.has(p.id))}};
   }
   if(current.galleryStyles||next.galleryStyles)next={...next,galleryStyles:mergeGalleryStyles(current,next)};
   if(JSON.stringify(next)===JSON.stringify(current))return true;
   // Only here do we have both the full exhibit list and a shop's purchase.
   // Refuse oversized data before charging or committing a local receipt.
   if(next.galleryStyles){
    const {stars,localTesterGrant,...payload}=next;
    if(new TextEncoder().encode(JSON.stringify(payload)).length>48000)return false;
   }
   const before=current,oldJournal=journal,oldOnly=chapterOnly,oldBase=chapterBase;
   if(!journal){chapterBase=current.chapter||null;chapterOnly=!!next.chapter&&sameForestOutsideChapter(current,next);}else chapterOnly=chapterOnly&&sameForestOutsideChapter(current,next);
   current=copy(next);journal=true;
   try{persist();}catch(e){current=before;journal=oldJournal;chapterOnly=oldOnly;chapterBase=oldBase;onStatus('error',e.message);return false;}
   // Currency commits immediately; other changes share one minute's local batch.
   if(next.stars!==baseStars)void flush();else schedule();
   return true;
  },get busy(){return !!pending||!!running;},
  get awaitingReceipt(){return !!confirmed;},
  ownsRecord(raw){return raw!=null&&raw===lastRecord;}
 };
}
