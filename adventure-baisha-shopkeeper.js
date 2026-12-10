export const shopkeeper=Object.freeze({name:'材料行師傅',image:'assets/baisha-shop/carpenter-v1.webp',x:374,top:26,height:65,width:65*311/418});

// The sloping rear edge of the painted counter runs from (338,71) to (473,96).
// Mask the apron at that edge. The visitor approaches from the walkable floor.
export function mountShopkeeper(world,approach){
 const {name,image,x,top,height,width}=shopkeeper;
 const b=document.createElement('button'),img=document.createElement('img');
 const cut=side=>100*(71+(x+side*width/2-338)*25/135-top)/height;
 b.type='button';b.setAttribute('aria-label','和'+name+'說話');b.title='和'+name+'說話';
 b.style.cssText='position:absolute;z-index:1;display:block;margin:0;padding:0;min-width:0;min-height:0;max-width:none;max-height:none;border:0;border-radius:0;box-shadow:none;background:transparent;transform:none;cursor:pointer;clip-path:polygon(0 0,100% 0,100% '+cut(1)+'%,0 '+cut(-1)+'%);';
 img.alt='';img.decoding='async';img.draggable=false;img.style.cssText='display:block;width:100%;height:100%;max-width:none;max-height:none;pointer-events:none;';
 img.onerror=()=>b.remove();img.src=image;b.append(img);b.onclick=approach;world.append(b);
 let last='';
 return (left,cameraTop,scale,w,h)=>{
  const coords=[left,cameraTop,scale,w,h].join('/');if(last===coords)return;last=coords;
  const px=(x-width/2-left)*scale,py=(top-cameraTop)*scale;
  Object.assign(b.style,{left:px+'px',top:py+'px',width:width*scale+'px',height:height*scale+'px',
   visibility:px+width*scale>0&&px<w&&py+height*scale>0&&py<h?'visible':'hidden'});
 };
}
