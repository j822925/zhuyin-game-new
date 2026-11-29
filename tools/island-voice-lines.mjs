import {ZONES} from '../data/adventure-zones.js';
import {neighborhoods} from '../data/island-neighborhoods.js';
import {communityStreets} from '../data/community-streets.js';
import {FURNITURE,OUTFITS} from '../adventure-model.js';
import {SEEDS} from '../adventure-exploration-model.js';
import {RECIPES} from '../adventure-food-model.js';
import {getShopRoom,ZONE_SHOPS} from '../adventure-zone-shop-data.js';
import {SHOP_ROOMS} from '../data/adventure-shop-rooms.js';
import {QUESTS} from '../adventure-chapter-model.js';
import {returnedCoinLine} from '../adventure-ground-coins.js';
import {dialogueVoice,invitationReply,partyGoodbye,cueId} from '../data/island-dialogue-cast.js';
export function islandVoiceLines(){
 const cues=new Map();
 function add(name,...lines){
  const voice=dialogueVoice(name);
  for(const text of lines){
   const id=cueId(voice,text),previous=cues.get(id);
   if(previous&&previous.text!==text)throw Error('Conflicting dialogue '+id);
   cues.set(id,{id,voice,text});
  }
 }
 for(const z of ZONES){
  const n=neighborhoods[z.id];
  add(n.resident,...n.lines,...['joined','level','already','full'].map(o=>invitationReply(o,z.level)),partyGoodbye);
  add(z.boss,z.intro,z.transform,z.friendIntro);
  for(const h of communityStreets[z.id].homes)add(h.host,h.line,returnedCoinLine);
 }
 for(const shop of [...Object.values(ZONE_SHOPS),...Object.values(SHOP_ROOMS)]){
  add(shop.owner,shop.greeting,'小店的布置，歡迎看看！','陳列圖片還沒載入，重新進店可以再試。');
  const displays=shop.displays??getShopRoom(shop.id).displays;
  for(const {kind,id,displayOnly} of displays){
   if(displayOnly||kind==='decor')continue;
   const item=kind==='clothes'?OUTFITS.find(i=>i.id===id):kind==='furniture'?FURNITURE.find(i=>i.id===id):kind==='meal'?RECIPES[id]:SEEDS[id];
   if(Number.isFinite(item?.price))add(shop.owner,'✦ '+item.price+' 星幣 · 想購買，請找店主。');
  }
 }
 add('星河織夢師','店內穿搭展示。');add('荷葉蛙','這是免費種子的作物，可以去農場種。');
 for(const q of QUESTS){
  const z=ZONES.find(z=>z.id===q.id);
  add(z.boss,q.request,q.ending,'謝謝你！過橋後，到'+q.place+'找一找。','我等著你的好消息！去'+q.place+'看看吧。','先把手上兩件事辦好，我在這裡等你。');
  add('',q.ending,'找到了！把信物送到'+q.place+'吧。');
 }
 add('星翼女帝','還記得我的星翼嗎？一起練一場吧！','朋友，我想請你幫個忙。','長橋那頭，有一隻捲霧獸。牠把整座島藏進霧裡。','小怪想回去，居民也找不到路。','你願意走進霧裡，打敗牠，把路找回來嗎？','這顆引路星送給你。走到長橋的最尾端，起霧時就跟著它！','看，橋腳露出來了！榕樹下的小路和沙灘也看得見了。','捲霧獸的力氣變小了。遠處還有霧，但我們已經找回一段路了！','歇一歇，準備好再來。');
 add('捲霧獸','呼——誰把我的霧吹出一個洞？','我再捲一圈！','歇一歇，準備好再來。');
 add('花冠之主','是小苗的畫！我一直替牠留著一個位子。');
 add('郵差阿橘','哎呀！郵袋底下破了一個洞。陪我找回路上的兩封信，好嗎？','沿著小屋旁的路找信封吧。兩封都找到後，送到花芽原野。','你找到的兩封信都送到了！下回出門，可以帶我一起嗎？','你答出來，我就接著幫忙！','今天想怎麼出發？','我在小屋等你。','我們走吧！','信都找到了！送去花芽原野的收件籃吧。','草地上還有信封，沿著這段路找找看。');
 add('','把找回來的名牌掛回苗籃吧。','把浮子繫回船繩吧。','把帶回來的信物放好吧。','榕樹下有一籃幼苗，木牌上的字被霧打濕了。','潮灘上的小蟹圍著繩樁打轉。','你已經打贏守護者了。 要存檔再離開嗎？','這場挑戰可以留到下次繼續。 要存檔再離開嗎？','下次進來，小怪會重新出現。已經拿到的星幣和經驗會保留。','有同學想和你一起逛小島。','有同學邀請你擁抱。','有同學邀請你一起跳舞。','有同學邀請你一起玩鬼抓人。');
 for(let i=0;i<=3;i++)add('','你已經打敗 '+i+'／3 隻小怪了。 要存檔再離開嗎？');
 return [...cues.values()];
}
