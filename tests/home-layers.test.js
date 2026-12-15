import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceRoom} from '../data/home-reference-plans.js';
import {planOwnedRoom,saveAlbumRoom} from '../home-album-model.js';
import {ForestScene} from '../adventure-art.js';
import {seatPose} from '../home-seats.js';
import {createHomeDecor} from '../adventure-home-decor.js';
import {freshState,placeFurniture,ROOM_ENTRY,FURNITURE,sanitizeState,layoutFor,layoutKeyFor,visibleHomeLayout,visibleHomeGroups,roomWalkable} from '../adventure-model.js';
import {freeSurfacePosition} from '../furniture-surfaces.js';
import {furnitureFor,HOME_STYLES} from '../data/home-furniture.js';
import {furnitureVisualBounds} from '../home-spatial-art.js';
import {layerNeighbours,previewLayer} from '../home-layers.js';
import {islandSnapshot} from '../island-visits-model.js';
import {normalizeVisitRoomLayouts} from '../island-visits-ui.js';
import {encodeHomeSurfaceState} from '../home-surface-storage.js';

const pictures={pieces:{living:{},sofa:{},cases:{}}};
const order=(s,p=null,area='room')=>visibleHomeLayout(s,p,area).map(item=>item.id);
function next(s,p,up,area='room'){
 const groups=visibleHomeGroups(s,p,area);
 const peers=layerNeighbours(groups,p.id,i=>furnitureVisualBounds(pictures,furnitureFor(i.id),i));
 const peer=up?peers.up:peers.down;
 previewLayer(p,peer,up);
 return peer?.id;
}
const restore=s=>sanitizeState(JSON.parse(JSON.stringify(encodeHomeSurfaceState(s,FURNITURE))));
const sortedGeometry=row=>row.map(({layer,...item})=>item).sort((a,b)=>a.id.localeCompare(b.id));

function lounge(){
 const table={id:'moon-table',x:745,y:630};
 const vase={id:'collection-bud-6',...freeSurfacePosition('collection-bud-6',table,0,[table],FURNITURE)};
 const layout=[{id:'moon-sofa',x:485,y:680,turn:1},{id:'album-armchair',x:870,y:700,turn:7},
  {id:'plant',x:320,y:650},table,vase];
 const s=freshState();
 return {...s,layout,furnitureOwned:[...new Set([...s.furnitureOwned,...layout.map(p=>p.id)])]};
}

test('a single tap puts a coffee table in front of the sofa, with its vase, before the next chair',()=>{
 const s=lounge(),old=structuredClone(s),p={...s.layout.find(i=>i.id==='moon-table')};
 const before=order(s);
 assert.equal(next(s,p,true),'moon-sofa');
 assert.deepEqual(order(s,p),['plant','moon-sofa','moon-table','collection-bud-6','album-armchair']);
 assert.deepEqual(order(s),before);
 assert.deepEqual(s,old);
 const trial={...p};
 assert.equal(next(s,trial,true),'album-armchair');
 assert.equal(next(s,trial,true),undefined);
 assert.equal(next(s,trial,false),'album-armchair');
 assert.deepEqual(order(s,trial),order(s,p));
 const expected=order(s,p);
 assert(placeFurniture(s,p.id,p));
 assert.deepEqual(sortedGeometry(s.layout),sortedGeometry(old.layout));
 for(let y=410;y<720;y+=15)for(let x=200;x<1100;x+=25)assert.equal(roomWalkable(x,y,s),roomWalkable(x,y,old));
 for(const view of [s,restore(s),normalizeVisitRoomLayouts(islandSnapshot(s))]){
  assert.deepEqual(order(view),expected);
  assert(!JSON.stringify(view).includes('layerMove'));
 }
 const lower={...s.layout.find(i=>i.id===p.id)};
 assert.equal(next(s,lower,false),'moon-sofa');
 assert(placeFurniture(s,p.id,lower));
 assert(order(restore(s)).indexOf(p.id)<order(restore(s)).indexOf('moon-sofa'));
});

test('two copies at the same baseline stay distinguishable even after another placement',()=>{
 const s=freshState(),p={id:'moon-table',x:420,y:500};
 s.layout=[p,{...p,id:'moon-table__2',x:445},{...p,id:'moon-table__3',x:470}];
 s.furnitureOwned.push(...s.layout.map(item=>item.id));
 const move={...p};
 assert.equal(next(s,move,true),'moon-table__2');
 assert(placeFurniture(s,p.id,move));
 assert(placeFurniture(s,'plant',{x:890,y:580}));
 assert.deepEqual(order(restore(s)),['moon-table__2','moon-table','moon-table__3','plant']);
 assert.equal(s.layout.find(item=>item.id===p.id).y,500);
});

test('layers survive all six themes and four rooms while leaving the other rooms alone',()=>{
 for(const {id} of HOME_STYLES)for(const area of ['room','kitchen','bedroom','bathroom']){
  const s=freshState(),prefix=id==='daisy'?'':id+'-';
  const table={id:prefix+'table',x:510,y:492},sofa={id:id==='ocean'?'ocean-complete-sofa':prefix+'sofa',x:510,y:540};
  s.layout=[];s[layoutKeyFor(area)]=[sofa,table];
  s.furnitureOwned=[...new Set([...s.furnitureOwned,sofa.id,table.id])];
  const original=structuredClone(s),p={...table};
  assert.equal(next(s,p,true,area),sofa.id,id+' '+area);
  assert(placeFurniture(s,p.id,p,ROOM_ENTRY,area),id+' '+area);
  const saved=restore(s);
  assert.deepEqual(order(saved,null,area),[sofa.id,table.id]);
  assert.equal(layoutFor(saved,area).find(i=>i.id===table.id).y,492,'do not round original coordinates');
  for(const other of ['room','kitchen','bedroom','bathroom'])if(other!==area){
   assert.deepEqual(layoutFor(s,other),layoutFor(original,other));
  }
 }
});

test('wall/flat bands are protected, and corrupt layer values cannot change depth or escape into visits',()=>{
 const s=freshState();
 s.layout=[{id:'rug',x:500,y:570},{id:'table',x:500,y:505},{id:'wall-picture',x:500,y:150}];
 s.furnitureOwned.push('wall-picture');
 assert.equal(next(s,{...s.layout[1]},false),undefined);
 for(const layer of [null,Infinity,-10,1000,'500',{hidden:123}]){
  s.layout[1].layer=layer;
  for(const snapshot of [sanitizeState(s),islandSnapshot(s)])assert(!('layer' in snapshot.layout.find(i=>i.id==='table')));
 }
});

test('every staged room survives the album workflow with all decorations still on their supports',()=>{
 for(const {id} of HOME_STYLES)for(const area of ['room','kitchen','bedroom','bathroom']){
  const plan=referenceRoom(id,area);
  const s={...freshState(),layout:[],bedroomLayout:[],kitchenLayout:[],bathroomLayout:[],wallpaper:id,wallpaperOwned:['original',id]};
  s.furnitureOwned=[...new Set([...s.furnitureOwned,...plan.items])];
  const draft=planOwnedRoom(s,plan);
  assert.equal(draft.layout.length,plan.layout.length,id+' '+area);
  assert(saveAlbumRoom(s,plan,draft,()=>true));
  const projected=state=>visibleHomeLayout(state,null,area).map(({id,x,y,on,surface,offsetX,layer})=>({id,x,y,on,surface,offsetX,layer}));
  assert.deepEqual(projected(restore(s)),projected(s),id+' '+area);
  if(area!=='room')continue;
  const [table]=plan.sections.coffee,[couch]=plan.sections.lounge;
  assert(order(s).indexOf(couch)<order(s).indexOf(table));
  assert(s.layout.some(p=>p.on===table));
  const old=sortedGeometry(s.layout);
  for(const [item,up]of [[table,false],[couch,false],[couch,true],[table,true]]){
   const selected={...s.layout.find(v=>v.id===item)};
   assert.equal(next(s,selected,up),item===couch?table:couch);
   assert(placeFurniture(s,item,selected));
   const saved=restore(s),ids=order(saved);
   assert.equal(ids.indexOf(item)>ids.indexOf(item===couch?table:couch),up);
   assert.deepEqual(sortedGeometry(saved.layout),old);
  }
 }
});

test('the canvas draws the seated child above the sofa and below the raised table',t=>{
 const calls=[],ctx=new Proxy({drawImage(image){calls.push(image);}},{get:(obj,k)=>obj[k]||(()=>{})});
 const old=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old;});
 const atlas={image:{},cells:Array.from({length:20},()=>({x:0,y:0,w:100,h:100}))};
 const art={...pictures,moonHome:atlas,collectionBud:atlas,roomShells:{'moon:room':{}}};
 const s=lounge();s.wallpaper='moon';s.layout=s.layout.filter(i=>!['plant','album-armchair'].includes(i.id));
 const couch=s.layout.find(i=>i.id==='moon-sofa');
 const scene={area:'room',art,player:{x:610,y:720},reduced:{matches:true},drawPlayer:()=>calls.push('sitter'),seated:{...seatPose(couch,art),area:'room'}};
 const paint=()=>{calls.length=0;ForestScene.prototype.renderRoom.call(scene,ctx,0,s);};
 const {sofa,cases,living}=pictures.pieces;
 paint();assert(calls.indexOf(cases)>=0&&calls.indexOf(cases)<calls.indexOf(sofa));
 const p={...s.layout.find(i=>i.id==='moon-table')};
 assert.equal(next(s,p,true),couch.id);assert(placeFurniture(s,p.id,p));
 paint();
 assert.deepEqual(calls.filter(v=>[sofa,cases,living,'sitter'].includes(v)),[sofa,'sitter',cases,living]);
 scene.seated=null;
 scene.player.y=415;paint();assert(calls.indexOf('sitter')<calls.indexOf(sofa));
 scene.player.y=718;paint();assert(calls.indexOf('sitter')>calls.indexOf(living));
});

test('bedroom bookshelves preserve projected positions after saving, without saving the room name',()=>{
 const shelf='collection-moon-bookcase',item='collection-bud-6';
 const s={...freshState(),bedroomLayout:[]};s.furnitureOwned.push(shelf,item);
 assert(placeFurniture(s,shelf,{x:880,y:485,turn:7},undefined,'bedroom'));
 const pos=freeSurfacePosition(item,{...s.bedroomLayout[0],area:'bedroom'},0,s.bedroomLayout,FURNITURE);
 assert(placeFurniture(s,item,pos,undefined,'bedroom'));
 for(const view of [s,restore(s)]){
  const placed=view.bedroomLayout.find(i=>i.id===item);
  const projected=visibleHomeLayout(view,null,'bedroom').find(i=>i.id===item);
  assert.deepEqual([placed.x,placed.y,projected.x,projected.y],[pos.x,pos.y,pos.x,pos.y]);
  assert(view.bedroomLayout.every(i=>!('area' in i)&&!('roomStyle' in i)));
 }
});

// Real editor click handlers, with a simple in-memory scene and no user account.
function editor(t,success){
 const nodes=new Map(),s=lounge(),scene={editing:true,area:'room',player:ROOM_ENTRY};
 class Element extends EventTarget{
  dataset={};style={};classList={add(){},remove(){},toggle(){}};
  set id(id){nodes.set(id,this);}
  append(){} before(){} after(){} replaceChildren(){} setAttribute(){} focus(){}
  querySelector(){return new Element();}
  querySelectorAll(){return [];}
 }
 const get=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
 const globals={document:{getElementById:get,createElement:()=>new Element(),head:new Element(),body:new Element()},window:new EventTarget(),ResizeObserver:class{observe(){}},requestAnimationFrame:()=>0};
 for(const [key,value]of Object.entries(globals)){
  const original=globalThis[key];globalThis[key]=value;
  t.after(()=>{if(original===undefined)delete globalThis[key];else globalThis[key]=original;});
 }
 const art={...pictures,moonHome:{}};
 let saves=0;
 const decor=createHomeDecor({state:()=>s,scene:()=>scene,art:()=>art,toast(){},changed(){},save(){saves++;return success;}});
 decor.select('moon-table');
 return {get,s,scene,saves:()=>saves};
}
for(const mode of ['cancel','save','fail'])test('editor layer preview followed by '+mode,async t=>{
 const {get,s,scene,saves}=editor(t,mode!=='fail'),original=structuredClone(s);
 assert.equal(get('decor-layer-down').disabled,true);
 assert.equal(get('decor-layer-up').disabled,false);
 get('decor-layer-up').onclick();
 assert.equal(get('decor-layer-down').disabled,false);
 assert.equal(get('decor-place').disabled,false);
 const preview=order(s,scene.placement);
 assert.notDeepEqual(preview,order(s));assert.deepEqual(s,original);
 get(mode==='cancel'?'decor-cancel':'decor-place').onclick();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(saves(),mode==='cancel'?0:1);
 assert.equal(scene.placement,null);
 if(mode==='save')assert.deepEqual(order(restore(s)),preview);
 else assert.deepEqual(s,original);
});
