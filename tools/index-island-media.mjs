// Generate a code-only integrity map. Nothing here contains game saves or local URLs.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const dir=resolve(process.argv[2]||'');
const root=fileURLToPath(new URL('../',import.meta.url));
const {info,paths}=JSON.parse(readFileSync(join(dir,'release-files.json')));
const release=JSON.parse(readFileSync(join(dir,'public/island-release.json')));
assert.equal(release.version,info.version);
assert.equal(release.files,paths.length);
assert.equal(release.manifest,createHash('sha256').update(JSON.stringify(paths)).digest('hex'));
const files={};
for(const [file,size,sha] of paths){
 if(!/^(?:assets|audio)\/.+\.(?:mp3|m4a|wav|ogg|webp|png|jpg|jpeg|svg|mp4)$/i.test(file))continue;
 assert(size>0&&size<=12*1024*1024,'Change the streaming policy first: '+file);
 assert(/^[a-f\d]{64}$/.test(sha));
 const key=file.split('/').map(encodeURIComponent).join('/');
 assert(/^[\w%.\/-]+$/.test(key)&&!key.includes('..')&&!(key in files),file);
 files[key]='sha256-'+Buffer.from(sha,'hex').toString('base64');
}
assert(files['assets/baisha-films/starwing-mobile.mp4']&&files['assets/icons/icon-192-v1.png']);
const js='// Generated from '+info.version+' by tools/index-island-media.mjs\nself.islandPublicMedia=Object.freeze({\n'+
 Object.entries(files).map(([file,sha])=>JSON.stringify(file)+':'+JSON.stringify(sha)).join(',\n')+'\n});\n';
const out=join(root,'island-media-index.js');
if(existsSync(out)&&!readFileSync(out,'utf8').startsWith('// Generated from '))throw Error('Unknown file at '+out);
writeFileSync(out,js);
console.log(JSON.stringify({media:Object.keys(files).length,indexBytes:Buffer.byteLength(js),version:info.version}));
