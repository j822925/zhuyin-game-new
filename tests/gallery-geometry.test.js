import test from 'node:test';
import assert from 'node:assert/strict';
import {galleryWalkable,galleryExit} from '../adventure-gallery.js';
import {cabinets,fits} from '../adventure-gallery-model.js';
import {exhibitAt,caseCamera,galleryGeometry,cabinetTarget,exhibitBox,exhibitRect} from '../adventure-gallery-art.js';
import {floorRoute} from '../adventure-floor-route.js';
import {furnitureFor} from '../data/home-furniture.js';
import {ZONE_SHOP_ART} from '../data/zone-shop-art.js';
import {GALLERY_STYLES} from '../data/gallery-styles.js';

const spawn={x:503,y:627};
const near=(a,b,label)=>assert(Math.abs(a-b)<1e-6,label+' ('+a+' vs '+b+')');
const silhouettes=[[0,0,128,128],[3,19,200,36],[52,7,21,185],[7,33,93,101]];
for(const {id:style} of GALLERY_STYLES){
 test(style+' – walk to each of nine showcases and return safely to the kitchen',()=>{
  const walkable=(x,y)=>galleryWalkable(x,y,style);
  function checkRoute(from,to,label){
   assert(walkable(from.x,from.y),label+' start');
   assert(walkable(to.x,to.y),label+' destination');
   const route=floorRoute(from,to,1024,682,8,walkable);
   assert(route.length>0,label+' no route');
   assert.deepEqual(route.at(-1),to,label+' incorrect destination');
   // The character interpolates between grid centers. Check the legs as
   // well as their endpoints to catch diagonals cutting into the glass.
   let prev=from;
   for(const point of route){
    const dx=point.x-prev.x,dy=point.y-prev.y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
    for(let i=1;i<=steps;i++){
     const x=prev.x+dx*i/steps,y=prev.y+dy*i/steps;
     assert(walkable(x,y),label+' blocked at '+x+','+y);
    }
    prev=point;
   }
  }
  assert.equal(cabinets.length,9);
  checkRoute(spawn,galleryExit,'direct exit');
  for(const cabinet of cabinets){
   const at=cabinetTarget(style,cabinet);
   checkRoute(spawn,at,'to '+cabinet.id);
   checkRoute(at,galleryExit,'from '+cabinet.id);
   checkRoute(galleryExit,at,'return to '+cabinet.id);
  }
 });
 test(style+' – every legal exhibit stays inside its glass bay, centered and resting on the shelf',()=>{
  let combinations=0;
  for(const k of cabinets){
   const [[left,top,right,bottom],,...shelves]=galleryGeometry(style,k.id);
   assert.equal(shelves.length,k.rows,k.id);
   assert(left>=0&&right<=1536&&top>=0&&bottom<=1024,k.id);
   for(let row=0;row<k.rows;row++){
    const [a,b,base,clearance,slope=0,post]=shelves[row];
    const pitch=(b-a)/k.size;
    for(let size=1;size<=3;size++)for(let slot=0;slot<k.size;slot++){
     if(!fits(k,slot,row,size,[]))continue;
     combinations++;
     const label=[k.id,row,slot,size].join('/');
     const box=exhibitBox(style,k,{row,slot,size});
     const x0=post?a:a+slot*pitch,x1=post?b:x0+size*pitch;
     if(!post)near(box.cx,(x0+x1)/2,label);
     else assert(box.cx+box.width/2<post-7||box.cx-box.width/2>post+7,label+' crosses post');
     if(!post)near(box.bottom,base+slope*(box.cx-a)/(b-a),label);
     assert(box.width>0&&box.width<x1-x0&&box.height>0&&box.height<=clearance,label);
     assert(box.bottom<=bottom&&box.bottom-clearance>=top,label);
     if(row>0)assert(box.bottom<shelves[row-1][2]-shelves[row-1][3],label+' row overlap');
     for(const source of silhouettes){
      const {x,y,w,h}=exhibitRect(box,source);
      assert(w>0&&h>0&&x>=left&&x+w<=right&&y>=top&&y+h<=bottom,label);
      assert(x>x0&&x+w<x1&&y>=box.bottom-clearance-1e-6,label);
      near(x+w/2,box.cx,label);
      near(y+h,box.bottom,label);
      near(w/h,source[2]/source[3],label);
     }
    }
   }
  }
  assert.equal(combinations,141);
 });
}

test('side glass cases keep full shelves in order, selectable, and clear of painted posts',()=>{
 const rails={jade:[239,1333],pearl:[264,1305],lavender:[165,1388]};
 for(const {id:style} of GALLERY_STYLES)for(const side of ['left','right']){
  const cabinet=cabinets.find(c=>c.id===side),rail=rails[style][side==='left'?0:1];
  for(const row of [0,1])for(const sizes of [[1,1,1],[1,2],[2,1]]){
   let slot=0,lastEdge=0;
   const items=sizes.map(size=>{
    const p={caseId:side,row,size,slot};slot+=size;return p;
   });
   for(const p of items){
    const label=[style,side,p.slot,p.size].join('/');
    const box=exhibitBox(style,cabinet,p),l=box.cx-box.width/2,r=l+box.width;
    assert(l-2>lastEdge,label+' overlaps adjacent exhibit or highlight');
    assert(r+2<rail-7||l-2>rail+7,label+' intersects metal trim');
    assert.equal(exhibitAt(style,cabinet,items,box.cx,box.bottom-5),p,label);
    lastEdge=r+2;
   }
  }
 }
});

test('all 27 cabinet zoom views keep the full cabinet visible and share shelf hit coordinates',()=>{
 assert.deepEqual(caseCamera('jade',null),{x:0,y:0,w:1536,h:1024});
 for(const {id:style} of GALLERY_STYLES)for(const k of cabinets){
  const [l,t,r,b]=galleryGeometry(style,k.id)[0];
  for(const aspect of [0.75,0.93,1.25,1.5,1.9]){
   const view=caseCamera(style,k,aspect);
  assert(view.x>=0&&view.y>=0&&view.x+view.w<=1536&&view.y+view.h<=1024);
   near(view.w/view.h,aspect);
   assert(view.x<l&&view.y<t&&view.x+view.w>r&&view.y+view.h>b);
  }
  const full=[];
  for(let row=0;row<k.rows;row++)for(let slot=0;slot<k.size;slot++)full.push({caseId:k.id,row,slot,size:1});
  for(const p of full){
   const box=exhibitBox(style,k,p);
   assert(Math.abs(box.tilt*box.width)<=(k.id==='left'||k.id==='right'?24.001:14.001));
   assert.equal(exhibitAt(style,k,full,box.cx,box.bottom-box.height/2),p);
  }
  assert.equal(exhibitAt(style,k,full,l,t),undefined);
 }
});

test('the gallery train rests on the wheels, excluding the next ornament in the shared sheet',()=>{
 const train=furnitureFor('gift-stone'),cell=ZONE_SHOP_ART[train.atlas].cells[train.index];
 // Measured in zoneDecor-dc7aba406c17.webp: wheels end on y=304, stray pixels start at 338.
 assert.equal(cell.x,380);
 assert.equal(cell.w,420);
 assert(cell.y<=120&&cell.y+cell.h>304&&cell.y+cell.h<=337);
 const cabinet=cabinets.find(k=>k.id==='acorn');
 for(const {id} of GALLERY_STYLES){
  const box=exhibitBox(id,cabinet,{row:1,slot:1,size:2});
  const rect=exhibitRect(box,[0,0,cell.w,185]);
  near(rect.y+rect.h,box.bottom,id);
  near(rect.w/rect.h,cell.w/185,id);
 }
});

// Front edge of each physical shelf, in room coordinates, from the
// illuminated corner around the receding pane. Check both ends of an item.
test('the side shelves clear the glass, the lid and the neighbouring rear exhibits',()=>{
 const measured={
  jade:[[239,303,605,48,74],[1333,1258,605,48,74]],
  lavender:[[165,265,642,55,78],[1388,1272,657,65,80]],
  pearl:[[264,323,644,45,77],[1305,1232,644,45,77]]
 };
 for(const {id:style} of GALLERY_STYLES)for(const [i,id] of ['left','right'].entries()){
  const [post,inner,y,fall,rise]=measured[style][i],k=cabinets.find(c=>c.id===id);
  const edge=x=>y-fall*Math.max(0,(x-post)/(inner-post));
  assert.equal(k.rows,2);
  for(const row of [0,1])for(const size of [1,2])for(let slot=0;slot+size<=3;slot++){
   const box=exhibitBox(style,k,{row,size,slot});
   for(const x of [box.cx-box.width/2,box.cx+box.width/2]){
    const rail=edge(x)-row*rise;
    assert(box.bottom<rail-3,'foot outside shelf');
    assert(box.bottom-box.height>rail-rise+4,'exhibit intersects divider or lid');
   }
  }
  const rear=cabinets.find(c=>c.id===(i?'window':'rack'));
  for(const row of [0,1])for(let slot=0;slot<rear.size;slot++){
   const box=exhibitBox(style,rear,{row,slot,size:1});
   assert(i?box.cx+box.width/2<inner-3:box.cx-box.width/2>inner+3);
  }
  assert.equal(galleryGeometry(style,'main').length,3);
 }
});
