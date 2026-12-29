import {walkingPose,stairFacing} from './adventure-walking-pose.js';
import {openDialogueDock,renderDialogue,stopDialogueVoice} from './adventure-dialogue.js';
import {advanceWalkPhase,groundDistance,DISTRICT_STRIDE} from './adventure-animation.js';
import {createFootTrail,reconcilePartyRound} from './adventure-travel-party.js';
import {partyFigure,fieldFollowers,fitPartyFighters} from './adventure-party-art.js';
import {returnedCoinLine} from './adventure-ground-coins.js';
import {communityStreets} from './data/community-streets.js';
import {addTravelButton} from './adventure-visited-places.js';
import {residentHomeFloors} from './data/resident-home-floors.js';
import {onHomeFloor,homeRoute,homeConversationRoute,crossesHomeDoor} from './adventure-resident-floor.js';
import {createJoystick} from './adventure-joystick.js';
import {walkingGround,stairPace,ladderVelocityX} from './adventure-roaming-depth.js';
import {mixedBattleWidget} from './adventure-mixed-widget.js?v=20261212-retakes1';
import {communityZoom} from './adventure-community-camera.js';
import {roomPlayerContext} from './adventure-indoor-hero-art.js';
import {battleSnapshot} from './adventure-battle-presentation.js';
import {laneContains,laneRoute,followLaneEdge} from './adventure-district-paths.js';
import {PAINTED_ISLAND} from './adventure-island-pilot.js';
import {showNeighborhood,doorway,streetActorLayer} from './adventure-neighborhood.js';
import {neighborhoodArt,neighborhoods,regionalBattleArt} from './data/island-neighborhoods.js';
import {createGuardianCards} from './adventure-guardian-cards.js';
import {preloadGuardianArt} from './adventure-expedition-media.js';
import {forestMusic} from './adventure-music.js';
import {appendToneTarget} from './adventure-tone-question.js';
import {ZONE_STOREFRONTS} from './data/zone-storefront-art.js';
import {zoneShop} from './data/zone-shops.js';
import {FURNITURE} from './data/home-furniture.js';
import {walkingFacing,fieldLayout,fieldWalkable,fieldPoint,makeFieldActors,stepFieldActors} from './adventure-expedition-field.js';
import {FIELD_CREATURES,fieldFigure,paintFieldFigure} from './adventure-painted-actors.js';
import {mountSparring} from './adventure-expedition-motion.js';
import {equippedOutfit} from './adventure-model.js';
import {battleStageLayout,empressBattleLayout,empressHeight} from './adventure-battle-layout.js';
import {completeAction} from './adventure-action-feedback.js';
import {ZONES,zoneById,MINIONS} from './data/adventure-zones.js';
import {bossIsFriend,expeditionSupplyHint,expeditionZone,enterLocalEncounter,playerStats,nextXP,enemyStats,enterExpedition,leaveExpedition,startExpeditionBattle,currentEnemy,answerExpedition,acknowledgeTransform,expeditionFood} from './adventure-expedition-model.js';
import {encounterDeck} from './adventure-encounters.js';
import {spellingChoices,spellingParts} from './core.js';
import {audioSource} from './audio-source.js?v=20261212-retakes1';
import {createMapBackpack} from './adventure-map-backpack.js';
function experienceLabel(hero){
 const needed=nextXP(hero.level);
 return needed?'EXP '+hero.xp+'/'+needed:'最高等級';
}
import {islandFrameClock,updateData} from './adventure-frames.js';
import {districtArt} from './district-house-art.js';
export function createExpedition(api){
 const dialog=document.createElement('dialog');dialog.id='expedition';dialog.setAttribute('aria-label','區域遠征');document.body.append(dialog);
 let z=null,view='field',message='',generation=0,loading=false,questionFailed=false,audio=null,raf=0,position={x:50,y:77},target=null;
 const frameTime=islandFrameClock();
 let motion=null,resolving=false,opening=false,saveFailed=false,exitDock=null;
 let local=false,localWon=null,actors=[],keys=new Set(),shopArrivalHeld=false,exitArrivalHeld=true;
 let steps=[],communityView=null,playerFacing=0;
 const housing=globalThis.ForestStudent?.districtHomes;
 const insideProperty=()=>housing&&dialog.hasAttribute('data-inside-property');
 let currentHome=null,updateResident=null,arrival=null,refreshCoins=null;
 const homeFloor=()=>residentHomeFloors[currentHome?.art];
 const stick=document.createElement('button');
 stick.type='button';stick.className='exp-stick joystick';stick.ariaLabel='區域移動搖桿';
 stick.innerHTML='<span class="joystick-ring" aria-hidden="true"></span><span class="joystick-thumb" aria-hidden="true">✿</span>';
 const joystick=createJoystick(stick,{
  isEnabled:()=>dialog.open&&roaming()&&!cards.busy&&(!isVillage()||dialog.querySelector('.exp-panel').hidden),
  onStart:stopWalk
 });
 function cancelArrival(){arrival?.cancel?.();arrival=null;}
 function visitHome(house){
  stopWalk();
  const feet=house?residentHomeFloors[house.art].spawn:currentHome.foot;
  currentHome=house;position={x:feet[0],y:feet[1]};playerFacing=house?2:0;
  render();dialog.focus({preventScroll:true});
 }
 function leaveNeighborhood(){if(currentHome)visitHome(null);else changeDistrict(false);}
 function canTravel(fromHunger=false){return dialog.open&&!insideProperty()&&!local&&(roaming()||fromHunger&&view==='intro')&&!run()?.battle&&!opening&&!resolving&&!loading&&!exitDock?.open&&!cards.busy&&!presentation?.busy;}
 async function leaveForMap({fromHunger=false}={}){
  if(!canTravel(fromHunger))return false;
  stopWalk();const token=generation;
  if(!await api.flush()||generation!==token||!canTravel(fromHunger))return false;
  return leaveArea(true);
 }
 async function goWithin(place){
  if(!canTravel()||place.zone!==z.id)return false;
  if(place.shop){if(isVillage())changeDistrict(false);await visitShop();return true;}
  if(place.id.startsWith('field:')){if(isVillage())changeDistrict(false);return true;}
  if(!isVillage()||currentHome)changeDistrict(true);
  if(place.house!==undefined)visitHome(communityStreets[z.id].homes[place.house]);
  return true;
 }
 function approach(foot,gap,action,cancel){
  stopWalk();
  const goal={x:foot[0],y:foot[1]};
  let path;
  if(currentHome&&gap>0){
   path=homeConversationRoute(homeFloor(),position,goal);gap=0;
  }else path=currentHome?homeRoute(homeFloor(),position,goal):laneRoute(fieldLayout(z.id),position,goal,true);
  if(!path.length)return false;
  while(gap>0 && path.length){
   const end=path.at(-1),start=path.at(-2)||position;
   const length=Math.hypot((end.x-start.x)*1.5,end.y-start.y);
   if(length<=gap){gap-=length;path.pop();continue;}
   const fraction=gap/length;
   path[path.length-1]={x:end.x+(start.x-end.x)*fraction,y:end.y+(start.y-end.y)*fraction};break;
  }
  steps=path;target=steps.shift()||null;arrival={action,cancel,face:currentHome?goal:null};
  return true;
 }
 const roaming=()=>view==='field'||view==='community';
 const isVillage=()=>view==='community';
 function stopWalk(){cancelArrival();steps=[];keys.clear();joystick.reset();target=null;stopAudio();}
 function changeDistrict(village){
  stopWalk();currentHome=null;const layout=fieldLayout(z.id),[x,y]=village?layout.villageSpawn:layout.gateApproach;
  position={x,y};view=village?'community':'field';render();dialog.focus({preventScroll:true});
 }
 function canRoam(p){if(isVillage()&&currentHome)return onHomeFloor(homeFloor(),p);return isVillage()?laneContains(fieldLayout(z.id),p,true):fieldWalkable(z.id,p);}
 let visitingBeforeBattle=false;
 const state=()=>api.state(),exp=()=>state().expedition,run=()=>{const r=exp().runs[z?.id];return visitingBeforeBattle&&r?.battle?{...r,battle:null}:r;};
 const presentation=api.presentation;
 const followerTrail=createFootTrail();
 let walkPhase=0;
 const team=()=>local?[]:(api.party?.members??[]);
 const mixed=mixedBattleWidget(api.questionSource);
 const placeName=()=>local?(z.id==='local-grove'?'星光林地':'暖陽村'):z.name;
 function battlefield(){
  if(!local)return regionalBattleArt(z.id);
  return 'assets/exploration/'+(z.id==='local-grove'?'grove':'village')+'-spar-v1.webp';
 }
 function startStage(change){
  if(!presentation){change();return;}
  const token=generation;
  return presentation.changeScene(()=>{if(token===generation)change();},battlefield());
 }
 function foeArt(enemy){
  if(!local)return enemy.art;
  const id=run().encounter.replace('-chief','');
  return 'assets/exploration/'+(id==='mushroom'?'mushroom-spar':id)+'-v1.webp';
 }
 const cards=createGuardianCards({state});
 function openCards(zoneId){if(resolving||(!dialog.open&&api.blocked()))return;stopWalk();api.stop();cards.open(zoneId);}
 const transaction=fn=>{saveFailed=false;const before=structuredClone(state()),result=fn();if(!result||result.ok===false)return false;if(!api.save()){saveFailed=true;Object.assign(state(),before);message='💾 暫時無法儲存，這次操作未生效。請再試一次。';return false;}api.changed();return result;};
 function fitBattle(){
  if(!dialog.open||(local&&!presentation)||view!=='battle')return;
  const foe=dialog.querySelector('.exp-foe'),player=dialog.querySelector('.exp-player'),panel=dialog.querySelector('.exp-panel'),header=dialog.querySelector('.exp-header');if(!foe||!player||!panel)return;
  const box=dialog.getBoundingClientRect(),hud=header.getBoundingClientRect().bottom-box.top;
  const empress=dialog.hasAttribute('data-bridge-duel');
  if(empress){
   dialog.style.setProperty('--bridge-hud',hud+'px');
   dialog.style.setProperty('--bridge-stage',Math.ceil(hud+empressHeight(box.width,box.height)*1.09+52)+'px');
  }
  const card=panel.getBoundingClientRect(),bounds={top:card.top-box.top,left:card.left-box.left,right:card.right-box.left};
  const layout=empress?empressBattleLayout(box.width,box.height,bounds,hud,run().battle.transformed):
   battleStageLayout(box.width,box.height,bounds.top,hud,presentation?bounds:null);
  Object.assign(foe.style,{left:layout.foe.x+'px',right:'auto',top:layout.foe.y+'px',width:layout.foe.width+'px',height:layout.foe.height+'px'});
  fitPartyFighters(foe.parentElement,layout.player,card.top-box.top,card.left-box.left,card.right-box.left,header.getBoundingClientRect().bottom-box.top);
  Object.assign(player.style,{left:layout.player.x+'px',top:layout.player.y+'px',width:layout.player.width+'px',height:layout.player.height+'px'});
 }
 function fitIntro(){
  if(dialog.dataset.view!=='intro') return;
  const world=dialog.querySelector('.exp-world'), panel=dialog.querySelector('.exp-panel');
  if(!world || !panel) return;
  const top=dialog.querySelector('.exp-header').getBoundingClientRect().bottom+8;
  const bottom=panel.getBoundingClientRect().top-18;
  const room=Math.max(1,bottom-top);
  const height=PAINTED_ISLAND&&z.id==='bridge'?Math.min(empressHeight(dialog.clientWidth,dialog.clientHeight),room):
   Math.min(dialog.clientHeight*.49,room,dialog.clientWidth*.39);
  const w=world.getBoundingClientRect(),screen=dialog.getBoundingClientRect(),hero=world.querySelector('.exp-player');
  const bridge=PAINTED_ISLAND&&z.id==='bridge';
  const [mapX,mapY]=bridge?fieldLayout('bridge').boss:[0,0];
  const foot=bridge?Math.max(top+height,Math.min(bottom,w.top+w.height*mapY/100)):top+(room+height)/2;
  const bossX=bridge?w.width*mapX/100:screen.left+screen.width*.28-w.left;
  const heroX=screen.left+screen.width*.76-w.left;
  dialog.style.setProperty('--guardian-intro-x',bossX+'px');
  const size=Math.max(24,Math.min(room*.69,dialog.clientHeight*.21,screen.width*.25));
  if(hero)Object.assign(hero.style,{left:heroX+'px',top:(foot-w.top)+'px',width:(size*.9)+'px',height:size+'px',zIndex:'92'});
  dialog.style.setProperty('--guardian-intro-height',height+'px');
  dialog.style.setProperty('--guardian-intro-foot',(foot-w.top)+'px');
 }
 const layoutObserver=new ResizeObserver(()=>{fitBattle();fitIntro();});layoutObserver.observe(dialog);
 let releaseQuestionMusic=null;
 function stopAudio(){audio?.pause();audio=null;releaseQuestionMusic?.();releaseQuestionMusic=null;stopDialogueVoice(dialog);}
 function close(){travelBag?.close();exitDock?.close();exitDock=null;followerTrail.reset();stopWalk();currentHome=null;updateResident=null;mixed.reset();presentation?.close();cards.close();forestMusic.setArea(api.scene()?.area||null);forestMusic.setBattle(false);motion?.dispose();motion=null;resolving=false;generation++;loading=false;cancelAnimationFrame(raf);dialog.close();if(local&&api.scene())api.scene().castAt=0;api.stop();}
 function leaveArea(suspend){
  if(resolving||presentation?.busy)return false;
  if(!local&&run()&&!transaction(()=>leaveExpedition(state(),{suspend}))){
   if(!exitDock)api.toast('💾 還沒存好，請再試一次');
   return false;
  }
  const finish=()=>{close();if(suspend)completeAction('saved');};
  if(presentation&&run()?.battle)void presentation.changeScene(finish);else finish();
  return true;
 }
 function depart(suspend=false){
  if(exitDock?.open||resolving||presentation?.busy)return;
  const visit=run();
  const cleared=visit?.monsters.filter(m=>m.done).length||0;
  if(local||!visit||(!cleared&&!visit.battle)){leaveArea(suspend);return;}
  stopWalk();
  exitArrivalHeld=true;
  const dock=openDialogueDock('離開'+z.name,stay,'exp-exit-dialog');
  exitDock=dock;
  let submitting=false;
  const progress=visit.complete?'你已經打贏守護者了。':visit.battle?'這場挑戰可以留到下次繼續。':'你已經打敗 '+cleared+'／'+visit.monsters.length+' 隻小怪了。';
  function stay(){
   if(exitDock!==dock)return;
   exitDock=null;dock.close();dialog.focus({preventScroll:true});
  }
  function prompt(detail=''){
   const keep=button('繼續冒險',stay);
   const save=button('💾 存檔後離開',async()=>{
    if(submitting||exitDock!==dock)return;
    submitting=true;save.disabled=true;save.textContent='儲存中…';
    if(discard)discard.disabled=true;
    // The current fight and its rewards are already in the local journal.
    // Confirm that snapshot before ending the visit, so a failed save can retry in place.
    let synced=false;
    try{synced=await (api.flush?.()??true);}catch{}
    if(exitDock!==dock)return;
    if(synced&&leaveArea(true)){stay();return;}
    submitting=false;
    prompt('還沒存好，進度還在這裡。可以再試一次。');
   });
   const discard=visit.battle?null:button('不存檔離開',confirmDiscard);
   renderDialogue(dock,{name:z.name,text:progress+' 要存檔再離開嗎？',
    actions:[...(discard?[discard]:[]),keep,save],details:[detail]});
  }
  function confirmDiscard(){
   if(submitting||exitDock!==dock)return;
   const reset=button('確定不存檔離開',()=>{
    if(exitDock!==dock)return;
    if(leaveArea(false)){stay();return;}
    prompt('還沒能離開，進度還在這裡。');
   });
   renderDialogue(dock,{name:z.name,text:'下次進來，小怪會重新出現。已經拿到的星幣和經驗會保留。',
    actions:[reset,button('返回',()=>prompt())]});
  }
  prompt();
 }
 dialog.addEventListener('cancel',e=>{
  e.preventDefault();
  if(['warning','resume'].includes(dialog.dataset.view)){close();return;}
  if(isVillage())leaveNeighborhood();else depart();
 });
 function button(label,action,cls=''){const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=action;return b;}
 dialog.addEventListener('keydown',event=>{if(!roaming()||isVillage()&&!dialog.querySelector('.exp-panel').hidden)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d'].includes(event.key)){event.preventDefault();keys.add(event.key);}});dialog.addEventListener('keyup',e=>keys.delete(e.key));
 const releaseControls=()=>{keys.clear();joystick.reset();};
 window.addEventListener('blur',releaseControls);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseControls();});
 function drawPlayer(now){
  if(!dialog.open)return;
  if(document.hidden||cards.busy||exitDock?.open||api.chapter?.busy||insideProperty()){raf=requestAnimationFrame(drawPlayer);return;}
  const active=target||steps.length||arrival||joystick.input.active||keys.size||resolving;
  const dt=frameTime(now,active?60:roaming()?30:15);
  if(!dt){raf=requestAnimationFrame(drawPlayer);return;}
  if(local&&api.scene().castAt&&now-api.scene().castAt>1050)api.scene().castAt=0;
  const cv=dialog.querySelector('.exp-player'),world=dialog.querySelector('.exp-world');
  let worldHeight=0;
  if(world){
   const field=world.parentElement;
   const fw=field.clientWidth,fh=field.clientHeight;
   const width=Math.max(fw,fh*1.5),height=width/1.5;
   const camera=(frame,size,foot,center)=>{
    if(!roaming()||size<=frame)return (frame-size)/2;
    if(PAINTED_ISLAND&&size<frame*1.2){
     // Keep both map edges in sight on tablets, track the feet near the margins.
     const middle=(frame-size)/2,screenFoot=foot/100*size+middle;
     return Math.min(0,Math.max(frame-size,middle+Math.max(0,frame*.12-screenFoot)-Math.max(0,screenFoot-frame*.88)));
    }
    return Math.min(0,Math.max(frame-size,frame*center-foot/100*size));
   };
   if(PAINTED_ISLAND&&roaming()){
    let lower=position.y<28||(position.y<39&&dialog.hasAttribute('data-low-controls'));
    if(view==='field'&&z.id==='bridge'&&run().monsters.every(m=>m.done)){
     const foot=camera(fh,height,position.y,.62)+height*fieldLayout(z.id).boss[1]/100;
     const head=foot-empressHeight(fw,fh);
     if(head<dialog.querySelector('.exp-header').offsetHeight+12&&foot>0&&foot<fh*.7)lower=true;
    }
    if(lower!==dialog.hasAttribute('data-low-controls'))dialog.toggleAttribute('data-low-controls',lower);
   }
   const village=isVillage()&&communityView?communityView(position):null;
   worldHeight=village?.height??height;
   world.style.width=(village?.width??width)+'px';world.style.height=worldHeight+'px';
   world.style.left=(village?.left??camera(fw,width,position.x,.5))+'px';world.style.top=(village?.top??camera(fh,height,position.y,.62))+'px';
   if(view==='intro'&&world.dataset.introWidth!==fw+','+fh){world.dataset.introWidth=fw+','+fh;fitIntro();}
  }
  refreshCoins?.();
  if(updateResident)updateResident(dt,api.scene().reduced.matches);
  if(arrival&&!target&&!steps.length){
   const {action,face}=arrival;arrival=null;
   if(face)playerFacing=walkingFacing(face.x-position.x,face.y-position.y,playerFacing);
   action(position);cancelAnimationFrame(raf);raf=requestAnimationFrame(drawPlayer);return;
  }
  if(cv&&!local&&!(view==='battle'&&motion)){let moving=false,dx=0,dy=0,routed=false;
   const area=currentHome?'home':view;
   if(roaming()&&(!isVillage()||dialog.querySelector('.exp-panel').hidden)){
    dx=(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0);
    dy=(keys.has('ArrowDown')||keys.has('s')?1:0)-(keys.has('ArrowUp')||keys.has('w')?1:0);
    if(joystick.input.active){dx=joystick.input.x;dy=joystick.input.y;}
    const old=position;
    const pace=(vx,vy)=>PAINTED_ISLAND?stairPace(area,z.id,old.x,old.y,vx,vy):1;
    if(dx||dy){
     cancelArrival();steps=[];target=null;
     const len=Math.max(1,Math.hypot(dx,dy)),vy=dy/len*22;
     const vx=PAINTED_ISLAND?ladderVelocityX(area,z.id,old.x,old.y,dx/len*16,vy):dx/len*16;
     const time=dt*pace(vx,vy);
     const p={x:old.x+vx*time,y:old.y+vy*time};
     if(canRoam(p))position=p;
     else if(PAINTED_ISLAND&&!currentHome)position=followLaneEdge(fieldLayout(z.id),old,p,isVillage());
     else for(const step of [{x:p.x,y:old.y},{x:old.x,y:p.y}]){
       if((step.x!==old.x||step.y!==old.y)&&canRoam(step)){position=step;break;}
     }
    }else if(target){
     routed=true;
     const tx=target.x-old.x,ty=target.y-old.y,d=Math.hypot(tx,ty);
     if(d>.001){
      const step=Math.min(d,dt*18*pace(tx/d*18,ty/d*18));
      const p=step===d?target:{x:old.x+tx/d*step,y:old.y+ty/d*step};
      if(canRoam(p)){position=p;if(step===d)target=steps.shift()||null;}
      else{cancelArrival();target=null;steps=[];}
     }else target=steps.shift()||null;
    }
    dx=position.x-old.x;dy=position.y-old.y;moving=!!(dx||dy);
    if(isVillage()){
     const [x,y]=fieldLayout(z.id).return;
     if(moving&&(currentHome?crossesHomeDoor(homeFloor(),old,position):Math.hypot(position.x-x,position.y-y)<2.3)){leaveNeighborhood();return;}
    }else{
     if(PAINTED_ISLAND){const [x,y]=fieldLayout(z.id).gate;if(moving&&Math.hypot(position.x-x,position.y-y)<3.5){changeDistrict(true);return;}}
     const [sx,sy]=fieldLayout(z.id).shop,doorway=fieldPoint(z.id,{x:sx,y:sy}),distance=Math.hypot(position.x-doorway.x,position.y-doorway.y);if(distance>7)shopArrivalHeld=false;if(api.openShop&&moving&&distance<3.5&&!shopArrivalHeld){void visitShop();return;}
     const [ex,ey]=fieldLayout(z.id).entry,exitDistance=Math.hypot(position.x-ex,position.y-ey);if(exitDistance>6)exitArrivalHeld=false;if(moving&&exitDistance<3.5&&!exitArrivalHeld){exitArrivalHeld=true;depart();if(!dialog.open)return;}
     const reduced = api.scene().reduced.matches;
     if (!reduced) stepFieldActors(z.id,actors,dt);
     dialog.querySelectorAll('[data-mob]').forEach(el => {
       const a = actors[Number(el.dataset.mob)];
       el.style.left = a.x + '%'; el.style.top = a.y + '%'; el.style.zIndex = Math.round(a.y);
       paintFieldFigure(el.querySelector('.painted-figure'), reduced ? 0 : now/1000 + a.home.x, a.direction !== 3);
     });
    }
   }
   paintFieldFigure(dialog.querySelector('.painted-guardian'), api.scene().reduced.matches ? 0 : now/1000);
   walkPhase=moving?advanceWalkPhase(walkPhase,groundDistance(dx,dy),DISTRICT_STRIDE):0;
   if(moving)playerFacing=walkingFacing(dx,dy,playerFacing);
   const rawGround=PAINTED_ISLAND&&roaming()?walkingGround(area,currentHome?.art??z.id,position.x,position.y,moving,dx,dy):null;
   const ground=rawGround&&walkingPose(cv,rawGround,position.x,position.y,walkPhase,moving,api.scene().reduced.matches,now);
   if(rawGround?.onLadder)playerFacing=2;
   const drawnFacing=stairFacing(cv,rawGround,position,playerFacing,moving,routed,now);
   if(ground&&!currentHome&&api.party&&team().length){
    const groundLayer=(x,y)=>isVillage()?streetActorLayer(z.id,x,y):Math.round(y);
    const poses=followerTrail.follow(z.id+'/'+area,position,playerFacing,ground.height*.78,team(),canRoam);
    fieldFollowers(world,poses,area,z.id,api.scene().reduced.matches,groundLayer,now);
   }
   if(view!=='battle'&&view!=='intro'){
    cv.style.left=(ground?.x??position.x)+'%';cv.style.top=(ground?.y??position.y)+'%';
   }
   if(ground){
    // The feet in this 200px frame are at row 192. The drawing is 166px tall.
    cv.style.height=ground.height*200/166+'%';cv.style.width='auto';
    cv.style.transform='translate(-50%,-96%)';
   }
   cv.style.zIndex=isVillage()&&!currentHome?streetActorLayer(z.id,position.x,position.y):Math.round(view==='battle'?54:ground?.y??position.y);
   const indoor=!!(currentHome&&ground&&worldHeight);
   const c=indoor?roomPlayerContext(cv,ground.height*worldHeight/100*200/166,globalThis.devicePixelRatio):cv.getContext('2d');
   if(!indoor)c.clearRect(0,0,180,200);
   api.scene().drawPlayer(c,api.art(),{x:90,y:192,height:166,moodTop:2,outfit:state().outfit,wand:state().wand,direction:view==='intro'?3:drawnFacing,walking:moving&&!api.scene().reduced.matches,phase:ground?.posePhase??(ground?.stride===undefined?walkPhase:ground.stride*Math.PI)});
   updateData(dialog,'playerFacing',playerFacing);updateData(dialog,'playerX',position.x.toFixed(1));updateData(dialog,'playerY',position.y.toFixed(1));
  }else if(cv&&local&&!presentation){const at=api.scene().toScreen(api.scene().player.x,api.scene().player.y);cv.style.left=at.x+'px';cv.style.top=at.y+'px';}
  raf=requestAnimationFrame(drawPlayer);
 }
 function shell(){
  mixed.hide();
  joystick.reset();dialog.toggleAttribute('data-resident-home',isVillage()&&!!currentHome);
  communityView=null;updateResident=null;refreshCoins=null;
  // Expeditions and their shops are overlays; the underlying scene stays on the island map.
  forestMusic.setArea(local?api.scene()?.area:z.id);
  forestMusic.setBattle(!!run()?.battle);
  motion?.dispose();motion=null;dialog.dataset.resolving=String(resolving);stopAudio();dialog.setAttribute('aria-label',local?'原地挑戰':'區域遠征');dialog.classList.toggle('exp-local',local&&!presentation);dialog.dataset.view=view;dialog.dataset.zone=z.id;dialog.toggleAttribute('data-gate-right',!local&&roaming()&&fieldLayout(z.id).gate?.[0]>50);dialog.innerHTML='<header class="exp-header"><div></div><nav></nav></header><main class="exp-field"><div class="exp-world"><canvas class="exp-player" width="180" height="200" aria-label="我的角色"></canvas><div class="exp-monsters"></div></div></main><section class="exp-panel" aria-live="polite"></section>';
  layoutObserver.disconnect();layoutObserver.observe(dialog);layoutObserver.observe(dialog.querySelector('.exp-panel'));layoutObserver.observe(dialog.querySelector('.exp-header'));
  const regionalFight=PAINTED_ISLAND&&!!run()?.battle;
  dialog.toggleAttribute('data-region-battle',regionalFight);
  dialog.toggleAttribute('data-bridge-duel',regionalFight&&z.id==='bridge'&&currentEnemy(state())?.boss);
  if(!local||regionalFight)dialog.style.setProperty('--zone-scene',`url("${regionalFight?battlefield():PAINTED_ISLAND?(isVillage()&&currentHome?currentHome.art:neighborhoodArt(z.id,isVillage())):z.id==='bud'?api.art().terrain.village.src:'assets/expedition/'+z.scene+'.webp'}")`);
  const e=exp(),p=playerStats(e.level),head=dialog.querySelector('header div');head.innerHTML=`<strong>${z.icon} ${presentation?placeName():z.name}</strong><span>Lv.${e.level}　♥ ${e.hp}/${p.hp}　⚔ ${p.attack}　🛡 ${p.defense}</span><small>✦ ${state().stars}　🥄 ${state().life.nutrition.energy}/100　${experienceLabel(e)}</small>`;
  const nav=dialog.querySelector('nav');nav.append(packButton(),button('🃏',openCards),button('💾 ↩',()=>depart(true)));nav.children[1].ariaLabel='守護者好友卡';nav.children[2].ariaLabel=local?'儲存並離開挑戰':'存檔休息，下次繼續這次遠征';
  const musicButton=button(forestMusic.state().enabled?'♫ 音樂':'♫ 靜音',()=>{document.getElementById('forest-music-toggle')?.click();musicButton.textContent=forestMusic.state().enabled?'♫ 音樂':'♫ 靜音';});musicButton.ariaLabel='背景音樂開關';nav.append(musicButton);
  if(api.profile&&!isVillage())nav.append(api.profile.makeButton({combat:!!run()?.battle,stopHere:stopWalk}));
  const field=dialog.querySelector('.exp-field');field.onclick=event=>{if(event.target.closest('button')||!roaming()||local||isVillage()&&!dialog.querySelector('.exp-panel').hidden)return;const b=field.querySelector('.exp-world').getBoundingClientRect();const point={x:(event.clientX-b.left)/b.width*100,y:(event.clientY-b.top)/b.height*100};if(isVillage()&&(point.x<0||point.y<0||point.x>100||point.y>100))return;if(isVillage()){
   if(!canRoam(point))return;
   cancelArrival();steps=currentHome?homeRoute(homeFloor(),position,point):laneRoute(fieldLayout(z.id),position,point,true);target=steps.shift()||null;
  }else if(PAINTED_ISLAND){steps=laneRoute(fieldLayout(z.id),position,point,isVillage());target=steps.shift()||null;}else target=fieldPoint(z.id,point);dialog.focus({preventScroll:true});};
  if(!local&&roaming())(PAINTED_ISLAND?dialog:field).append(stick);
  if(api.groundCoins && !local && roaming()){
   const area=currentHome?'home/'+z.id+'/'+communityStreets[z.id].homes.indexOf(currentHome):view+'/'+z.id;
   const panel=dialog.querySelector('.exp-panel'),world=field.querySelector('.exp-world');
   const allowed=()=>dialog.open&&roaming()&&(!isVillage()||panel.hidden);
   const near=c=>Math.hypot((position.x-c.x)*1.5,position.y-c.y)<(currentHome?9:6);
   const layer=api.groundCoins.layer(world,{allowed,near,
    position:c=>({x:c.x+'%',y:c.y+'%'}),
    offer:take=>{
     if(!currentHome){
      if(take()&&!isVillage()){
       const wallet=dialog.querySelector('.exp-header div small');
       if(wallet)wallet.textContent=wallet.textContent.replace(/^✦ \d+/,'✦ '+state().stars);
      }
      return;
     }
     stopWalk();panel.hidden=false;panel.replaceChildren();
     const accept=button('收下星幣',()=>{take();stopAudio();panel.hidden=true;panel.replaceChildren();dialog.focus({preventScroll:true});});
     renderDialogue(panel,{name:currentHome.host,text:returnedCoinLine,actions:[accept]});
    }
   });
   refreshCoins=()=>layer(allowed()?area:'');
  }
  cancelAnimationFrame(raf);raf=requestAnimationFrame(drawPlayer);
 }
 function portrait(src,name,cls=''){const img=document.createElement('img');img.src=src;img.alt=name;img.className=cls;img.onerror=()=>{message='圖片暫時載入失敗，可離開後再進入。';};return img;}
 function supplyHint(panel,boss=false){const text=expeditionSupplyHint(state(),z,{boss});if(!text)return;const hint=document.createElement('small');hint.className='exp-supply-hint';hint.textContent=text;panel.append(hint);}
 let travelBag;
 function packButton(){
  const b=button('🎒 背包',openPack);b.setAttribute('aria-label','打開背包');return b;
 }
 function openPack(hungry=false){
  if(resolving||!run()||!dialog.open)return;
  travelBag??=createMapBackpack({id:'expedition-backpack',state,art:api.art,stop:stopWalk,goFarm:api.goFarm});
  travelBag.open({
   foodOnly:!!run().battle||hungry===true,hungry:hungry===true,
   allowFarm:!local&&!run().battle,
   note:run().battle?'戰鬥中吃一份食物會用掉這次攻擊。':'',
   foodDisabled:()=>{
    const b=run()?.battle,e=exp();
    if(!dialog.open||!run()||resolving)return '請稍候';
    if(b&&b.phase!=='attack')return '等待攻擊回合';
    return e.hp>=playerStats(e.level).hp&&state().life.nutrition.energy>=100?'生命與體力已滿':'';
   },
   eat:item=>{
    if(!dialog.open||!run()||resolving)return false;
    return transaction(()=>expeditionFood(state(),item.id,item.kind==='meal'))||(saveFailed?null:false);
   },
   afterEat:recovery=>{message='🥄 '+recovery;render();completeAction('eat',{host:dialog,anchor:'.exp-player'});}
  });
 }
 function render(){
  if(!dialog.open||!z)return;if(saveFailed)message='💾 暫時無法儲存，這次操作未生效。請再試一次。';shell();const panel=dialog.querySelector('.exp-panel'),r=run(),e=exp();if(!r)return;const b=r.battle;
  if(!local&&!b&&roaming()){
   api.travel?.arrived(currentHome?'home:'+z.id+':'+communityStreets[z.id].homes.indexOf(currentHome):(isVillage()?'community:':'field:')+z.id,dialog);
   if(!isVillage())addTravelButton(dialog.querySelector('nav'),api.travel);
  }
  if(isVillage()){
   updateResident=showNeighborhood({party:api.party,level:()=>exp().level,home:currentHome,enter:visitHome,approach,id:z.id,world:dialog.querySelector('.exp-world'),header:dialog.querySelector('header div'),nav:dialog.querySelector('nav'),panel,layout:fieldLayout(z.id),leave:leaveNeighborhood,stop:stopWalk});
   dialog.querySelector('.exp-header nav').append(packButton());
   if(api.profile)dialog.querySelector('.exp-header nav').append(api.profile.makeButton({stopHere:stopWalk}));
   addTravelButton(dialog.querySelector('nav'),api.travel);
   const field=dialog.querySelector('.exp-field');
   if(housing&&!currentHome)mountLots(panel);
   communityView=communityZoom(field,dialog.querySelector('nav'),stopWalk,(x,y)=>field.onclick({target:field,clientX:x,clientY:y}),()=>position,()=>joystick.input.active);
   return;
  }
  if(b){reconcilePartyRound(b,team());view='battle';dialog.dataset.view='battle';const enemy=currentEnemy(state()),area=dialog.querySelector('.exp-field');if(!local||presentation){const hero=dialog.querySelector('.exp-player'),foe=portrait(foeArt(enemy),enemy.name,'exp-foe');area.append(foe,hero);for(const id of team()){
    const ally=partyFigure(id,true);ally.classList.add('party-fighter');ally.classList.toggle('party-ready',b.phase==='attack'&&b.support?.[0]===id);area.append(ally);
   }api.scene().drawPlayer(hero.getContext('2d'),api.art(),{x:90,y:192,height:166,moodTop:2,outfit:state().outfit,wand:state().wand,direction:PAINTED_ISLAND?3:1,walking:false,phase:0});
    const opponent=local?{kind:'local',id:r.encounter,zone:z.id}:enemy.boss?
      {kind:'guardian',id:z.id,beast:!!b.transformed}:{kind:'mob',id:r.monsters[b.slot].art};
    const castContext={outfit:equippedOutfit(state()),opponent};
    motion=mountSparring({hero,foe,characterId:state().companions.active,zone:z,beast:b.transformed,boss:enemy.boss,castContext});
    requestAnimationFrame(fitBattle);
   }
   panel.innerHTML=`${local&&!presentation?'<small>Lv.'+e.level+'　♥ '+e.hp+'/'+playerStats(e.level).hp+'　'+experienceLabel(e)+'</small>':''}<strong>${enemy.boss?'👑 ':''}${enemy.name} · Lv.${enemy.level}</strong><label>♥ ${b.hp}/${enemy.hp}<progress max="${enemy.hp}" value="${b.hp}"></progress></label><p>${message}</p>`;supplyHint(panel);
   if(b.phase==='transform'){
    area.classList.add('exp-transform');
    const ready=button('🛡 準備好了',()=>{if(transaction(()=>acknowledgeTransform(state())))message='獸形：攻擊提升、防禦降低';render();});
    renderDialogue(panel,{name:'👑 '+z.boss,text:z.transform,actions:[ready],details:['♥ '+b.hp+'/'+enemy.hp]});fitBattle();return;
   }
   panel.insertAdjacentHTML('beforeend',`<h2>${b.phase==='attack'?(b.support?.length?'🤝 '+neighborhoods[b.support[0]].resident+'接力':'⚔ 我方攻擊'):'🛡 守住這一回合'}</h2>`);
   if(presentation){void mixed.show(panel,[generation,z.id,b.slot,b.turn].join('-'),(correct,hint)=>resolveAnswer(b,correct,hint),undefined,()=>depart(true));fitBattle();return;}
   if(b.question?.mode==='tone'&&!b.question.sourceId)b.question=null;
   if(b.question)showQuestion(panel,b);else{const retry=button(questionFailed?'↻ 重新載入題目':'⏳ 題目準備中',()=>{questionFailed=false;void prepareQuestion();});retry.dataset.questionLoad='';retry.disabled=loading;panel.append(retry,button('↩ 先離開挑戰',()=>depart(true)));if(!questionFailed)void prepareQuestion();}fitBattle();return;
  }
  if(local){close();return;}view='field';const exit=button('🗺️ ↩',()=>depart(),'exp-return');exit.ariaLabel='離開區域，回大地圖';const [ex,ey]=fieldLayout(z.id).entry;exit.style.left=ex+'%';exit.style.top=ey+'%';dialog.querySelector('.exp-world').append(exit);
  const regional=zoneShop(z.id);
  if(PAINTED_ISLAND){
   const world=dialog.querySelector('.exp-world'),layout=fieldLayout(z.id);
   world.append(doorway('進入'+neighborhoods[z.id].name,layout.gate,()=>changeDistrict(true),'community-gate'));
   if(regional&&api.openShop)world.append(doorway(regional.name,layout.shop,()=>void visitShop(),'painted-shop'));
  }else if(regional&&api.openShop){const door=button('',()=>void visitShop(),'exp-shop-entry'),[sx,sy]=fieldLayout(z.id).shop,at=fieldPoint(z.id,{x:sx,y:sy});door.append(portrait(ZONE_STOREFRONTS[z.id].src,regional.name));const caption=document.createElement('small');caption.textContent=regional.icon+' '+regional.name;door.append(caption);door.ariaLabel='進入'+regional.name;door.style.left=at.x+'%';door.style.top=at.y+'%';dialog.querySelector('.exp-world').append(door);}
  const done=r.monsters.filter(m=>m.done).length;
  if(PAINTED_ISLAND){
   if(dialog.dataset.view==='field'){
    panel.hidden=true;
    const status=dialog.querySelector('.exp-header>div');
    if(message)status.append(Object.assign(document.createElement('small'),{textContent:message}));
    supplyHint(status);
   }
  }else{
   panel.innerHTML=`<strong>${r.complete?'🤝 切磋成功！守護者還在這裡':`小怪 ${done}/${r.monsters.length}　${done===r.monsters.length?'👑 BOSS 出現了':'🔒 BOSS'}`}</strong><p>${message}</p>`;supplyHint(panel);
   if(r.complete){panel.append(button('🃏 看收藏卡',openCards),button('🗺️ 回地圖',()=>depart()));}
  }
  if(visitingBeforeBattle)dialog.querySelector('.exp-header nav').append(button('繼續上次的挑戰',()=>{visitingBeforeBattle=false;enter({resume:true});}));
  const area=dialog.querySelector('.exp-monsters');
  for(let i=0;i<r.monsters.length;i++){const m=r.monsters[i];if(m.done||visitingBeforeBattle)continue;const mob=button('',()=>void begin(i),'exp-mob');mob.dataset.mob=String(i);mob.setAttribute('aria-label','挑戰'+MINIONS[m.art].name);mob.style.left=actors[i].x+'%';mob.style.top=actors[i].y+'%';mob.append(fieldFigure(FIELD_CREATURES[m.art],portrait(`assets/expedition/minions-${m.art}.webp`,MINIONS[m.art].name)));mob.insertAdjacentHTML('beforeend',`<small>${['single','spelling','tone'].indexOf(m.mode)===0?'👂':m.mode==='tone'?'♫':'🧩'} ${MINIONS[m.art].name}</small>`);area.append(mob);}
  const fieldOffer=!local&&view==='field'&&api.chapter?.fieldAudience?.(z.id);
  if(fieldOffer||done===r.monsters.length){
   const spar=()=>{view='intro';renderIntro();};
   const boss=button('',()=>{if(!fieldOffer){spar();return;}stopWalk();
    api.chapter.visit(z.id,{after:()=>{if(dialog.open&&view==='field'){render();dialog.focus({preventScroll:true});}},spar:!visitingBeforeBattle&&done===r.monsters.length?spar:null});
   },'exp-mob exp-boss');
   const layout=fieldLayout(z.id),trail=layout.trails?.[0];
   const [bx,by]=fieldOffer&&z.id==='bud'&&PAINTED_ISLAND?[34.8,72.5]:fieldOffer&&trail?.[2]?trail[1].map((n,i)=>n*.4+trail[2][i]*.6):layout.boss;
   const anchor=fieldPoint(z.id,{x:bx,y:PAINTED_ISLAND?by:Math.max(69,by)});
   // High platforms need extra space above the figure for the field controls.
   if(PAINTED_ISLAND){
    boss.style.setProperty('--guardian-headroom',(anchor.y-9)+'vh');
    if(z.id==='shell'||z.id==='whale')boss.style.setProperty('--guardian-size',z.id==='whale'?'35vh':'31vh');
   }
   boss.style.left=anchor.x+'%';boss.style.top=anchor.y+'%';boss.style.zIndex=Math.round(anchor.y);
   const friend=bossIsFriend(state(),z.id);
   boss.ariaLabel=(friend?'找好友切磋：':'與守護者切磋：')+z.boss;
   if(fieldOffer){boss.dataset.questHost=z.id;boss.ariaLabel='和'+z.boss+'說話';boss.style.setProperty('--guardian-size','22vh');}
   boss.append(fieldFigure(z.id,portrait(z.human,z.boss),true));
   boss.insertAdjacentHTML('beforeend',`<small>${fieldOffer?'💬':friend?'🤝':'👑'} ${z.boss}${fieldOffer?'・說話':''}</small>`);
   area.append(boss);
  }
 }
 async function visitShop(){if(!api.openShop||local||view!=='field'||run()?.battle)return;shopArrivalHeld=true;const token=++generation;stopWalk();cancelAnimationFrame(raf);stopAudio();dialog.close();api.stop();const restore=()=>{if(token!==generation)return;dialog.showModal();view='field';render();};try{if(await api.openShop(z.id,restore)===false)restore();}catch{restore();message='商店暫時沒開好，請再試一次';render();}}
 function mountLots(panel){
  const world=dialog.querySelector('.exp-world'),nav=dialog.querySelector('.exp-header nav');
  const id=z.id,entry=document.createElement('button');
  entry.type='button';entry.className='estate-nav';entry.ariaLabel='我的房子';entry.textContent='🏡';
  nav.append(entry);
  async function start(open=false){
   if(entry.disabled)return;
   entry.disabled=true;
   try{
    const m=await import(new URL('./district-homes.bundle.js?v=20261229-studio2',location.href).href);
    if(!dialog.open||!world.isConnected)return;
    await m.connectLots({world,entry,panel,host:dialog,id,street:neighborhoods[id].name,zone:z.name,
     map:neighborhoodArt(id,true),stop:stopWalk,bridge:housing,art:districtArt(api),toast:api.toast,open});
   }catch{
    entry.disabled=false;entry.onclick=()=>start(true);
    if(open)api.toast('房屋暫時沒載好，請再點一次。');
   }
  }
  void start();
 }
 function renderIntro(){
  view='intro';render();view='intro';
  const panel=dialog.querySelector('.exp-panel'),r=run(),stats=enemyStats(z,true);
  const text=bossIsFriend(state(),z.id)?z.friendIntro:z.intro;
  const fight=button('🤝 開始切磋',()=>void begin(r.monsters.length));
  const back=button('繼續探索',()=>{view='field';render();});
  renderDialogue(panel,{name:'👑 '+z.boss,text,actions:[back,fight],
   details:['♥ '+stats.hp+'　⚔ '+stats.attack+'　🛡 '+stats.defense+'　· 獸形不回滿生命',expeditionSupplyHint(state(),z,{boss:true})]});
  requestAnimationFrame(fitIntro);
 }
 async function begin(slot){if(loading||!run()||run().battle)return;stopWalk();
  if(api.needFood?.(true,()=>openPack(true),dialog))return;
  const token=generation;loading=true;const allowed=await (globalThis.ForestAccess?.check()??true);if(token!==generation)return;loading=false;if(!allowed||!dialog.open)return;if(slot===run().monsters.length){loading=true;try{await preloadGuardianArt(z);}catch{if(token!==generation)return;message='圖片還沒載入，請再點一次挑戰。';loading=false;if(dialog.open)render();return;}if(token!==generation)return;loading=false;if(!dialog.open)return;}
  if(api.needFood?.(true,()=>openPack(true),dialog))return;
  if(transaction(()=>startExpeditionBattle(state(),slot))){mixed.reset();view='battle';message='';await startStage(render);}else{if(!saveFailed)message='這場挑戰已變動，請重新選擇。';render();}}
 async function prepareQuestion(){
  const b=run()?.battle;if(!b||b.question||loading||b.phase==='transform')return;loading=true;const token=generation;const retry=dialog.querySelector('[data-question-load]');if(retry){retry.disabled=true;retry.textContent='⏳ 題目準備中';}
  try{const mode=currentEnemy(state()).mode,{deck,pool}=await encounterDeck({mode,level:z.index===0?1:2,hp:1}),q=deck[0];
   if(token!==generation)return;if(run()?.battle!==b){questionFailed=true;message='進度已更新，請重新載入題目。';return;}
   let choices,answer;if(mode==='tone'){choices=[1,2,3,4,5].map((n,i)=>({label:['—','ˊ','ˇ','ˋ','˙'][i],value:String(n)}));answer=String(q.tone);}
   else{answer=q.label;const others=[...new Set(pool.map(x=>x.label).filter(x=>x!==answer))].sort(()=>Math.random()-.5).slice(0,3);choices=[answer,...others].sort(()=>Math.random()-.5).map(x=>({label:x,value:x}));}
   let extra=mode==='tone'?{sourceId:q.sourceId,bankVersion:q.bankVersion,targetIndex:q.targetIndex,targetCharacter:q.targetCharacter}:{};if(mode==='spelling'){const parts=spellingParts(q),pick=spellingChoices(q,pool);choices=pick.initial.map(x=>({label:x||'∅',value:x}));answer=parts.initial;extra={part:'initial',initial:parts.initial,finalAnswer:parts.final,finalChoices:pick.final.map(x=>({label:x||'∅',value:x}))};}
   if(!transaction(()=>{b.question={mode,audio:q.audio,label:q.label,answer,choices,...extra};return true;}))questionFailed=true;
  }catch{questionFailed=true;message='題目暫時載入失敗，按 👂 再試一次。';}finally{if(token===generation){loading=false;if(dialog.open)render();}}
 }
 function showQuestion(panel,b){
  const q=b.question,listen=button('🔊 聽題目',()=>{const release=forestMusic.hold();stopAudio();const current=new Audio(audioSource(q.audio));audio=current;const finish=forestMusic.protect(current);releaseQuestionMusic=finish;release();current.play().then(()=>{if(audio!==current){current.pause();finish();}}).catch(()=>{finish();if(audio!==current)return;message='音訊未播放，請再點一次喇叭。';const hint=document.createElement('p');hint.textContent=message;panel.append(hint);});});panel.append(listen);
  if(q.mode==='tone')appendToneTarget(panel,q);
  if(q.mode==='spelling')panel.append(document.createTextNode((q.part==='final'?(q.initial||'∅'):'□')+' ＋ □'));
  const grid=document.createElement('div');grid.className='exp-answers';panel.append(grid);
  for(const choice of q.choices)grid.append(button(choice.label,async()=>{
   if(resolving||run()?.battle!==b||b.question!==q)return;
   if(q.mode==='spelling'&&q.part==='initial'&&choice.value===q.answer){transaction(()=>{q.part='final';q.answer=q.finalAnswer;q.choices=q.finalChoices;return true;});render();return;}
   return resolveAnswer(b,choice.value===q.answer,'再聽一次：'+q.answer);
  }));
 }
 async function resolveAnswer(b,correct,hint){
   if(resolving||run()?.battle!==b)return;
   const before=battleSnapshot(state()),previousLevel=before.level,previousPhase=b.phase,enemyName=currentEnemy(state()).name;const result=transaction(()=>answerExpedition(state(),correct,Math.random,team()));if(!result){if(saveFailed)render();return;}
   if(presentation)mixed.hide();
   const after=battleSnapshot(state());
   if(motion){resolving=true;dialog.dataset.resolving='true';dialog.focus({preventScroll:true});dialog.scrollTop=0;dialog.querySelectorAll('button').forEach(el=>el.disabled=true);const token=generation;const completed=await motion.play(result);resolving=false;dialog.dataset.resolving='false';if(!completed||token!==generation||!dialog.open)return;}
   message=result.correct?(result.won?`🎉 ✦ +${result.stars}　EXP +${result.xp}`:'✓ 很棒！'):hint;
   if(presentation&&(result.won||result.lost)){
    stopAudio();forestMusic.setBattle(false);
    const notices=[];
    if(result.newFriend)notices.push('🃏 '+z.boss+' 成為好友了，已取得好友卡！');
    if(result.gift||result.giftOwned){const gift=FURNITURE.find(f=>f.id===(result.gift||result.giftOwned));if(gift)notices.push('🎁 '+gift.name+(result.gift?' 已加入收藏。':' 已收藏。'));}
    if(local&&result.won)localWon?.();
    presentation.show({before,after,result,enemy:enemyName,place:placeName(),keepsake:notices.join('　'),returnHint:result.lost?'回暖陽村休息，吃點東西補充體力。':'',
     drawHero:cv=>api.scene().drawPlayer(cv.getContext('2d'),api.art(),{x:78,y:151,height:143,outfit:state().outfit,wand:state().wand,direction:0,walking:false,phase:0}),
     onReturn:()=>{if(result.lost){close();return api.defeated();}if(local){close();return;}message=notices.join('　');view='field';render();}
    });return;
   }
   if(result.lost){close();api.defeated();return;}if(local&&result.won){const callback=localWon;close();callback?.();completeAction(exp().level>previousLevel?'level':'win',{detail:'✦ +'+result.stars+'　EXP +'+result.xp});return;}if(local&&result.correct&&previousPhase==='attack')api.scene().castAt=performance.now();if(result.newFriend)message='🤝 '+z.boss+' 成為好友了！好友卡已加入收藏。';else if(result.friend)message='🤝 切磋成功！下次再一起練習吧。';if(result.gift)message+=' 🎁 '+FURNITURE.find(f=>f.id===result.gift)?.name+'，已放入家具收藏！';else if(result.giftOwned)message+=' 🎁 這份紀念品已收藏。';view=run().battle?'battle':'field';render();completeAction(result.card?'card':result.friend?'spar':result.won?(exp().level>previousLevel?'level':'win'):result.correct?(previousPhase==='attack'?'attack':'defend'):'retry',{host:dialog,anchor:'.exp-player',detail:result.won?'✦ +'+result.stars+'　EXP +'+result.xp+(exp().level>previousLevel?'　Lv.'+exp().level:''):undefined});
 }
 async function open(id,{approved=false,place=null}={}){
  if(opening||dialog.open||api.blocked())return;loading=false;local=false;localWon=null;dialog.classList.remove('exp-local');z=zoneById(id);if(!z)return;generation++;message='';questionFailed=false;api.stop();
  visitingBeforeBattle=false;
  if(api.chapter?.fieldAudience?.(id)&&(!place||place.id==='field:'+id)){
   visitingBeforeBattle=!!exp().runs[id]?.battle;enter({resume:true});
   return;
  }
  if(place?.zone===id&&!run()?.battle){
   enter({resume:!run()?.complete});
   if(dialog.open)await goWithin(place);
   return;
  }
  // Show a local confirmation before entering an over-level area, without charging.
  if(!approved&&exp().level+2<z.level){dialog.dataset.view='warning';dialog.showModal();dialog.innerHTML=`<section class="exp-warning"><h2>${z.icon} ${z.name}</h2><p>建議 Lv.${z.level}～${z.maxLevel}，你目前 Lv.${exp().level}。</p><p>這裡的敵人很強，記得帶料理。</p></section>`;const box=dialog.querySelector('section');box.append(button('⚔ 仍要前往',chooseVisit),button('↩',close));}else chooseVisit();
 }
 function chooseVisit(){
  const offer=api.chapter?.audience(z.id);
  if(offer){if(!dialog.open)dialog.showModal();dialog.dataset.view='resume';
    dialog.replaceChildren();const box=document.createElement('section');box.className='exp-warning';dialog.append(box);
    const title=document.createElement('h2');title.textContent=z.name;box.append(title);
    box.append(button('💬 '+offer,()=>{const id=z.id;close();api.chapter.visit(id);}),button('前往原野',continueVisit),button('↩ 回地圖',close));return;
  }
  continueVisit();
 }
 function continueVisit(){
  const r=run();if(r&&(r.battle||!r.visitClosed&&r.monsters.some(m=>m.done))){
   if(!dialog.open)dialog.showModal();dialog.dataset.view='resume';dialog.innerHTML=`<section class="exp-warning"><h2>💾 上次的探險</h2><p>已完成 ${r.monsters.filter(m=>m.done).length}／${r.monsters.length} 隻小怪</p>${r.battle?'<p>繼續挑戰不會重扣體力；重新探險會放棄這場進度。</p>':''}</section>`;
   const box=dialog.querySelector('section');box.append(button('▶ 繼續上次',()=>enter({resume:true})),button('🌱 重新探險・'+r.monsters.length+'隻小怪',()=>enter({restart:true})),button('↩',close));return;
  }enter();
 }
 function enter(options){if(!transaction(()=>enterExpedition(state(),z.id,Math.random,options))){api.toast(saveFailed?message:'🥄 先吃點東西');close();return;}if(!dialog.open)dialog.showModal();view=run().battle?'battle':'field';const [px,py]=fieldLayout(z.id).spawn;position=fieldPoint(z.id,{x:px,y:py});playerFacing=2;exitArrivalHeld=true;shopArrivalHeld=false;actors=makeFieldActors(z.id,run().monsters.length);target=null;if(run().battle)void startStage(render);else render();}
 async function openEncounter(area,id,onWon){if(opening||dialog.open||api.blocked())return;
  // Resuming the same paid fight is free, even at zero energy.
  const prior=exp().runs['local-'+area];
  if(!(prior?.battle&&prior.encounter===id)&&api.needFood?.(true))return;
  opening=true;const entry=generation;
  visitingBeforeBattle=false;
  try{if(!(await(globalThis.ForestAccess?.check()??true))||entry!==generation||dialog.open||api.blocked())return;loading=false;message='';questionFailed=false;local=true;localWon=onWon;
   if(!transaction(()=>enterLocalEncounter(state(),area,id))){local=false;if(!saveFailed&&api.needFood?.(true))return;api.toast(saveFailed?message:'未完成的挑戰可點原來的小怪繼續。');return;}
   z=expeditionZone(exp());generation++;api.stop();view='battle';await startStage(()=>{dialog.showModal();render();});
  }finally{opening=false;}
  }
 dialog.addEventListener('close',()=>{if(!dialog.open&&!document.getElementById('island-shop')?.open)api.travel?.arrived(api.scene()?.area);});
 // In the private tour a narrow viewport can hide the far end of a path.
 // Only walk along the same lanes used for a tap on the ground. Entering
 // a destination and inviting its resident still require separate taps.
 function followGuidePath(where){
  if(!globalThis.guideTrial?.current()||!canTravel()||currentHome||!dialog.querySelector('.exp-panel')?.hidden)return;
  const layout=fieldLayout(z.id);
  const goal=where==='gate'&&!isVillage()?layout.gateApproach:
   where==='return'&&isVillage()?layout.villageSpawn:null;
  if(!goal)return;
  stopWalk();
  steps=laneRoute(layout,position,{x:goal[0],y:goal[1]},isVillage());
  target=steps.shift()||null;
 }
 return {open,openEncounter,openCards,close,leaveForMap,goWithin,pauseTravel:stopWalk,followGuidePath,get walking(){return !!(target||arrival);},get canTravel(){return canTravel();},get currentZone(){return z?.id;},get localBattle(){return dialog.open&&local&&!presentation;},get busy(){return dialog.open||cards.busy;}};
}
