import {DISPLAY_FRAME,displayViewIndex} from './data/home-displays.js';
export function displayBounds(art,f,item) {
  if(!f.displayModel)return null;
  const atlas=art[f.atlas],s=atlas?.cells[displayViewIndex(item)];
  if(!s)return null;
  const {w,h}=DISPLAY_FRAME;
  return {x:item.x-w/2,y:item.y-h+5,w,h,sprite:{image:atlas.image,...s}};
}
