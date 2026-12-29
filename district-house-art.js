// Share the existing island's furniture atlases, pose cache and player painter.
// Only the editor and the art of the street being visited are fetched on demand.
import {FURNITURE,furnitureFor} from './data/home-furniture.js';
import {ensureFurnitureThumbArt} from './adventure-home-art.js?v=20261010-light2';
import {prepareTurns} from './home-furniture-turns.js';
import {turnPaintings} from './data/home-turn-art.js';
import {turnControl,coveredShelf} from './home-turn-profile.js';
import {floorPosition,effectiveTurn,spatialFootprint} from './home-spatial-model.js';
import {furnitureVisualBounds} from './home-spatial-art.js';
import {furnitureSurfaces,surfaceDistance,planSurfacePlacement} from './furniture-surfaces.js';
import {surfaceLayoutFor,visibleHomeLayout,placementState,canPlaceFurniture} from './adventure-model.js';
import {drawFurniture,drawFurnitureThumb} from './adventure-room.js';
import {canRestOn} from './class-prize-display.js';

export function districtArt(api,book={catalog:FURNITURE,product:furnitureFor}){
 const art=api.art();
 return {
  withBook:next=>districtArt(api,next),
  catalog:book.catalog,product:book.product,visible:s=>visibleHomeLayout(s,null,'room',book),
  put:(s,id,p)=>placementState(s,id,p,'room',book),
  valid:(s,id,p)=>canPlaceFurniture(s,id,p,'room',{allowDoorOverlap:true,book}),
  supports:surfaceLayoutFor,surfaces:furnitureSurfaces,canRestOn,coveredShelf,surfaceDistance,
  rest:(id,h,i,layout,at,facing)=>planSurfacePlacement(id,h,i,layout,book.catalog,at,{facing}),
  floorPosition,effectiveTurn,spatialFootprint,turnKind:f=>turnControl(f,!!turnPaintings[f.id]),
  async load(item,turns=false){
   await ensureFurnitureThumbArt(art,item.id);
   if(turns)await prepareTurns([item]);
  },
  thumb:(canvas,id)=>drawFurnitureThumb(canvas,art,id,'room','daisy'),
  bounds:p=>furnitureVisualBounds(art,furnitureFor(p.id),p),
  paint:(ctx,p)=>drawFurniture(ctx,art,p),
  player:(ctx,pose)=>{
   const {outfit,wand}=api.state();
   api.scene().drawPlayer(ctx,art,{height:161,moodTop:2,outfit,wand,...pose});
  }
 };
}
