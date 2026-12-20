// Presentation only: retain each link destination, click handler, disabled state and login.
import './class-context.js?v=20261023-exam1';
const art=new URL('./assets/ui/',import.meta.url);
export const NAV_TARGETS=[
 ['a[data-child-home],.child-ui a.brand,button#home,button#leave,#race-leave,#back-home,#confirm-leave,#race-exit,[data-child-home-button]','home','回首頁'],
 ['#collection-close,#profile-close','back','回遊戲'],
 ['.star-prize-close,.star-prize-done,#exchange-cancel','back','回收藏'],
 ['#pin-cancel,#login-guide-close,#join-close','back','返回'],
 ['[data-tutor-return]','back','回去作答'],
 ['#stay,#race-stay','play','繼續玩']
];
const selector=NAV_TARGETS.map(([match])=>match).join(',');
function decorateButton(node){
  const target=NAV_TARGETS.find(([match])=>node.matches(match));
  if(!target)return;
  const [,kind,label]=target;
  const icon=node.querySelector(':scope > .child-nav-icon'),text=node.querySelector(':scope > .child-nav-label');
  if(icon?.dataset.kind===kind&&text?.textContent===label&&node.childNodes.length===2&&node.classList.contains('child-nav')&&node.getAttribute('aria-label')===label)return;
  node.classList.add('child-nav');
  const previous=node.getAttribute('aria-label');
  if(previous&&!node.dataset.navigationOriginalLabel)node.dataset.navigationOriginalLabel=previous;
  node.setAttribute('aria-label',label);
  const badge=document.createElement('span');badge.className='child-nav-icon';badge.dataset.kind=kind;badge.setAttribute('aria-hidden','true');
  const img=document.createElement('img');img.src=new URL('nav-'+kind+'.svg',art).href;img.alt='';img.width=44;img.height=44;badge.append(img);
  const caption=document.createElement('span');caption.className='child-nav-label';caption.textContent=label;node.replaceChildren(badge,caption);
}
export function decorateNavigation(root=document){
 for(const node of root.querySelectorAll(selector))decorateButton(node);
}
function start(){
 decorateNavigation();
 // Dialogs and the online end-of-room button are created after page load.
 const observer=new MutationObserver(records=>{
  const changed=new Set();
  for(const record of records){
   const target=record.target;
   if(target.matches?.(selector))changed.add(target);
   for(const node of record.addedNodes){
    if(node.nodeType!==1||!node.isConnected)continue;
    if(node.matches(selector))changed.add(node);
    if(node.childElementCount)for(const child of node.querySelectorAll(selector))changed.add(child);
   }
  }
  for(const node of changed)if(node.isConnected)decorateButton(node);
 });
 observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-child-home-button']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
