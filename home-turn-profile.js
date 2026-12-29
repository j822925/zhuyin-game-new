import {effectiveTurn} from './home-spatial-model.js';
import {albumShape,collectibleCell} from './home-staging.js';
export const loungeWidths=[450,414,251,414,450,414,251,414];
export function loungeBox(p){
 const t=effectiveTurn(p),w=loungeWidths[t],h=[200,292,203,276,164,276,203,292][t];
 const x=Math.max(85,Math.min(1195-w,p.x-w/2)),bottom=Math.max(456,p.y);
 return {x,y:bottom-h,w,h};
}

// Cutouts in the store and in the matching turn sheets belong to one family.
// Values are in room units. Never stretch the legs, doors, or handles of a cutout.
export function turnProfile(f) {
 if(!f||f.wall||f.flat||f.corner||f.displayModel||f.small)return;
 const role=albumShape(f);
 if(role==='bookcase')return [226,202];
 if(role==='display-cabinet')return [f.height,248];
 if(role==='nightstand')return [96,119];
 if(role==='bath-cabinet'||role==='cabinet')return [f.height,235];
 if(role==='tv-stand')return [134,308];
 if(role==='dining-chair'||role==='dining-chair-extra')return [145,160];
 if(role==='appliance-counter'||role==='kitchen-base')return [f.height,258];
 if(role==='glass-door')return [f.height,244];
 if(f.cooking)return [f.height,216];
 if(/-fridge$/.test(f.id))return [283,195];
 if(/(^|-)bed$/.test(f.id))return [346,360];
 if(/-desk$/.test(f.id))return [168,226];
 if(/-toilet$/.test(f.id))return [168,155];
 if(/-tub$/.test(f.id))return [233,354];
 if(/-sink$/.test(f.id)||f.id==='ocean-vanity')return [196,246];
 if(/^(honey-cabinet|ocean-cabinet|berry-cabinet|fox-complete-cabinet|display-honey-low-cabinet)$/.test(f.id))return [f.height,235];
}
export function sideMounted(p){
 return p.mount==='left'||p.mount==='right'||(!Number.isInteger(p.turn)&&['left','right'].includes(p.facing));
}
export function profileSize(f,turn,sprite){
 const limits=turnProfile(f);
 if(!limits)return null;
 let [height,width]=limits;
 // Height is measured at the room's floor, never at the bottom of a character.
 if(f.id==='bed'||f.id.endsWith('-bed')){
   if(turn===2||turn===6)height=293;
   else if(turn===4)height=278;
   else if(turn===3||turn===5)height=303;
 }
 const h=Math.min(height,width*sprite.h/sprite.w);
 return {w:h*sprite.w/sprite.h,h};
}
export function hidesShelves(f,p){
 // A side or back panel covers the ornaments behind it. Both copies keep their
 // original shelf numbers, and the editor can still select the contents.
 if(!f||p.mount||!Number.isInteger(p.turn))return false;
 const view=Math.min(p.turn,8-p.turn),shape=albumShape(f);
 if(view<2)return false;
 if(['bookcase','display-cabinet'].includes(shape)||[5,8,10].includes(collectibleCell(f.id))||['collection-watch-5','collection-watch-6'].includes(f.id))return true;
 return view>2&&(['lounge','dining-chair','dining-chair-extra','desk'].includes(shape)||['collection-watch-1','collection-watch-2'].includes(f.id));
}
// Direction is expressed by floor shadows and actual views, never by tilting
// a ceiling light as though it were a rug lying on the floor.
export function followsWall(f){return !!(f?.wall||f?.ceiling);}

export function coveredShelf(f,host,item){
 const cell=collectibleCell(f.id);
 if((cell===4||cell===7)&&item.surface>0&&[2,3,4,5,6].includes(host.turn))return true;
 return hidesShelves(f,host);
}

// A fitted deck describes where a saved distance along the shelf lands in
// the current painting. Never change physical widths or re-save offsets just
// because the camera sees a shorter edge. Automatic side paintings have their
// own measured axes and must be left alone.
export function projectedDeck(f,p,s,i){
 if(!p||!f||f.displayModel||f.corner||f.wall)return s;
 const shape=albumShape(f),t=effectiveTurn(p),v=Math.min(t,8-t);
 const side=t>4?-1:1,order=t>2&&t<=6?-1:1;
 const plane=(dy,x=1,y=0,dx=0)=>({...s,dx,dy,deck:{x,y}});
 const across=(rise,scale=1,tilt=.13,shift=0,end=.53)=>{
  const dy=Array.isArray(rise)?-rise[v]:-rise;
  const k=v===2?end:scale*(v===1||v===3?.86:1);
  return plane(dy,k*order,v===1||v===3?-tilt*side:0,shift*side);
 };
 if(shape==='lounge'&&Number.isFinite(p.x)&&Number.isFinite(p.y)){
   const b=loungeBox(p);
   // The sectional's floor anchor can be clamped near a wall. Keep the
   // objects attached to the illustrated cushion, even then.
   const dx=b.x+b.w*(.5+[.065,.075,.082,0,0][v]*side)-p.x;
   const dy=b.y+b.h*[.56,.48,.50,.43,.39][v]-p.y;
   return plane(dy,[1.57,1.39,.88,1.22,1.57][v]*order,[0,-.45,.025,.42,0][v]*side,dx);
 }
 if(sideMounted(p))return s;
 if(p.mount==='back'&&!t&&shape==='bookcase')return s;
 if(p.mount==='back'&&!t&&shape==='display-cabinet')return {...s,deck:{x:1.39,y:0}};
 if(shape==='bookcase'){
   const shelf=plane(-[140,88,35][i],v===2?.45:1,v===1?-.082*side:0,v===1?11*side:0);
   shelf.name=['上層','中層','下層'][i];return shelf;
 }
 if(shape==='display-cabinet')return plane(-[222,160,98][i],v===2?.6:v===1?1.13:1.39,v===1?-.094*side:0,v===1?22*side:0);
 if(shape==='desk')return across([101,98,98,103,100],.96,.13,v===1?7:v===2?4:0,.56);
 if(shape==='dining-chair'||shape==='dining-chair-extra')return across([61,63,62,62,62],.92,.095,v===1?6:v===2?9:0,.82);
 if(shape==='tv-stand')return across([108,108,114,106,111],1,.095,0,.49);
 if(shape==='nightstand')return across([84,81,82,81,84],.96,.13,0,.63);
 if(shape==='bath-cabinet')return across([165,166,167,165,164],1,.105,0,.8);
 if(shape==='kitchen-base'||shape==='appliance-counter')return across([107,104,110,103,109],1,.096,0,.53);
 if(shape==='wash'){
   const edge=i===0?-1:1;
   const shift=[70,58,21,57,70][v]*edge*order;
   return plane(-[135,136,139,125,125][v]-(v===1||v===3?edge*side*10:0),v===2?.49:.59,0,shift);
 }
 if(shape==='tub')return across([142,137,129,139,128],.67,.05,[89,70,62,68,87][v]*order*side,.7);
 if(shape==='toilet')return across([148,137,139,140,140],.82,.035,-[0,22,38,17,0][v],.57);
 if(f.id==='collection-watch-1')return across([65,61,66,62,60],1,.09,0,.47);
 if(f.id==='collection-watch-2')return across([51,54,52,51,51],.68,.09,10,.74);
 if(f.id==='collection-watch-3')return across([77,78,88,77,76],1,.067,0,.74);
 if(f.id==='collection-watch-7')return across([54,53,57,55,55],1,.11,0,.7);
 if(f.id==='collection-watch-11')return across([96,94,102,94,95],1,.11,0,.62);
 if(f.id==='collection-watch-5'||f.id==='collection-watch-6')return across([.60,.39,.16][i]*f.height,1,.048,v===1?10:0);
 if(f.id==='display-moon-side-table')return across([60,62,74,61,60],1,.06,0,1);
 if(f.id==='display-fox-long-table')return across([93,85,87,88,90],1,.064,0,.98);
 if(f.id==='berry-tea-cart')return across(i?46:105,.94,.072,0,.61);
 if(f.id==='honey-pantry')return across([180,112,65][i],.9,.06,v===1&&i?10:0,.57);
 if(collectibleCell(f.id)===5)return across([125,80,36][i],.96,.075,v===1?9:0,.62);
 if(collectibleCell(f.id)===6&&v)return across([131,80,36][i],.77,.03,0,.68);
 if(shape==='cabinet'||collectibleCell(f.id)<4)return across([f.height-27,f.height-27,f.height-22,f.height-23,f.height-22],1,.10,0,.64);
 return s;
}

// Show only choices the artwork can actually represent. The asymmetric
// armchair has two painted sides. Round tables have just one silhouette.
export function turnControl(f,hasPainting){
 const shape=albumShape(f);
 if(f.corner||followsWall(f))return 'wall';
 if(shape==='armchair')return 'armchair';
 if(shape==='coffee')return 'coffee';
 if(shape==='dining-table'||shape==='side'||['honey-complete-lamp','collection-bud-6','collection-bud-8'].includes(f.id))return 'fixed';
 if(f.displayModel||hasPainting||f.flat)return 'angles';
 return 'fixed';
}
