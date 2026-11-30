import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {makeTerrain,places,WIDTH,HEIGHT,WORLD_SCALE} from '../adventure-shore-terrain.js';
import {freshChapter,QUESTS,cleanChapter} from '../adventure-chapter-model.js';
import {missions,missionGround,startingFoot} from '../data/baisha-places.js';
import {floorRoute} from '../adventure-floor-route.js';
import {rebaseChapter} from '../adventure-chapter-sync.js';
import {galleryCollection} from '../adventure-gallery-model.js';
import {earnedBetween} from '../adventure-battle-presentation.js';
import {nextXP} from '../adventure-expedition-model.js';

test('fields remain broad and the next light or unlocked landing is reachable on dry, visible ground',()=>{
 const c=freshChapter();c.phase='star';
 assert.ok(WIDTH*WORLD_SCALE>5760&&HEIGHT*WORLD_SCALE>3840);
 for(let n=0;n<=3;n++){
  c.stars=n;const g=makeTerrain(c),at=places['s'+n];
  for(const p of [places.shop,places['s'+Math.min(3,n+1)]])assert.ok(g.path(...at,...p).length);
  assert.equal(g.ok(...places.deep),false);
 }
 const g=makeTerrain({...c,stars:0});
 assert.ok(g.ok(327,706)&&g.ok(358,726)&&g.ok(335,680));
 assert.ok(g.visibility(...places.s1)>.4&&g.visibility(...places.deep)<.05);
 c.phase='clear';
 for(const q of QUESTS){c.quests[q.id]='active';const field=makeTerrain(c);assert.ok(field.path(...places.s0,...places[q.id]).length,q.id);c.quests[q.id]='done';}
});
test('every painted interior has entrances, reachable task targets and its own tangible exhibit',()=>{
 const go=(id,from,to,blocked)=>floorRoute({x:from[0],y:from[1]},{x:to[0],y:to[1]},512,512,8,(x,y)=>missionGround(id,x,y,blocked));
 for(const [id,m] of Object.entries(missions)){
  assert.ok(go(id,startingFoot,m.foe,true).length,id+' to enemy');
  assert.equal(go(id,startingFoot,m.goal,true).length,0,id+' gate');
  assert.ok(go(id,m.foe,m.goal,false).length,id+' to object');
  for(const folder of ['missions','minions','relics'])assert.ok(existsSync(new URL('../assets/baisha-'+folder+'/'+id+'.webp',import.meta.url)),id);
 }
 assert.ok(go('shop',startingFoot,[355,178],false).length);
});
test('returning victories provide one exhibit each and a saved result survives reload until acknowledged',()=>{
 const snap={level:2,xp:3,stars:5,energy:50,hp:10,stats:{hp:20,attack:6,defense:4}};
 const saved={...freshChapter(),phase:'clear',quests:{bud:'item'},report:{roundId:'only',id:'bud',won:true,snapshot:snap,after:snap,remainingHP:4}};
 const clean=cleanChapter(saved);assert.deepEqual(clean.report,saved.report);
 assert.deepEqual(galleryCollection({chapter:clean}).map(p=>p.id).sort(),['relic-bud','relic-fog']);
 const cleared=structuredClone(clean);delete cleared.report;
 const other=structuredClone(clean);other.quests.sand='done';other.seals.sand=true;
 const merged=rebaseChapter(clean,cleared,other);
 assert.equal(merged.report,undefined);assert.deepEqual(merged.seals,{fog:true,bud:true,sand:true});
 assert.deepEqual(earnedBetween(snap,snap),{stars:0,xp:0});
 assert.deepEqual(earnedBetween(snap,{...snap,level:3,xp:2,stars:9}),{stars:4,xp:nextXP(2)-1});
});
