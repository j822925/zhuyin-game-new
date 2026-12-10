// Keep the old logical coordinates (including the foot and mood marker).
// Resize in small steps so walking through the room doesn't reallocate every frame.
export function indoorCanvasSize(cssHeight, pixelRatio=1) {
  const density=Math.max(1,Math.min(2,Number(pixelRatio)||1));
  const height=Math.max(200,Math.min(960,40*Math.ceil((Number(cssHeight)||0)*density/40)));
  return {width:height*9/10,height};
}

export function roomPlayerContext(canvas, cssHeight, pixelRatio) {
  const {width,height}=indoorCanvasSize(cssHeight,pixelRatio);
  // Keep one spare size step when shrinking, preventing allocations if feet
  // move back and forth across the same threshold.
  if(canvas.width*10!==canvas.height*9||canvas.height<height||canvas.height>=height+80||canvas.height>960){
    canvas.width=width;canvas.height=height;
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(canvas.width/180,0,0,canvas.height/200,0,0);
  ctx.clearRect(0,0,180,200);
  return ctx;
}
