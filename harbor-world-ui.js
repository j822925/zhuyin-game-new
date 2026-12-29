import {MARKS,PLANE,REGIONS,coord} from './harbor-fields.js';
import {ores,kit,blocks} from './harbor-range.js';
import {brickImage} from './harbor-world-art.js';
import {controlPad,atlas} from './harbor-world-map.js';

export const feedback={
 owned:'這是夥伴蓋的，換個空位吧！',far:'先走近一點。',gone:'這裡剛挖過，找下一顆吧！',
 path:'道路和出入口要留給大家走喔！',full:'建地已滿，先收回幾塊吧！',occupied:'有人站在這裡。',height:'最多可以蓋七層。',
 pouch:'這種材料很多了，先用一些吧！',top:'先收回上面的花或金燈。',tool:'點自己放的方塊。',changed:'剛剛有人動過了，請再點一次。',busy:'等等，再來一次。',need:'先去找材料吧！'
};
export function worldUI(ui,state,action){
 const {body,tag,button,icon,toast,go,sheet,hideSheet}=ui;
 const canvas=tag('canvas','fr-canvas'),top=tag('div','fr-top'),tools=tag('div','fr-tools'),dock=tag('div','fr-dock');
 const group=tag('div','fr-gear'),pouch=tag('div','fr-pack'),flag=tag('div','fr-flag'),mask=tag('div','fr-cover');
 const sub=tag('div','fr-right'),region=tag('strong','fr-region','露珠原野'),people=tag('span','fr-peers','1');
 canvas.tabIndex=0;canvas.setAttribute('aria-label','方塊世界。點地上走路，點樹木或礦石採集，拖動畫面可以看看四周。');
 const tap=(n,k,f,cls='',compact=false)=>button(n,k,()=>{if(state.ready)f();},cls,compact);
 const wait=tag('div','fr-wait');wait.hidden=true;wait.setAttribute('role','status');
 const guide=()=>{action.cancel();sheet('一起來探險',[
  tip('walk','點地面走路，也可以推左下角的搖桿。'),
  tip('spade','點樹或礦石，就會走過去採材料。'),
  tip('gem','點礦口往下挖，點梯子回地面。'),
  tip('blocks','選建造，再點亮格。再點一次往上蓋。'),
  tip('trash','收回自己的方塊，材料會回到手裡。'),
  tip('island','打開地圖能去各地，也能找回作品。'),
  button('知道了','check',hideSheet,'hb-primary')
 ]).classList.add('fr-manual');};
 function tip(k,text){const p=tag('p','fr-tip');p.append(icon(k,28),tag('span','',text));return p;}
 const menu=tap('地圖','island',()=>{action.cancel();disableHint();atlas(ui,state,action.travel);},'fr-map');
 const camp=tap('回營地','tent',()=>action.travel('start'),'fr-return');
 const mark=tap('打招呼','people',()=>{
  action.cancel();const list=tag('div','fr-stickers');
  for(const [k,label] of [['hi','👋 嗨'],['star','⭐ 好棒'],['heart','💗 謝謝'],['clap','👏 加油']]){
   const b=tag('button','hb-control',label);b.type='button';b.onclick=()=>{hideSheet();action.wave(k);};list.append(b);
  }
  sheet('和夥伴打招呼',[list]);
 },'fr-crew',true);
 mark.append(people);
 const help=tap('玩法','info',guide,'hb-quiet',true);
 const zplus=tap('放大','plus',()=>action.view().zoomBy(1.17),'',true);
 const zminus=tap('縮小','minus',()=>action.view().zoomBy(1/1.17),'',true);
 const rotate=tap('轉動視角','turn',()=>action.view().rotate(),'',true);
 const center=tap('跟著我','fit',()=>action.view().center(),'',true);
 const mine=tap('採集','spade',()=>action.harvest(),'fr-mine');
 const create=tap('建造','blocks',()=>mode('put'),'fr-build');
 const game=tap('一起玩','prize',()=>action.games?.(),'fr-game');game.hidden=!action.games;
 const yard=tap('工坊','home',()=>{if(!action.blocked())go('yards');},'fr-yard');
 const leaveBuild=tap('完成','check',()=>mode('walk'),'hb-primary fr-end');
 const erase=tap('收回','trash',()=>mode(state.mode==='take'?'put':'take'),'fr-take');
 const bag=tap('材料','gem',()=>{
  const n=shelf?0:1;
  const f=kit.slice(n*6,n*6+6).find(x=>!n||state.pack.bag[x.key]);
  action.cancel();state.mode='put';state.material=(f||kit[6]).key;fillPage(n);
 },'fr-tab');
 let shelf=0,first=true,lastZone,readyBefore=false;
 top.append(menu,region);sub.append(camp,mark,help);tools.append(zplus,zminus,rotate,center);
 group.append(mine,create,game,yard);dock.append(group,pouch);
 mask.append(tag('strong','','準備靠岸…'));
 body.append(canvas,top,sub,tools,dock,flag,wait,mask);
 const hint=tag('div','fr-welcome');hint.append(icon('hand',24),tag('span','','點地上走路，點樹和礦石採集'));
 body.append(hint);hint.hidden=true;
 const ready=()=>state.ready&&!body.inert&&!document.hidden;
 const release=controlPad(body,action.walk,ready);
 const disableHint=()=>{first=false;hint.hidden=true;};
 let freeTimer;
 function fillPage(n){
  shelf=n;
  const list=tag('div','fr-items');
  for(const f of kit.slice(n*6,n*6+6)){
   const b=tap(f.name,null,()=>{
    action.cancel();state.material=f.key;state.mode='put';highlight();action.view().redraw();
    if(f.ore&&!state.pack.bag[f.key])toast('先採'+ores[f.ore][0]+'，就能蓋'+f.name+'。');
   },'fr-slot',true);
   b.dataset.id=f.key;
   const count=f.ore?state.pack.bag[f.key]||0:null;
   b.append(brickImage(f.key),tag('span','fr-label',f.name));
   if(count!==null){
    b.append(tag('b','fr-amount',String(count)));b.dataset.empty=String(!count);
    b.setAttribute('aria-label',f.name+' '+count+' 塊');
   }
   list.append(b);
  }
  bag.replaceChildren(icon(n?'blocks':'gem'),tag('span','',n?'基本':'材料'));
  bag.setAttribute('aria-label',n?'基本方塊':'採來的材料');
  pouch.replaceChildren(bag,list,erase,leaveBuild);
  highlight();
 }
 function highlight(){
  erase.setAttribute('aria-pressed',String(state.mode==='take'));
  for(const b of pouch.querySelectorAll('.fr-slot'))b.setAttribute('aria-pressed',String(state.mode==='put'&&state.material===b.dataset.id));
  if(state.mode==='walk')return;
  const item=blocks[state.material];
  if(state.mode==='put'&&item.ore&&!state.pack.bag[item.key]){
   flag.textContent='先按完成，再去找'+ores[item.ore][0];return;
  }
  flag.textContent=state.mode==='take'?'點自己的方塊收回':'點空格放「'+blocks[state.material].name+'」';
 }
 function mode(k){
  if(!state.ready||action.blocked())return;
  action.cancel();disableHint();
  state.mode=k;state.selection=-1;
  body.dataset.build=String(k!=='walk');
  group.hidden=k!=='walk';pouch.hidden=k==='walk';flag.hidden=k==='walk';
  if(k!=='walk')fillPage(shelf);
  action.view().center();
 }
 function regionInfo(t,n){
  if(lastZone!==t.type){lastZone=t.type;region.textContent=REGIONS[t.type];body.dataset.layer=t.z?'cave':'land';}
  if(people.textContent!==String(n))people.textContent=n;
 }
 function connected(){
  mask.hidden=true;games(state.festival);
  if(!readyBefore){mode('walk');readyBefore=true;first=true;}
  else if(state.mode!=='walk')fillPage(shelf);
  if(first){hint.hidden=false;clearTimeout(freeTimer);freeTimer=setTimeout(disableHint,7700);}
 }
 function status(text,reset=false){
  mask.hidden=false;mask.replaceChildren(tag('strong','',text));
  if(reset){
   mask.append(button('重新連線','retry',action.reconnect,'hb-primary'),button('我的建地','home',()=>go('mine')),button('回碼頭','back',()=>go()));
  }
 }
 pouch.hidden=flag.hidden=true;
 const door=tap('進礦洞','gem',()=>action.travel('glow'),'fr-cave');
 top.append(door);
 function games(settings){game.hidden=!settings||settings.open==='none';}
 return {canvas,disableHint,regionInfo,connected,status,ready,mode,games,
  wait(text){wait.textContent=text||'';wait.hidden=!text;},
  updateBag(){if(state.mode!=='walk')fillPage(shelf);},
  location(i){
   const under=i>=PLANE;
   const [x,y]=coord(i),distance=m=>(m.x-x)**2+(m.y-y)**2;
   const source=MARKS.filter(m=>m.kind===(under?'ladder':'gate')).sort((a,b)=>distance(a)-distance(b))[0];
   door.replaceChildren(icon(under?'mountain':'gem'),tag('span','',under?'回地面':'進礦洞'));
   door.setAttribute('aria-label',under?'回地面':'進礦洞');door.title=door.getAttribute('aria-label');
   door.onclick=()=>{if(state.ready)action.travel(source?MARKS.find(m=>m.x===source.x&&m.y===source.y&&m.z!==source.z).key:under?'quarry':'glow');};
  },
  dispose(){release();clearTimeout(freeTimer);}
 };
}
