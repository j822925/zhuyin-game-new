import {readGameJson,withDeadline} from './game-requests.js?v=20261220-health1';
import {practiceFragments} from './fragment-practice.js?v=20261220-health1';
import {classUrl,classStorageKey,currentClass} from './class-context.js?v=20261023-exam1';
import {createStudentSession} from './student-session.js?v=20261009-accounts1';
import {createHanziClient} from './hanzi-client.js?v=20261201-fragments1';
import {annotated,definitionParagraph,matches} from './hanzi-helper-reading.js?v=20261217-polyphone2';
import {reviewedSequence} from './pronunciation-context.js?v=20261217-polyphone2';

const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),demo=params.get('demo')==='1';
const base=new URL('.',location.href).pathname;
let storage;try{storage=sessionStorage;}catch{}
const sessions=createStudentSession({storage,key:classStorageKey('zhuyin.student-session.v1:'+base+':live')});
const owner=demo?null:sessions.read();
const belongs=()=>demo||Boolean(owner&&sessions.read()?.token===owner.token);
const guestMessage='回首頁登入學生帳號，就能把字帶到另一台平板練習。';
const client=createHanziClient({endpoint:['localhost','127.0.0.1'].includes(location.hostname)?location.origin:'https://zhuyin-api.j822925.workers.dev',classId:currentClass,getSession:()=>belongs()?owner:null});
const demoKey=classStorageKey('hanzi-helper.demo.v1:'+base);
const cache=new Map(),fonts=new Map();
let index=new Map(),book=[],loadedBook=false,bookRevision=0,selection=0,board=null,page='search',current='',rows=[],readIndex=0,backTo='search',saving=false;
$('home').href=classUrl((currentClass==='grade2'?'grade2.html':'index.html')+(demo?'?demo=1':''));
function button(label,handler){
  const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.onclick=handler;return btn;
}
async function dictionaryFile(file){
  if(!cache.has(file)){
    const request=readGameJson('data/hanzi-helper/'+file+'.json?v='+(file==='15'||file==='20'||file==='52'?'20261217-polyphone2':'20261201-book1'))
      .catch(e=>{if(cache.get(file)===request)cache.delete(file);throw e;});
    cache.set(file,request);
    if(cache.size>12)cache.delete(cache.keys().next().value);
  }
  const recent=cache.get(file);cache.delete(file);cache.set(file,recent);return recent;
}
async function ensureIndex(){
  if(index.size)return;
  const rows=await dictionaryFile('index');index=new Map(rows.map(r=>[r[0],r]));
}
async function loadFont(ch){
  const cp=ch.codePointAt(0),id=cp>65535?32:cp%32,family='HelperKai'+id;
  if(!fonts.has(id))fonts.set(id,withDeadline(()=>new FontFace(family,'url(data/hanzi-helper/kai/'+id+'.woff2)').load(),7000).then(face=>{document.fonts.add(face);return family;}).catch(()=>{fonts.delete(id);return '"BiauKai","DFKai-SB",serif';}));
  return fonts.get(id);
}
async function notebook(action,data={}){
  if(!belongs())throw Error('authentication_required');
  if(!demo)return (await client.request('helper-'+action,data)).characters;
  const set=new Set(JSON.parse(storage?.getItem(demoKey)||'[]'));
  if(action==='add')set.add(data.character);
  if(action==='remove')set.delete(data.character);
  if(action!=='book')storage.setItem(demoKey,JSON.stringify([...set]));
  return [...set];
}
function message(e){return ['authentication_required','forbidden'].includes(e?.message)?guestMessage:'連線沒有成功，請再試一次。';}
function saveLabel(){
  const saved=book.includes(current)&&belongs();
  $('save').disabled=saving;$('save').textContent=saved?'✓ 已加入練習本':'＋ 加入練習本';
  $('save').title=saved?'打開我的練習本':'加入我的練習本';
}
function leaveBoard(){
  if($('order-dialog').open)$('order-dialog').close();
  $('order-body').replaceChildren();board?.destroy();board=null;
  $('board').replaceChildren();$('ghost').hidden=true;
}
function switchPage(next){
  selection++;leaveBoard();page=next;document.body.classList.toggle('studying',page==='practice');
  for(const [id,name] of [['search-pane','search'],['book-pane','book'],['entry','entry'],['practice','practice']])$(id).hidden=name!==page;
  $('lookup').setAttribute('aria-pressed',String(page==='search'||(page==='entry'&&backTo==='search')));
  $('book').setAttribute('aria-pressed',String(page==='book'||(page==='entry'&&backTo==='book')));
  $('notice').textContent='';window.scrollTo(0,0);
}
function tile(ch,action,phone){
  const btn=button('',action);btn.setAttribute('aria-label',ch+' '+phone);
  btn.append(annotated(ch,phone));return btn;
}
function renderResults(chars,title,query=''){
  $('results-title').textContent=title;$('results').replaceChildren();
  const render=(offset)=>{
    for(const ch of chars.slice(offset,offset+36)){
      const phon=index.get(ch)[1].split(' ');
      const selected=phon.find(s=>matches(new Map([[ch,[ch,s]]]),query).length)||phon[0];
      $('results').append(tile(ch,()=>openEntry(ch,'search',selected),selected));
    }
    if(chars.length>offset+36){const more=button('看更多字',()=>{more.remove();render(offset+36);});$('results').append(more);}
  };render(0);
}
async function search(run=false){
  switchPage('search');const ticket=selection;
  try{
    await ensureIndex();if(ticket!==selection)return;
    const q=$('query').value.trim();
    if(run&&q){const found=matches(index,q);
      if(found.length===1&&index.has(q)){await openEntry(found[0],'search');return;}
      renderResults(found,found.length?'點一個字來看看':'小字典裡找不到這個字或讀音，換一個試試看。',q);
    }else renderResults([...'水花手海樂行'],'點一個字來看看');
  }catch{$('results').replaceChildren(button('重新載入',()=>search(run)));$('results-title').textContent='字典暫時無法載入。';}
}
function showBook(){
  $('book-items').replaceChildren();
  if(!belongs()){book=[];loadedBook=false;$('book-note').textContent=guestMessage;return;}
  $('book-note').textContent=book.length?(demo?'試玩練習本 · ':'')+'點一個字，開始練習。':'練習本還是空的。查到喜歡的字，點「加入練習本」。';
  for(const ch of book.filter(c=>index.has(c))){
    const wrap=document.createElement('div');wrap.className='book-item';
    wrap.append(tile(ch,()=>openEntry(ch,'book',null,true),index.get(ch)[1].split(' ')[0]));
    const remove=button('移除',()=>mutate('remove',ch));remove.setAttribute('aria-label','移除'+ch);remove.className='remove';remove.disabled=saving;
    wrap.append(remove);$('book-items').append(wrap);
  }
}
async function refreshBook(view=false){
  if(view)switchPage('book');
  if(!belongs()){book=[];loadedBook=false;saveLabel();if(page==='book')showBook();return;}
  const revision=++bookRevision;
  if(page==='book'&&!loadedBook){$('book-note').textContent='正在打開練習本…';$('book-items').replaceChildren();}
  try{await ensureIndex();const result=await notebook('book');
    if(revision!==bookRevision||!belongs())return;
    book=result;loadedBook=true;saveLabel();if(page==='book')showBook();
  }catch(e){
    if(revision!==bookRevision)return;
    if(page==='book'){$('book-note').textContent=message(e);$('book-items').replaceChildren(button('重新讀取',()=>refreshBook()));}
  }
}
async function mutate(action,ch){
  if(saving)return;
  if(!belongs()){$('save-note').textContent=guestMessage;return;}
  saving=true;saveLabel();const revision=++bookRevision;
  let failure=null;
  try{
    const next=await notebook(action,{character:ch});
    if(!belongs()){book=[];throw Error('authentication_required');}
    if(revision===bookRevision){book=next;loadedBook=true;}
    else await refreshBook();
    if(page==='entry'&&current===ch)$('save-note').textContent=demo?'已加入試玩練習本。':'已加入！換裝置登入同一個帳號也能練。';
  }catch(e){failure=message(e);}
  finally{saving=false;saveLabel();if(page==='book'&&loadedBook)showBook();if(failure)(page==='book'?$('book-note'):$('save-note')).textContent=failure;}
}
async function openEntry(ch,origin,preferred,training=false){
  switchPage('entry');backTo=origin;current=ch;rows=[];const ticket=selection;
  for(const id of ['head','readings','metrics','examples','meaning','save-note'])$(id).replaceChildren();
  $('write').disabled=true;$('save').disabled=true;$('notice').textContent='正在翻字典…';
  try{
    const chunk=await dictionaryFile(String(ch.codePointAt(0)%64).padStart(2,'0'));
    if(ticket!==selection)return;
    rows=chunk[ch];readIndex=Math.max(0,rows.findIndex(r=>r[0]===preferred));$('notice').textContent='';$('write').disabled=false;
    if(training){await practice();return;}
    showEntry();if(!loadedBook&&belongs()&&!saving)void refreshBook();
  }catch{if(ticket===selection){$('notice').replaceChildren('這一頁還沒載入。',button('重試',()=>openEntry(ch,origin,preferred,training)));}}
}
function showEntry(){
  const [reading,raw,words]=rows[readIndex];$('head').replaceChildren(annotated(current,reading));
  $('metrics').textContent=rows[0][3]+'部・共 '+Number(rows[0][4])+' 畫';$('readings').replaceChildren();
  if(rows.length>1)rows.forEach(([phone],i)=>{
    const choice=tile(current,()=>{readIndex=i;showEntry();},phone);choice.setAttribute('aria-pressed',String(i===readIndex));$('readings').append(choice);
  });
  $('meaning').replaceChildren(...raw.split(/\r?\n/).map(s=>definitionParagraph(s,index)));
  $('example-area').hidden=!words.length;$('examples').replaceChildren();
  $('example-title').textContent=words[0]?.[2]==='use'?'用法':'造詞';
  for(const [word,phones,type,example] of words){
    if(type==='use'){const line=definitionParagraph(example,index);$('examples').append(line);continue;}
    const span=document.createElement('span'),pron=reviewedSequence(word,phones.split(/\s+/));
    [...word].forEach((ch,i)=>span.append(annotated(ch,pron[i])));$('examples').append(span);
  }
  saveLabel();
}
async function practice(){
  const ch=current;switchPage('practice');const ticket=selection,kind=index.get(ch)[2];
  $('target').replaceChildren(annotated(ch,rows[readIndex][0]));$('ghost').textContent=ch;
  $('fragment-progress').textContent='';$('send-writing').disabled=true;$('trace').disabled=true;$('order').disabled=true;$('feedback').textContent='正在準備手寫格…';
  const setTraceLabel=enabled=>{$('trace').setAttribute('aria-pressed',String(enabled));$('trace').textContent=enabled?'關閉底字，自己寫':'開啟淡色底字';};
  setTraceLabel(false);
  try{
    const {createHandwriting}=await import('./hanzi-handwriting.js?v=20261220-health1');if(ticket!==selection)return;
    let ink=null,refreshSubmit=()=>{};
    const pad=createHandwriting($('board'),{traceFeedbackElement:$('feedback'),onChange:state=>{ink=state;refreshSubmit();}});board=pad;
    const reference=kind===1?await pad.load(ch):null;if(ticket!==selection)return;
    if(kind===1&&!reference)throw Error('reference_unavailable');
    $('feedback').textContent='用手指或觸控筆，在格子裡寫字。';
    $('trace').disabled=false;$('order').disabled=false;
    refreshSubmit=practiceFragments({ch,kind,pad,client,demo,owner,belongs,current:()=>ticket===selection,ink:()=>ink,isTracing:()=>$('trace').getAttribute('aria-pressed')==='true'});
    $('trace').onclick=async()=>{
      pad.cancelDemo();const on=$('trace').getAttribute('aria-pressed')!=='true';
      if(reference){pad.setTracePractice(on);if(!on)$('feedback').textContent='換你自己寫。';}
      else{
        setTraceLabel(on);refreshSubmit();
        pad.clear();$('ghost').hidden=!on;$('feedback').textContent=on?'跟著淡色底字描一遍。':'換你自己寫。';
        if(on){const font=await loadFont(ch);if(ticket===selection)$('ghost').style.fontFamily=font;}
        return;
      }
      if(ticket===selection){setTraceLabel(on);refreshSubmit();}
    };
    $('order').onclick=()=>{
      if(reference){
        pad.setTracePractice(false);setTraceLabel(false);$('feedback').textContent='看紅線怎麼走，再換你寫。';void pad.showDemo();return;
      }
      showOrder(ch,kind,rows[0][5]);
    };
    $('undo').onclick=()=>pad.undo();$('clear').onclick=()=>pad.clear();
  }catch{if(ticket===selection){leaveBoard();$('send-writing').disabled=true;$('trace').disabled=true;$('order').disabled=true;$('feedback').replaceChildren('手寫格沒有載入。',button('再試一次',practice));}}
}
function showOrder(ch,kind,sequence){
  const body=$('order-body');body.replaceChildren();$('order-title').textContent=ch+'的筆順';
  if(kind!==0){
    const origin='https://stroke-order.learningweb.moe.edu.tw/',suffix='?ID='+ch.codePointAt(0),frame=document.createElement('iframe');
    frame.src=origin+'dictFrame.jsp'+suffix;frame.title=ch+'的教育部筆順動畫';frame.referrerPolicy='no-referrer';frame.allowFullscreen=true;
    const link=document.createElement('a');link.href=origin+'dictView.jsp'+suffix;link.target='_blank';link.rel='noopener noreferrer';link.textContent='另開教育部筆順動畫';body.append(frame,link);
  }
  if(sequence){
    const heading=document.createElement('h3');heading.textContent='依序看每一筆';const list=document.createElement('ol');list.className='steps';
    [...sequence].forEach((s,i)=>{const li=document.createElement('li'),label=document.createElement('b');li.append('第 '+(i+1)+' 筆');label.textContent=['','一 橫','丨 豎','丿 撇','丶 點','乛 折'][s];li.append(label);list.append(li);});body.append(heading,list);
  }
  $('order-dialog').showModal();
}
$('finder').onsubmit=e=>{e.preventDefault();void search(true);};$('lookup').onclick=async()=>{await search();$('query').select();};
$('book').onclick=()=>refreshBook(true);$('save').onclick=()=>book.includes(current)&&belongs()?refreshBook(true):mutate('add',current);
$('write').onclick=practice;$('back').onclick=()=>backTo==='book'?refreshBook(true):openEntry(current,'search',rows[readIndex][0]);
$('close-order').onclick=()=>$('order-dialog').close();$('order-dialog').addEventListener('close',()=>$('order-body').replaceChildren());
function restore(){
  if(!belongs()&&!demo){book=[];loadedBook=false;saveLabel();if(page==='book')showBook();}
  else if(!saving&&(page==='book'||page==='entry'))void refreshBook();
}
window.addEventListener('pageshow',restore);document.addEventListener('visibilitychange',()=>{if(!document.hidden)restore();});
void search();
