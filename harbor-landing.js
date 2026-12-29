import {SPAWN, point, BEACONS, buildable, land, walkPath} from './harbor-model.js';

// Keep the pier itself free. Use only guaranteed public sand, never an editable
// plot or a lantern that could complete a mission without a child's tap.
const landing = [
 [10,17],[6,17],[12,17],[2,16],[15,16],[0,14],[17,14],
 [0,9],[17,9],[0,6],[17,7],[1,2],[16,2],
 [4,0],[14,0],[9,0],[11,0],[7,0],[0,12],[17,12],
 [0,4],[17,5],[3,17],[14,17],[8,17],[8,15],[9,16]
].map(([x,y])=>point(x,y)).filter(i=>land(i)&&!buildable(i)&&!BEACONS.includes(i));
export function landingFor(peers,cells) {
 const queue=peers.filter(p=>p.cell===SPAWN).length;
 if(!queue)return SPAWN;
 const occupied=new Set(peers.map(p=>p.cell));
 const open=landing.filter(i=>!occupied.has(i));
 // If everyone joins at once, the snapshot still contains earlier arrivals
 // on the pier. Leave the first free stations for their in-flight walks.
 const preferred=open[queue-1]??open[0];
 if(preferred!==undefined&&walkPath(SPAWN,preferred,cells).length)return preferred;
 return open.find(i=>walkPath(SPAWN,i,cells).length)??SPAWN;
}

// Keep the local marker on the right square even when everyone visits one lamp.
export function sharedOffset(order,walking) {
 if(!order||walking)return [0,0];
 const n=(order-1)%6;
 return [(n%2?-1:1)*[40,40,22,22,54,54][n],[-6,-6,-33,-33,-44,-44][n]];
}
