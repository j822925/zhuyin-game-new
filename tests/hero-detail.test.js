import test from 'node:test';import assert from 'node:assert/strict';import {heroDetailEnabled,heroCanvasPixels,detailContext} from '../adventure-hero-detail.js';import {heroRects} from '../assets/hero-battle-detail-v1/frames.js';import fs from 'node:fs';
test('artwork only belongs to the authenticated hero trial and canvas allocation is bounded',()=>{
 for(const release of ['baisha-v1',undefined])for(const kind of ['hero','ally','mob','guardian'])for(const permit of [true,false])assert.equal(heroDetailEnabled({kind},{heroCombatHD:permit},release),kind==='hero'&&permit&&release==='baisha-v1');
 assert.equal(heroCanvasPixels(200,1),360);assert.equal(heroCanvasPixels(320,2),640);assert.equal(heroCanvasPixels(1800,3),896);});
test('preserves geometry, Canvas receiver and unrelated drawings',()=>{const a={},b={},calls=[];const c={alpha:1,drawImage(...args){assert.equal(this,c);calls.push(args)},save(){assert.equal(this,c)}};
 const proxy=detailContext(c,a,{image:b,rects:{'2,4,6,8':[7,8,12,16]}});proxy.save();proxy.alpha=.8;assert.equal(c.alpha,.8);proxy.drawImage(a,2,4,6,8,-2,-3,15,20);proxy.drawImage(b,0,0);assert.deepEqual(calls,[[b,7,8,12,16,-2,-3,15,20],[b,0,0]]);});
test('each registered original, alternate costume, legacy outfit and resident costume is available independently',()=>{
 const keys=Object.keys(heroRects);assert.equal(keys.length,241);assert.equal(keys.filter(x=>x.endsWith('/base')).length,67);assert.equal(keys.filter(x=>/\/(a|b)$/.test(x)).length,134);
 for(const key of keys){assert(fs.statSync(new URL('../assets/hero-battle-detail-v1/'+key+'.webp',import.meta.url)).size>500);
 for(const [from,to] of Object.entries(heroRects[key])){assert.equal(from.split(',').length,4);assert.equal(to.length,4);assert(to.every(Number.isInteger)&&to[2]>8&&to[3]>8);}}
});
