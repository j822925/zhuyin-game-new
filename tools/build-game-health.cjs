'use strict';
// node tools/build-game-health.cjs verifies the checked-in bundles without writing them.
// Add --apply to rebuild locally. Run with esbuild 0.25.12 and the release history.
// The public island, Baisha trials and pilot have different entry points and walking
// implementations. Do not regenerate them all from the pilot entry alone.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {gzipSync}=require('node:zlib');
const assert=require('node:assert/strict');
const esbuild=require('esbuild');
assert.equal(esbuild.version,'0.25.12','esbuild version differs from the released builds');
const builds=['entry','play','candidate-baisha-v1','candidate-baisha-journey'];
const basis='d7abb6fa',repo=path.resolve(__dirname,'..');
const catalogs=new Set([
 'core.js','data/walk-outfits.js','data/walk-catalog.js','data/hanzi-teacher-audio.js',
 'data/concept-battle-catalog.js','data/battle-catalog.js'
]);
// In a browser the query invalidates a fetched module. Within one bundle it
// should not create several copies of the same immutable catalog.
function oneCatalog(api){
 api.onResolve({filter:/\.js\?v=/},a=>{
  const local=path.resolve(a.resolveDir,a.path.split('?')[0]);
  if(catalogs.has(rel(repo,local)))return {path:local};
 });
}
const fileFor = id => 'adventure-'+id+'.bundle.js';
const sha = x => createHash('sha256').update(x).digest('hex');
const rel = (root, f) => path.relative(root,f).replaceAll('\\','/');
const bytes = (root, f) => fs.readFileSync(path.join(root,f));
const read = (root, f) => bytes(root,f).toString('utf8').replaceAll('\r\n','\n');
const git = (args,options={}) => execFileSync('git',['--no-lazy-fetch','-c','core.safecrlf=false','-C',repo,...args],{
  windowsHide:true,maxBuffer:64*1024*1024,...options
});
function batch(keys) {
  const result = git(['cat-file','--batch'],{input:keys.join('\n')+'\n'});
  const blobs = new Map();
  let pos=0;
  for (const key of keys) {
    const end = result.indexOf(10,pos);
    const header = result.toString('utf8',pos,end);
    assert.match(header,/^[0-9a-f]+ blob \d+$/,key+': '+header);
    const count=Number(header.split(' ')[2]);
    blobs.set(key, result.subarray(end+1,end+1+count));
    pos=end+count+2;
  }
  return blobs;
}
const oldWalk = {
  'adventure-clothing.js':'adec22c8',
  'adventure-island-walk-sheet.js':'adec22c8',
  'adventure-neighborhood.js':'adec22c8',
  'adventure-outfits-art.js':'adec22c8',
  'adventure-party-art.js':'adec22c8',
};
const stride = {
  ...Object.fromEntries([...Object.keys(oldWalk),'data/walk-assets.js','adventure-expedition-ui.js','adventure-exploration-art.js'].map(f=>[f,'6672d62c']))
};
const originals = batch([...builds.map(id=>basis+':'+fileFor(id)),
   ...[...Object.entries(oldWalk),...Object.entries(stride)].map(([f,rev])=>rev+':'+f),
]);
const textAt=(rev,f)=>originals.get(rev+':'+f).toString('utf8').replaceAll('\r\n','\n');
// The preview and the public island share imports, including module-scope
// initializers esbuild keeps even when the chapter itself is disabled. Freeze
// just the pre-mail chapter inputs for the public island and tutorial until
// both adopt this trial. Never freeze the shared chapter save/sync module.
const beforeMail='2d29c10c93bcbd4fac189b0f75c5f848c2fd04fd';
const publicChapterFiles=[
  'adventure-chapter-ui.js','adventure-chapter-post.js','adventure-chapter-map.js',
  'adventure-chapter-model.js','adventure-chapter-questions.js',
  'adventure-baisha-bridge-entry.js','adventure-baisha-drink-ui.js',
  'adventure-baisha-logbook.js','adventure-baisha-logbook-ui.js','adventure-baisha-roads.js',
  'adventure-shore-walk.js','adventure-shore-terrain.js',
  'data/baisha-places.js','data/baisha-plaza-story.js','data/baisha-fog-errands.js',
  'data/baisha-challenge-lines.js','data/baisha-enemies.js'
];
let publicChapter;
function keepPublicChapter(api) {
  publicChapter??=batch(publicChapterFiles.map(f=>beforeMail+':'+f));
  api.onLoad({filter:/\.js$/},args=>{
    const content=publicChapter.get(beforeMail+':'+rel(repo,args.path));
    if(content)return {contents:normal(content),loader:'js',resolveDir:path.dirname(args.path)};
  });
}
const exact=(s,from,to)=>{
  assert.equal(s.split(from).length,2,'Expected one source anchor: '+from);
  return s.replace(from,()=>to);
};
function mergeVariant(f,original,common,edited){
 const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'island-release-'));
 const temp=['original','base','changes'].map(f=>path.join(scratch,f));
 try{
  [original,common,edited].forEach((s,i)=>fs.writeFileSync(temp[i],s));
  return normal(git(['merge-file','-p',...temp]));
 }catch{throw Error('Review overlapping variant edits in '+f);}
 finally{for(const file of temp)if(fs.existsSync(file))fs.unlinkSync(file);fs.rmdirSync(scratch);}
}
function trialSource(f, src, rev=oldWalk[f] || stride[f]){
  if (rev) {
    if(f==='adventure-neighborhood.js'&&src!==earlier.get(f)){
      // Reuse only the optional resident action. Older trial sheets stay on their own renderer.
      const before=earlier.get(f),anchor="  if(canInvite)actions.push(talkButton('🤝 邀請同行'";
      const action=src.match(/^  const harbor=globalThis\.IslandHarbor;\n  if\(harbor\?\.canVisit\(id\)\)actions\.push\(talkButton\(.+harbor\.request\(id,.+\n/m)?.[0];
      const publicPaint="if(costume){paintResidentCell(figure,mirror?3:row,col?col-1:undefined);return;}";
      const stripped=src.includes(publicPaint)?exact(src,publicPaint,publicPaint.replace(':undefined',':1')):src;
      assert(action&&exact(stripped,action,'')===before,'Review trial resident edits');
      return exact(textAt(rev,f),anchor,action+anchor);
    }
    if(f==='adventure-expedition-ui.js'&&src!==earlier.get(f)){
      // The attribute update is adjacent to a different stair pose in the
      // trial. Copy only that single line, retaining each release's pose.
      const before=earlier.get(f);
      const oldPose=before.split('\n').find(line=>line.trim().startsWith('dialog.dataset.playerFacing='));
      const newPose=src.split('\n').find(line=>line.trim().startsWith("updateData(dialog,'playerFacing',"));
      assert(oldPose&&newPose);
      const shared=mergeVariant(f,textAt(rev,f),before,exact(src,newPose,oldPose));
      return exact(shared,oldPose,newPose);
    }
    if(['adventure-island-walk-sheet.js','adventure-outfits-art.js'].includes(f)&&src.includes('decodeSceneImage(')){
      // Older sheets have a different number of cells. Keep the new rest-pose
      // selection on the current renderer and require an exact reviewed diff.
      if(f==='adventure-island-walk-sheet.js'&&src.includes('const idle=!walking?walkPose(')){
        src=exact(src,"  // Each character has its own supported stance. A browser may render the\n  // first idle frame before the actor has taken a step, so bind the sheet now.\n  if(!walking&&frame==null&&walkPose(image)===undefined)strideScale(image,direction,1);\n  const idle=!walking?walkPose(image)?.data.rest?.[direction]:undefined;\n  const col=frame??idle??sheetColumn(walking,phase),sw=image.naturalWidth/8,sh=image.naturalHeight/4;","  const col=frame??sheetColumn(walking,phase),sw=image.naturalWidth/8,sh=image.naturalHeight/4;");
        src=exact(src,"export function paintResidentCell(node,row,col) {\n  col??=walkPose(node)?.data.rest?.[row]??1;\n  const k=strideScale(node,row,col);","export function paintResidentCell(node,row,col) {\n  const k=strideScale(node,row,col);");
      }
      if(f==='adventure-outfits-art.js'&&src.includes('The intermediate bear drawings')){
        src=exact(src,"  // The intermediate bear drawings drift at the shoulder. Keep the profile,\n  // torso and accessories together and leave the ground shadow in place.\n  if(pose&&pose.slot%2===0){\n    const id=art.item.id;\n    if(d===2&&(id==='bear-baker'||id==='bear-orchard')){\n      x+=[-6,5,8,-4][pose.slot/2]*height/400;\n    }else if(d===3&&id==='bear-gentleman'){\n      x+=[-2,3,-3,4][pose.slot/2]*height/400;\n    }\n  }\n",'');
      }
      // Apply the same bounded decoder to each version's own art and movement.
      const adapt=source=>{
        const include="import {decodeSceneImage} from './adventure-image.js';\n";
        let result=include+source.replace(/\b(\w+)\.decode\(\)/g,'decodeSceneImage($1)');
        if(f==='adventure-island-walk-sheet.js'){
          result=exact(result,'if(source===url)throw error;', "if(source===url||error?.message==='image_timeout')throw error;");
          if(result.includes('catch{im=await read(url);}'))result=exact(result,'catch{im=await read(url);}',"catch(previousError){if(previousError?.message==='image_timeout')throw previousError;im=await read(url);}");
        }
        return result;
      };
      assert.equal(sha(src),sha(adapt(earlier.get(f))),'Review character art changes: '+f);
      return adapt(textAt(rev,f));
    }
    if(f==='adventure-exploration-art.js' && src.includes("decodeSceneImage(image)")){
      const include="import {decodeSceneImage} from './adventure-image.js';\n";
      assert.equal(sha(exact(exact(src,include,''),'decodeSceneImage(image)','image.decode()')),sha(earlier.get(f)));
      return include+exact(textAt(rev,f),'image.decode()','decodeSceneImage(image)');
    }
    assert.equal(sha(src),sha(earlier.get(f)??read(repo,f)),'Trial walking overlay needs review: '+f);
    return textAt(rev,f);
  }
  if (f==='adventure-shop-room.js')return exact(src,'walking:moving&&!api.scene().reduced.matches,phase:now/100','walking:moving,phase:now/100');
  if (f==='island-visits-ui.js')return exact(src,',walkActor:scene.reduced.matches?null:pose.seat','');
  if (f==='adventure-preview.js') {
    // Remove only the walk-specific fragments, keeping furniture edits in place.
    const without=src.replace(/^const stableWalking=[^\n]+\nasync function prepareCompanion\([^\n]+\n[\s\S]*?^\}\n/m,'');
    assert.notEqual(sha(without),sha(src),'Missing stable walking preparation');
    return [
      [',setPlayerOutfit}', '}'], ['prepare:prepareCompanion','prepare:loadWalker'],
      ['prepareCompanion(id,true)','loadWalker(id)'],
      ['  if(stableWalking)setPlayerOutfit(equippedOutfit(state));\n',''],
      [',walkActor:scene.reduced.matches||scene.seated||scene.homeRest||scene.dining?null:scene.player',''],
      [',walkActor:scene.reduced.matches?null:wardrobe,walkNow:now','']
    ].reduce((s,[a,b])=>exact(s,a,b),without);
  }
  return src;
}
async function build(root,id,edits){
  const entry=id==='entry',trial=id.startsWith('candidate');
  const main=!entry;
  const config=entry ? {
     entryPoints:['adventure-entry.js'], external:['./adventure-play.bundle.js*','./adventure-candidate-baisha-journey.bundle.js*']
  } : {
     entryPoints:['adventure-preview.js'],
     define:{__BAISHA_BUILD__:String(trial),__HOME_TURN_PREVIEW__:String(trial),
       ...(trial?{__BAISHA_JOURNEY_BUILD__:String(id.endsWith('journey'))}:{})}
  };
  const plugins=[{name:'release-routes',setup(api){
    if(id==='play' && edits!==earlier)keepPublicChapter(api);
    if(main) {
      if(edits!==earlier)oneCatalog(api);
      api.onResolve({filter:/^\.\/data\/(?:packed-battle-frames|teacher-recordings|supplied-audio)\.js/},a=>({path:a.path,external:true}));
      api.onResolve({filter:/^\.\/audio-source\.js\?/},a=>path.basename(a.importer)==='adventure-chapter-ui.js'?{path:path.join(root,'audio-source.js')}:undefined);
    }
    api.onLoad({filter:/\.js$/},a=>{
      const f=rel(root,a.path);
      if(!edits.has(f)&&!trial)return;
      let src=edits.get(f)?.toString('utf8') ?? read(root,f);
      if(trial)src=trialSource(f,src);
      return {contents:src,loader:'js',resolveDir:path.dirname(a.path)};
    });
  }}];
  const result=await esbuild.build({...config,plugins,absWorkingDir:root,bundle:true,format:'esm',
    target:'safari15',charset:entry?'ascii':'utf8',legalComments:'none',minify:true,write:false,metafile:true});
  assert.equal(result.outputFiles.length,1,id+' extra bundle outputs');
  return {data:Buffer.from(result.outputFiles[0].contents),inputs:Object.keys(result.metafile.inputs)};
}

const start='80622396',normal=b=>b.toString('utf8').replaceAll('\r\n','\n');
// Read historical blobs directly. No checkout, fetch, pull or reset.
const files=rev=>git(['diff','--name-only',rev,'--','*.js',':!*.bundle.js',':!tests/*']).toString().trim().split(/\r?\n/).filter(Boolean);
const history=git(['diff','--diff-filter=M','--name-only',basis,start,'--','*.js',':!*.bundle.js',':!tests/*']).toString().trim().split(/\r?\n/).filter(Boolean);
const old=files(basis).filter(f=>!f.startsWith('new-player-'));
const changed=files(start);
const basisFiles=new Set(git(['ls-tree','-r','--name-only',basis]).toString().split(/\r?\n/));
const all=old.filter(f=>basisFiles.has(f));
const fields=batch([...new Set([...all,...history].map(f=>basis+':'+f).concat(history.map(f=>start+':'+f)))]);
const earlier=new Map([...new Set([...all,...history])].map(f=>[f,normal(fields.get(basis+':'+f))]));
// Only these scenes diverged for the earlier, account-specific tutorial.
const override=new Map();
const used=new Set(['adventure-dialogue-voice.js','adventure-expedition-ui.js','adventure-island-study.js','adventure-life-model.js','adventure-life.js','adventure-mixed-questions.js','adventure-preview.js','adventure-wayfinding.js','island-visits-ui.js']);
for(const f of history){
 if(!used.has(f))continue;
 const pre=earlier.get(f);
 if(!changed.includes(f)){override.set(f,pre);continue;}
 const base=normal(fields.get(start+':'+f)),newSource=read(repo,f);
 if(f==='adventure-dialogue-voice.js'){
   const ordinary=s=>s.replace(/\n if\(prior\.guide\)\{[\s\S]*?\n \}/,'').replace(/\n if\(globalThis\.guideTrial\?\.current\(\)\)\{[\s\S]*?\n \}/,'').replace(/if\(session\.guide\)finish\(\);else ?/,'');
   assert.equal(ordinary(base),pre);
   const stable=ordinary(newSource);
   assert(!stable.includes('guideTrial')&&!stable.includes('session.guide'));
   override.set(f,stable);continue;
 }
 if(f==='adventure-preview.js'){
   // The energy prompt shares the expedition options with the tutorial-only
   // source. Keep both historical injection points out of regular play.
   const ordinary=s=>exact(exact(s,' access:globalThis.ForestStudent?.guideStudyAccess,\n',''),
     'questionSource:globalThis.ForestStudent?.guideQuestionSource,\n ','');
   assert.equal(ordinary(base),pre);
   override.set(f,ordinary(newSource));continue;
 }
 if(f==='adventure-island-study.js'){
   // Only the dedicated guide is meant to prefer a character for question one.
   const oldPart=pre.split('let questions;if(presentation&&r.access.read)')[1].split('clearTimeout(timeout);')[0];
   const guidePart=base.split('let questions;if(presentation&&r.access.read)')[1].split('clearTimeout(timeout);')[0];
   assert.equal(exact(base,guidePart,oldPart),pre);
   override.set(f,exact(newSource,'source.next(signal,i===0&&r.access.preferHanzi?.()===true)','source.next(signal)'));
   continue;
 }
 const priorLife=t=>f!=='adventure-life.js'?t:t.replace(/ \/\/ On a direct return[^\n]*\n if\(guideAwaitingPlots[\s\S]*?\n \}\n/,'');
 if(f==='adventure-life.js')assert(priorLife(newSource)!==newSource);
 override.set(f,mergeVariant(f,pre,priorLife(base),priorLife(newSource)));
}
async function gallery(legacy,edits){
 const result=await esbuild.build({absWorkingDir:repo,entryPoints:['adventure-gallery.js'],bundle:true,
  format:'esm',target:'safari15',charset:'utf8',minify:true,write:false,metafile:true,
  plugins:[{name:'gallery-walk',setup(api){
   if(edits!==earlier)oneCatalog(api);
   api.onLoad({filter:/\.js$/},a=>{
    const f=rel(repo,a.path);
    let contents=edits.get(f)??read(repo,f);
    if(legacy){
     if(f==='adventure-gallery.js')contents=exact(contents,'walkActor:reduced?null:hero,','');
     if(stride[f])contents=trialSource(f,contents,stride[f]);
    }
    return {contents,loader:'js',resolveDir:path.dirname(a.path)};
   });
  }}]});
 return {data:Buffer.from(result.outputFiles[0].contents),inputs:Object.keys(result.metafile.inputs)};
}
async function guide(){
 const root=repo;
 const read=f=>normal(bytes(root,f));
const marker='save();renderState();requestAnimationFrame(tick);init();';
const src=read('adventure-preview.js');
assert.equal(src.split(marker).length,2);
assert.equal(src.split('switching=false;').length,2);
const hook=()=>{
 attachTour(()=>{
  const p=scene?.placement;let placementTargetRect=null;
  const furniture=p&&FURNITURE.find(f=>f.id===p.id);
  if(furniture&&art){
   const b=furnitureVisualBounds(art,furniture,p),at=scene.toScreen(b.x,b.y),r=canvas.getBoundingClientRect(),x=r.left+at.x,y=r.top+at.y,width=b.w*scene.camera.scale,height=b.h*scene.camera.scale;
   placementTargetRect={x,y,left:x,top:y,right:x+width,bottom:y+height,width,height};
  }
  return {state,area:scene?.area,ready:canvas.dataset.ready==='true',player:scene?.player,cards:companionCards(),busy:!scene||switching||!!round,scene,expedition,walking:!!(route.length||arrival),members:travelParty?.members||[],cooldown:studyBeastCooldown,
    decor:{editing:scene?.editing===true,placement:p?{...p}:null,placementTargetRect}};
 });
};
const insert=String(hook).slice(String(hook).indexOf('{')+1,-1);
const contents="import {attachTour} from './new-player-island-entry.js';\n"+src.replaceAll('switching=false;',"switching=false;document.dispatchEvent(new Event('adventure-ui-ready'));").replace(marker,insert+'\n'+marker);
const result=await esbuild.build({absWorkingDir:root,stdin:{contents,resolveDir:root,sourcefile:'guide-scene.js'},bundle:true,minify:true,write:false,metafile:true,format:'esm',target:'safari15',define:{__BAISHA_BUILD__:'false',__BAISHA_JOURNEY_BUILD__:'false',__HOME_TURN_PREVIEW__:'false'},plugins:[{name:'public-chapter',setup:keepPublicChapter},{name:'shared-catalogs',setup(b){oneCatalog(b);b.onResolve({filter:/data\/(packed-battle-frames|supplied-audio|teacher-recordings)\.js\?v=[\w-]+$/},a=>({path:'./data/'+a.path.split('/').pop(),external:true}));}}]});
const used=Object.keys(result.metafile.inputs);
for(const f of ['pronunciation-context.js','adventure-tutorial.js','new-player-island-entry.js','adventure-word-context.js'])assert(used.some(n=>n.startsWith(f)),f);
const built=result.outputFiles[0].contents;
 return {data:Buffer.from(built),inputs:used};
}

async function main({baishaOnly=false,apply=false}={}){
 const staged=[];
 const inspect=(name,data,inputs)=>{
  const output=Buffer.from(data);
  const released=git(['show',start+':'+name]);
  const matches=normal(bytes(repo,name))===normal(output);
  const counts=new Map();
  for(const source of inputs){
   const file=source.split('?')[0];
   if(catalogs.has(file))counts.set(file,1+(counts.get(file)||0));
  }
  for(const [file,count] of counts)assert.equal(count,1,'Repeated catalog '+file);
  console.log(name,inputs.length,'sources, bytes',released.length,'->',output.length,
     'gzip',gzipSync(released).length,'->',gzipSync(output).length,matches?'verified':'changed');
  if(!matches)staged.push({name,output});
 };
 for(const id of builds){
  if(baishaOnly && id!=='entry' && !id.startsWith('candidate-baisha-'))continue;
  const name=fileFor(id),baseResult=await build(repo,id,earlier);
  const ref=normal(originals.get(basis+':'+name));
  assert.equal(sha(baseResult.data),sha(ref),id+' baseline must match before any edits');
  const edited=await build(repo,id,override);
  assert(!edited.inputs.some(f=>f.startsWith('new-player-')),'pilot code may not enter '+name);
  inspect(name,edited.data,edited.inputs);
 }
 if(!baishaOnly&&!process.argv.includes('--island-only'))await otherBundles(inspect);
 if(apply){
  for(const {name,output} of staged)fs.writeFileSync(path.join(repo,name),output);
 }else assert.equal(staged.length,0,'Run with --apply to update: '+staged.map(r=>r.name).join(', '));
}
async function otherBundles(inspect){
 const guided=await guide();
 inspect('adventure-guide.bundle.js',guided.data,guided.inputs);
 for(const legacy of [true,false]){
  const name=fileFor(legacy?'gallery':'gallery-stride');
  const ref=normal(git(['show',start+':'+name]));
  assert.equal(sha((await gallery(legacy,earlier)).data),sha(ref),name+' historical build must match');
  const current=await gallery(legacy,override);
  inspect(name,current.data,current.inputs);
 }
 for(const [entry,name] of [['farm-learning-bridge.js','farm-learning.bundle.js'],['reading-farm.js','reading-farm.bundle.js']]){
  const result=await esbuild.build({absWorkingDir:repo,entryPoints:[entry],bundle:true,format:'esm',target:'safari15',minify:true,metafile:true,write:false});
  const inputs=Object.keys(result.metafile.inputs);
  assert(!inputs.some(f=>/adventure-(model|life-model|sync)|furniture|chapter|wardrobe/.test(f)),inputs.join(','));
  assert(result.outputFiles[0].contents.length<50000,name+' includes too much island code');
  inspect(name,result.outputFiles[0].contents,inputs);
 }
}
if(require.main===module)main({apply:process.argv.includes('--apply')}).catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={buildBaisha:apply=>main({baishaOnly:true,apply})};
