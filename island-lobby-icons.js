// Common, text-backed controls for the opening and the meadow.
export function el(type,cls='',label=''){
  const node=document.createElement(type);
  node.className=cls;
  if(type==='button')node.type='button';
  if(label)node.textContent=label;
  return node;
}
export function wordmark(){
  const logo=el('div','ci-logo');
  logo.setAttribute('role','img');logo.setAttribute('aria-label','池東探險島');
  logo.innerHTML='<svg viewBox="0 0 85 72" aria-hidden="true"><g stroke="#fff9dd" stroke-width="5" stroke-linejoin="round"><path d="M79 63Q37 66 23 25Q58 10 79 63" fill="#76bd42"/><path d="M74 62Q47 13 73 4Q92 31 74 62" fill="#acd63e"/><path d="M17 42l5 12 12 4-12 4-5 10-4-10L1 58l12-4Z" fill="#ffb32d"/></g><path d="M44 35l29 24" stroke="#39946a" stroke-width="4" stroke-linecap="round"/></svg>';
  for(const [i,s] of [...'池東探險島'].entries()){
    const b=el('b','',s);b.dataset.letter=s;b.style.setProperty('--i',i);b.setAttribute('aria-hidden','true');logo.append(b);
  }
  logo.insertAdjacentHTML('beforeend','<svg viewBox="0 0 74 80" aria-hidden="true"><g stroke="#fff7ce" stroke-width="4" stroke-linejoin="round"><path d="M34 4Q38 30 60 33Q38 38 34 62Q29 38 6 33Q29 28 34 4Z" fill="#ffc428"/><path d="M59 49l5 10 9 4-9 4-5 11-4-11-10-4 10-4Z" fill="#ff9555"/></g></svg>');
  return logo;
}
const paths={
  class:'<rect x="6" y="9" width="36" height="28" rx="4" fill="#eda34a"/><rect x="10" y="13" width="28" height="20" rx="2" fill="#328775" stroke="#dbffcf" stroke-width="1.4"/><path d="m13 40 3-5m19 5-3-5" stroke-width="4"/><path d="M15 27l5-8 5 8m-8-3h6m5 5h6" stroke="#fffbd7"/>',
  settings:'<path fill="#79b9cd" d="M19 4h10l1 5 4 2 5-1 5 9-4 4v3l4 4-5 8-6-1-3 2-1 5H19l-2-5-3-2-5 1-5-9 4-4v-3l-4-4 5-8 5 1 4-2z"/><circle cx="24" cy="24" r="8" fill="#fff7d9"/>',
  close:'<path d="M13 13l22 22m0-22L13 35" stroke-width="6"/>'
};
export function tool(id,title,icon){
  const b=el('button','ci-tool');b.id=id;b.title=title;b.setAttribute('aria-label',title);
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">'+paths[icon]+'</svg>';
  return b;
}
export function css(file){
  const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./'+file+'.css?v=20261231-lobby1',import.meta.url);
  const ready=new Promise((resolve,reject)=>{
    link.onload=resolve;link.onerror=()=>{link.remove();reject(Error('style unavailable'));};
  });
  document.head.append(link);return {link,ready};
}
