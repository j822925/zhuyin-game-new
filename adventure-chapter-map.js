import {openRoads} from './adventure-chapter-model.js';
import {HEIGHT,WIDTH,WORLD_SCALE,places,makeTerrain} from './adventure-shore-terrain.js';
import {mountWalk} from './adventure-shore-walk.js';
import {missions,startingFoot,missionGround} from './data/baisha-places.js';
import {shoreEnemies} from './data/baisha-enemies.js';
import {floorRoute} from './adventure-floor-route.js';
import {drinkShopName,stallArt,stallFoot,stallHit,clearOfCounter} from './adventure-baisha-drinks.js';

const icons={fog:'✦',bud:'🌱',sand:'⚓',stone:'◆',sail:'⚑',shell:'🐚',whale:'☾',watch:'⚑',port:'☼',deep:'✧'};
const site=(id,name,xy,icon)=>({id,name,xy,icon});
export function mountShore(host,api){
 const c=api.chapter(),terrain=makeTerrain(c),cleared=c.phase==='clear';
 const pins=[site('s0','回星門長橋',places.s0,'↩'),site('shop','建屋材料行',places.shop,'⌂')];
 if(cleared||c.stars>=3)pins.push(site('fog',missions.fog.place,places.s3,icons.fog));
 else{const id='s'+(c.stars+1);pins.push(site(id,'引路星',places[id],'✦'));}
 for(const id of openRoads(c))pins.push(site(id,missions[id].place,places[id],icons[id]));
 const spawn=places.s0;
 for(const pin of pins){
   pin.enter=!/^s[12]$/.test(pin.id);pin.star=pin.name==='引路星';pin.waypoint=pin.star||pin.id==='s0';
 }
 return mountWalk(host,{id:'shore',name:'月沙島',w:WIDTH,h:HEIGHT,zoom:3.35,spawn,
  image:'assets/exploration/baisha-shore-v1.webp',...terrain,pins,discover:165,reach:26,actor:144/WORLD_SCALE,speed:420/WORLD_SCALE,
  hint:cleared?'沿著道路走到路口。打開任務手冊可以聽行程。':c.stars===3?'沿著路走到星鹿霧原。':'在白霧邊找找發光的引路星。',blockedHint:'白霧和海水擋住了去路。試著走走亮處。'},api);
}
export function mountMission(host,id,api){
 const shop=id==='shop',m=missions[id],c=api.chapter(),step=c.quests[id],sealed=id==='fog'?c.phase==='clear':step==='item'||step==='done';
 const name=shop?'建屋材料行':m.place,pins=[site('exit','回月沙島大地圖',startingFoot,'↩')];
 pins[0].enter=true;
 const active=!shop&&(id==='fog'?c.stars===3:step==='active');
 const drinksOpen=id==='fog'&&sealed;
 if(drinksOpen)pins.push({...site('cooler',drinkShopName,stallFoot,'🥤'),enter:true,hit:stallHit});
 if(shop)pins.push(site('counter','木工櫃檯',[355,178],'⌂'));
 else{
  if(!sealed){
   const p=site('foe',api.opponent?.name??shoreEnemies[id].name,m.foe,'✦');
   p.enter=true;p.sprite=api.opponent?.image??'assets/baisha-minions/'+id+'.webp';pins.push(p);
  }
  if(sealed){
   pins.push({...site('goal',m.object,m.goal,'✧'),enter:true});
   // Keep the cleared path and its drink stall open during a rematch.
   if(api.opponent&&(!c.battle||c.battle.id===id)){
    const label=c.battle?'繼續挑戰':'再戰'+api.opponent.name;
    pins.push({...site('rematch',label,drinksOpen?[331,323]:m.foe,'⚔'),enter:true});
   }
  }
 }
 for(const p of pins)p.waypoint=p.id==='exit'||p.id==='counter'||p.id==='cooler'||p.id==='goal'||p.id==='foe'&&active;
 const ok=(x,y)=>missionGround(id,x,y,!shop&&!sealed)&&(!drinksOpen||clearOfCounter(x,y));
 const path=(x,y,tx,ty)=>floorRoute({x,y},{x:tx,y:ty},512,512,8,ok).map(p=>[p.x,p.y]);
 const hint=api.opponent?(sealed?'走近「'+m.object+'」看看。':active?'走近「'+api.opponent.name+'」看牠的光，提同色的星燈。':'回星風島問問守護者，看看誰認得'+api.opponent.name+'。'):
  shop?'點材料行師傅，或走到木工櫃檯和他說話。':sealed?'走過剛才妖怪守住的地方，找找任務物件。':active?'走近攔路的妖怪，和夥伴一起封印牠。':'這裡有妖怪。星風島的守護者可能知道原因。';
 const blockedHint=!sealed&&!shop?(api.opponent?api.opponent.name+'守著前面的路。':'這一帶的霧還很濃。妖怪守在前方。'):'這裡走不過去，試試旁邊的空地。';
 return mountWalk(host,{id,name,w:512,h:512,zoom:1.6,spawn:startingFoot,image:drinksOpen?stallArt:'assets/baisha-missions/'+id+'.webp',ok,path,pins,keeper:shop,
  ...(!shop&&!sealed?{visibility:(_x,y)=>Math.max(.42,Math.min(1,.70+(y-m.foe[1]+16)/120))}:{}),discover:160,reach:27,actor:51,speed:78,hint,blockedHint},api);
}
