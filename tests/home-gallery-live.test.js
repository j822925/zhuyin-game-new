import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ADVENTURE_RELEASE_POLICY} from '../adventure-release-policy.js';
import {startAdventureRelease} from '../adventure-release.js';

test('gallery keeps ordinary logins in the stable bundle without an authenticated trial grant',async()=>{
 assert.equal(ADVENTURE_RELEASE_POLICY.candidate.id,'baisha-v1');
 for(const classId of ['main','grade2'])for(const seat of ['115001','115015','115016','114001']){
  let count=0;
  assert.equal(await startAdventureRelease({student:{classId,seat},policy:ADVENTURE_RELEASE_POLICY,loadStable:()=>count++,loadCandidate:()=>assert.fail('candidate loaded')}),'stable');
  assert.equal(count,1);
 }
 const entry=readFileSync(new URL('../adventure-entry.js',import.meta.url),'utf8');
 assert.match(entry,/loadStable:\s*\(\)\s*=>\s*import\(['"]\.\/adventure-play\.bundle\.js\?v=\d{8}-[\w-]+['"]\)/);
 const built=readFileSync(new URL('../adventure-play.bundle.js',import.meta.url),'utf8');
 assert(built.includes('home-spatial.css?v=20261215-layers'));
 assert(!built.includes('adventure-candidate-20261025-perspective2.css'));
});
