// This module loads only after the server verifies the primary player's profile.
export function offerGuide(sameOwner){
 const worlds=document.querySelector('#home .worlds');
 if(!worlds||!sameOwner())return;
 const page='./new-player.html?v=20261219-guide1&class=main';
 const css=document.createElement('link');
 css.rel='stylesheet';css.href='./new-player.css?v=20261219-guide1';document.head.append(css);
 const link=document.createElement('a');link.href=page;link.id='new-player-home';
 link.innerHTML='<span>🐰 新手教學</span><span>棉花兔帶你玩　›</span>';
 const login=document.querySelector('#home .setup');
 if(login)login.after(link);else worlds.before(link);
 const modal=document.createElement('dialog');modal.id='new-player-invite';
 modal.setAttribute('aria-labelledby','invite-title');
 modal.innerHTML='<img src="assets/performance-v1/269d92a095f3e923.webp" alt=""><h2 id="invite-title">棉花兔帶你玩</h2><p>一起挑戰六關，去島上布置小屋吧！</p><a class="np-primary" href="'+page+'">跟我出發　›</a><button type="button">先自己玩</button>';
 document.body.append(modal);
 const seen='chidong.guide.welcome.v1';
 function remember(){try{sessionStorage.setItem(seen,'yes')}catch{}}
 function protect(e){
  if(modal.open&&!modal.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();return;}
  if((modal.contains(e.target)||link.contains(e.target))&&!sameOwner()){e.preventDefault();dispose();}
 }
 document.addEventListener('click',protect,true);
 function dispose(){document.removeEventListener('click',protect,true);modal.remove();link.remove();css.remove();try{sessionStorage.removeItem(seen)}catch{}}
 modal.querySelector('button').onclick=()=>modal.close();
 modal.onclose=remember;
 const explicit=new URL(location.href).searchParams.get('startGuide')==='1';
 let first=true;
 try{first=!sessionStorage.getItem(seen)}catch{}
 if(explicit||first){
   if(explicit){const clean=new URL(location.href);clean.searchParams.delete('startGuide');history.replaceState(null,'',clean);}
   if(!document.getElementById('home').hidden&&!document.querySelector('dialog[open]')){
     modal.showModal();remember();
   }
 }
 return dispose;
}
