// Physical dimensions also drive the painted sprites and shelf contact points.
export const DISPLAY_PITCH = .42;
export const DISPLAY_ANGLES = [0,45,90,135,180,225,270,315,82,-82];
export const DISPLAY_FRAME = {w:270,h:235};
export const DISPLAY_TYPES = {
  console: {width:216,depth:60,height:94,levels:[94]},
  shelves: {width:192,depth:56,height:158,levels:[158,84,25]},
  wall: {width:164,depth:38,height:108,levels:[108,54,10]}
};
const themes = [
  ['daisy','雛菊','白花','furniture'], ['fox','橡果','林間','furniture'],
  ['moon','月牙','星月','watch'], ['honey','蜂巢','暖木','furniture'],
  ['ocean','珠貝','海浪','watch'], ['berry','莓果','花園','furniture']
];
export const DISPLAY_CASES=themes.flatMap(([style,doors,shelves,store])=>
  Object.entries(DISPLAY_TYPES).map(([model,shape])=>{
    const id='display-'+style+'-'+model,wall=model==='wall',open=model!=='console',premium=store==='watch';
    return {id,name:wall?shelves+'掛牆展示櫃':open?shelves+'三層陳列架':doors+'寬檯裝飾櫃',style,displayModel:model,wall,
      atlas:id,index:0,height:shape.height,fw:shape.width,fh:Math.round(DISPLAY_PITCH*shape.depth),
      surfaceKind:open?'shelf':'cabinet',surfaceWidth:shape.width-18,shopZone:premium?'watch':null,zoneShop:premium,
      surfaceLevels:shape.levels.map(h=>h/shape.height),price:(premium?85:55)+(wall?-10:open?15:0),priceVersion:'20261212'};
  }));
export function displayViewIndex(host={}) {
  if(Number.isInteger(host.turn)&&host.turn>=0&&host.turn<8)return host.turn;
  if(host.mount==='left')return 8;
  if(host.mount==='right')return 9;
  return {left:6,back:4,right:2}[host.facing]??0;
}
export function displayProjection(piece,host={}) {
  const shape=DISPLAY_TYPES[piece.displayModel],rad=DISPLAY_ANGLES[displayViewIndex(host)]*Math.PI/180;
  const cos=Math.cos(rad),sin=Math.sin(rad);
  const halfX=(Math.abs(cos)*shape.width+Math.abs(sin)*shape.depth)/2;
  const halfY=DISPLAY_PITCH*(Math.abs(sin)*shape.width+Math.abs(cos)*shape.depth)/2;
  return {halfX,halfY,axis:{x:cos,y:-DISPLAY_PITCH*sin}};
}
