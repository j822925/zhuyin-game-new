import test from 'node:test';
import assert from 'node:assert/strict';
import {markWaypoint,placeArrivalLabel} from '../adventure-wayfinding.js';
import {visitingDoorways} from '../island-visits-ui.js';

test('arrival name avoids both the HUD and the route beneath it at tablet and phone sizes',()=>{
  for(const [w,h] of [[1024,768],[768,1024],[375,667]]){
    const title={width:118,height:40};
    const obstacles=[{left:0,top:0,right:w,bottom:58},{left:8,top:58,right:92,bottom:112}];
    const at=placeArrivalLabel(w,h,title,obstacles);
    assert(at.x>=0&&at.y>=0&&at.x+title.width<=w&&at.y+title.height<=h);
    assert(obstacles.every(r=>at.x>=r.right||at.x+title.width<=r.left||at.y>=r.bottom||at.y+title.height<=r.top));
  }
});
test('shore access is named while useful existing assistive instructions survive',()=>{
  const attributes=new Map([['aria-label','走到路口回暖陽村']]);
  const button={dataset:{},getAttribute:key=>attributes.get(key),setAttribute:(key,value)=>attributes.set(key,value)};
  markWaypoint(button,'暖陽村','out');assert.equal(button.dataset.wayName,'暖陽村');
  assert.equal(button.dataset.waypoint,'out');assert.equal(attributes.get('aria-label'),'走到路口回暖陽村');
});
test('every guest-room doorway leads back to its origin and uses a valid threshold',()=>{
  for(const from of ['forest','room','bedroom','kitchen','bathroom']){
    const routes=visitingDoorways(from);assert(routes.length);
    for(const {to,x,y} of routes){assert(visitingDoorways(to).some(d=>d.to===from));assert(x>=0&&x<=1280&&y>=0&&y<=800);}
  }
  assert.deepEqual(visitingDoorways('room').map(d=>d.to).sort(),['bedroom','forest','kitchen']);
});
