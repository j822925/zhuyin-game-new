'use strict';
// Uses the same walking and recording overlays as the full release build.
// Without --apply this is a read-only check of the entry and both trial builds.
const options=process.argv.slice(2);
if(options.length>1||options.some(arg=>arg!=='--apply')){
  throw Error('Usage: node tools/build-baisha-post.cjs [--apply]');
}
const {buildBaisha}=require('./build-game-health.cjs');
buildBaisha(options.includes('--apply')).catch(error=>{
  console.error(error.message);
  process.exitCode=1;
});
