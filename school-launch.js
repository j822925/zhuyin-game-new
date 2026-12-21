// Run before game modules, storage, or API requests. Class never follows the
// last visitor on a shared device: it belongs to the launch URL itself.
(()=>{
 const url=new URL(location.href),file=url.pathname.split('/').pop();
 const standalone=navigator.standalone===true||globalThis.matchMedia?.('(display-mode: standalone)').matches;
 // Teacher practice is a separate browsing session. Neither a saved student
 // shortcut nor a ?demo=1 carried back from a lesson should start it.
 if(url.hostname==='j822925.github.io'){
  const p=url.searchParams,home=!file||file==='index.html'||file==='grade2.html';
  const icon=standalone||p.get('source')==='homescreen';
  const base=new URL('.',url).pathname,key='teacher-preview-tab:'+base;
  let allowed=false;
  try{
   const storage=window.sessionStorage;
   const signedIn=['',':class:grade2'].some(suffix=>storage.getItem('zhuyin.student-session.v1:'+base+':live'+suffix));
   const explicit=home&&p.get('teacherPreview')==='1';
   allowed=!icon&&!signedIn&&p.get('demo')==='1'&&(explicit||Number(storage.getItem(key))>Date.now());
   if(allowed)storage.setItem(key,String(Date.now()+2*60*60*1000));
   else storage.removeItem(key);
  }catch{/* Without tab storage, stay in the student game. */}
  if(!allowed)p.delete('demo');
  p.delete('teacherPreview');
  if(p.get('source')==='homescreen'||allowed)p.delete('startGuide');
  if(url.href!==location.href)history.replaceState(null,'',url.href);
  window.schoolTeacherPreview=allowed;
 }
 const selected=url.searchParams.get('class');
 const move=(file)=>{const target=new URL(file,url);target.search=url.search;target.hash=url.hash;location.replace(target.href);};
 if(file==='grade2.html'){
  if(selected&&selected!=='grade2'){move('./');return;}
  if(!selected){url.searchParams.set('class','grade2');history.replaceState(null,'',url.href);}
  return;
 }
 if(file&&file!=='index.html')return;
 if(selected==='grade2'){move('grade2.html');return;}
 if(!selected&&!url.searchParams.has('demo')&&(standalone||url.searchParams.get('source')==='homescreen'))move('choose-class.html');
})();
