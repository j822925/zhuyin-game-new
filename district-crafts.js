// Independent of warm-village inventory. One family is sold in each neighbourhood.
// Width and depth are measured in the same units as the 8 orthographic views.
// Decks use the true model height, usable span and optional front offset.
export const TILT=.345,RISE=Math.sqrt(1-TILT*TILT);
// Row fields: street, model, name, coins, width, depth, height,
// main support [height, span, front offset, title], shape (0 floor, 1 ornament, 2 rug),
// optional other supports. Old rows with true are also ornaments.
const rows=[
 ['bud','blossom','花瓣小沙發',90,268,113,178,[55,158,18,'座墊']],
 ['bud','ivy','花藤小茶几',45,166,98,73,[71,123,0,'桌面']],
 ['bud','budlight','花苞立燈',45,72,72,204],
 ['stone','brick','花磚矮櫃',70,205,72,122,[122,166,0,'櫃頂']],
 ['stone','stool','古厝圓凳',30,80,80,64,[64,54,0,'椅面']],
 ['stone','octagon','八角窗紋桌',50,155,147,86,[86,106,0,'桌面']],
 ['sand','palm','棕櫚竹編躺椅',65,122,179,136,[46,78,31,'座墊']],
 ['sand','lagoon','海藍藤桌',45,150,126,80,[80,105,0,'桌面']],
 ['sand','shade','椰風遮陽床',115,197,245,282],
 ['sail','skiff','小船床',110,200,264,164],
 ['sail','rope','纜繩木櫃',75,180,85,149,[149,143,0,'櫃頂']],
 ['sail','canvas','揚帆布椅',50,112,102,136,[56,69,14,'座墊']],
 ['shell','pearl','珍珠貝床',120,209,250,191],
 ['shell','scallop','扇貝躺椅',75,146,134,147,[52,92,22,'座墊']],
 ['shell','conch','海螺小夜燈',40,51,40,54,null,true],
 ['whale','tail','鯨尾搖椅',85,130,161,150,[61,84,16,'座墊']],
 ['whale','lightbed','鯨燈小床',125,194,251,190],
 ['whale','swell','波浪收納櫃',70,192,80,133,[133,156,0,'櫃頂']],
 ['watch','castle','玄岩城堡床',140,212,250,192],
 ['watch','pennant','星旗靠背椅',60,110,100,155,[61,75,9,'座墊']],
 ['watch','banquet','玄岩長桌',100,253,130,90,[90,203,0,'桌面']],
 ['port','tile','港灣花磚餐桌',95,223,128,90,[90,181,0,'桌面']],
 ['port','signal','港口船燈',45,46,46,61,null,true],
 ['port','shutter','藍百葉櫃',95,166,76,183,[183,137,0,'櫃頂']],
 ['bridge','chart','星圖書桌',90,212,109,87,[87,177,0,'桌面']],
 ['bridge','scope','觀星望遠鏡',95,117,107,174],
 ['bridge','bench','星橋長椅',80,242,104,127,[58,183,16,'座墊']],
 ['deep','pavilion','紫晶簾床',155,205,247,281],
 ['deep','glass','琉璃珍寶櫃',105,172,86,228,[228,132,0,'櫃頂']],
 ['deep','facet','紫晶小桌',70,145,123,82,[82,98,0,'桌面']],
 // Flower paths. The last three pieces in each set are sized for the shelves.
 ['bud','rosebed','花冠雙人床',135,204,245,194],
 ['bud','arbor','花拱展示架',95,170,78,263,[181,121,5,'上層'],0,[[103,121,5,'中層'],[25,121,5,'下層']]],
 ['bud','sproutdesk','嫩葉書桌',65,207,112,87,[87,157,3,'桌面']],
 ['bud','tulip','鬱金香椅',45,109,117,143,[53,70,15,'座墊']],
 ['bud','cart','花園小推車',85,171,90,135],
 ['bud','lilypad','睡蓮池',110,168,122,81],
 ['bud','daisymat','粉花圓毯',40,223,205,6,null,2],
 ['bud','sprinkler','花束澆水壺',30,58,35,56,null,1],
 ['bud','bee','小蜜蜂布偶',35,53,44,50,null,1],
 ['bud','miniature','迷你花房',55,57,42,60,null,1],
 // Tile, red brick and cut stone.
 ['stone','tilebed','花磚木床',110,189,235,189],
 ['stone','moongate','月洞門花架',95,207,77,229,[125,139,3,'中層'],0,[[48,113,4,'下層']]],
 ['stone','divan','紅木長榻',80,242,109,134,[53,176,13,'座墊']],
 ['stone','lattice','花窗屏風',85,229,78,217],
 ['stone','kiln','紅磚暖爐',105,180,98,153,[153,152,0,'爐架']],
 ['stone','lantern','六角紗燈',55,81,80,191],
 ['stone','tilemat','海棠花磚毯',45,231,174,5,null,2],
 ['stone','oolong','青花小茶壺',30,54,39,35,null,1],
 ['stone','lion','石獅小將',55,52,48,64,null,1],
 ['stone','plum','梅花瓷瓶',40,54,39,68,null,1],
 // Palm and wicker.
 ['sand','canecouch','藤編雙人椅',85,229,115,135,[56,167,12,'座墊']],
 ['sand','smoothie','椰葉果汁攤',135,230,120,241,[92,161,13,'吧檯']],
 ['sand','bamboo','竹節層架',65,163,77,194,[190,120,0,'上層'],0,[[112,120,0,'中層'],[34,120,0,'下層']]],
 ['sand','hammock','彩虹吊椅',115,159,144,249],
 ['sand','palmplant','椰樹盆栽',65,135,129,207],
 ['sand','ukulele','海風小吉他',90,85,68,171],
 ['sand','sunmat','日光流蘇毯',40,245,166,6,null,2],
 ['sand','pineapple','鳳梨果汁',30,45,45,66,null,1],
 ['sand','crab','小蟹玩偶',35,59,38,38,null,1],
 ['sand','basketlamp','竹籃夜燈',45,46,46,62,null,1],
 // Shipwright's dock.
 ['sail','worktop','船匠工作桌',75,227,108,104,[90,177,6,'桌面']],
 ['sail','boatshelf','獨木舟書架',110,149,76,251,[116,103,5,'中層'],0,[[37,103,5,'下層']]],
 ['sail','capbench','舵輪長椅',80,226,102,149,[56,164,12,'座墊']],
 ['sail','trunk','航海寶箱',75,143,86,91],
 ['sail','wheel','船長大舵輪',100,134,78,185],
 ['sail','mastlamp','風帆立燈',65,108,90,207],
 ['sail','anchormat','船錨地毯',40,236,178,5,null,2],
 ['sail','modelship','小帆船模型',55,62,33,63,null,1],
 ['sail','compass','黃銅羅盤',35,52,48,43,null,1],
 ['sail','penguin','水手企鵝',40,47,39,56,null,1],
 // Mother of pearl.
 ['shell','oyster','珍珠梳妝台',130,190,98,228,[84,144,17,'桌面']],
 ['shell','fan','海扇展示櫃',110,178,83,240,[113,132,6,'中層'],0,[[33,132,6,'下層']]],
 ['shell','seahorse','海馬扶手椅',75,129,114,151,[55,74,13,'座墊']],
 ['shell','jelly','水母立燈',80,109,98,195],
 ['shell','tide','浪花小茶几',60,156,103,69,[69,113,0,'桌面']],
 ['shell','reef','珊瑚水族箱',145,194,94,164,[164,155,0,'缸頂']],
 ['shell','starmat','海星軟毯',50,233,204,6,null,2],
 ['shell','peachstar','海星抱枕',30,54,44,42,null,1],
 ['shell','coral','紅珊瑚盆景',45,55,43,64,null,1],
 ['shell','musicbox','珠貝音樂盒',60,54,47,56,null,1],
 // Whale cove.
 ['whale','finsofa','藍鯨沙發',115,249,117,157,[57,168,14,'座墊']],
 ['whale','whaletable','水花圓几',60,154,143,81,[81,111,0,'桌面']],
 ['whale','whalearch','海浪展示架',100,179,80,253,[180,134,5,'上層'],0,[[104,134,5,'中層'],[28,134,5,'下層']]],
 ['whale','piano','潮音鋼琴',150,211,106,164,[164,162,-16,'琴頂']],
 ['whale','balloon','雲朵鯨氣球',115,158,121,238],
 ['whale','drum','小水鼓',55,93,92,82,[82,63,0,'鼓面']],
 ['whale','moonmat','月光海波毯',50,244,177,5,null,2],
 ['whale','whaletoy','噴水鯨玩偶',40,60,45,49,null,1],
 ['whale','jar','海螢小瓶燈',35,42,42,64,null,1],
 ['whale','gramophone','鯨歌留聲機',65,61,51,65,null,1],
 // Basalt fort.
 ['watch','royal','王冠寶座',140,154,128,221,[64,89,14,'座墊']],
 ['watch','turret','城塔展示櫃',125,189,89,237,[201,111,4,'上層'],0,[[120,111,4,'中層'],[39,111,4,'下層']]],
 ['watch','fire','城堡壁爐',130,196,102,169,[169,153,0,'爐架']],
 ['watch','armour','獅盾盔甲架',110,128,83,203],
 ['watch','banner','雙旗屏風',90,230,86,217],
 ['watch','rampart','城垛邊几',55,121,105,76,[76,82,0,'桌面']],
 ['watch','shieldmat','星盾長毯',55,215,181,6,null,2],
 ['watch','rook','迷你城堡',55,57,51,63,null,1],
 ['watch','cup','勇氣獎盃',40,48,34,61,null,1],
 ['watch','dragon','小龍玩偶',45,58,49,63,null,1],
 // Lighthouse market.
 ['port','beaconbed','燈塔小床',140,191,242,198],
 ['port','booth','港邊長沙發',100,223,117,146,[57,172,16,'座墊']],
 ['port','cafe','條紋咖啡攤',145,241,121,232,[93,171,14,'吧檯']],
 ['port','cabana','拱廊展示架',100,178,85,245,[178,131,5,'上層'],0,[[101,131,5,'中層'],[24,131,5,'下層']]],
 ['port','townclock','碼頭大時鐘',110,107,90,243],
 ['port','post','郵筒花箱',75,145,84,148],
 ['port','sunsetmat','夕陽港灣毯',55,238,170,6,null,2],
 ['port','gull','海鷗布偶',35,52,45,59,null,1],
 ['port','beacon','小燈塔夜燈',50,44,44,68,null,1],
 ['port','sundae','彩虹聖代',30,45,45,65,null,1],
 // Stargazers.
 ['bridge','orbitbed','星環小床',145,197,241,212],
 ['bridge','celestial','星月書架',110,187,82,245,[166,133,6,'上層'],0,[[89,133,6,'中層'],[12,133,6,'下層']]],
 ['bridge','sickle','月牙搖椅',115,151,139,181,[61,83,18,'座墊']],
 ['bridge','planet','行星立燈',95,132,112,222],
 ['bridge','skytable','望月圓桌',80,163,154,87,[87,118,0,'桌面']],
 ['bridge','harp','月光豎琴',145,151,91,218],
 ['bridge','galaxymat','星座圓毯',55,225,225,6,null,2],
 ['bridge','rocket','火箭模型',45,45,45,67,null,1],
 ['bridge','globe','小小星球儀',55,49,49,64,null,1],
 ['bridge','starclock','星星鬧鐘',40,54,35,57,null,1],
 // Amethyst.
 ['deep','violet','紫晶貴妃椅',125,245,112,152,[56,153,15,'座墊']],
 ['deep','sequin','琉璃梳妝台',135,191,101,233,[86,145,17,'桌面']],
 ['deep','prism','虹光屏風',105,231,80,226],
 ['deep','lotus','水晶蓮花池',145,172,159,140],
 ['deep','jewelbox','寶石收納箱',85,158,91,97,[97,127,0,'箱頂']],
 ['deep','candle','紫晶燭台',85,119,92,201],
 ['deep','crystalmat','晶花織毯',65,228,193,6,null,2],
 ['deep','unicorn','獨角獸娃娃',55,55,49,66,null,1],
 ['deep','rose','玫瑰鐘罩',50,45,45,64,null,1],
 ['deep','crown','蝴蝶小皇冠',65,56,55,44,null,1]
];
export const crafts=rows.map(([shopZone,key,name,price,w,d,h,top,kind=0,levels])=>({
 key,id:'atelier-'+key,name,price,zoneShop:true,shopZone,localCraft:true,style:'atelier',areas:['room'],
 height:Math.ceil(h*RISE+d*TILT),fw:w,fh:Math.ceil(d*TILT),depth:d,small:kind===1||kind===true,
 ...(kind===2?{flat:true}:{}),...(levels?{levels}:{}),
 ...(top?{surfaceKind:'table',surfaceWidth:top[1],deck:[...top]}:{})
}));
export function craftShape(f,n=0){
 const t=n*Math.PI/4,c=Math.cos(t),s=Math.sin(t);
 const width=Math.abs(c)*f.fw+Math.abs(s)*f.depth,depth=Math.abs(s)*f.fw+Math.abs(c)*f.depth;
 return {c,s,width,height:depth*TILT};
}
export function craftSurfaces(f,turn){
 if(!f.deck)return [];
 const [y,width,z,name]=f.deck,{c,s,height}=craftShape(f,turn);
 const plane=(label,span,h,offset)=>({kind:'table',name:label,width:span,dx:s*offset,dy:-height/2-RISE*h+TILT*c*offset,deck:{x:c,y:-s*TILT}});
 const shelves=[plane(name,width,y,z)];
 for(const [alt,span,offset,label] of f.levels||[])shelves.push(plane(label,span,alt,offset));
 if(f.key==='glass')shelves.push(plane('中層',108,144,14),plane('下層',108,60,14));
 return shelves;
}
