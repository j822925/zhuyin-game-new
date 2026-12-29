// Fixed world coordinates are part of the classroom's building save.
// The island, trees and stone strata are generated locally, never streamed.
export const SIDE=192, PLANE=SIDE*SIDE, LIMIT=PLANE*2;
export const point=(x,y,depth=0)=>x<0||y<0||x>=SIDE||y>=SIDE?-1:x+SIDE*y+depth*PLANE;
export const valid=i=>Number.isInteger(i)&&i>=0&&i<LIMIT;
export const coord=i=>[i%SIDE,Math.floor(i%PLANE/SIDE),i>=PLANE?1:0];
export function distance(i,j){
 if(!valid(i)||!valid(j)||(i>=PLANE)!==(j>=PLANE))return Infinity;
 return Math.max(Math.abs(i%SIDE-j%SIDE),Math.abs(Math.floor(i/SIDE)-Math.floor(j/SIDE)));
}
// Integer hashing keeps paths, stairs and minerals the same on iPad and Worker.
export function seed(x,y,k=0){
 let h=Math.imul(x+2321,374761393)^Math.imul(y-78,668265263)^Math.imul(k+9,227957921);
 h=Math.imul(h^h>>>13,1274126177);
 return ((h^h>>>16)>>>0)/4294967296;
}
const mix=(a,b,t)=>a+(b-a)*t,ease=n=>n*n*(3-2*n);
function noise(x,y,n,k){
 const i=Math.floor(x/n),j=Math.floor(y/n),u=ease(x/n-i),v=ease(y/n-j);
 return mix(mix(seed(i,j,k),seed(i+1,j,k),u),mix(seed(i,j+1,k),seed(i+1,j+1,k),u),v);
}
export const CAMP=point(96,174);
export const MARKS=[
 ['camp','露珠營地',96,174,0,'tent'],
 ['quarry','螢石礦口',102,168,0,'gate'],
 ['cedar','蜜杉森林',48,144,0,'mill'],
 ['bloom','花雨山谷',144,132,0,'wind'],
 ['amber','琥珀採石場',36,84,0,'gate'],
 ['meadow','梯田農莊',96,108,0,'mill'],
 ['lake','藍湖木橋',144,72,0,'boat'],
 ['snow','雪松山頂',96,24,0,'tower'],
 ['peak','星落崖',156,36,0,'gate'],
 ['glow','螢菇隧道',102,168,1,'ladder'],
 ['honey','琥珀礦脈',36,84,1,'ladder'],
 ['ice','星晶洞窟',156,36,1,'ladder'],
 ['well','地心花園',96,108,1,'well']
].map(([key,name,x,y,z,kind],n)=>({key,name,x,y,z,kind,n,i:point(x,y,z),stand:point(x,y+1,z)}));
export const ENTRY=point(96,177);
export const START_MINE=point(98,175);
export const START_LOG=point(93,176);
export const byKey=Object.fromEntries(MARKS.map(m=>[m.key,m]));
const mapMarkers=new Map(),clear=new Set(),flags=new Map();
for(const m of MARKS){
 mapMarkers.set(m.i,m);flags.set(m.i,m);
 for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)clear.add(point(m.x+dx,m.y+dy,m.z));
}
export const otherSide=i=>mapMarkers.has(i)?mapMarkers.get((i+PLANE)%LIMIT):null;
export const coast=(x)=>185+Math.floor(noise(x,9,13,8)*5);
const river=(y)=>119+Math.round((noise(7,y,27,46)-.5)*36);
const pathLine=v=>v%12===0;
function biome(x,y,z){
 if(z)return x>=116&&y<=96?'crystal':y<113?'amber':x>135?'crystal':'glow';
 if(y<45+noise(x,y,25,7)*11)return 'snow';
 if(y>165)return 'camp';
 if(y<111&&x>108)return 'lagoon';
 if(y<122&&x<69)return 'canyon';
 if(x<73)return 'cedar';
 if(x>122)return 'bloom';
 return 'meadow';
}
export const REGIONS={
 camp:'露珠原野',cedar:'蜜杉森林',bloom:'花雨山谷',lagoon:'藍湖河畔',canyon:'赤石高地',meadow:'金色梯田',snow:'銀雪峰',
 glow:'螢菇隧道',amber:'琥珀礦脈',crystal:'星晶洞窟'
};
const manual=new Map([
 [START_MINE,'stone'],[START_LOG,'log'],[point(100,172),'cu'],[point(99,170),'stone'],
 [point(99,170,1),'gem'],[point(99,167,1),'wall'],[point(105,170,1),'cu'],
 [point(106,167,1),'wall'],[point(105,166,1),'stone'],[point(98,170,1),'jade'],
 [point(32,85,1),'cu'],[point(39,86,1),'gold'],[point(39,83,1),'wall'],
 [point(160,37,1),'gem'],[point(159,35,1),'gold'],[point(153,38,1),'jade']
]);
const landCache=new Map();
function describe(i){
 const [x,y,z]=coord(i),type=biome(x,y,z),edge=Math.min(x,y,SIDE-1-x,SIDE-1-y);
 const a=seed(x,y,1+z),b=seed(x,y,3+z),c=seed(x,y,6);
 const manualNode=manual.get(i),near=clear.has(i),landmark=flags.get(i);
 // A continuous, protected grid ensures that nobody can fence in a ladder.
 const path=pathLine(x)||pathLine(y)||near||x===102&&y>=167&&y<=174;
 const pier=!z&&x>=95&&x<=97&&y>=181&&y<=189;
 const sea=!z&&y>=coast(x),beach=!z&&y>=coast(x)-3;
 const run=!z&&y>=51&&y<=154&&Math.abs(x-river(y))<=(Math.abs(y-76)<12?4:1);
 const lake=!z&&(x-144)**2+((y-72)*1.25)**2<84+Math.floor(noise(x,y,4,73)*31);
 const bridge=lake?(pathLine(y)||pathLine(x))&&!landmark:run&&path&&!near;
 const water=lake?!bridge:!near&&!pier&&(sea||run&&!bridge);
 const rim=!sea&&edge<2;
 const safe=path||pier||beach||near||rim||lake;
 const start=x>=89&&x<=105&&y>=166&&y<=182;
 const rough=noise(x,y,10,52),ridge=noise(x,y,23,91);
 const high=type==='canyon'||type==='snow';
 let h=z?0:start||pier||beach||run||water?0:Math.max(0,Math.floor(rough*2.4+ridge*(high?5:2)-1));
 if(rim)h+=3+Math.floor(c*3);
 let node=null,prop=null;
 if(lake&&landmark)prop=landmark.kind;
 if(!water&&!rim){
  if(landmark)prop=landmark.kind;
  else if(manualNode)node=manualNode;
  else if(!safe&&!start&&z){
   if(rough+ridge*.64+a*.3>1.07){
    node=a<.10?'gold':b<.16?(type==='crystal'?'gem':type==='amber'?'cu':'jade'):'wall';
   }else if(a<.18)node=b<.21?'gem':b<.49?'jade':b<.87?'cu':'stone';
   else if(a>.90)prop='mushroom';
  }else if(!safe&&!start){
   if(a<({cedar:.34,bloom:.225,snow:.19,canyon:.04,meadow:.115,lagoon:.105,camp:.13})[type])node='log';
   else if(a>.94-(high?.1:0))node=b<.14?'cu':b<.24&&high?'gold':'stone';
   else if(b<.07)prop=type==='meadow'?'pumpkin':'petals';
  }
  if(start&&!safe&&!manualNode&&a<.15&&!(x>=91&&x<=101&&y>=170))node=z?'stone':'log';
 }
 if(rim)prop=z?'wall':'cliff';
 if(!z&&y===180&&(x===93||x===99))prop='banner';
 const road=path&&!water&&!near;
 const ground=water?'water':bridge||pier?'deck':beach?'sand':near?'clearing':road?'path':z?'cave':type;
 return {i,x,y,z,h,type,ground,water,bridge,pier,prop,node,landmark,edge:rim,
   path:safe,build:!safe&&!water&&!node&&!prop,wall:z&&node==='wall',shade:Math.floor(c*4)};
}
// Bound the Worker cache. No cache contains a student, room or saved edit.
export function terrain(i){
 if(!valid(i))return null;
 let t=landCache.get(i);
 if(!t){
  if(landCache.size>=4096)landCache.clear();
  t=describe(i);landCache.set(i,t);
 }
 return t;
}
export const walkable=(tile,cells,dug,now=Date.now())=>!!tile&&!tile.water&&!tile.edge&&!tile.landmark&&
 (!tile.node||dug?.[tile.i]===1||dug?.[tile.i]>now)&&(cells?.[tile.i]?.[0]?.length||0)<=1;
export const canBuild=(tile,dug)=>!!tile&&(tile.build||!!tile.wall&&dug?.[tile.i]===1);
export const steps=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
export function around(i){
 const [x,y,z]=coord(i);return steps.map(([u,v])=>point(x+u,y+v,z)).filter(valid);
}
