const dishes = [
  ['berry-crescent', '藍莓月牙鬆餅', 70, 55, '彎彎的鬆餅像月亮，配著酸甜的小藍莓。'],
  ['sushi-boat', '海苔小船壽司', 85, 46, '海苔圍著白飯，做成一艘小船。'],
  ['pumpkin-lion', '南瓜小獅飯糰', 95, 53, '金黃的南瓜飯糰，捏成小獅子的模樣。'],
  ['tomato-pinwheel', '番茄風車蛋捲', 80, 57, '蛋捲和番茄排成了小風車。'],
  ['corn-cloud', '玉米雲朵蒸糕', 75, 46, '玉米蒸糕軟綿綿，像一朵小雲。'],
  ['berry-book', '草莓書本三明治', 90, 56, '兩片麵包夾著草莓，像合起來的小書。'],
  ['turtle-bread', '抹茶小龜麵包', 85, 47, '小烏龜的麵包殼，帶著淡淡的茶香。'],
  ['sunflower-jelly', '柚香向日葵果凍', 70, 66, '花朵形的果凍，輕輕一動就搖呀搖。'],
  ['fish-pastry', '小魚紅豆燒', 80, 51, '掰開小魚形的餅皮，裡面是甜紅豆。'],
  ['pepper-pasta', '彩椒螺旋麵盅', 100, 62, '捲捲的麵條裡，拌著一塊塊彩椒。']
];
const furnishings = [
  ['pencil-stool', '鉛筆小木凳', 84, 76, 46],
  ['whale-bookends', '鯨尾書擋', 62, 75, 34, {small:true}],
  ['acorn-rack', '橡果掛帽架', 146, 78, 38],
  ['boat-shelf', '帆船小書架', 123, 110, 43],
  ['pencil-cup', '彩虹鉛筆筒', 56, 48, 26, {small:true}],
  ['letter-bin', '信封收納籃', 65, 70, 38],
  ['mushroom-lamp', '蘑菇閱讀燈', 81, 60, 35, {small:true}],
  ['cloud-board', '雲朵留言板', 86, 124, 15, {wall:true}],
  ['melon-mat', '西瓜半圓地墊', 65, 145, 74, {flat:true}],
  ['house-calendar', '小屋翻頁桌曆', 59, 70, 30, {small:true}]
];
const mealSheets = [
  ['classMeals', dishes],
  ['classSnacksA', [
    ['pineapple-square','鳳梨小方酥',85,55,'方方的酥皮裡，包著酸甜的鳳梨。'],
    ['pearl-pudding','黑糖珍珠奶酪',90,72,'滑滑的奶酪配黑糖，一匙還能舀到小珍珠。'],
    ['sesame-bun','芝麻螺旋花捲',85,45,'香香的芝麻藏在一圈圈的麵皮裡。'],
    ['orange-agar','橘瓣寒天',70,64,'透亮的寒天裡，看得到一瓣瓣橘子。'],
    ['bear-paw-cookie','可可熊掌餅',80,48,'可可餅乾像小熊的腳印，咬一口脆脆的。'],
    ['taro-bites','香芋小丸子',90,60,'小丸子圓滾滾，每一口都有芋頭香。'],
    ['lemon-honey-cake','蜂蜜檸檬蛋糕',95,74,'軟軟的蛋糕，有蜂蜜的甜和檸檬的酸。'],
    ['apple-rose-tart','蘋果玫瑰塔',100,80,'薄薄的蘋果片，在餅皮裡開成一朵花。'],
    ['red-bean-dorayaki','紅豆銅鑼燒',90,58,'兩片圓圓的餅，中間夾著軟甜的紅豆。'],
    ['nori-rice-bars','海苔米香棒',75,44,'一粒粒米香碰上海苔，咬起來喀啦喀啦。']
  ]],
  ['classSnacksB', [
    ['osmanthus-dumplings','桂花小湯圓',95,76,'小湯圓泡在甜湯裡，飄出淡淡桂花香。'],
    ['banana-choc-pop','香蕉可可冰棒',80,61,'冰冰涼涼的一口，有香蕉和可可的香味。'],
    ['strawberry-puff','草莓鮮奶泡芙',90,67,'輕輕的泡芙殼，包著草莓和奶餡。'],
    ['scallion-palmier','香蔥蝴蝶酥',80,48,'酥皮像蝴蝶的翅膀，帶著鹹鹹的蔥香。'],
    ['carrot-bunny-bun','胡蘿蔔兔耳饅頭',85,49,'用紅蘿蔔做的饅頭，冒出兩隻小兔耳朵。'],
    ['sesame-yam-chips','芝麻地瓜脆片',75,45,'薄薄的地瓜片上，點著一粒粒芝麻。'],
    ['mango-sago','芒果椰奶西米露',100,82,'一匙椰奶裡，有甜芒果和圓圓的西米。'],
    ['peanut-sandwich','花生夾心餅',85,52,'兩片脆餅合起來，中間是香濃的花生餡。'],
    ['candied-grapes','葡萄糖葫蘆',75,60,'一串葡萄裹著亮亮的糖衣，外脆內甜。'],
    ['cactus-gummies','仙人掌雙色軟糖',70,63,'兩種顏色的仙人掌軟糖，嚼起來有彈性。']
  ]],
  ['classHarborTreats', [
    ["pencil-biscuits","彩筆餅乾棒",82,51,"三支餅乾裹上不同顏色的糖霜，一口咬下喀滋響。"],
    ["melody-jelly","彩虹音符果凍",72,77,"兩顆彩色音符輕輕晃，好像要唱起歌。"],
    ["whale-bun","小鯨藍莓麵包",93,52,"圓圓的藍莓麵包，後面翹著小鯨魚尾巴。"],
    ["star-pizza","星圖水果披薩",100,84,"把鳳梨星星排在草莓和奇異果中間，像一幅星圖。"],
    ["pear-bells","香梨鈴鐺布丁",76,80,"兩座金黃小布丁，梨葉是小鈴鐺的把手。"],
    ["sunny-curry","太陽蛋咖哩飯",98,71,"紅蘿蔔排成陽光，圍著蛋黃和香濃的咖哩。"]
  ]],
  ["classGardenPicnic", [
    ["ladybug-tomato","番茄瓢蟲飯球",90,57,"小番茄披著芝麻斑點，在白飯上變成一隻小瓢蟲。"],
    ["butterfly-dumpling","紫薯蝴蝶餃",79,73,"兩片紫色餃皮捏成翅膀，咬開是綿綿的地瓜餡。"],
    ["sprout-mousse","豆苗花盆慕斯",74,86,"挖開巧克力餅乾碎，底下藏著滑順的慕斯。小花盆也可以吃。"],
    ["lotus-rice","荷葉青豆米糕",97,53,"掀開荷葉，青豆和米糕還帶著葉子的香氣。"],
    ["hedgehog-pastry","刺蝟芝麻酥",88,61,"小刺蝟的背上排滿香芝麻，酥酥的刺也能吃。"],
    ["pinecone-tart","松果杏仁塔",92,82,"烤香的杏仁片一層疊一層，拼出一顆小松果。"]
  ]],
  ["classSkyPicnic", [
    ["rocket-toast","火箭起司吐司",98,54,"番茄是火箭尖尖的頭，旁邊兩片起司是它的小翅膀。"],
    ["saturn-bagel","土星南瓜貝果",95,59,"南瓜貝果外面繞一圈奶油餅乾，像土星戴著大帽子。"],
    ["snowcap-yogurt","雪山藍莓優格",73,88,"尖尖的小雪山是冰涼優格，山腳下躺著幾顆藍莓。"],
    ["comet-crepe","流星芒果可麗餅",87,72,"薄餅摺出長長的尾巴，最前面是一顆芒果星星。"],
    ["balloon-cake","熱氣球莓果蛋糕",100,89,"莓果和鮮奶油排成氣球條紋，底下還吊著小餅乾籃。"],
    ["aurora-roll","極光雙色冰卷",78,83,"薄荷綠和淡紫色的冰淇淋，捲成兩圈小極光。"]
  ]],
  ["classHarborPicnic", [
    ["lighthouse-lasagna","燈塔番茄千層麵",100,79,"麵皮、番茄和起司交替疊高，做出一座紅白燈塔。"],
    ["penguin-onigiri","企鵝海苔飯糰",94,55,"海苔是企鵝的小外套，胡蘿蔔變成嘴巴和腳丫。"],
    ["corn-crab","螃蟹玉米可樂餅",96,62,"玉米藏在金黃的薯餅裡，紅甜椒變成兩隻蟹螯。"],
    ["coral-wafers","珊瑚草莓脆棒",82,67,"粉紅色的草莓脆棒分出小枝，看起來像海底的珊瑚。"],
    ["seal-mochi","海豹牛奶麻糬",75,85,"白白的牛奶麻糬捏出小鰭，兩隻小海豹擠在一起。"],
    ["treasure-toast","寶箱地瓜吐司",99,87,"掀開吐司寶箱，裡面的金塊原來是一顆顆烤地瓜。"]
  ]]
];
mealSheets.push(
  ['classLantern', [
    ['taro-bunny','小兔芋泥包',94,58,'兩隻長耳朵從蒸籠裡冒出頭，咬開是紫色的芋泥。'],
    ['goldfish-dumpling','金魚地瓜餃',86,72,'兩隻金魚搖著小尾巴，橘色的外皮是地瓜做的。'],
    ['blossom-tangyuan','小花湯圓',76,87,'白色花瓣圍著粉紅花心，在甜湯裡開成小花。'],
    ['sesame-bridge','芝麻小拱橋',96,68,'芝麻薄餅架起一座橋，橋下是開心果碎做的小島。'],
    ['edamame-frog','毛豆小蛙飯糰',98,56,'毛豆泥染綠了飯糰，小青蛙還戴著胡蘿蔔領結。'],
    ['berry-lantern','草莓燈籠蛋糕',97,89,'草莓蛋糕繞上金黃糖線，輕輕提起糖做的小把手。']
  ]],
  ['classMusic', [
    ['toast-bus','吐司校車',96,58,'吐司校車開來了！香蕉當車輪，藍莓果醬畫出小車窗。'],
    ['taro-shell','紫薯貝殼泥',77,86,'紫色地瓜泥捲成海螺，沿著彎彎的紋路舀一口。'],
    ['snail-roll','蝸牛肉桂捲',91,65,'小蝸牛背著肉桂捲外殼，兩隻餅乾觸角朝前伸。'],
    ['sesame-drums','小鼓銅鑼燒',96,67,'餅皮夾著紅豆餡，旁邊兩根餅乾棒是迷你鼓槌。'],
    ['mango-boat','芒果帆船優格杯',79,88,'芒果做的小船浮在優格上，杯底還有一層金黃果泥。'],
    ['rainbow-bento','彩虹蔬菜飯盒',100,87,'甜甜的南瓜、毛豆和紫高麗菜，一排排在米飯上架起彩虹。']
  ]]
);
const furnitureSheets = [
  ['classFurniture', furnishings],
  ['classDecorA', [
    ['ladybug-note-clip','瓢蟲便條夾',50,40,24,{small:true}],
    ['rainboot-planter','雨靴小花盆',69,55,32,{small:true}],
    ['paper-plane-weight','紙飛機鎮紙',37,53,27,{small:true}],
    ['orange-wall-clock','橘子切片壁鐘',73,65,12,{wall:true}],
    ['pinwheel-stand','彩色風車擺件',70,50,28,{small:true}],
    ['bear-tape-measure','小熊捲尺',45,44,25,{small:true}],
    ['pigeon-mailbox','信鴿小郵筒',67,55,34,{small:true}],
    ['crab-glasses-stand','螃蟹眼鏡架',52,63,30,{small:true}],
    ['pebble-stack','彩石疊疊樂',57,44,27,{small:true}],
    ['puppy-doorstop','小狗門擋',54,67,36]
  ]],
  ['classDecorB', [
    ['goose-tissue-case','白鵝面紙套',58,64,32,{small:true}],
    ['checker-footstool','棋盤格小腳凳',59,68,42],
    ['raindrop-mobile','雨滴小吊飾',72,66,12,{wall:true}],
    ['lotus-soap-dish','荷葉肥皂碟',37,48,25,{small:true}],
    ['snail-tape-holder','蝸牛膠帶臺',53,57,31,{small:true}],
    ['onigiri-cushion','海苔飯糰抱枕',60,63,38],
    ['starfish-photo-stand','海星相片架',64,50,29,{small:true}],
    ['striped-spinning-top','彩紋木陀螺',45,40,24,{small:true}],
    ['teacup-birdbath','茶杯小鳥浴盆',72,68,37],
    ['pompom-rug','毛線彩球圓墊',62,115,67,{flat:true}]
  ]]
];
const exclusive = {rewardOnly:true, giftOnly:true, price:0};
export const CLASS_MEALS = mealSheets.flatMap(([atlas,rows])=>rows.map(([key,name,energy,hp,description],art)=>({
  ...exclusive, id:'classmeal-'+key, name, kind:'meal', energy, hp, description, atlas, art, ingredients:{}
})));
export const CLASS_FURNITURE = furnitureSheets.flatMap(([atlas,rows])=>rows.map(([key,name,height,fw,fh,options],index)=>({
  ...exclusive, id:'classdecor-'+key, name, kind:'furniture', style:'classroom', atlas, index, height, fw, fh, ...options
})));
export function drawClassRewards(perfect) {
  const draw = items => items[Math.floor(Math.random()*items.length)];
  return perfect ? [draw(CLASS_MEALS),draw(CLASS_FURNITURE)] : [draw(CLASS_MEALS)];
}
