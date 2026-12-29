import {postScenes,postRoute,lampGuide,returnMail} from './data/baisha-mail-story.js';
import {el,action,asset} from './adventure-baisha-post-view.js';
import {LAMPS,lampBadge} from './adventure-baisha-lamps.js';
import {mountPuzzle} from './adventure-baisha-puzzles.js';
import {mountActivity} from './adventure-baisha-storyplay.js';
import {zoneById} from './data/adventure-zones.js';
import {loadIslandSheet,drawIslandSheet} from './adventure-island-walk-sheet.js';
import {outfitAsset} from './data/island-wardrobe.js';

const guard=id=>zoneById(lampGuide(id));
const photo=asset+'sunset.webp';
export function satchel(ctx,{x,y,height:h,direction}){
 ctx.save();ctx.translate(x+(direction===3?1:-1)*h*.17,y-h*.32);ctx.scale(h/110,h/110);
 ctx.strokeStyle='#5f341f';ctx.lineWidth=3;ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(-17,-5);ctx.quadraticCurveTo(0,-60,18,-8);ctx.stroke();
 for(const [x,y,w,h,col] of [[-23,-12,46,31,'#ae5f2b'],[-23,-14,46,18,'#eda955'],[-5,-2,18,16,'#ffe6a1']]){
  ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(x,y,w,h,4);ctx.fill();ctx.stroke();
 }
 ctx.fillStyle='#583615';ctx.font='16px sans-serif';ctx.fillText('★',-4,11);ctx.restore();
}
export function walkWithPostman(api,get,id){
 let sprite;
 void loadIslandSheet(outfitAsset('fox','resident')).then(img=>sprite=img).catch(()=>{});
 return (ctx,p)=>{
  const c=get(),h=p.height;
  if(sprite&&c.phase==='clear'&&!c.battle&&(!c.ended||c.mail.partner)){
   const step=p.direction===3?1:-1;
   drawIslandSheet(ctx,sprite,{...p,x:p.x+step*h*.76,y:p.y+h*.1,height:h*.88,outfit:'fox-postman'});
  }
  api.paintHero(ctx,p);
  if(c.keeps.worn)satchel(ctx,p);
 };
}

// Attach clue plaques only to the teacher build's existing album. No extra
// wins or guardian ids are written to the expedition.
export function attachAlbum(get,showFriend){
 function decorate(){
  const d=document.getElementById('guardian-cards');if(!d?.open)return;
  const c=get();
  if(c.lamps.length)for(const tile of d.querySelectorAll('[data-guardian],.guardian-enlarged')){
   if(tile.querySelector('.letter-lamp'))continue;
   const id=postRoute.find(k=>lampGuide(k)===tile.dataset.guardian||guard(k).boss===tile.querySelector('strong')?.textContent);
   if(!id)continue;
   tile.style.position='relative';stamp(tile,id);
   if(!tile.dataset.guardian)el(tile.querySelector('figcaption'),'small','',LAMPS[id].lamp+' · '+LAMPS[id].color+LAMPS[id].icon);
   else tile.setAttribute('aria-label','放大'+guard(id).boss+'好友卡，'+LAMPS[id].lamp);
  }
  const list=d.querySelector('.guardian-album');
  if(c.keeps.earned&&list&&!list.querySelector('.letter-friend')){
   const b=action(list,'',showFriend);b.className='guardian-tile letter-friend';
   el(b,'img').src=asset+'ajyu.jpg';el(b,'strong','','郵差阿橘');el(b,'small','','同行好友');
  }
 }
 function watch(d){new MutationObserver(decorate).observe(d,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});decorate();}
 const album=document.getElementById('guardian-cards');
 if(album)return watch(album);
 const o=new MutationObserver(()=>{const d=document.getElementById('guardian-cards');if(d){o.disconnect();watch(d);}});
 o.observe(document.body,{childList:true});
}
function stamp(tile,id){const wrap=el(tile,'span','letter-lamp');wrap.append(lampBadge(id,false));wrap.title=LAMPS[id].color+LAMPS[id].icon;}
export function letterScenes(ui){
 const {get,write,page,backButton,dispose,film,tell,room,storyArt,logbook,close,sheet,guardian,openMap,mark,shore,sendHome,island,speak}=ui;
 const image=(p,url,name)=>{const i=el(p,'img');i.alt=name;i.src=url;return i;};
 function friend(back=close){
  tell('同行好友 · 郵差阿橘',[['阿橘','你幫我找回了兩封信，又陪我走遍月沙島。還記得最後一封信要送給誰嗎？'],['阿橘','從前我一送完信，總想著下一家還在等。現在我知道了，有時候，大家等的是我呀！']],[['收好好友卡',back]],{picture:photo,side:asset+'ajyu.jpg'},back);
 }
 function gallery(back){
  const box=sheet('送信小屋 · 展示室',back),k=get().keeps,again=()=>gallery(back);
  const shelf=el(box,'div','letter-wall');
  if(k.placed)action(shelf,'',()=>zoom(again)).append(image(document.createElement('div'),photo,'放大月沙島大合照'));
  else el(shelf,'strong','','把大合照掛到展示室吧！');
  const grid=el(box,'div','post-tools');
  action(grid,'郵差阿橘的好友卡',()=>friend(again));
  action(grid,'放大月沙島大合照',()=>zoom(again));
  const toggle=key=>{if(write(c=>{c.keeps[key]=!c.keeps[key];return true;}))again();};
  action(grid,k.placed?'收起合照':'陳列合照',()=>toggle('placed'));
  action(grid,k.worn?'卸下星光郵差包':'穿上星光郵差包',()=>toggle('worn'));
  const bag=el(box,'canvas');bag.width=120;bag.height=90;satchel(bag.getContext('2d'),{x:97,y:110,height:210});
  el(box,'p','','阿橘照著你縫的補丁做了這只郵差包。穿上後，到月沙島地圖走走看！');
  action(box,'到月沙島',shore);
 }
 function zoom(back){const b=page('月沙島大合照');backButton(back);image(b,photo,'夕陽下，踮腳的阿橘和月沙島的大家').className='letter-zoom';}
 function album(target,back){
  const box=sheet('守護者好友卡',back);
  el(box,'p','',target?'記得'+postScenes[target].place+'的妖怪身上有什麼圖案嗎？點卡片看大圖。':'看卡片右上角。記住顏色和圖案，再去找這位朋友借燈。');
  const again=()=>album(target,back);
  const grid=el(box,'div','letter-deck');
  for(const id of ['bud','stone','sand','sail','shell','whale','watch','port','fog','deep']){
   const z=guard(id),l=LAMPS[id],face=id==='fog'?'assets/expedition/card-starwing-13a40496ca05.webp':z.human;
   const view=()=>{
    const detail=sheet(z.boss+'的好友卡',again),art=el(detail,'div','letter-detail');
    image(art,face,z.boss);stamp(art,id);
    el(detail,'h3','',z.name+' · '+l.lamp+'（'+l.color+l.icon+'）');
    const visit=()=>{
     if((target&&target!==id)||(!get().met.includes(id)&&id!=='fog'))return tell(z.name,[[z.boss,'我的'+l.lamp+'上有'+l.color+'的'+l.icon+'。你看見妖怪身上一樣的光了嗎？']],[['再找找看',again],['回去觀察',back]],{picture:storyArt(id),side:z.human,badge:id},again);
     guardian(id,again);
    };
    action(detail,'回星風島・去'+z.name+'找'+z.boss,visit,true);
    action(detail,'再看其他卡片',again);
   };
   const b=action(grid,'',view);image(b,face,z.boss);stamp(b,id);
   el(b,'strong','',z.boss);el(b,'small','',l.color+' · '+l.icon);
  }
  if(get().keeps.earned)action(box,'同行好友 · 阿橘',()=>friend(again));
 }
 // Commit the cursor after each interaction. Backing out, a refresh or a film
 // replay cannot consume a letter or skip a puzzle.
 function sequence(key,id,list,finish,back){
  const steps=list.filter(Boolean),s=postScenes[id],art=id?{picture:storyArt(id)}:room;
  const run=()=>{
   const i=get().steps[key]||0;
   if(i>=steps.length)return finish();
   const item=steps[i];
   function advance(points){
    if(write(c=>{
     if((c.steps[key]||0)!==i)return false;
     if(item==='arc'&&Array.isArray(points))c.bow=points;
     c.steps[key]=i+1;return true;
    }))run();
   }
   if(typeof item==='number')return film(item,advance);
   if(item.lines)return tell(item.title||s?.title||'郵差阿橘先生，有你的信！',item.lines,[[item.label||'繼續',advance]],item.art||art,back);
   const b=page(item.title||s?.place||'郵差阿橘先生，有你的信！','puzzle');
   if(back)backButton(back,'稍後再來');
   if(item.puzzle)dispose(mountPuzzle(b,item.puzzle,advance,item.options));
   else dispose(mountActivity(b,item,advance,{speak,id,s,photo,bow:get().bow}));
  };
  run();
 }
 const say=(lines,label,art)=>({lines,label,art}),mini=(n,options)=>({puzzle:n,options});
 function meet(id){
  const s=postScenes[id],start=say(s.start);
  const list={
   sand:[start,32,say(s.discover)],shell:[33,'sisters',start,34,say(s.discover),'shell',35,say(s.reveal)],
   whale:[start,36],watch:[37,start],port:[start,38,say(s.discover)],
   deep:[start,39,say(s.discover),40,say(s.reveal)]
  }[id]||[start];
  sequence('meet-'+id,id,list,()=>{
   if(write(c=>{if(!c.met.includes(id))c.met.push(id);return true;}))openMap(id);
  },shore);
 }
 function lens(ready,back){
  sequence('watchLens','watch',['lens',say([['我','兩張照片裡，只有那一朵浪花完全沒變！'],['阿橘','快用真潮燈照它！']],'舉起真潮燈'),51,say([['我','鏡子裂開了，冰鏡女爵就在後面！']],'開始封印')],ready,back);
 }
 function item(id){
  const s=postScenes[id],receive='receive',gift=say(s.gift);
  const list={
   bud:[receive,gift,mini(2)],sand:[mini(3,{until:1,success:'找到網繩了！再看清楚船號。'}),'buoys',49,receive],stone:[mini(4),receive],
   sail:[mini(5),gift,15,'arc'],shell:[mini(6),receive],
   whale:[receive,47,gift,'chairs'],watch:[receive,gift,mini(8,{start:1})],
   port:['harbour',48,receive],deep:['arrow',41,'route',receive]
  }[id];
  sequence('item-'+id,id,list,()=>mark(id),()=>logbook());
 }
 function delivery(id,done){
  const s=postScenes[id],end=say(s.end),tail=say(s.tail);
  const list={
   bud:[end,6,tail],sand:[say(s.end.slice(0,4)),9,say(s.end.slice(4))],
   stone:[end,12,tail],sail:[end],shell:[end,18,say(s.tail?.slice(0,4)),say([['阿橘',get().quests.port==='done'?'小星號的信還沒送完。我先去田口整理郵袋！':'小星號快進港了。我先到田口等你們！']]),say(s.tail?.slice(4))],
   whale:[21,end],watch:[24,end],port:[say(s.end.slice(0,4)),27,say(s.end.slice(4))],
   deep:[42,end,30,tail,43,say([['阿橘','最後一封也送到了。郵袋空空的，只剩下補丁上黏著一小片葉子。'],['妹妹','噓，別讓阿橘看見！這是大家一起寫的信。'],['妹妹','明天，換你當郵差了。']],'收好厚厚的信')]
  }[id];
  sequence('end-'+id,id,list,done);
 }
 function ending(){
  const invitation=[['月沙島的大家','親愛的阿橘，你送來的信，我們都收到了。'],['月沙島的大家','每次你來，只說了聲「有你的信！」就跑去下一家。我們想請你喝杯茶，和你說說話。'],['月沙島的大家','今天傍晚，請來暖燈碼頭和我們一起吃飯！木匠阿公做好了椅子，最甜的那片瓜幫你留好了。'],['月沙島的大家','以後，就算沒有信要送，也可以來找我們玩喔！'],['阿橘','你看！他們還畫了一張桌子。可是，哪裡才是我的位子呢？']];
  sequence('ending',null,[
   say([['我','隔天一早，我帶著厚厚的信，到了星風島的送信小屋。']],'敲敲門'),
   'knock',say(returnMail,'一起展開信紙'),'unfold',say(invitation),'seat',31,
   say([['阿橘','我在那張空椅子上畫了自己。走吧，我要親手把回信送給大家！']],'去暖燈碼頭'),
   44,say([['妹妹','阿橘，最甜的那一片西瓜，我替你留著呢！'],['阿橘','這次我有空啦！我坐下來陪大家一起吃。'],['阿橘','大家靠近一點，我幫你們拍張照！'],['妹妹','等一等，還少了一個人！'],['阿橘','咦？我數數看……'],['妹妹','少了你呀！']],'阿橘，快來！我來拍！',{picture:storyArt('port')}),
   45,'shutter',say([['妹妹','阿橘！不可以偷偷踮腳尖喔！'],['阿橘','哈哈！被妳發現了！']],'收好月沙島大合照',{picture:photo}),
   46,say([['我','過了幾天，瓜田的貝鈴又響了。阿橘空著手走了過來。'],['妹妹','阿橘！今天有誰的信呀？'],['阿橘','今天，我是來找你們玩的！']],'打開通關禮物',{picture:storyArt('shell')})
  ],()=>{
   if(!write(c=>{c.ended=true;c.mail.stage='friend';c.mail.partner=false;c.keeps.earned=true;c.keeps.placed=true;return true;}))return;
   tell('收到三份禮物',[['阿橘','這是我的好友卡！大合照已經掛進展示室了。'],['阿橘','還有一只星光郵差包。你替我縫的那塊補丁，我也替你縫了一塊！']],[['到展示室看看',()=>gallery(sendHome)],['回送信小屋',sendHome]],room);
  },close);
 }
 return {friend,gallery,album,meet,lens,item,delivery,ending};
}
