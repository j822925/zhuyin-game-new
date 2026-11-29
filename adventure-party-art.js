import {neighborhoods} from './data/island-neighborhoods.js';
import {walkingGround,roamingHeight} from './adventure-roaming-depth.js';

const imageFor=id=>'assets/resident-homes/walk-'+neighborhoods[id].sprite+'.webp';
const images=new Map();
function atlas(id){
 if(!images.has(id)){const image=new Image();image.src=imageFor(id);images.set(id,image);}
 return images.get(id);
}
function cell(p,reduced,ground){
 const dir=ground?.onLadder?2:p.direction;
 return {row:dir===2?2:dir===0?0:1,flip:dir===3,col:reduced||!p.moving?0:1+(ground?.stride!==undefined?Math.floor(ground.stride*2):Math.floor(p.phase*7))%4};
}
export function partyFigure(id,side=false){
 const e=document.createElement('span');e.className='party-figure';e.dataset.ally=id;e.setAttribute('role','img');e.ariaLabel=neighborhoods[id].resident;
 const body=document.createElement('span');body.style.backgroundImage='url("'+imageFor(id)+'")';e.append(body);
 paint(body,{row:side?1:0,col:0,flip:side});return e;
}
function paint(e,{row,col,flip}){
 e.style.backgroundPosition=(col*25)+'% '+(row*50)+'%';e.style.transform=flip?'scaleX(-1)':'none';
}
export function fieldFollowers(world,poses,terrain,id,reduced,layer){
 const nodes=Array.from(world.querySelectorAll(':scope > .party-follower'));
 for(const node of nodes)if(!poses.some(p=>p.id===node.dataset.ally))node.remove();
 for(const p of poses){
  let n=nodes.find(el=>el.dataset.ally===p.id);
  if(!n){n=partyFigure(p.id);n.classList.add('party-follower');world.append(n);}
  const g=walkingGround(terrain,id,p.x,p.y,p.moving,p.dx,p.dy);
  Object.assign(n.style,{left:g.x+'%',top:g.y+'%',height:g.height*144/138+'%',zIndex:String(layer(p.x,p.y))});
  paint(n.firstChild,cell(p,reduced,g));
 }
}
export function drawPartyMember(c,id,x,y,height,frame={row:0,col:0,flip:false}){
 const im=atlas(id);if(!im.complete||!im.naturalWidth)return;
 const sw=im.naturalWidth/5,sh=im.naturalHeight/3,w=height*sw/sh;
 c.save();c.translate(x,y);if(frame.flip)c.scale(-1,1);
 c.drawImage(im,frame.col*sw,frame.row*sh,sw,sh,-w/2,-height,w,height);c.restore();
}
export function mapFollowers(c,things,scene,size,walkable){
 const party=scene.travelParty,ids=party?.members;if(!ids?.length)return;
 const hero=scene.player,foot={x:hero.x*100/size.width,y:hero.y*100/size.height};
 const space=roamingHeight('island',null,foot.y)*.83;
 const poses=scene.partyTrail.follow('island',foot,hero.direction,space,ids,p=>walkable(p.x*size.width/100,p.y*size.height/100));
 for(const p of poses){
  const g=walkingGround('island',null,p.x,p.y,p.moving,p.dx,p.dy);
  const x=g.x*size.width/100,y=g.y*size.height/100,h=g.height*size.height/100*144/138;
  const frame=cell(p,scene.reduced.matches,g);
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
  const dialog=document.createElement('dialog');dialog.className='party-farewell';dialog.setAttribute('aria-label','隊友道別');
  const faces=document.createElement('div');faces.className='party-faces';faces.append(...ids.map(id=>partyFigure(id)));
  const names=document.createElement('strong');names.textContent=ids.map(id=>neighborhoods[id].resident).join('、');
  const line=document.createElement('p');line.dataset.forestDialogue='';line.textContent='啊，這麼晚了！我也該回家了。下次出發，記得來找我喔！';
  const bye=document.createElement('button');bye.type='button';bye.textContent='👋 下次見';bye.onclick=()=>dialog.close();
  dialog.append(faces,names,line,bye);document.body.append(dialog);
  dialog.addEventListener('close',()=>{dialog.remove();resolve();},{once:true});dialog.showModal();bye.focus();
 });
}
