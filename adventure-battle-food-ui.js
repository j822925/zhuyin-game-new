import {RAW_FOOD,RECIPES} from './adventure-food-model.js';
import {CROPS} from './adventure-life-model.js';
import {lifeStamp} from './adventure-life-art.js';
import {ensureHomeArt} from './adventure-home-art.js';

function foodPicture(art,item,cooked){
  const key=item.atlas||(cooked?'cooking':'life');
  const picture=document.createElement('span');
  picture.className='exp-food-picture';
  picture.setAttribute('aria-hidden','true');
  picture.textContent=item.icon||(cooked?'🍲':'🌱');
  function paint(){
   const atlas=art?.[key],cell=atlas?.cells?.[item.art];
   if(!cell)return;
   const canvas=document.createElement('canvas');
   canvas.width=144;canvas.height=108;
   const height=Math.min(104,140*cell.h/cell.w);
   lifeStamp(canvas.getContext('2d'),atlas,item.art,72,(108+height)/2,height,140);
   picture.replaceChildren(canvas);
  }
  if(art?.[key])paint();
  else if(art&&item.atlas)void ensureHomeArt(art,[key]).then(()=>{if(picture.isConnected)paint();}).catch(()=>{});
  return picture;
 }

export function fillBattleFoodGrid(grid,life,art,onChoose){
 for(const cooked of [false,true]){
  const inventory=cooked?life.nutrition.meals:life.harvest;
  for(const [id,food] of Object.entries(cooked?RECIPES:RAW_FOOD)){
   const count=inventory[id];
   if(!count)continue;
   const card=document.createElement('button');
   card.type='button';card.className='exp-food-card';
   card.onclick=()=>onChoose(id,cooked);
   const name=document.createElement('span'),quantity=document.createElement('small');
   name.textContent=food.name;quantity.textContent='×'+count;
   card.setAttribute('aria-label','吃一份'+food.name+'，剩下 '+count+' 份');
   const spoon=document.createElement('span');spoon.className='food-spoon';spoon.textContent='🥄 吃';
   card.append(foodPicture(art,cooked?food:CROPS[id],cooked),name,quantity,spoon);
   grid.append(card);
  }
 }
}
