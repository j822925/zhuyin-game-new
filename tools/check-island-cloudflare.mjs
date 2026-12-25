// Verify the exact public release locally, then optionally read it back from Cloudflare.
// Never uses account credentials, a student ID, the API, or a teacher's browser profile.
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,join,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {settings,script} from './island-worker-config.mjs';

const repo=fileURLToPath(new URL('../',import.meta.url));
const dir=resolve(process.argv[2]||'');
const live=process.argv[3]==='--live';
assert(process.argv.length===3||(process.argv.length===4&&live),'Use a release directory, optionally --live.');
const site='https://j822925.github.io/zhuyin-game-new/';
const host='https://zhuyin-island-static.j822925.workers.dev/';
const pub=join(dir,'public');
const {info,paths}=JSON.parse(readFileSync(join(dir,'release-files.json')));
const stamp=JSON.parse(readFileSync(join(pub,'island-release.json')));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.equal(stamp.manifest,sha(JSON.stringify(paths)));
assert.deepEqual([stamp.version,stamp.files,stamp.bytes],[info.version,paths.length,paths.reduce((n,row)=>n+row[1],0)]);
assert.equal(stamp.version,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',cwd:repo}).trim(),'Build again at the current revision.');
const allow=new Set(paths.map(([p])=>p));
assert.equal(allow.size,paths.length);
const extras=['island-release.json','_headers','_redirects'];
assert(allow.size+extras.length<=20000);
let onDisk=0;
function scan(dir,prefix=''){
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const name=prefix+entry.name;
  if(entry.isDirectory()){scan(join(dir,entry.name),name+'/');continue;}
  assert(entry.isFile()&&(allow.has(name)||extras.includes(name)),'Unexpected upload '+name);
  onDisk++;
 }
}
scan(pub);
assert.equal(onDisk,paths.length+extras.length);
const redirects=readFileSync(join(pub,'_redirects'),'utf8').trim().split(/\r?\n/);
const pages=paths.filter(([p])=>p.endsWith('.html')).map(([p])=>p);
assert.deepEqual(redirects,['',...pages].map(p=>'/'+p+' '+site+p+' 302'));
const headers=readFileSync(join(pub,'_headers'),'utf8');
assert(headers.includes('Access-Control-Allow-Origin: *')&&!/Allow-Credentials|Set-Cookie/i.test(headers));
const conf=JSON.parse(readFileSync(join(dir,'wrangler.jsonc')));
assert.deepEqual(conf,settings(paths));
assert.equal(readFileSync(join(dir,'island-stream.mjs'),'utf8'),script);
let count=0;
async function batch(list,limit,check){
 let i=0;
 await Promise.all(Array.from({length:limit},async()=>{while(i<list.length)await check(...list[i++])}));
}
await batch(paths,6,async(p,size,digest)=>{
 assert(!p.startsWith('/')&&!p.includes('..')&&!p.includes('\\')&&size>0&&size<=25*1024**2,p);
 const buf=await readFile(join(pub,p));
 assert.equal(buf.length,size,p);assert.equal(sha(buf),digest,p);count++;
});
console.log(JSON.stringify({checkedLocal:count,pages:pages.length,version:stamp.version,bytes:stamp.bytes}));
if(!live)process.exit(0);

const get=async(root,p,extra={})=>{
 assert((root===host||root===site)&&(!p||allow.has(p)||p==='island-release.json'));
 const url=root+p.split('/').map(encodeURIComponent).join('/');
 const res=await fetch(url,{redirect:'manual',headers:{Origin:new URL(site).origin,...extra},
  referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(45000)});
 assert(!res.headers.get('set-cookie'),'This is not a static response: '+p);
 return res;
};
const verifyStamp=async()=>{
 const r=await get(host,'island-release.json');assert.equal(r.status,200);assert.deepEqual(await r.json(),stamp);
};
await verifyStamp();
await batch(['',...pages].map(p=>[p]),6,async p=>{
 const r=await get(host,p);
 assert.equal(r.status,302,p);
 assert.equal(r.headers.get('location'),site+p,p);
 await r.body?.cancel();
});
for(const p of ['','grade2.html','adventure-preview.html','baisha-cinema-52.html','manifest.webmanifest','manifest-grade2.webmanifest']){
 const r=await get(site,p);
 assert.equal(r.status,200,p);
 const old=Buffer.from(await r.arrayBuffer()).toString('utf8').replace(/\r\n/g,'\n');
 const local=readFileSync(join(pub,p||'index.html'),'utf8').replace(/\r\n/g,'\n');
 assert.equal(sha(old),sha(local),'Published game changed, restage: '+p);
}
const data=paths.filter(([p])=>!p.endsWith('.html'));
let done=0;
const errors=[];
await batch(data,16,async(p,size,digest)=>{
 for(let attempt=0;;attempt++){
  try{
   const r=await get(host,p);
   assert.equal(r.status,200,p);
   assert.equal(r.headers.get('access-control-allow-origin'),'*',p);
   const expected={'.m4a':'audio/', '.mp3':'audio/', '.wav':'audio/', '.mp4':'video/', '.webp':'image/', '.png':'image/', '.jpg':'image/', '.svg':'image/'}[extname(p)];
   if(expected)assert(r.headers.get('content-type')?.startsWith(expected),'Wrong media type: '+p);
   const bytes=Buffer.from(await r.arrayBuffer());
   assert.equal(bytes.length,size,p);assert.equal(sha(bytes),digest,p);break;
  }catch(e){
   if(attempt>2){errors.push(p);console.error('Asset mismatch or unreachable: '+p);return;}
   await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)));
  }
 }
 if(++done%500===0)console.log(done+'/'+data.length);
});
assert.deepEqual(errors,[],'Do not switch the game until every published file matches.');
for(const p of [...allow].filter(p=>/\.(?:mp4|m4a)$/i.test(p))){
 const r=await get(host,p,{Range:'bytes=0-99'});
 assert.equal(r.status,206,p);
 assert.equal(sha(Buffer.from(await r.arrayBuffer())),sha(readFileSync(join(pub,p)).subarray(0,100)),p);
}
await verifyStamp();
console.log(JSON.stringify({checkedLive:done,redirects:pages.length+1,version:stamp.version}));
