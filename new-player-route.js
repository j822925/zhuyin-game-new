// Kept under createTrial's private, per-run prefix. Never add guide flags to
// the island save, the learner's profile, or a class-wide setting.
export const PATH_KEY='island-walk.v1';
const flags=new Set(['started','grove','stats','world','wide','zoom','move','zones',
 'study','shop','invite','visit','plaza','done','paused']);
export function journeyProgress(disk){
 let state;
 try{state=JSON.parse(disk.getItem(PATH_KEY));}catch{}
 const seen=new Set(Array.isArray(state)?state.filter(k=>flags.has(k)):[]);
 function save(){try{disk.setItem(PATH_KEY,JSON.stringify([...seen]));}catch{}}
 return {
  has:k=>seen.has(k),
  mark(k){if(!flags.has(k)||seen.has(k))return;seen.add(k);save();},
  forget(k){if(seen.delete(k))save();},
  reset(){seen.clear();save();},
  // Events in an old page must not restart the end scene after going Back.
  get arena(){return seen.has('plaza')&&!seen.has('paused')&&!seen.has('done');}
 };
}

export function nextStop(progress,{stars,energy,cost,required,level,minimum}){
 const left=k=>!progress.has(k);
 if(!left('paused')||left('started'))return null;
 // A step that needed more coins, energy or levels can surface later.
 // Completing that detour must not make a child repeat the room lesson.
 if(!left('done')){
  if(left('study')&&energy>=required)return 'study';
  if(left('shop')&&energy>0&&stars>=cost)return 'shop';
  if(left('invite')&&energy>0&&level>=minimum)return 'invite';
  return null;
 }
 if(left('world')&&left('grove')&&energy>=required)return 'grove';
 if(left('stats'))return 'stats';
 if(left('world'))return 'world';
 if(left('wide')||left('zoom')||left('move'))return 'map';
 if(left('zones'))return 'zones';
 if(left('study')&&energy>=required)return 'study';
 if(left('shop')&&energy>0&&stars>=cost)return 'shop';
 if(left('invite')&&energy>0&&level>=minimum)return 'invite';
 if(left('visit'))return 'visit';
 return 'plaza';
}

// A private room to walk around in. The visitor UI uses its usual renderer,
// but no public profile, mailbox, ticket, socket or class list.
export function practiceHost(current,fresh){
 const host='棉花兔';
 return {
  seat:'me',practice:true,
  async visitRequest({kind,target}){
   if(current()){
    if(kind==='visit-list')return {open:false,peers:[{seat:host,open:true,ready:true}]};
    if(kind==='visit-snapshot'&&target===host)return {readOnly:true,snapshot:fresh()};
   }
   throw Error('visit_unavailable');
  }
 };
}
