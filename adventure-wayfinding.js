// Physical doors share one tap-to-identify interaction. Map gates already offer entry after walking.
const selector = 'button[data-waypoint],button.exp-return';
const externalActivation = new WeakSet();
const clamp = (n, start, end) => Math.max(start, Math.min(n, end));
const roomNames = {room:'暖陽村',bedroom:'客廳',kitchen:'客廳',bathroom:'臥室'};
export function markWaypoint(button,name,direction='in') {
  button.dataset.waypoint = direction;
  if (name) { button.dataset.wayName = name;if(!button.getAttribute('aria-label'))button.setAttribute('aria-label','前往'+name); }
  return button;
}
export function activateWaypoint(button) {
  if (!button || button.disabled || button.hidden) return;
  externalActivation.add(button);
  try { button.click(); } finally { externalActivation.delete(button); }
}
const staticDoors = [
  ['house-button','我的小屋'],['room-kitchen','廚房'],['room-bedroom','臥室'],['room-bathroom','衛浴'],['room-exit','', 'out'],
  ['trail-sign','星光林地'],['farm-sign','向日葵農場'],['pond-sign','微光池塘'],['farm-exit','暖陽村','out'],
];
const collides=(a,b)=>a.x<b.right+6&&a.x+a.width>b.left-6&&a.y<b.bottom+6&&a.y+a.height>b.top-6;
export function placeArrivalLabel(width,height,size,obstacles,left=12,top=12) {
  // Find the first clear strip near the upper-left corner, including safe space for the nearest exit.
  const right=Math.max(left,width-left-size.width), bottom=Math.max(top,height-size.height-8);
  const xs=[left,...obstacles.map(r=>Math.ceil(r.right+10)).filter(x=>x>left&&x<=right&&x<width*.52)].sort((a,b)=>a-b);
  const ys=[top,...obstacles.map(r=>Math.ceil(r.bottom+9)).filter(y=>y>top&&y<height*.55&&y<=bottom)].sort((a,b)=>a-b);
  for(const y of ys)for(const x of xs)if(!obstacles.some(r=>collides({x,y,...size},r)))return {x,y};
  return {x:left,y:clamp(top+65,top,bottom)};
}
export function installWayfinding() {
  document.body.classList.add('island-wayfinding');
  for (const [id,name,direction] of staticDoors) {
    const button=document.getElementById(id);if(button)markWaypoint(button,name,direction);
  }
  const gallery=document.querySelector('.gallery-kitchen-door');
  if(gallery){gallery.id='room-gallery';markWaypoint(gallery,'展示室');document.getElementById('map-stage').append(gallery);}
  let selected=null,confirm=null,label=null,labelTimer,remountFrame,resizeFrame,gestureDoor=null;
  function clearChoice(){
    if(selected){selected.removeAttribute('aria-expanded');delete selected.dataset.waySelected;}
    selected=null;confirm?.remove();confirm=null;
  }
  function clearLabel(){clearTimeout(labelTimer);cancelAnimationFrame(remountFrame);label?.remove();label=null;}
  function nameOf(button){
    if(button.id==='room-exit')return roomNames[document.getElementById('world')?.dataset.area]||'暖陽村';
    if(button.matches('.exp-return'))return '西嶼大地圖';
    return button.dataset.wayName||button.getAttribute('aria-label')||'入口';
  }
  function setConfirmPosition(){
    if(!confirm||!selected)return;
    if(!selected.isConnected||!selected.getClientRects().length){clearChoice();return;}
    const anchor=selected.getBoundingClientRect(),w=confirm.offsetWidth,h=confirm.offsetHeight;
    const x=clamp(anchor.left+(anchor.width-w)/2,8,innerWidth-w-8);
    const y=anchor.top>h+15?anchor.top-h-4:clamp(anchor.bottom+4,8,innerHeight-h-8);
    confirm.style.left=x+'px';confirm.style.top=y+'px';
  }
  function openChoice(button){
    clearChoice();clearLabel();selected=button;selected.dataset.waySelected='true';selected.setAttribute('aria-expanded','true');
    confirm=document.createElement('button');confirm.type='button';confirm.className='way-confirm';
    confirm.textContent=nameOf(button)+'　›';confirm.setAttribute('aria-label','前往'+nameOf(button));
    confirm.onclick=()=>{const door=selected;clearChoice();if(door?.isConnected&&door.getClientRects().length)activateWaypoint(door);};
    (button.closest('dialog[open]')||document.body).append(confirm);
    setConfirmPosition();confirm.focus({preventScroll:true});
  }
  const hintControl=e=>selected&&e.target.closest?.('#adventure-tutorial,#adventure-tutorial-replay');
  document.addEventListener('click',e=>{
    if(confirm?.contains(e.target)||hintControl(e))return;
    const door=e.target.closest?.(selector);
    // The pinch camera dispatches button.click() on pointerup. Safari and Chrome
    // can then deliver the native click for that same tap to document capture.
    if(gestureDoor&&e.detail>0&&(gestureDoor===door||gestureDoor.closest('.exp-field')===e.target.closest?.('.exp-field'))){
      gestureDoor=null;e.preventDefault();e.stopImmediatePropagation();return;
    }
    if(door&&!e.isTrusted&&e.detail===0&&door.closest('.exp-field'))gestureDoor=door;
    if(!door||externalActivation.has(door)||door.dataset.waypoint==='map'){clearChoice();return;}
    if(door===selected){clearChoice();return;}
    e.preventDefault();e.stopImmediatePropagation();openChoice(door);
  },true);
  document.addEventListener('pointerdown',e=>{
    gestureDoor=null;
    // Removing the selected door moves the hint card between touch-down and
    // click. Keep the choice while the learner replays or pauses the hint.
    if(hintControl(e))return;
    if(selected&&!confirm?.contains(e.target)&&!selected.contains(e.target))clearChoice();
  },true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&selected){const b=selected;clearChoice();b.focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation();}},true);
  const navControls='.topbar button,.topbar a,.exp-header button,.shop-room-header button,#island-shop header button,#island-visits header button,.gallery-room header button,#adventure-test-release,button[data-waypoint],button.exp-return';
  function locateLabel(){
    if(!label?.isConnected)return;
    const host=label.closest('dialog')||document;
    const boxes=Array.from(host.querySelectorAll(navControls),n=>n.getBoundingClientRect()).filter(b=>b.width&&b.height&&b.right>0&&b.bottom>0&&b.top<innerHeight*.55&&b.left<innerWidth*.6);
    const left=parseFloat(getComputedStyle(label).getPropertyValue('scroll-margin-left'))||12;
    const safeTop=parseFloat(getComputedStyle(label).getPropertyValue('scroll-margin-top'))||12;
    const p=placeArrivalLabel(innerWidth,innerHeight,{width:label.offsetWidth,height:label.offsetHeight},boxes,left,safeTop);
    label.style.left=p.x+'px';label.style.top=p.y+'px';label.style.visibility='visible';
  }
  document.addEventListener('island-place-arrived',e=>{
    if(!e.detail?.name)return;
    clearChoice();clearLabel();
    const galleryRoom=e.detail.host?.closest?.('dialog.gallery-room');
    if(galleryRoom){
      const exit=[...galleryRoom.querySelectorAll('header button')].find(b=>b.textContent==='回廚房');
      if(exit){markWaypoint(exit,'廚房','out');galleryRoom.querySelector('.gallery-floor').append(exit);}
    }
    const announced=document.createElement('div');announced.className='way-arrival';announced.setAttribute('role','status');
    label=announced;
    remountFrame=requestAnimationFrame(()=>{
      const host=e.detail.host?.closest?.('dialog[open]')||document.body;
      host.append(announced);announced.textContent=e.detail.name;locateLabel();
      // The expedition re-renders its modal on actions. A detached label should stay detached.
      labelTimer=setTimeout(clearLabel,3000);
    });
  });
  window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{setConfirmPosition();locateLabel();});});
  document.addEventListener('close',e=>{if(selected&&!selected.closest('dialog')?.open&&e.target.contains(selected))clearChoice();},true);
}
