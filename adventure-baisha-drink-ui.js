import {pauseSceneMusic} from './adventure-dialogue-stage.js';
import {drinks,stallArt,drinkShopName,drinkCount,buyDrink,drinkAtShop} from './adventure-baisha-drinks.js';
import {foodVitals,foodIsFull} from './adventure-food-details.js';
import {decayEnergy} from './adventure-food-model.js';
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n;};
const btn=(label,fn)=>{const b=el('button','',label);b.type='button';b.onclick=fn;return b;};
function pic(d){const i=el('img','drink-thumb');i.src=d.image;i.alt='';return i;}
export function addDrinksToBag(grid,state,vitals,canAct,consume){
 for(const [id,d] of Object.entries(drinks)){
  const count=drinkCount(state.chapter,id);if(!count)continue;
  const b=btn('',()=>consume(id));b.className='exp-food-card';
  b.append(pic(d),el('strong','',d.name+' × '+count),el('span','','體力 +'+d.energy+'　生命 +'+d.hp),el('span','food-spoon','喝一杯'));
  b.disabled=!canAct||foodIsFull(vitals);grid.append(b);
 }
}
export function showDrinkShop(api,onClose){
 const dock=el('dialog','bs-drink-shop');dock.setAttribute('aria-label',drinkShopName);
 let active=true,committing=false;
 function close(){if(!active)return;active=false;dock.close();dock.remove();onClose();}
 function render(selected=null,message=''){
  dock.replaceChildren();const state=api.state(),head=el('header'),title=el('h2','',drinkShopName);
  head.append(title,btn('回到星鹿霧原',close));dock.append(head);
  const balance=el('p','drink-balance','✦ 試玩餘額 '+state.stars+' 星幣');dock.append(balance);
  const status=el('p','drink-status',message||'老闆娘說：「走海邊的路口渴了吧？我今天調了兩款果飲！」');
  if(!message){
   const owner=el('img','drink-owner');owner.alt='';owner.src='assets/dialogue/drinks.webp';
   const speech=el('span');speech.textContent=status.textContent;status.replaceChildren(owner,speech);
   status.classList.add('drink-welcome');status.style.backgroundImage='linear-gradient(90deg,#132f3c35,#132f3cd9 28%,#132f3cec),url("'+stallArt+'")';
  }
  status.setAttribute('role','status');dock.append(status);if(!message)pauseSceneMusic(status);
  const handle=(id,how)=>{
   if(!active||committing)return;committing=true;
   const result=how==='buy'?buyDrink(api.state(),id,api.save):drinkAtShop(api.state(),id,api.save);
   committing=false;if(result==='bought'||result==='used')api.changed?.();
   const notices={bought:'買好了！'+drinks[id].name+'已放進月沙島的食物背包。',used:'喝完一杯'+drinks[id].name+'了。',full:'體力和生命都滿了，留著冒險時再喝吧。',empty:'背包裡還沒有這款飲料。',capacity:'這款飲料的背包格已滿。',insufficient:'星幣不夠，這次沒有扣款。','save-failed':'暫時沒存好。星幣和飲料都沒有變動。'};
   render(null,notices[result]||'這次沒有買到飲料。');
  };
  if(selected){
   const d=drinks[selected],box=el('section','drink-confirm');box.append(pic(d),el('h3','',d.name),el('p','','買 1 杯要 '+d.price+' 星幣，付款後剩 '+(state.stars-d.price)+' 星幣。'));
   const confirm=btn('確認購買 1 杯',()=>handle(selected,'buy'));box.append(btn('再看看',()=>render()),confirm);dock.append(box);confirm.focus();return;
  }
  const list=el('div','drink-list');dock.append(list);
  for(const [id,d] of Object.entries(drinks)){
   const count=drinkCount(state.chapter,id),card=el('section','drink-card');
   card.append(pic(d),el('h3','',d.name),el('p','',d.description),el('strong','drink-gain','體力 +'+d.energy+'　生命 +'+d.hp),el('span','','背包有 '+count+' 杯'));
   const buy=btn('買一杯 · '+d.price+' 星幣',()=>render(id));buy.setAttribute('aria-label','買'+d.name+'，'+d.price+'星幣');buy.disabled=count>=9999||state.stars<d.price;card.append(buy);
   if(count){const sip=btn('現在喝一杯',()=>handle(id,'drink'));sip.setAttribute('aria-label','現在喝'+d.name);const nutrition={...state.life.nutrition};decayEnergy(nutrition);sip.disabled=foodIsFull({...foodVitals(state),energy:nutrition.energy});card.append(sip);}
   list.append(card);
  }
  dock.append(el('p','drink-help',state.stars<8?'買一杯需要 8 星幣。也可以先看看，再回來買。':'買好可以帶走。月沙島戰鬥時點「食物」就能喝，每杯用掉一次攻擊機會。'));
  (message?head.querySelector('button'):list.querySelector('button:not(:disabled)')||head.querySelector('button')).focus({preventScroll:true});
 }
 dock.oncancel=e=>{e.preventDefault();close();};dock.onkeydown=e=>e.stopPropagation();document.body.append(dock);dock.showModal();render();return {close};
}
