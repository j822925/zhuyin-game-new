// The same product (including a second copy) has the same shape in the editor,
// the shop, ordinary play and visiting. Coordinates are independent of purchases.
// Alternate cabinets, carts and shelves outside the album. Key by catalogue
// id so duplicate purchases use the same painted deck positions.
const collectibleIndex={
 'honey-cabinet':0,'display-honey-low-cabinet':0,'ocean-cabinet':1,'berry-cabinet':2,'fox-complete-cabinet':3,
 'honey-pantry':4,'ocean-bookcase':5,'display-ocean-bookcase':5,'berry-plant-stand':6,'display-berry-rack':6,
 'berry-tea-cart':7,'gift-watch':8,'display-fox-long-table':9,'classdecor-boat-shelf':10
};
export const collectibleCell=id=>collectibleIndex[id];
const roles={
 sofa:'lounge',bed:'bed',rug:'rug',table:'coffee','ocean-vanity':'wash',
 'wall-mirror':'mirror','album-armchair':'armchair','album-side-table':'side',
 'collection-watch-9':'nightstand','collection-watch-12':'runner',
 'honey-pot-shelf':'ledge','wall-towel-shelf':'ledge','wall-plant-shelf':'ledge'
};
export function albumShape(f){
 const id=f.id;
 if(roles[id])return roles[id];
 if(f.corner)return 'corner';
 if(id.endsWith('-sofa'))return 'lounge';
 if(id.endsWith('-bed'))return 'bed';
 if(/^(moon|honey|fox|berry|ocean)-table$/.test(id))return 'coffee';
 if(f.flat&&id.endsWith('-rug')&&f.fw>=200)return 'rug';
 if(id.endsWith('-complete-shelf'))return 'ledge';
 if(id.endsWith('-complete-mirror')||id==='ocean-mirror')return 'mirror';
 if(id.endsWith('-complete-fridge')||id==='daisy-fridge')return 'fridge';
 if(!f.displayModel&&id.endsWith('-desk'))return 'desk';
 if(id.endsWith('-sink'))return 'wash';
 if(id.endsWith('-tub'))return 'tub';
 if(id.endsWith('-toilet'))return 'toilet';
 return f.role;
}
// The tints below are materials, not separate full-size room bitmaps. Generate
// only the visible cell once and discard old styles on a low-memory tablet.
const palettes={
 daisy:{wood:[.72,.522,.345],paint:[.78,.85,.63],fabric:[.642,.769,.56],ink:[.63,.76,.47]},
 fox:{wood:[.66,.418,.254],paint:[.68,.77,.52],fabric:[.58,.70,.457],ink:[1.04,.67,.34]},
 honey:{wood:[.774,.522,.29],paint:[.75,.81,.53],fabric:[.663,.738,.415],ink:[1.08,.85,.4]},
 ocean:{wood:[1.01,1.03,1.03],paint:[.65,.89,1.01],fabric:[.63,.86,1.02],ink:[.52,.8,.99]},
 berry:{wood:[1.03,.95,.83],paint:[.96,1,.78],fabric:[.81,.91,.63],ink:[1.11,.68,.69]}
};
const wood=new Set(['display-cabinet','bookcase','nightstand','tv-stand','desk','wardrobe','ledge','bed']);
const green=new Set(['corner','appliance-counter','wash','tub']);
const accent=new Set(['lounge','armchair','bed','rug','runner','basket','fridge','kitchen-wall']);
const cache=new Map(),sourceIds=new WeakMap();
let nextSource=0;
let pixels=0;
export function material(image,cell,shape,style){
 const pal=palettes[style];
 if(!pal||!image?.width||typeof document==='undefined')return {image,cell};
 const type=shape==='lounge'?'fabric':wood.has(shape)?'wood':green.has(shape)?'paint':accent.has(shape)?'accent':null;
 if(!type)return {image,cell};
 if(!sourceIds.has(image))sourceIds.set(image,nextSource++);
 const [x,y,w,h]=cell,key=[sourceIds.get(image),style,shape,x,y].join(':');
 if(cache.has(key))return cache.get(key);
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const c=cv.getContext('2d',{willReadFrequently:true});
 c.drawImage(image,x,y,w,h,0,0,w,h);
 let data;
 try{data=c.getImageData(0,0,w,h);}catch{return {image,cell};}
 const rgb=data.data;
 const sat=v=>Math.max(0,Math.min(1,v));
 for(let i=0;i<rgb.length;i+=4){
  if(!rgb[i+3])continue;
  const r=rgb[i],g=rgb[i+1],b=rgb[i+2],light=r*.28+g*.55+b*.17;
  // Continuous weights keep the original painted folds, woodgrain and brass
  // highlights even at transitions between two colours of thread.
  const violet=sat((b-g+7)/18)*sat((r-g+4)/10);
  const brass=sat((r-b-39)/45)*sat((r-g-10)/22);
  const useWood=type==='wood'&&shape!=='bed';
  const shade=type==='fabric'?pal.fabric:type==='paint'?pal.paint:useWood?pal.wood:null;
  const coverage=shade?sat((light-40)/108)*(1-.74*brass):0;
  const intensity=useWood?1:shape==='lounge'?.99:.86;
  const detail=sat((light-40)/87)*violet;
  for(let j=0;j<3;j++){
   const dye=shade?light*shade[j]:0;
   const ground=rgb[i+j]*(1-coverage*intensity)+dye*coverage*intensity;
   rgb[i+j]=ground*(1-detail)+light*pal.ink[j]*detail;
  }
 }
 c.putImageData(data,0,0);
 const result={image:cv,cell:[0,0,w,h]};
 cache.set(key,result);pixels+=w*h;
 while(pixels>4600000&&cache.size>1){
  const first=cache.keys().next().value,old=cache.get(first).cell;
  pixels-=old[2]*old[3];cache.delete(first);
 }
 return result;
}
