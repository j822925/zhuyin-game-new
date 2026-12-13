// The glass, brass uprights, and the two usable shelf planes are drawn from
// the same measurements. The carved base and its floor footprint stay fixed.
// Coordinates in the 1536 x 1024 room: outside, corner, inside, floor,
// fall along the receding face, storey height, lower trim, approach point.
const fittings={
 jade:    {left:[160,239,303,605,48,74,670,350,617],right:[1415,1333,1258,605,48,74,670,1205,618]},
 lavender:{left:[112,165,265,642,55,78,696,320,626],right:[1454,1388,1272,657,65,80,716,1205,629]},
 pearl:   {left:[174,264,323,644,45,77,693,374,621],right:[1400,1305,1232,644,45,77,693,1178,621]}
};
export function sideGeometry(style,id){
 const [outer,corner,inner,y,fall,pitch,foot,x,stop]=fittings[style][id];
 const l=Math.min(outer,inner),r=Math.max(outer,inner),dir=Math.sign(inner-outer);
 const split=(Math.abs(corner-outer)>Math.abs(inner-corner)*.8)?2:1;
 const profile={outer,corner,inner,y,fall,pitch,dir,split:dir>0?split:3-split};
 const row=n=>[l+7,r-7,y-pitch*n,36,0,corner,profile];
 return [[l-4,y-pitch*2-fall-9,r+4,foot],[x,stop],row(0),row(1)];
}
export function paneBox(shelf,cx,span){
 const [,,edge,height,,corner,{inner,fall,dir}]=shelf;
 const tilt=(cx-corner)*dir>0?-fall/(inner-corner):0;
 // Leave a margin for both ends of the exhibit on the angled glass.
 const width=Math.min(span-5,tilt?24/Math.abs(tilt):Infinity);
 const bottom=edge+tilt*(cx-corner)-(tilt?20:13);
 return {cx,bottom,width,height,tilt};
}
const palettes={
 jade:{back:['#354947','#75613e','#344d4a','#133735'],pad:['#164643','#468579','#d5d9aa'],glass:'#e1ffef',bronze:'#73380c',gold:'#dd8931'},
 lavender:{back:['#a88898','#f3d7b4','#e5cbc3','#b384a7'],pad:['#ae82aa','#ebc3d5','#fff2d6'],glass:'#fff9ee',bronze:'#884818',gold:'#e69b50'},
 pearl:{back:['#aa8d68','#f6e2ac','#efe6c0','#94aca0'],pad:['#8baf9d','#cde0c4','#fff9e1'],glass:'#effff7',bronze:'#915823',gold:'#e0a755'}
};
function grad(c,x,y,X,Y,colors){
 const g=c.createLinearGradient(x,y,X,Y);
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
 return g;
}
function path(c,points){
 c.beginPath();
 for(const [i,p] of points.entries()){
  if(i===0)c.moveTo(...p);
  else if(p.length===4)c.quadraticCurveTo(...p);
  else c.lineTo(...p);
 }
}
function stroke(c,color,width){c.lineWidth=width;c.strokeStyle=color;c.stroke();}
function fill(c,color){c.fillStyle=color;c.fill();}
function lamp(c,x,y,r){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'#fffde4f5');g.addColorStop(.24,'#ffcf72bc');g.addColorStop(.59,'#ffca6640');g.addColorStop(1,'#ffcc6100');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
 c.beginPath();c.ellipse(x,y,4.7,1.45,0,0,Math.PI*2);fill(c,'#ffffed');
}
function post(c,x,top,base,p,width){
 const w=width/2;
 c.fillStyle=grad(c,x-w,0,x+w,0,[p.bronze,p.gold,'#fffdd2','#ffe397',p.gold,p.bronze]);
 c.fillRect(x-w,top,width,base-top);
 for(const y of [top+2,base-2]){
  c.beginPath();
  if(c.roundRect)c.roundRect(x-w-1,y-2,width+2,4,1.6);
  else c.rect(x-w-1,y-2,width+2,4);
  c.fill();stroke(c,p.bronze,.55);
 }
}
// The central dome is a single tall bay with a lit velvet back. Keep
// its original curved frame, but do not draw a middle shelf through it.
function dome(c,bg){
 const p=palettes.jade;
 c.save();
 path(c,[[619,473],[620,441,633,435],[657,433],[893,433],[913,434],[932,439,932,472],[907,480],[648,480]]);
 c.closePath();c.clip();
 c.fillStyle=grad(c,0,433,0,477,['#49371e','#816a3d','#526354','#1b413d','#0d302f']);
 c.fillRect(615,432,321,52);
 c.globalAlpha=.57;c.drawImage(bg,278,183,220,50,615,432,321,52);c.globalAlpha=1;
 for(const x of [634,666,883,916]){
  path(c,[[x-1,435],[x-1,470],[x+1,470],[x+1,435]]);fill(c,'#fff3ac5c');
 }
 path(c,[[617,477],[669,460],[879,460],[933,476],[930,484],[615,484]]);
 fill(c,grad(c,0,460,0,481,['#16423b','#407e67','#3c7660','#145443']));
 for(const x of [695,775,854])lamp(c,x,436,32);
 for(const x of [631,701,774,848,920])lamp(c,x,482,16);
 for(const x of [657,792,901]){
  path(c,[[x,432],[x+8,432],[x-9,482],[x-25,482]]);fill(c,'#ffffe817');
 }
 post(c,650,432,481,p,5);post(c,900,432,481,p,5);
 c.restore();
}
// Sprite coordinates for the original painted glass lids and matching fabric.
const material={
 jade:{lid:[[160,476,143,45],[1258,476,157,45]],lining:[276,184,222,46]},
 lavender:{lid:[[112,483,153,66],[1272,484,182,74]],lining:[253,196,258,54]},
 pearl:{lid:[[174,527,149,52],[1232,527,168,52]],lining:[280,214,208,41]}
};
function side(c,profile,p,bg,texture){
 const {outer,corner,inner,y,fall,pitch,dir}=profile;
 const b=Math.abs(corner-outer),w=Math.abs(inner-outer),d=fall,h=2*pitch;
 c.save();c.translate(outer,y);c.scale(dir,1);c.lineJoin='round';c.lineCap='round';
 // Opaque back lining and two illuminated glass bays.
 path(c,[[0,0],[0,-h],[w-b,-h-d],[w,-h-d],[w,-d],[b,0]]);
 c.closePath();fill(c,p.back[0]);
 c.save();c.clip();
 for(let n=0;n<2;n++){
  const floor=-n*pitch;
  c.save();c.translate(0,floor);
  path(c,[[-2,-pitch-d-1],[w+2,-pitch-d-1],[w+2,-d],[b,0],[-2,0]]);
  c.closePath();c.clip();
  c.fillStyle=grad(c,0,-pitch-d,0,0,p.back);c.fillRect(-1,-pitch-d-1,w+2,pitch+d+2);
  c.globalAlpha=.68;c.drawImage(bg,...texture.lining,0,-pitch-d,w,pitch+d);c.globalAlpha=1;
  c.fillStyle=grad(c,0,0,w,0,['#391c1045','#ffe09c22','#ffffff09','#fff0ce42','#341e1835']);c.fillRect(0,-pitch-d,w,pitch+d);
  for(const x of [w-b,w-10]){
   path(c,[[x,-pitch-d],[x,-d]]);stroke(c,'#ffe8a154',2);
  }
  c.fillStyle=grad(c,0,-pitch,0,-pitch+20,['#54290866','#a4601300']);c.fillRect(0,-pitch,b,20);
  if(n===1){
   lamp(c,b*.3,-pitch+8,23);lamp(c,b*.76,-pitch+8,25);lamp(c,w-20,-pitch-d+25,26);
  }
  // The shelf recedes behind the far objects too. Its back edge must
  // not continue horizontally through either face of the cabinet.
  c.save();
  path(c,[[0,0],[b,0],[w,-d],[w,-d-36],[b-7,-32],[11,-32]]);
  c.closePath();c.clip();
  c.globalAlpha=n ? .50 : .78;
  c.fillStyle=grad(c,0,-d-26,b,0,p.pad);c.fillRect(0,-d-36,w,d+36);
  c.globalAlpha=.18;c.drawImage(bg,...texture.lining,0,-d-36,w,d+36);
  c.globalAlpha=.55;
  for(const x of [b*.32,b*.74,w-13]){
   const shift=x>b?(x-b)*d/(w-b):0;
   lamp(c,x,-shift-3,15);
  }
  c.restore();
  c.restore();
 }
 // Subtle glass reflections stay behind the objects.
 for(const x of [8,b*.36,b-9,w-22,w-13]){
  c.fillStyle=grad(c,0,-h-d,0,0,['#ffffff05','#fffde552','#fffde508','#ffffff4d']);
  c.fillRect(x,-h-d,x===8?4:1.7,h+d);
 }
 path(c,[[b,0],[b,-h],[w,-h-d],[w,-d]]);fill(c,'#27140c0e');
 for(const x of [13,b*.62,w-42]){
  path(c,[[x,-h-d],[x+18,-h-d],[x-22,0],[x-27,0]]);fill(c,'#ffffee1a');
 }
 c.restore();
 // Brass lip on the plinth and a narrow bevel on the one glass shelf.
 const rail=(at)=>path(c,[[0,at-3],[2,at,9,at],[b-4,at],[b,at,b+4,at-3],[w,at-d]]);
 rail(0);stroke(c,p.bronze,6);stroke(c,p.gold,4);stroke(c,'#fff7c0',1.65);
 rail(-pitch);stroke(c,'#417b70',3.8);stroke(c,'#b7e4d2',2.65);
 rail(-pitch-1);stroke(c,'#fffff5',1.4);
 post(c,1,-h,0,p,5);post(c,w,-h-d,-d,p,5);post(c,b,-h,0,p,6);
 const cap=[[0,-h-3],[0,-h-7,w-b-8,-h-d-1],[w-b,-h-d-6,w-b+8,-h-d-6],[w-8,-h-d-6],[w+5,-h-d-6,w,-h-d],[b+5,-h-3],[b,-h,b-7,-h],[10,-h],[0,-h,0,-h-3]];
 path(c,cap);c.closePath();fill(c,p.back[2]);
 c.save();c.clip();
 if(dir<0){c.translate(w,0);c.scale(-1,1);}
 c.drawImage(bg,...texture.lid[dir>0?0:1],0,-h-d-6,w,d+7);c.restore();
 stroke(c,p.bronze,4.7);stroke(c,p.gold,3.2);stroke(c,'#fffbd9',1.4);
 rail(-h+1);stroke(c,p.bronze,7);stroke(c,p.gold,5.5);
 rail(-h);stroke(c,grad(c,0,0,w,0,['#f4b55d','#fffce2',p.gold,'#fffde3','#edbb61']),3.3);
 rail(-h-.8);stroke(c,'#fffce1',1);
 for(const x of [8,b-3,w-4])lamp(c,x,-h-(x>b?d-3:0),9);
 c.restore();
}
// A small cached layer for each case, shared by room view and close-up.
// No separate room downloads or repeated gradient work in the walking loop.
export function makeCaseLayers(style,geometry,bg){
 const layers=[];
 for(const id of style==='jade'?['main','left','right']:['left','right']){
  const [[l,t,r,b],,shelf]=geometry(style,id);
  const layer=document.createElement('canvas'),x=l-5,y=t-5;
  layer.width=(r-l+10)*3;layer.height=(b-t+10)*3;
  const c=layer.getContext('2d');c.scale(3,3);c.translate(-x,-y);
  if(id==='main')dome(c,bg);else side(c,shelf[6],palettes[style],bg,material[style]);
  layers.push({layer,x,y});
 }
 return c=>{for(const {layer,x,y} of layers)c.drawImage(layer,x,y,layer.width/3,layer.height/3);};
}
