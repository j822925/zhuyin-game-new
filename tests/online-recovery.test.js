import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattlePlayer} from '../game-requests.js';

function setup(){
 const audio={src:'question',play(){return Promise.resolve();},pause(){},load(){}};
 return {audio,player:createBattlePlayer(audio)};
}
test('a stalled battle clip times out, never counting as heard, and accepts a new tap',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const {audio,player}=setup();
 const first=player.play();const ended=audio.onended;
 t.mock.timers.tick(12000);assert.equal(await first,false);
 const second=player.play();ended();
 assert.equal(typeof audio.onended,'function');audio.onended();assert(await second);
});
test('switching to the next question rejects the old sound, even if its events arrive late',async()=>{
 const {audio,player}=setup();
 const first=player.play(),old=audio.onended;
 audio.src='next';const second=player.play();
 assert.equal(await first,false);old();audio.onerror();
 assert.equal(await second,false);
 const third=player.play();audio.onended();assert(await third);
});
test('a missing audio permission never blocks a ready command or plays a letter',async()=>{
 const {audio,player}=setup();
 audio.play=()=>new Promise(()=>{});
 assert.equal(player.prime(),undefined);assert.match(audio.src,/^data:audio\/wav/);
 const pending=player.play();player.stop();assert.equal(await pending,false);
});
