import test from 'node:test';
import assert from 'node:assert/strict';
import {createHomeDecor} from '../adventure-home-decor.js';
import {freshState,ROOM_ENTRY,ROOM_KITCHEN_APPROACH,placeFurniture,placementState,canReachInterior,roomWalkable,findPath} from '../adventure-model.js';
import {moveExhibit,galleryLayout} from '../adventure-gallery-model.js';
import {HOME_STYLES} from '../data/home-furniture.js';
import {HOME_SPATIAL_ART} from '../data/home-spatial-art.js';
import {HOME_PERSPECTIVE_ART} from '../data/home-perspective-art.js';
import {referenceRoom} from '../data/home-reference-plans.js';

const vase='workshop-clay-vase',copy=vase+'__2',item={kind:'furniture',id:vase};
const settle=()=>new Promise(resolve=>setImmediate(resolve));

// Exercise the same buttons as the editor, with separate room and gallery
// snapshots. No browser, image requests or real account storage.
function editor(t,save=()=>true){
 const draw=new Proxy({},{get:()=>()=>{}});
 class Node extends EventTarget{
  dataset={};style={};classList={add(){},remove(){},toggle(){}};children=[];
  append(...args){this.children.push(...args);}
  replaceChildren(...args){this.children=args;}
  before(){} after(){} setAttribute(){} focus(){}
  getContext(){return draw;}
  querySelector(selector){return this.querySelectorAll(selector)[0]??new Node();}
  querySelectorAll(selector){return selector==='button'?this.children.filter(n=>n.dataset):this.children.filter(n=>selector.includes('"'+n.dataset.wallpaper+'"'));}
  set innerHTML(html){
   this.html=html;
   this.children=Array.from(html.matchAll(/data-(furniture|wallpaper)="([^"]+)"/g),([,kind,id])=>{
    const b=new Node();b.dataset[kind]=id;b.click=()=>b.onclick?.();return b;
   });
  }
 }
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id);};
 const s={...freshState(),furnitureOwned:[vase],layout:[],wallpaperOwned:['original','moon']};
 const live={gallery:null},scene={area:'room',player:ROOM_ENTRY},notifications=[],changes=[];
 const globals={ForestStudent:{currentState:live},document:{createElement:()=>new Node(),head:new Node(),body:new Node(),getElementById:get},window:new EventTarget(),ResizeObserver:class{observe(){}},requestAnimationFrame:()=>0};
 for(const [key,value] of Object.entries(globals)){
  const old=globalThis[key];globalThis[key]=value;
  t.after(()=>{if(old===undefined)delete globalThis[key];else globalThis[key]=old;});
 }
 const atlases=data=>Object.fromEntries(Object.entries(data).map(([k,{cells}])=>[k,{image:{},cells}]));
 const art={harborObjects:{image:{},cells:[{x:0,y:0,w:100,h:100}]},wallpaperThumbs:{original:{},moon:{}},roomShells:{'moon:room':{}},
  spatial:atlases(HOME_SPATIAL_ART),perspective:atlases(HOME_PERSPECTIVE_ART)};
 const decor=createHomeDecor({state:()=>s,scene:()=>scene,art:()=>art,stopMoving(){},blocked:()=>false,save:()=>save(s),toast:m=>notifications.push(m),changed:()=>changes.push(true)});
 return {s,scene,live,decor,notifications,changes,get,display(){live.gallery=moveExhibit(s,vase,'main',0,0);assert(live.gallery);}};
}

test('manual palette, bag shortcut and direct selection leave exhibited copies alone',async t=>{
 const x=editor(t);x.display();
 await x.decor.open();
 const palette=x.get('furniture-palette');
 assert.match(palette.html,/展示中/);assert(palette.children[0].disabled);
 x.decor.select(vase);assert(!x.scene.placement);
 await x.decor.openItem(item);assert(!x.scene.placement);assert.match(x.notifications.at(-1),/展示室/);
 x.s.furnitureOwned.push(copy);
 await x.decor.openItem(item);
 assert(!palette.children[1].disabled);assert.equal(x.scene.placement.id,copy);
 x.decor.move({x:600,y:530});x.get('decor-place').onclick();await settle();
 assert.deepEqual(x.s.layout.map(p=>p.id),[copy]);assert.equal(x.changes.length,1);
 assert.deepEqual(galleryLayout({...x.s,...x.live}).map(p=>p.id),[vase]);
});

test('the live cabinet wins if it changed during a manual preview',async t=>{
 const x=editor(t,()=>assert.fail('stale preview saved'));
 await x.decor.openItem(item);assert.equal(x.scene.placement.id,vase);
 x.display();x.get('decor-place').onclick();await settle();
 assert.deepEqual(x.s.layout,[]);assert(!x.scene.placement);
 assert.match(x.notifications.at(-1),/展示室/);assert.equal(x.changes.length,0);
});

for(const action of ['place','store','wallpaper'])test('failed '+action+' restores the original rooms and clears the preview',async t=>{
 let attempts=0;
 const x=editor(t,()=>{attempts++;if(action==='store')throw Error('storage_unavailable');return false;});
 const original={id:vase,x:620,y:530};
 if(action==='place')x.s.bedroomLayout.push(original);
 if(action==='store')x.s.layout.push(original);
 const before=structuredClone(x.s);
 if(action==='wallpaper'){
  await x.decor.openItem({kind:'wallpaper',id:'moon'});await settle();
  assert.equal(x.scene.wallpaperPreview,'moon');
 }else{
  await x.decor.open();x.decor.select(vase);x.decor.move({x:600,y:530});
 }
 x.get(action==='store'?'decor-store':'decor-place').onclick();await settle();
 assert.equal(attempts,1);assert.deepEqual(x.s,before);assert.equal(x.changes.length,0);
 assert(!x.scene.placement&&!x.scene.wallpaperPreview);assert.match(x.notifications.at(-1),/保留原來/);
});

test('a row of floor furniture cannot cut the gallery door off from the kitchen',()=>{
 const s={...freshState(),kitchenLayout:[]};
 const route=state=>findPath(ROOM_ENTRY,ROOM_KITCHEN_APPROACH,(x,y)=>roomWalkable(x,y,state,'kitchen'),{width:1280,height:800,cell:16});
 for(const y of [420,520,620,715]){
  const id=s.kitchenLayout.length?'moon-bed__'+(s.kitchenLayout.length+1):'moon-bed',pos={x:800,y};
  s.furnitureOwned.push(id);
  if(y===715)assert.equal(route(placementState(s,id,pos,'kitchen')),null);
  assert.equal(placeFurniture(s,id,pos,ROOM_ENTRY,'kitchen'),y!==715);
 }
 assert(route(s));assert.equal(s.kitchenLayout.length,3);
 for(const {id} of HOME_STYLES){
  const state={...freshState(),kitchenLayout:referenceRoom(id,'kitchen').layout};
  assert(route(state),id);assert(canReachInterior(state,ROOM_ENTRY,'kitchen'),id);
 }
});
