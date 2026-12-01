const world = document.getElementById('world');
const door = document.querySelector('.gallery-kitchen-door');
const kitchen = document.querySelector('.kitchen-link');
const doorLabel = door.lastChild;
kitchen.addEventListener('click', () => {
  if (world.dataset.area === 'room') document.getElementById('room-kitchen').click();
});

function syncDoor() {
  const area = world.dataset.area;
  const ready = (area === 'room' || area === 'kitchen') && globalThis.ForestStudent?.currentState;
  kitchen.hidden = !ready || area !== 'room';
  door.hidden = !ready || area !== 'kitchen';
}

let area;
new MutationObserver(() => {
  if (area === world.dataset.area) return;
  area = world.dataset.area;
  syncDoor();
}).observe(world, {attributes: true, attributeFilter: ['data-area']});
document.addEventListener('adventure-ui-ready', syncDoor);
syncDoor();

door.addEventListener('click', async () => {
  if (door.disabled || world.dataset.area !== 'kitchen') return;
  door.disabled = true;
  try {
    const {openGallery} = await import('./adventure-gallery.bundle.js?v=20261201-residents81');
    await openGallery(globalThis.ForestStudent);
    doorLabel.textContent = ' 展示室';
    door.setAttribute('aria-label', '展示室');
  } catch {
    doorLabel.textContent = ' 重試展示室';
    door.setAttribute('aria-label', '重試展示室');
  } finally {
    door.disabled = false;
  }
});
