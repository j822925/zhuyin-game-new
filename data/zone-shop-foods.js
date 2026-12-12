import {COLLECTION_SHOP_FOODS} from './collection-foods.js';
const coastMenu = [
 [
  "star-potato",
  "海星烤薯餅",
  "sand",
  8,
  58,
  13,
  "兩塊金黃海星，用薯泥烤出酥酥的角。"
 ],
 [
  "tide-tofu",
  "潮池海菜豆腐湯",
  "sand",
  10,
  48,
  50,
  "碗裡的海菜像小小潮池，白豆腐軟嫩好入口。"
 ],
 [
  "sail-pancake",
  "風帆蔥蛋餅",
  "sand",
  12,
  82,
  27,
  "摺好的蔥蛋餅，撐起一面起司小風帆。"
 ],
 [
  "cactus-sorbet",
  "仙人掌果雪酪",
  "shell",
  12,
  58,
  56,
  "用仙人掌果皮當小碗，舀一口粉紅色的果冰。"
 ],
 [
  "shell-cake",
  "貝殼奶油小蛋糕",
  "shell",
  14,
  88,
  45,
  "小蛋糕烤出一道道貝殼紋，咬下去有奶油香。"
 ],
 [
  "squid-vermicelli",
  "小管米粉湯",
  "shell",
  16,
  90,
  65,
  "細細的米粉配上小管圈，盛在暖呼呼的湯裡。"
 ]
];
const picnicRows = [
 ["purple-rice","紫米花生飯糰","sand",8,57,16,"剖開紫色飯糰，看看裡面藏了幾顆香花生。"],
 ["seaweed-egg","海菜厚蛋燒","sand",10,66,31,"一層蛋捲一層海菜，切開來像有綠色的小漩渦。"],
 ["pumpkin-noodles","金瓜炊米粉","sand",12,81,34,"細米粉拌進金黃的南瓜絲，一筷子就能捲起一小團。"],
 ["sugar-cake","黑糖雙層糕","shell",10,51,46,"深淺兩層的黑糖糕切成小方塊，聞起來甜甜的。"],
 ["swallow-roll","海燕起司捲","shell",14,86,48,"兩角摺成海燕的翅膀，中間包著熱呼呼的起司。"],
 ["cuttlefish-soup","花枝丸清湯","shell",16,76,72,"花枝丸在清湯裡排排坐，旁邊漂著一點翠綠蔥花。"]
];
const winterRows = [
 ['ginger-yam','薑暖地瓜湯','sand',8,41,30,'薑片和地瓜一起煮，碗底還藏著一塊金黃的小方塊。'],
 ['egg-spiral','黃金蛋餅捲','sand',10,68,29,'竹葉小船裡躺著蔥花蛋餅，一圈一圈捲得剛剛好。'],
 ['turtle-cake','紅龜小粿','shell',12,83,32,'紅豆餡包進軟糯的龜殼，小烏龜坐在綠葉上。'],
 ['pumpkin-milk','金瓜豆乳','sand',12,60,55,'南瓜和豆漿打得滑滑的，上面漂著兩粒南瓜籽。'],
 ['rice-pocket','三色海苔飯角','shell',14,90,43,'拿起海苔的一角，裡面有蛋、胡蘿蔔和脆脆的小黃瓜。'],
 ['jujube-pear','紅棗燉梨盅','shell',16,81,71,'打開梨子做的小蓋子，就能舀到暖暖的梨肉和紅棗。']
];
export const islandMarketFor = zone => [
 ...picnicRows.filter(row=>row[2]===zone).map(([key])=>({kind:'meal',id:'picnic-'+key})),
 ...winterRows.filter(row=>row[2]===zone).map(([key])=>({kind:'meal',id:'winter-'+key}))
];
const winterPortions=Object.fromEntries(winterRows.map(([key,name,,price,energy,hp,description],art)=>
 ['winter-'+key,{name,price,energy,hp,description,atlas:'winterKitchen',art,ingredients:{},buyOnly:true}]));
const picnicPortions=Object.fromEntries(picnicRows.map(([key,name,,price,energy,hp,description],art)=>["picnic-"+key,{name,price,energy,hp,description,atlas:"islandMarketPicnic",art,ingredients:{},buyOnly:true}]));
export const coastMenuFor = zone => coastMenu.filter(row=>row[2]===zone).map(([key])=>({kind:'meal',id:'coast-'+key}));
const newPortions=Object.fromEntries(coastMenu.map(([key,name,,price,energy,hp,description],art)=>
 ['coast-'+key,{name,price,energy,hp,description,atlas:'coastMarket',art,ingredients:{},buyOnly:true}]));
// Shop portions reuse cooking artwork but cannot be crafted for free.
export const SHOP_FOODS={...COLLECTION_SHOP_FOODS,...newPortions,...picnicPortions,...winterPortions,
 sandSoup:{name:'暖沙大碗蔬菜湯',price:10,energy:65,hp:42,art:2,ingredients:{},buyOnly:true,description:'滿滿一大碗暖湯，湯匙一舀就有蔬菜。'},
 sandFish:{name:'海風烤魚套餐',price:14,energy:85,hp:49,art:3,ingredients:{},buyOnly:true,description:'海邊小店的烤魚，魚皮香，魚肉嫩。'},
 shellCorn:{name:'銀貝香甜玉米餐',price:12,energy:75,hp:30,art:4,ingredients:{},buyOnly:true,description:'在銀貝小店盛上一大份金黃的甜玉米。'},
};
