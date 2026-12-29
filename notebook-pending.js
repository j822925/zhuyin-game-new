// PWA practice and Safari reading can both have an interrupted answer.
// A page may only clear the exact draft it started with or just submitted.
export function createReviewJournal(storage,legacyKey,reading){
 const key=legacyKey+(reading?':reading':':practice');
 let owner;
 function decode(raw){
  let data;
  try{data=JSON.parse(raw);}catch{return;}
  if(data?.kind!=='notebook-answer'||!(reading?data.mode==='reading':['single','tone','spelling'].includes(data.mode)))return;
  const {mode,revision,target,answer}=data;
  if(!Number.isSafeInteger(revision)||typeof target!=='string'||typeof answer!=='string')return;
  return {kind:'notebook-answer',mode,revision,target,answer};
 }
 return {
  restore(){
   owner=null;
   for(const location of [legacyKey,key]){
    try{
     const raw=storage.getItem(location),data=decode(raw);
     if(data){owner={location,raw};return data;}
    }catch{}
   }
   return null;
  },
  append(data){
   const raw=JSON.stringify(data);
   if(!decode(raw))throw Error('invalid_review');
   try{
    if(storage.getItem(key))return false;
    storage.setItem(key,raw);owner={location:key,raw};
    return true;
   }catch{return false;}
  },
  confirm(){
   if(!owner)return;
   const {location,raw}=owner;owner=null;
   try{if(storage.getItem(location)===raw)storage.removeItem(location);}catch{}
  }
 };
}
