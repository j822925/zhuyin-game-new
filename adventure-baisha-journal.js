// One labelled, touch-sized control in the main dock and each walkable modal.
// The star and ribbon are part of the button, so they need no separate download.
export function journalButton(open){
 const book=document.createElement('button');
 book.type='button';book.className='post-journal';book.title='任務手冊';
 book.setAttribute('aria-label','任務手冊');
 book.setAttribute('aria-haspopup','dialog');
 book.innerHTML=`<svg aria-hidden="true" focusable="false" width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="#613e26" stroke-width="1.6" stroke-linejoin="round">
 <path fill="#fff0b2" d="M9 5h21v25H9a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z"/>
 <path fill="#32857b" d="M9 3h21v23H9a3 3 0 0 0-3 3V6a3 3 0 0 1 3-3Z"/>
 <path d="M11 4v21M28 27v2" stroke="#ffd580"/>
 <path d="m20 8 2.1 4.1 4.6.8-3.3 3.3.7 4.6-4.1-2.2-4.2 2.2.9-4.6-3.4-3.3 4.6-.8Z" fill="#ffda6f" stroke="#ffeaa1" stroke-width="1"/>
 <path fill="#db5535" d="M20 27h6v7l-3-2-3 2Z" stroke-width="1.1"/>
 </svg><span>任務手冊</span>`;
 book.onclick=()=>{if(book.isConnected&&!book.hidden)open();};
 return book;
}

export function installJournal({unlocked,openWorld,openField}){
 const fields='dialog:is(#expedition,#island-shop,#island-visits,.gallery-room,#island-harbor,#life-dialog,#visited-map)';
 const watched=new WeakSet();
 const book=journalButton(()=>{if(unlocked())openWorld();});
 book.id='bs-post-start';book.classList.add('adventure-control');
 const place=host=>{
  const current=host.querySelector('.post-field-book');
  if(!host.open||!unlocked()){current?.remove();return;}
  const bag=host.querySelector('header button[aria-label="打開背包"]')||
    [...host.querySelectorAll('header button')].find(b=>!b.hidden&&b.textContent.startsWith('🎒'));
  const button=current||journalButton(()=>{if(host.open&&unlocked())openField();});
  button.classList.add('post-field-book');
  if(bag){
   if(bag.previousElementSibling!==button)bag.before(button);
  }else if(button.parentElement!==host)host.append(button);
 };
 function refresh(){
  const bag=document.getElementById('island-bag-open');
  if(!unlocked())book.remove();
  else if(bag&&bag.previousElementSibling!==book)bag.before(book);
  document.querySelectorAll(fields).forEach(host=>{
   if(!watched.has(host)){
    watched.add(host);
    new MutationObserver(()=>place(host)).observe(host,{childList:true,attributes:true,attributeFilter:['open']});
   }
   if(host.open)place(host);
  });
 }
 new MutationObserver(refresh).observe(document.body,{childList:true});
 refresh();
 return refresh;
}
