import {readGameJson} from './game-requests.js?v=20261220-health1';
import {COPY_MODES} from './hanzi-copy-core.js?v=20261116-copy1';
import {cover,phonetic} from './hanzi-covers.js?v=20261129-words1';
export async function attachCopyEntries({host,endpoint,classId,classUrl,session,demo}){
  host.querySelector('.entry-title').replaceChildren(phonetic('國字森林'));const grid=host.querySelector('.mode-grid');
  for(const b of grid.querySelectorAll('[data-mode]'))cover(b,b.dataset.mode);
  const guided=host.ownerDocument?.body?.dataset.guideStage==='hanzi';
  function add(mode,file,disabled=false){
    const b=document.createElement('button');b.className='mode-card';b.dataset.activity=mode;b.disabled=disabled;cover(b,mode);
    b.onclick=()=>{const u=new URL(classUrl(file),location.href);if(mode!=='classroom')u.searchParams.set('mode',mode);
      // These are separate student activities, outside the introductory lesson.
      // The next document reads the real tab session. Never copy it into the guide.
      if(guided)u.searchParams.set('class',classId);
      else if(demo)u.searchParams.set('demo','1');
      location.href=u.href;};grid.append(b);
  }
  add('learn','weekly-hanzi.html');
  add('challenge','weekly-hanzi.html');
  add('word-challenge','word-challenge.html');
  add('classroom','hanzi-classroom.html');
  if(guided)return;
  return loadCopy();
  async function loadCopy(){
  let status={copyReady:true,nameReady:demo};
  if(!demo){try{status=await readGameJson(new URL('/hanzi/copy/bootstrap',endpoint),{method:'POST',cache:'no-store',credentials:'omit',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.token},body:JSON.stringify({classId})});
    if(!status)throw Error();
  }catch{const again=document.createElement('button');again.type='button';again.textContent='書寫練習未載入，點這裡重試';again.onclick=()=>{again.remove();void loadCopy();};host.append(again);return;}}
  for(const mode of Object.keys(COPY_MODES)){if(mode!=='copy'&&!status.nameReady)continue;add(mode,'hanzi-copy.html',mode==='copy'&&!status.copyReady);}
  if(status.missingNameCharacters?.length){const p=document.createElement('p');p.textContent='我的姓名缺筆順：'+status.missingNameCharacters.join('、')+'。可到上課選字練讀音。';grid.after(p);}
  }
}
