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

let galleryFailures=0;
async function enterGallery() {
  if (door.disabled || world.dataset.area !== 'kitchen') return;
  door.disabled = true;
  let timer;
  try {
    const trial = document.querySelector('link[href*="adventure-candidate-baisha-v1.css"]');
    const path = trial ? './adventure-gallery.bundle.js?v=20261222-prizes1' : './adventure-gallery-stride.bundle.js?v=20261222-prizes1';
    const next = galleryFailures ? path+'&retry='+galleryFailures : path;
    const {openGallery} = await Promise.race([
      import(next),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('gallery_timeout')),15000);})
    ]);
    clearTimeout(timer);
    galleryFailures=0;
    if(world.dataset.area!=='kitchen')return;
    const resources={};
    document.dispatchEvent(new CustomEvent('gallery-request-art',{detail:resources}));
    await openGallery(globalThis.ForestStudent,resources.art);
    const gallery=document.querySelector('dialog.gallery-room[open]');
    if(!gallery)return;
    const map=document.createElement('button');
    map.type='button';map.className='visited-map-open';map.textContent='🗺️ 地圖';map.ariaLabel='開啟到訪地圖';
    const bag=document.createElement('button');bag.type='button';bag.textContent='🎒 物品';bag.ariaLabel='打開物品';
    function openControl(event){if(!gallery.querySelector('.gallery-panel[hidden]'))return;gallery.dispatchEvent(new Event('gallery-pause'));document.dispatchEvent(new Event(event));}
    bag.onclick=()=>openControl('gallery-open-inventory');map.onclick=()=>openControl('gallery-open-map');
    gallery.querySelector('header').append(bag,map);
    const arrived=(id,host)=>document.dispatchEvent(new CustomEvent('gallery-travel-place',{detail:{id,host}}));
    arrived('gallery',gallery);
    gallery.addEventListener('close',()=>{if(world.dataset.area==='kitchen')arrived('kitchen');},{once:true});
    doorLabel.textContent = ' 展示室';
    door.setAttribute('aria-label', '展示室');
  } catch {
    galleryFailures++;
    doorLabel.textContent = ' 重試展示室';
    door.setAttribute('aria-label', '重試展示室');
  } finally {
    clearTimeout(timer);
    door.disabled = false;
  }
}
door.addEventListener('click',()=>document.dispatchEvent(new Event('gallery-door-approach')));
document.addEventListener('gallery-door-arrived',enterGallery);
document.addEventListener('gallery-map-entry',enterGallery);
