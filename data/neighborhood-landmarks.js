import {communityStreets} from './community-streets.js';
// Paths follow the ground in the 2026-11-28 illustrations, in percent coordinates.
// Each road runs from the island exit to the community. The two spurs end at
// the shop threshold and the guardian landmark. Streets begin at the return lane.
const survey={
 bud:{
  road:[[32,95],[36,82],[28,70],[15,60],[18,47],[36,40],[59,32],[84,36],[92,27]],
  store:[[18,47],[13,43]],
  arena:[[84,36],[85,51],[72,54]],
 },
 stone:{
  road:[[62,95],[56,82],[40,68],[32,55],[20,42],[13,28],[17,15]],
  store:[[56,82],[68,71],[86,66]],
  arena:[[32,55],[40,46],[44,40]],
 },
 sand:{
  road:[[57,95],[56,82],[51,68],[48,55],[38,40],[21,31],[16,24]],
  store:[[48,55],[68,51],[85,57],[92,53]],
  arena:[[48,55],[57,40],[69,31]],
 },
 sail:{
  road:[[40,94],[40,83],[45,70],[56,58],[70,54],[83,44],[88,37],[80,32],[87,26],[89,20],[82,18],[90,13]],
  store:[[45,70],[33,72],[21,71.4],[18.2,64.8],[15,59]],
  arena:[[56,58],[54,51],[45,49]],
 },
 shell:{
  road:[[34,95],[34,85],[43,76],[55,67],[55,57],[45,49],[38,40],[40,32],[57,22],[65,17],[76,14],[88,10]],
  store:[[43,76],[29,80],[16,77]],
  arena:[[55,57],[59,49],[70,44],[80,42]],
 },
 whale:{
  road:[[51,95],[54,85],[62,76],[61,62],[51,49],[40,42],[30,36],[23,28],[14,21]],
  store:[[61,62],[73,53],[85,45]],
  arena:[[51,49],[41,50],[33,51],[28,52]],
 },
 watch:{
  road:[[53,94],[52,84],[59,76],[66,69],[49,65],[31,65],[13,68],[18,61],[23,56],[11,50],[8,45],[17,40],[23,36],[16,33],[10,31],[6.2,26],[6.2,25],[11.6,18.5],[15,18]],
  store:[[66,69],[79,65],[84,59]],
  arena:[[31,65],[38,56],[45,47]],
 },
 port:{
  road:[[49,95],[49,84],[56,69],[68,58],[79,49],[83,38],[84,29]],
  store:[[49,84],[35,75],[18,69],[15,61]],
  arena:[[68,58],[63,51],[62,43]],
 },
 bridge:{
  road:[[53,95],[56,81],[52,73],[48,61],[42,54],[42,44],[48,37],[53,31],[64,28],[74,22],[85,18]],
  store:[[52,73],[66,74],[77,70],[86,67]],
  arena:[[42,54],[31,49],[23,45],[18,44]],
  guardian:[46,59],
 },
 deep:{
  road:[[36,95],[43,84],[39,77],[45,69],[56,61],[65,55],[72,49],[78,44],[85,39],[85,33],[90,28],[92,22]],
  store:[[45,69],[33,63],[21,58],[12,54]],
  arena:[[65,55],[57,49],[48,42],[49,34]],
 }
};
function approach(path){
 let left=8;
 for(let i=1;i<path.length;i++){
  const [x,y]=path[i-1],[nx,ny]=path[i],d=Math.hypot(nx-x,ny-y);
  if(d>=left)return [x+(nx-x)*left/d,y+(ny-y)*left/d];
  left-=d;
 }
 return path.at(-1);
}
// Usable half-widths in percent of painting height at the successive points
// of each main street. Door spurs, distant lanes and narrow flights keep
// their measured narrow clearance. Width changes gradually between points.
const streetWidths={
 bud:   [2.9,2.8,2.5,2.3,2.1,2,1.95,2,2,1.9],
 stone: [3,2.9,2.35,2.25,2.25,2.3,2.4,2.45,2.6,2.7,2.65,2.45,2.25,2.2,1.95],
 sand:  [3.8,4,3.7,3.5,3.25,3,2.85,2.7,2.5,2.4,2.3,2.1,2,1.85],
 sail:  [3.2,3,2.6,2.45,2.4,2.35,2.3,2.3,2.25,2.2,2,1.95,1.9],
 shell: [2.2,2.1,2,1.95,2,2,1.95,1.95,1.95,1.9,1.9],
 whale: [3.4,3.3,3.2,3.05,2.85,2.7,2.55,2.35,2.2,2.15,2.05,1.95],
 watch: [2.25,2.25,2.2,2.15,2,2,1.9,1.85,1.8],
 port:  [3.7,3.6,3.4,3.2,3,2.8,2.6,2.5,2.35,2.25,2.1,2],
 bridge:[4.8,4.7,4.5,4.45,4.15,3.9,3.65,3.45,3.2,3,2.75,2.5,2.3,2.15,2],
 deep:  [3.1,3,2.9,2.65,2.45,2.35,2.25,2.2,2.2,2.15,2.1,2,1.95,1.9]
};
const layouts=Object.fromEntries(Object.entries(survey).map(([id,s])=>[id,{
 shop:s.store.at(-1),boss:s.guardian??s.arena.at(-1),gate:s.road.at(-1),entry:s.road[0],spawn:approach(s.road),gateApproach:approach([...s.road].reverse()),
 resident:communityStreets[id].patrol[0],return:communityStreets[id].roads[0][0],villageSpawn:approach(communityStreets[id].roads[0]),trails:[s.road,s.store,s.arena],streets:communityStreets[id].roads,streetWidths:streetWidths[id],width:id==='bridge'?5:7
}]));
export const districtLayout=id=>layouts[id];
