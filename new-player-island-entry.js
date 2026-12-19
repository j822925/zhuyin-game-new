// Used only in the separate guide bundle. The normal island store is never opened.
import {freshState,sanitizeState} from './adventure-model.js';
import {mountAdventureTutorial} from './adventure-tutorial.js';
import {mixedSource} from './adventure-mixed-questions.js';
import {practiceHost} from './new-player-route.js';
import {createJourney} from './new-player-journey.js';
const trial=globalThis.guideTrial;
if(!trial?.current()||document.body.dataset.guideStage!=='island')throw Error('guide_only');
let raw;
try{raw=JSON.parse(trial.disk.getItem('island'))}catch{}
if(!raw){
 raw=freshState();
 raw.stars=0;
 raw.layout=raw.layout.filter(item=>item.id!=='plant');
}
const received=trial.earned();
const journey=createJourney(trial.disk);
let value=sanitizeState(raw);
value.stars+=Math.max(0,received-(Number(raw.guideAwarded)||0));
// The guide's private seat and save are deliberately unrelated to the
// plaza's login. Both battle screens use the approved, read-only source.
function guideStudyAccess(){
 const current=()=>globalThis.ForestStudent===player&&trial.current();
 return {current,read:trial.readBattle,preferHanzi:journey.wantHanzi};
}
const player={
 guideStudyAccess,
 guideVisits:practiceHost(trial.current,freshState),
 guideQuestionSource:()=>mixedSource(guideStudyAccess()),
 preview:true,classId:'guide',seat:'990001',cards:['rabbit','fox'],
 get state(){return value;},get currentState(){return value;},
 save(state){
  if(!trial.current())return false;
  value={...state,guideAwarded:received};
  try{trial.disk.setItem('island',JSON.stringify(value));return true;}catch{return false;}
 },
 async flush(){return trial.current();}
};
globalThis.ForestStudent=player;
globalThis.ForestAccess={check:async()=>trial.current()};
export function attachTour(getContext){
 return mountAdventureTutorial({getContext,journey,identity:{classId:'guide',studentId:player.seat},preview:true,storage:trial.disk});
}
