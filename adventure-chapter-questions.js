import {encounterDeck,challengeChoices,expectedAnswer,TONES} from './adventure-encounters.js';
import {studentAccess} from './adventure-island-study.js?v=20261212-retakes1';
import {answer as mathAnswer,hint as mathHint} from './arithmetic-core.js';
import {islandMathChoices} from './adventure-arithmetic-scope.js';
import {QUESTS} from './adventure-chapter-model.js';
import {reviewQuestion,checkTone} from './adventure-baisha-readings.js';

const story={
 echo:['木匠阿公說的「巷港」，哪一種交通工具能通過？',['帆船','火車'],'帆船'],
 flags:['哪一朵浪花是冰鏡女爵做出來的？',['一直不動的','隨風起伏的'],'一直不動的'],
 guide:['船燈亮了，安全旗也插好了。帶大家走哪裡？',['兩面旗之間','礁石外面'],'兩面旗之間']
};
export function guidedQuestion(){
 const signs=['✦','☾','☀'];
 const chosen=signs[Math.floor(Math.random()*signs.length)];
 return {prompt:'跟引路星做一次。點亮「'+chosen+'」。',choices:signs,answer:chosen,audio:'',guide:true};
}
export async function nextQuestion(id,signal){
 const mode=id==='empress'?'tone':id==='fog'?'single':QUESTS.find(q=>q.id===id)?.mode;
 if(story[mode]){
   const [prompt,choices,answer]=story[mode];return {prompt,choices,answer,audio:''};
 }
 if(mode==='reading'||mode==='math'){
   const access=studentAccess(),items=await access.load(mode,signal);if(!access.current())throw Error('session_changed');
   if(!items.length)return guidedQuestion();
   const q=items[0];
   if(mode==='math')return {prompt:q.prompt,hint:mathHint(q.q),answer:String(mathAnswer(q.q)),choices:islandMathChoices(mathAnswer(q.q),q.max),audio:''};
   const {bopomofo:answer}=reviewQuestion({...q,mode:'reading'});
   const alternatives=[...new Set(items.slice(1).flatMap(item=>{
     try{return [reviewQuestion({...item,mode:'reading'}).bopomofo];}
     catch(e){if(e.code==='baisha_reading_review')return [];throw e;}
   }).filter(s=>s!==answer))];
   if(!alternatives.length){const stem=answer.replace(/[ˊˇˋ˙]/g,'');for(const mark of ['','ˊ','ˇ','ˋ'])if(stem+mark!==answer)alternatives.push(stem+mark);}
   const choices=[answer,...alternatives.slice(0,3)].sort((a,b)=>a.localeCompare(b,'zh-Hant'));
   return {prompt:'替「'+q.word+'」裡的「'+q.character+'」拼出讀音。',word:q.word,keys:[...new Set(choices.join('').replace(/[ˊˇˋ˙]/g,'')+'ㄅㄆㄧㄡ')].slice(0,16),choices,answer,audio:''};
 }
 const {deck,pool}=await encounterDeck({mode,level:2,hp:1}),q=deck[0];
 if(mode==='tone'){
   checkTone(q);
   const position=Array.from(q.label).filter(ch=>ch===q.targetCharacter).length>1?'第'+(q.targetIndex+1)+'字':'';
   return {prompt:'聽「'+q.label+'」，'+position+'「'+q.targetCharacter+'」是第幾聲？',answer:String(q.tone),choices:TONES.map(x=>x.value.toString()),audio:q.audio};
 }
 const round={deck,pool,spec:{mode,level:2},index:0};
 if(mode==='spelling')round.part='final';
 return {prompt:mode==='spelling'?'聽聽看，選出後面的韻。':'聽聽看，是哪個注音？',choices:challengeChoices(round).map(x=>x.value),answer:expectedAnswer(round),audio:q.audio};
}
