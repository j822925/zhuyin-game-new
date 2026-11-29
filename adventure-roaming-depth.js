import {roamingStairs} from './data/roaming-stairs.js';
import {residentHomeFloors} from './data/resident-home-floors.js';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
// Ground Y (percent of painting) and visible body height at the two landings.
// Community heights follow the scale of the doors in each illustration.
const settings = {
  island: [5, 86, 1.875, 2.34375],
  field: [16, 94, 8.5, 14.5],
  community: {
    bud: [19, 91, 3.25, 6.6], stone: [24, 92, 4, 7.3],
    sand: [19, 92, 3.3, 7], sail: [35, 94, 3.8, 7.2],
    shell: [26, 94, 4, 7.4], whale: [48, 91, 4.9, 7.8],
    watch: [30, 91, 3.7, 7.5], port: [33, 92, 4, 8.2],
    bridge: [38, 94, 3.8, 7.7], deep: [20, 93, 3.2, 7.2]
  }
};

// All calculations use the original painting, independent of camera movement or zoom.
export function roamingHeight(area, id, y) {
  if (area === 'home') {
    const {tabletop, tableFoot} = residentHomeFloors[id];
    // Compare the child and the table at the same depth. Use that same
    // reference for the host, then scale smoothly towards the entry mat.
    const atTable = (tableFoot - tabletop) * 1.38;
    return atTable * (1 + .009 * (clamp(y, 50, 100) - tableFoot));
  }
  const [far, near, small, large] = area === 'community' ? settings.community[id] : settings[area];
  return small + (large - small) * clamp((y - far) / (near - far), 0, 1);
}

function stepAt(area, id, x, y) {
  const flights = area === 'island' ? roamingStairs.island : roamingStairs[area]?.[id];
  if (!flights) return null;
  for (const flight of flights) {
    const {dx, dy, slope, stops, halfWidth} = flight;
    const rise = dy - slope * dx;
    const progress = (y - flight.y - slope * (x - flight.x)) / rise;
    if (progress < 0 || progress > 1) continue;
    const across = Math.abs(x - flight.x - dx * progress) / halfWidth;
    if (across >= 1) continue;
    let index = 0;
    while (index + 2 < stops.length && stops[index + 1] < progress) index++;
    const interval = stops[index + 1] - stops[index];
    const fraction = (progress - stops[index]) / interval;
    // Feather only the outer margin so entering sideways also looks continuous.
    const weight = clamp((1 - across) / .22, 0, 1);
    return {flight, index, fraction, interval, weight, rise};
  }
  return null;
}

export function walkingGround(area, id, x, y, moving, dx = 0, dy = 0) {
  const height = roamingHeight(area, id, y);
  const step = stepAt(area, id, x, y);
  if (!step) return {x, y, height};
  const {flight, index, fraction, interval, weight} = step;
  // Transfer weight between planted feet, and settle on a tread when stopping.
  const t = clamp((fraction - .27) / .46, 0, 1);
  const climbing = Math.abs(dy - flight.slope * dx) > .18 * Math.hypot(1.5 * dx, dy);
  const planted = moving && climbing ? t * t * (3 - 2 * t) : Math.round(fraction);
  const shift = (planted - fraction) * interval * weight;
  return {x: x + flight.dx * shift, y: y + flight.dy * shift, height,
    stride: climbing ? index + fraction : undefined, onLadder: !!flight.ladder && climbing};
}

// Up/down follows the slant of a narrow ladder. Horizontal input remains free at landings.
export function ladderVelocityX(area, id, x, y, vx, vy) {
  if (Math.abs(vy) <= Math.abs(vx) * 1.5) return vx;
  const step = stepAt(area, id, x, y);
  if (!step?.flight.ladder) return vx;
  const f = step.flight;
  const center = f.x + f.dx * (y - f.y) / f.dy;
  return vy * f.dx / f.dy + (center - x) * 5;
}

// Velocities are painting percentages per second. Limit ascents and descents
// to four tread changes a second; walking across a tread keeps the normal pace.
export function stairPace(area, id, x, y, vx, vy) {
  const step = stepAt(area, id, x, y);
  if (!step) return 1;
  const rate = Math.abs((vy - step.flight.slope * vx) / (step.rise * step.interval));
  return rate <= 4 ? 1 : 1 - step.weight * (1 - 4 / rate);
}
