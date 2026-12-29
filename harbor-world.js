import {PLANE,terrain,distance,valid,point,coord,otherSide,walkable} from './harbor-fields.js';
import {emptyWorld,emptyPack,route,activeNode,blocks,ores,planAction,nearby,applyDelta,tidyDug} from './harbor-range.js';
import {createView} from './harbor-world-render.js';
import {festival} from './harbor-party-ui.js';
import {enterParty} from './harbor-parties.js';
import {worldUI,feedback} from './harbor-world-ui.js';

const stickers={hi:'👋 嗨',star:'⭐ 好棒',heart:'💗 謝謝',clap:'👏 加油'};
export function explore(kit,wire){
 const {page,toast,go,body}=kit;
 let live=true,ui,view,crew,pending=null,aim=null,move=null,queued,watchdog,slow,lastWalk=0;
 const state={world:emptyWorld(),me:null,peers:[],pack:emptyPack(),mode:'walk',material:'p',ready:false,selection:-1,skew:0};
 const permissions=()=>live&&state.ready&&!body.inert;
 const now=()=>Date.now()+state.skew;
 const waitingText=()=>pending?.kind==='mine'?'正在採集…':pending?.kind==='take'?'正在收回…':pending?'正在放方塊…':move?.trip?'正在乘風出發…':'正在連線…';
 const blocked=()=>{if(pending&&live){toast(waitingText(),780);return true;}return false;};
 function reset(){
  pending=move=aim=queued=null;state.selection=-1;
  clearTimeout(watchdog);clearTimeout(slow);ui?.wait(false);
 }
 function send(m){
  if(!permissions())return false;
  if(!crew?.send(m)){if(live&&state.ready)crew?.restart();return false;}
  return true;
 }
 function cancel(){aim=queued=null;}
 function guard(){
  clearTimeout(watchdog);clearTimeout(slow);ui.wait(false);
  if(pending||move)slow=setTimeout(()=>{if(live&&(pending||move))ui.wait(waitingText());},650);
  if(pending||move)watchdog=setTimeout(()=>{if(live&&(pending||move))crew?.restart();},5600);
 }
 function travel(place){
  if(!permissions()||blocked())return;
  cancel();ui.disableHint();
  if(move){queued=()=>travel(place);return;}
  if(send({kind:'travel',place})){move={trip:true};guard();}
 }
 function stepTo(i,kind,at){
  if(!permissions()||blocked()||!valid(i))return;
  if(move||view.isWalking()){
   aim=null;queued=()=>stepTo(i,kind,at);return;
  }
  const from=state.me.cell,reach=kind==='walk'?0:kind==='mark'?1:2;
  const path=route(from,i,state.world,reach,32,now());
  if(!path){
   toast('這裡走不到，換條路或打開地圖。');return;
  }
  state.selection=i;view.highlight(i);view.center();
  aim={i,kind,at};
  if(!path.length){arrived(from);return;}
  const cell=path.at(-1);
  if(send({kind:'trail',cell})){
   move={from,cell};guard();
   state.me.cell=cell;view.travel(state.me.id,from,path,cell);
  }
 }
 function next(){
  if(move||pending||view.isWalking()||!queued)return;
  const run=queued;queued=null;run();
 }
 function arrived(cell){
  if(!live||!permissions()||move||pending||view.isWalking())return;
  if(queued){aim=null;next();return;}
  const action=aim;aim=null;if(!action)return;
  const {i,kind}=action;
  if(kind==='mark'){
   const target=otherSide(i),here=terrain(i).landmark;
   if(target)return travel(target.key);
   if(here?.kind==='tent')go('yards');
   else if(here)toast(here.name+'　✓');
   return;
  }
  if(kind==='walk')return;
  const data={kind,i,before:action.at?.before||'',material:action.at?.material,op:crypto.randomUUID()};
  const check=planAction(state.world,state.pack,state.me.id,cell,data,new Set(state.peers.map(p=>p.cell)),now());
  if(check.error){toast(feedback[check.error]||'換一格試試看。');return;}
  if(send(data)){pending=data;guard();}
 }
 function walk(dx,dy){
  if(!permissions()||pending||move||view.isWalking()||Date.now()-lastWalk<110)return;
  cancel();ui.disableHint();lastWalk=Date.now();
  const [x,y,z]=coord(state.me.cell),[u,v]=view.axis(dx,dy);
  const tryCell=(a,b)=>{
   const i=point(x+a,y+b,z);
   if((a||b)&&walkable(terrain(i),state.world.cells,state.world.dug,now())&&route(state.me.cell,i,state.world,0,1,now())){
    stepTo(i,'walk');return true;
   }
   return false;
  };
  if(!tryCell(u,v)&&u&&v&&!tryCell(u,0))tryCell(0,v);
 }
 function pick(i){
  if(!permissions()||!valid(i)||pending)return;
  const tile=terrain(i),cells=state.world.cells;
  ui.disableHint();
  if(tile.landmark)return stepTo(i,'mark');
  const node=activeNode(tile,state.world.dug,now());
  if(state.mode==='walk'){
   if(node)return stepTo(i,'mine');
   if(!walkable(tile,cells,state.world.dug,now())){if(cells[i])toast('點「建造」可以接著蓋。');return;}
   stepTo(i,'walk');
  }else{
   if(node){toast('先按「完成」，就能採材料。');return;}
   stepTo(i,state.mode,{before:cells[i]?.[0]||'',material:state.material});
  }
 }
 function harvest(){
  if(!permissions()||pending)return;
  ui.disableHint();
  const from=state.me.cell;
  const time=now();
  const i=nearby(from,k=>activeNode(terrain(k),state.world.dug,time)&&!!route(from,k,state.world,2,32,time),11);
  if(i===-1){toast('往前走走，再找找看！');return;}
  stepTo(i,'mine');
 }
 function receive(m){
  if(!live)return;
  if(['joining','away','closed','interrupted'].includes(m.kind)){
   reset();state.ready=false;if(body.inert)kit.hideSheet();
   if(m.kind==='closed'){wire.revoked(m.reason);return;}
   ui.status(m.kind==='interrupted'?'連線中斷，已存好的作品都還在。':m.reconnecting?'正在重新連線…':'準備靠岸…',m.kind==='interrupted');
   return;
  }
  if(m.kind==='island'){
   reset();state.skew=m.now-Date.now();
   state.world={cells:m.cells,dug:m.dug,rev:m.version};
   state.me=m.me;state.peers=m.peers;state.pack=m.pack;state.ready=true;state.festival=m.festival;
   view.reset();ui.connected();ui.location(state.me.cell);
   return;
  }
  if(!state.ready)return;
  const mine=m.id===state.me.id;
  const walker=mine?state.me:state.peers.find(p=>p.id===m.id);
  if(m.kind==='season'){
   state.festival=m.festival;ui.games(state.festival);
   if(body.inert)kit.hideSheet();
  }
  if(m.kind==='came')state.peers.push(m.player);
  if(m.kind==='left')state.peers=state.peers.filter(p=>p.id!==m.id);
  if(m.kind==='hike'&&walker){
   const predicted=mine&&move?.cell===m.cell;
   walker.cell=m.cell;
   if(!predicted)view.travel(walker.id,m.from||m.cell,m.path,m.cell,m.trip);
   if(mine){
    move=null;guard();ui.location(m.cell);
    if(m.trip){
     aim=null;state.selection=-1;
     body.classList.remove('fr-travel');void body.offsetHeight;
     body.classList.add('fr-travel');
    }
    if(!view.isWalking())arrived(m.cell);
   }
  }
  if(m.kind==='stay'){
   const trip=queued;reset();state.me.cell=m.cell;view.reset();ui.location(m.cell);
   if(trip)trip();else toast(m.reason==='busy'?'等一下再出發。':'換條路走走看。',930);
  }
  if(m.kind==='stamp')state.pack.marks=m.marks;
  if(m.kind==='land'){
   state.skew=m.now-Date.now();tidyDug(state.world.dug,m.now);
   applyDelta(state.world,m.delta);
   const here=pending&&m.op===pending.op;
   let text='';
   if(here){
    state.pack=m.pack;
    const {node}=m.delta;
    if(node){
     const [,k,n]=ores[node];text=blocks[k].name+' ＋'+n;
    }else if(pending.kind==='take'&&blocks[pending.before.at(-1)]?.ore)text='材料 ＋1';
    pending=null;guard();ui.updateBag();
   }
   if((state.me.cell>=PLANE)===(m.delta.i>=PLANE))view.sparkle(m.delta.i,text,!!m.delta.node);
   next();
  }
  if(m.kind==='reject'&&m.op===pending?.op){pending=null;guard();toast(feedback[m.reason]||'換一格試試看。');next();}
  if(m.kind==='wave'&&walker&&stickers[m.sign])view.badge(walker.id,stickers[m.sign]);
  view.redraw();
 }
 page('星砂方塊島',()=>{if(!blocked())go();},'range');
 ui=worldUI(kit,state,{travel,walk,harvest,cancel,blocked,view:()=>view,wave:sign=>send({kind:'wave',sign}),
  reconnect:()=>crew.restart(),games:()=>{
   if(blocked()||!state.ready)return;
   cancel();ui.disableHint();
   festival(kit,state.festival,state.pack.medals,name=>enterParty(kit,wire,name));
  }});
 view=createView(ui.canvas,state,wire.cast,{arrive:arrived,pick,region:ui.regionInfo});
 wire.guard(blocked);
 kit.leave(()=>{
  live=false;state.ready=false;reset();crew?.close();ui.dispose();view.dispose();wire.guard(null);
 });
 crew=wire.enter(receive,'range');
}
