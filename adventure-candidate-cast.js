import { prepareCastDrawing } from './adventure-candidate-cast-art.js';

import {heroDetailEnabled,heroCanvasPixels} from './adventure-hero-detail.js';
const active = new Set();
let nextFrame = 0;
function tick(now) {
  for (const draw of active) draw(now);
  nextFrame = active.size ? requestAnimationFrame(tick) : 0;
}
function start(draw) {
  active.add(draw);
  if (!nextFrame) nextFrame = requestAnimationFrame(tick);
}

// The invisible anchor stays in the game's battle layout and receives resize updates.
// A sibling canvas avoids inheriting the historical CSS that mirrors enemy portraits.
export function mountCastActor(anchor, actor) {
  const parent = anchor.parentElement;
  const layer = document.createElement('span');
  layer.className = 'cast-animation-layer';
  layer.ariaHidden = 'true';
  layer.dataset.castKind = actor.kind;
  layer.dataset.castId = String(actor.id);
  layer.dataset.castAction = 'idle';
  layer.style.cssText = 'position:absolute;display:block;pointer-events:none;overflow:visible;visibility:hidden;transform:none;margin:0;padding:0;border:0;';
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 360;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;transform:none;animation:none;margin:0;pointer-events:none;';
  layer.append(canvas);
  parent.append(layer);
  const ctx = canvas.getContext('2d');
  let disposed = false, painter, last = -Infinity, action = 'idle', since = performance.now(), shown = false;
  const dense=heroDetailEnabled(actor);
  const oldOpacity = anchor.style.opacity;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function align() {
    if (disposed || !anchor.isConnected) return;
    const a = anchor.getBoundingClientRect(), p = parent.getBoundingClientRect();
    if (!a.width || !a.height || !p.width || !p.height) return;
    const sx = parent.offsetWidth / p.width, sy = parent.offsetHeight / p.height;
    const width = a.width * sx, height = a.height * sy;
    // Square framing leaves space beside the actor for a staff, shield or effect.
    const side = Math.max(width*1.35, height*1.6);
    if(dense){const pixels=heroCanvasPixels(Math.max(side/sx,side/sy),globalThis.devicePixelRatio);if(pixels!==canvas.width){canvas.width=pixels;canvas.height=pixels;last=-Infinity;}ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";}
    const left = (a.left-p.left)*sx - parent.clientLeft + parent.scrollLeft;
    const top = (a.top-p.top)*sy - parent.clientTop + parent.scrollTop;
    Object.assign(layer.style,{
      left: (left+(width-side)/2)+'px', top:(top+height-side*.88)+'px', width:side+'px',height:side+'px',
      zIndex:getComputedStyle(anchor).zIndex
    });
    layer.dataset.bodyHeight = String(height/side);
  }
  function dispose() {
    if (disposed) return;
    disposed = true; active.delete(draw);
    resize.disconnect(); styles.disconnect();
    if (shown) anchor.style.opacity = oldOpacity;
    layer.remove(); painter?.dispose?.();
  }
  function draw(now) {
    if (disposed || !painter || document.hidden || now-last<1000/(reduced.matches?12:24)) return;
    if (!anchor.isConnected) {dispose();return;}
    if (!layer.dataset.bodyHeight) return;
    last = now;
    try {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      painter.draw(ctx,{action,elapsed:Math.max(0,now-since),clock:now,reduced:reduced.matches,
        size:canvas.width,body:canvas.width*Number(layer.dataset.bodyHeight)});
      if (!shown) {
        shown = true;layer.style.visibility = 'visible';
        anchor.style.opacity = '0';layer.dataset.castReady = 'true';
      }
      layer.dataset.castAction = action;
    } catch {dispose();}
  }
  const resize = new ResizeObserver(align);
  resize.observe(anchor);resize.observe(parent);
  const styles = new MutationObserver(align);
  styles.observe(anchor,{attributes:true,attributeFilter:['class','style']});
  const ready = Promise.resolve().then(()=>prepareCastDrawing(actor)).then(result=>{
    if (!result || disposed) {result?.dispose?.();dispose();return false;}
    painter=result;align();draw(performance.now());
    if (disposed) return false;
    start(draw);return true;
  }).catch(()=>{dispose();return false;});
  return {
    ready,
    get visible(){return shown&&!disposed;},
    play(name){if(disposed)return;action=name;since=performance.now();last=-Infinity;if(painter)draw(since);},
    hit(){
      if(disposed||!shown)return;
      const dx=['hero','ally'].includes(actor.kind)?4:-4;
      canvas.animate?.([{filter:'brightness(1.2)',transform:reduced.matches?'none':'translateX('+dx+'px)'},{filter:'none',transform:'none'}],{duration:160});
    },
    dispose
  };
}
