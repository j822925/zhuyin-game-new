import {openRoads} from './adventure-chapter-model.js';

// Survey coordinates on the painted 1536×1024 chart. The hero moves in this
// coordinate system; 4.5 world units per survey pixel matches the sprite scale.
export const WIDTH=1536, HEIGHT=1024, WORLD_SCALE=4.5, CELL=8;
export const places={
 s0:[321,734],s1:[420,693],s2:[526,624],s3:[641,580],shop:[246,633],
 bud:[551,545],sand:[1154,683],stone:[327,351],whale:[554,238],
 watch:[721,154],sail:[1100,410],shell:[1307,351],port:[890,289],deep:[916,130]
};
// Aprons around landmarks overlap to open whole fields, including the ground off the paths.
const patches={
 s0:[335,705,163,122],s1:[442,678,135,97],s2:[533,621,145,105],s3:[639,575,156,115],
 bud:[522,505,250,183],sand:[985,644,340,166],stone:[343,347,199,146],
 whale:[536,262,203,135],watch:[700,175,161,107],sail:[1029,444,240,175],
 shell:[1274,358,179,118],port:[864,298,197,144],deep:[917,157,209,122]
};
const coast=[[12,944],[334,712],[156,728],[119,647],[115,571],[72,519],[102,422],[181,393],[194,340],[238,301],[55,267],[81,207],[249,180],[281,123],[333,88],[305,52],[458,25],[732,49],[852,40],[948,82],[1155,75],[1289,57],[1410,103],[1278,171],[1268,206],[1363,235],[1430,288],[1485,326],[1400,386],[1442,426],[1478,473],[1363,530],[1322,575],[1451,611],[1471,657],[1384,685],[1359,754],[1213,777],[1140,811],[1136,856],[1009,891],[831,921],[667,893],[547,860],[411,845],[365,786],[332,757],[14,975]];
// Exclude the harbour water, bluff faces, tree trunk, buildings and deep tidal pools.
const barriers=[
 [[180,568],[251,551],[279,578],[270,610],[201,628],[178,610]],
 [[940,300],[974,269],[1021,250],[1030,225],[1124,246],[1190,244],[1261,222],[1251,257],[1187,286],[1087,305],[1012,346],[945,341]],
 [[787,209],[877,177],[1040,154],[1144,110],[1162,166],[1080,201],[957,213],[818,238]],
 [[254,288],[324,248],[402,247],[448,273],[421,301],[353,326],[275,331]],
 [[975,463],[1075,422],[1173,403],[1219,419],[1146,449],[1033,488],[954,513]],
 [[403,451],[508,435],[542,474],[515,516],[448,522],[420,492]],
 [[681,401],[735,395],[763,415],[733,432],[688,429]],
 [[861,242],[925,229],[956,248],[935,268],[859,272]],
 [[1249,298],[1301,285],[1352,307],[1349,328],[1261,337]],
 [[919,553],[955,536],[978,564],[951,581],[917,578]],
 [[881,681],[928,669],[983,708],[981,731],[918,725]],
 [[963,647],[1010,635],[1070,644],[1106,662],[1053,674],[988,670]]
];
function inside(x,y,polygon){
 let yes=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const [a,b]=polygon[i],[c,d]=polygon[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes;
 }
 return yes;
}
export function makeTerrain(chapter){
 const complete=chapter.quests.deep==='done';
 const available=chapter.phase==='clear'?['s0','s1','s2','s3',...openRoads(chapter)]:['s0','s1','s2','s3'].slice(0,Math.min(4,chapter.stars+1));
 // The first clearing includes the first star; each star reveals the next one.
 const areas=available.map(k=>{const [x,y,rx,ry]=patches[k];const lift=chapter.quests[k]==='done'?1.16:1;return [x,y,rx*lift,ry*lift];});
 function visibility(x,y){
  if(complete)return 1;
  let d=Infinity;
  for(const [cx,cy,rx,ry] of areas)d=Math.min(d,((x-cx)/rx)**2+((y-cy)/ry)**2);
  return Math.max(0,Math.min(1,1.65-d));
 }
 const cols=WIDTH/CELL,rows=HEIGHT/CELL,grid=new Uint8Array(cols*rows);
 const index=(x,y)=>Math.floor(y/CELL)*cols+Math.floor(x/CELL);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=(i+.5)*CELL,y=(j+.5)*CELL;
  grid[j*cols+i]=visibility(x,y)>.40&&inside(x,y,coast)&&!barriers.some(p=>inside(x,y,p))?1:0;
 }
 const ok=(x,y)=>x>=0&&y>=0&&x<WIDTH&&y<HEIGHT&&!!grid[index(x,y)];
 function path(x,y,tx,ty){
  if(!ok(tx,ty)||!ok(x,y))return [];
  const start=index(x,y),end=index(tx,ty),queue=new Int32Array(grid.length),prev=new Int32Array(grid.length).fill(-1);
  queue[0]=start;prev[start]=start;
  for(let head=0,tail=1;head<tail&&prev[end]===-1;head++){
   const k=queue[head],a=k%cols,b=Math.floor(k/cols);
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const i=a+dx,j=b+dy,n=j*cols+i;
    if(i<0||i>=cols||j<0||j>=rows||!grid[n]||prev[n]!==-1)continue;
    if(dx&&dy&&(!grid[b*cols+i]||!grid[j*cols+a]))continue;
    prev[n]=k;queue[tail++]=n;
   }
  }
  if(prev[end]===-1)return [];
  const line=[[tx,ty]];
  for(let k=end;k!==start;k=prev[k])line.push([(k%cols+.5)*CELL,(Math.floor(k/cols)+.5)*CELL]);
  return line.reverse();
 }
 return {ok,path,visibility};
}
