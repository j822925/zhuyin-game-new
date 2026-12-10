import {MAX_ENERGY} from './adventure-food-model.js';

function label(tag,className,text){
 const node=document.createElement(tag);
 node.className=className;
 node.textContent=text;
 return node;
}

export function foodDetails(food,quantity,currentEnergy){
 const details=document.createElement('span');
 details.className='food-details';
 const heading=document.createElement('span');
 heading.className='food-heading';
 heading.append(label('strong','food-name',food.name),label('small','food-stock',quantity+' 份'));
 const effects=document.createElement('span');
 effects.className='food-effects';
 effects.append(label('strong','food-energy','體力 +'+food.energy));
 const room=Math.max(0,MAX_ENERGY-currentEnergy);
 if(room<food.energy){
  effects.append(label('small','food-limit',room?'這次可補 '+room+' 點':'體力已滿'));
 }
 details.append(heading,label('span','food-description',food.description),effects);
 return details;
}
