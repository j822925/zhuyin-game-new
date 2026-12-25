// Stage the published Git revision. --committed also permits a local, unshipped
// client patch in the checkout, but reads that file from Git, never the patch.
// No backend, local profile, installation tools, backup, or untracked file is copied.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {writeSettings} from './island-worker-config.mjs';

const root = fs.realpathSync(fileURLToPath(new URL('../',import.meta.url)));
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const version=git('rev-parse','HEAD').trim();
const committed=process.argv[3]==='--committed';
assert(process.argv.length===3||(process.argv.length===4&&committed));
const target=process.argv[2] && path.resolve(process.argv[2]);
assert(target && !fs.existsSync(target),'Supply a fresh staging directory outside the game repository.');
assert(!target.startsWith(root+path.sep) && path.dirname(target)!==target);
const hash=(type,data)=>createHash(type).update(data).digest('hex');
const blob=data=>createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
const meta=new Map();
const keep=(p)=>{
 if(p.split('/').some(x=>!x||x.startsWith('.')||x==='..')||/[\\?#%\u0000-\u001f]/.test(p))return false;
 if(/^(?:assets|audio)\/.+\.(?:webp|png|svg|jpg|mp3|mp4|wav|m4a|js)$/i.test(p))return true;
 if(p==='audio/compound-manifest.json')return true;
 if(p==='teacher-preview/reading.html'||/^licenses\/[a-zA-Z0-9_.-]+\.(?:txt|pdf|md)$/.test(p))return true;
 if(/^data\/.+\.(?:js|json|woff2)$/.test(p))return !p.endsWith('-report.json');
 if(/^[a-z0-9-][\w.-]*\.(?:css|js|svg|webmanifest|html)$/i.test(p))return true;
 return p==='tone-questions.json';
};
for(const line of git('ls-tree','-rzl',version).split('\0').filter(Boolean)){
 const [fields,p]=line.split('\t');
 if(!keep(p))continue;
 const [mode,kind,id,len]=fields.trim().split(/\s+/);
 assert(mode==='100644' && kind==='blob',p);
 assert(+len>0 && +len<=25*1024*1024,p);
 assert(!/(?:^|\/)(?:\.env|backup|secret|private|\.wrangler|\.git|node_modules|roster-backup|student-data)(?:\.|\/|$)/i.test(p),p);
 const fp=path.resolve(root,p);
 assert(fp.startsWith(root+path.sep) && fs.realpathSync(fp)===fp,p);
 meta.set(p,{id,bytes:+len});
}
for(const must of ['index.html','grade2.html','adventure-preview.html','baisha-cinema-52.html','assets/baisha-post/F00.mp4','assets/baisha-post/bridge-twins.mp4','assets/baisha-films/starwing-mobile.mp4','media-worker.js','manifest.webmanifest','app.js','audio/compound-manifest.json'])assert(meta.has(must),must);
assert(meta.size<19995,'Stop before reaching the static files limit.');
fs.mkdirSync(target);
const publish=path.join(target,'public');
fs.mkdirSync(publish);
const info={version,files:0,bytes:0,largest:0,types:{}};
const paths=[];
for(const [p,rec] of meta){
 let bytes=fs.readFileSync(path.join(root,p));
 if(blob(bytes)!==rec.id){
  assert(/\.(?:css|html|js|svg|json|webmanifest|txt|md)$/i.test(p),'Binary differs from Git: '+p);
  bytes=Buffer.from(bytes.toString('utf8').replace(/\r\n/g,'\n'));
 }
 if(committed&&blob(bytes)!==rec.id){
  bytes=execFileSync('git',['cat-file','blob',rec.id],{cwd:root,maxBuffer:26*1024*1024});
  console.log('Read committed revision of '+p);
 }
 assert.equal(blob(bytes),rec.id,'Release files must match Git: '+p);
 if(/\.(?:html|js|json|css|svg|webmanifest)$/i.test(p)){
  assert(!/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:CLOUDFLARE_API_TOKEN|CF_API_KEY|GITHUB_TOKEN)\s*[:=]\s*['"][\w.-]{20,}|github_pat_[a-zA-Z0-9_]{30,}/.test(bytes.toString('utf8')),'Secret found, stop: '+p);
 }
 const ext=path.extname(p).toLowerCase();
 const dest=path.join(publish,p);
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.writeFileSync(dest,bytes,{flag:'wx'});
 paths.push([p,rec.bytes,hash('sha256',bytes)]);
 info.bytes+=rec.bytes;
 info.largest=Math.max(info.largest,rec.bytes);
 info.types[ext]=(info.types[ext]||0)+1;
 info.files++;
}
const base='https://j822925.github.io/zhuyin-game-new/';
const redirects=['/ '+base+' 302'];
// The pages on the teachers' iPads remain same-origin, including installed apps.
// Direct HTML links to the asset host should never start a second student profile.
for(const p of meta.keys())if(p.endsWith('.html'))redirects.push('/'+p+' '+base+p+' 302');
fs.writeFileSync(path.join(publish,'_redirects'),redirects.join('\n')+'\n');
fs.writeFileSync(path.join(publish,'_headers'),[
 '/*',
 '  Access-Control-Allow-Origin: *',
 '  Access-Control-Expose-Headers: ETag, Content-Length, Content-Range, Accept-Ranges, Content-Encoding',
 '  Cross-Origin-Resource-Policy: cross-origin',
 '  X-Content-Type-Options: nosniff',
 '  X-Robots-Tag: noindex, nofollow',
 '  Referrer-Policy: no-referrer',''
].join('\n'));
fs.writeFileSync(path.join(target,'release-files.json'),JSON.stringify({info,paths}));
fs.writeFileSync(path.join(publish,'island-release.json'),JSON.stringify({version,files:info.files,bytes:info.bytes,manifest:hash('sha256',Buffer.from(JSON.stringify(paths)))}));
writeSettings(target,paths);
console.log(JSON.stringify(info));
