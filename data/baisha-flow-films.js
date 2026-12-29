// Array order is the screening number. Numeric IDs belong to post1 saves.
// Leave file null until a complete, reviewed cut is in the static media inventory.
const slots = [
  [0,"郵袋破了一個洞","送信小屋","flow-01-20261229.mp4"],
  [1,"星翼女帝喚醒十張好友卡","星鹿霧原","flow-02-20261229.mp4"],
  [2,"霧裡的第二座橋","星鹿霧原","flow-03-20261229.mp4"],
  [3,"霧散，星翼女帝降臨","星鹿霧原","flow-04-20261229.mp4"],
  [50,"阿橘跑過星門長橋","星鹿霧原","flow-05-20261229.mp4"],
  [4,"花冠之主的新芽燈","榕芽小徑","flow-06-20261229.mp4"],
  [5,"封印藤蔓螳螂","榕芽小徑","flow-07-20261229.mp4"],
  [6,"木花盆上的小帆船","榕芽小徑","flow-08-20261229.mp4"],
  [32,"竹籃下的客人","小蟹灣",null],
  [7,"耀沙守衛的紅珠燈","小蟹灣",null],
  [8,"封印珊瑚海盜長","小蟹灣",null],
  [49,"沿著浮球收網","小蟹灣",null],
  [9,"比船還大的螃蟹","小蟹灣",null],
  [10,"石堡公爵的回音燈","帆影瓦巷","flow-14-20261229.mp4"],
  [11,"封印砂岩巨龜","帆影瓦巷","flow-15-20261229.mp4"],
  [12,"阿公，船畫對了嗎？","帆影瓦巷",null],
  [13,"風帆騎士的順風燈","追風草坡",null],
  [14,"封印暴風小獅鷲","追風草坡",null],
  [15,"從高處看見一張弓","追風草坡",null],
  [33,"咾咕石牆邊的瓜田","貝鈴亭",null],
  [34,"妹妹沒有拉繩子","貝鈴亭",null],
  [35,"會移動的貝殼","貝鈴亭",null],
  [16,"銀貝女王的貝鈴燈","貝鈴亭",null],
  [17,"封印珍珠貝精","貝鈴亭",null],
  [18,"妹妹，腳跟放下來！","貝鈴亭",null],
  [36,"長椅上的惡夢","月光鯨灣",null],
  [19,"鯨冠法師的好夢燈","月光鯨灣",null],
  [20,"封印夢魘獨角獸","月光鯨灣",null],
  [47,"打開老照片","月光鯨灣",null],
  [21,"永遠為妳留著的位子","月光鯨灣",null],
  [37,"照片裡消失的老路","雙旗海岸",null],
  [22,"玄潮守護者的真潮燈","雙旗海岸",null],
  [51,"鏡子裡的假浪","雙旗海岸",null],
  [23,"封印冰鏡女爵","雙旗海岸",null],
  [24,"兩村的藍旗","雙旗海岸",null],
  [38,"三次經過同一塊礁石","暖燈碼頭",null],
  [25,"提燈船長的暖港燈","暖燈碼頭",null],
  [26,"封印深海燈籠魚","暖燈碼頭",null],
  [48,"小星號靠岸","暖燈碼頭",null],
  [27,"泛黃的信封","暖燈碼頭",null],
  [39,"一道光和三道光","星光海路",null],
  [40,"星盤裂成三條路","星光海路",null],
  [28,"幻潮龍皇的歸途燈","星光海路",null],
  [29,"封印迷途霧蛟","星光海路",null],
  [41,"十盞星燈的光箭","星光海路",null],
  [42,"小小的飯碗","星光海路",null],
  [30,"金燈下的擁抱","星光海路",null],
  [43,"明天，換你當郵差了","星光海路",null],
  [31,"椅子上多了一隻狐狸","郵差阿橘先生，有你的信！",null],
  [44,"最甜的那一片","郵差阿橘先生，有你的信！",null],
  [45,"快來，還少了你！","郵差阿橘先生，有你的信！",null],
  [46,"沒有信的日子","郵差阿橘先生，有你的信！",null],
];
export const reels = Object.freeze(slots.map(([id,title,place,file],i)=>
  Object.freeze({id,title,place,number:i+1,file})
));
const events = new Map(reels.map(row=>[row.id,row]));
export const reelFor = id => events.get(id);
export function reelSource(id) {
  const file = reelFor(id)?.file;
  return file ? 'https://zhuyin-island-static.j822925.workers.dev/assets/baisha-films/'+file : null;
}
export function unlockedReels(ids) {
  const seen = new Set(ids);
  return reels.filter(r=>seen.has(r.id));
}
