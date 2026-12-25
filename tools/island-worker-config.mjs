// Use a file allowlist so images and short word recordings need no Worker invocation.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
export const script=readFileSync(new URL('./island-stream.mjs',import.meta.url),'utf8');
export function settings(paths){
 const routes=paths.filter(([p])=>/\.(mp4|m4a)$/i.test(p)).map(([p])=>'/'+p);
 assert(routes.length>0&&routes.length<=100&&routes.every(p=>/^\/assets\/[\w./-]+$/.test(p)),'Check streaming routes before deploying.');
 return {name:'zhuyin-island-static',main:'./island-stream.mjs',compatibility_date:'2026-07-01',
  workers_dev:true,preview_urls:false,assets:{directory:'./public',binding:'ASSETS',run_worker_first:routes,html_handling:'none',not_found_handling:'none'}};
}
export function writeSettings(target,paths){
 writeFileSync(join(target,'island-stream.mjs'),script,{flag:'wx'});
 writeFileSync(join(target,'wrangler.jsonc'),JSON.stringify(settings(paths),null,2)+'\n',{flag:'wx'});
}
