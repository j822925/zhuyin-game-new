import {withDeadline} from './game-requests.js?v=20261220-health1';

// The arithmetic and handwriting lists have their own progress. Moving to
// the next sound question should neither wait for them nor download them again.
export function createNotebookSections(views,isOwner,timeoutMs=16000){
 let page=null;
 function clear(){
  if(!page)return;
  page=null;
  for(const view of Object.values(views))view.clear();
 }
 function show(mode,owner,onEmpty){
  if(page&&(page.owner!==owner||page.mode!==mode||!isOwner(owner)))clear();
  if(page){page.onEmpty=onEmpty;return;}
  const keys=Object.keys(views).filter(key=>mode==='all'||key===mode);
  if(!keys.length)return;
  const active=page={mode,owner,onEmpty,counts:new Map()};
  async function load(key){
   if(page!==active||!isOwner(owner))return;
   const view=views[key];
   active.counts.set(key,null);
   active.onEmpty(false);
   let valid=true;
   const current=()=>valid&&page===active&&isOwner(owner);
   let count=null,failed=false;
   try{count=await withDeadline(()=>view.load({current,optional:mode==='all'}),timeoutMs);}
   catch{failed=true;}
   if(!current())return;
   valid=false;
   if(!Number.isInteger(count)||count<0){
    let retried=false;
    view.retry(()=>{if(!retried){retried=true;void load(key);}},failed);
    return;
   }
   active.counts.set(key,count);
   active.onEmpty(empty());
  }
  for(const key of keys)void load(key);
 }
 function empty(){
  return !page||[...page.counts.values()].every(n=>n===0);
 }
 return {show,clear,empty};
}
