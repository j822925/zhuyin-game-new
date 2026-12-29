import {point,coord,valid,terrain,canBuild,walkable,steps,distance,MARKS,ENTRY,PLANE,SIDE} from './harbor-fields.js';

// The first row is always free; the second uses ore or wood, never a wallet.
export const kit=[
 ['p','奶油磚','#ffefbf'],['r','紅瓦','#f08456'],['d','小木門','#ad693a'],['w','花窗','#8ce4eb'],['b','藍瓦','#74a5df'],['f','花圃','#e994a2'],
 ['l','杉木','#d79352','log'],['s','石磚','#99aabe','stone'],['c','紅銅','#ec8951','cu'],['j','翠玉','#64d59e','jade'],['g','星晶','#b28bea','gem'],['a','金燈','#ffd657','gold']
].map(([key,name,color,ore])=>({key,name,color,ore}));
export const blocks=Object.fromEntries(kit.map(f=>[f.key,f]));
export const ores={log:['杉木','l',6],stone:['岩石','s',6],wall:['岩壁','s',5],cu:['紅銅','c',5],jade:['翠玉','j',4],gem:['星晶','g',4],gold:['金礦','a',3]};
export const layers=7,maxPerPerson=320,maxAll=3072,renew=1000*75;
export const emptyWorld=()=>({cells:{},dug:{},rev:0});
export const emptyPack=()=>({bag:{},marks:0,amount:0,flag:null,medals:{}});
export const validStack=s=>typeof s==='string'&&s.length<=layers&&[...s].every((k,i)=>blocks[k]&&(!['a','f'].includes(k)||i===s.length-1));
export const activeNode=(t,dug,now)=>t?.node&&!(dug[t.i]===1||dug[t.i]>now)?t.node:null;
export const afterStep=(cell,pack)=>MARKS.reduce((flags,m)=>distance(cell,m.i)<=2?flags|1<<m.n:flags,pack.marks);
export const stepsTo=(from,to)=>Math.max(Math.abs(from%SIDE-to%SIDE),Math.abs(Math.floor(from/SIDE)-Math.floor(to/SIDE)));
// A short path keeps one tap and one network message together. A capped
// search also limits work when somebody taps an enclosed building.
export function route(from,to,w,reach=0,budget=32,now=Date.now()){
 if(!valid(from)||!valid(to)||distance(from,to)>budget+reach)return null;
 if(distance(from,to)<=reach)return [];
 const front=[from],score=new Map([[from,0]]),via=new Map(),visited=new Set();
 const rank=i=>score.get(i)+stepsTo(i,to)*1.09;
 while(front.length&&visited.size<550){
  let top=0,r=rank(front[0]);
  for(let j=1;j<front.length;j++){
   const x=rank(front[j]);if(x<r){r=x;top=j;}
  }
  const at=front[top];
  front[top]=front[front.length-1];front.pop();
  if(distance(at,to)<=reach){
   const list=[];for(let j=at;j!==from;j=via.get(j))list.push(j);
   return list.reverse();
  }
  const d=score.get(at);
  visited.add(at);if(d>=budget)continue;
  const [x,y,z]=coord(at);
  const ok=q=>walkable(terrain(q),w.cells,w.dug,now);
  for(const [u,v] of steps){
   const next=point(x+u,y+v,z);
   if(next<0||visited.has(next)||(score.get(next)??Infinity)<=d+1)continue;
   if(!ok(next)||u&&v&&!ok(point(x+u,y,z))&&!ok(point(x,y+v,z)))continue;
   if(!score.has(next))front.push(next);
   score.set(next,d+1);via.set(next,at);
  }
 }
 return null;
}
export const walkTo=(w,from,toward,reach=0)=>route(from,toward,w,reach);
export function nearby(from,predicate,radius=10){
 const [x,y,z]=coord(from);
 for(let r=0;r<=radius;r++)for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){
  if(Math.max(Math.abs(u),Math.abs(v))!==r)continue;
  const i=point(x+u,y+v,z);
  if(valid(i)&&predicate(i))return i;
 }
 return -1;
}
export function landing(w,occupied,center=ENTRY){
 const ok=i=>walkable(terrain(i),w.cells,w.dug)&&!occupied.has(i)&&!w.cells[i];
 const p=nearby(center,ok,6);
 return p>=0?p:walkable(terrain(center),w.cells,w.dug)?center:ENTRY;
}
export function checkpoint(m,w,occupied,pack){
 if(m==='start')return landing(w,occupied);
 if(m==='flag'&&valid(pack.flag))return landing(w,occupied,pack.flag);
 const mark=MARKS.find(v=>v.key===m);
 if(!mark)return -1;
 return landing(w,occupied,mark.stand);
}
// Return a patch, applied only after the room's atomic write succeeds.
export function planAction(world,pack,me,cell,m,occupied,now){
 const {cells,dug}=world,i=m.i,t=terrain(i);
 if(!t||!valid(cell)||distance(cell,i)>2)return {error:'far'};
 const next={...pack,bag:{...pack.bag}};
 if(m.kind==='mine'){
  const node=activeNode(t,dug,now);
  if(!node||cells[i])return {error:'gone'};
  const [,k,n]=ores[node];
  if((next.bag[k]||0)+n>999)return {error:'pouch'};
  next.bag[k]=(next.bag[k]||0)+n;
  // A cut through solid rock remains a passage. Stand-alone deposits replenish.
  return {next,delta:{i,node,until:t.wall?1:now+renew}};
 }
 if(!canBuild(t,dug))return {error:'path'};
 const before=cells[i]?.[0]||'';
 if(m.before!==before)return {error:'changed'};
 if(cells[i]&&cells[i][1]!==me)return {error:'owned'};
 const remove=m.kind==='take';
 if(m.kind!=='put'&&!remove)return {error:'tool'};
 const material=remove?before.at(-1):m.material;
 if(typeof material!=='string'||material.length!==1||!Object.hasOwn(blocks,material))return {error:'tool'};
 const after=remove?before.slice(0,-1):before+material;
 if(!validStack(after))return {error:after.length>layers?'height':'top'};
 if(!remove){
  if(i===cell||occupied.has(i))return {error:'occupied'};
  if(!before&&(pack.amount>=maxPerPerson||Object.keys(cells).length>=maxAll))return {error:'full'};
  if(blocks[material].ore&&!pack.bag[material])return {error:'need'};
 }
 if(blocks[material].ore)next.bag[material]=Math.min(999,(next.bag[material]||0)+(remove?1:-1));
 if(!before){next.amount++;if(next.flag==null)next.flag=i;}
 if(!after){
  next.amount=Math.max(0,next.amount-1);
  if(next.flag===i)next.flag=Number(Object.keys(cells).find(k=>+k!==i&&cells[k][1]===me)??-1);
  if(next.flag===-1)next.flag=null;
 }
 return {next,delta:{i,stack:after,owner:me}};
}
export function applyDelta(world,delta){
 const {i,node,until,stack,owner}=delta;
 if(node)world.dug[i]=until;
 else if(stack)world.cells[i]=[stack,owner];
 else delete world.cells[i];
 world.rev++;
}
export function tidyDug(dug,now){
 for(const [i,t] of Object.entries(dug))if(t!==1&&t<=now)delete dug[i];
}
// At most 256 columns in each durable sector. No huge serialized map write.
export function sector(i){
 const [x,y,z]=coord(i);
 return (x>>4)+12*(y>>4)+144*z;
}
export const isBelow=i=>i>=PLANE;
