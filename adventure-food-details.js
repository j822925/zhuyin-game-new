import {playerStats} from './adventure-expedition-model.js';
import {foodRecovery,MAX_ENERGY} from './adventure-food-model.js';

function label(tag,className,text){
 const node=document.createElement(tag);
 node.className=className;
 node.textContent=text;
 return node;
}

export function foodVitals(state,hp=state.expedition.hp){return {energy:state.life.nutrition.energy,hp,maxHP:playerStats(state.expedition.level).hp};}
export const foodIsFull=v=>v.energy>=MAX_ENERGY&&v.hp>=v.maxHP;
export const foodChangeText=(a,b)=>'體力 +'+Math.max(0,b.energy-a.energy)+'、生命 +'+Math.max(0,b.hp-a.hp);
export function foodDetails(food,quantity,v){
 const details=document.createElement('span');
 details.className='food-details';
 const heading=document.createElement('span');
 heading.className='food-heading';
 heading.append(label('strong','food-name',food.name),label('small','food-stock',quantity+' 份'));
 const effects=document.createElement('span');
 effects.className='food-effects';
 effects.append(label('strong','food-energy','體力 +'+food.energy));
 effects.append(label('strong','food-hp','生命 +'+food.hp));
 const gain=foodRecovery(food,v.energy,v.hp,v.maxHP);
 if(gain.energy<food.energy||gain.hp<food.hp)effects.append(label('small','food-limit',foodIsFull(v)?'體力和生命都滿了':'這次可補 體力 +'+gain.energy+'、生命 +'+gain.hp));
 details.append(heading,label('span','food-description',food.description),effects);
 return details;
}
