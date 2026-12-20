import {decodeSceneImage} from './adventure-image.js';
import {preparePieces} from './home-piece-art.js';
import {ALBUM_ART} from './data/home-album-products.js';
import {CLASS_ART} from './data/guided-prize-art.js';
import {FARM_CROP_ART} from './data/farm-crop-art.js';
import {ZONE_SHOP_ART} from './data/zone-shop-art.js';
import {EXTRA_CELLS} from './data/home-extra-cells.js';
import {WALL_DECOR_ART} from './data/wall-decor-art.js';
import {HOME_EXPANSION_ART} from './data/home-expansion-art.js';
import {HOME_COMPLETION_ART} from './data/home-completion-art.js';
import {HOME_COLLECTION_ART} from './data/home-collection-art.js';
import {COLLECTION_ZONE_ART} from './data/collection-zone-art.js';
import {COLLECTION_FOOD_ART} from './data/collection-food-art.js';
import {LESSON_HARVEST_ART} from './data/lesson-harvest-art.js';
import {adventureMediaUrl as mediaUrl} from './adventure-media.js';
import {furnitureFor,HOME_ATLASES,FURNITURE} from './data/home-furniture.js';
import {HOME_CELLS} from './data/home-atlas-cells.js';
import {ensureSpatialArt} from './home-spatial-art.js';
import {DISPLAY_ATLASES} from './data/home-display-atlases.js';
import {spatialRole,fixtureRole} from './home-spatial-model.js';
const pending=new WeakMap();
export function ensureHomeArt(art,keys=['daisyHome'],{spatial=true}={}){
 let jobs=pending.get(art);if(!jobs){jobs=new Map();pending.set(art,jobs);}
 return Promise.all([...new Set(keys)].map(key=>{
  if(art[key])return art[key];if(jobs.has(key))return jobs.get(key);
  const task=(async()=>{const image=new Image();image.src=mediaUrl(key==='kitchenGround'?'assets/adventure-prototype/kitchen-ground-v1.png':key==='furniture'?'assets/adventure-prototype/furniture-v2.png':HOME_ATLASES[key]);await decodeSceneImage(image);
   const result=key==='kitchenGround'?image:{image,cells:key==='wallDecor'?WALL_DECOR_ART.cells:(ALBUM_ART[key]||DISPLAY_ATLASES[key]||HOME_CELLS[key]||EXTRA_CELLS[key]||HOME_EXPANSION_ART[key]||HOME_COMPLETION_ART[key]||HOME_COLLECTION_ART[key]||COLLECTION_ZONE_ART[key]||COLLECTION_FOOD_ART[key]||LESSON_HARVEST_ART[key]||FARM_CROP_ART[key]||CLASS_ART[key]||ZONE_SHOP_ART[key]).cells};art[key]=result;return result;
  })();jobs.set(key,task);task.catch(()=>jobs.delete(key));return task;
 })).then(async result=>{if(!spatial)return result;const styles=FURNITURE.filter(f=>keys.includes(f.atlas||'furniture')).map(f=>f.style);if(styles.length)await ensureSpatialArt(art,styles);return result;});
}
// A small ornament has no spatial variant. A failed optional room atlas must
// not hide its already loaded inventory illustration.
export async function ensureFurnitureThumbArt(art,id){
 const f=furnitureFor(id);
 if(!f)return;
 if(!f.atlas&&art.furniture)return preparePieces(art,[f]);
 const keys=[f.atlas||'furniture'];
 await Promise.all([ensureHomeArt(art,keys,{spatial:false}),preparePieces(art,[f])]);
 if(spatialRole(f)||fixtureRole(f))await ensureSpatialArt(art,[f.style]).catch(()=>{});
}
export const furnitureArtKeys=items=>items.map(item=>furnitureFor(item.id)?.atlas).filter(Boolean);
