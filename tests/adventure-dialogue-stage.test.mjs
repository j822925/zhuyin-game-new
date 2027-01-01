import assert from 'node:assert/strict';
import {test} from 'node:test';
import {webcrypto} from 'node:crypto';
import {selectAdventureRelease} from '../adventure-release.js';
import {ADVENTURE_RELEASE_POLICY} from '../adventure-release-policy.js';
import {dialogueScene,playerPortrait} from '../adventure-dialogue-stage.js';
import {POST_HOME,POST_LETTERS,letterAtFeet,homeThought,createPost} from '../adventure-chapter-post.js';
import {postScenes,introMail,returnMail,queenMail,gapMail} from '../data/baisha-mail-story.js';
import {islandWalkable} from '../adventure-exploration-model.js';
import {OUTFITS} from '../adventure-model.js';
import {ZONES} from '../data/adventure-zones.js';
import {neighborhoods} from '../data/island-neighborhoods.js';
import {communityStreets} from '../data/community-streets.js';
import {getShopRoom,ZONE_SHOPS} from '../adventure-zone-shop-data.js';
import {SHOP_ROOMS} from '../data/adventure-shop-rooms.js';
import {speakDialogue,stopDialogueVoice} from '../adventure-dialogue-voice.js';
import {forestMusic} from '../adventure-music.js';

test('every island conversation resolves its speaker at the right location',()=>{
 const people=new Set();
 function lines(object){
  if(!object||typeof object!=='object')return;
  if(Array.isArray(object)&&typeof object[0]==='string')people.add(object[0]);
  else Object.values(object).forEach(lines);
 }
 lines([postScenes,introMail,returnMail,queenMail,gapMail]);
 for(const name of people)assert.ok(dialogueScene(name).figures.length,name);
 for(const z of ZONES){
  assert.equal(dialogueScene('👑 '+z.boss).figures[0].src,z.human);
  assert.equal(dialogueScene(neighborhoods[z.id].resident).place,'assets/dialogue/lane-'+z.id+'.webp');
  for(const h of communityStreets[z.id].homes)assert.equal(dialogueScene(h.host).place,h.art);
 }
 for(const shop of [...Object.keys(SHOP_ROOMS),...Object.values(ZONE_SHOPS).map(s=>s.id)]){
  const scene=dialogueScene(getShopRoom(shop).owner,{shop});
  assert.ok(scene.place&&scene.figures[0].src,shop);
 }
});

test('我 always uses the active character and their current outfit without mutating the save',()=>{
 const state={companions:{active:'rabbit'},outfit:'daisy',companionOutfits:{}};
 const show=()=>dialogueScene('我',{player:()=>state});
 assert.ok(show().left);
 for(const {id,roles} of OUTFITS){
  const role=roles[0];state.companions.active=role;
  if(role==='rabbit')state.outfit=id;else state.companionOutfits[role]=id;
  const before=structuredClone(state);
  assert.equal(show().figures[0].outfit,id);assert.equal(playerPortrait(state).role,role);
  assert.deepEqual(state,before);
 }
});

test('letters have no shortcut, are reachable from the ground, and can be collected in either order',()=>{
 for(const order of [POST_LETTERS,[...POST_LETTERS].reverse()]){
  const mail={stage:'search',letters:0};
  const post=createPost({mail:()=>mail},()=>assert.fail('a letter must not initiate travel'));
  for(const letter of order){
   assert.ok(islandWalkable(letter.x,letter.y));
   assert.equal(post.tap(letter),false);
   assert.equal(letterAtFeet(mail,POST_HOME),undefined);
   assert.equal(letterAtFeet(mail,letter).id,letter.id);
   mail.letters|=letter.bit;assert.equal(letterAtFeet(mail,letter),undefined);
  }
  assert.equal(mail.letters,3);
 }
});

test('only one reminder after wandering with both letters, none while heading home',()=>{
 const remind=homeThought(),mail={stage:'search',letters:1};
 const step=x=>({x:POST_HOME.x+x,y:POST_HOME.y});
 let count=0;
 function go(x,direction){for(let i=0;i<100;i++,x+=direction)if(remind(mail,step(x),step(x+direction)))count++;}
 go(600,5);mail.letters=3;go(800,-5);assert.equal(count,0);
 go(300,5);go(800,5);assert.equal(count,1);
 mail.stage='sent';go(1300,5);assert.equal(count,1);
});

test('the rehearsal control requires both a trial grant and an allowed identity',async()=>{
 const student={classId:'example',seat:'990999',trialGrant:'baisha-v1:journey'};
 const digest=Buffer.from(await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode('example:990999'))).toString('hex');
 const policy={...ADVENTURE_RELEASE_POLICY,screeningAudience:[digest]};
 const select=who=>selectAdventureRelease({student:who,policy,cryptoImpl:webcrypto,storage:{getItem(){return '0';},setItem(){}}});
 assert.equal((await select(student)).teacherScreening,true);
 assert.equal((await select({...student,seat:'990998',trialGrant:'baisha-v1:direct'})).teacherScreening,false);
 assert.equal(await select({...student,trialGrant:null}),null);
});

test('resume an interrupted phrase without duplicating it or reviving a dismissed line',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const spoken=[];
 const synth={getVoices:()=>[],speak(u){this.speaking=true;spoken.push(u);u.onstart?.();},cancel(){this.speaking=false;}};
 const fake={window:new EventTarget(),document:new EventTarget(),speechSynthesis:synth,
  MutationObserver:class{observe(){} disconnect(){}},SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}};
 Object.assign(globalThis,fake);
 t.after(()=>{stopDialogueVoice();for(const k of Object.keys(fake))delete globalThis[k];});
 const line={isConnected:true,closest:s=>s.includes('.vn-stage')?{}:null};
 const play=()=>speakDialogue(line,'郵差阿橘',introMail[2][1],{replay:true});
 play();play();assert.equal(spoken.length,1);
 const first=spoken[0];first.onend({charIndex:first.text.length});t.mock.timers.tick(45);
 const second=spoken[1];assert.equal(first.text+second.text,introMail[2][1]);
 second.onerror({error:'interrupted',charIndex:5});t.mock.timers.tick(100);
 assert.equal(spoken[2].text,second.text.slice(5));
 play();assert.equal(spoken.length,3);
 const callback=spoken[2].onend;
 stopDialogueVoice();callback({charIndex:2});t.mock.timers.tick(50000);
 assert.equal(spoken.length,3);assert.equal(forestMusic.state().held,0);
});

test('the itinerary gives one next step, hides lost-letter locations and follows the actual lamp and the final delivery',async()=>{
 const {freshMail,alignRun}=await import('../adventure-baisha-mail-run.js');
 const {itinerary,finalStop}=await import('../adventure-mail-itinerary.js');
 const c=freshMail(),tip=(where='shore')=>itinerary(c,true,where);
 c.mail.stage='search';
 for(const mask of [0,1,2]){
  c.mail.letters=mask;
  assert.doesNotMatch(tip(),/家具行|暖沙灣|送信小屋|碼頭|北邊|附近/);
 }
 c.mail.letters=3;assert.match(tip(),/送信小屋/);
 c.mail.stage='sent';c.phase='promise';assert.match(tip(),/星翼女帝/);
 c.phase='star';c.held='fog';c.lamps=['fog'];assert.match(tip(),/星門長橋/);
 c.bridgeReady=true;c.island='baisha';assert.match(tip(),/星鹿霧原/);
 c.phase='clear';alignRun(c);c.met=['bud'];assert.match(tip(),/花冠之主.*借/);
 c.lamps.push('bud');assert.match(tip('bud'),/花冠之主.*換/);
 c.held='bud';assert.match(tip(),/榕芽小徑/);
 c.quests.deep='done';
 for(const [cursor,where] of [[0,'home'],[7,'home'],[8,'port'],[12,'port'],[13,'shell'],[14,'shell']]){
  c.steps.ending=cursor;assert.equal(finalStop(c),where);
 }
 c.ended=true;assert.equal(finalStop(c),null);
});
