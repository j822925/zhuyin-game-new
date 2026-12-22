import {ENERGY_COST,canSpendEnergy,hasEnergy,RAW_FOOD,RECIPES} from './adventure-food-model.js';
import {guideText,foodAction} from './adventure-hunger-reading.js';
import {speakDialogue,stopDialogueVoice} from './adventure-dialogue-voice.js';
import {bellySound} from './adventure-shop-sound.js';

export const hungerLine='我好餓喔！先吃點東西吧！';
export const emptyLine='我好餓喔！沒有食物了，去農場種田吧！';
export function hasBackpackFood(state){
 const {nutrition,harvest}=state.life;
 return Object.keys(nutrition.meals).some(id=>nutrition.meals[id]>0&&Object.hasOwn(RECIPES,id))||
  Object.keys(harvest).some(id=>harvest[id]>0&&Object.hasOwn(RAW_FOOD,id));
}
export function needsFood(state,battle=false){
 return !(battle?canSpendEnergy(state,'battle'):hasEnergy(state));
}

// The standing rabbit's paws pivot at its two cuffs. Other costumes have
// different sleeves, so keep their own artwork and the rumbling gesture.
function standingPaws(c){
 for(const right of [false,true]){
  const paw=document.createElement('canvas');
  paw.width=c.canvas.width;paw.height=c.canvas.height;
  paw.className=right?'right-paw':'left-paw';
  const hand=paw.getContext('2d');
  hand.scale(2,2);
  const path=new Path2D();
  const x=u=>right?240-u:u;
  path.moveTo(x(66),144);path.lineTo(x(81),141);path.lineTo(x(94),150);
  path.bezierCurveTo(x(94),157,x(89),169,x(82),171);
  path.lineTo(x(66),173);path.closePath();
  hand.clip(path);hand.drawImage(c.canvas,0,0,240,228);
  c.save();c.clip(path);c.clearRect(0,0,240,228);c.restore();
  // Cover the hinge from cuff to elbow throughout the small rotation.
  const elbow=c.createRadialGradient(x(88),147,2,x(88),150,12);
  elbow.addColorStop(0,'#fff1dd');elbow.addColorStop(1,'#e5c196');
  c.fillStyle=elbow;c.beginPath();c.ellipse(x(87),151,9,10,0,0,2*Math.PI);c.fill();
  c.canvas.after(paw);
 }
}

// No save, network, or automatic meal. The owning scene supplies its usual
// backpack so that an expedition retains its own transaction and turn rules.
export function createHungerHelp({state,stop,paint,openFood,goFarm}){
 let dialog,chip,voice,collapseTimer,required,lastShown=-Infinity,endSound;
 function dismiss(){
  clearTimeout(collapseTimer);
  if(voice)stopDialogueVoice(voice);
  endSound?.();endSound=null;
  if(dialog?.open)dialog.close();
  dialog?.remove();chip?.remove();
  chip=dialog=voice=null;
 }
 function sync(energy){
  if((chip||dialog)&&energy>=required){lastShown=-Infinity;dismiss();}
  if(energy>=ENERGY_COST.battle)lastShown=-Infinity;
 }
 function prompt(battle=false,open=openFood,host){
  if(!needsFood(state(),battle))return false;
  if(dialog?.open)return true;
  dismiss();stop();
  required=battle?ENERGY_COST.battle:1;
  const energy=state().life.nutrition.energy;
  const parent=host||document.activeElement?.closest('dialog[open]')||document.body;
  const farm=!!goFarm&&!hasBackpackFood(state());
  const act=()=>{dismiss();if(farm&&!hasBackpackFood(state()))void goFarm();else open(required);};
  function compact(){
   dismiss();
   if(!parent.isConnected||parent.tagName==='DIALOG'&&!parent.open||!needsFood(state(),battle))return;
   const b=document.createElement('button');
   b.className='hunger-snack';b.type='button';foodAction(b,farm);b.onclick=e=>{e.stopPropagation();act();};
   parent.append(b);chip=b;
  }
  const now=performance.now();
  if(now-lastShown<12000){compact();return true;}
  lastShown=now;
  const box=document.createElement('dialog');
  box.id='island-hunger';box.setAttribute('aria-labelledby','hunger-title');
  box.innerHTML=`<button class="hunger-close" type="button" aria-label="先關閉">×</button>
   <div class="hunger-portrait" aria-hidden="true"><div class="hunger-actor"><canvas width="480" height="456"></canvas>
    <i class="hunger-rumble"></i></div><span></span></div>
   <div class="hunger-words">
    <h2 id="hunger-title"></h2>
    <button class="hunger-voice" type="button" aria-label="再聽一次"></button>
    <div class="hunger-meter"><strong></strong></div>
    <button class="hunger-eat" type="button" autofocus></button>
   </div>`;
  dialog=box;
  voice=box.querySelector('.hunger-voice');
  box.querySelector('.hunger-portrait>span').append(guideText('咕嚕'));
  box.querySelector('h2').append(guideText('我好餓喔'),'！');
  voice.append('🔊 ',guideText(farm?'沒有食物了':'先吃點東西吧'),'！');
  const meter=box.querySelector('.hunger-meter');
  meter.querySelector('strong').append(guideText('體力'),' '+energy);
  if(battle)meter.append('　',guideText('挑戰需要'),' '+required+' ',guideText('點'));
  foodAction(box.querySelector('.hunger-eat'),farm);
  function replay(){
   clearTimeout(collapseTimer);
   collapseTimer=setTimeout(compact,farm?6800:5000);
   speakDialogue(voice,'棉花兔',farm?emptyLine:hungerLine,{replay:true});
  }
  voice.onclick=replay;
  box.querySelector('.hunger-close').onclick=dismiss;
  box.querySelector('.hunger-eat').onclick=act;
  box.onkeydown=e=>e.stopPropagation();
  box.oncancel=e=>{e.preventDefault();dismiss();};
  box.onclose=()=>{if(dialog===box)dismiss();};
  document.body.append(box);box.showModal();
  try{
   const c=box.querySelector('canvas').getContext('2d');
   c.scale(2,2);
   const pose=paint(c,{x:120,y:217,height:204,direction:0,walking:false,phase:0,portrait:true});
   if(pose==='daisy')standingPaws(c);
  }catch{
   // An outfit still decoding must never trap the player behind the prompt.
   box.querySelector('.hunger-actor').textContent='🍙';
  }
  endSound=bellySound();replay();
  return true;
 }
 window.addEventListener('pagehide',dismiss);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)dismiss();});
 return {prompt,sync,dismiss};
}
