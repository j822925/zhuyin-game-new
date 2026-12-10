import {islandRole, outfitAsset} from './data/island-wardrobe.js';
import {walkOutfit} from './data/walk-outfits.js';

export function clothingPictureSources(id, large = false) {
  const outfit = walkOutfit(id);
  const original = id === 'daisy' ? 'rabbit' : id?.endsWith('-original') ? id.slice(0,-9) : null;
  if (!outfit && !(original && islandRole(original))) return [];
  const detail = 'assets/clothing-showcase/' + id + '.webp';
  const card = outfit?.thumb || (original ? outfitAsset(original,'base-card') : 'assets/clothing-showcase/' + id + '-card.webp');
  return large ? [detail,card] : [card,detail];
}

export function createClothingPicture(item, art, {large=false}={}) {
  const frame = document.createElement('span');
  frame.className = 'clothing-picture';
  const image = document.createElement('img');
  image.alt = item.name;
  image.loading = large ? 'eager' : 'lazy';
  image.decoding = 'async';
  image.draggable = false;
  image.style.objectFit = 'scale-down';
  const sources = clothingPictureSources(item.id,large);
  let next = 0;
  function showNext() {
    if (next < sources.length) {
      image.src = sources[next++];
      return;
    }
    frame.classList.add('clothing-picture-missing');
    frame.textContent = '服裝圖片暫時無法顯示';
  }
  image.onerror = showNext;
  frame.append(image);
  showNext();
  return frame;
}
