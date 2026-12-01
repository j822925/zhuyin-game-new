// Rearrange the existing controls without replacing their handlers or state.
export function installAdventureControls(){
 const bar=document.querySelector('.topbar'),dock=document.querySelector('.world-actions');
 if(!bar||!dock)return;
 document.body.classList.add('adventure-polished');dock.setAttribute('aria-label','冒險工具');
 const controls={'forest-home':['🏫','學習廣場'],'trail-open':['🗺️','地圖'],'find-monster':['⚔️','挑戰'],'forest-music-toggle':['♫','音樂']};
 function refresh(){for(const [id,[icon,label]]of Object.entries(controls)){const node=document.getElementById(id);if(!node)continue;node.classList.add('adventure-control');node.dataset.uiIcon=icon;node.dataset.uiLabel=id==='forest-music-toggle'&&node.getAttribute('aria-pressed')==='false'?'靜音':label;}}
 refresh();new MutationObserver(refresh).observe(document.querySelector('.app-shell'),{childList:true,subtree:true});
}
