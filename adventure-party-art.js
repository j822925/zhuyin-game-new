import {walkingPose} from './adventure-walking-pose.js';
import {residentWalkImage,setResidentWalkBackground} from './data/walk-assets.js';
import {residentRole,outfitAsset} from './data/island-wardrobe.js';
import {paintResidentCell,drawIslandSheet} from './adventure-island-walk-sheet.js';
import {walkFrame} from './adventure-animation.js';
import {partyGoodbye} from './data/island-dialogue-cast.js';
import {dialogueButton,renderDialogue,openDialogueDock} from './adventure-dialogue.js';
import {neighborhoods} from './data/island-neighborhoods.js';
import {walkingGround,roamingHeight} from './adventure-roaming-depth.js';

const imageFor=id=>outfitAsset(residentRole(neighborhoods[id].sprite).id,'resident');
const images=new Map();
function atlas(id){
 if(!images.has(id)){images.set(id,residentWalkImage(imageFor(id)));}
 return images.get(id);
}
export function partyWalkFrame(p,reduced,ground){
 const dir=ground?.onLadder?2:p.direction;
 const phase=ground?.posePhase??(ground?.stride===undefined?p.phase:ground.stride*Math.PI);
 return {row:dir,flip:false,col:walkFrame(!reduced&&p.moving,phase,8)};
}
export function partyFigure(id,side=false){
 const e=document.createElement('span');e.className='party-figure';e.dataset.ally=id;e.setAttribute('role','img');e.ariaLabel=neighborhoods[id].resident;
 const body=document.createElement('span');setResidentWalkBackground(body,imageFor(id));e.append(body);
 paint(body,{row:side?1:0,col:0,flip:side});return e;
}
function paint(e,{row,col,flip}){
 paintResidentCell(e,flip?3:row,col?col-1:1);
}
export function fieldFollowers(world,poses,terrain,id,reduced,layer,now=performance.now()){
 const nodes=Array.from(world.querySelectorAll(':scope > .party-follower'));
 for(const node of nodes)if(!poses.some(p=>p.id===node.dataset.ally))node.remove();
 for(const p of poses){
  let n=nodes.find(el=>el.dataset.ally===p.id);
  if(!n){n=partyFigure(p.id);n.classList.add('party-follower');world.append(n);}
  const ground=walkingGround(terrain,id,p.x,p.y,p.moving,p.dx,p.dy);
  const g=walkingPose(n,ground,p.x,p.y,p.phase,p.moving,reduced,now);
  Object.assign(n.style,{left:g.x+'%',top:g.y+'%',height:g.height*144/138+'%',zIndex:String(layer(p.x,p.y))});
  paint(n.firstChild,partyWalkFrame(p,reduced,g));
 }
}
export function drawPartyMember(c,id,x,y,height,frame={row:0,col:0,flip:false}){
 const im=atlas(id);if(!im.complete||!im.naturalWidth)return;
 drawIslandSheet(c,im,{x,y,height,direction:frame.flip?3:frame.row,frame:frame.col?frame.col-1:1,shadow:false});
}
export function mapFollowers(c,things,scene,size,walkable,now=performance.now()){
 const party=scene.travelParty,ids=party?.members;if(!ids?.length)return;
 const hero=scene.player,foot={x:hero.x*100/size.width,y:hero.y*100/size.height};
 const space=roamingHeight('island',null,foot.y)*.83;
 const poses=scene.partyTrail.follow('island',foot,hero.direction,space,ids,p=>walkable(p.x*size.width/100,p.y*size.height/100));
 for(const p of poses){
  const ground=walkingGround('island',null,p.x,p.y,p.moving,p.dx,p.dy);
  const g=walkingPose(scene.partyTrail,ground,p.x,p.y,p.phase,p.moving,scene.reduced.matches,now,p.id);
  const x=g.x*size.width/100,y=g.y*size.height/100,h=g.height*size.height/100*144/138;
  const frame=partyWalkFrame(p,scene.reduced.matches,g);
  things.push({y,draw:()=>drawPartyMember(c,p.id,x,y,h,frame)});
 }
}
export function fitPartyFighters(field,hero,cardTop,cardLeft,cardRight,hudBottom){
 const figures=[...field.querySelectorAll(':scope > .party-fighter')];
 if(!figures.length)return;
 const width=field.clientWidth;
 const above=hero.y<=cardTop;
 const xMin=above?width*.45:hero.x>cardRight?cardRight+4:Math.max(2,hero.x-hero.width*.61);
 const xMax=above||hero.x>cardRight?width-5:cardLeft-4;
 const h=Math.max(18,Math.min(hero.height*.51,(xMax-xMin)*.48,(hero.y-hudBottom)*.57));
 figures.forEach((n,i)=>{
  const wanted=hero.x+(i===0?.48:-.46)*hero.width;
  n.style.left=Math.max(xMin+h*.43,Math.min(xMax-h*.43,wanted))+'px';
  n.style.top=Math.max(hudBottom+h,hero.y-hero.height*(i===0?.46:.58))+'px';n.style.height=h+'px';
 });
}
export function farewellParty(ids){
 if(!ids.length)return Promise.resolve();
 return new Promise(resolve=>{
  const dock=openDialogueDock('隊友道別',()=>dock.close(),'party-farewell');
  const faces=document.createElement('div');faces.className='speech-portrait party-faces';faces.append(...ids.map(id=>partyFigure(id)));
  dock.addEventListener('close',resolve,{once:true});
  renderDialogue(dock,{name:ids.map(id=>neighborhoods[id].resident).join('、'),text:partyGoodbye,speakerName:neighborhoods[ids[0]].resident,
   portrait:faces,actions:[dialogueButton('👋 下次見',()=>dock.close())]});
 });
}
