import {ALBUM_FURNITURE} from './home-album-products.js';
import {DISPLAY_CASES} from './home-displays.js';
// New decorations are stocked by the shop that matches their use.
const goods = [
  ['craftCounter','moss-cloche','玻璃罩苔景盆','bud','daisy',35,49,38,23,true],
  ['craftCounter','snail-maze','蝸牛繞珠臺','stone','honey',40,52,54,27,true],
  ['craftCounter','lighthouse-light','小燈塔投影燈','port','ocean',60,57,38,25,true],
  ['craftCounter','shell-kalimba','貝紋拇指琴','sail','fox',45,37,43,23,true],
  ['craftCounter','pet-fountain','海浪陶瓷水碗','whale','ocean',30,33,58,30,false],
  ['craftCounter','velvet-stool','孔雀藍絲絨圓凳','watch','moon',75,73,87,48,false],
  ['harborObjects','clay-vase','花磚鏤空陶瓶','bud','daisy',30,52,36,22,true],
  ['harborObjects','cable-car','木製小纜車','stone','fox',35,41,46,26,true],
  ['harborObjects','glass-wave','海浪玻璃鎮紙','shell','ocean',30,35,39,21,true],
  ['harborObjects','record-player','薄荷綠唱片機','port','daisy',75,52,61,32,true],
  ['harborObjects','puffin','海鸚娃娃','bridge','ocean',50,47,41,25,true],
  ['harborObjects','moon-mobile','紫晶月牙擺鐘','deep','moon',55,58,40,24,true]
];
export const WORKSHOP_FURNITURE=goods.map(([atlas,key,name,shopZone,style,price,height,fw,fh,small],i)=>({
  id:'workshop-'+key, name, shopZone, style, price, height, fw, fh, small,
  zoneShop:true, priceVersion:'20261212', atlas, index:i%6
}));
export const workshopProducts=zone=>[...WORKSHOP_FURNITURE,...DISPLAY_CASES,...ALBUM_FURNITURE].filter(f=>f.shopZone===zone).map(({id})=>({id,kind:'furniture'}));
