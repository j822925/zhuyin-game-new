import {foodRecovery,decayEnergy} from './adventure-food-model.js';
import {playerStats} from './adventure-hero-stats.js';

export const drinkShopName='星燈涼飲舖';
export const drinks={
 cactus:{name:'仙人掌果露',price:8,energy:32,hp:28,image:'assets/baisha-shop/cactus-cup-v1.webp',description:'紫紅色的果露，酸酸甜甜。想多補一點生命，可以選這杯。'},
 kumquat:{name:'蜂蜜金桔飲',price:8,energy:50,hp:16,image:'assets/baisha-shop/kumquat-cup-v1.webp',description:'金桔片泡進蜂蜜，帶著淡淡的果香。想多補一點體力，可以選這杯。'}
};
export const drinkCount=(root,id)=>Object.hasOwn(drinks,id)&&Number.isSafeInteger(root?.baishaDrinks?.[id])?Math.max(0,Math.min(9999,root.baishaDrinks[id])):0;
// The two trial routes share one shelf. The regular release preserves the
// chapter as an opaque value, so switching releases cannot erase paid drinks.
export function setDrinkCount(root,id,n){
 const shelf={...root.baishaDrinks};if(n>0)shelf[id]=n;else delete shelf[id];
 const next={...root};if(Object.keys(shelf).length)next.baishaDrinks=shelf;else delete next.baishaDrinks;
 return next;
}
function saved(save){try{return save()===true;}catch{return false;}}
export function buyDrink(state,id,save){
 if(!state.chapter||!Object.hasOwn(drinks,id))return 'unavailable';
 const n=drinkCount(state.chapter,id),{price}=drinks[id];
 if(n>=9999)return 'capacity';
 if(!Number.isSafeInteger(state.stars)||state.stars<price)return 'insufficient';
 const root=state.chapter,balance=state.stars;
 state.stars-=price;state.chapter=setDrinkCount(root,id,n+1);
 if(saved(save))return 'bought';state.stars=balance;state.chapter=root;return 'save-failed';
}
export function drinkRecovery(life,id,hp,max){
 decayEnergy(life.nutrition);
 const gain=foodRecovery(drinks[id],life.nutrition.energy,hp,max);
 if(!gain.energy&&!gain.hp)return null;
 life.nutrition.energy+=gain.energy;return hp+gain.hp;
}
export function drinkAtShop(state,id,save){
 const root=state.chapter,n=drinkCount(root,id);if(!n)return 'empty';
 const oldLife=state.life,oldHero=state.expedition,life=structuredClone(oldLife);
 const hp=drinkRecovery(life,id,oldHero.hp,playerStats(oldHero.level).hp);if(hp===null)return 'full';
 state.life=life;state.expedition={...oldHero,hp};state.chapter=setDrinkCount(root,id,n-1);
 if(saved(save))return 'used';
 state.life=oldLife;state.expedition=oldHero;state.chapter=root;return 'save-failed';
}

export const stallArt='assets/baisha-shop/starlight-drinks-v1.webp';
export const stallFoot=[254,249];
const counter=[[171,195],[262,170],[291,183],[291,227],[194,244],[172,235]];
export const stallHit=[[156,139],[272,115],[304,133],[307,212],[298,237],[193,248],[154,233],[147,181]];
export function insideShape(x,y,polygon){
 let inside=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const [a,b]=polygon[i],[c,d]=polygon[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;}return inside;
}
export const clearOfCounter=(x,y)=>!insideShape(x,y,counter);
