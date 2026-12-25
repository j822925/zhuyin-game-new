import {forestMusic} from './adventure-music.js';
import {loadIslandSheet,drawIslandSheet} from './adventure-island-walk-sheet.js';
import {outfitAsset} from './data/island-wardrobe.js';
import {el,action} from './adventure-baisha-post-view.js';
import {paperArt} from './adventure-baisha-puzzles.js';
const {path:p,rect:r,circle:c,group:g,repeat:rep,defs,boat,base,bell,lamp,star,crab,flag,plant,pearl}=paperArt;
const label=(x,y,value,size=30,fill='#254557')=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" font-weight="800" font-family="system-ui,sans-serif" fill="'+fill+'" font-size="'+size+'">'+value+'</text>';
const ink='#324858',paper='#fff6da',wood='#9e572e',teal='#1f706b';
const chip=(x,y,str,w=148)=>r(x-w/2,y-29,w,53,23,paper,wood,3)+label(x,y+8,str,25);
const dots=(x,y,n)=>rep(n,i=>c(x+i*25,y,7,'#ffefae',wood));
const wave=(x,y,move)=>g(x,y,p('M-69 17Q-39 17 -30 -8Q-5 -58 48 -16Q14 -19 28 2T70 17Z','#50cde0','#e6ffff',7)+p('M-33 -13Q0 -62 48 -16','none','white',12)+c(24,-40,6,'white'),' ',move?'lp-tide':'');
const chair=(x,y,fox=false)=>g(x,y,r(-79,-53,158,113,12,'url(#bp-wood)',wood,6)+p('M-63 60v47M63 60v47','none',wood,12)+r(-92,45,184,28,11,'#ecaa64',wood,5)+(fox?p('M-42 -33L-20 -16Q0 -26 20 -16L42 -33L36 6Q0 58 -36 6Z','#ffab52',wood,4)+dots(-14,1,2)+c(0,16,5,ink)+p('M-30 -20Q-20 -73 28 -50L49 -26Z','#3786c0',ink,4)+star(6,-39,9):''));
function person(x,y,kind,size=1){
 const hat=/帽|爺|漁|阿公/.test(kind),old=/阿|婆|爺|眼鏡|帽/.test(kind),braid=kind.includes('辮'),hair=old?'#e0ded9':'#664336',shirt=/妹|小朋友/.test(kind)?'#f28b64':braid?'#ab79cf':'#399c9a';
 return g(x,y,p('M-16 -37V-5M16 -37V-5','none',ink,19)+p('M-44 -33L-30 -84Q0 -110 30 -84L44 -33Z',shirt,ink,4)+
 p('M-26 -74L-51 -45M26 -74L51 -48','none','#ffd2a2',15)+
 (braid?rep(8,i=>c(i%2?57:-57,-117+Math.floor(i/2)*13,10,hair)):'')+
 c(0,-128,56,hair,ink,3)+c(0,-120,47,'#ffddb5',wood,3)+p('M-46 -127Q-44 -183 0 -179Q45 -176 46 -128Q16 -138 6 -155Q-8 -137 -46 -127Z',hair)+
 (hat?r(-39,-196,78,34,16,'#f5cc71',wood,3)+r(-64,-171,128,12,6,'#edba59',wood,3):'')+
 rep(2,i=>g(38*i-19,-120,(kind.includes('眼鏡')?c(0,0,16,'none',ink,3):'')+c(0,0,5,ink)+c(0,-2,2,'white')+c(i?12:-12,13,6,'#f69a7b')))+
 p('M-10 -102Q0 -90 10 -102','none',wood,4),'scale('+size+')');
}
function pen(x,y,icon){
 return g(x,y,r(-106,-66,212,132,8,'url(#bp-paper)',wood,4)+p('M-104 -64L0 12 104 -64M-104 64L-23 -6M104 64L23 -6','none','#c99a56',3)+c(0,12,25,'#b9483d')+label(0,21,icon,26,'white'));
}
function sketch(i,x,y,k){
 const drawings=[
  p('M0 39V-17M0 3Q-58 4 -62 -37Q-6 -43 0 3Q19 -59 62 -36Q54 3 0 3','#74b861',teal,4)+p('M-35 15H35L28 50H-28Z','#c5824e',wood,4),
  g(0,0,crab(0,0),'scale(.61)'),
  boat(0,10,.7),
  g(-20,46,flag(0,0,.78)),
  p('M-73 6Q-55 -55 -6 -31Q16 0 40 0Q36 -26 61 -34L69 -9L48 11Q-37 77 -73 6','#629999',ink,4)+c(-39,0,5,ink)+p('M-43 21Q-22 34 4 14','none',paper,4),
  wave(0,17,false),
  p('M-66 -26Q0 103 66 -26Z','#eb5b50',teal,10)+rep(5,j=>c(18*j-36,j%2?7:-9,3,ink)),
  lamp(0,6,.68),
  rep(3,j=>g((j-1)*51,0,p('M-25 -7Q0 48 25 -7Z','#6ebaca',ink,3)+c(0,-12,18,paper,ink,2)+r(-22,-11,44,12,3,teal),'scale('+(1-j*.15)+')'))
 ];
 return g(x,y,drawings[i],'scale('+k+')');
}
const routeData=[
 ['榕樹下的小朋友','小苗又長了一片葉子。'],['漁人爺爺','小螃蟹也要來吃飯！'],['木匠阿公','我做好了一張特別的椅子。'],
 ['草坡上的小女孩','沿著紅旗走，一定找得到。'],['兩位阿嬤','猜猜，這次為誰留位子？'],['兩村的婆婆','藍旗旁的路，我們一起走。'],
 ['瓜田兩姊妹','最甜的那片，還留著喔！'],['暖燈碼頭的阿婆','我把飯煮好了。'],['三姊弟','今天，換我們等你！']
];
const arc=Array.from({length:11},(_,i)=>[Math.round(432-6*i*(10-i)),55+35*i]);
const pathOf=pts=>pts.length?'M'+pts.map(x=>x.join(' ')).join('L'):'';
export function mountActivity(host,key,onWin,{speak,id,s,photo,bow}){
 const box=el(host,'div','letter-game'),bar=el(box,'div','lp-bar'),title=el(bar,'h3'),board=el(box,'div','lp-board'),note=el(box,'div','lp-note');
 note.setAttribute('role','status');title.setAttribute('aria-live','polite');
 action(bar,'聽任務',()=>speak(title.textContent+'。'+note.textContent));
 let frame=0,fox=null,live=true,locked=false,n=0,active=-1,marks=[],slide=null,interval=null,timer=null,ctx=null;
 const done=(text,data,delay=1100)=>{if(locked)return;locked=true;note.textContent=text;box.classList.add('lp-solved');timer=setTimeout(()=>{if(live&&host.isConnected)onWin(data);},delay);};
 function ding(){
  if(!live||document.hidden||!globalThis.AudioContext||!forestMusic.state().enabled)return;
  try{
   ctx??=new AudioContext();const a=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
   a.frequency.value=1200;gain.gain.setValueAtTime(.055,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.65);
   a.connect(gain).connect(ctx.destination);a.start();a.stop(t+.7);
  }catch{}
 }
 if(key==='receive')void loadIslandSheet(outfitAsset('fox','resident')).then(image=>fox=image).catch(()=>{});
 function present(x){
  if(locked)return;
  const overlay=el(board,'canvas','lp-postman');overlay.width=900;overlay.height=460;
  const ctx=overlay.getContext('2d'),start=performance.now();
  const side=x<410?1:-1;
  function walk(now){
   if(!live)return;
   const f=Math.min(1,(now-start)/1250),h=Math.max(0,Math.min(1,(f-.55)/.42));
   const y=365,px=x+side*(157+176*(1-Math.sin(f*Math.PI*.64)));
   ctx.clearRect(0,0,900,460);
   if(fox)drawIslandSheet(ctx,fox,{x:px,y,height:189,direction:side===1?3:1,phase:f*3,walking:f<.69,outfit:'fox-postman'});
   if(id!=='deep'){
    ctx.save();ctx.translate(px-side*(31+95*h),286-26*h);ctx.rotate(side*(1-h)*.12);
    ctx.fillStyle='#fff4d1';ctx.strokeStyle='#93532c';ctx.lineWidth=3;
    ctx.fillRect(-41,-27,82,54);ctx.strokeRect(-41,-27,82,54);
    ctx.beginPath();ctx.moveTo(-41,-27);ctx.lineTo(0,3);ctx.lineTo(41,-27);ctx.stroke();
    ctx.beginPath();ctx.arc(0,3,10,0,2*Math.PI);ctx.fillStyle='#c95449';ctx.fill();ctx.restore();
   }
   if(f<1)frame=requestAnimationFrame(walk);
  }
  frame=requestAnimationFrame(walk);done(id==='deep'?'跟著大人一起到門前。':'阿橘從安全的地方跑回來，親手遞出信。',null,1580);
 }
 function draw(){
  const dark=['route','arrow','harbour','arc'].includes(key);
  let svg=defs(dark)+base(dark,!dark&&key!=='buoys'&&key!=='lens'),actions=[];
  const ask=(a,b)=>{title.textContent=a;note.textContent=b;};
  function hit(name,x,y,w,h,run){
   const index=actions.push(run)-1;
   svg+='<g data-hit="'+index+'" role="button" aria-label="'+name+'" tabindex="0" class="lp-hit">'+r(x-w/2,y-h/2,w,h,18,'transparent')+'</g>';
  }
  function again(){n++;draw();}
  function wrong(t){note.textContent=t;note.animate?.([{opacity:.35},{opacity:1}],{duration:300});}
  if(key==='receive'||key==='sisters'){
   const names=key==='sisters'||id==='shell'?['姊姊','妹妹']:id==='whale'?['戴眼鏡的阿嬤','戴草帽的阿嬤']:id==='watch'?['海邊的婆婆','山邊的婆婆']:id==='deep'?['大姊姊','二姊姊','弟弟']:[s.recipient];
   ask(key==='sisters'?'點一位正在澆瓜的姊妹，和她說話。':'點選'+s.recipient+'。',key==='sisters'?'兩姊妹正忙著從井裡提水。':'等你點選，阿橘才會走上前去。');
   board.style.backgroundImage='url(assets/baisha-battles-v1/'+id+'.webp)';svg=defs(false);
   names.forEach((name,i)=>{
    const x=450+(i-(names.length-1)/2)*273;
    svg+=person(x,353,name,name==='妹妹'||name==='弟弟'?1.22:1.5)+chip(x,402,name,Math.max(160,name.length*29+40));
    hit(name,x,236,257,400,()=>key==='sisters'?done('過去打個招呼吧！',null,450):present(x));
   });
  }else if(key==='shell'){
   ask('鈴聲從哪裡來？','留意瓜葉下面。什麼東西會偷偷移動？');
   svg+=rep(3,j=>rep(10,i=>r(i*102-(j%2)*49,155+j*48,100,45,13,['#aa9784','#7e8580','#c0a892'][(i+j)%3],ink,2)))+bell(442,103,1,false);
   [125,337,550,766].forEach((x,i)=>{
    const art=[c(0,0,66,'#74b450',teal,5)+p('M0 -66Q-70 0 0 66M0 -66Q70 0 0 66M0 -66V66','none',teal,10),r(-52,-33,104,78,11,'#85b9c2',ink,4)+p('M-36 -35Q0 -126 36 -35M-44 -10L-95 -55','none',ink,14),bell(0,0,.92,false),p('M-62 -12Q0 -134 62 -12','none',wood,10)+r(-67,-18,134,79,23,'#dfa358',wood,6)+rep(4,j=>p('M-62 '+(j*16-7)+'h124','none',wood,4))][i];
    svg+=g(x,320,art+(i===2?g(0,-86,chip(0,0,'叮！',90),'','lp-ding'):''),'',i===2?'lp-hide':'')+g(x-22,361,p('M0 21Q-72 16 -75 -29Q-10 -32 0 21Q21 -47 74 -28Q55 30 0 21','#6da145',teal,4),'',i===2?'lp-shake':'');
    hit(['西瓜','澆水壺','瓜葉下的大貝殼','竹籃'][i],x,309,195,246,()=>i===2?done('找到了！那片葉子底下有東西！'):wrong('再看一下，叮的一聲，哪片葉子也跟著動了？'));
   });
   if(!interval){ding();interval=setInterval(ding,3100);}
  }else if(key==='buoys'){
   const ships=['27','53','81'],pairs=['81','27','53'];
   ask('替漁船找回兩顆同船號的浮球。','先選船，再點同號的那一對浮球。漁人會把它們繫在漁網兩端。');
   ships.forEach((num,i)=>{
    const x=155+295*i;
    svg+=g(x,150,boat(0,0,1.42)+chip(0,42,num+' 號')+(marks.includes(num)?star(85,-75,28):''))+(i===active? r(x-130,21,260,215,24,'none','#ffcb40',9):'');
    hit(num+' 號漁船',x,130,270,225,()=>{if(!marks.includes(num)){active=i;draw();note.textContent='找找 '+num+' 號船的兩顆浮球。';}});
   });
   pairs.forEach((num,i)=>{
    const x=155+295*i;
    svg+=g(x,342,p('M-64 13Q0 113 64 13','none',paper,7)+rep(2,j=>g(j?63:-63,0,c(0,0,54,'url(#bp-red)',ink,4)+r(-54,-25,108,50,15,paper)+label(0,13,num,37)))+(marks.includes(num)?chip(0,70,'已配對'):''));
    hit(num+' 號浮球',x,345,270,180,()=>{
     if(active<0||ships[active]!==num)return wrong(active<0?'先選一艘船喔！':'兩邊的數字不一樣，再比一次。');
     marks.push(num);active=-1;draw();if(marks.length===3)done('每一艘船都找到自己的網了！');
    });
   });
  }else if(key==='arc'||key==='arrow'){
   const trace=key==='arc',pts=trace?marks:bow.length?bow:arc;
   ask(trace?'順著海岸，描出一張弓。':'哪一座舊碼頭像箭，正對弓心？',trace?'從亮點開始，拖曳或依序點亮。':'只看星盤，留在岸上。找出從弓心筆直伸向海面的一條線。');
   svg+=c(450,230,215,'#1a526b','#efd394',11)+rep(36,i=>g(450,230,p('M0 -211v11','none',paper,3),'rotate('+10*i+')'))+
    p(pathOf(arc)+'L105 405L105 55Z','#70a060','#c3e099',6)+rep(4,i=>g(205,110+77*i,p('M-55 15L-15 -39L10 -5L23 -20L51 15Z','#bad97f',teal,4)))+
    p(pathOf(pts),'none','#65deff',13)+(pts.length>=arc.length?p('M432 55V405','none','#acfaff',6):'');
   if(trace){
    svg+=label(641,211,'順風燈',30,paper)+label(641,262,marks.length+' / 11',33,paper);
    arc.forEach(([x,y],i)=>{svg+=c(x,y,i===marks.length?19:10,i===marks.length?'#ffee72':i<marks.length?'#59ecff':'#fff8c7',teal,3);if(i===marks.length)hit('海岸亮點 '+(i+1),x,y,96,84,()=>add(x,y));});
   }else{
    [[640,75],[747,230],[640,385]].forEach(([x,y],i)=>{
     svg+=p('M282 230L'+x+' '+y,'none',wood,25)+p('M282 230L'+x+' '+y,'none','#efc987',19,'stroke-dasharray="9 6"')+c(x,y,40,paper,wood,5)+star(x,y,26,'#e69544');
     if(n===1&&i===1)svg+=p('M280 230H748M704 199L748 230L704 261','none','white',11);
     hit(['右上方的舊碼頭','正右方的舊碼頭','右下方的舊碼頭'][i],x,y,156,135,()=>{if(i!==1)return wrong('看看弓弦的中間。箭要和弓弦垂直。');again();done('就是這支箭！十盞星燈都亮了！');});
    });
   }
  }else if(key==='chairs'){
   const names=['戴眼鏡的阿嬤','留給綁辮子的老朋友','戴草帽的阿嬤'],order=[0,2,1];
   ask('照著舊照片排好座位。','點一個位子，'+names[order[n]??1]+'。');
   svg+=r(197,10,506,172,8,paper,wood,3)+rep(3,i=>person(315+135*i,136,names[i],.57)+label(315+135*i,167,['眼鏡','辮子','草帽'][i],21));
   [182,450,718].forEach((x,i)=>{
    svg+=chair(x,305)+(marks.includes(i)?i===1?chip(x,313,'留位子'):person(x,351,names[i],.89):'')+chip(x,422,['左邊','中間','右邊'][i]);
    hit(['左邊','中間','右邊'][i],x,317,231,270,()=>{if(i!==order[n])return wrong('看一下舊照片，再想想她坐在哪裡。');marks.push(i);again();if(n===3)done('中間的位子，一直為妳留著。');});
   });
  }else if(key==='lens'){
   ask('比一比，哪朵浪花沒動過？','按快門拍兩次，對照上、下兩排照片。');
   for(let j=0;j<n;j++){
    svg+=r(68,12+j*161,764,151,10,paper,wood,3)+r(79,22+j*161,742,131,6,'#2186a2')+label(114,105+j*161,j+1,31,paper);
    [240,458,675].forEach((x,i)=>{svg+=wave(x+j*[-42,0,49][i],105+j*161+j*[-13,0,15][i],false);
     if(n===2)hit('照片 '+(j+1)+' 的第 '+(i+1)+' 朵浪花',x,86+j*161,215,143,()=>i===1?done('真潮燈照出鏡子裡的假浪！'):wrong('這朵浪花移動過了。再看看！'));});
   }
   if(n<2){svg+=chip(450,389,'按快門 '+(n+1)+' / 2',260);hit('按快門',450,387,290,115,again);}
   else svg+=chip(450,390,'點一下沒移動的浪花',340);
  }else if(key==='harbour'){
   ask('哪一盞才是岸燈？','先看一會兒。找出一直留在原地的燈，用暖港燈點亮它。');
   svg+=r(345,319,251,155,5,'url(#bp-wood)',wood,4);
   [163,456,737].forEach((x,i)=>{
    const stand=[boat(0,72,1.6),p('M0 0V140','none',wood,22),c(0,88,47,'#e06847',ink,5)+r(-47,76,94,23,6,paper)][i];
    svg+=g(x,183,stand+(i===1&&n?lamp(0,0,1):r(-39,-49,78,105,8,'#5d7276',ink,6)+p('M-56 -49L0 -85L56 -49Z','#eab876',ink,5)+r(-29,-36,58,72,6,'#90bfc8',ink,3)),'',i===0?'lp-tide':i===2?'lp-bob':'');
    hit(['漁船的燈','碼頭的燈柱','浮標的燈'][i],x,234,250,373,()=>{if(i!==1)return wrong('再仔細看看，哪一盞燈一直待在原來的地方呢？');again();ding();let beats=1;interval=setInterval(()=>{ding();if(++beats===3)clearInterval(interval);},430);done('金色岸燈亮起來了！小星號要靠岸了。');});
   });
  }else if(key==='route'){
   ask(['搖一搖瓜田的小貝鈴。','在有三道光的小屋插藍旗。','在暖燈碼頭再插一面藍旗。','哪條路能到阿姨家？','沿著海岸，跟大人一起走。'][n],n<3?'請留在岸上，從星盤上找路。':'真路旁的浪花會動，岸上的金燈固定不動。');
   svg+=r(22,46,173,354,53,'#92b77c')+r(693,53,187,336,47,'#92b77c');
   [98,230,362].forEach((y,i)=>{
    if(n===4&&i!==2)return;
    svg+=p('M146 230Q165 '+y+' 259 '+y+'H636Q723 '+y+' 749 230','none','#5e795c',54)+p('M146 230Q165 '+y+' 259 '+y+'H636Q723 '+y+' 749 230','none','#efd195',39)+
     wave(358,y+9,i!==0)+g(525,y,lamp(0,0,.62),'',i===1?'lp-bob':'')+chip(621,y,i+1,62);
    if(n===3)hit('第'+(i+1)+'條路',445,y,494,116,()=>{if(i!==2)return wrong(i?'燈在搖晃，是假燈！':'浪花靜止不動，是鏡子！');again();done('兩條假路都碎了！沿著藍旗去接三姊弟吧。');});
   });
   svg+=lamp(95,226,.98)+chip(97,344,'暖燈碼頭',179)+r(729,169,137,122,7,paper,wood,4)+p('M707 176L798 94L888 176Z','#df7045',wood,5)+chip(799,345,'阿姨家');
   if(n)svg+=rep(3,i=>'<g class="lp-reply" style="animation-delay:'+i*.42+'s">'+lamp(752+44*i,226,.42)+'</g>');
   if(n>=2)svg+=flag(712,170,.9);
   if(n>=3)svg+=flag(63,146,.9);
   if(!n){svg+=bell(451,222,1.2,true);hit('搖響小貝鈴',451,225,234,239,()=>{ding();again();});}
   if(n===1||n===2)for(let i=0;i<2;i++)hit(i?'小屋':'暖燈碼頭',i?802:100,217,192,352,()=>i===2-n?again():wrong('看清楚要放藍旗的地方。'));
  }else if(key==='knock'){
   ask(n<3?'到送信小屋敲三下門。':'今天換你當郵差！',n<3?'叩！'.repeat(n)+'再敲 '+(3-n)+' 下。':'把厚厚的信交給阿橘。');
   svg=defs(false);board.style.backgroundImage='url(assets/baisha-post/counterview.jpg)';
   if(n<3){svg+=r(284,16,332,441,24,'url(#bp-wood)',wood,7)+rep(6,i=>p('M'+(317+i*53)+' 22V450','none',wood,4))+chip(450,116,'送信小屋',226)+c(557,245,23,'url(#bp-gold)',wood,3)+dots(425,350,n);hit('敲門',450,230,356,436,again);}
   else{svg+=pen(450,188,'橘')+chip(450,355,'郵差阿橘先生，有你的信！',418);hit('郵差阿橘先生，有你的信！',450,229,540,418,()=>done('阿橘打開信封。'));}
  }else if(key==='unfold'){
   const [from,msg]=routeData[n];
   ask('拉開摺好的信紙。','向左滑或點右邊的箭頭。每一頁都有一幅畫。');
   svg+=r(69,22,762,414,14,'url(#bp-paper)',wood,6)+rep(8,i=>p('M'+(150+i*84)+' 31v395','none','#dfbf84',2,'stroke-dasharray="5 10"'))+
    rep(n+1,i=>sketch(i,140+i*77,73,.48))+label(450,152,from,34)+sketch(n,450,218,1.12)+label(450,307,msg,31)+chip(450,387,(n+1)+' / 9')+chip(717,380,n<8?'下一幅 →':'讀邀請卡',160);
   if(n){svg+=chip(181,380,'← 上一幅',169);hit('上一幅',181,380,185,108,()=>{n--;draw();});}
   hit(n<8?'下一幅':'讀邀請卡',718,377,198,112,turn);
  }else if(key==='seat'){
   ask('大家把哪張椅子留給阿橘？','找一找，有小狐狸和藍帽子的空椅子。');
   [168,450,732].forEach((x,i)=>{
    svg+=chair(x,226,i===1)+(i!==1?person(x,278,i?'妹妹':'阿公'):n?label(x,238,'🦊',87):'');
    hit(['左邊的椅子','中間的椅子','右邊的椅子'][i],x,225,257,295,()=>{if(i!==1)return wrong('那裡已經有人坐了。');again();done('是我的位子！我要畫一隻小狐狸，當作回信。');});
   });
  }else if(key==='shutter'){
   ask('阿橘入鏡了！按下快門。','等阿橘站好，再點圓形快門。');
   svg=defs(false)+'<image href="'+photo+'" width="900" height="460" preserveAspectRatio="xMidYMid slice"/>'+p('M30 95V26H117M783 26H870V95M30 369V434H117M783 434H870V369','none','white',6)+c(450,398,50,paper,ink,5)+c(450,398,39,'#be4943',wood,3);
   hit('按快門',450,394,160,129,()=>{board.animate?.([{opacity:.1},{opacity:1}],600);done('喀嚓！阿橘，不可以偷偷踮腳尖喔！');});
  }
  board.innerHTML='<svg viewBox="0 0 900 460" role="group" aria-label="'+title.textContent+'">'+svg+'</svg>';
  board.querySelectorAll('[data-hit]').forEach(b=>{
   const fire=()=>{if(live&&!locked)actions[Number(b.dataset.hit)]();};
   b.onclick=e=>{if(key!=='arc'||e.detail===0)fire();};b.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();fire();board.querySelector('[data-hit]')?.focus({preventScroll:true});}};
  });
 }
 function turn(){if(n===8)done('九幅小畫連在一起，是一張邀請卡！');else againPage();}
 function againPage(){n++;draw();}
 function add(x,y){
  const a=arc[marks.length];if(!a||Math.hypot(x-a[0],y-a[1])>40)return;
  marks.push([Math.round((x+2*a[0])/3),Math.round((y+2*a[1])/3)]);draw();
  if(marks.length===arc.length)done('連上弓弦了！你的弓會留在星盤上。',marks,1600);
 }
 function move(e){
  if(key!=='arc'||slide===null||locked)return;
  const mat=board.querySelector('svg').getScreenCTM();
  if(mat){const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(mat.inverse());add(pt.x,pt.y);}
 }
 board.onpointerdown=e=>{slide=e.clientX;if(key==='arc'){board.setPointerCapture(e.pointerId);move(e);}};
 board.onpointermove=move;
 board.onpointerup=e=>{
  if(slide!==null&&key==='unfold'&&!locked&&Math.abs(slide-e.clientX)>36){
   if(slide>e.clientX)turn();else if(n){n--;draw();}
  }
  slide=null;
 };
 board.onpointercancel=()=>{slide=null;};draw();
 return ()=>{live=false;cancelAnimationFrame(frame);clearInterval(interval);clearTimeout(timer);ctx?.close().catch(()=>{});};
}
