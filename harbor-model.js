// Pool of materials shared by the toy workbench, renderer and room server.
// Codes are permanent. Keep new ones additive so that an older drawing is readable.
export const EDGE=18, LEVELS=9, MAX_COLUMNS=EDGE*EDGE;
export const HARBOR_ZONES=Object.freeze(['bud','stone','sand','sail','shell','whale','watch','port','bridge','deep']);
export const MATERIALS=[
 ['w','松木','plank','#f7cb83'],['b','木樑','beam','#b77742'],['s','石磚','brick','#abb9c2'],
 ['v','奶油牆','plaster','#fff1c1'],['u','藍牆','plaster','#87c8db'],['p','櫻花牆','plaster','#ffb0af'],
 ['d','木門','door','#ad633e'],['f','花窗','window','#fbda95'],['g','玻璃','glass','#8ce2ef'],
 ['r','紅屋頂','roof','#e67552'],['a','藍屋頂','roof','#5a9dd0'],['m','苔屋頂','roof','#72ad76'],
 ['t','草地','turf','#93ca62'],['c','花叢','flower','#f78e89'],['h','樹木','tree','#53a778'],
 ['l','提燈','lamp','#ffca53'],['o','水池','pond','#52cbd9'],['k','小旗','flag','#ff795e'],
 ['1','番茄紅','paint','#fa6e5a'],['2','橘子橙','paint','#ffab4f'],['3','星星黃','paint','#ffde54'],
 ['4','青草綠','paint','#86ce5c'],['5','海水藍','paint','#5cbdec'],['6','藍莓紫','paint','#a68cdc'],
 ['7','桃花粉','paint','#fa9bc4'],['8','雲朵白','paint','#fff9ed'],['9','夜空黑','paint','#48506d']
].map(([key,title,kind,color],i)=>Object.freeze({key,title,kind,color,family:Math.floor(i/9)}));
export const MATERIAL=Object.freeze(Object.fromEntries(MATERIALS.map(item=>[item.key,item])));
export const point=(x,y)=>y*EDGE+x;
export const xy=i=>[i%EDGE,Math.floor(i/EDGE)];
export const SPAWN=point(8,16);
export const BEACONS=Object.freeze([[1,3],[1,11],[4,16],[13,16],[16,11],[16,4],[12,1],[6,1]].map(p=>point(...p)));
export const validCell=i=>Number.isInteger(i)&&i>=0&&i<MAX_COLUMNS;
export function land(i){
 if(!validCell(i))return false;
 const [x,y]=xy(i);
 return Math.abs(2*x-EDGE+1)+Math.abs(2*y-EDGE+1)<=28;
}
export function buildable(i){
 if(!land(i)||BEACONS.includes(i))return false;
 const [x,y]=xy(i);
 // A public walkway and landing remain accessible even on a full island.
 return x>0&&y>0&&x<EDGE-1&&y<EDGE-1&&Math.abs(2*x-EDGE+1)+Math.abs(2*y-EDGE+1)<=24&&!(y>=15&&(x===8||x===9));
}
export const CODES=new Set(MATERIALS.map(x=>x.key));
export const isDecoration=k=>['c','h','l','k'].includes(k);
export function validColumn(s){
 return typeof s==='string'&&s.length<=LEVELS&&[...s].every((k,i)=>CODES.has(k)&&(i===s.length-1||!isDecoration(k)));
}
export function validBoard(cells){
 return !!cells&&typeof cells==='object'&&!Array.isArray(cells)&&Object.keys(cells).length<=MAX_COLUMNS&&
 Object.entries(cells).every(([p,c])=>String(+p)===p&&buildable(+p)&&!!c&&validColumn(c));
}
export function checkEdit(cells,owners,who,i,before,after){
 if(!buildable(i))return 'path';
 if(!validColumn(before)||!validColumn(after)||(cells[i]||'')!==before)return 'changed';
 if(owners[i]&&owners[i]!==who)return 'owned';
 if(!(after===before.slice(0,-1)&&before.length||after.length===before.length+1&&after.startsWith(before)))return 'invalid';
 return '';
}
export function applyEdit(cells,owners,who,i,after){
 if(after){cells[i]=after;if(owners)owners[i]=who;}
 else{delete cells[i];if(owners)delete owners[i];}
}
export function canStand(cells,i){
 if(!land(i))return false;
 const stack=cells?.[i];return !stack||(stack.length===1&&!isDecoration(stack)&&!['o','d','f','g'].includes(stack));
}
export function walkPath(from,to,cells=null){
 if(!land(from)||!land(to)||from===to)return [];
 const queue=[from],parent=new Map([[from,-1]]);
 for(let i=0;i<queue.length&&!parent.has(to);i++){
  const at=queue[i],[x,y]=xy(at);
  for(const [u,v] of [[x+1,y],[x,y+1],[x-1,y],[x,y-1]]){
   const key=point(u,v);if(u<0||u>=EDGE||parent.has(key)||!canStand(cells,key))continue;
   parent.set(key,at);queue.push(key);
  }
 }
 const path=[];if(parent.has(to))for(let at=to;at!==from;at=parent.get(at))path.unshift(at);
 return path;
}
// A starter is an ordinary, editable drawing. No starter is ever forced on a saved plot.
export function starter(name='cottage'){
 const cells={};
 const put=(x,y,stack)=>{if(buildable(point(x,y)))cells[point(x,y)]=stack};
 if(name==='cottage'||name==='cove'){
  const blue=name==='cove',wall=blue?'u':'v',roof=blue?'a':'r';
  for(let x=5;x<=11;x++)for(let y=4;y<=9;y++){
   const edge=x===5||x===11||y===4||y===9;
   const window=(y===9&&[6,10].includes(x))||(x===11&&[5,8].includes(y));
   const post=(x===5||x===11)&&(y===4||y===9);
   const h=Math.min(x-5,11-x);
   let body=(edge?post?'bbb':x===8&&y===9?'dd'+wall:window?wall+'f'+wall:wall.repeat(3):'www');
   put(x,y,body+roof.repeat(1+h));
  }
  for(let y=10;y<=14;y++)for(let x=8;x<=9;x++)put(x,y,'s');
  for(const [x,y] of [[6,10],[7,10],[10,10],[11,10],[4,7],[12,6],[12,7]])put(x,y,'c');
  put(7,12,'l');put(10,12,'l');put(4,11,'h');put(13,9,'h');put(3,6,'h');
  put(6,5,'bbbbb');if(blue)put(8,6,'wwwaaaak');
  for(let x=12;x<=14;x++)for(let y=11;y<13;y++)put(x,y,'o');
 }else if(name==='lighthouse'){
  for(let x=6;x<10;x++)for(let y=5;y<9;y++)put(x,y,((x===6||x===9)&&(y===5||y===8))?'s1188':'s118811');
  for(let x=7;x<9;x++)for(let y=6;y<8;y++)put(x,y,'s118811gr');
  for(let y=10;y<15;y++){put(7,y,'w');put(8,y,'w');}
  for(const [x,y] of [[5,9],[10,9],[6,12],[9,12]])put(x,y,'l');
  put(12,6,'h');put(11,6,'h');put(5,6,'c');put(10,8,'c');
 }else if(name==='heart'){
  ['0110110','1111111','1111111','0111110','0011100','0001000'].forEach((row,y)=>[...row].forEach((bit,x)=>{if(bit==='1')put(5+x,5+y,'7'+(y===1&&x===1?'8':'1'))}));
  put(4,9,'c');put(12,9,'c');put(5,12,'l');put(11,12,'l');
 }else if(name==='park'){
  for(const [x,y,s] of [[3,8,'h'],[14,8,'h'],[5,5,'c'],[11,5,'c'],[6,12,'c'],[11,12,'c'],[8,5,'l'],[9,5,'l']])put(x,y,s);
 }
 return cells;
}
export const harborDefaults=()=>({house:{},mine:{},done:[]});
export function validPlan(data){
 return data&&typeof data==='object'&&Object.keys(data).every(k=>['house','mine','done'].includes(k))&&
 validBoard(data.house)&&validBoard(data.mine)&&
 Array.isArray(data.done)&&data.done.length<=10&&new Set(data.done).size===data.done.length&&data.done.every(k=>HARBOR_ZONES.includes(k));
}
