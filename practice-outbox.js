// One class-scoped queue is shared by tabs. Always merge a freshly read
// snapshot with just the additions and confirmations owned by this page.
export function createPracticeOutbox(read,write){
 const added=new Map(),confirmed=new Set();
 function snapshot(){
  const stored=read();
  const records=new Map();
  for(const row of Array.isArray(stored)?stored:[]){
   if(row?.roundId&&!confirmed.has(row.roundId))records.set(row.roundId,row);
  }
  for(const [id,row] of added)records.set(id,row);
  return [...records.values()];
 }
 function persist(){
  if(!added.size&&!confirmed.size)return true;
  if(!write(snapshot()))return false;
  added.clear();confirmed.clear();return true;
 }
 return {snapshot,persist,
  append(rows){
   for(const row of rows)added.set(row.roundId,row);
   return persist();
  },
  acknowledge(id){
   added.delete(id);confirmed.add(id);
   return persist();
  }};
}
