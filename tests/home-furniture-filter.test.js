import test from 'node:test';
import assert from 'node:assert/strict';
import {FURNITURE,HOME_STYLES,furnitureFor} from '../data/home-furniture.js';
import {freshState} from '../adventure-model.js';
import {inventoryItems} from '../adventure-trade-inventory.js';
import {backpackItems,createMapBackpack} from '../adventure-map-backpack.js';
import {createHomeDecor} from '../adventure-home-decor.js';
import {furnitureGroup,furnitureGroups,furnitureSections,ownedFurniture,preferredCopy} from '../home-furniture-filter.js';

const all=FURNITURE.map(f=>f.id);
const ids=sections=>sections.flatMap(g=>g.items.flatMap(row=>row.matches.map(copy=>copy.id)));
const fullState=()=>({...freshState(),furnitureOwned:all.slice()});

test('each owned furniture product appears exactly once in an icon group, including all six room styles and prizes',()=>{
 const state=fullState(),before=structuredClone(state),rows=ownedFurniture(state),sections=furnitureSections(rows);
 assert.deepEqual(sections.map(g=>g.id),furnitureGroups.map(g=>g.id));
 assert.deepEqual(ids(sections).sort(),all.slice().sort());
 for(const group of sections){
  assert(group.count>0&&group.count<60,group.label);
  assert.deepEqual(ids(furnitureSections(rows,{group:group.id})),ids([group]));
  assert.match(group.label,/\p{Extended_Pictographic}/u);
 }
 for(const style of [...HOME_STYLES.map(s=>s.id),'classroom','special']){
  const original=FURNITURE.filter(f=>style==='special'?(!HOME_STYLES.some(s=>s.id===f.style)||f.zoneShop||f.giftOnly):f.style===style);
  assert.deepEqual(ids(furnitureSections(rows,{style})).sort(),original.map(f=>f.id).sort());
 }
 assert.deepEqual(state,before);
});

test('furniture, toys and small decorations sharing a word are separated by use',()=>{
 for(const [expected,ids]of Object.entries({
  sofa:['sofa','moon-sofa','album-armchair'],seat:['collection-moon-dining-chair','classdecor-pencil-stool'],
  table:['table','moon-table','album-side-table'],appliance:['collection-port-1','collection-port-6','port-fan','collection-port-4'],
  storage:['collection-moon-tv-stand','collection-stone-12'],display:['display-moon-wall','collection-moon-display-cabinet'],
  bookshelf:['collection-moon-bookcase'],kitchen:['spatial-moon-corner-kitchen'],bath:['honey-toilet','ocean-toilet','berry-toilet','daisy-sink'],
  toy:['collection-stone-5','collection-stone-1'],doll:['plush-0','collection-bridge-1','workshop-puffin'],
  plant:['plant','collection-bud-3'],vase:['collection-bud-6','collection-deep-3'],
  music:['collection-sail-2','workshop-record-player'],pet:['collection-whale-6'],book:['collection-shell-7','classdecor-pencil-cup']
 })){
  for(const id of ids)assert.equal(furnitureGroup(furnitureFor(id)),expected,id);
 }
});

function mixed(){
 return {...freshState(),furnitureOwned:['moon-table','moon-table__2','moon-table__3','moon-table__4','plush-0','table'],
  layout:[{id:'moon-table__2',x:510,y:550}],bedroomLayout:[{id:'moon-table__3',x:420,y:530}],
  kitchenLayout:[],bathroomLayout:[],gallery:{items:[{id:'moon-table__4'}]}};
}
test('type, style, place, quantity and search intersect without combining physical copies',()=>{
 const s=mixed(),before=structuredClone(s),rows=ownedFurniture(s);
 const find=criteria=>furnitureSections(rows,{group:'table',style:'moon',query:' 月光　茶几 ',quantity:'many',...criteria});
 for(const [location,expected]of Object.entries({
  stored:['moon-table'],here:['moon-table__2'],away:['moon-table__3'],gallery:['moon-table__4'],placed:['moon-table__2','moon-table__3']
 })){
  const result=find({location});
  assert.deepEqual(ids(result),expected);
  const row=result[0].items[0];
  assert.equal(row.copies.length,4);assert.equal(preferredCopy(row.matches),location==='gallery'?null:expected[0]);
 }
 assert.deepEqual(find({quantity:'single'}),[]);
 assert.deepEqual(find({query:'未購買物品'}),[]);
 assert.deepEqual(ids(furnitureSections(rows,{quantity:'single'})).sort(),['plush-0','table']);
 assert.deepEqual(s,before);
});

test('search understands ordinary names, different Chinese input conventions and non-owned stock',()=>{
 const rows=ownedFurniture(fullState());
 const search=query=>ids(furnitureSections(rows,{query}));
 assert(search('電視櫃').includes('collection-moon-tv-stand'));
 assert(search('喇叭').includes('collection-port-5'));
 assert(search('除濕機').includes('collection-port-9'));
 assert.deepEqual(search('膠帶台'),search('膠帶臺'));
 assert.deepEqual(search('台燈'),['collection-port-11']);
 assert.equal(search('馬桶').length,6);
 assert.deepEqual(furnitureSections(ownedFurniture(mixed()),{query:'馬桶'}),[]);
 assert.deepEqual(search('<img src=x>'),[]);
});

test('classification leaves stores, prices, the outdoor bag and the full home inventory untouched',()=>{
 const s=mixed();s.life.harvest.carrot=3;
 const snapshot=()=>[inventoryItems(s,'furniture'),backpackItems(s),backpackItems(s,{home:true}),backpackItems(s,{foodOnly:true})];
 const before=snapshot();
 for(const group of furnitureGroups)furnitureSections(ownedFurniture(s),{group:group.id,query:'玩具'});
 assert.deepEqual(snapshot(),before);
 assert.equal(before[2].find(item=>item.id==='moon-table').quantity,4);
 assert(!before[1].some(item=>item.kind==='furniture'));
});

// Browser-independent interaction checks for the actual inventory handlers.
function dom(t){
 const byId=new Map(),paint=new Proxy({},{get:()=>()=>{}});
 class Element extends EventTarget{
  constructor(tag='div'){super();this.tag=tag;this.dataset={};this.children=[];this.style={};this.attrs={};this.classList={add(){},remove(){},toggle(){}};}
  set id(key){this.key=key;byId.set(key,this);}
  get id(){return this.key;}
  get options(){return this.children;}
  get childElementCount(){return this.children.length;}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
  prepend(node){node.parent=this;this.children.unshift(node);}
  before(node){if(this.parent){node.parent=this.parent;this.parent.children.splice(this.parent.children.indexOf(this),0,node);}}
  after(){} focus(){} getContext(){return paint;}
  setAttribute(name,value){this.attrs[name]=String(value);}
  showModal(){this.open=true;}
  close(){this.open=false;this.dispatchEvent(new Event('close'));}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  querySelectorAll(tag){return this.children.flatMap(child=>[...(child.tag===tag?[child]:[]),...child.querySelectorAll(tag)]);}
  querySelector(tag){return this.querySelectorAll(tag)[0]||new Element(tag);}
  set innerHTML(markup){
   this.html=markup;this.replaceChildren();
   for(const match of markup.matchAll(/data-furniture="([^"]+)"/g)){
    const b=new Element('button');b.dataset.furniture=match[1];b.append(new Element('canvas'),new Element('small'));this.append(b);
   }
  }
 }
 const get=key=>{if(!byId.has(key))new Element().id=key;return byId.get(key);};
 const document={getElementById:get,createElement:tag=>new Element(tag),body:new Element(),head:new Element()};
 const globals={document,window:new EventTarget(),requestAnimationFrame:()=>0,
  Image:class{async decode(){}},ResizeObserver:class{observe(){}},IntersectionObserver:class{observe(){}disconnect(){}}};
 for(const [key,value]of Object.entries(globals)){
  const old=globalThis[key];globalThis[key]=value;
  t.after(()=>{if(old===undefined)delete globalThis[key];else globalThis[key]=old;});
 }
 return get;
}
const choose=(root,key,value)=>{
 const el=root.querySelectorAll('select').find(e=>e.dataset.find===key);assert(el);
 el.value=value;el.onchange();
};
test('home inventory filters keep the search input alive and send the selected copy to the editor',t=>{
 const get=dom(t),state=mixed(),calls=[];
 const api=createMapBackpack({state:()=>state,art:()=>({}),stop(){},decorate:item=>calls.push(item)});
 api.open({home:true,room:'room'});
 const bag=get('island-backpack'),list=bag.querySelector('ul');
 const tab=kind=>bag.querySelectorAll('button').find(b=>b.dataset.kind===kind).onclick();
 const labels=list.children.filter(el=>el.className==='pack-furniture-group').map(el=>el.textContent);
 assert(labels.some(label=>label.includes('桌几')));assert(labels.some(label=>label.includes('娃娃')));
 assert.deepEqual(list.children.filter(el=>el.dataset.item).map(el=>el.dataset.item).sort(),backpackItems(state,{home:true}).map(item=>item.kind+':'+item.id).sort());
 tab('furniture');choose(bag,'group','table');choose(bag,'location','away');choose(bag,'quantity','many');
 const input=bag.querySelector('input');input.oncompositionstart();input.value='ㄅ';input.oninput();
 assert.equal(list.children.at(-1).dataset.item,'furniture:moon-table');
 input.value='月光';input.oncompositionend();assert.equal(bag.querySelector('input'),input);
 assert.equal(list.children.filter(el=>el.dataset.item).length,1);
 list.children.at(-1).querySelector('button').onclick();
 assert.equal(calls.length,1);assert.equal(calls[0].instanceId,'moon-table__3');
 api.open({home:true,room:'room'});tab('furniture');assert.equal(input.value,'');
 choose(bag,'location','gallery');assert.equal(list.children.at(-1).querySelectorAll('button').length,0);
 tab('wallpaper');assert(bag.querySelectorAll('div').find(n=>n.className==='home-finder').hidden);
 api.close();api.open({home:false});assert(!bag.querySelectorAll('button').some(b=>b.dataset.kind==='furniture'));
});

test('the palette lists only matching physical copies and honours a request for a placed copy',async t=>{
 const get=dom(t),state=mixed(),scene={area:'room',player:{x:640,y:650}},art={};
 const old=structuredClone(state);
 for(const key of state.furnitureOwned){
  const f=furnitureFor(key);art[f.atlas||'furniture']={image:{},cells:Array.from({length:30},()=>({x:0,y:0,w:80,h:80}))};
 }
 const decor=createHomeDecor({state:()=>state,scene:()=>scene,art:()=>art,stopMoving(){},blocked:()=>false,
  async switchArea(area){scene.area=area;return true;},save(){assert.fail('filtering must not save');},toast(){}});
 await decor.open();
 const controls=get('decor-styles'),list=get('furniture-palette');
 choose(controls,'group','table');choose(controls,'style','moon');choose(controls,'location','here');choose(controls,'quantity','many');
 assert.deepEqual(list.children.map(el=>el.dataset.furniture),['moon-table__2']);
 const input=controls.querySelector('input');input.value='找不到';input.oninput();
 assert.match(list.html,/沒有符合/);controls.querySelector('button').onclick();
 assert.equal(list.children.length,state.furnitureOwned.length);
 await decor.openItem({kind:'furniture',id:'moon-table',instanceId:'moon-table__3'});
 assert.equal(scene.area,'bedroom');assert.equal(scene.placement.id,'moon-table__3');
 assert.deepEqual(state,old);
});
