import {walkingPose} from './adventure-walking-pose.js';
import {setResidentWalkBackground} from './data/walk-assets.js';
import {residentRole,outfitAsset} from './data/island-wardrobe.js';
import {paintResidentCell} from './adventure-island-walk-sheet.js';
import {advanceWalkPhase,groundDistance,walkFrame} from './adventure-animation.js';
import {invitationReply} from './data/island-dialogue-cast.js';
import {renderDialogue} from './adventure-dialogue.js';
import {zoneById} from './data/adventure-zones.js';
import {partyFigure} from './adventure-party-art.js';
import {neighborhoods} from './data/island-neighborhoods.js';
import {communityStreets} from './data/community-streets.js';
import {residentHomeFloors} from './data/resident-home-floors.js';
import {walkingGround,stairPace} from './adventure-roaming-depth.js';
import {markWaypoint} from './adventure-wayfinding.js';

function place(node,[x,y]){
 node.style.left=x+'%';
 node.style.top=y+'%';
 return node;
}

export function doorway(name,coords,action,kind){
 const door=document.createElement('button');
 door.type='button';
 door.className='district-door '+kind;
 door.setAttribute('aria-label',name);
 markWaypoint(door,name.replace(/^進入/,''),kind==='village-return'?'out':'in');
 const caption=document.createElement('small');
 caption.textContent=name;
 door.append(caption);
 door.onclick=action;
 return place(door,coords);
}

function facadeHeight(edge,x){
 const index=edge.findIndex(point=>point[0]>=x);
 if(index<0)return edge.at(-1)[1];
 if(index===0)return edge[0][1];
 const [ax,ay]=edge[index-1],[bx,by]=edge[index];
 return ay+(by-ay)*(x-ax)/(bx-ax);
}
const floorLayer=(index,count)=>Math.floor(82*(index+1)/(count+1));

// Walkers pass behind the painted outline, then emerge at the base of the same building.
export function streetActorLayer(id,x,y){
 const street=communityStreets[id],buildings=street?.buildings;
 if(buildings){
  const index=buildings.findIndex(({facade})=>x>=facade[0][0]-3 && x<=facade.at(-1)[0]+3 && y<facadeHeight(facade,x));
  const band=index<0?buildings.length:index;
  const low=band?floorLayer(band-1,buildings.length):0;
  const high=band===buildings.length?84:floorLayer(band,buildings.length);
  return low+1+Math.round((high-low-2)*y/100);
 }
 const edge=street?.foreground?.facade;
 return edge?(y<facadeHeight(edge,x)?1:48)+Math.round(y*.35):Math.round(y);
}

export function showNeighborhood({id,world,panel,header,nav,layout,home,enter,leave,approach,stop,party,level}){
 const area=neighborhoods[id],street=communityStreets[id];
 const resident=home?.host??area.resident, sprite=home?.sprite??area.sprite;
 const costume=residentRole(sprite);
 const lines=home?[home.line]:area.lines;
 const terrain=home?'home':'community';
 const room=residentHomeFloors[home?.art],site=home?.art??id;
 const patrol=room?room.patrol:street.patrol;
 let x=patrol[0][0],y=patrol[0][1],next=1,sign=1,waiting=0,paused=false,phase=0;
 header.replaceChildren(Object.assign(document.createElement('strong'),{textContent:home?.name??area.name}));
 nav.replaceChildren();
 const exit=room?()=>{if(panel.hidden)approach(room.door,0,leave);}:leave;
 const returnDoor=doorway(room?area.name:zoneById(id).name,room?.door??layout.return,exit,'village-return');
 world.append(returnDoor);
 if(!home){
  const buildings=street.buildings??(street.foreground?[street.foreground]:[]);
  buildings.forEach(({outline},index)=>{
   const foreground=document.createElement('div');foreground.className='street-foreground';
   foreground.setAttribute('aria-hidden','true');foreground.style.clipPath=outline;
   if(street.buildings)foreground.style.zIndex=floorLayer(index,buildings.length);
   world.append(foreground);
  });
 }
 if(!home && id==='whale'){
  const ladder=document.createElement('div');ladder.className='whale-rope-ladder';
  ladder.setAttribute('aria-hidden','true');world.prepend(ladder);
 }
 if(!home && id==='bud'){
  const crossing=new Image();crossing.alt='';crossing.src='assets/resident-homes/orchard-crossing.webp';
  Object.assign(crossing.style,{position:'absolute',left:'32%',top:'87.5%',width:'16%',height:'12%',pointerEvents:'none'});world.prepend(crossing);
 }
 if(!home)for(const house of street.homes){
  const door=doorway('進入'+house.name,house.foot,()=>{
   if(!panel.hidden)return;
   approach(house.foot,0,()=>enter(house));
  },'resident-home-door');
  const badge=door.firstElementChild;
  badge.textContent='🚪';badge.title=house.name;
  door.style.cssText+=';width:clamp(32px,4vw,56px);height:clamp(30px,5vh,55px);z-index:94';
  world.append(door);
 }
 const actor=document.createElement('button');
 actor.type='button';actor.className='district-resident';actor.ariaLabel='和'+resident+'說話';
 const figure=document.createElement('span');
 Object.assign(figure.style,{display:'block',height:'100%',aspectRatio:'120 / 144',backgroundSize:'500% 300%',backgroundRepeat:'no-repeat',position:'relative',pointerEvents:'none'});
 setResidentWalkBackground(figure,costume?outfitAsset(costume.id,'resident'):'assets/resident-homes/walk-'+sprite+'.webp');
 const shadow=document.createElement('span');
 Object.assign(shadow.style,{position:'absolute',width:'43%',height:'7%',bottom:'-2%',borderRadius:'50%',background:'#403b4638',pointerEvents:'none'});
 const name=document.createElement('small');name.textContent='💬 '+resident;
 actor.append(shadow,figure,name);world.append(actor);panel.hidden=true;
 function paint(row,col,mirror,dx=0,dy=0,reduced=false){
  const rawGround=walkingGround(terrain,site,x,y,!!(dx||dy),dx,dy);
  const ground=walkingPose(figure,rawGround,x,y,phase,!!col,reduced,performance.now());
  place(actor,[ground.x,ground.y]);actor.style.zIndex=String(home?Math.round(ground.y):streetActorLayer(id,x,y));
  actor.dataset.footX=x.toFixed(2);actor.dataset.footY=y.toFixed(2);
  // The walking atlas fits a 138px figure in a 144px frame.
  actor.style.height=ground.height*144/138+'%';
  if(col)col=walkFrame(true,ground.posePhase??(ground.stride===undefined?phase:ground.stride*Math.PI),costume?8:4);
  if(ground.onLadder){row=2;mirror=false;}
  if(costume){paintResidentCell(figure,mirror?3:row,col?col-1:undefined);return;}
  figure.style.backgroundPosition=(col*25)+'% '+(row*50)+'%';
  figure.style.transform=mirror?'scaleX(-1)':'none';
 }
 let row=0,mirror=false;
 const canInvite=!!party&&!home;
 const away=()=>canInvite&&party.has(id);
 function goOn(){
  stop();panel.hidden=true;panel.replaceChildren();paused=false;waiting=.5;actor.hidden=away();
  (actor.hidden?returnDoor:actor).focus({preventScroll:true});
 }
 function talkButton(label,action){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;return b;
 }
 function invitation(replace){
  stop();paused=true;panel.replaceChildren();panel.hidden=false;
  const outcome=party.invite(id,level(),replace),required=zoneById(id).level;
  const actions=[];
  if(outcome==='joined'||outcome==='already')actor.hidden=true;
  const answer=invitationReply(outcome,required);
  if(outcome==='full')for(const member of party.members){
   const swap=talkButton('和'+neighborhoods[member].resident+'換班',()=>invitation(member));
   swap.prepend(partyFigure(member));swap.classList.add('party-swap');actions.push(swap);
  }
  actions.push(talkButton(outcome==='full'?'保留原隊伍':'繼續逛逛',goOn));
  renderDialogue(panel,{name:resident,text:answer,actions,speakerName:resident});
 }
 actor.hidden=away();
 function tell(index){
  stop();paused=true;paint(row,0,mirror);
  const final=index===lines.length-1,actions=[];
  const harbor=globalThis.IslandHarbor;
  if(harbor?.canVisit(id))actions.push(talkButton('📜 居民委託',e=>harbor.request(id,e.currentTarget,{resident,sprite,homeArt:home?.art})));
  if(canInvite)actions.push(talkButton('🤝 邀請同行',()=>invitation()));
  actions.push(talkButton(final?'繼續逛逛':'再聊一句',()=>final?goOn():tell(index+1)));
  renderDialogue(panel,{name:resident+(home?'':' · '+area.work),text:lines[index],actions,speakerName:resident});
 }
 actor.onclick=()=>{
  if(!panel.hidden)return;
  paused=approach([x,y],2.7,player=>{
   row=home?1:0;mirror=!!home&&player.x<x;tell(0);
  },()=>{paused=false;});
 };
 paint(0,0,false);
 return (dt,reduced)=>{
  if(actor.hidden)return;
  if(paused||!panel.hidden||waiting>0){waiting=Math.max(0,waiting-dt);paint(row,0,mirror,0,0,reduced);return;}
  const [gx,gy]=patrol[next],dx=gx-x,dy=gy-y,d=groundDistance(dx,dy);
  const speed=home?2.3:3.5;
  const pace=d?stairPace(terrain,id,x,y,dx/d*speed,dy/d*speed):1;
  const step=Math.min(dt*speed*pace,d);
  if(d){x+=dx*step/d;y+=dy*step/d;row=Math.abs(dx)*1.5>Math.abs(dy)?1:dy>0?0:2;mirror=row===1&&dx<0;}
  // Residents strolling on their own take shorter, slower steps than an adventuring party.
  phase=advanceWalkPhase(phase,step,home?2.6:4);
  paint(row,walkFrame(!reduced&&step>0,phase,costume?8:4),mirror,dx,dy,reduced);
  if(step>=d){if(next===patrol.length-1||next===0){sign=-sign;waiting=1.4;}next+=sign;}
 };
}
