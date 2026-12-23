import {cycle,digital,words} from './clock-face.js?v=20261223-clock1';
export const levels=[
 {title:'整點和半點',example:'5:00、5:30',face:330,step:30,icon:'269d92a095f3e923'},
 {title:'一刻和三刻',example:'5:15、5:45',face:315,step:30,offset:15,icon:'558ed056b67f20a5'},
 {title:'五分五分數',example:'5:10、5:35',face:310,step:5,icon:'9000ef003fdf7d97'},
 {title:'一分一分數',example:'5:08、5:42',face:308,step:1,icon:'c04e012d62f20dfd'},
 {title:'再過幾分鐘',example:'5:50 ＋ 15 分',face:350,step:5,icon:'7ed70a4eb5644ef1'}
];
export const portrait=level=>'assets/performance-v1/'+levels[level].icon+'.webp?v=cozy-final';
export const label=(t,isDigital)=>isDigital?digital(t):words(t).replace(/整$/,'');
function shuffled(list,rng){
 const copy=[...list];
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(rng()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];
 }
 return copy;
}
export function makeRound(level,rng=Math.random){
 const {step,offset=0}=levels[level];
 const hours=shuffled(Array.from({length:12},(_,i)=>i),rng);
 const mins=level<2?shuffled([0,30,0,30,0,30,0,30,0,30],rng):
  shuffled(Array.from({length:60/step},(_,i)=>i*step).filter(m=>level===4||m%(level===2?15:5)!==0),rng);
 const durations=shuffled([5,10,15,20,25,30,35,40,45,60],rng);
 const used=new Set(),digitalFirst=rng()<.5;
 return hours.slice(0,10).map((h,i)=>{
  let start=h*60+mins[i%mins.length]+offset;
  const add=level===4?durations[i]:0;
  if(level===4){
   // Alternate examples within one hour and across the next hour.
   const possible=shuffled(Array.from({length:12},(_,k)=>k*5),rng);
   const choices=possible.filter(v=>((v+add>=60)===!!(i%2)||add===60)&&!used.has(cycle(h*60+v+add)));
   start=h*60+(choices[0]??possible.find(v=>!used.has(cycle(h*60+v+add))));
  }
  const answer=cycle(start+add);used.add(answer);
  const isDigital=i%2===0?digitalFirst:!digitalFirst;
  const otherHalf=cycle(answer+(answer%60<30?30:-30));
  const near=cycle(answer+(answer%60+step>=60?-step:step));
  const hour=cycle(answer+(rng()<.5?-60:60));
  const candidates=level<2?[otherHalf,hour,cycle(hour+otherHalf-answer)]:
   [hour,near,level===4?start:cycle(answer+step),otherHalf,cycle(answer-step),cycle(hour+step)];
  const choices=[...new Set([answer,...candidates])].slice(0,4);
  return {start,add,answer,isDigital,options:shuffled(choices,rng)};
 });
}
// Use the same shuffle in the browser and the reward verifier.
export function roundFromId(level,id){
 let seed=Number.parseInt(id.slice(0,8),16);
 return makeRound(level,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
}
export function perfectRound(level,id,answers){
 if(!Number.isInteger(level)||!levels[level]||typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id))return false;
 return Array.isArray(answers)&&answers.length===10&&roundFromId(level,id).every((q,i)=>answers[i]===q.answer);
}
