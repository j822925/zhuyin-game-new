// The center of the sea painting is transparent and registers with the playable map.
let outerSea = null;
let retryAfter = 0;
const waterPatterns = new WeakMap();

function readyOuterSea() {
  if (!outerSea && Date.now() >= retryAfter) {
    outerSea = new Image();
    outerSea.onerror = () => {
      outerSea = null;
      retryAfter = Date.now() + 30000;
    };
    outerSea.src = 'assets/exploration/xiyu-outer-sea-v1.webp';
  }
  return outerSea?.complete && outerSea.naturalWidth ? outerSea : null;
}

// Reflect a small piece of the map's open water to cover the margins even offline.
function waterPattern(context, map) {
  if (waterPatterns.has(context)) return waterPatterns.get(context);
  const tile = document.createElement('canvas');
  const width = 128, height = 96;
  tile.width = width * 2;
  tile.height = height * 2;
  const paint = tile.getContext('2d');
  for (const dx of [1, -1]) for (const dy of [1, -1]) {
    paint.setTransform(dx, 0, 0, dy, dx < 0 ? tile.width : 0, dy < 0 ? tile.height : 0);
    paint.drawImage(map, map.naturalWidth * .165, map.naturalHeight * .035,
      map.naturalWidth * .04, map.naturalHeight * .04, 0, 0, width, height);
  }
  const pattern = context.createPattern(tile, 'repeat');
  waterPatterns.set(context, pattern);
  return pattern;
}

function drawOuterSea(context, sea, width, height, padX, padY) {
  if (padX === width / 2 && padY === height) {
    context.drawImage(sea, -padX, -padY, 2 * width, 3 * height);
    return;
  }
  // On very tall or wide screens, stretch only distant sea. The coast stays registered.
  const sourceX = [0, sea.naturalWidth / 4, sea.naturalWidth * .75, sea.naturalWidth];
  const sourceY = [0, sea.naturalHeight / 3, sea.naturalHeight * 2 / 3, sea.naturalHeight];
  const destX = [-padX, 0, width, width + padX];
  const destY = [-padY, 0, height, height + padY];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    context.drawImage(sea, sourceX[col], sourceY[row],
      sourceX[col + 1] - sourceX[col], sourceY[row + 1] - sourceY[row],
      destX[col], destY[row], destX[col + 1] - destX[col], destY[row + 1] - destY[row]);
  }
}

export function drawIslandLandscape(context, map, scene, size) {
  const {x, y, scale} = scene.camera;
  const {width, height} = size;
  const viewW = scene.width / scale, viewH = scene.height / scale;
  const extraX = Math.max(-x, x + viewW - width, 0);
  const extraY = Math.max(-y, y + viewH - height, 0);
  if (Math.max(extraX, extraY) * scale < .25) {
    context.drawImage(map, 0, 0, width, height);
    return;
  }
  const sea = readyOuterSea();
  if (!sea) {
    context.save();
    context.fillStyle = waterPattern(context, map);
    context.fillRect(x, y, viewW, viewH);
    context.restore();
  }
  context.drawImage(map, 0, 0, width, height);
  if (sea) drawOuterSea(context, sea, width, height, Math.max(width / 2, extraX), Math.max(height, extraY));
}
