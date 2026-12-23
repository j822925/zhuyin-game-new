import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digital,words,beginTurn} from '../clock-face.js';
const point=m=>[124*Math.sin(m*Math.PI/30),-124*Math.cos(m*Math.PI/30)];
test('the red hand carries hours through 12 without reversing',()=>{
 for(let start=0;start<720;start++){
  const move=beginTurn(start,...point(start));
  for(let n=1;n<65;n++)assert.equal(move(...point(start+n)),(start+n)%720);
  for(let n=63;n>=0;n--)assert.equal(move(...point(start+n)),(start+64)%720);
 }
});
test('no dragging from the hour hand, center or shortcut buttons',()=>{
 assert.equal(beginTurn(180,80,0),null);assert.equal(beginTurn(0,0,0),null);
 const move=beginTurn(0,...point(0));for(const a of [0,-2,-4,-1,0,-1,0])assert.equal(move(...point(a)),0);
 assert(!/data-step|半圈|一圈|＋/.test(readFileSync(new URL('../little-clock.html',import.meta.url),'utf8')));
});
test('number and word readings for all 720 positions',()=>{
 const names=new Set(),digits=new Set();
 for(let m=0;m<720;m++){names.add(words(m));digits.add(digital(m));}
 assert.equal(names.size,720);assert.equal(digits.size,720);
 assert.equal(words(0),'十二點整');assert.equal(words(480),'八點整');assert.equal(words(330),'五點半');
 assert.equal(words(657),'十點五十七分');assert.equal(words(721),'十二點一分');
 assert.equal(digital(720),'12:00');assert.equal(digital(330),'5:30');
});
