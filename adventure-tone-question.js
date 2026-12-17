import {validateBank,poolFor} from './tone-core.js';
import {toneContextOK} from './adventure-word-context.js';
import {createQuestionLoader} from './adventure-question-loader.js';
const loadBank=createQuestionLoader('tone-questions.json?v=20261011-teacher1',data=>{
 const bank=validateBank(data);
 return {version:bank.version,pool:poolFor(bank,'all','all').filter(q=>toneContextOK(q))};
});
export function toneTargetQuestion(q,index,version){
 if(!toneContextOK(q))throw Error('聲調題讀音待核');
 const chars=[...q.text];
 if(!Number.isInteger(index)||index<0||index>=chars.length)throw Error('聲調字位有誤');
 return {id:q.id+':'+index,sourceId:q.id,bankVersion:version,label:q.text,audio:q.audioUrl+'?v='+encodeURIComponent(q.audioVersion||version),tone:q.lexicalTones[index],targetIndex:index,targetCharacter:chars[index]};
}
export async function teacherToneDeck(count=1,rng=Math.random){
 const {version,pool}=await loadBank();
 if(!pool.length)throw Error('沒有可用的老師聲調題');
 const deck=[];
 for(let i=0;i<count;i++){const q=pool[Math.floor(rng()*pool.length)];deck.push(toneTargetQuestion(q,Math.floor(rng()*[...q.text].length),version));}
 return {deck,pool};
}
export function toneTargetLabel(q){
 const chars=[...q.label],ch=chars[q.targetIndex];
 const position=chars.indexOf(ch)===chars.lastIndexOf(ch)?'':'第'+(q.targetIndex+1)+'個字';
 return position+'「'+ch+'」';
}
export function appendToneTarget(host,q){
 host.classList.add('forest-tone-panel');
 const line=document.createElement('div');line.className='forest-tone-target';
 [...q.label].forEach((char,i)=>{const node=document.createElement(i===q.targetIndex?'mark':'span');node.textContent=char;line.append(node);});
 const hint=document.createElement('small');hint.textContent='選'+toneTargetLabel(q)+'的聲調';
 host.append(line,hint);
}
