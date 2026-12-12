import {FURNITURE,freshState,placeFurniture,layoutFor} from '../adventure-model.js';
import {HOME_STYLES,furnitureFor} from './home-furniture.js';
import {floorPosition} from '../home-spatial-model.js';
import {wallPosition} from './home-wall-furniture.js';
import {planSurfacePlacement} from '../furniture-surfaces.js';

export const REFERENCE_ROOMS={room:'客廳',kitchen:'廚房',bedroom:'臥室',bathroom:'衛浴',corner:'展示角'};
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
 const list=[],problems=[],sections={};let group;
 function section(key){group=sections[key]=[];}
 function put(id,position){
   const f=furnitureFor(id);if(!f){problems.push(id);return;}
   if(!state.furnitureOwned.includes(id))state.furnitureOwned.push(id);
   if(!placeFurniture(state,id,position,undefined,area)){problems.push(id);return;}
   list.push(id);group?.push(id);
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
 const family=style+'-complete-',table=style==='daisy'?'table':style+'-table';
 const mirror=({daisy:'wall-mirror',ocean:'ocean-mirror'})[style]||family+'mirror';
 const picture=({daisy:'wall-picture',ocean:'ocean-whale-picture',honey:'honey-flower-picture',berry:'berry-garden-picture'})[style]||family+'picture';
 const foliage=style==='daisy'?'plant':family+'plant';
 const shelfPlants=({daisy:'wall-plant-shelf',honey:'honey-pot-shelf'})[style]||family+'shelf';
 const desk=['honey','berry'].includes(style)?style+'-desk':family+'desk';
 const seat=style==='daisy'?'daisy-stool':family+'chair';
 if(room==='room'){
   section('fan');wall('collection-port-6',655,95);
   section('picture');wall(picture,950,220);
   section('case');back(stock+'display-cabinet',365);
   section('books');ground(stock+'bookcase',245,565,1);
   section('plant');ground(foliage,205,580);
   section('tv');ground(stock+'tv-stand',975,480,7);top('collection-port-1',stock+'tv-stand',0,-52,7);top('collection-port-5',stock+'tv-stand',0,58,7);
   section('rug');ground(rug,740,720);
   section('lounge');ground(sofa,485,680,1);
   section('chair');ground('album-armchair',870,700,7);
   section('light');ground('honey-complete-lamp',1090,585);
   section('sideTable');ground('album-side-table',1010,570);
   section('basket');ground('collection-bud-8',365,695);
   section('coffee');ground(table,745,630);top('collection-bud-6',table,0,15);
 }
 if(room==='kitchen'){
   section('counter');ground('spatial-'+style+'-corner-kitchen',325,500);
   section('uppers');wall(stock+'kitchen-wall',280,220);
   section('hood');wall('album-hood',635,285);
   section('range');back(stove,635);
   section('kitchenShelf');wall('honey-pot-shelf',845,205);
   section('appliances');back(stock+'appliance-counter',800);
   top('collection-port-4',stock+'appliance-counter',0,-52);top('collection-port-2',stock+'appliance-counter',0,42);
   section('fridge');put(style==='daisy'?'daisy-fridge':family+'fridge',{x:995,y:450,mount:'back',facing:'front'});
   section('mat');ground('collection-bud-12',425,535);
   section('dinner');ground(stock+'dining-table',785,645);ground(stock+'dining-chair',645,660,1);ground('spatial-'+style+'-dining-chair',905,660,7);
   top('collection-shell-4',stock+'dining-table',0,0);
 }
 if(room==='bedroom'){
   section('bedroomRug');ground(rug,680,702);
   section('bedShelf');wall(shelfPlants,405,215);
   section('wallArt');wall(picture,260,220);
   section('night');ground(stock+'nightstand',225,460);top('collection-port-11',stock+'nightstand',0,0);
   section('bed');ground(bed,385,588);
   section('side');ground('collection-watch-9',567,450);
   section('mirror');ground('album-looking-glass',705,450);
   section('library');ground(stock+'bookcase',843,460,7);
   section('chest');ground('album-trunk',412,678);
   section('toy');ground('collection-bridge-8',512,692);
   section('study');ground(desk,986,580,7);ground(seat,895,602,3);if(style!=='moon')top('collection-deep-10',desk,0,-10);
 }
 if(room==='bathroom'){
   section('bathRug');ground('collection-watch-12',552,712);
   section('bathArt');wall(picture,320,205);
   section('bathMirror');wall(mirror,95,310);
   section('bathLight');if(style!=='moon')wall('wall-sconce',240,235);
   section('wash');ground(sink,240,614,1);
   section('toilet');ground(toilet,365,465);
   section('bath');ground(tub,625,475);
   section('bathShelf');wall('wall-towel-shelf',779,221);
   section('shower');wall(stock+'shower',965,325);ground(stock+'glass-door',975,578,7);
   section('slats');ground('album-slats',1020,697);
   section('linen');ground('ocean-laundry',880,673);
   section('towel');wall(({daisy:'wall-towel',ocean:'ocean-towel-bar'})[style]||family+'towel',85,407);
 }
 if(problems.length)throw Error('無法布置 '+style+'/'+room+' '+problems.join(','));
 return {style,area,room,title:theme.name+'・'+lesson,items:list,sections,layout:layoutFor(state,area)};
}
