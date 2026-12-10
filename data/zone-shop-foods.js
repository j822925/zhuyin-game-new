import {COLLECTION_SHOP_FOODS} from './collection-foods.js';
// Shop portions reuse cooking artwork but cannot be crafted for free.
export const SHOP_FOODS={...COLLECTION_SHOP_FOODS,
 sandSoup:{name:'暖沙大碗蔬菜湯',price:10,energy:65,hp:42,art:2,ingredients:{},buyOnly:true,description:'滿滿一大碗暖湯，湯匙一舀就有蔬菜。'},
 sandFish:{name:'海風烤魚套餐',price:14,energy:85,hp:49,art:3,ingredients:{},buyOnly:true,description:'海邊小店的烤魚，魚皮香，魚肉嫩。'},
 shellCorn:{name:'銀貝香甜玉米餐',price:12,energy:75,hp:30,art:4,ingredients:{},buyOnly:true,description:'在銀貝小店盛上一大份金黃的甜玉米。'},
};
