import {decodeSceneImage} from './adventure-image.js';
import {albumShape,material,collectibleCell} from './home-staging.js';
import {adventureMediaUrl} from './adventure-media.js';
import {effectiveTurn} from './home-spatial-model.js';
import {loungeBox,counterBox} from './home-floor-space.js';
import {furnitureFor} from './data/home-furniture.js';

// The plate is reference material only. Every painted piece below has its own
// alpha, ground anchor and product identity. No room-completion condition.
const sheets={
 bedroom:[[70,19,402,474],[602,12,300,476],[1133,10,262,481],[74,535,398,460],[636,578,234,359],[983,605,532,356]],
 bath:[[18,87,485,348],[632,12,308,480],[1141,23,303,475],[167,523,210,479],[606,575,352,405],[1181,519,228,491]],
 accents:[[17,162,590,290],[695,127,490,376],[216,794,201,267],[811,663,244,556]],
 sofa:[[35,36,564,402],[647,116,593,272],[39,451,560,381],[639,529,604,229],[100,870,438,357]],
 living:[[84,1,281,413],[447,12,326,402],[827,137,414,231],[41,441,349,390],[434,508,390,267],[913,443,254,359],[43,881,353,328],[412,895,425,289],[864,855,352,354]],
 kitchen:[[80,23,543,412],[710,50,403,333],[232,441,207,406],[684,504,491,283],[85,865,501,330],[716,878,423,336]]
};

const cases=[
 [28,86,278,196],[380,66,182,222],[657,26,248,285],[952,63,288,219],
 [70,325,177,296],[322,365,294,247],[680,375,209,222],[994,320,208,299],
 [4,646,334,264],[344,664,271,207],[640,684,288,160],[960,660,278,226],
 [9,956,318,233],[364,925,238,289],[704,934,158,277],[926,989,319,199]
];
sheets.cases=cases;
sheets.themes=[
 [29,4,270,310],[307,4,269,310],[578,4,258,310],[838,4,265,310],[1104,4,270,310],
 [38,315,243,263],[301,315,255,263],[572,315,250,263],[840,315,245,263],[1105,315,260,263],
 [79,581,175,307],[348,581,175,307],[615,581,175,307],[883,581,175,307],[1152,581,181,307],
 [25,900,265,210],[296,900,270,210],[569,900,268,210],[837,900,267,210],[1109,900,273,210]
];
const variant=['daisy','fox','honey','ocean','berry'];
function accentCell(shape,f,style,t){
 const i=variant.indexOf(style);
 if(i===-1)return null;
 if(shape==='bed'&&t===0)return ['themes',i,302,'front',356];
 if(shape==='armchair'&&[1,7].includes(t))return ['themes',5+i,173,'left',193];
 if(shape==='fridge'&&t===0)return ['themes',10+i,158,'front',289];
 if(f.id==='album-hood')return ['themes',15+i,176,'wall',153];
 return null;
}

sheets.collectibles=[
 [16,84,303,254],[328,90,295,248],[631,46,296,291],[937,69,299,271],
 [57,388,223,372],[355,377,225,379],[642,405,245,341],[939,432,286,305],
 [37,793,257,370],[307,879,316,244],[623,806,294,347],[925,851,304,295]
];

// These cells contain just the host. Every ornament on top or inside arrives
// through its own owned id, surface index and offset in the ordinary save.
const forms={
 bed:['bedroom',0,302,'front'],desk:['cases',5,218,'left',184],
 nightstand:['cases',6,98,'front',96],tub:['cases',12,353,'front',240],
 wash:['cases',13,180,'right',215],'glass-door':['bath',2,243,'left'],
 toilet:['cases',14,86,'front',158],mirror:['bath',4,160,'side'],shower:['bath',5,137,'wall'],
 runner:['living',7,387,'mat',205],'display-cabinet':['cases',2,242,'front',350],
 bookcase:['cases',3,201,'right',151],'tv-stand':['cases',15,305,'left',162],
 armchair:['living',3,173,'left'],coffee:['cases',0,206,'table',137],
 side:['cases',1,108,'all',123],rug:['living',7,514,'mat',232],
 corner:['cases',8,460,'corner'],'kitchen-wall':['cases',9,241,'wall',180],
 fridge:['kitchen',2,152,'front',289],'appliance-counter':['kitchen',3,221,'front',125],
 ledge:['cases',10,193,'wall',114],'dining-table':['cases',11,238,'table',183]
};
const singles={
 'collection-port-6':['accents',0,306,'all'],
 'collection-port-1':['accents',1,198,'left'],
 'collection-port-5':['accents',2,40,'pair'],
 'honey-complete-lamp':['accents',3,79,'all'],
 'collection-bud-8':['living',6,104,'all'],
 'collection-bud-6':['living',8,68,'all']
};
function definition(f,p,shape){
 const other=collectibleCell(f.id);
 if(other!=null){
  const [,,w,h]=sheets.collectibles[other];
  return ['collectibles',other,Math.round(w*f.height/h),'front',f.height];
 }
 if(p.area==='kitchen'&&shape==='rug')return ['bedroom',5,418,'mat',202];
 if(p.area==='kitchen'&&shape==='runner')return ['living',7,290,'mat',100];
 if(p.area==='bedroom'&&shape==='rug')return ['bedroom',5,432,'mat',252];
 if(p.area==='bedroom'&&shape==='bookcase')return ['cases',4,150,'left',264];
 if(p.area==='room'&&shape==='runner')return forms.rug;
 if(shape==='ledge'&&f.id!=='honey-pot-shelf')return ['cases',10,150,'wall',86];
 return forms[shape]||singles[f.id];
}
const tasks=new Map();
function sheet(key){
 if(!tasks.has(key)){
  const img=new Image();img.src=adventureMediaUrl(key==='themes'?'assets/home-staging-v1/themes.webp':key==='cases'?'assets/home-staging-v1/cases.webp':key==='collectibles'?'assets/home-staging-v1/collectibles.webp':(['bedroom','bath'].includes(key)?'assets/home-suites-v3/':'assets/home-pieces-v2/')+key+'.webp');
  tasks.set(key,decodeSceneImage(img).then(()=>img).catch(()=>{tasks.delete(key);return null;}));
 }
 return tasks.get(key);
}
export async function preparePieces(art,items){
 const needed=new Set();
 for(const p of items){
  const f=furnitureFor(p.id);if(!f)continue;
  const shape=albumShape(f);
  if(shape==='lounge')needed.add('sofa');
  if((shape==='bed'||shape==='fridge')&&f.style!=='moon'||shape==='armchair'||f.id==='album-hood')needed.add('themes');
  if(shape==='rug')needed.add('bedroom');
  const key=definition(f,p,shape)?.[0];if(key)needed.add(key);
 }
 await Promise.all([...needed].map(async k=>{const image=await sheet(k);if(image)(art.pieces??={})[k]=image;}));
}
export function drawMoonWardrobe(c,art,x,y,style='moon'){
 const raw=art?.pieces?.cases;if(!raw)return false;
 const {image,cell}=material(raw,cases[7],'wardrobe',style==='original'?'daisy':style);
 c.drawImage(image,...cell,x-100,y-308,200,308);return true;
}
const common=new Set(['album-hood','album-armchair','album-side-table','collection-watch-9','collection-watch-12','collection-bud-8','honey-pot-shelf','wall-towel-shelf']);
export function pieceBounds(art,f,p){
 const t=effectiveTurn(p),shape=albumShape(f),style=common.has(f.id)&&p.roomStyle?(p.roomStyle==='original'?'daisy':p.roomStyle):f.style;
 if(shape==='lounge'){
  const raw=art.pieces?.sofa;if(!raw)return null;
  const {image,cell:[x,y,w,h]}=material(raw,sheets.sofa[[1,0,4,2,3,2,4,0][t]],shape,style);
  return {...loungeBox(p),sprite:{image,x,y,w,h,mirror:[3,6,7].includes(t)}};
 }
 const def=art.pieces?.themes&&accentCell(shape,f,style,t)||definition(f,p,shape);if(!def)return null;
 const [sheetId,cell,width,mode,forcedHeight]=def,raw=art.pieces?.[sheetId];if(!raw)return null;
 if(mode==='side'&&!['left','right'].includes(p.mount))return null;
 if(mode==='wall'&&['left','right'].includes(p.mount))return null;
 const mat=mode==='mat';
 if(mode==='front'&&t!==0)return null;
 if((mode==='right'||mode==='left'||mode==='pair')&&![1,7].includes(t))return null;
 const {image,cell:[x,y,w,h]}=material(raw,sheets[sheetId][cell],shape||(f.id==='collection-bud-8'?'basket':''),sheetId==='themes'?'moon':style);
 const mirror=mode==='side'?p.mount==='right':mode==='right'?t===7:mode==='left'?t===1:mode==='corner'?p.facing==='right':mode==='table'&&[1,2,5,6].includes(t);
 const height=forcedHeight||width*h/w;
 const box=mode==='corner'?counterBox(p):{x:p.x-width/2,y:p.y-height,w:width,h:height};
 if(mat&&t){
   // Rotate the same textile around its centre in floor space. The diagonal
   // bounds grow, but the textile and the stored ground anchor do not.
   const angle=t*Math.PI/4,cos=Math.cos(angle),sin=Math.sin(angle);
   const a=Math.abs(cos)+Math.abs(sin),rw=width*a,rh=height*a;
   return {x:p.x-rw/2,y:p.y-(height+rh)/2,w:rw,h:rh,sprite:{image,x,y,w,h},
     rug:{cos,sin,width,height}};
 }
 if(shape==='shower')box.y+=110;
 if(shape==='mirror')box.y+=32;
 if(shape==='glass-door')box.glass=true;
 if(shape==='display-cabinet'){box.glazing=true;}
 if(f.ceiling){box.h=128;box.y=Math.max(0,p.y-95);}
 const paired=p.mediaDeck;
 if(paired&&(mode==='pair'||f.id==='collection-port-1')){
   const offset=p.offsetX||0,{x:midX,y:base,tilt:sign}=paired;
   if(mode==='pair'){
     const cx=midX+Math.max(-5,Math.min(5,(offset-58)*.12));
     const scale=.84,sw=width*scale,sh=height*scale,spread=94,rise=10;
     const speakers=[-1,1].map(side=>({x:cx+side*spread-sw/2,y:base+side*sign*rise-sh,w:sw,h:sh,sprite:{image,x,y,w,h,mirror:t===1}}));
     return {x:cx-spread-sw/2,y:base-sh-rise,w:2*spread+sw,h:sh+2*rise,parts:speakers};
   }
   const dx=Math.max(-8,Math.min(8,(offset+52)*.18));
   box.w=width*.82;box.h=height*.82;
   box.x=midX-box.w/2+dx;box.y=base-box.h+2;
 }else if(mode==='pair')return {x:p.x-46,y:p.y-height,w:92,h:height,parts:[-1,1].map(side=>({x:p.x+side*25-width/2,y:p.y-height,w:width,h:height,sprite:{image,x,y,w,h,mirror:t===1}}))};
 if(shape==='kitchen-wall'){box.x=Math.max(92,box.x-36);box.y=Math.max(58,box.y);}
 if(f.id==='collection-bud-8'&&!p.on){box.w=116;box.h=108;box.x=p.x-58;box.y=p.y-108;}
 return {...box,sprite:{image,x,y,w,h,mirror}};
}
// A clear pane and brass handles on the empty bookcase. No display items
// belong to this pass; they have their own hit boxes and storage.
function glassDoors(c,w,h){
 const top=h*.145,bottom=h*.735,left=w*.112,right=w-left,mid=w/2;
 c.save();
 const shine=c.createLinearGradient(left,top,right,bottom);
 for(const [p,t] of [[0,'#d3ebf046'],[.21,'#def6ff0f'],[.23,'#fffdf840'],[.28,'#fffdf810'],[.6,'#ddf4ff22'],[.69,'#fffceb46'],[.78,'#ddf7ff10'],[1,'#ccf1ff37']])shine.addColorStop(p,t);
 c.fillStyle=shine;c.fillRect(left,top,right-left,bottom-top);
 c.strokeStyle='#fbf8da8c';c.lineWidth=1.3;c.strokeRect(left,top,right-left,bottom-top);
 c.fillStyle='#896341';c.fillRect(mid-4,top,8,bottom-top);
 c.fillStyle='#f7dfb5';c.fillRect(mid-2,top,4,bottom-top);
 for(const sign of [-1,1]){
  const x=mid+sign*7,y=h*.465;
  c.beginPath();c.roundRect(x-2,y-9,5,16,3);c.fillStyle='#c2822e';c.fill();
  c.lineWidth=1;c.strokeStyle='#815327';c.stroke();
  c.fillStyle='#ffefaf';c.fillRect(x-1,y-7,1.5,11);
 }
 c.restore();
}
export function paintPiece(c,r){
 if(r.parts){for(const part of r.parts)paintPiece(c,part);return;}
 const {sprite:s,x,y,w,h}=r;
 if(r.rug){
   const {cos,sin,width,height}=r.rug;
   c.save();c.translate(x+w/2,y+h/2);c.scale(width,height);
   c.transform(cos,-sin,sin,cos,0,0);c.drawImage(s.image,s.x,s.y,s.w,s.h,-.5,-.5,1,1);
   c.restore();return;
 }
 c.save();if(r.glass)c.globalAlpha*=.77;c.translate(s.mirror?x+w:x,y);if(s.mirror)c.scale(-1,1);
 c.drawImage(s.image,s.x,s.y,s.w,s.h,0,0,w,h);
 if(r.glazing)glassDoors(c,w,h);
 c.restore();
}
// Check the painted pixel, not the transparent rectangle above a low armrest.
let probe;
export function hasPaint(r,at){
 if(at.x<r.x||at.x>=r.x+r.w||at.y<r.y||at.y>=r.y+r.h)return false;
 if(r.parts)return r.parts.some(part=>hasPaint(part,at));
 if(!r.sprite)return true;
 if(!probe){const canvas=document.createElement('canvas');canvas.width=canvas.height=1;probe=canvas.getContext('2d',{willReadFrequently:true});}
 probe.clearRect(0,0,1,1);
 paintPiece(probe,{...r,x:r.x-at.x,y:r.y-at.y});
 try{return probe.getImageData(0,0,1,1).data[3]>35;}catch{return true;}
}
