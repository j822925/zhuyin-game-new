import {playerStats,nextXP} from './adventure-expedition-model.js';

export function battleSnapshot(state){
 const {level,hp,xp}=state.expedition;
 return {level,hp,xp,stats:playerStats(level),energy:state.life.nutrition.energy,stars:state.stars};
}

export function earnedBetween(before,after){
 let xp=after.xp-before.xp;
 for(let level=before.level;level<after.level;level++)xp+=nextXP(level)||0;
 return {xp:Math.max(0,xp),stars:Math.max(0,after.stars-before.stars)};
}

function element(tag,text,className){
 const node=document.createElement(tag);
 if(text!==undefined)node.textContent=text;
 if(className)node.className=className;
 return node;
}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createBattlePresentation(){
 const css=element('link');css.rel='stylesheet';css.href=new URL('./adventure-battle-presentation.css?v=20261229-recap1',import.meta.url);document.head.append(css);
 const report=element('dialog',undefined,'spar-report');
 report.setAttribute('aria-labelledby','spar-report-title');
 const curtain=element('dialog',undefined,'spar-curtain');
 curtain.setAttribute('aria-label','切換場景');
 curtain.addEventListener('cancel',e=>e.preventDefault());
 document.body.append(report,curtain);
 let switching=false,advance=null,requireContinue=false;
 report.addEventListener('cancel',e=>{e.preventDefault();if(!requireContinue)advance?.();});
 async function changeScene(change,src){
  if(switching)return;
  switching=true;
  const fade=async(from,to)=>{
   curtain.style.opacity=String(to);
   if(reduced()||!curtain.animate)return;
   // A cancelled animation (or a stalled animation clock after resuming a tab)
   // must not prevent the battle or its return button from working.
   let timer,animation;
   try{
    animation=curtain.animate([{opacity:from},{opacity:to}],{duration:190,easing:'ease-in-out'});
    await Promise.race([animation.finished,new Promise(resolve=>{timer=setTimeout(resolve,650);})]);
   }catch{/* Keep the final opacity and continue without the effect. */}
   finally{clearTimeout(timer);animation?.cancel?.();}
  };
  try{
   curtain.style.opacity='0';curtain.showModal();
   const ready=src?new Image():null;
   if(ready)ready.src=src;
   await fade(0,1);
   if(ready?.decode){let timer;try{await Promise.race([ready.decode().catch(()=>{}),new Promise(resolve=>{timer=setTimeout(resolve,1800);})]);}finally{clearTimeout(timer);}}
   await change();
   // A newly opened battle dialog sits above the curtain in the browser top layer.
   curtain.close();curtain.showModal();await fade(1,0);
  }finally{curtain.close();switching=false;}
 }
 function show({before,after,result,enemy,place,keepsake,drawHero,onReturn,returnHint,outcomeTitle,earnedOnly=false,explicitContinue=false}){
  requireContinue=explicitContinue;
  const leveled=after.level>before.level;
  const delta=(a,b)=>b>a?' +'+(b-a):'';
  function row(grid,icon,label,value){
   const tile=element('div');tile.append(element('span',icon+' '+label),element('strong',value));grid.append(tile);return tile;
  }
  function page(celebrating){
   report.replaceChildren();report.dataset.page=celebrating?'level':'summary';
   const article=element('article'),heading=element('h2',celebrating?'升級了！':outcomeTitle||(result.won?'切磋成功！':'切磋結束'));heading.id='spar-report-title';
   report.dataset.outcome=celebrating?'level':result.won?'victory':'rest';
   const banner=element('div',undefined,'spar-banner'),plate=element('div',undefined,'spar-emblem');
   const info=element('div',undefined,'spar-title');
   plate.setAttribute('aria-hidden','true');
   // Study encounters have no character painter. Art loading cannot block dismissal.
   const emblem=element('span',celebrating?'♛':result.won?'★':'☘','spar-crown');
   if(drawHero){
    const hero=element('canvas');hero.width=156;hero.height=156;
    try{drawHero(hero);plate.append(hero);}catch{plate.append(emblem);}
   }else plate.append(emblem);
   info.append(element('small',place+' · '+enemy),heading);banner.append(plate,info);article.append(banner);
   if(celebrating){
    info.append(element('strong','Lv.'+before.level+' → Lv.'+after.level,'spar-new-level'));
   }else if(!earnedOnly||result.stars||result.xp){
    const prizes=element('div',undefined,'spar-prizes');
    prizes.append(element('b','⭐ 星幣 +'+(result.stars||0)),element('b','🌱 經驗 +'+(result.xp||0)));article.append(prizes);
   }
   const grid=element('div',undefined,'spar-stats');
   if(!celebrating){
    row(grid,'🌟','等級','Lv.'+after.level+delta(before.level,after.level));
    const max=nextXP(after.level);
    const xp=row(grid,'🌱','經驗進度',max?after.xp+' / '+max:'最高等級');
    xp.className='spar-progress';
    if(max){
     const bar=element('progress');bar.max=max;bar.value=after.xp;bar.setAttribute('aria-label','經驗進度');xp.append(bar);
    }
    row(grid,'⭐','持有星幣',after.stars);
    row(grid,'🥄','體力',after.energy+' / 100');
   }
   row(grid,'♥',celebrating?'生命上限':'生命',celebrating?before.stats.hp+' → '+after.stats.hp:after.hp+' / '+after.stats.hp);
   row(grid,'⚔','攻擊力',celebrating?before.stats.attack+' → '+after.stats.attack:after.stats.attack);
   row(grid,'🛡','防禦力',celebrating?before.stats.defense+' → '+after.stats.defense:after.stats.defense);article.append(grid);
   if(!celebrating&&keepsake)article.append(element('p',keepsake));
   if(returnHint)article.append(element('p',returnHint));
   const next=element('button',leveled&&!celebrating?'🌟 看升級':'繼續 →');
   const proceed=()=>{
    if(advance!==proceed||switching||!report.open)return;
    advance=null;next.disabled=true;
    if(leveled&&!celebrating){page(true);return;}
    void changeScene(()=>{report.close();return onReturn();});
   };
   advance=proceed;next.onclick=proceed;
   article.append(next);report.append(article);if(!report.open)report.showModal();report.scrollTop=0;next.focus({preventScroll:true});
  }
  page(false);
 }
 return {changeScene,show,close(){report.close();advance=null;},get busy(){return switching||report.open;}};
}
