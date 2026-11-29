import {ISLAND_ROUTES,islandWalkable,DESTINATIONS} from './adventure-exploration-model.js';
import {districtLayout} from './data/neighborhood-landmarks.js';
import {communityStreets} from './data/community-streets.js';

export const returnedCoinLine='喔？你說幫我撿到了一個星幣？謝謝你。這枚星幣就送給你吧！';
const DAY=86400000;
export const coinDay=(now=Date.now())=>Math.floor((now+8*3600000)/DAY);
function generator(key){
 let hash=2166136261;
 for(const ch of key)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
 return ()=>{hash=(Math.imul(hash,1664525)+1013904223)>>>0;return hash/4294967296;};
}
const groups=[[],[],[],[]];
const seen=new Set();
for(const line of ISLAND_ROUTES)for(const {x,y} of line.slice(1,-1)){
 if(!islandWalkable(x,y)||DESTINATIONS.some(p=>Math.hypot(x-p.x,y-p.y)<140)||seen.has(x+','+y))continue;
 seen.add(x+','+y);groups[0].push({scene:'map',x,y});
}
function add(group,scene,points){
 for(const [x,y] of points)groups[group].push({scene,x,y});
}
for(const [id,street] of Object.entries(communityStreets)){
 const road=districtLayout(id).trails[0];
 add(1,'field/'+id,road.slice(2,-2));
 add(2,'community/'+id,street.roads[0].slice(3,-2));
 street.homes.forEach((_,i)=>add(3,'home/'+id+'/'+i,[[43,86],[57,85],[52,79]]));
}
export function dailyGroundCoins(owner,day){
 const rng=generator('ground-coins-v1/'+owner+'/'+day),draw=list=>list[Math.floor(rng()*list.length)];
 const slots=groups.map(draw);
 const fifth=groups.flat().filter(p=>slots.every(c=>c.scene!==p.scene||Math.hypot(c.x-p.x,c.y-p.y)>(p.scene==='map'?180:9)));
 slots.push(draw(fifth));
 return slots.map((p,slot)=>({...p,day,slot}));
}
export function collectGroundCoin(state,coin,now,save){
 const day=coinDay(now),old=state.groundCoins;
 if(coin.day!==day||!Number.isInteger(coin.slot)||coin.slot<0||coin.slot>=5||old?.day>day)return false;
 const mask=old?.day===day?old.mask:0,bit=1<<coin.slot;
 if(mask&bit)return false;
 const stars=state.stars;state.stars=stars+1;state.groundCoins={day,mask:mask|bit};
 let committed=false;
 try{committed=save();return committed;}finally{
  if(!committed){state.stars=stars;if(old)state.groundCoins=old;else delete state.groundCoins;}
 }
}

export function createGroundCoins({owner,state,save,changed,toast}){
 let day=-1,slots=[],nextCheck=0;
 function today(){
  const now=Date.now();
  if(now>=nextCheck||now<nextCheck-60000){
   const value=coinDay(now);if(value!==day){day=value;slots=dailyGroundCoins(owner,day);}
   nextCheck=Math.min(now+60000,(day+1)*DAY-8*3600000);
  }
  return slots;
 }
 const available=c=>c.day===coinDay()&&!(state().groundCoins?.day>c.day)&&!(state().groundCoins?.day===c.day&&(state().groundCoins.mask&(1<<c.slot)));
 function claim(c){
  if(!available(c))return false;
  if(!collectGroundCoin(state(),c,Date.now(),save)){toast('暫時沒存好，請再點一次亮點。');return false;}
  changed();toast('✦ 星幣 +1');return true;
 }
 function layer(host,{position,near,allowed,offer}){
  const buttons=new Map();let previous='';
  return scene=>{
   const drops=scene?today().filter(c=>c.scene===scene&&available(c)):[];
   const key=scene+'|'+day+'|'+drops.map(c=>c.slot).join(',');
   if(previous!==key){
    previous=key;for(const b of buttons.values())b.remove();buttons.clear();
    for(const c of drops){
     const b=document.createElement('button');b.type='button';b.className='ground-star-dot';b.ariaLabel='撿起星幣';
     b.innerHTML='<span aria-hidden="true">✦</span>';host.append(b);buttons.set(c.slot,b);
     b.onclick=e=>{e.stopPropagation();if(!allowed()||!available(c))return;
      if(!near(c)){toast('走近亮點，再點一下。');return;}
      if(offer)offer(()=>near(c)&&available(c)&&claim(c));else claim(c);
     };
    }
   }
   for(const c of drops){const b=buttons.get(c.slot),p=position(c);b.style.left=p.x;b.style.top=p.y;}
  };
 }
 return {layer};
}
