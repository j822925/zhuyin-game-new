// Ten independent, local interactions for the Moon Sand trial. No storage or network.
const BP_WIDTH = 900, BP_HEIGHT = 460;
const bpLevels = [
  [['哪張明信片畫的是現在的橋？','找一找，可以讓兩輛車迎面通過的橋。'],'新橋可以讓兩輛車迎面通過！'],
  [['點點看，小苗冒出了幾片葉子？','找一找泥土上方的綠葉。'],['還有一片，在哪裡呢？','看看莖的另一邊。'],'兩片新葉！可以畫在回信裡了。'],
  [['點一點小蟹夾住的繩頭。','看看小蟹的大鉗子。'],['把紅白浮球繫到繩頭上。','點一點紅色和白色相間的浮球。'],'船繩浮起來了，小船可以靠岸囉！'],
  [['海上的巷子在哪裡？','點兩排礁石之間的深藍水路。'],['信封上畫的是哪扇門的記號？','找找門上掛著小帆船的那一家。'],'找到木匠阿公的家了！'],
  [['紅旗被綁住了，點一點繩結。','順著紅旗找到打結的地方。'],'旗上的山彎彎的，像一張弓！'],
  [['找出白亮亮的珍珠。','找一顆又圓又白的小珠子。'],['點一下貝鈴，裝回珍珠。','找一找掛在繩子上的大貝殼。'],'貝鈴又響了，姊妹倆聽見了！'],
  [['誰還沒發出聲音？','找一找閉著嘴巴，旁邊沒有聲波的女孩。'],'三位好朋友的聲音又聚在一起了！'],
  [['哪朵浪花一動也不動？','看一會兒，找找旁邊沒有水滴的假浪花。'],['把藍旗插在老路的一端。','點一點岸上小路的起點或終點。'],['在老路另一端也插上藍旗。','找一找小路另一端的旗座。'],'老路兩頭的藍旗都升起來了！'],
  [['哪盞燈一直留在原地？','先看一看，再點立在岸上的金燈。'],'金色岸燈亮了，小星號回來了！'],
  [['哪條舊堤像箭，正對山的中央？','左邊的山是一張弓。找出對著弓心的直線。'],['霧散了，點貝鈴呼喚孩子們。','找一找有白色珍珠的貝鈴。'],['哪條岸上小路連著兩面藍旗？','沿著陸地找小屋和金燈，中途不能跨海。'],'找到回家的路了。阿橘，快去送信吧！']
];
const bpStyles = [
  ':host{display:block;height:100%;width:100%;min-height:0;min-width:0;box-sizing:border-box;isolation:isolate;overflow:hidden;color:#173f46;font:600 18px/1.25 "Microsoft JhengHei","PingFang TC",sans-serif;-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent}',
  '*{box-sizing:border-box}.root{height:100%;display:flex;flex-direction:column;overflow:hidden;position:relative;container-type:size;touch-action:manipulation;background:#dcebec;user-select:none;-webkit-user-select:none}',
  '.panel{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:clamp(8px,1.9cqw,24px);padding:clamp(6px,1.6cqh,16px) clamp(8px,2.4cqw,32px);border-bottom:2px solid #bb9b64;background:#fffaeb;box-shadow:0 2px 11px #14343d30}',
  '.task{font:inherit;font-size:clamp(18px,min(4.7cqw,4.9cqh),33px);line-height:1.32;letter-spacing:.035em;text-wrap:balance;margin:0;max-width:33em;font-weight:800}',
  '.listen{flex:0 0 auto;display:grid;place-items:center;border:1px solid #baa574;padding:0;color:#205152;background:#fffef6;cursor:pointer;border-radius:50%;width:clamp(42px,6.2cqh,56px);height:clamp(42px,6.2cqh,56px)}.listen[hidden]{display:none}.listen svg{width:62%}.listen:active{background:#e6dcb7}.listen:focus-visible{outline:4px solid #c2521c}',
  '.art{position:relative;min-height:0;flex:1;overflow:hidden}.art>svg{display:block;width:100%;height:100%;overflow:visible;stroke-linejoin:round;stroke-linecap:round;pointer-events:none}',
  '.footer{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:clamp(8px,2.2cqw,24px);min-height:clamp(46px,8cqh,74px);padding:8px 14px;color:#fff7d7;background:#193e49;border-top:2px solid #cbad75;font-size:clamp(16px,min(4.1cqw,3.7cqh),24px);line-height:1.36;text-wrap:balance}',
  '.steps{display:flex;flex:none;gap:6px}.steps i{display:block;width:13px;height:13px;transform:rotate(45deg);border-radius:4px;border:2px solid #ffecba;background:#15383f}.steps i.done{background:#8de9b4}.steps i.here{background:#ffcc66;box-shadow:0 0 8px #ffca7e80}.status{margin:0;max-width:42em}.footer.help{background:#75462a}.footer.ok{background:#195949}',
  '.target{cursor:pointer;pointer-events:all;outline:none;touch-action:manipulation}.touch{fill:transparent;stroke:transparent;stroke-width:4;vector-effect:non-scaling-stroke}.target:focus-visible .touch{stroke:#e05f27;fill:#fff4bf2b;filter:drop-shadow(0 0 2px white)}.target:active .touch{fill:#fff4bf33}.target.error .touch{animation:bpTry .62s both}.guide .touch{stroke:#fff9d2;filter:drop-shadow(0 1px 3px #7b5623);stroke-dasharray:8 6;animation:bpGuide 1.6s linear infinite}',
  '@media(hover:hover){.target:hover .touch{fill:#fff6bf1e;stroke:#fff3c099}}',
  '@container (max-height:345px){.panel{padding:3px 7px}.listen{width:36px;height:36px}.task{font-size:17px}.footer{min-height:35px;padding:4px 10px;font-size:15px}.steps i{width:10px;height:10px}}',
  '@container (max-width:450px){.task{font-size:19px}.footer{font-size:17px;padding:12px}.panel{padding-block:12px}.steps{gap:5px}.steps i{width:10px;height:10px}}',
  '@keyframes bpGuide{to{stroke-dashoffset:28}}@keyframes bpTry{25%{fill:#ffdc784d;stroke:#ffbf63}90%{stroke:transparent}}',
  '@keyframes bpFloat{to{transform:translateY(-10px)}}.float{animation:bpFloat 2.1s ease-in-out infinite alternate}',
  '@keyframes bpShine{0%,100%{opacity:.27}50%{opacity:1}}.shine{animation:bpShine 2.5s ease-in-out infinite}',
  '@keyframes bpBob{0%{transform:translate(-23px,7px) rotate(-7deg)}100%{transform:translate(25px,-10px) rotate(7deg)}}.bob{transform-box:fill-box;transform-origin:center;animation:bpBob 1.45s ease-in-out alternate infinite}',
  '@keyframes bpWind{from{transform:translateX(-60px);opacity:.02}50%{opacity:.9}to{transform:translateX(75px);opacity:.02}}.wind{animation:bpWind 2.5s ease-in-out infinite}',
  '@keyframes bpSwing{0%,100%{transform:rotate(0)}20%{transform:rotate(18deg)}45%{transform:rotate(-14deg)}70%{transform:rotate(9deg)}}.swing{transform-box:fill-box;transform-origin:50% 0;animation:bpSwing 1.4s ease-in-out both}',
  '@keyframes bpPop{0%{transform:scale(.5);opacity:0}65%{transform:scale(1.085)}100%{transform:scale(1);opacity:1}}.pop{transform-box:fill-box;transform-origin:center;animation:bpPop .46s ease-out both}',
  '@keyframes bpFlag{from{transform:scaleX(.18)}to{transform:scaleX(1)}}.flag{transform-box:fill-box;transform-origin:left;animation:bpFlag .58s ease-out both}',
  '@keyframes bpSlide{from{transform:translateX(-180px)}to{transform:translateX(0)}}.slide{animation:bpSlide 1.45s ease-out both}',
  '@keyframes bpGrow{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}.grow{stroke-dasharray:1;animation:bpGrow .55s ease-out both}',
  '@keyframes bpRing{0%{transform:scale(.4);opacity:1}to{transform:scale(1.7);opacity:0}}.ring{transform-box:fill-box;transform-origin:center;animation:bpRing 1.2s ease-out infinite}',
  '@keyframes bpFade{from{opacity:0}to{opacity:1}}.fade{animation:bpFade .48s ease-out both}',
  '@keyframes bpAim{0%{transform:translateX(-70px);opacity:0}22%{opacity:1}to{transform:translateX(820px);opacity:0}}.aim{animation:bpAim .84s .42s cubic-bezier(.46,0,.71,.4) both}',
  '@media(prefers-reduced-motion:reduce){.root .float,.root .shine,.root .wind,.root .ring,.root .guide .touch,.root .bob{animation:none}.root .pop,.root .slide,.root .fade,.root .aim,.root .flag,.root .swing,.root .grow{animation-duration:.01ms;animation-delay:0ms}}'
].join('\n');

const bpRepeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const bpPath=(d,fill='none',stroke='none',w=2,attrs='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" '+attrs+'/>';
const bpGroup=(x,y,body,transform='',cls='')=>'<g transform="translate('+x+' '+y+') '+transform+'">'+(cls?'<g class="'+cls+'">'+body+'</g>':body)+'</g>';
const bpCircle=(x,y,r,fill,stroke='none',w=2,attrs='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" '+attrs+'/>';
const bpRect=(x,y,w,h,r,fill,stroke='none',sw=2,attrs='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" '+attrs+'/>';
const bpEllipse=(x,y,rx,ry,fill,attrs='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" '+attrs+'/>';
const bpInk='#275360',bpCream='#fff9df',bpGold='#edb453';
const bpPaint=id=>'url(#bp-'+id+')';
function bpDefs(night){
 const gradients={
   sky:night?['#0d1c3c','#264576','#805f8c','#f4a280']:['#438ec4','#76cce0','#faefd1'],
   sea:night?['#365678','#153f5e','#102e47']:['#41bfd0','#219eaf','#126985'],
   teal:['#aff0de','#4abbb0','#217877'], terra:['#ffb77c','#d86044','#994131'],
   grass:['#e4e991','#91bf5f','#548d4b'],sand:['#f7dea4','#d39563'],
   wood:['#f1be79','#c87f50','#915034'],gold:['#fff5ac','#f6c359','#cd7832'],
   red:['#ff9770','#ee604b','#b33941'], white:['#fffef2','#d3e7dd','#77aaae'],
   stone:['#a7adac','#73818a','#465564'],green:['#c2ec5f','#74be39','#288051'],
   blue:['#62c9ff','#287bcb','#374b9a'],pink:['#ffdec6','#fa9ba1','#c85d7b'],
   paper:['#fffdf0','#ffe8b7'],hair:['#825036','#492e36','#351f30']
 };
 return '<defs>'+Object.entries(gradients).map(([key,stops])=>'<linearGradient id="bp-'+key+'" x1="0" y1="0" x2="0" y2="1">'+stops.map((color,i)=>'<stop offset="'+i/(stops.length-1)+'" stop-color="'+color+'"/>').join('')+'</linearGradient>').join('')+
 '<radialGradient id="bp-light"><stop offset="0" stop-color="#fff9b8"/><stop offset=".45" stop-color="#ffc456" stop-opacity=".5"/><stop offset="1" stop-color="#ffac43" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="bp-pearl" cx=".35" cy=".26" r=".73"><stop offset="0" stop-color="white"/><stop offset=".53" stop-color="#fff8f2"/><stop offset=".77" stop-color="#f0d0e0"/><stop offset="1" stop-color="#9b9fcc"/></radialGradient></defs>';
}
function bpStar(x,y,r=16,fill='#fffbbe',glint=true){
 return bpGroup(x,y,bpPath('M0 -19 Q2 -2 15 0 Q2 2 0 19 Q-2 2 -15 0 Q-2 -2 0 -19',fill),'scale('+(r/19)+')',glint?'shine':'');
}
function bpSpray(x,y){
 return bpGroup(x,y,bpRepeat(7,i=>bpStar(Math.sin(i*5)*86,Math.cos(i*5)*76,9+(i%3)*5)), '', 'pop');
}
function bpPebble(x,y,s=1,flip=1){
 return bpGroup(x,y,bpPath('M-38 8 L-28 -22 -5 -34 23 -27 40 4 28 17 -18 20Z',bpPaint('stone'),'#4b5b62',3)+bpPath('M-38 8 L-28 -22 -3 -13 -16 18Z','#5a6c74')+bpPath('M-28 -22 L-5 -34 23 -27 6 -12 -3 -13Z','#cad0c1')+bpPath('M6 -12 L25 -25 40 4 29 17Z','#455865')+bpCircle(-1,-7,3,'#adb2a9')+bpCircle(6,-3,2,'#adb2a9'),'scale('+s*flip+' '+s+')');
}
function bpIsland(x,y,s,night){
 return bpGroup(x,y,bpPath('M-300 18 L-180 -7 -130 -51 -56 -77 21 -70 76 -92 110 -80 150 -42 185 -40 234 1 323 18Z',night?'#253956':'#589b99')+bpPath('M-240 18 L-95 -42 -55 -39 45 0 92 -25 145 -29 254 18Z',night?'#203346':'#398186')+bpPath('M-255 16H278','none',night?'#537f89':'#d4efda',5),'scale('+s+')');
}
function bpSceneBase(night,land=false,coast=false){
 const backdrop=bpRect(-2000,-2200,4900,4800,0,night?'#101f42':'#438ec4')+bpRect(-2000,-135,4900,388,0,bpPaint('sky'));
 const sky=night?bpRepeat(87,i=>bpStar((i*167)%1770-415,(i*243)%631-489,i%6?3:8,'#ffefae',false))+bpCircle(727,38,95,bpPaint('light'))+bpCircle(727,38,38,bpCream)+bpCircle(742,23,32,'#455c84'):
 bpCircle(682,68,144,bpPaint('light'))+bpCircle(682,68,48,'#fff9c0')+bpRepeat(10,i=>bpGroup(i*204-575,16+(i*137)%130,bpPath('M-118 9 Q-101 -7 -59 -8 Q-54 -32 -25 -23 Q15 -75 52 -23 Q68 -26 79 -11 Q114 -6 122 9Z','#ffffff73'),'scale('+(i%2?.53:.92)+')'))+
 bpRepeat(5,i=>bpGroup(68+(i*283)%738,33+(i*221)%110,bpPath('M-15 0 Q-6 -5 0 6 Q4 -4 15 -5','none','#31687d',3.5),'scale('+(i%2?.5:.9)+')'));
 const view=bpIsland(-80,236,1.85,night)+bpIsland(270,240,.65,night)+bpIsland(885,236,1.53,night);
 const sea=bpRect(-2000,245,4900,262,0,bpPaint('sea'))+bpRect(-2000,506,4900,2100,0,night?'#102e47':'#126985')+
 bpRepeat(84,i=>bpRect((i*79)%1785-416,249+(73*i)%237,12+((i*17)%97),2+(i%4),4,night?'#bddedf63':'#e5fafd80'));
 const hill=bpPath('M-1900 287 Q-205 184 191 245 T922 246 L2500 120V2470H-1900Z',night?'#204d50':'#93c16a')+bpPath('M-1700 319 Q0 237 391 321 Q682 243 1276 315 L2500 308V2470H-1700Z',night?'#233f43':'#629b55')+
 bpRepeat(92,i=>bpGroup((i*79)%1587-308,289+i*283%354,bpPath('M-9 0l18 -2M-2 7l17 -2','none',i%2?'#fff49466':'#194e3460',4),'scale('+(i%4*.24+.5)+')'));
 const distant=night?'':bpRepeat(14,i=>bpGroup((i*449)%1513-402,-95-(i*157)%678,bpPath('M-139 1 Q-89 -27 -66 -17 Q-34 -70 -21 -44 Q19 -128 56 -49Q93 -65 105 -30Q151 -22 164 1Z','#d1f5ff51')+bpPath('M-161 15 H-45 M-37 15H17','none','#f4f7f049',8),'scale('+(i%4*.22+.45)+')'))+
 bpRepeat(8,i=>bpGroup(220+(i*453)%502,-190-(i*79)%325,bpPath('M-34 4Q-10 -1 0 18 Q18 -6 39 -10','none','#fef6db99',5),'scale('+(i%4*.16+.55)+')'));
 const foreground=bpRepeat(64,i=>bpRect((i*113)%1821-380,515+(i*109)%762,12+((i*19)%97),2+(i%4),4,night?'#a4c2e64a':'#94efef59'));
 return backdrop+distant+sky+(coast?bpGroup(0,-148,view+sea+foreground):view+sea+(land?hill:foreground));
}
function bpSeaFoam(x,y,s=1){
 return bpGroup(x,y,bpPath('M-74 39 Q-44 27 -32 -6 C-19 -55 34 -56 57 -18 Q19 -35 21 -4 Q20 24 63 35 Q42 51 12 43 Q-20 55 -74 39Z',bpPaint('teal'),'#1d7789',4)+bpPath('M-70 38 Q-49 30 -30 -12 C-20 -58 54 -58 64 -11 Q53 -13 36 -16 Q36 -9 25 -8 Q21 -1 21 12 Q10 2 11 -12 Q-6 -6 -21 13 Q-35 37 -70 38Z','#fffdf1')+bpPath('M-10 29 Q-8 20 6 10 M-37 38 L-27 33 M41 42L54 37','none','#bfeddf',5),'scale('+s+')');
}
function bpBoat(x,y,s=1){
 return bpGroup(x,y,bpPath('M-72 17 H73 L48 46 Q0 55 -43 46Z',bpPaint('terra'),'#613f39',4)+bpPath('M-62 27 H65 M-2 14V-78','none','#513b3b',6)+bpPath('M3 -68 Q38 -44 58 7H5Z',bpPaint('paper'),'#5c4842',3)+bpPath('M-10 -56 Q-50 -31 -53 5H-10Z',bpPaint('teal'),bpInk,3)+bpPath('M-2 -74 L-32 -68 -2 -59Z','#c8484b')+bpPath('M3 -19 H44 L51 -7 H3Z','#ec985c'),'scale('+s+')');
}
function bpFlag(x,y,s=1){
 return bpGroup(x,y,bpPath('M0 0 V-119','none','#663c26',9)+bpCircle(0,-119,9,bpPaint('gold'),'#654a2e',3)+bpGroup(4,-106,bpPath('M0 0 Q25 -8 49 0 T95 -2L82 23 97 45Q74 57 49 46 T0 45Z',bpPaint('blue'),'#1e507a',3)+bpStar(32,22,16,'#fffed3',false),'','flag'),'scale('+s+')');
}
function bpPearl(x,y,r=40){
 return bpCircle(x,y,r,bpPaint('pearl'),'#85668c',3)+bpCircle(x-r*.32,y-r*.38,r*.16,'#fff');
}
function bpBell(x,y,s,full){
 const shell=bpPath('M-70 24 Q-93 9 -74 -13 Q-78 -35 -53 -41 Q-42 -67 -19 -53 Q0 -75 20 -53 Q48 -66 52 -38 Q78 -36 76 -9 Q92 7 70 24 Q0 58 -70 24Z',bpPaint('pink'),'#a7534a',4)+
 bpPath('M-53 -38 Q-66 -16 -54 19 M-19 -51 Q-32 -27 -21 12 M20 -51 Q34 -29 23 13 M52 -34 Q65 -10 54 16','none','#fff1c6',5)+bpEllipse(0,25,74,18,'#8e4f54','stroke="#ffd680" stroke-width="5"');
 return bpGroup(x,y,bpPath('M0 -55V-84','none','#80422e',5)+bpCircle(0,-70,9,bpPaint('gold'),'#83482b',3)+shell+(full?bpPath('M0 22V55','none','#fbdf8c',5)+bpPearl(0,57,24)+bpCircle(0,42,60,'none','#fff7d9',5,'class="ring"'):bpCircle(0,53,24,'none','#fff7df',4,'stroke-dasharray="8 8"')),'scale('+s+')',full?'swing':'');
}

function bpPostcard(x,modern,won){
 const cars=(x,y,facing,c)=>bpGroup(x,y,
  bpPath('M-57 4 V-14 L-37 -19 -22 -36 H19 L38 -18 60 -12V4Z',bpPaint(c),'#3b444a',3)+
  bpPath('M-21 -30 H-3V-17H-31ZM3 -30H17L30 -17H3Z','#194962')+
  bpCircle(-33,4,12,'#273645')+bpCircle(-33,4,5,'#f5e4b3')+bpCircle(35,4,12,'#273645')+bpCircle(35,4,5,'#f5e4b3')+
  bpRect(48,-9,12,9,3,'#fffbd0'),'scale('+facing+' 1)');
 const p=bpPath('M-161 126 V-42 M-57 126V-42 M57 126 V-42 M161 126V-42','none','#667781',23)+
 bpPath('M-161 94Q-105 -42 -57 94Q0 -42 57 94Q108 -42 161 94','none','#9ba4a3',19);
 const road=bpRect(-182,-56,364,modern?127:69,2,'#394d5a')+bpPath('M-182 -60H182 M-182 '+(modern?76:19)+' H182','none','#e7e7d7',12)+
  (modern?bpPath('M-181 7H181','none','#ffe27f',5,'stroke-dasharray="25 14"')+cars(-36,-22,-1,'gold')+cars(43,40,1,'red'):cars(-5,-16,1,'red'));
 const bridgeFrame=bpRect(-202,-178,404,363,10,'#16344436')+bpRect(-202,-187,404,362,8,bpPaint('paper'),'#b9946b',4)+bpRect(-182,-164,364,304,3,bpPaint('sky'))+bpCircle(-107,-98,36,'#ffefaf')+bpPath('M-182 -65L-130 -96 -52 -80 30 -106 111 -81 158 -108 182 -89 V12H-182Z','#6c9f9d')+
 bpRect(-182,-72,364,212,0,bpPaint('sea'))+bpRepeat(18,i=>bpRect(-175+((i*19)%310),-53+((i*37)%184),22,3,2,'#ffffff82'));
 return bpGroup(x,229,bridgeFrame+p+
  (won&&!modern?'':road)+bpRepeat(5,i=>bpEllipse(i*72-144,126,33,4,'#edfafa80'))+
  bpRect(-72,-199,144,34,1,'#efd690c4')+bpPath('M-158 155H-44 M-25 155H39','none','#aa8156',3)+bpGroup(131,154,bpStar(0,0,15,'#c49054',false))+(won&&modern?bpSpray(0,0):''),'rotate('+(modern?2:-2)+')');
}
function bpLeaf(x,y,s){
 return bpGroup(x,y,bpPath('M0 0C-61 24 -193 -2 -244 -134 C-102 -155 -8 -109 0 0Z',bpPaint('green'),'#347047',6)+bpPath('M-241 -131 Q-146 -100 -5 -2 Q-130 -37 -241 -131Z','#c6ec88')+
 bpPath('M-3 0 Q-130 -92 -226 -125 M-56 -36L-90 -88 M-121 -79L-146 -114 M-121 -79L-180 -77 M-58 -38L-119 -23','none','#44873b',5),'scale('+s+' 1)');
}
function bpCheck(x,y){
 return bpGroup(x,y,bpCircle(0,0,32,'#137654','#ffefae',4)+bpPath('M-14 0L-4 11 16 -11','none','white',9),'','pop');
}
function bpPlant(base,found){
 const sprout=bpPath('M458 286Q426 248 451 158','none','#36724a',16)+bpPath('M456 282Q432 251 455 161','none','#8dd54d',6)+
 bpLeaf(448,194,1)+bpLeaf(449,151,-.82)+bpPearl(254,83,10)+bpPearl(603,78,8);
 return base+bpEllipse(450,416,225,28,'#254d364d')+
 bpRepeat(14,i=>bpGroup((i%2?790:74)+Math.cos(i*5)*99,287+(i*68)%161,bpRepeat(5,j=>bpGroup(0,0,bpEllipse(0,11,7,9,'#fff9d4'),'rotate('+72*j+')'))+bpCircle(0,0,7,'#e69c4c'),'scale('+(i%3*.28+.48)+')'))+
 bpPath('M295 258L331 404Q450 433 571 404L605 258Z',bpPaint('terra'),'#8a4837',5)+bpRect(278,241,344,58,16,bpPaint('terra'),'#a45038',5)+
 bpPath('M324 319 Q450 340 576 319 L569 355 Q450 377 331 355Z','#ffdfa5')+
 bpRepeat(7,i=>bpGroup(353+i*32,339+Math.sin(i*Math.PI/6)*10,bpPath('M-10 0L0 -9 10 0 0 9Z','#c26340')))+
 bpEllipse(450,251,167,30,'#703929','stroke="#ffb982" stroke-width="10"')+bpRepeat(24,i=>bpCircle(334+i*10,244+(i*7)%23,i%4+2,'#c886526b'))+
 sprout+(found.has('left')?bpCheck(305,126):'')+(found.has('right')?bpCheck(580,95):'')+
 (found.size===2?bpSpray(451,115):'');
}
function bpBuoy(x,y,red){
 return bpGroup(x,y,bpCircle(0,0,58,bpPaint('white'),'#5c515e',4)+bpPath('M-53 -24Q0 -36 53 -24 Q65 -2 53 22 Q0 13 -53 22 Q-65 -3 -53 -24',bpPaint(red?'red':'blue'))+bpEllipse(-19,-39,12,6,'#ffffff90')+
 bpRect(-13,48,26,23,10,'none','#754831',7));
}
function bpCrab(x,y){
 const eye=x=>bpGroup(x,-55,bpPath('M0 8V22','none','#8c3d38',15)+bpCircle(0,0,19,'#ffe9c4','#a43e32',4)+bpCircle(6,0,10,'#243b45')+bpCircle(8,-4,3,'white'));
 return bpGroup(x,y,bpPath('M-101 -65L-76 -7H65L110 -59 M-98 13L-73 0H78L96 19 M-106 44L-68 23H66L101 46 M-74 64L-54 42H53L76 62','none','#8b3e32',17)+
 bpPath('M-101 -65L-76 -7H65L110 -59 M-98 13L-73 0H78L96 19 M-106 44L-68 23H66L101 46 M-74 64L-54 42H53L76 62','none','#ed734f',10)+
 bpEllipse(0,0,79,56,bpPaint('red'),'stroke="#863b3b" stroke-width="4"')+
 bpPath('M-34 1 Q-8 35 24 1','none','#6d3233',6)+bpEllipse(42,2,13,8,'#ffc09f')+bpEllipse(-47,2,13,8,'#ffc09f')+eye(-31)+eye(26)+
 bpRepeat(2,i=>bpGroup(i?115:-114,-76,bpPath('M-20 36 Q-59 -19 19 -47 L4 2 50 -16 Q47 49 -20 36Z',bpPaint('red'),'#863b3b',4),'scale('+(i?1:-1)+' 1)')));
}
function bpRope(base,step){
 const rope='M-383 376 C-65 371 85 253 208 344 T384 254L412 212'+(step===2?'Q467 206 509 234':'');
 return base+bpPath('M-800 438Q88 288 479 391T1612 425V2249H-800Z',bpPaint('sand'))+
 bpGroup(step===2?373:112,153,bpBoat(0,0,1.1),'',step===2?'slide':'float')+bpPebble(78,364,1.33)+bpPebble(123,379,1.21)+
 bpPath(rope,'none','#765432',18)+bpPath(rope,'none','#ffdd94',12)+bpPath(rope,'none','#c6894f',10,'stroke-dasharray="3 13"')+
 bpCrab(285,313)+bpCircle(410,213,20,'none','#8d5537',16)+bpCircle(410,213,20,'none','#ffd595',9)+
 bpGroup(0,0,bpBuoy(786,229,false),'','float')+bpGroup(0,0,step===2?bpBuoy(506,163,true):bpBuoy(591,302,true),'',step===2?'pop':'float')+
 (step===1?bpCheck(461,189):'')+(step===2?bpSpray(501,165):'');
}
function bpDoor(x,i,done){
 const emblem=i===1?bpBoat(0,8,.64):i===0?bpPath('M0 -37L12 -12 40 -10 19 9 26 37 0 22 -26 37 -19 9 -40 -10 -12 -12Z',bpPaint('gold'),'#7a512e',4):bpGroup(0,7,bpBell(0,0,.5,true));
 return bpGroup(x,304,bpRect(-125,-122,250,242,4,'#b3b6a8','#696b62',4)+
 bpRepeat(12,j=>bpRect(-121+(j%2)*195,-111+38*Math.floor(j/2),48,33,7,['#85948d','#79858c','#5f7474'][j%3]))+
 bpPath('M-144 -109L0 -184 144 -109V-90H-144Z',bpPaint('terra'),'#854530',4)+
 bpRepeat(13,j=>bpPath('M'+(j*21-126)+' -103v12','none','#713e33',8))+
 bpPath('M-143 -110L0 -185 143 -110 M-142 -89H142','none','#f7c688',8)+
 bpRect(-72,-56,144,173,4,'#553937','#684733',7)+bpRect(-62,-47,124,164,3,done?'#fff6b2':bpPaint('wood'))+
 (done?'':bpRepeat(5,j=>bpPath('M'+(j*21-42)+' -45V114','none','#905237',3)))+
 bpCircle(35,59,8,bpPaint('gold'),'#704834',3)+bpCircle(0,-66,56,bpPaint('paper'),'#92542e',6)+bpGroup(0,-66,emblem)+
 (done?bpSpray(0,-26):''));
}
function bpChannel(base,step){
 if(step){
   return bpSceneBase(false,true)+bpGroup(0,0,bpRepeat(3,i=>bpDoor(156+i*294,i,step===2&&i===1)),'','fade')+
      bpGroup(451,65,bpRect(-113,-54,226,106,9,bpPaint('paper'),'#bd7849',5)+bpPath('M-109 -47L0 24 109 -47 M-111 46L-57 -9 M111 46L57 -9','none','#c48c5e',4)+bpCircle(0,0,49,bpCream,'#b88243',3)+bpBoat(0,8,.56),'rotate(-4)');
 }
 return base+bpPath('M-2500 206H340L89 466 -120 632 -1280 1254H-2500Z M2500 206H570L794 466 1017 666 1653 1390H2500Z',bpPaint('sand'))+
 bpPath('M387 204H517L662 470Q934 825 1771 1754H-987Q29 847 254 470Z','#1d5c90')+
 bpRepeat(10,i=>bpRect(406+(i*39)%91,231+i*21,18+i*3,3,2,'#86cdd9'))+
 bpRepeat(35,i=>bpRect((i*79)%776+60,477+(101*i)%580,17+i,3,3,'#c4eaea50'))+
 bpRepeat(2,j=>bpRepeat(9,i=>bpPebble(450+(j?1:-1)*(93+20*i),216+(i*25),.6+i*.124,j?1:-1)))+
 bpGroup(442,190,bpBoat(0,0,.78),'','float')+
 bpPath('M-25 393Q101 386 220 235M920 362 Q760 352 680 234','none','#fef1bf',43)+
 bpPath('M-25 393Q101 386 220 235M920 362 Q760 352 680 234','none','#b77b4c',4,'stroke-dasharray="10 18"');
}
function bpFlagScene(base,opened){
 const tail=opened?
 bpPath('M0 11Q93 -10 198 10T440 5L386 76 440 156 Q331 187 230 150 T0 164Z',bpPaint('red'),'#913937',6)+
 bpPath('M21 135Q207 -47 384 126','none','#fdd891',13)+bpPath('M22 139H385','none','#fdd891',5)+bpStar(201,44,24,'#fff6ac',false):
 bpPath('M0 7Q157 -19 268 80L348 35 328 83 366 127 265 109Q112 135 0 167Z',bpPaint('red'),'#913937',6)+bpPath('M49 18L254 84 65 99','none','#ac4140',6)+
 bpGroup(247,92,
 bpPath('M-10 3C-112 -27 -50 -109 -5 -15L5 -15C64 -105 108 -19 12 2M0 13Q-52 46 -29 85M4 5Q57 18 53 66','none','#73431e',24)+
 bpPath('M-10 3C-112 -27 -50 -109 -5 -15L5 -15C64 -105 108 -19 12 2M0 13Q-52 46 -29 85M4 5Q57 18 53 66','none','#ffdd84',15)+
 bpRect(-23,-26,46,53,16,bpPaint('gold'),'#744431',5)+bpPath('M-16 -8L16 -19M-15 6L16 -4 M-11 19L16 10','none','#a56125',5));
 return base+bpPath('M140 444Q430 128 795 444Z','#6aaa58')+
 (opened?bpPath('M142 438Q430 128 794 438','none','#ffde72',10,'pathLength="1" class="grow"'):'')+
 bpGroup(268,74,bpRect(-22,-17,22,367,8,bpPaint('wood'),'#764533',4)+bpCircle(-11,-19,19,bpPaint('gold'),'#814531',4)+bpGroup(0,0,tail,'',opened?'flag':''))+
 bpGroup(0,0,bpPath('M39 102H170Q233 93 190 67C167 56 141 77 168 86M569 319H751Q805 312 790 282C775 253 737 265 747 285M62 225H164 M696 45H862','none','#fbfbea',8),'','wind')+
 bpRepeat(32,i=>bpGroup(16+i*28,374+(i*29)%73,bpPath('M1 0Q8 -39 60 -51Q35 -37 1 0Z M0 0Q-12 -22 29 -70Q9 -43 0 0Z',i%2?'#e8de76':'#93c943')))+
 (opened?bpSpray(660,167):'');
}
function bpGarden(base,step){
 return base+bpRepeat(4,j=>bpRepeat(10,i=>bpRect(i*113-140+(j%2)*48,165+42*j,108,40,8,['#947d76','#617578','#687572','#80877b'][(i*5+j*3)%4],'#565955',2)))+
 bpPath('M413 -358Q444 43 450 76','none','#614235',11)+bpPath('M413 -358Q444 43 450 76','none','#ffc068',5,'stroke-dasharray="8 8"')+
 bpBell(450,152,1.42,step===2)+
 bpPath('M-500 371 Q-10 312 400 327 T1665 304V2394H-500Z','#74ab5f')+
 bpEllipse(211,391,100,22,'#315c4777')+bpEllipse(671,393,100,22,'#315c4777')+
 bpGroup(208,341,bpEllipse(0,0,77,66,bpPaint('green'),'stroke="#48663e" stroke-width="5"')+
 bpPath('M0 -64Q32 -114 67 -84 M0 -66 Q-69 -11 0 63M0 -66Q74 -13 0 63 M0 -64Q-132 -24 -20 65 M0 -64Q134 -24 20 65','none','#347040',8))+
 bpGroup(681,333,bpCircle(0,0,61,bpPaint('gold'),'#976031',5)+bpCircle(0,0,48,'none','#c58738',5)+bpStar(0,0,41,bpCream,false))+
 (step<2?bpEllipse(444,402,79,20,'#28604668')+bpGroup(446,345,bpPearl(0,0,52)+bpStar(-32,-34,26),'',step?'float':''):bpSpray(450,210))+
 (step===1?bpCheck(508,344):'');
}

function bpGirl(x,i,quiet){
 const hair=bpPaint('hair'),face=i===1?'#f1bb91':'#ffd1a6',shirt=['teal','pink','gold'][i];
 const behind=i===0?bpCircle(-68,4,33,hair)+bpCircle(68,4,33,hair):i===1?bpRect(-72,-71,144,174,40,hair):bpCircle(25,-65,42,hair);
 const eye=x=>bpGroup(x,1,bpEllipse(0,0,9,13,'#332539')+bpCircle(-2,-4,3,bpCream));
 const hairTop=i===1?bpPath('M-68 -4C-94 -111 79 -117 68 8 Q39 -2 38 -37 L30 -25H-43 L-41 -38 Q-48 -17 -68 -4',hair):
 bpPath('M-66 10Q-87 -83 -8 -82Q71 -88 67 15Q46 -17 14 -50 Q-2 -17 -52 -20Z',hair);
 const sound=bpPath('M65 19 Q82 33 65 47 M80 8 Q109 30 80 58','none','#904d25',7);
 return bpGroup(x,238,behind+bpPath('M-84 117Q-83 46 0 52 Q83 46 84 117Z',bpPaint(shirt),'#814e40',3)+bpPath('M-36 57Q-20 111 0 75 Q20 111 36 57Z',bpCream)+
 bpCircle(-62,7,15,face)+bpCircle(62,7,15,face)+bpEllipse(0,-2,65,63,face)+hairTop+eye(-27)+eye(26)+
 bpEllipse(-42,21,13,7,'#ee8e7a')+bpEllipse(42,21,13,7,'#ee8e7a')+
 bpGroup(-47,-44,bpRepeat(5,j=>bpGroup(0,0,bpEllipse(0,-10,7,9,bpCream),'rotate('+(72*j)+')'))+bpCircle(0,0,7,bpPaint(shirt)))+
 (quiet?bpPath('M-12 33 Q0 40 12 33','none','#8f4444',5):
   bpEllipse(0,32,13,15,'#853641')+bpEllipse(0,39,9,6,'#f48684')+sound+bpGroup(0,0,bpPath('M98 0Q131 30 98 67','none','#b6712d',5),'','shine')));
}
function bpPicture(base,step){
 const whale=bpPath('M-179 17C-167 -78 -22 -87 27 -37 Q97 32 121 -29 Q74 -61 114 -79L158 -43 199 -69 Q219 -29 156 -6 Q66 91 -92 70 Q-163 64 -179 17Z',bpPaint('blue'),'#183c61',5)+
 bpPath('M-167 31 Q-67 64 69 34Q-102 121 -167 31',bpCream)+
 bpPath('M-26 18Q47 -7 45 53 Q16 52 -26 18',bpPaint('teal'),'#1d6175',3)+
 (step?bpPath('M-126 -5 Q-117 7 -103 -6','none',bpInk,6):bpCircle(-115,-5,9,'#153b50')+bpCircle(-112,-8,3,'white'))+
 bpEllipse(-114,15,13,6,'#ed8d9f')+bpStar(-18,-31,15,bpCream);
 return base+bpRect(85,91,730,302,5,'#10253768')+bpRect(85,78,730,302,5,bpPaint('paper'),'#c59d67',4)+
 bpRect(105,100,690,255,1,'#efcc9b')+bpPath('M105 196 Q244 119 370 184T795 162 V355H105Z','#e4b77f')+
 bpPath('M105 245 Q321 272 795 224V355H105Z','#bf966a')+bpRepeat(3,i=>bpGirl(219+i*230,i,i===1&&!step))+
 bpRect(330,67,240,32,2,'#efb363cb')+bpGroup(450,58,whale,'scale(.64)','float')+
 (step?bpSpray(448,207):'');
}
function bpWaves(base,step,found){
 const road='M133 190Q288 73 461 158T771 173';
 const island=bpPath('M-10 210L46 113Q67 77 158 106Q321 12 516 78Q712 46 826 112L925 220Q873 244 747 247T410 213Q249 151 82 251Z',bpPaint('grass'),'#efe5b2',9)+
 bpPath(road,'none','#a88754',56)+bpPath(road,'none','#ffdfa2',48)+bpPath(road,'none','#bc976c',4,'stroke-dasharray="15 18"');
 const posts=bpRepeat(2,i=>bpGroup(i?769:125,i?173:190,bpEllipse(0,7,56,18,'#39613966')+bpEllipse(0,0,42,17,bpPaint('stone'),'stroke="#525f58" stroke-width="5"')+
 (found.has(i?'east':'west')?bpFlag(0,0,1):bpCircle(0,-29,45,'#fff6dc80',bpCream,5,'stroke-dasharray="8 12"')+
 bpPath('M0 -74V-11M-15 -26L0 -12 16 -25','none','#35639a',7))));
 const waves=bpRepeat(3,i=>{
   const x=180+i*270,moving=i!==1;
   return moving?bpGroup(x,329,bpSeaFoam(0,0,1.36)+bpCircle(-73,-53,8,bpCream)+bpCircle(-49,-92,6,bpCream)+bpCircle(22,-93,11,bpCream),'','bob'):
     bpGroup(x,329,step?bpPebble(0,17,1.78)+bpPebble(55,-9,.86):bpSeaFoam(0,0,1.36)+bpPath('M-49 23 L-12 -12 4 5 -26 39M-3 -12 L27 -33','none','#ffeff8bb',5));
 });
 return base+island+(step?posts:'')+waves;
}
function bpLamp(x,y,s=1){
 return bpGroup(x,y,bpCircle(0,0,124,bpPaint('light'))+bpRect(-30,-52,60,109,10,bpPaint('gold'),'#593b31',5)+
 bpPath('M-49 -45 L0 -85 49 -45Z',bpPaint('teal'),'#2e4145',5)+bpRect(-43,41,86,15,3,bpPaint('teal'),'#264853',5)+
 bpPath('M-25 -38V40 M25 -38V40','none','#7c532c',6)+bpStar(0,0,35,bpCream,false)+bpCircle(0,-83,8,bpGold,'#744834',3),'scale('+s+')');
}
function bpHarbour(base,done){
 const fish=i=>bpGroup(i?732:162,i?238:204,
   bpPath('M0 -3 Q105 -35 53 73 Q-1 126 -12 140','none','#7aced2',8)+
   bpPath('M-122 149L-83 164Q-6 90 69 148 Q99 205 36 210 Q-21 226 -79 191L-117 219 -106 187Z',bpPaint('teal'),bpInk,4)+
   bpPath('M-72 157L-38 119 -31 155 M-30 180Q-56 190 -51 205','none',bpInk,7)+
   bpCircle(40,164,18,'#ffffce')+bpCircle(47,164,10,bpInk)+bpPath('M93 186L53 191','none',bpInk,7)+bpLamp(0,0,1.09),'','bob');
 return base+bpPath('M336 470L412 271H494L578 470Z',bpPaint('stone'),'#284251',5)+
 bpRepeat(6,i=>bpRect(398-i*11,281+i*32,109+i*22,23,4,'#818689','#514954',3))+
 bpRect(411,152,78,151,6,bpPaint('stone'),'#2f4959',5)+bpRect(394,139,112,24,5,'#687986','#254455',5)+
 bpLamp(450,99,.98)+bpEllipse(452,302,68,13,'#f9d88377')+
 (done?bpGroup(251,267,bpBoat(0,0,1.25),'','slide')+bpSpray(454,99):fish(0)+fish(1));
}
function bpFinal(base,step){
 if(step<2){
  const disc=bpCircle(450,228,219,'#285365','#d49c51',10)+bpCircle(450,228,205,'#174758','#e8cf95',3)+
    bpRepeat(40,i=>bpGroup(450,228,bpPath('M0 -202V-'+(i%5?195:184),'none','#fff4bc',i%5?2:4),'rotate('+(i*9)+')'));
  const arc='M432 53 Q123 230 432 407';
  const bow=bpPath(arc,'none','#5b9164',44)+bpPath(arc,'none','#d6ed8a',7)+
    bpRepeat(5,i=>bpGroup(298+(i-2)**2*15,131+i*48,bpPath('M-44 7L-12 -34 3 -9 14 -20 34 10Z','#9ed281','#3a7152',3)));
  if(step===0){
    const jetty=(x,y)=>bpPath('M313 230 L'+x+' '+y,'none','#8c6848',27)+
      bpPath('M313 230 L'+x+' '+y,'none','#f8cf84',19,'stroke-dasharray="8 9"')+bpCircle(x,y,44,'#f9e6bc','#ad8148',6)+bpStar(x,y,24,'#cc7e27',false);
    return base+disc+bow+bpPath('M312 230H837','none','#ffeca3',3,'stroke-dasharray="9 14"')+
      jetty(633,72)+jetty(723,230)+jetty(633,384)+bpCircle(313,230,40,bpPaint('gold'),'#694b3c',4)+bpStar(313,230,32,bpCream,false);
  }
  const colors=['#ffe164','#68ec67','#ff615e','#b6794d','#77dafa','#ff9fa5','#c294fc','#618bf6','#ff924c'];
  return base+disc+bow+bpPath('M432 55V406','none','#fff1b2',7,'class="grow" pathLength="1"')+
   colors.map((c,i)=>bpCircle(432,55+i*44,14,c,bpCream,3,'class="pop" style="animation-delay:'+i*.055+'s"')).join('')+
   bpGroup(0,0,bpPath('M305 230H772 M716 194L782 230 716 266Z','#fff8d4','#f9e6a2',9)+bpStar(770,230,36,'#fff',false),'','aim')+
   bpGroup(607,231,bpCircle(0,0,130,bpPaint('light'))+bpBell(0,0,1.16,true),'','pop');
 }
 const home=bpRect(98,185,113,98,3,bpPaint('paper'),'#8c673d',4)+bpPath('M77 198L151 137 230 198Z',bpPaint('red'),'#884232',4)+bpRect(136,217,35,66,2,bpPaint('wood'),'#994b2a',3)+
 bpCircle(162,251,4,bpCream);
 const road='M206 251 Q284 309 377 247 T556 247 T740 253';
 const alt='M203 235 Q402 -105 701 120',other='M201 245Q386 526 689 376';
 const water=bpRepeat(2,i=>bpGroup(490,i?366:92,bpSeaFoam(0,0,.59),'','bob'));
 const cape=bpPath('M30 295L53 198 168 126 287 213Q341 215 418 161 Q511 132 613 202L743 149 832 192 875 294 697 328 Q608 368 520 300 T361 308 L218 338Z',bpPaint('grass'),'#f7dd8f',10);
 return base+bpRect(13,13,874,434,22,'#205d74','#e4bc76',6)+cape+
 bpPath(road,'none','#90613c',40)+bpPath(road,'none',step===3?'#fff6ab':'#e9c686',32)+
 bpPath(alt+' '+other,'none','#f4c785',18,'stroke-dasharray="18 13"')+water+
 bpGroup(719,93,bpLamp(0,0,.68),'','bob')+bpGroup(708,379,bpLamp(0,0,.68),'','bob')+
 home+bpFlag(245,270,.66)+bpFlag(665,272,.66)+bpLamp(782,222,.73)+
 (step===3?bpPath(road,'none','#fff',11,'class="grow" pathLength="1"')+bpSpray(209,225):'');
}

function bpChoices(n,step,found){
 // name, screen-reader label, x, y, width, height, correct.
 switch(n){
  case 1:return [['old','只有一條車道的橋',20,34,420,392,false],['new','兩輛車迎面通過的橋',460,34,420,392,true]];
  case 2:return [
   ['left',found.has('left')?'已經數過的左葉':'左邊的綠葉',182,28,245,195,!found.has('left')],
   ['right',found.has('right')?'已經數過的右葉':'右邊的綠葉',451,0,246,180,!found.has('right')],
   ['pot','花盆',284,239,334,184,false]];
  case 3:return [
   ['crab','小蟹的大鉗子和繩頭',301,139,179,175,step===0],
   ['blue','藍白浮球',697,132,184,213,false],
   ['red','紅白浮球',491,192,190,211,step===1]];
  case 4:return step?[['sun','星星門牌',32,123,253,307,false],['boat','帆船門牌',322,123,253,307,true],['bell','貝鈴門牌',615,123,254,307,false]]:
     [['land1','左邊的沙路',18,188,256,255,false],['water','中間的深藍港道',300,128,298,322,true],['land2','右邊的沙路',622,188,256,255,false]];
  case 5:return [['post','木頭旗杆',169,8,165,415,false],['knot','旗尾的繩結',430,88,229,179,true],['grass','吹彎的小草',555,303,321,152,false]];
  case 6:return [['bell','懸掛的貝鈴',294,31,312,218,step===1],['melon','瓜',93,251,216,189,false],['pearl','珍珠',337,251,218,187,step===0],['coin','金幣',580,250,205,190,false]];
  case 7:return [['first','左邊正在唱歌的女孩',107,108,222,242,false],['silent','中間閉著嘴巴的女孩',337,108,222,242,true],['last','右邊正在唱歌的女孩',571,108,222,242,false]];
  case 8:return step?[['west','老路左端',25,38,197,216,!found.has('west')],['east','老路右端',679,33,210,215,!found.has('east')],['sea','海裡的暗礁',330,269,248,175,false]]:
    [['westWave','左邊有水滴的浪花',47,209,258,211,false],['fake','中間沒有水滴的浪花',329,209,244,211,true],['eastWave','右邊有水滴的浪花',598,209,256,211,false]];
  case 9:return [['fish1','左邊魚頭上的燈',37,85,254,308,false],['fixed','中間立在岸上的燈',332,1,236,310,true],['fish2','右邊魚頭上的燈',607,105,246,318,false]];
  case 10:return !step?[['upper','朝右上方的舊堤',504,0,250,145,false],['straight','朝正右方的舊堤',479,151,330,151,true],['lower','朝右下方的舊堤',507,309,253,147,false]]:
   step===1?[['hill','山與弓弦',176,39,301,383,false],['shell','珍珠貝鈴',479,92,248,276,true]]:
   [['high','上方越過海面的路',271,0,558,137,false],['safe','沿岸連著兩面藍旗的路',219,146,624,179,true],['low','下方經過礁石的路',264,330,570,125,false]];
  default:throw new RangeError('未知的月沙島區域');
 }
}
function bpScene(n,step,found){
 const night=n===7||n>=9;
 const bg=bpSceneBase(night,[2,5,6].includes(n),n===8);
 switch(n){
  case 1:return bg+bpPostcard(229,false,step)+bpPostcard(671,true,step);
  case 2:return bpPlant(bg,found);
  case 3:return bpRope(bg,step);
  case 4:return bpChannel(bg,step);
  case 5:return bpFlagScene(bg,step);
  case 6:return bpGarden(bg,step);
  case 7:return bpPicture(bg,step);
  case 8:return bpWaves(bg,step,found);
  case 9:return bpHarbour(bg,step);
  case 10:return bpFinal(bg,step);
 }
}
function bpEdgeFlowers(n){
 if(![3,5,6].includes(n))return '';
 return bpRepeat(2,j=>bpGroup(j?900:0,0,
   bpRepeat(4,i=>bpGroup(58+Math.cos(i*11+j*23)*90,558+i*169+j*37,
     bpRepeat(4,k=>bpGroup(k*28,0,bpPath('M0 8Q-21 -50 57 -105Q50 -46 0 8Z',k%2?'#307352':'#91b44f')+
       bpPath('M0 8 Q39 -54 64 -63','none','#f3ea7c75',4),'rotate('+(k-2)*26+')'))+
     bpRepeat(3,m=>bpGroup(m*55-15,-9-(m*71)%50,bpRepeat(5,k=>bpGroup(0,0,bpEllipse(0,-12,9,13,'#fffae9'),'rotate('+72*k+')'))+bpCircle(0,0,8,'#eca84d'),'scale('+(.32+(i+m)%3*.18)+')')),
       'scale('+(.73+i*.09)+')')),
       'scale('+(j?-1:1)+' 1)'));
}
function bpHits(choices){
 return choices.map(([id,title,x,y,w,h])=>'<g role="button" data-choice="'+id+'" class="target" tabindex="0" aria-label="'+title+'">'+bpRect(x,y,w,h,28,'transparent','none',1,'class="touch"')+'</g>').join('');
}
export function mountPuzzle(host,number,onWin){
 const n=Number(number),level=bpLevels[n-1];
 if(!level||typeof onWin!=='function')throw new TypeError('需要有效的任務和完成動作');
 const wrap=document.createElement('div');
 wrap.className='baisha-puzzle';
 wrap.style.cssText='position:relative;display:block;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;flex:1 1 auto;';
 host.replaceChildren(wrap);
 const root=wrap.attachShadow({mode:'open'});
 root.innerHTML='<style>'+bpStyles+'</style><div class="root" lang="zh-Hant-TW"><div class="panel"><h2 class="task" aria-live="polite"></h2>'+
  '<button class="listen" type="button" aria-label="聽任務" title="聽任務"><svg aria-hidden="true" viewBox="0 0 36 36"><path fill="currentColor" d="M1 12H8L19 3V33L8 24H1Z"/><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M23 11Q30 18 23 25 M28 6Q40 18 28 30"/></svg></button></div>'+
  '<div class="art"></div><div class="footer"><div class="steps"></div><p role="status" class="status"></p></div></div>';
 const get=selector=>root.querySelector(selector);
 const title=get('.task'),art=get('.art'),dots=get('.steps'),note=get('.status'),footer=get('.footer'),listen=get('.listen');
 const found=new Set(),total=level.length-1;
 let step=0,miss=0,choices=[],closed=false,won=false,timer=null,voice=null;
 const active=()=>!closed&&wrap.parentNode===host&&host.isConnected;
 function render(keyboard=false){
   choices=won?[]:bpChoices(n,step,found);
   const text=won?level[total]:level[step][0];
   title.textContent=text;
   note.textContent=won?'完成任務！':level[step][1];
   footer.className='footer'+(won?' ok':'');
   dots.setAttribute('aria-label','完成 '+step+' 步，共 '+total+' 步');
   dots.innerHTML=bpRepeat(total,i=>'<i class="'+(i<step?'done':i===step?'here':'')+'"></i>');
   art.dataset.step=String(step);
   art.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+BP_WIDTH+' '+BP_HEIGHT+'" role="group" aria-label="'+text+'">'+bpDefs(n===7||n>=9)+
     '<g aria-hidden="true">'+bpScene(n,step,found)+bpEdgeFlowers(n)+'</g>'+bpHits(choices)+'</svg>';
   if(keyboard&&!won){
     const first=[...art.querySelectorAll('.target')].find(t=>!found.has(t.dataset.choice));
     first?.focus({preventScroll:true});
   }
 }
 function silence(){
   if(!voice)return;
   voice.onend=voice.onerror=null;voice=null;
   window.speechSynthesis?.cancel();
 }
 listen.hidden=!window.speechSynthesis||!window.SpeechSynthesisUtterance;
 listen.addEventListener('click',()=>{
   if(!active()||won)return;
   silence();
   const speech=new SpeechSynthesisUtterance(title.textContent+'　'+note.textContent);
   speech.lang='zh-TW';speech.rate=.83;voice=speech;
   speech.onend=speech.onerror=()=>{if(voice===speech)voice=null;};
   window.speechSynthesis.speak(speech);
 });
 function choose(target,keyboard){
   if(!active()||won||target&&!art.contains(target))return;
   const choice=choices.find(c=>c[0]===target?.dataset.choice);
   if(!choice?.[6]){
     miss++;
     footer.className='footer help';
     note.textContent=(choice&&found.has(choice[0])?'這邊完成了。':'再找找。')+level[step][1];
     if(target){target.classList.remove('error');target.getBoundingClientRect();target.classList.add('error');}
     if(miss>=2)for(const c of choices)if(c[6])get('[data-choice="'+c[0]+'"]').classList.add('guide');
     return;
   }
   silence();
   found.add(choice[0]);step++;miss=0;
   won=step===total;
   render(keyboard);
   if(won){
     listen.hidden=true;
     timer=window.setTimeout(()=>{if(active())onWin();},n===5||n===10?2000:1510);
   }
 }
 art.addEventListener('click',e=>{e.stopPropagation();choose(e.target.closest('.target'),e.detail===0);});
 art.addEventListener('keydown',e=>{
   const target=e.target.closest('.target');if(!target)return;
   const keys=['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'];
   if(keys.includes(e.key)){
     e.preventDefault();e.stopPropagation();
     const list=[...art.querySelectorAll('.target')],i=list.indexOf(target);
     list[(i+list.length+(keys.indexOf(e.key)<2?1:-1))%list.length].focus({preventScroll:true});
   }else if(e.key==='Enter'||e.key===' '){
     e.preventDefault();e.stopPropagation();if(!e.repeat)choose(target,true);
   }
 });
 render();
 return function closePuzzle(){
   if(closed)return;
   closed=true;window.clearTimeout(timer);silence();wrap.remove();
 };
}
