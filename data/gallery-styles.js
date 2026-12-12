// A gallery finish is a permanent unlock, separate from furniture instances,
// the four rooms' wallpaper, and the saved list of exhibits.
export const GALLERY_STYLES=[
 ['jade','星海翡翠',0],
 ['lavender','月光薰衣草',1500],
 ['pearl','珍珠貝殼',1500]
].map(([id,name,price])=>{
 const src='assets/home-suites-v3/gallery-'+id+'.webp';
 return {id,name,price,src,thumb:price?src.replace('.webp','-thumb.webp'):src,description:'展示室風格',zoneShop:'watch'};
});
export const paidGalleryStyles=GALLERY_STYLES.filter(g=>g.price>0);
export function ownedGalleryStyles(state){
 const ids=state?.galleryStyles?.owned;
 return ['jade',...paidGalleryStyles.filter(g=>Array.isArray(ids)&&ids.includes(g.id)).map(g=>g.id)];
}
export function activeGalleryStyle(state){
 const id=state?.galleryStyles?.active;
 return ownedGalleryStyles(state).includes(id)?id:'jade';
}
function revision(state){
 const n=state?.galleryStyles?.revision;
 return Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER?n:0;
}
export function selectGalleryStyle(state,id){
 if(!state||!ownedGalleryStyles(state).includes(id))return null;
 if(activeGalleryStyle(state)===id)return state;
 return {...state,galleryStyles:{owned:ownedGalleryStyles(state).slice(1),active:id,revision:revision(state)+1}};
}
// The gallery and the adventure editor hold different snapshots. A later
// purchase must retain the last explicit choice, even when the world saved
// an older copy. Only a style change increments this local selection index.
export function mergeGalleryStyles(current,next){
 const keep=revision(next)>revision(current)?next:current;
 const ids=new Set([...ownedGalleryStyles(current),...ownedGalleryStyles(next)]);
 const owned=paidGalleryStyles.filter(g=>ids.has(g.id)).map(g=>g.id);
 return {owned,active:activeGalleryStyle(keep),revision:revision(keep)};
}
export function buyGalleryStyle(state,id){
 const item=paidGalleryStyles.find(g=>g.id===id);
 if(!item||ownedGalleryStyles(state).includes(id)||!Number.isSafeInteger(state.stars)||state.stars<item.price)return false;
 state.stars-=item.price;
 state.galleryStyles=mergeGalleryStyles(state,{galleryStyles:{owned:[id]}});
 return true;
}
