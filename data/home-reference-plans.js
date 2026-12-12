import {FURNITURE,freshState,placeFurniture,layoutFor} from '../adventure-model.js';
import {HOME_STYLES,furnitureFor} from './home-furniture.js';
import {floorPosition} from '../home-spatial-model.js';
import {wallPosition} from './home-wall-furniture.js';
import {planSurfacePlacement} from '../furniture-surfaces.js';

export const REFERENCE_ROOMS={corner:'展示角',room:'客廳',kitchen:'廚房',bedroom:'臥室',bathroom:'衛浴'};
const themes={
 daisy:['sofa','bed','daisy-stove','daisy-complete-tub','daisy-complete-toilet'],
 fox:['fox-sofa','fox-bed','fox-stove','fox-complete-tub','fox-complete-toilet'],
 moon:['moon-sofa','moon-bed','moon-stove','moon-complete-tub','moon-complete-toilet'],
 honey:['honey-sofa','honey-bed','honey-range','honey-tub','honey-toilet'],
 ocean:['ocean-complete-sofa','ocean-bed','ocean-complete-stove','ocean-tub','ocean-toilet'],
 berry:['berry-sofa','berry-bed','berry-complete-stove','berry-tub','berry-toilet']
};
export function referenceRoom(style,room){
 const lesson=REFERENCE_ROOMS[room],theme=HOME_STYLES.find(s=>s.id===style);
 if(!theme||!lesson)return null;
 const area=room==='corner'?'room':room,state=freshState();
 state.layout=[];state.kitchenLayout=[];state.bedroomLayout=[];state.bathroomLayout=[];
 const list=[],problems=[];
 function put(id,position){
   const f=furnitureFor(id);if(!f){problems.push(id);return;}
   if(!state.furnitureOwned.includes(id))state.furnitureOwned.push(id);
   if(!placeFurniture(state,id,position,undefined,area)){problems.push(id);return;}
   list.push(id);
 }
 function ground(id,x,y,turn){put(id,{x,y,...(turn===undefined?{}:{turn})});}
 function wall(id,x,y){put(id,wallPosition({x,y},furnitureFor(id),area));}
 function back(id,x){put(id,floorPosition({x,y:405},furnitureFor(id),{auto:true,area}));}
 function top(id,on,index,offsetX,turn){
   const layout=layoutFor(state,area),host=layout.find(p=>p.id===on);
   if(!host){problems.push(id);return;}
   const plan=planSurfacePlacement(id,host,index,layout,FURNITURE,undefined,{offsetX});
   if(!plan.ok){problems.push(id);return;}
   put(id,turn===undefined?plan.position:{...plan.position,turn});
 }
 const [sofa,bed,stove,tub,toilet]=themes[style],shelf='display-'+style+'-shelves',consoleId='display-'+style+'-console',hanging='display-'+style+'-wall';
 const stock='collection-'+style+'-',vase='workshop-clay-vase',plant='workshop-moss-cloche';
 const rug=({daisy:'rug',moon:'moon-rug',fox:'fox-rug',berry:'berry-flower-rug'})[style]||style+'-complete-rug';
 const sink=({daisy:'daisy-sink',ocean:'ocean-vanity'})[style]||style+'-complete-sink';
 if(room==='corner'){wall(hanging,855,280);top(vase,hanging,1,-40);top(plant,hanging,2,38);}
 if(room==='room'){
   ground(rug,580,638);back(shelf,310);top(vase,shelf,1,-40);top('workshop-puffin',shelf,2,35);
   ground(stock+'tv-stand',810,505,7);top('collection-port-1',stock+'tv-stand',0,0,7);
   ground(sofa,445,610,3);ground('workshop-velvet-stool',847,607);
 }
 if(room==='kitchen'){
   back(stove,345);back(consoleId,650);top('collection-port-3',consoleId,0,-54);top('collection-port-4',consoleId,0,44);
   back(style==='daisy'?'daisy-fridge':style+'-complete-fridge',930);
   ground(stock+'dining-table',710,595);ground(stock+'dining-chair',855,590,7);
 }
 if(room==='bedroom'){
   ground(rug,570,645);ground(bed,390,516);wall(hanging,865,266);top('workshop-puffin',hanging,1,-35);
   ground(stock+'nightstand',565,490);top('collection-port-11',stock+'nightstand',0,0);
   back(consoleId,865);top('workshop-lighthouse-light',consoleId,0,0);
 }
 if(room==='bathroom'){
   ground(tub,400,484);back(sink,645);ground(toilet,886,530);wall(hanging,865,262);
   top('workshop-glass-wave',hanging,2,32);top(plant,hanging,1,-33);
 }
 if(problems.length)throw Error('無法布置 '+style+'/'+room+' '+problems.join(','));
 return {style,area,room,title:theme.name+'・'+lesson,items:list,layout:layoutFor(state,area)};
}
