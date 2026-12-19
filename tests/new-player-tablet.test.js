import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTrial,lessons} from '../new-player-model.js';
import {freshState} from '../adventure-model.js';
import {tutorialFurnitureChoice} from '../adventure-tutorial-model.js';

function storage(){
 const map=new Map();
 return {key:i=>Array.from(map.keys())[i]??null,get length(){return map.size;},
  getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)};
}
test('first practice of each kind earns a single trial star across visits',()=>{
 const disk=storage(),tab=storage(),trial=createTrial(disk,tab,()=>true);
 assert.deepEqual(trial.claimed(),[]);
 for(const {id} of lessons){
  assert.equal(trial.earn(id),true);
  assert.equal(createTrial(disk,tab,()=>true).earn(id),false);
 }
 assert.equal(trial.earn('exam'),false);assert.equal(trial.claimed().length,6);
});
test('restart retires old callbacks and keeps real game, login, scores and demo data intact',()=>{
 const disk=storage(),tab=storage(),trial=createTrial(disk,tab,()=>true);
 for(const name of ['island','wallet','role','marks','teacher'])disk.setItem(name,'existing');
 tab.setItem('session','stay');trial.disk.setItem('island','guide');trial.session.setItem('session','practice');
 trial.earn('spelling');assert(trial.reset());
 const fresh=createTrial(disk,tab,()=>true);
 assert.equal(trial.current(),false);assert(!trial.reset());assert(!trial.earn('tone'));
 trial.disk.setItem('island','late');
 assert.equal(fresh.disk.getItem('island'),null);assert.deepEqual(fresh.claimed(),[]);
 assert.equal(fresh.session.getItem('session'),null);assert.equal(tab.getItem('session'),'stay');
 for(const name of ['island','wallet','role','marks','teacher'])assert.equal(disk.getItem(name),'existing');
});
test('a change of owner blocks new awards, saves and resets',()=>{
 const disk=storage(),tab=storage();let signedIn=true;
 const trial=createTrial(disk,tab,()=>signedIn);
 trial.earn('tone');signedIn=false;
 assert(!trial.earn('reading'));assert(!trial.reset());assert.deepEqual(trial.claimed(),[]);
 signedIn=true;assert.deepEqual(trial.claimed(),['tone']);
});
test('trial practice awards and first clears stay separate, with no duplicate round credit',()=>{
 const trial=createTrial(storage(),storage(),()=>true);
 const example={stage:'single',round:'example',stars:2};
 assert.equal(trial.credit(example),2);
 assert.equal(trial.credit(example),0);
 assert.equal(trial.earn('single'),true);
 assert.equal(trial.earned(),3);
 assert.equal(trial.credit({stage:'tone',round:'advanced',correct:10,total:10,advanced:true}),3);
 assert.equal(trial.credit({stage:'tone',round:'basic',correct:5,total:10,advanced:false}),1);
 assert.equal(trial.earned(),7);
});
test('the trial uses a plant from inventory, with no additional starter coins',()=>{
 const s=freshState();s.layout=s.layout.filter(x=>x.id!=='plant');s.stars=0;
 assert.equal(tutorialFurnitureChoice(s).id,'plant');
 assert(s.furnitureOwned.includes('plant'));assert(!s.layout.some(x=>x.id==='plant'));
});
