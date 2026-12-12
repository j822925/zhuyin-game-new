// Only the published wardrobe is included. Displacements are expressed in
// the original 400 x 500 cell, independently of the existing scale correction.
const poses = typeof __BAISHA_BUILD__ !== 'undefined' && __BAISHA_BUILD__ ? {} : {
  "bear/b.webp":{"tone":{"3":[4,[-0.0244,-0.0211,-0.0136],[0.0246,0.0175,0.0123]]}},
  "panda/b.webp":{"tone":{"2":[4,[0.0451,0.027,0.0136],[-0.0237,-0.0337,-0.0307]]}},
  "cat/a.webp":{"tone":{"0":[4,[0.0503,0.026,0.0126],[-0.0227,-0.0251,-0.0219]]}},
  "rose/b.webp":{"offset":{"3":[[0,0],[0,2.5],[0,-3],[0,0],[0,0],[0,0],[0,0],[0,0]]}},
  "forest/resident.webp":{"tone":{"2":[4,[-0.0267,-0.0004,-0.0005],[0.0176,0.0003,0.0003]]}},
  "forest/a.webp":{"tone":{"2":[4,[0.0192,0.0073,0.0044],[-0.0295,-0.0048,-0.0077]]}},
  "sun/a.webp":{"tone":{"2":[4,[0.0298,0.0196,0.0266],[-0.0178,-0.0116,-0.0099]]}},
  "sun/b.webp":{"tone":{"0":[4,[0.0299,0.0262,0.0181],[-0.0161,-0.0126,-0.0081]],"1":[4,[0.0286,0.0214,0.0134],[-0.0166,-0.0096,-0.0059]]}},
  "swordsman/resident.webp":{"offset":{"3":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,3]]}},
  "astronaut/resident.webp":{"tone":{"2":[4,[0.0354,0.0133,0.0153],[-0.0156,-0.0153,-0.0124]]}},
  "astronaut/a.webp":{"tone":{"2":[4,[-0.0424,-0.0173,-0.0123],[0.0152,0.0107,0.0069]]}},
  "astronaut/b.webp":{"tone":{"3":[4,[0.0321,0.0006,0],[-0.0452,-0.0006,0]]}},
  "footballer/b.webp":{"tone":{"3":[4,[0.0179,0,0],[-0.0341,0,0]]}},
  "mecha/b.webp":{"tone":{"3":[4,[-0.0323,-0.0372,-0.0089],[0.0174,0.0154,0.0029]]}},
  "racer/b.webp":{"tone":{"2":[4,[-0.039,-0.0192,-0.0032],[0.0186,0.0065,0.0008]]}},
  "koala/a.webp":{"tone":{"2":[4,[0.0327,0,0],[-0.0213,0,0]],"3":[4,[0.0451,0.0224,0.0076],[-0.0244,-0.0173,-0.0057]]}},
  "koala/b.webp":{"tone":{"2":[4,[-0.0188,-0.0117,-0.0097],[0.0295,0.0201,0.0303]]}},
  "frog/b.webp":{"tone":{"1":[4,[-0.0229,-0.0125,0],[0.0327,0.0187,0]]}},
  "lion/a.webp":{"tone":{"3":[4,[0.0252,0.0108,0],[-0.0243,-0.0149,0]]}},
  "snow/resident.webp":{"tone":{"1":[4,[0.0358,0.0205,0],[-0.0163,-0.0134,0]]}},
  "rainbow/resident.webp":{"offset":{"1":[[0,0],[0,0],[0,0],[0,1.5],[0,-1.5],[0,0],[0,0],[0,0]]}},
  "berry/resident.webp":{"offset":{"1":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,3]]}},
  "star/a.webp":{"tone":{"1":[4,[-0.0381,-0.0087,-0.0107],[0.0314,0.0083,0.0068]]}},
  "lavender/b.webp":{"tone":{"3":[4,[-0.0199,-0.0198,-0.002],[0.0253,0.0216,0.0013]]}},
  "dragon-knight/a.webp":{"tone":{"1":[4,[-0.0298,-0.027,-0.0069],[0.0356,0.0132,0.0042]]}},
  "dragon-knight/b.webp":{"tone":{"2":[4,[0.0644,0.0188,0.0022],[-0.0338,-0.0218,-0.0018]]}},
  "lightning-pilot/base.webp":{"tone":{"2":[1,[0.0223,0.0206,0.0287],[-0.0448,-0.0281,-0.0195]]}},
  "star-01-bo/a.webp":{"tone":{"1":[4,[-0.0301,-0.0247,-0.0125],[0.0217,0.0249,0.0076]]}},
  "star-01-bo/b.webp":{"tone":{"1":[4,[-0.0257,-0.0148,-0.0084],[0.0179,0.0124,0.0044]]}},
  "star-05-de/a.webp":{"tone":{"0":[4,[0.0244,0.0091,0.0092],[-0.0332,-0.0148,-0.013]]}},
  "star-07-ne/b.webp":{"tone":{"0":[4,[0.0312,0.0166,0.0114],[-0.0352,-0.0296,-0.0224]]}},
  "star-09-ge/a.webp":{"tone":{"0":[4,[0.0224,0.0012,0.001],[-0.0198,-0.0023,-0.0033]],"2":[4,[0.0207,0.0014,0],[-0.0222,-0.0029,0]]}},
  "star-10-ke/base.webp":{"offset":{"0":[[0,0],[0,0],[0,0],[30.2,0],[0,0],[0,0],[0,0],[0,0]]}},
  "star-10-ke/a.webp":{"offset":{"0":[[0,0],[0,0],[0,0],[29.9,0],[0,0],[0,0],[0,0],[0,0]]},"tone":{"0":[4,[0.0248,0.0222,0.011],[-0.0205,-0.0217,-0.0131]]}},
  "star-10-ke/b.webp":{"offset":{"0":[[0,0],[0,0],[0,0],[29.7,0],[0,0],[0,0],[0,0],[0,0]]}},
  "star-11-he/a.webp":{"tone":{"3":[4,[0.0211,0.0258,0.0218],[-0.0222,-0.0184,-0.0126]]}},
  "star-12-ji/base.webp":{"offset":{"1":[[0,0],[0,0],[18.5,0],[17.7,0],[0,0],[0,0],[0,0],[0,0]]}},
  "star-12-ji/a.webp":{"offset":{"1":[[0,0],[0,0],[17.7,0],[17.5,0],[0,0],[0,0],[0,0],[0,0]]}},
  "star-12-ji/b.webp":{"offset":{"1":[[0,0],[0,0],[18.5,0],[18,0],[0,0],[0,0],[0,0],[0,0]]}},
  "star-15-zhi/base.webp":{"offset":{"3":[[-13.8,0],[-3.9,0],[6.4,0],[15,0],[-16,0],[-4.9,0],[5.7,0],[11.5,0]]}},
  "star-15-zhi/a.webp":{"offset":{"3":[[-13.2,0],[-4,0],[6.7,0],[14.7,0],[-15.6,0],[-5.2,0],[5.6,0],[11,0]]},"tone":{"1":[4,[-0.0316,-0.0184,0],[0.0212,0.0138,0]],"2":[4,[0.0201,0.0147,0.0118],[-0.0421,-0.0336,-0.0226]]}},
  "star-15-zhi/b.webp":{"offset":{"3":[[-13.5,0],[-3.5,0],[6.1,0],[15.3,0],[-15.8,0],[-5,0],[5.4,0],[11,0]]}},
  "star-17-shi/a.webp":{"tone":{"0":[4,[-0.0163,-0.0054,-0.0054],[0.0357,0.0054,0.005]]}},
  "star-18-ri/b.webp":{"tone":{"0":[4,[-0.0263,-0.0097,-0.0084],[0.032,0.0145,0.0176]],"3":[4,[-0.0193,-0.0077,-0.0064],[0.0237,0.0108,0.015]]}},
  "star-20-ci/b.webp":{"tone":{"0":[4,[0.0258,0.0218,0.0143],[-0.0309,-0.0386,-0.0338]]}},
  "star-21-si/a.webp":{"tone":{"2":[4,[0.0581,0.0435,0.0386],[-0.0241,-0.0257,-0.0165]],"3":[4,[-0.0193,-0.0131,-0.0115],[0.0494,0.0223,0.0279]]}},
  "star-21-si/b.webp":{"tone":{"0":[4,[-0.0197,-0.0252,-0.0156],[0.0459,0.0269,0.0201]]}},
  "star-22-a/a.webp":{"tone":{"0":[4,[0.0353,0.0163,0.0152],[-0.0162,-0.0131,-0.0136]]}},
  "star-23-o/a.webp":{"tone":{"1":[4,[0.0354,0.0268,0.0192],[-0.017,-0.0192,-0.0131]]}},
  "star-23-o/b.webp":{"tone":{"2":[4,[-0.0168,-0.0028,-0.0034],[0.0306,0.0062,0.0045]],"3":[4,[0.0449,0.0382,0.0064],[-0.0193,-0.0135,-0.0045]]}},
  "star-24-e/b.webp":{"tone":{"2":[4,[-0.0383,-0.0139,-0.014],[0.0208,0.0076,0.0075]]}},
  "star-25-eh/a.webp":{"tone":{"3":[4,[-0.021,0,0],[0.0247,0,0]]}},
  "star-26-ai/a.webp":{"tone":{"0":[4,[0.0239,0,0],[-0.0235,0,0]]}},
  "star-26-ai/b.webp":{"tone":{"0":[4,[-0.0383,-0.0182,0],[0.0417,0.0176,0]]}},
  "star-27-ei/a.webp":{"tone":{"2":[4,[0.0179,0.0139,0.0139],[-0.0368,-0.0368,-0.0339]]}},
  "star-27-ei/b.webp":{"tone":{"1":[4,[-0.044,-0.0398,-0.0195],[0.0274,0.0226,0.0135]],"3":[4,[-0.0349,-0.0134,-0.0135],[0.0211,0.0071,0.0066]]}},
  "star-28-ao/base.webp":{"offset":{"1":[[-31.8,0],[-7.8,0],[12.2,0],[33,0],[-35.1,0],[-11.7,0],[8.5,0],[32.6,0]]}},
  "star-28-ao/a.webp":{"offset":{"1":[[-32,0],[-7.5,0],[12.2,0],[34.2,0],[-35.6,0],[-11.4,0],[7.8,0],[32.4,0]]},"tone":{"2":[4,[-0.0298,-0.0077,-0.0047],[0.0221,0.005,0.0079]]}},
  "star-28-ao/b.webp":{"offset":{"1":[[-31,0],[-7.3,0],[12.9,0],[33,0],[-35.7,0],[-12.2,0],[7.9,0],[32.5,0]]}},
  "star-29-ou/b.webp":{"tone":{"0":[4,[-0.0366,-0.0079,-0.0026],[0.0267,0.0061,0.0013]]}},
  "star-30-an/b.webp":{"tone":{"0":[4,[-0.0163,-0.0168,-0.0115],[0.0473,0.0421,0.0313]]}},
  "star-31-en/a.webp":{"tone":{"3":[4,[-0.0424,-0.0373,-0.0336],[0.0509,0.0399,0.0127]]}},
  "star-32-ang/a.webp":{"tone":{"0":[4,[-0.0209,0,0],[0.0228,0,0]]}},
  "star-34-er/resident.webp":{"tone":{"1":[4,[-0.017,-0.0135,0],[0.0384,0.0165,0]]}},
  "star-34-er/a.webp":{"tone":{"2":[4,[0.0317,0.0151,0.0227],[-0.0232,-0.0255,-0.0156]]}},
  "star-37-yu/a.webp":{"tone":{"2":[4,[-0.0251,-0.0171,-0.0153],[0.0289,0.0181,0.0196]]}},
  "star-37-yu/b.webp":{"offset":{"0":[[0,0],[0,0],[0,0],[0,3],[0,0],[0,0],[0,0],[0,0]]}}
};
const targets = new WeakMap();
export function bindWalkPose(target,key) {
  const prior=targets.get(target);
  if(prior?.display)prior.display.remove();
  const data=poses[key];
  const pose=data?{data}:null;
  targets.set(target,pose);
  return pose;
}
export function walkPose(target) {
  return targets.get(target);
}

// Never tint the world canvas. Fill only the opaque part of one isolated
// pose, without reading or re-encoding the sheet.
function shade(tile,image,row,col,recipe,region) {
  const sw=image.naturalWidth/8,sh=image.naturalHeight/4;
  const {x,y,w,h}=region??{x:0,y:0,w:sw,h:sh};
  if(!region){
    if(tile.width!==sw)tile.width=sw;
    if(tile.height!==sh)tile.height=sh;
  }else{
    if(tile.width<x+w)tile.width=Math.ceil((x+w)/32)*32;
    if(tile.height<y+h)tile.height=Math.ceil((y+h)/32)*32;
  }
  const c=tile.getContext('2d',{willReadFrequently:true});
  if(!c)return false;
  c.clearRect(0,0,tile.width,tile.height);
  c.drawImage(image,col*sw,row*sh,sw,sh,x,y,w,h);
  const [head,chest,foot]=recipe[1+(Math.floor(col/recipe[0])%2)];
  const light=c.createLinearGradient(0,y,0,y+h);
  function stop(at,k) {
    light.addColorStop(at,'rgba('+(k>0?'255,255,255,':'0,0,0,')+Math.abs(k)+')');
  }
  stop(0,head);stop(.43,head);stop(.58,chest);
  stop(.66,chest);stop(.83,foot);stop(1,foot);
  c.save();
  c.globalCompositeOperation='source-atop';
  c.fillStyle=light;
  c.fillRect(x,y,w,h);
  c.restore();
  return true;
}

// Keep at most four single cells, less than 3.3 MiB at full resolution.
// Retain no decoded atlas through this cache. A still pose reuses its tile.
const tiles=[];
let cursor=0;
export function shadedWalkTile(ctx,image,row,col,pose,left,top,width,height) {
  const tone=pose?.data.tone?.[row];
  if(!tone || typeof document==='undefined')return null;
  // Match the device-pixel grid for small sprites so fine hair is resampled
  // just once, as it is when drawing directly from the original WebP.
  const m=ctx.getTransform?.();
  let x=0,y=0,w=image.naturalWidth/8,h=image.naturalHeight/4;
  if(m&&!m.b&&!m.c&&m.a>0&&m.d>0&&width*m.a<=w&&height*m.d<=h){
    const px=left*m.a+m.e,py=top*m.d+m.f;
    x=px-Math.floor(px);y=py-Math.floor(py);
    w=width*m.a;h=height*m.d;
  }
  const cell=row*8+col;
  for(const slot of tiles){
    if(slot.pose===pose&&slot.cell===cell&&slot.x===x&&slot.y===y&&slot.w===w&&slot.h===h)return slot;
  }
  const slot=tiles[cursor]??={tile:document.createElement('canvas')};
  cursor=(cursor+1)%4;
  slot.pose=null;slot.x=x;slot.y=y;slot.w=w;slot.h=h;
  if(!shade(slot.tile,image,row,col,tone,slot))return null;
  slot.pose=pose;
  slot.cell=cell;
  return slot;
}

// Four residents need a lighting adjustment on one side. Use a single child
// canvas for that side only, and restore the original CSS sheet on turns.
export function paintResidentTone(node,pose,row,col) {
  if(!pose?.data.tone)return;
  pose.row=row;pose.col=col;
  const image=pose.image;
  if(!image)return;
  const cell=row*8+col;
  if(pose.cell===cell)return;
  const tone=pose.data.tone[row];
  if(tone) {
    if(!pose.display){
      const tile=document.createElement('canvas');
      tile.setAttribute('aria-hidden','true');
      tile.style.cssText='width:100%;height:100%;display:block;pointer-events:none';
      node.append(tile);
      pose.display=tile;
    }
    if(shade(pose.display,image,row,col,tone)){
      node.style.backgroundImage='none';
      pose.display.style.display='block';
      pose.cell=cell;
      return;
    }
  }
  if(pose.display)pose.display.style.display='none';
  if(pose.cell===undefined||node.style.backgroundImage==='none'){
    node.style.backgroundImage='url("'+image.src+'")';
  }
  pose.cell=cell;
}
