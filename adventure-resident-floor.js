import {findPath} from './adventure-model.js';

// Use the same original art coordinates for thumb movement, tap-to-walk,
// conversations and the exit, independent of camera crop and zoom.
export function onHomeFloor(room, {x, y}) {
  let inside = false;
  const outline = room.floor;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, ay] = outline[j], [bx, by] = outline[i];
    // Include the traced edge when converting through pixels introduces
    // sub-pixel rounding. A tap and the navigator must agree on that edge.
    if (Math.abs((x-ax)*(by-ay)-(y-ay)*(bx-ax))<1e-7 &&
        x>=Math.min(ax,bx)-1e-8 && x<=Math.max(ax,bx)+1e-8 &&
        y>=Math.min(ay,by)-1e-8 && y<=Math.max(ay,by)+1e-8) return true;
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
  }
  return inside;
}

export function homeRoute(room, from, to) {
  const pixels = p => ({x: p.x * 9.6, y: p.y * 6.4});
  const percent = p => ({x: p.x / 9.6, y: p.y / 6.4});
  const walkable = (x, y) => onHomeFloor(room, {x: x / 9.6, y: y / 6.4});
  const segment = (a,b) => clearFloorSegment(room,percent(a),percent(b));
  const path = findPath(pixels(from), pixels(to), walkable, {width: 960, height: 640, cell: 16}, segment);
  return path?.map(percent) ?? [];
}

// A diagonal grazing the corner of a basket can leave the floor for less
// than one pixel. Check actual edges so walking never stalls on a tap route.
function clearFloorSegment(room, a, b) {
  if (!onHomeFloor(room,a) || !onHomeFloor(room,b) ||
      !onHomeFloor(room,{x:(a.x+b.x)/2,y:(a.y+b.y)/2})) return false;
  const dx=b.x-a.x, dy=b.y-a.y;
  for (let i=0,j=room.floor.length-1; i<room.floor.length; j=i++) {
    const [x,y]=room.floor[j], [nx,ny]=room.floor[i];
    const ex=nx-x, ey=ny-y, cross=dx*ey-dy*ex;
    if (Math.abs(cross)<1e-9) continue;
    const t=((x-a.x)*ey-(y-a.y)*ex)/cross;
    const u=((x-a.x)*dy-(y-a.y)*dx)/cross;
    if (t>1e-8 && t<1-1e-8 && u>=-1e-8 && u<=1+1e-8) return false;
  }
  return true;
}

// Stand beside the host. Try the visitor's side first and respect the shape
// of the floor if the resident stops beside a bed or a workbench.
export function homeConversationRoute(room, from, host) {
  const side = from.x < host.x ? -1 : 1;
  const spacing = (room.tableFoot - room.tabletop) * .62;
  for (const offsetY of [2, 6, -3, 10]) {
    for (const sign of [side, -side]) {
      const to = {x: host.x + sign * spacing, y: host.y + offsetY};
      const route = homeRoute(room, from, to);
      if (route.length) return route;
    }
  }
  return [];
}

export function crossesHomeDoor(room, from, to) {
  return to.y > from.y && to.y >= room.door[1] - 1 && Math.abs(to.x - room.door[0]) < 7.5;
}
