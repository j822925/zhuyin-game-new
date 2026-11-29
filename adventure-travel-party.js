import {neighborhoods} from './data/island-neighborhoods.js';
import {zoneById} from './data/adventure-zones.js';

export const PARTY_LIMIT=2;
export function partyIds(ids){
 return Array.isArray(ids)?[...new Set(ids.filter(id=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(neighborhoods,id)))].slice(0,PARTY_LIMIT):[];
}
// A resident goes home when this outing ends. No class-wide or device-wide roster.
export function createTravelParty(){
 let members=[];
 return {
  get members(){return members.slice();},
  has(id){return members.includes(id);},
  invite(id,level,replace){
   const zone=zoneById(id);
   if(!zone||!Number.isInteger(level)||level<zone.level)return 'level';
   if(members.includes(id))return 'already';
   if(members.length<PARTY_LIMIT)members=[...members,id];
   else if(members.includes(replace))members=members.map(member=>member===replace?id:member);
   else return 'full';
   return 'joined';
  },
  leave(){members=[];}
 };
}
// support is the queue of remaining independently answered strikes in this round.
// Omit the field between rounds so older expedition saves work as solo battles.
export function finishPartyStrike(battle,available){
 const queue=battle.support?battle.support.slice(1):partyIds(available);
 const stillHere=queue.filter(id=>available?.includes(id));
 if(!stillHere.length){delete battle.support;return false;}
 battle.support=stillHere;return true;
}
export function reconcilePartyRound(battle,ids,phaseKey='phase'){
 if(!battle?.support)return;
 const remaining=partyIds(battle.support).filter(id=>ids.includes(id));
 if(remaining.length){battle.support=remaining;return;}
 delete battle.support;
 if(battle[phaseKey]==='attack'){battle[phaseKey]='defend';battle.question=null;}
}

// Keep a distance-indexed footprint trail. On corners and stairs a follower visits
// the same ground the leader crossed, even when the camera pans or is zoomed.
const distance=(a,b)=>Math.hypot((b.x-a.x)*1.5,b.y-a.y);
export function createFootTrail(){
 let track=[],sceneKey,poses=[];
 const forward=[[0,1],[1,0],[0,-1],[-1,0]];
 function seed(key,foot,facing,space,walkable){
  sceneKey=key;track=[{...foot,d:0}];poses=[];
  const [fx,fy]=forward[facing]||forward[0];let angle=Math.atan2(-fy,-fx),tip=track[0];
  const step=Math.max(.16,space/8);
  for(let d=step;d<=space*(PARTY_LIMIT+.5);d+=step){
   let next;
   for(const turn of [0,.35,-.35,.7,-.7,1.1,-1.1,1.55,-1.55]){
    const a=angle+turn,p={x:tip.x+Math.cos(a)*step/1.5,y:tip.y+Math.sin(a)*step,d:-d};
    if(walkable(p)&&!track.slice(1).some(n=>distance(n,p)<step*.75)){next=p;angle=a;break;}
   }
   if(!next)break;track.unshift(next);tip=next;
  }
 }
 function sample(d){
  let j=track.length-1;while(j>0&&track[j-1].d>=d)j--;
  const a=track[Math.max(0,j-1)],b=track[j],t=Math.max(0,Math.min(1,(d-a.d)/(b.d-a.d||1)));
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,dx:b.x-a.x,dy:b.y-a.y};
 }
 return {reset(){track=[];poses=[];sceneKey=null;},follow(key,foot,facing,space,members,walkable){
  if(!members.length){if(track.length){track=[];poses=[];}return [];}
  if(!track.length||key!==sceneKey||distance(track.at(-1),foot)>Math.max(2.5,space*2))seed(key,foot,facing,space,walkable);
  let last=track.at(-1),delta=distance(last,foot);
  if(delta>.0001){
   // Remove redundant collinear samples; preserve bends even when moving very slowly.
   const prev=track.at(-2);
   if(prev&&distance(prev,last)<.27){
    const ax=(last.x-prev.x)*1.5,ay=last.y-prev.y,bx=(foot.x-last.x)*1.5,by=foot.y-last.y;
    if(ax*bx+ay*by>0&&Math.abs(ax*by-ay*bx)<.012*distance(prev,last)*delta)track.pop();
   }
   track.push({...foot,d:last.d+delta});last=track.at(-1);
   while(track.length>2&&track[1].d<last.d-Math.max(24,space*3))track.shift();
  }
  const available=last.d-track[0].d,gap=Math.min(space,available/members.length);
  const next=members.map((id,i)=>{
   const p=sample(last.d-gap*(i+1)),old=poses.find(v=>v.id===id);
   const moving=!!old&&distance(old,p)>.0001;
   const dx=moving?p.x-old.x:p.dx,dy=moving?p.y-old.y:p.dy;
   const direction=Math.abs(dx*1.5)>Math.abs(dy)?(dx<0?3:1):Math.abs(dy)>.00001?(dy<0?2:0):(old?.direction??facing);
   return {...p,id,direction,moving,phase:(old?.phase??0)+(moving?distance(old,p)/space:0)};
  });poses=next;return next;
 }};
}
