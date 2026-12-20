import {poolFor,spellingChoices,spellingParts} from './core.js?v=20261009-accounts1';

// The plaza replaces its config and catalog objects on refresh. Hold just the
// current pair, without retaining another class or cloning all rows per render.
export function practicePools(){
 let scope,source;
 const pools=new Map();
 return (mode,config,catalog)=>{
  if(scope!==config||source!==catalog){
   pools.clear();scope=config;source=catalog;
  }
  if(!pools.has(mode))pools.set(mode,poolFor(mode,config,catalog));
  return pools.get(mode);
 };
}

// spellingChoices draws from two independent ordered sets. Keep the first row
// introducing each symbol so even the seeded distractor order stays identical.
const tiles=new WeakMap();
export function tileChoices(question,pool,rng=Math.random){
 if(!tiles.has(pool)){
  const initials=new Set(),finals=new Set(),rows=[];
  for(const row of pool){
   const {initial,final}=spellingParts(row);
   if((initial&&!initials.has(initial))||(final&&!finals.has(final)))rows.push(row);
   initials.add(initial);finals.add(final);
  }
  tiles.set(pool,rows);
 }
 return spellingChoices(question,tiles.get(pool),rng);
}
