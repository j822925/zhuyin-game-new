// Independent of warm-village inventory. One family is sold in each neighbourhood.
// Width and depth are measured in the same units as the 8 orthographic views.
// Decks use the true model height, usable span and optional front offset.
export const TILT=.345,RISE=Math.sqrt(1-TILT*TILT);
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
 ['deep','facet','紫晶小桌',70,145,123,82,[82,98,0,'桌面']]
];
export const crafts=rows.map(([shopZone,key,name,price,w,d,h,top,small=false])=>({
 key,id:'atelier-'+key,name,price,zoneShop:true,shopZone,localCraft:true,style:'atelier',areas:['room'],
 height:Math.ceil(h*RISE+d*TILT),fw:w,fh:Math.ceil(d*TILT),depth:d,small,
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
 if(f.key==='glass')shelves.push(plane('中層',108,144,14),plane('下層',108,60,14));
 return shelves;
}
