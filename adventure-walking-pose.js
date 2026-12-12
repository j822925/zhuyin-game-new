// Rendering only. A player, resident or follower has a private visual clock.
// Terrain, collisions, follower tracks and saved coordinates stay authoritative.
const standard = typeof __BAISHA_BUILD__ === 'undefined' || !__BAISHA_BUILD__;
const actors = new WeakMap();
// An eight-cell cycle has four poses per footfall. Match stairPace's limit
// of four footfalls/second, even if the leader already left the staircase.
const maxPhase = Math.PI / 4 - 1e-8;
const phasePerMs = Math.PI * 4 / 1000;
const plantMs = 110;
const headings = new WeakMap();

// The grid route alternates short diagonal and axial segments on a staircase.
// Debounce only the painted facing. Keyboard, stick and game logic stay live.
export function stairFacing(owner, ground, point, facing, moving, routed, now) {
  if (!standard) return facing;
  const last = headings.get(owner);
  if (ground?.onLadder !== false || (moving && !routed)) {
    if (last) headings.delete(owner);
    return facing;
  }
  const prev = last && now >= last.now && now-last.now <= 250 &&
    Math.hypot(1.5*(point.x-last.x),point.y-last.y) <= 1.6 ? last : null;
  if (!moving) {
    if (prev && facing === prev.raw && point.x === prev.x && point.y === prev.y) {
      prev.now=now;
      return prev.shown;
    }
    headings.delete(owner);
    return facing;
  }
  const since = prev?.raw === facing ? prev.since : now;
  const shown = prev && now-since < 75 ? prev.shown : facing;
  headings.set(owner,{x:point.x,y:point.y,now,raw:facing,shown,since});
  return shown;
}

export function walkingPose(owner, ground, x, y, phase, moving, reduced, now = performance.now(), member = '') {
  if (!standard) return ground;
  let group = actors.get(owner);
  if (reduced) {
    group?.delete(member);
    return ground;
  }
  if (!group) { group = new Map(); actors.set(owner, group); }
  const last = group.get(member);
  const delta = last ? Math.hypot(1.5 * (x-last.x), y-last.y) : Infinity;
  // Ordinary ground travel cannot exceed 1.41% in one capped simulation tick.
  // Don't interpolate a warp, scene change, paused tab or direct placement.
  const elapsed = last ? now-last.now : Infinity;
  const prev = last && elapsed >= 0 && elapsed <= 250 &&
    delta <= 1.6 && (moving || delta < .0001) ? last : null;
  const step = ground.stride;
  let visible = phase;
  if (moving && prev?.moving) {
    // Measure the distance between successive treads, in either direction.
    // At a landing use actual flat travel. Never jump to an absolute stair index.
    const rungs = Math.abs(step - prev.step);
    const advance = rungs <= 1 ? rungs * Math.PI : Math.max(0, phase-prev.phase);
    visible = prev.visible + Math.min(maxPhase, phasePerMs*elapsed, advance);
  }
  let settle = prev?.settle;
  if (prev && (prev.moving !== moving ||
      (step === undefined) !== (prev.step === undefined))) {
    // Keep the old offset only. New movement is always shown immediately.
    const dx = prev.offsetX - (ground.x-x), dy = prev.offsetY - (ground.y-y);
    settle = Math.abs(dx)+Math.abs(dy) > 1e-6 ? {dx,dy,progress:0} : null;
  } else if (settle) {
    // At low FPS leave at least one in-between pose. A hidden tab or warp
    // bypasses the transition, so no animation timer has to run off-screen.
    settle.progress += Math.min(elapsed/plantMs,.5);
  }
  let px = ground.x, py = ground.y;
  if (settle) {
    const t = Math.min(1, settle.progress);
    const weight = 1-t*t*(3-2*t);
    px += settle.dx * weight;
    py += settle.dy * weight;
    if (t >= 1) settle = null;
  }
  const onLadder = ground.onLadder || (!moving && prev?.onLadder);
  group.set(member,{x,y,now,phase,moving,step,visible,onLadder,settle,offsetX:px-x,offsetY:py-y});
  return {...ground,x:px,y:py,onLadder,posePhase:visible};
}
