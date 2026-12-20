import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {islandVoiceLines} from '../tools/island-voice-lines.mjs';
import {dialogueCast,dialogueVoice,cueId,invitationReply} from '../data/island-dialogue-cast.js';
import {recordedLines} from '../data/island-voice-index.js';
import {neighborhoods} from '../data/island-neighborhoods.js';
import {communityStreets} from '../data/community-streets.js';
import {ZONES} from '../data/adventure-zones.js';
import {ZONE_SHOPS} from '../data/zone-shops.js';
import {SHOP_ROOMS} from '../data/adventure-shop-rooms.js';
import {empressBattleLayout,empressHeight} from '../adventure-battle-layout.js';
import {QUESTS} from '../adventure-chapter-model.js';

test('every resident, guardian and shopkeeper has a cast voice and the catalog ships complete',()=>{
 for(const z of ZONES){
  const n=neighborhoods[z.id];
  for(const speaker of [z.boss,n.resident,...communityStreets[z.id].homes.map(h=>h.host)])assert(dialogueCast.has(speaker),speaker);
  for(const outcome of ['joined','level','already','full'])
   assert(recordedLines.has(cueId(dialogueVoice(n.resident),invitationReply(outcome,z.level))));
 }
 for(const shop of [...ZONE_SHOPS,...Object.values(SHOP_ROOMS)])assert(dialogueCast.has(shop.owner),shop.owner);
 const cues=islandVoiceLines(),current=new Set(cues.map(c=>c.id));
 // The nine rewritten Baisha fog errands use the device voice for both
 // their guardian and narrator. Never play the retired story over new text.
 const device=new Set(QUESTS.flatMap(q=>{
  const voice=dialogueVoice(ZONES.find(z=>z.id===q.id).boss);
  return [cueId(voice,q.request),cueId(voice,q.ending),cueId(dialogueVoice(''),q.ending)];
 }));
 assert.equal(device.size,24);
 assert.deepEqual(new Set([...current].filter(id=>!recordedLines.has(id))),device);
 const retired=new Set('f-15riw4b f-1e0dq1f f-1gdfys8 f-1k8p64c f-1ncq3uc f-1ou1v9m f-1snbnc6 f-1wz3sa4 f-93mfaj f-9risq f-owst1a f-yb2k4a m-120tmq m-148agia m-15riw4b m-15u8k5c m-178k4cy m-1e0dq1f m-1gdfys8 m-1ou1v9m m-1snbnc6 m-9risq m-jdp1ea m-o2v0a2'.split(' '));
 assert.deepEqual(new Set([...recordedLines].filter(id=>!current.has(id))),retired);
 assert.equal(recordedLines.size,235);
 assert.equal(current.size,235);
 for(const id of recordedLines){
  const buf=readFileSync(new URL('../assets/island-voices-v1/'+id+'.mp3',import.meta.url));
  assert(buf.length>1000 && (buf.toString('ascii',0,3)==='ID3'||buf[0]===255),id);
 }
});
test('the empress keeps the painted figure height on either side of a rotation in both battle forms',()=>{
 for(const [width,height,left,top,hud] of [[1024,768,482,290,134],[768,1024,33,520,134],[844,390,397,106,83],[390,844,12,380,100]]){
  for(const beast of [false,true]){
   const {foe,player}=empressBattleLayout(width,height,{left,top},hud,beast),art=beast?512:494;
   assert(Math.abs(foe.height*art/(art+40)-empressHeight(width,height)*431/448)<1);
   assert(foe.y>=hud);
   assert(foe.x+foe.width<player.x-player.width/2);
   assert(width>height?player.x+player.width/2<left:player.y<top);
  }
 }
});
