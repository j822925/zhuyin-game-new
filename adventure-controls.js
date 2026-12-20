// Rearrange the existing controls without replacing their handlers or state.
export function installAdventureControls(){
 const bar=document.querySelector('.topbar'),dock=document.querySelector('.world-actions');
 if(!bar||!dock)return;
 document.body.classList.add('adventure-polished');dock.setAttribute('aria-label','冒險工具');
 const controls={'forest-home':['🏫','學習廣場'],'trail-open':['🗺️','地圖'],'find-monster':['⚔️','挑戰'],'forest-music-toggle':['♫','音樂']};
 function refresh(){
  for(const [id,[icon,label]]of Object.entries(controls)){
   const node=document.getElementById(id);if(!node)continue;
   const current=id==='forest-music-toggle'&&node.getAttribute('aria-pressed')==='false'?'靜音':label;
   if(!node.classList.contains('adventure-control'))node.classList.add('adventure-control');
   if(node.dataset.uiIcon!==icon)node.dataset.uiIcon=icon;
   if(node.dataset.uiLabel!==current)node.dataset.uiLabel=current;
  }
 }
 refresh();
 const observer=new MutationObserver(records=>{
  if(records.some(r=>r.type==='attributes'?r.target.id==='forest-music-toggle':
   Array.from(r.addedNodes).some(n=>n.nodeType===1)))refresh();
 });
 observer.observe(document.querySelector('.app-shell'),{childList:true,subtree:true,attributeFilter:['aria-pressed']});
}
