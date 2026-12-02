// All coordinates supplied by the animator are relative to the selected source rectangle.
// Weighted displacement keeps the original paint, continuous outlines and foot registration.
let pipeline;
const coord = (i,n) => i / n;
function vertex(u,v,pins) {
  let x=u,y=v;
  for(const p of pins){
    const a=(u-p.x)/Math.max(.001,p.rx), b=(v-p.y)/Math.max(.001,p.ry);
    const d=1-a*a-b*b;
    if(d>0){const w=d*d*(3-2*d);x+=p.dx*w;y+=p.dy*w;}
  }
  return [x,y,u,v];
}
function geometry(cols,rows,pins) {
  const points=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)points.push(vertex(coord(i,cols),coord(j,rows),pins));
  const indices=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;
    indices.push(a,b,d,a,d,c);
  }
  return {points,indices};
}
function shader(gl,kind,source){
  const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;
}
function init(){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
  if(!gl)return null;
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl,gl.VERTEX_SHADER,'attribute vec2 a;attribute vec2 uv;varying vec2 tex;void main(){tex=uv;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);}'));
  gl.attachShader(program,shader(gl,gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 tex;uniform sampler2D img;void main(){gl_FragColor=texture2D(img,tex);}'));
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);
  const buf=gl.createBuffer(),elements=gl.createBuffer(),textures=new Map();
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
  for(const [name,offset] of [['a',0],['uv',8]]){
    const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,16,offset);
  }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  return function render(ctx,img,src,dst,g){
    const iw=img.naturalWidth||img.videoWidth||img.width,ih=img.naturalHeight||img.videoHeight||img.height;
    if(gl.isContextLost()||iw>limit||ih>limit)return false;
    let tex=textures.get(img);
    if(!tex){
      tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);}catch{gl.deleteTexture(tex);return false;}
      textures.set(img,tex);
      if(textures.size>6){const oldest=textures.keys().next().value;gl.deleteTexture(textures.get(oldest));textures.delete(oldest);}
    }else{textures.delete(img);textures.set(img,tex);gl.bindTexture(gl.TEXTURE_2D,tex);}
    let left=0,top=0,right=1,bottom=1;
    for(const [x,y] of g.points){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
    const w=right-left,h=bottom-top;
    // A consistent scratch buffer avoids resizing the GPU target on every keyframe.
    const side=Math.min(640,Math.max(128,Math.ceil(Math.max(dst[2],dst[3])/64)*64));
    if(canvas.width!==side||canvas.height!==side){canvas.width=side;canvas.height=side;}
    gl.viewport(0,0,side,side);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    const v=new Float32Array(g.points.length*4);
    g.points.forEach(([x,y,u,vv],i)=>{
      v.set([(x-left)/w,(y-top)/h,(src[0]+.5+u*(src[2]-1))/iw,(src[1]+.5+vv*(src[3]-1))/ih],i*4);
    });
    gl.bufferData(gl.ARRAY_BUFFER,v,gl.STREAM_DRAW);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(g.indices),gl.STREAM_DRAW);
    gl.drawElements(gl.TRIANGLES,g.indices.length,gl.UNSIGNED_SHORT,0);
    ctx.drawImage(canvas,dst[0]+left*dst[2],dst[1]+top*dst[3],w*dst[2],h*dst[3]);
    return true;
  };
}
function triangle(ctx,img,src,dst,a,b,c){
  const px=p=>dst[0]+p[0]*dst[2],py=p=>dst[1]+p[1]*dst[3];
  const ux=p=>p[2]*src[2],uy=p=>p[3]*src[3];
  const x1=ux(b)-ux(a),x2=ux(c)-ux(a),y1=uy(b)-uy(a),y2=uy(c)-uy(a),den=x1*y2-x2*y1;
  const X1=px(b)-px(a),X2=px(c)-px(a),Y1=py(b)-py(a),Y2=py(c)-py(a);
  const aa=(X1*y2-X2*y1)/den,bb=(Y1*y2-Y2*y1)/den,cc=(X2*x1-X1*x2)/den,dd=(Y2*x1-Y1*x2)/den;
  const mx=(px(a)+px(b)+px(c))/3,my=(py(a)+py(b)+py(c))/3;
  ctx.save();ctx.beginPath();
  [a,b,c].forEach((p,i)=>{const x=px(p),y=py(p),k=.58/Math.max(1,Math.hypot(x-mx,y-my));ctx[i?'lineTo':'moveTo'](x+(x-mx)*k,y+(y-my)*k);});
  ctx.closePath();ctx.clip();
  ctx.transform(aa,bb,cc,dd,px(a)-aa*ux(a)-cc*uy(a),py(a)-bb*ux(a)-dd*uy(a));
  ctx.drawImage(img,...src,0,0,src[2],src[3]);ctx.restore();
}
export function drawMesh(ctx,image,src,dst,pins=[],{cols=8,rows=9}={}){
  if(!pins.some(p=>p.dx||p.dy)){ctx.drawImage(image,...src,...dst);return;}
  const g=geometry(cols,rows,pins);
  if(pipeline===undefined){try{pipeline=init();}catch{pipeline=null;}}
  if(pipeline&&pipeline(ctx,image,src,dst,g))return;
  for(let i=0;i<g.indices.length;i+=3)triangle(ctx,image,src,dst,...g.indices.slice(i,i+3).map(k=>g.points[k]));
}
