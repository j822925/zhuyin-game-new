// 2026-10-22 original illustrated plates. Coordinates are measured on each
// plate, not screen coordinates. Room objects retain their normal inventory ids.
import {referenceRoom} from './data/home-reference-plans.js';
import {furnitureProductId} from './furniture-instance.js';
import {adventureMediaUrl} from './adventure-media.js';

const divisions={moon:[793,486,958],fox:[798,476,953],daisy:[792,478,963],
 honey:[790,480,963],ocean:[792,486,965],berry:[790,490,961]};
export const albumStyle=style=>!style||style==='original'?'daisy':style;
export function albumSrc(style){return adventureMediaUrl('assets/home-album-v1/'+albumStyle(style)+'.webp');}
export function frameFor(style,room){
 const [x,y,end]=divisions[albumStyle(style)],right=room==='kitchen'||room==='bathroom',lower=room==='bedroom'||room==='bathroom';
 return [right?x:0,lower?y:0,right?1584-x:x,lower?end-y:y];
}
const pictures=new Map();
export function albumImage(style){
 style=albumStyle(style);
 if(!pictures.has(style)){
  const img=new Image();img.src=albumSrc(style);
  const pending=img.decode().then(()=>img).catch(err=>{pictures.delete(style);throw err;});
  pictures.set(style,pending);
  if(pictures.size>2)pictures.delete(pictures.keys().next().value);
 }
 return pictures.get(style);
}

// Per-section silhouettes for occlusion, in local painting units. Objects in a
// group are linked by their real placements, not by a style unlock or a flag.
// The original plates are a little wider than the 8:5 game view. Expand only
// the bottom rail, keeping the painted furniture and the top beam undistorted.
export function albumScale(frame){return Math.min(1280/frame[2],800/frame[3]);}
const fanMasks={
 moon:'M133 0H141V9Q157 12 154 25L207 15Q225 12 227 23Q226 28 211 30L174 34L229 39Q250 41 239 52L227 54L148 39L146 43Q163 64 141 71L137 78L132 70Q110 62 126 41L121 39L47 55Q23 52 38 42L102 34L43 30Q30 24 42 19L58 18L120 29V16L133 10Z',
 daisy:'M136 0H143V13L157 19V30L207 17Q233 20 212 27L173 36L235 40Q254 52 224 52L164 41Q180 52 161 70L139 78L120 57L128 42L47 54Q24 48 47 42L105 36L40 29L40 23L69 21L120 30L119 18L136 12Z',
 fox:'M130 0H139V9L151 20L153 26L198 13Q215 15 212 24L165 36L230 43Q249 52 230 57L154 41L146 46Q164 61 136 73L133 79L128 72Q101 58 122 44L111 41L43 60Q15 55 35 45L97 37L38 30Q32 16 65 20L116 30V20L130 13Z',
 honey:'M135 0H143V13L156 20V26L213 14Q232 16 231 25L168 37L235 49Q254 61 225 60L159 42Q171 63 140 80Q103 62 119 42L45 57Q17 55 38 45L102 36L60 26Q59 14 80 19L119 28L121 19L135 13Z',
 ocean:'M134 0H141V16Q177 16 158 33L227 24Q254 28 227 36L173 40L233 52Q242 70 215 62L158 47L148 50Q174 68 138 86Q99 70 124 49L111 45L45 63Q24 62 38 51L101 40L42 35Q30 25 58 24L114 33Q82 14 134 16Z',
 berry:'M137 0H145V14L158 20V30L198 15Q224 11 217 23L177 36L232 42Q251 47 233 56L170 45Q183 65 165 69L140 78L110 67L115 43L64 65Q34 66 55 54L98 40L52 34Q48 20 81 25L122 33V20L137 13Z'
};
const shapes={
 room:{
  sideTable:[741,'M653 399L667 374L660 365L680 354L704 374L700 391Q734 404 704 415L704 446L696 442L686 425L674 448L662 447L661 411Z'],
  basket:[742,'M176 377L207 358L272 382L277 427L231 451L178 422Z'],
  case:[450,'M144 85L166 68Q204 26 255 62L301 77L296 266L141 270Z'],
  books:[570,'M84 273L109 218L148 206L163 237L160 304L128 363L86 352Z'],
  plant:[666,'M47 301Q75 272 120 308L119 350L103 404Q78 430 57 403Z'],
  tv:[474,'M501 211L513 179L534 175L536 140L657 160L657 199L686 202L702 245L684 301L502 263Z'],
  lounge:[603,'M198 390L198 327L228 301L398 224Q417 217 432 243L477 260L477 289L371 361L386 403L329 434Z'],
  chair:[718,'M571 397L571 350L610 334L647 309L701 328L680 414L634 441Z'],
  light:[690,'M685 305L703 264L728 265L746 309L724 317L725 400L740 420L688 420L705 400L708 314Z'],
  coffee:[640,'M394 335Q407 311 449 303Q465 248 507 295L511 311Q571 331 518 362L508 378L496 371L455 379L447 398L438 396L436 374L402 367L399 384L390 382Z']
 },
 kitchen:{
  hood:[0,'M347 123L349 101L379 66V37H422V66L450 101V123L444 131V176H355V127Z'],
  counter:[585,'M59 286L73 258L101 201L142 178L156 143L205 153L228 187L261 190L278 157L297 187L330 170L359 190L359 289L173 289L118 378L60 376Z'],
  range:[494,'M360 185H440V293H360Z'],appliances:[493,'M439 193L459 189V157H565V188H592V289H439Z'],
  fridge:[516,'M586 120L605 90H658L684 133V302H584Z'],
  dinner:[696,'M414 416Q414 395 449 381L443 366L451 358L438 308L448 302Q465 286 487 289L491 312L522 300Q505 282 535 260L552 247L585 264L584 296L621 310Q615 271 668 305L672 314L652 364L667 381Q729 415 655 449H452Q413 439 414 416Z']
 },
 bedroom:{
  night:[452,'M101 193L119 134H143L167 202V253H102Z'],
  bed:[630,'M94 347L168 219L170 151Q244 98 312 154L318 221L340 333L309 365L114 365Z'],
  side:[446,'M316 184H370V252H316Z'],mirror:[425,'M472 226L489 118Q508 57 532 116L540 240L467 245Z'],
  library:[462,'M539 58L597 22L717 79L721 239L650 265L540 237Z'],
  chest:[699,'M125 356L141 318H270L259 421H126Z'],toy:[700,'M263 393L274 338Q317 308 323 401L293 414Z'],
  study:[700,'M583 255L613 246L645 288L648 239L692 212L720 201L758 270L757 413H673L662 342L601 354Z']
 },
 bathroom:{
  slats:[0,'M555 371H658L673 418H550Z'],
  wash:[671,'M49 298L103 226H183L138 414L50 417Z'],toilet:[464,'M166 151H227V263L188 268L169 225Z'],
  bath:[475,'M260 201L296 177L492 178L504 278H269Z'],
  shower:[601,'M521 37L554 80H688V349H548L511 283Z'],
  linen:[711,'M655 327Q696 296 739 327L730 420L661 418Z']
 }
};
// Traced upholstery outlines. These individual skins can also be placed before
// the rest of the collection is complete, e.g. a sofa without a television.
const lounges={
 moon:'M205 360L203 337Q203 327 232 312Q232 304 244 298L397 232Q418 224 422 236L441 234L444 250L475 262Q483 268 478 280L459 290L448 310L406 324L397 342L362 355Q380 357 378 371L376 405L368 420L357 424L335 432L316 440L315 447H306L304 439L276 426L275 436L232 450L178 421L177 379L196 360Z',
 fox:'M185 395L184 329L209 311L211 298L397 223L415 221L423 232L451 231L452 241L486 253L485 276L464 289L410 309L370 346L370 408L311 439L242 417L205 405Z',
 daisy:'M219 353L219 315L231 310L233 302L412 223L423 226L433 249L465 264L465 279L440 291L406 308L365 348L394 364L391 405L333 433L281 410L278 377L246 367Z',
 honey:'M198 395L197 337L219 325L223 303L399 227L411 233L425 255L464 268L465 286L447 316L385 346L301 420L219 407Z',
 ocean:'M210 397L209 322L230 313L234 305L414 220L430 223L449 224L454 244L485 258L486 281L467 304L424 327L390 354L392 404L331 440Z',
 berry:'M211 390L206 327L224 311L230 302L388 238L406 239L411 250L457 265L466 271L451 307L421 313L319 388L312 421L275 412L237 405Z'
};
const screen={
 moon:'M501 207L511 201V177L534 174V136L656 155V200L686 204V215L700 206L704 221L714 225L705 245L688 281L675 298L664 284L503 258Z',
 fox:'M503 214L516 207V177L544 178V142L669 165V204L693 194L708 224L724 248L708 266L703 304L505 264Z',
 daisy:'M501 215L514 207V183L537 179V145L649 162V204L670 199L682 208L694 245L674 290L503 262Z',
 honey:'M497 219L511 215V184L539 180V147L654 166V202L679 205L697 235L678 301L499 267Z',
 ocean:'M499 223L511 216V188L538 186V147L665 167V207L685 202L706 224L700 267L678 305L502 267Z',
 berry:'M499 219L511 215V185L538 182V149L652 166V209L683 206L705 235L689 280L666 304L501 265Z'
};
const commonRoom={
 case:'M148 87L165 71L181 55L194 60L215 46L243 54L257 73L298 78L295 270L144 267Z',
 books:'M86 275L107 243L119 215L140 210L152 229L163 236L162 301L126 355L89 350Z',
 chair:'M577 393L574 355Q582 335 603 337L637 310Q658 293 694 324L684 382L667 414L632 436L579 412Z',
 plant:'M46 307Q58 288 80 306Q95 273 117 300L125 334L110 360L101 400Q73 426 55 400L55 364Z'
};
const moonRoom={
 case:'M148 88L156 78L164 76L164 61L177 50L201 59L215 46L237 41L255 54L264 75L294 74L300 77L294 91L294 209L300 209L296 226L296 254L290 271L282 271L280 264L161 264L160 231L150 221Z',
 books:'M81 284L101 256L102 230Q111 212 123 218L133 212L144 222L144 232L162 237L160 304L127 356L125 363L116 363L88 348Z',
 chair:'M572 415L569 373Q568 356 588 355L605 349L623 331L637 315Q648 306 680 329Q705 335 704 350L692 381L651 435L638 449L623 449L619 439L576 419Z',
 plant:'M43 302Q47 282 70 300Q87 276 98 300L93 311Q130 305 110 324Q127 351 107 340Q124 360 110 374L101 395Q93 427 61 408L55 371Q33 368 52 337Q32 337 51 318Z',
 light:'M684 303L704 263Q718 255 728 265L745 301Q739 317 720 315L720 391L734 414Q728 431 701 423L704 408L713 396L713 317Q693 317 684 303Z',
 picture:'M560 76L645 92L644 145L560 128Z'
};
const plans=new Map();
function matching(style,area,layout){
 const key=style+area;if(!plans.has(key))plans.set(key,referenceRoom(style,area));
 const plan=plans.get(key),ids=new Map();
 for(const p of plan.layout){
   const copy=layout.find(q=>(furnitureProductId(q.id)===p.id||p.id==='honey-complete-lamp'&&furnitureProductId(q.id)==='lamp')&&Math.abs(q.x-p.x)<1&&Math.abs(q.y-p.y)<1&&
     (p.turn||0)===(q.turn||0)&&p.mount===q.mount&&(p.facing||'front')===(q.facing||'front')&&p.surface===q.surface&&
     (!p.on?!q.on:ids.has(p.on)&&q.on===ids.get(p.on)));
   if(copy)ids.set(p.id,copy.id);
 }
 const groups=new Map();
 for(const [section,members] of Object.entries(plan.sections))if(members.every(id=>ids.has(id)))groups.set(section,members.map(id=>ids.get(id)));
 return {complete:ids.size===plan.layout.length,groups};
}
const cache=new WeakMap();
export function albumLayers(art,theme,area,layout){
 const style=albumStyle(theme);
 if(!divisions[style]||!shapes[area]||!layout.length||typeof Image==='undefined')return null;
 const key=style+area+JSON.stringify(layout);
 let info=cache.get(art);
 if(info?.key!==key){
   const {complete,groups}=matching(style,area,layout);
   info={key,complete,groups,style,area,frame:frameFor(style,area),fans:layout.filter(p=>furnitureProductId(p.id)==='collection-port-6')};cache.set(art,info);
   if(complete||groups.size||info.fans.length){
    albumImage(style).then(img=>{info.img=img;}).catch(()=>{});
   }
 }
 return info.img?info:null;
}

// Regions not covered by a silhouette, and subparts on the same piece of
// furniture. Coordinates are in the room's own original plate, before scaling.
const moonKitchen={
  mat:'M173 325L189 295L350 293L350 331L177 331Z',
  uppers:'M71 200L68 177L60 99L86 77L113 72L139 38H214V132L154 138L100 200Z',
  kitchenShelf:'M465 87L470 79L480 54L575 55L594 43L630 39L655 63L660 96H588L585 147H470Z'
};
const regions={
 room:{rug:[305,300,637,445],picture:[542,57,658,145],basket:[174,358,277,450],sideTable:[654,350,718,456]},
 bedroom:{bedroomRug:[300,263,623,431],bedShelf:[206,51,333,116],wallArt:[130,66,202,124]},
 bathroom:{bathRug:[137,301,460,432],bathArt:[180,53,229,139],bathMirror:[62,106,138,224],bathLight:[33,96,68,244],bathShelf:[682,137,750,270],towel:[45,233,94,351]},
 kitchen:{mat:[176,294,363,347],uppers:[63,35,217,203],kitchenShelf:[453,37,596,156]}
};
function subpart(key,x,y){
 if(key==='tv')return (x<538||x>654)&&y<246?2:y<232?1:0;
 if(key==='coffee')return y<338?1:0;
 if(key==='dinner')return x<478?1:x>602?2:y<325?3:0;
 if(key==='night')return y<193?1:0;
 if(key==='study')return x<651?1:y<277?2:0;
 if(key==='appliances')return y<208?x<508?1:2:0;
 if(key==='shower')return y<180?0:1;
 return 0;
}
const paths=new Map();
function pathFor(command){if(!paths.has(command))paths.set(command,new Path2D(command));return paths.get(command);}
export function albumHit(art,area,point){
 const info=cache.get(art);
 if(!info?.hits||info.area!==area)return null;
 const c=info.hitContext??=document.createElement('canvas').getContext('2d');
 for(const {x,y,scale,mask,ids,key} of info.hits){
   const u=(point.x-x)/scale,v=(point.y-y)/scale;
   if(c.isPointInPath(mask,u,v))return ids[subpart(key,u,v)]||ids[0];
 }
 return null;
}
function paintPlate(c,img,frame,scale){
 const [x,y,w,h]=frame;
 c.drawImage(img,x,y,w,h,0,0,w*scale,h*scale);
 if(h*scale<800)c.drawImage(img,x,y+h-6,w,6,0,h*scale-1,1280,801-h*scale);
}
export function drawAlbumLayers(c,info,visible,selection,playerY){
 const {style,area,groups,img,complete,frame}=info,skip=new Set(),layers=[],scale=albumScale(frame),hits=[];
 if(complete)paintPlate(c,img,frame,scale);
 // A fan always uses the measured blade span, including legacy purchases. Its
 // hanging anchor can still be moved independently, even in a partial set.
 for(const fan of info.fans){
   const mask=pathFor(fanMasks[style]),ratio=1280/divisions[style][0];
   const x=fan.x-138*ratio,y=Math.max(0,fan.y-130);
   const attached=complete&&groups.get('fan')?.includes(fan.id);
   const hit={mask,key:'fan',ids:[fan.id],x:attached?270*ratio:x,y:attached?0:y,scale:ratio,z:0};hits.push(hit);
   skip.add(fan.id);
   if(!attached){c.save();c.translate(x,y);c.scale(ratio,ratio);c.clip(mask);c.drawImage(img,270,0,270,100,0,0,270,100);c.restore();}
 }
 for(const [key,ids] of groups){
   if(key==='fan')continue;
   const detail=area==='room'?((style==='moon'&&moonRoom[key])||commonRoom[key]):area==='kitchen'&&style==='moon'?moonKitchen[key]:null;
   if(!complete){
     if(key==='lounge'&&style==='moon'&&!groups.has('basket'))continue;
     if(key==='basket'&&(!groups.has('lounge')||style!=='moon'))continue;
     if(key==='chair'&&!groups.has('sideTable'))continue;
     if(key==='sideTable'&&(!groups.has('chair')||style!=='moon'))continue;
     if(!detail&&!shapes[area][key])continue;
     if(style!=='moon'&&area!=='room')continue;
     if(key==='library'&&area==='bedroom'&&!complete)continue;
   }
   const [z,path]=shapes[area][key]||[0,detail];
   const rect=regions[area]?.[key];
   const command=key==='lounge'?lounges[style]:key==='tv'?screen[style]:detail||path||
     (rect&&('M'+rect[0]+' '+rect[1]+'H'+rect[2]+'V'+rect[3]+'H'+rect[0]+'Z'));
   if(!command)continue;
   const mask=pathFor(command);ids.forEach(id=>skip.add(id));
   hits.push({mask,ids,key,x:0,y:0,scale,z});
 }
 info.hits=hits.sort((a,b)=>b.z-a.z);
 const extra=visible.some(p=>!skip.has(p.id));
 for(const h of hits){
   if(h.key==='fan'||complete&&(!h.z||!extra&&playerY>=h.z))continue;
   layers.push({y:h.z,paint:()=>{c.save();c.scale(scale,scale);c.clip(h.mask);c.drawImage(img,-frame[0],-frame[1]);c.restore();}});
 }
 if(selection){
   const hit=hits.find(h=>h.ids.includes(selection.id));
   if(hit)layers.push({y:999,paint:()=>{c.save();c.translate(hit.x,hit.y);c.scale(hit.scale,hit.scale);
    c.strokeStyle=selection.valid?'#3a704c':'#ae482d';c.lineWidth=2;c.setLineDash([6,4]);c.stroke(hit.mask);c.restore();}});
 }
 return {skip,layers};
}
