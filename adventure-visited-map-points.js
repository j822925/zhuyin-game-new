import {DESTINATIONS, ISLAND_HUB, ISLAND_WORLD} from './adventure-exploration-model.js';
import {travelPlace} from './adventure-visited-places.js';

// The overview is an uncropped 3:2 copy of the playable painting.
export const ATLAS_IMAGE = 'assets/island-atlas/xiyu-overview-v1.webp';

function point(id, position) {
  return {id, x:100 * position.x / ISLAND_WORLD.width, y:100 * position.y / ISLAND_WORLD.height};
}

export const atlasPoints = [
  point('island', ISLAND_HUB),
  ...DESTINATIONS.map(gate => {
    if (gate.zone) return point('field:' + gate.zone, gate.threshold || gate);
    if (gate.kind === 'shop') return point('shop:' + gate.id, gate);
    // The route named forest on the island leads through the grove to the village.
    return point(gate.id, gate);
  })
];

export function atlasPointId(value) {
  const place = typeof value === 'string' ? travelPlace(value) : value;
  if (!place) return null;
  if (place.zone) return 'field:' + place.zone;
  if (place.peer) return 'harbor';
  if (place.shop || place.id === 'harbor' || place.id === 'island') return place.id;
  return 'forest';
}
