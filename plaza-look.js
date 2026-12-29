// A presentation layer for the preview account. No new launch URLs, account
// data, cloned links or replacement listeners. Signing out restores the plaza.
const preference='ct.plazaLook.v1';
let current;
function preferNew(){
  try{return sessionStorage.getItem(preference)!=='classic';}catch{return true;}
}
function flower(){
  return '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M23 40Q8 32 7 15Q23 13 26 34M24 36Q25 9 43 7Q46 26 24 36" stroke="#37895d" stroke-width="3" fill="#98cc5a"/><path d="M23 40Q29 25 36 17" fill="none" stroke="#4e9956" stroke-width="3" stroke-linecap="round"/><path d="m11 1 2.8 6.5 7.2 2.2-7.2 2.1L11 19l-2.5-7.2L1 9.7l7.5-2.2Z" fill="#ffbf32" stroke="#fffbe1" stroke-width="1.5"/></svg>';
}
function tag(type,cls,text){
  const el=document.createElement(type);el.className=cls;
  if(text)el.textContent=text;
  return el;
}
function plaque(){
  const logo=tag('div','ct-plaque');
  logo.setAttribute('role','img');logo.setAttribute('aria-label','池東探險島');
  logo.innerHTML=flower();
  for(const letter of '池東探險島'){
    const tile=tag('b','',letter);tile.setAttribute('aria-hidden','true');logo.append(tile);
  }
  logo.insertAdjacentHTML('beforeend','<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M17 2l4 11 11 4-11 4-4 11-4-11-11-4 11-4Z" stroke="#fff" stroke-width="3" fill="#fabe38"/><circle cx="30" cy="33" r="4.5" fill="#e78242" stroke="#fff" stroke-width="2"/></svg>');
  return logo;
}
export function offerPlazaLook(sameOwner){
  if(!sameOwner())return;
  if(current){current.check();if(current)return;}
  const header=document.querySelector('#app>header'),home=document.getElementById('home');
  const setup=home?.querySelector('.setup');
  if(!header||!setup)return;
  const layout=tag('link','');layout.rel='stylesheet';layout.href=new URL('./plaza-look.css?v=20261229-plaza1',import.meta.url);
  const logo=plaque(),toggle=tag('button','ct-switch'),tasks=tag('h2','ct-side-title','任務與收藏');
  const bannerTitle=document.title,body=document.body;
  let active=preferNew(),ready=false,disposed=false,link,label,heading;
  logo.hidden=tasks.hidden=toggle.hidden=true;
  toggle.type='button';
  function update(){
    if(disposed)return;
    if(!sameOwner()){release();return;}
    const shown=ready&&home.hasAttribute('data-plaza-ready')&&!home.hidden;
    const on=active&&shown;
    body.classList.toggle('ct-plaza',on);
    body.classList.toggle('ct-arena',active&&ready&&home.hidden);
    if(logo.hidden===on)logo.hidden=tasks.hidden=!on;
    if(toggle.hidden===shown)toggle.hidden=!shown;
    const caption=active?'看原版':'看新版';
    if(toggle.textContent!==caption)toggle.textContent=caption;
    toggle.setAttribute('aria-label',active?'切回原版首頁':'試用新版首頁');
    if(!heading)heading=document.getElementById('learning-plaza-title');
    if(heading&&heading.textContent===(on?'學習廣場':'闖關練習'))heading.textContent=on?'闖關練習':'學習廣場';
    if(!link?.isConnected){link=document.getElementById('forest-entry');label=link?.getAttribute('aria-label');}
    if(link&&label)link.setAttribute('aria-label',on?'進入池東探險島':label);
    if(on)document.title='池東探險島｜學習廣場';
    else if(document.title==='池東探險島｜學習廣場')document.title=bannerTitle;
  }
  function release(){
    if(disposed)return;
    disposed=true;observer.disconnect();
    window.removeEventListener('student-session-change',update);
    window.removeEventListener('pageshow',update);
    body.classList.remove('ct-plaza','ct-arena');logo.remove();tasks.remove();toggle.remove();layout.remove();
    if(link&&label)link.setAttribute('aria-label',label);
    if(heading?.textContent==='闖關練習')heading.textContent='學習廣場';
    if(document.title==='池東探險島｜學習廣場')document.title=bannerTitle;
    current=null;
  }
  const observer=new MutationObserver(update);
  observer.observe(home,{attributes:true,attributeFilter:['hidden','data-plaza-ready']});
  current={check:update};
  window.addEventListener('student-session-change',update);
  window.addEventListener('pageshow',update);
  toggle.onclick=()=>{
    active=!active;
    try{sessionStorage.setItem(preference,active?'new':'classic');}catch{}
    update();
  };
  layout.onload=()=>{
    if(disposed)return;
    if(!sameOwner()){release();return;}
    header.append(logo);setup.append(toggle);home.querySelector('.worlds')?.before(tasks);
    ready=true;update();
  };
  layout.onerror=release;
  document.head.append(layout);
}
