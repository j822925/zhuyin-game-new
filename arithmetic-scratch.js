// Keep one stroke per finger or pencil. A second finger (often a resting
// palm) must never splice a line into the current sum or end its stroke.
export function mountScratch(canvas, panel) {
 const ctx = canvas.getContext('2d');
 let stroke = null;
 function position(event) {
  const r = canvas.getBoundingClientRect();
  if (!(r.width > 0 && r.height > 0)) return null;
  return [(event.clientX - r.left) * canvas.width / r.width,
          (event.clientY - r.top) * canvas.height / r.height];
 }
 function stop() {
  const id = stroke?.id;
  stroke = null;
  if (id != null && canvas.hasPointerCapture?.(id)) {
   try { canvas.releasePointerCapture(id); } catch { /* detached */ }
  }
 }
 function paint([x, y]) {
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#294d41';
  ctx.beginPath();
  ctx.moveTo(stroke.x, stroke.y);
  ctx.lineTo(x, y);
  ctx.stroke();
  stroke.x = x;
  stroke.y = y;
 }
 canvas.onpointerdown = event => {
  if (stroke || event.button !== 0) return;
  const point = position(event);
  if (!point) return;
  try { canvas.setPointerCapture(event.pointerId); } catch { return; }
  stroke = { id: event.pointerId, x: point[0], y: point[1] };
  paint(point);
 };
 canvas.onpointermove = event => {
  if (stroke?.id !== event.pointerId) return;
  if (!event.buttons) return stop();
  const point = position(event);
  if (!point) return stop();
  paint(point);
 };
 canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = event => {
  if (stroke?.id === event.pointerId) stop();
 };
 panel.addEventListener('toggle', () => { if (!panel.open) stop(); });
 canvas.ownerDocument.addEventListener('visibilitychange', () => {
  if (canvas.ownerDocument.hidden) stop();
 });
 canvas.ownerDocument.defaultView?.addEventListener('blur', stop);
 return {
  stop,
  clear() {
   stop();
   ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
 };
}
