import {el,wordmark,tool,css} from './island-lobby-icons.js?v=20261231-lobby1';
import {meadow} from './island-lobby-scene.js?v=20261231-paths1';
import {PROFILE_CHARACTERS} from './student-profile.js?v=20261127-defeat1';

let current;
const byId=id=>document.getElementById(id);
const preference='ct.livingIsland.v1';
const ids=new Map(PROFILE_CHARACTERS.map(c=>[c.id,c]));
function enabled(){
  try{return sessionStorage.getItem(preference)!=='classic';}catch{return true;}
}
export function groupFor(key){
  return {
    practice:['.worlds'],
    friends:['#island-challenge','#annual-challenge-entry'],
    school:['.setup'],
    options:['#change-student','.home-foot']
  }[key]??[];
}
// The exam, notebook and helpers share a theme. Match only the two classroom routes.
const schoolPages=['guided-practice.html','exam.html'];
export function cardsFor(key,cards){
  const page=card=>card.pathname?.split('/').pop();
  if(key==='school')return schoolPages.map(name=>cards.find(card=>page(card)===name)).filter(Boolean);
  if(key==='missions')return cards.filter(card=>!schoolPages.includes(page(card)));
  return [];
}
const groups={practice:'闖關練習',missions:'任務與收藏',friends:'一起挑戰',school:'上課',options:'設定'};

export function offerPlazaLook(sameOwner,readPeople){
  if(!sameOwner())return;
  if(current){
    current.check();
    if(current){current.refresh(readPeople);return;}
  }
  const home=byId('home'),header=document.querySelector('#app>header'),setup=home?.querySelector('.setup');
  if(!header||!setup)return;
  const body=document.body,main=document.documentElement,title=document.title;
  const land=el('div','ci-land'),canvas=el('canvas','ci-stage'),dock=el('nav','ci-dock');
  const overlay=el('div','ci-overlay'),panel=el('section','ci-sheet'),content=el('div','ci-content');
  const bar=el('div','ci-bar'),heading=el('h2'),close=tool('ci-close','關閉','close');
  const settings=tool('ci-options','設定','settings'),school=tool('ci-class','上課','class');
  const old=el('button','ct-switch','原版首頁'),extra=el('div','ci-extra');
  const grid=el('nav','special-destinations');
  const scene=meadow(canvas);
  const sheets=[css('island-intro'),css('island-lobby'),css('plaza-look')];
  let on=enabled(),shown=false,ready=false,disposed=false,source=null,lastHero='',previous='',link,originalLabel;
  let moved=[];
  const l=new AbortController(),events={signal:l.signal};
  land.setAttribute('aria-hidden','true');land.append(canvas,wordmark());
  dock.setAttribute('aria-label','島上活動');
  for(const key of ['practice','missions','friends']){
    const b=el('button','ci-route');
    b.dataset.key=key;b.append(el('i'),el('strong','',groups[key]));
    b.setAttribute('aria-haspopup','dialog');b.onclick=()=>open(key,b);
    dock.append(b);
  }
  school.append(el('span','','上課'));
  school.onclick=()=>open('school',school);settings.onclick=()=>open('options',settings);
  for(const button of [school,settings])button.setAttribute('aria-haspopup','dialog');
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','ci-title');
  heading.id='ci-title';bar.append(heading,close);panel.append(bar,content);overlay.append(panel);overlay.hidden=true;
  close.onclick=()=>shut();overlay.onclick=e=>{if(e.target===overlay)shut();};
  function shut(focus=true){
    if(overlay.hidden)return;
    overlay.hidden=true;
    for(const [marker,control,parent] of moved){
      if(control.parentElement===parent&&marker.isConnected)marker.replaceWith(control);
      else marker.remove();
    }
    moved=[];
    if(old.parentElement===extra)setup.append(old);
    extra.remove();grid.remove();
    for(const node of [header,dock,link,settings,school])if(node)node.inert=false;
    if(focus&&source?.isConnected)source.focus({preventScroll:true});
    source=null;syncMotion();
  }
  function more(){
    extra.replaceChildren();
    for(const [id,label] of [['np-gear','新手教學與家長'],['voice-help','聽說明']]){
      if(!byId(id))continue;
      const b=el('button','',label);
      b.onclick=()=>{shut();byId(id)?.click();};extra.append(b);
    }
    const replay=el('button','','重播開場');replay.id='ci-replay';
    replay.onclick=async()=>{
      replay.disabled=true;
      try{
        const {arrive}=await import('./island-intro.js?v=20261231-paths1');
        if(disposed||!shown||!sameOwner()||!replay.isConnected||overlay.hidden)return;
        shut();
        await arrive({signed:()=>!disposed&&shown&&sameOwner()&&overlay.hidden,replay:true});
      }catch{if(!disposed)byId('home-message').textContent='開場暫時無法播放';}
      finally{replay.disabled=false;}
    };
    extra.append(replay,old);content.append(extra);
  }
  function move(control,parent){
    const marker=document.createComment('island return');control.before(marker);
    moved.push([marker,control,parent]);parent.append(control);
  }
  function open(key,target){
    if(disposed||!shown||!sameOwner())return;
    shut(false);source=target;heading.textContent=groups[key];panel.dataset.kind=key;
    // Temporarily present the live controls. No parallel routes, copied listeners,
    // synthetic lesson clicks or duplicate IDs. Restore the exact origin on close.
    for(const selector of groupFor(key)){
      const control=home.querySelector(selector);if(control)move(control,content);
    }
    if(key==='school'||key==='missions'){
      const cards=[...home.querySelectorAll(':scope > .special-destinations:not(#helper-home-entry) > .destination-card')];
      if(key==='missions')cards.push(...home.querySelectorAll('#helper-home-entry > .destination-card'));
      grid.setAttribute('aria-label',groups[key]);
      grid.classList.toggle('ci-extra',key==='school');
      for(const card of cardsFor(key,cards))move(card,grid);
      if(grid.childElementCount)content.append(grid);
    }
    if(key==='options')more();
    for(const node of [header,dock,link,settings,school])if(node)node.inert=true;
    overlay.hidden=false;content.scrollTop=0;close.focus({preventScroll:true});syncMotion();
  }
  overlay.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();shut();}
    if(event.key!=='Tab')return;
    const options=[...panel.querySelectorAll('button:not(:disabled),a[href],select')].filter(b=>b.getClientRects().length);
    const start=options[0],end=options.at(-1);
    if(event.shiftKey&&event.target===start){event.preventDefault();end?.focus();}
    else if(!event.shiftKey&&event.target===end){event.preventDefault();start?.focus();}
  });
  function syncMotion(){
    scene.run(shown&&!document.querySelector('dialog[open]')&&overlay.hidden&&!main.hasAttribute('data-arrival'));
  }
  function refreshPeople(next){
    if(next)readPeople=next;
    if(!shown||disposed||!sameOwner())return;
    const {hero,owned}=readPeople();
    if(!hero)return;
    const list=[...new Set(owned)].filter(id=>ids.has(id));
    const stamp=list.join(' ');
    if(lastHero===hero.id&&previous===stamp)return;
    lastHero=hero.id;previous=stamp;scene.cast(hero,list.map(id=>ids.get(id)));
  }
  function check(){
    if(disposed)return;
    if(!sameOwner()){release();return;}
    const guided=main.hasAttribute('data-np-trial');
    const plazaReady=ready&&home.hasAttribute('data-plaza-ready')&&!home.hidden&&!guided;
    const active=plazaReady&&on;
    body.classList.toggle('ct-arena',ready&&on&&home.hidden);
    old.hidden=!plazaReady;
    const caption=on?'切回原版':'看新版';
    if(old.textContent!==caption)old.textContent=caption;
    if(!active){shut(false);if(shown)document.title=title;}
    shown=active;
    body.classList.toggle('ci-home',active);
    if(!link?.isConnected){link=byId('forest-entry');originalLabel=link?.getAttribute('aria-label');}
    if(link&&originalLabel)link.setAttribute('aria-label',active?'進入冒險':originalLabel);
    if(active){
      document.title='池東探險島';refreshPeople();
      if(main.hasAttribute('data-arrival'))window.dispatchEvent(new Event('island-lobby-ready'));
    }
    syncMotion();
  }
  old.onclick=()=>{
    shut(false);on=!on;
    try{sessionStorage.setItem(preference,on?'island':'classic');}catch{}
    check();
  };
  const state=new MutationObserver(check);
  const paint=new MutationObserver(()=>refreshPeople());
  const interruptions=new MutationObserver(syncMotion);
  function release(){
    if(disposed)return;
    disposed=true;shown=false;shut(false);l.abort();
    state.disconnect();paint.disconnect();interruptions.disconnect();
    scene.dispose();body.classList.remove('ci-home','ct-arena');
    if(originalLabel&&link)link.setAttribute('aria-label',originalLabel);
    for(const node of [land,dock,overlay,school,settings,old,...sheets.map(s=>s.link)])node.remove();
    if(document.title==='池東探險島')document.title=title;
    current=null;
  }
  current={check,refresh:refreshPeople};
  window.addEventListener('student-session-change',check,events);
  window.addEventListener('pageshow',check,events);
  document.addEventListener('visibilitychange',check,events);
  Promise.all(sheets.map(s=>s.ready)).then(()=>{
    if(disposed)return;
    if(!sameOwner()){release();return;}
    state.observe(home,{attributes:true,attributeFilter:['hidden','data-plaza-ready']});
    state.observe(main,{attributes:true,attributeFilter:['data-np-trial','data-arrival']});
    interruptions.observe(body,{attributes:true,subtree:true,attributeFilter:['open']});
    for(const b of [byId('open-profile'),byId('open-collection')])if(b)paint.observe(b,{childList:true,subtree:true,characterData:true});
    home.prepend(land,dock,school,settings,overlay);
    old.hidden=true;setup.append(old);ready=true;check();
  }).catch(release);
}
