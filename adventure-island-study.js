import {drawPartyMember} from './adventure-party-art.js';
import {neighborhoods,regionalBattleArt} from './data/island-neighborhoods.js';
import {battleSnapshot} from './adventure-battle-presentation.js';
import {studentAccess} from './adventure-learning-access.js';
export {questionsFor,studentAccess} from './adventure-learning-access.js';
import {mountLearningInput} from './adventure-battle-input.js?v=20261212-retakes1';
import {mixedSource} from './adventure-mixed-questions.js';
import {withDeadline} from './game-requests.js?v=20261220-health1';
import {battleRewardLimit} from './adventure-economy.js';
import {canSpendEnergy,spendEnergy} from './adventure-food-model.js';
import {drawStudyBeast} from './adventure-island-actors.js';
import {equippedOutfit} from './adventure-model.js';
import {mountCastActor} from './adventure-candidate-cast.js';

// Both sides in the original challenge are painted into two responsive canvases.
// Keep those feet as anchors when replacing one actor's artwork at a time.
function mountStudyCast(stage,left,right,run,state){
  const layer=document.createElement('span'),actors=new Map();
  stage.style.position='relative';layer.ariaHidden='true';
  Object.assign(layer.style,{position:'absolute',inset:'0',pointerEvents:'none'});
  stage.insertBefore(layer,right);
  function actor(key,canvas,descriptor,x,y,width,height){
    const slot=document.createElement('span');slot.dataset.studyCast=descriptor.kind;
    slot.style.position='absolute';layer.append(slot);
    const rig=mountCastActor(slot,descriptor);
    const entry={slot,rig,canvas,x,y,width,height,ready:false,timer:0};
    actors.set(key,entry);
    rig.ready.then(ok=>{entry.ready=ok;});
  }
  const heroId=state.companions?.active||'rabbit';
  actor('foe',left,{kind:'study',id:run.b.id},80,109,110,100);
  run.order.slice(1).forEach((id,i)=>actor(id,right,{kind:'ally',id},i?35:129,i?85:77,69,63));
  actor('hero',right,{kind:'hero',id:heroId,outfit:equippedOutfit(state)},80,119,105,100);
  function layout(){
    for(const {slot,canvas,x,y,width,height} of actors.values()){
      const scale=Math.min(canvas.clientWidth/160,canvas.clientHeight/130);
      const l=canvas.offsetLeft+(canvas.clientWidth-160*scale)/2;
      const t=canvas.offsetTop+(canvas.clientHeight-130*scale)/2;
      Object.assign(slot.style,{left:l+(x-width/2)*scale+'px',top:t+(y-height)*scale+'px',
        width:width*scale+'px',height:height*scale+'px'});
    }
  }
  const observer=new ResizeObserver(layout);
  for(const el of [stage,left,right])observer.observe(el);
  layout();
  const visible=a=>a?.rig.visible??a?.ready??false;
  function gesture(actor,action){
    if(!actor)return;
    clearTimeout(actor.timer);
    actor.rig.play(action);
    actor.timer=setTimeout(()=>actor.rig.play('idle'),1060);
  }
  return {
    visible:key=>visible(actors.get(key)),
    layout,
    attack(id){gesture(actors.get(id||'hero'),'attack');actors.get('foe')?.rig.hit?.();},
    guard:()=>gesture(actors.get('foe'),'defend'),
    celebrate(){
      let shown=false;
      for(const [key,a] of actors){
        clearTimeout(a.timer);a.rig.play(key==='foe'?'defeat':'victory');shown ||= visible(a);
      }
      return shown;
    },
    dispose(){observer.disconnect();for(const a of actors.values()){clearTimeout(a.timer);a.rig.dispose();}layer.remove();}
  };
}

export function studyReward(level){
  return battleRewardLimit({mode:'spelling',level})+1;
}
export function settleStudy(state,id,save){
  if(state.settled.includes(id))return true;
  const old={energy:state.life.nutrition.energy,wins:state.wins,stars:state.stars,settled:state.settled};
  if(!spendEnergy(state,'battle'))return false;
  state.stars+=studyReward(state.expedition.level);state.wins=Math.min(9999,state.wins+1);
  state.settled=[...state.settled,id].slice(-50);
  if(save())return true;
  state.stars=old.stars;state.wins=old.wins;state.settled=old.settled;state.life.nutrition.energy=old.energy;return false;
}
export function createIslandStudy({presentation,party,state,save,changed,stop,paintHero,onWon,profile,access=studentAccess}){
  const dialog=document.createElement('dialog');dialog.className='island-study';dialog.ariaLabel='小怪答題挑戰';
  document.body.append(dialog);
  const node=(tag,txt,cls)=>{const e=document.createElement(tag);e.textContent=txt||'';if(cls)e.className=cls;return e;};
  const button=(label,fn)=>{const b=node('button',label);b.type='button';b.onclick=fn;return b;};
  let run=null,clearInput=null,controller,timeout,raf;
  function close(){run?.cast?.dispose();run=null;controller?.abort();clearTimeout(timeout);cancelAnimationFrame(raf);clearInput?.();clearInput=null;dialog.close();dialog.replaceChildren();stop();}
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  function finish(r){
    if(run!==r||r.paid)return;
    if(!r.access.current()){close();return;}
    const before=battleSnapshot(state());
    if(!settleStudy(state(),r.id,save)){
      r.controls.style.visibility='';
      r.note.textContent='還沒存好，請再試一次。';r.controls.replaceChildren(button('再試一次',()=>finish(r)));return;
    }
    r.paid=true;changed();onWon(r.b);r.prompt.textContent='挑戰成功！';
    if(r.cast?.celebrate()&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      timeout=setTimeout(()=>{if(run===r)showResult(r,before);},1100);return;
    }
    showResult(r,before);
  }
  function showResult(r,before){
    if(presentation){
      const after=battleSnapshot(state());presentation.show({before,after,result:{won:true,stars:after.stars-before.stars},enemy:r.b.name,place:'探險島',keepsake:'✅ 完成 '+r.index+' 題',onReturn:close});return;
    }
    r.controls.style.visibility='';
    r.note.textContent='獲得 '+studyReward(state().expedition.level)+' 枚星幣';r.controls.replaceChildren(button('回到地圖',close));
  }
  function showQuestion(r){
    if(run!==r)return;
    if(!r.access.current()){close();return;}
    clearInput?.();
    if(r.cast)r.controls.style.visibility='';
    const q=r.questions[r.index],mode=q.mode||r.b.mode;
    dialog.dataset.mode=mode==='weekly'?'reading':mode;
    r.cast?.layout();
    r.attacker=r.order[r.index%r.order.length];dialog.dataset.attacker=r.attacker||'hero';
    const who=r.attacker?neighborhoods[r.attacker].resident+'接力':'我方攻擊';
    dialog.classList.remove('study-hit');r.count.textContent=(r.order.length>1?who+'　':'')+(r.index+1)+' / '+r.questions.length;r.note.textContent='';
    clearInput=mountLearningInput(r,{...q,mode},(ok,hint)=>{
      if(!ok){r.cast?.guard();r.note.textContent=hint;showRetry();return;}
      r.cast?.attack(r.attacker);
      clearInput();r.strike=performance.now();dialog.classList.add('study-hit');r.note.textContent='答對！'+(r.attacker?neighborhoods[r.attacker].resident:'星光')+'擊中'+r.b.name;
      r.hp.value=r.questions.length-r.index-1;r.index++;
      // Keep the stage at the same height while the child watches the strike.
      if(r.cast)r.controls.style.visibility='hidden';else r.controls.replaceChildren();
      timeout=setTimeout(()=>{if(run!==r)return;if(r.index===r.questions.length)finish(r);else showQuestion(r);},540);
    },()=>run===r&&r.access.current());
    function showRetry(){clearInput();const note=r.note.textContent;showQuestion(r);r.note.textContent=note;}
  }
  async function open(b){
    if(run)return;stop();
    const r={b,id:'island-'+crypto.randomUUID(),index:0,strike:-10000,order:[null,...(party?.members??[])]};run=r;
    const fieldWriting=Boolean(presentation);
    dialog.dataset.mode=b.mode;
    const background=fieldWriting?regionalBattleArt(({writing:'sand',name:'sail',reading:'bud',math:'stone'})[b.mode]):null;
    dialog.classList.toggle('writing-battle',fieldWriting);
    dialog.classList.remove('study-hit');
    dialog.style.setProperty('--study-background',background?'url("'+background+'")':'none');
    dialog.replaceChildren();const top=node('header'),title=node('strong',presentation?b.name+'・隨機挑戰':b.label);r.count=node('span','');
    top.append(title,r.count,button('回地圖',close));const stage=node('div','','study-stage'),left=node('canvas'),right=node('canvas');
    if(profile)top.append(profile().makeButton());
    left.width=right.width=160;left.height=right.height=130;left.ariaLabel=b.name;right.ariaLabel='我的角色';
    const middle=node('div','','study-center');r.prompt=node('h2',b.name);r.hp=node('progress');middle.append(r.prompt,r.hp);
    stage.append(left,middle,right);r.note=node('div','準備題目中…','study-note');r.note.setAttribute('role','status');
    r.controls=node('div','','study-controls');
    if(fieldWriting){
      const panel=node('section','','writing-panel');
      const enemy=node('div','','writing-enemy');
      enemy.append(node('strong',b.name),r.hp);stage.replaceChildren(left,enemy,right);
      panel.append(r.prompt,r.note,r.controls);dialog.append(top,stage,panel);
    }else dialog.append(top,stage,r.note,r.controls);
    if(presentation)await presentation.changeScene(()=>{if(run===r)dialog.showModal();},background);
    if(run!==r)return;
    if(!dialog.open)dialog.showModal();
    r.note.style.display='block';
    r.cast=mountStudyCast(stage,left,right,r,state());
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last=-100;
    function frame(now){if(run!==r)return;raf=requestAnimationFrame(frame);if(document.hidden||now-last<42)return;last=now;
      const c=left.getContext('2d');c.clearRect(0,0,160,130);const dt=now-r.strike;
      if(!r.cast?.visible('foe'))drawStudyBeast(c,b,80,109,reduced?0:now/1000,{scale:1.36,label:false,hit:!reduced&&dt<330?-8*Math.sin(Math.PI*dt/330):0});
      const h=right.getContext('2d');h.clearRect(0,0,160,130);
      const casting=!reduced&&dt>=0&&dt<330?Math.sin(Math.PI*dt/330):0;
      r.order.slice(1).forEach((id,i)=>{
        if(r.cast?.visible(id))return;
        const active=id===r.attacker,jump=active?casting:0;
        drawPartyMember(h,id,(i?35:129)-jump*10,(i?85:77)-jump*7,63,{row:1,col:jump?2:0,flip:true});
      });
      if(!r.cast?.visible('hero'))paintHero(h,!r.attacker&&!reduced&&dt>=0&&dt<330?dt/330:0);
      if(dt<420){c.fillStyle='#f6c346';c.font='bold 32px sans-serif';c.fillText('✦',98,45);}
    }frame(performance.now());
    try{
      if(!canSpendEnergy(state(),'battle'))throw Error('體力不足，吃點東西再回來吧。');
      if(globalThis.ForestAccess&&!(await globalThis.ForestAccess.check())){if(run===r)close();return;}
      if(run!==r)return;
      r.access=access();controller=new AbortController();
      const questions=await withDeadline(async signal=>{
        if(!presentation||!r.access.read)return r.access.load(b.mode,signal);
        const source=mixedSource(r.access),list=[];
        for(let i=0;i<3;i++){
          if(signal.aborted||run!==r)return [];
          list.push(await source.next(signal,i===0&&r.access.preferHanzi?.()===true));
        }
        return list;
      },12000,controller.signal);
      if(run!==r)return;
      if(!questions.length)throw Error(b.mode==='name'?'老師還沒有設定可書寫的姓名。':'目前還沒有開放這種題目。');
      r.questions=questions;r.hp.max=questions.length;r.hp.value=questions.length;await showQuestion(r);
    }catch(e){if(run!==r)return;clearTimeout(timeout);r.note.textContent=e.name==='AbortError'||e.message==='request_timeout'?'連線較慢，請再試一次。':e.message;r.controls.replaceChildren(button('再試一次',()=>{if(run===r){close();void open(b);}}));}
  }
  return {open,get busy(){return !!run;}};
}
