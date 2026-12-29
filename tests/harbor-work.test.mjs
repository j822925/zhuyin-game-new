import {test} from 'node:test';
import assert from 'node:assert/strict';
import {combinePlans,workshop} from '../harbor-client.js';
import {SPAWN,EDGE,LEVELS,buildable,point,walkPath,land,starter,validBoard,validPlan,harborDefaults,checkEdit,applyEdit,HARBOR_ZONES} from '../harbor-model.js';

test('all templates and every edge, path and cap are consistent',()=>{
 for(const name of ['empty','cottage','cove','lighthouse','heart','park'])assert.ok(validBoard(starter(name)),name);
 for(let n=0;n<EDGE**2;n++){
  if(!land(n)||n===SPAWN)continue;
  const path=walkPath(SPAWN,n);
  assert(path.length&&path.length<EDGE*2&&path.every(land)&&path.at(-1)===n);
 }
 assert(!buildable(SPAWN));
 assert.equal(validBoard({[SPAWN]:'v'}),false);
 assert(!validBoard({54:'wwww'}));assert.equal(HARBOR_ZONES.length,10);
 const i=point(9,9);
 assert(!validBoard({[i]:'w'.repeat(LEVELS+1)}));
 assert(!validBoard({[i]:'hw'}));
 assert(!validPlan({...harborDefaults(),stars:10}));
 assert(!validPlan({...harborDefaults(),done:['bud','bud']}));
 assert(!validPlan({...harborDefaults(),done:['ghost']}));
 const cells={},owners={};assert.equal(checkEdit(cells,owners,'lee',i,'','w'),'');
 applyEdit(cells,owners,'lee',i,'w');
 assert.equal(checkEdit(cells,owners,'wu',i,'w',''),'owned');
 assert(checkEdit(cells,owners,'lee',i,'','b'));
 assert(checkEdit(cells,owners,'lee',i,'w','wbbb'));
 assert.equal(checkEdit(cells,owners,'lee',i,'w',''),'');
});
function fake(){
 let state={revision:0,plan:harborDefaults()},failed=false,count=0;
 const storage=new Map();
 globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 function channel(id){
  return {key:'child-'+id,access:{studio:true,play:true},post:async (op,data)=>{
   if(op==='load')return {...structuredClone(state),access:{studio:true,play:true}};
   count++;
   if(failed)throw Error('offline');
   if(data.revision!==state.revision)throw Object.assign(Error('conflict'),{data:structuredClone(state)});
   state={revision:state.revision+1,plan:structuredClone(data.plan)};return {revision:state.revision};
  }};
 }
 return {channel,off:v=>{failed=v;},get value(){return state.plan;},storage,count:()=>count};
}
const i=point(7,9),j=i+1;
test('local outage retains only this account draft, batches actions and reloads',async()=>{
 const x=fake();let a=workshop(x.channel(1));await a.load();
 for(let k=0;k<30;k++)assert(a.change('house',{[i]:k%2?'c':'f'}));
 assert.equal(x.count(),0);x.off(true);assert.equal(await a.flush(),false);a.dispose();
 const b=workshop(x.channel(2));await b.load();assert.deepEqual(b.plan.house,{});b.dispose();
 a=workshop(x.channel(1));await a.load();assert.equal(a.plan.house[i],'c');x.off(false);assert(await a.settle());a.dispose();
 assert.equal(x.value.house[i],'c');assert.equal(x.storage.size,0);assert.equal(x.count(),2);
});
test('two devices merge disjoint edits and stamps and protect conflicts across reloads',async()=>{
 const x=fake(),a=workshop(x.channel(1)),b=workshop(x.channel(2));
 await Promise.all([a.load(),b.load()]);a.change('mine',{[i]:'w'});b.change('mine',{[j]:'8'});
 a.change('done',['stone']);b.change('done',['bud']);await a.flush();await b.flush();
 assert(!b.conflicts.length);assert(await b.settle());assert.deepEqual(x.value.mine,{[i]:'w',[j]:'8'});assert.deepEqual(x.value.done,['stone','bud']);
 a.change('mine',{[i]:'l'});b.change('mine',{[i]:'b',[j]:'8'});await b.flush();await a.flush();
 assert.equal(a.conflicts.length,1);assert.equal(await a.flush(),false);a.dispose();
 const c=workshop(x.channel(1));await c.load();assert.equal(c.conflicts.length,1);assert.equal(c.plan.mine[i],'l');
 c.resolve('cloud');assert(await c.settle());assert.equal(c.plan.mine[i],'b');assert.deepEqual(c.plan.done,['stone','bud']);b.dispose();c.dispose();
});
test('sending a save does not swallow edits made before it returns',async()=>{
 const x=fake(),a=workshop(x.channel(1));await a.load();
 a.change('house',{[i]:'w'});const res=a.flush();a.change('house',{[i]:'ww'});await res;await a.settle();
 assert.equal(x.value.house[i],'ww');assert(!a.dirty);a.dispose();
});
test('failure followed by an unseen successful write is recovered by exact plan merging',()=>{
 const b=harborDefaults(),l=harborDefaults(),r=harborDefaults();
 l.mine[i]=r.mine[i]='w';r.house[j]='s';
 const c=combinePlans(b,l,r);assert(!c.clashes.length);assert.deepEqual(c.plan,r);
});
test('a completely built island keeps a public route to all lights',async()=>{
 const {BEACONS}=await import('../harbor-model.js');
 const cells={};for(let k=0;k<EDGE**2;k++)if(buildable(k))cells[k]='bbb';
 assert(BEACONS.every(i=>!buildable(i)&&walkPath(SPAWN,i,cells).length>0));
 assert(BEACONS.every(i=>walkPath(SPAWN,i,cells).every(k=>!cells[k])));
 const house=starter('cottage');assert(!walkPath(SPAWN,point(8,7),house).length);
 assert(walkPath(SPAWN,point(8,10),house).length>0);
});
test('disabled island cannot block workshop or lose the tablet draft',async()=>{
 const x=fake(),before=workshop(x.channel(1));await before.load();
 before.change('mine',{[i]:'w'});x.off(true);assert.equal(await before.flush(),false);before.dispose();
 const bridge=x.channel(1),request=bridge.post;x.off(false);
 bridge.post=async(op,body)=>{const out=await request(op,body);if(op==='load')out.access.play=false;return out;};
 const studio=workshop(bridge);await studio.load();
 assert(!studio.change('mine',{[i]:'u'}));assert(!studio.dirty);
 assert(studio.change('house',{[j]:'f'}));assert(await studio.settle());studio.dispose();
 assert.deepEqual(x.value.mine,{});assert.equal(x.value.house[j],'f');assert.equal(x.storage.size,1);
 const next=workshop(x.channel(1));await next.load();assert.equal(next.plan.mine[i],'w');
 assert(await next.settle());next.dispose();
 assert.equal(x.value.mine[i],'w');assert.equal(x.value.house[j],'f');assert.equal(x.storage.size,0);
});
