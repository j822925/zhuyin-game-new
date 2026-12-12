import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,sanitizeState} from '../adventure-model.js';
import {moveExhibit} from '../adventure-gallery-model.js';
import {availableVisitGifts} from '../island-visits-ui.js';
import {giftBlocked,changeGift,islandSnapshot} from '../island-visits-model.js';

const vase={kind:'furniture',id:'collection-bud-6'};
const spare=vase.id+'__2';
const offered=items=>items.filter(i=>i.kind===vase.kind&&i.id===vase.id);
function fixture(){
 const state=freshState();
 state.furnitureOwned.push(vase.id);
 state.life.harvest.carrot=4;
 state.gallery=moveExhibit(state,vase.id,'main',0,0);
 assert(state.gallery);
 return state;
}

test('a displayed item stays in its cabinet, out of gifts and out of the visitor snapshot',()=>{
 const state=fixture(),before=structuredClone(state);
 assert.match(giftBlocked(state,vase),/展示室/);
 assert.throws(()=>changeGift(state,vase,-1),/gift_protected/);
 assert(!offered(availableVisitGifts(state)).length);
 assert(!('gallery' in islandSnapshot(state)));
 assert.deepEqual(state,before);
});

test('the live owner gallery is read again between gift selection and confirmation',()=>{
 const owner=fixture(),editor=sanitizeState(owner),before=structuredClone(editor);
 const stored={...owner,gallery:moveExhibit(owner,vase.id,null)};
 assert.equal(offered(availableVisitGifts(editor,stored)).length,1);
 const now=availableVisitGifts(editor,owner);
 assert(!offered(now).length);
 assert(now.some(i=>i.kind==='harvest'&&i.id==='carrot'&&i.quantity===4));
 assert.equal(offered(availableVisitGifts(editor,stored)).length,1);
 assert.deepEqual(editor,before);
});

test('gifts still use the catalog original only and never swap in a spare copy',()=>{
 const owner=fixture();
 owner.furnitureOwned.push(spare);
 const editor=sanitizeState(owner);
 assert(!offered(availableVisitGifts(editor,owner)).length);
 owner.gallery=moveExhibit(owner,vase.id,null);
 owner.gallery=moveExhibit(owner,spare,'main',0,0);
 assert.equal(owner.gallery.items[0].id,spare);
 const [item]=offered(availableVisitGifts(editor,owner));
 assert.equal(item.quantity,1);
 assert.equal(giftBlocked(owner,item),'');
 const after=changeGift(owner,item,-1);
 assert(after.furnitureOwned.includes(spare));
 assert.deepEqual(after.gallery,owner.gallery);
 assert(!offered(availableVisitGifts(after)).length);
});
