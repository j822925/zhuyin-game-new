import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,sanitizeState} from '../adventure-model.js';
import {openForestSync} from '../adventure-sync.js';
import {GALLERY_STYLES,activeGalleryStyle,ownedGalleryStyles,selectGalleryStyle} from '../data/gallery-styles.js';
import {cartItem,checkoutCart,quoteCart} from '../adventure-cart-model.js';
import {checkoutSale,filterShopItems,inventoryItems} from '../adventure-trade-inventory.js';
import {ZONE_SHOPS} from '../data/zone-shops.js';
import {backpackItems} from '../adventure-map-backpack.js';
const store='region-watch',line=id=>({kind:'gallery',id,quantity:1});
const setup=()=>({...freshState(),stars:3000});
const styles=items=>items.filter(i=>i.kind==='gallery').map(i=>i.id);
test('Jade is free and the two other finishes only sell in the premium store',()=>{
 const s=setup();
 assert.deepEqual(GALLERY_STYLES.map(({name,price})=>[name,price]),[['星海翡翠',0],['月光薰衣草',1500],['珍珠貝殼',1500]]);
 assert.deepEqual(ownedGalleryStyles(s),['jade']);
 assert.equal(activeGalleryStyle(s),'jade');
 assert.equal(cartItem('gallery','jade'),null);
 assert.equal(selectGalleryStyle(s,'lavender'),null);
 for(const shop of ZONE_SHOPS){
  assert.deepEqual(styles(shop.products),shop.id===store?['lavender','pearl']:[]);
  for(const id of ['lavender','pearl'])assert.equal(quoteCart(s,shop.id,[line(id)]).ok,shop.id===store);
 }
 s.world.shops=['furniture'];assert(!quoteCart(s,'furniture',[line('pearl')]).ok);
});
test('No partial purchase, duplicate charge, invalid unlock, resale or payment below the price',()=>{
 for(const invalid of [[line('jade')],[line('old')],[line('lavender'),line('lavender')],[{...line('pearl'),quantity:2}]]){
  const state=setup(),before=structuredClone(state);
  assert(!checkoutCart(state,store,invalid).ok);assert.deepEqual(state,before);
 }
 const state=setup();state.stars=2999;
 assert(!checkoutCart(state,store,[line('lavender'),line('pearl')]).ok);assert.equal(state.stars,2999);
 assert(checkoutCart(state,store,[line('lavender')]).ok);assert.equal(state.stars,1499);
 assert(!checkoutCart(state,store,[line('pearl')]).ok);assert.equal(state.stars,1499);
 state.stars=3000;
 assert(!checkoutCart(state,store,[line('lavender')]).ok);assert(!checkoutSale(state,store,[line('lavender')]).ok);
 assert.equal(state.stars,3000);assert.equal(activeGalleryStyle(state),'jade');
 assert.deepEqual(styles(inventoryItems(state,store)),['lavender']);
 assert.deepEqual(styles(inventoryItems(state,'furniture')),[]);
 assert.deepEqual(styles(backpackItems(state,{home:true})),['lavender']);
 assert.deepEqual(styles(backpackItems(state)),[]);
 const goods=['lavender','pearl'].map(id=>cartItem('gallery',id));
 for(const item of goods){assert(item.thumb.endsWith('-thumb.webp'));assert.notEqual(item.src,item.thumb);}
 assert.deepEqual(styles(filterShopItems(state,goods,{show:'unowned',query:'展示室'})),['pearl']);
});
test('Both choices are reusable, invalid legacy selection falls back, switching never alters a collection',()=>{
 const state=setup(),gallery={v:1,items:[{id:'gift-bud',caseId:'main',row:0,slot:0}]};
 state.gallery=structuredClone(gallery);
 assert(checkoutCart(state,store,[line('pearl'),line('lavender')]).ok);
 let next=state;
 for(const id of ['jade','pearl','lavender','jade','lavender']){
  next=selectGalleryStyle(next,id);
  assert.equal(activeGalleryStyle(next),id);assert.deepEqual(next.gallery,gallery);
  assert.equal(next.stars,0);assert.equal(next.wallpaper,state.wallpaper);
  assert.deepEqual(next.layout,state.layout);
  assert.equal(activeGalleryStyle(sanitizeState(JSON.parse(JSON.stringify(next)))),id);
 }
 const bad=sanitizeState({...state,galleryStyles:{active:'pearl',owned:['lavender','lavender','old']}});
 assert.equal(activeGalleryStyle(bad),'jade');assert.deepEqual(ownedGalleryStyles(bad),['jade','lavender']);
});
test('An older adventure snapshot preserves the latest gallery switch while purchasing a second finish and after sync',async()=>{
 const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 const cloud={enabled:true,revision:0,stars:3000,state:setup()};
 const charges=[];
 async function send(message){
  if(message.kind==='forest-save'){
   assert.equal(message.revision,cloud.revision);cloud.revision++;
   const {stars,localTesterGrant,...state}=message.state;
   cloud.state=structuredClone(state);cloud.stars+=message.delta;
   if(message.delta)charges.push(message.delta);
  }
  return structuredClone(cloud);
 }
 const connect=()=>openForestSync({key:'gallery-test',send,storage,fresh:freshState});
 const a=await connect(),game=sanitizeState(a.state);
 assert(checkoutCart(game,store,[line('pearl')]).ok);assert(a.save(game));assert(await a.flush());
 const gallery={v:1,items:[{id:'gift-bud',caseId:'main',row:0,slot:0}]};
 assert(a.save({...selectGalleryStyle(a.currentState,'pearl'),gallery}));
 game.visited=true;assert(a.save(game));assert.equal(activeGalleryStyle(a.currentState),'pearl');
 assert(checkoutCart(game,store,[line('lavender')]).ok);assert(a.save(game));assert(await a.flush());
 assert.deepEqual(a.currentState.gallery,gallery);
 assert.equal(activeGalleryStyle(a.currentState),'pearl');
 assert(a.save(selectGalleryStyle(a.currentState,'jade')));assert(a.save(game));assert(await a.flush());
 const b=await connect();assert.equal(activeGalleryStyle(b.currentState),'jade');
 assert.deepEqual(ownedGalleryStyles(b.currentState),['jade','lavender','pearl']);
 assert.deepEqual(charges,[-1500,-1500]);assert.equal(b.currentState.stars,0);
 assert.deepEqual(b.currentState.gallery,gallery);
});
