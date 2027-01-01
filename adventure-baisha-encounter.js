// The three lower bits are the three individual creatures. The fourth
// records victory in this round. The same ledger controls both rewards and respawns.
import {postRoute} from './data/baisha-mail-story.js';
import {shoreEnemies} from './data/baisha-enemies.js';
import {playerStats} from './adventure-hero-stats.js';
import {finishPartyStrike,partyIds,reconcilePartyRound} from './adventure-travel-party.js';
import {beginChallenge} from './adventure-chapter-model.js';

export const bossBit=8;
export const summons={
 fog:[0,1,3],bud:[0,4,1],sand:[2,5,4],stone:[1,0,2],sail:[3,2,5],
 shell:[4,2,0],whale:[5,3,4],watch:[1,3,5],port:[2,1,3],deep:[5,4,2]
};
export function reward(id,boss,wins=0){
 const n=postRoute.indexOf(id);
 if(n<0)throw new RangeError('Unknown encounter');
 if(!boss)return {xp:60+n*5,stars:5};
 const divisor=2**Math.min(10,wins);
 return {xp:Math.max(120,Math.floor((500+n*50)/divisor)),
         stars:Math.max(9,Math.floor((100+n*50)/divisor))};
}
export function restorePrizes(raw,max=15){
 const prizes={};
 for(const id of postRoute){
  const value=raw?.[id];
  if(Number.isSafeInteger(value)&&value>0&&value<=max)prizes[id]=value;
 }
 return prizes;
}
// A repeat uses the ordinary challenge rules with a separate copy of the
// quest flags. Never roll a delivered object back to an undelivered one.
export function challengeView(c,id,repeat){
 if(!repeat)return c;
 return {...c,phase:id==='fog'?'star':'clear',stars:3,quests:{...c.quests,[id]:'active'},seals:{...c.seals}};
}
export const inWave=b=>!!b?.wave?.some(hp=>hp>0);
export const waveHP=id=>90+postRoute.indexOf(id)*6;
export const waveCount=b=>b.wave.filter(hp=>hp>0).length;

export function startEncounter(state,c,id){
 // Older saves in the middle of a boss fight continue exactly there.
 if(c.battle)return c.battle.id===id;
 if(c.report||c.pending)return false;
 const repeat=!!c.seals?.[id],duel=challengeView(c,id,repeat);
 if(!beginChallenge(state,duel,id))return false;
 if(repeat){
  c.battle=duel.battle;c.battle.rematch=true;
  // Only a completed round refreshes the wave. A loss leaves it intact.
  if(c.prizes?.[id]&bossBit)delete c.prizes[id];
 }
 if(!summons[id])return true;
 const b=c.battle,stage=postRoute.indexOf(id),spec=shoreEnemies[id];
 const damage=Math.max(1,playerStats(state.expedition.level).attack-spec.defense);
 b.maxBoss=b.hp=Math.max(spec.hp,damage*(10+Math.floor(stage/2)));
 const cleared=c.prizes?.[id]||0;
 b.wave=[1,2,4].map(bit=>cleared&bit?0:waveHP(id));
 b.counter=0;
 return true;
}
export function restoreEncounter(b,raw,prizes){
 if(!summons[b.id]||raw.wave?.length!==3||!Array.isArray(raw.wave))return;
 const cap=Math.max(shoreEnemies[b.id].hp,(playerStats(100).attack-shoreEnemies[b.id].defense)*(10+Math.floor(postRoute.indexOf(b.id)/2)));
 b.maxBoss=Number.isSafeInteger(raw.maxBoss)?Math.max(shoreEnemies[b.id].hp,Math.min(cap,raw.maxBoss)):shoreEnemies[b.id].hp;
 if(raw.hp<=b.maxBoss)b.hp=raw.hp;
 b.wave=raw.wave.map((hp,i)=>prizes?.[b.id]&(1<<i)?0:Number.isSafeInteger(hp)&&hp>0?Math.min(hp,waveHP(b.id)):waveHP(b.id));
 b.counter=Number.isInteger(raw.counter)&&b.wave[raw.counter]>0?raw.counter:0;
}
// Each actual party member takes one turn. Each surviving creature counters
// once. With no companions the hero must defend against all three in person.
export function waveSlot(b,members){
 if(b.turn==='defend')return b.wave[b.counter]>0?b.counter:b.wave.findIndex(hp=>hp>0);
 const slot=b.support?.length?members.indexOf(b.support[0])+1:0;
 for(let n=0;n<3;n++)if(b.wave[(slot+n)%3]>0)return (slot+n)%3;
 return -1;
}
export function answerWave(state,c,correct,available){
 const b=c.battle;
 if(!inWave(b)||!b.question)return null;
 const ids=partyIds(available);
 reconcilePartyRound(b,ids,'turn');
 if(!b.question)return null;
 const slot=waveSlot(b,ids),stats=playerStats(state.expedition.level);
 b.question=null;
 if(b.turn==='attack'){
  if(correct)b.wave[slot]=Math.max(0,b.wave[slot]-Math.max(1,stats.attack-12-Math.floor(postRoute.indexOf(b.id)/2)));
  if(!inWave(b)){
   delete b.support;b.turn='attack';b.counter=0;
   return 'boss';
  }
  if(!finishPartyStrike(b,ids)){b.turn='defend';b.counter=b.wave.findIndex(hp=>hp>0);}
  return !b.wave[slot]?'down':correct?'hit':'miss';
 }
 const power=Math.max(12,56+postRoute.indexOf(b.id)*2-stats.defense);
 b.heroHP-=correct?Math.ceil(power/8):power;
 if(b.heroHP<=0){c.battle=null;return 'lost';}
 const next=b.wave.findIndex((hp,i)=>i>slot&&hp>0);
 if(next<0){b.turn='attack';b.counter=0;}else b.counter=next;
 return correct?'hit':'miss';
}
