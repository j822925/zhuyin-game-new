import {heroDetailEnabled} from './adventure-hero-detail.js';
import {prepareCastDrawing} from './adventure-candidate-cast-art.js';
import {equippedOutfit} from './adventure-model.js';
import {drawTide,focusDragon} from './adventure-baisha-dragon.js';
import {hoofShadow} from './adventure-baisha-stage.js';

// All four actors share stage coordinates, so a ray can travel from the mirror
// surface to the defender even on a rotated tablet. HTML anchors own the layout.
export function mountChapterCast(body, portrait, heroNode, opponent, state, entrance=false, active=null) {
 const canvas=document.createElement('canvas');
 canvas.dataset.chapterCast='';canvas.ariaHidden='true';
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;';
 body.style.position='relative';body.style.isolation='isolate';
 if(opponent.actor)body.dataset.plaza=opponent.actor;
 const article=body.querySelector('article');
 article.style.position='relative';article.style.zIndex='2';
 body.append(canvas);
 const ctx=canvas.getContext('2d'), reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const actor=(node,spec)=>({node,spec,action:'idle',since:0,target:null,painter:null,anchor:null,hitUntil:0});
 const boss=actor(portrait,opponent.actor?{kind:'plaza',id:opponent.actor}:{kind:'shore',id:opponent.id});
 const mobs=Array.from(body.querySelectorAll('.bs-wave-mob'),node=>actor(node,{kind:'mob',id:Number(node.dataset.mob)}));
 const foe=mobs.find(p=>p.node.dataset.slot===body.dataset.target)||boss;
 const enemies=mobs.length?mobs:[boss];
 const arriving=mobs.length&&!portrait.hidden;
 const hero=actor(heroNode,{kind:'hero',id:state.companions.active,outfit:equippedOutfit(state)});
 const allies=Array.from(body.querySelectorAll('.party-chapter-line [data-ally]'),node=>actor(node,{kind:'ally',id:node.dataset.ally}));
 const party=[hero,...allies],front=allies.find(p=>p.spec.id===active)||hero;
 const reserves=party.filter(p=>p!==front),actors=[...enemies,...party];
 if(arriving)actors.push(boss);
 const paintOrder=[...(arriving?[boss]:[]),...enemies.filter(p=>p!==foe),foe,...reserves,front];
 const dense=heroDetailEnabled(hero.spec);
 const dragon=foe.spec.kind==='shore'&&foe.spec.id==='deep';
 let arrivalTime=null,shot=null;
 let dead=false,raf=0,last=-Infinity,ratio=1;
 function measure(){
  if(dead)return;
  const stage=canvas.getBoundingClientRect();
  if(!stage.width||!stage.height)return;
  ratio=Math.min(devicePixelRatio||1,dense?2:1.75,(dense?2304:1680)/Math.max(stage.width,stage.height));
  const w=Math.round(stage.width*ratio),h=Math.round(stage.height*ratio);
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;if(dense)ctx.imageSmoothingQuality="high";}
  for(const p of actors){
   const rect=p.node.getBoundingClientRect();
   const height=Math.min(rect.height*(p===front?(p===hero?.77:.87):.94),rect.width*1.35,stage.height*.75);
   if(!height){p.anchor=null;continue;}
   const y=rect.bottom-stage.top;
   p.anchor={x:rect.left-stage.left+rect.width*.5,y:Math.max(height,Math.min(stage.height,y)),height};
  }
 }
 function paint(now){
  if(dead)return;
  if(!document.hidden&&now-last>=1000/(reduced.matches?10:24)){
   last=now;ctx.setTransform(ratio,0,0,ratio,0,0);
   ctx.clearRect(0,0,canvas.width/ratio,canvas.height/ratio);
   if(shot&&!reduced.matches)focusDragon(actors,canvas.width/ratio,canvas.height/ratio,now-shot.start,shot.end-now);
   for(const p of paintOrder){
    if(!p.painter||!p.anchor||p.node.hidden)continue;
     if(mobs.length&&body.hasAttribute('data-summoning')&&p.spec.kind==='mob')continue;
    const other=p.target||(party.includes(p)?foe:front);
    const dest=other.focus||other.anchor;
    const target=dest&&{x:dest.x,y:dest.y-dest.height*.53};
    ctx.save();
    try{
     if(p.hitUntil>now)ctx.filter='brightness(1.3)';
     const frame={action:p.action,elapsed:Math.max(0,now-p.since),clock:now,reduced:reduced.matches,anchor:p.focus||p.anchor,target};
     if(p===boss&&opponent.actor==='mist-stag')hoofShadow(ctx,frame.anchor);
     if(dragon&&p===foe){
      arrivalTime??=now;
      const progress=entrance&&!frame.reduced?Math.min(1,(now-arrivalTime)/1550):1;
      drawTide(ctx,frame,progress);
     }
     p.painter.draw(ctx,frame);
     if(p.node.dataset.castReady!=='true'){p.node.style.opacity='0';p.node.dataset.castReady='true';}
    }catch{p.painter=null;p.node.style.opacity='';delete p.node.dataset.castReady;}
    finally{ctx.restore();}
   }
  }
  raf=requestAnimationFrame(paint);
 }
 const observer=new ResizeObserver(measure);
 for(const node of [body,article,...actors.map(p=>p.node)])observer.observe(node);
 const ready=Promise.all(actors.map(async p=>{
  p.node.dataset.castAction='idle';
  try{
   const painter=await prepareCastDrawing(p.spec);
   if(!dead){p.painter=painter;measure();}
  }catch{/* Leave the equipped illustration visible if an image is unavailable. */}
 }));
 measure();raf=requestAnimationFrame(paint);
 const waits=new Map();
 function wait(ms){
  if(dead)return Promise.resolve();
  return new Promise(resolve=>{
   const timer=setTimeout(()=>{waits.delete(timer);resolve();},reduced.matches?Math.min(70,ms):ms);
   waits.set(timer,resolve);
  });
 }
 function play(p,action,target){
  if(dead)return;
  p.action=action;p.since=performance.now();p.target=target;p.node.dataset.castAction=action;
 }
 async function summon(){
  if(!arriving)return;
  body.setAttribute('data-summoning','');article.inert=true;
  await Promise.race([ready,wait(700)]);
  if(dead)return;
  play(boss,'skill',hero);
  await wait(1050);
  if(dead)return;
  portrait.hidden=true;body.removeAttribute('data-summoning');
  body.setAttribute('data-appearing','');
  await wait(580);
  if(dead)return;
  body.removeAttribute('data-appearing');article.inert=false;
 }
 async function exchange({turn,active,correct,result,skillReady}){
  const striker=allies.find(p=>p.spec.id===active)||hero;
  article.inert=true;article.style.visibility='hidden';
  try{
   await Promise.race([ready,wait(650)]);
   if(dead)return;
   const counter=turn==='defend'&&result!=='retry';
   const finished=result==='won'||result==='lost';
   const impact=counter?350:345,hold=counter?980:660,ending=1120;
   if(dragon&&!reduced.matches){
    const start=performance.now();
    shot={start,end:start+impact+hold+(finished?ending:0)};
   }
   if(turn==='attack'){
    play(striker,skillReady==='fox'&&correct&&striker===hero?'skill':'attack',foe);
    if(!correct)play(foe,'defend',striker);
    await wait(impact);
    if(correct)play(foe,'hurt',striker);
   }else if(result!=='retry'){
    const target=mobs.length?party[Number(foe.node.dataset.slot)%party.length]:hero;
    play(foe,dragon||!mobs.length&&opponent.actor==='mirror-countess'||!correct?'skill':'attack',target);
    if(correct)for(const p of party)play(p,p===hero&&skillReady==='bear'?'skill':'defend',foe);
    await wait(impact);
    if(!dead&&!correct)target.hitUntil=performance.now()+170;
   }
   await wait(hold);
   if(result==='down'||result==='boss'){
    play(foe,'defeated',hero);
    await wait(750);
   }
   if(finished){
    const won=result==='won';
    play(foe,won?'defeated':'victory',hero);
    for(const p of party)play(p,won?'victory':'defeat',foe);
    await wait(ending);
   }
  }finally{
   if(shot){shot=null;for(const p of actors)p.focus=null;}
   if(!dead){article.inert=false;article.style.visibility='';}
  }
 }
 return {exchange,summon,measure,dispose(){
  if(dead)return;dead=true;cancelAnimationFrame(raf);observer.disconnect();
  for(const [timer,resolve] of waits){clearTimeout(timer);resolve();}waits.clear();
  for(const p of actors){p.node.style.opacity='';delete p.node.dataset.castReady;delete p.node.dataset.castAction;}
  canvas.remove();article.inert=false;article.style.visibility='';
 }};
}
