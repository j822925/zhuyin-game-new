import {shoreEnemies} from './data/baisha-enemies.js';
import {playerStats} from './adventure-hero-stats.js';

// The symbol accompanies the colour on every clue and on the lamp itself.
const lanterns = [
 ['fog',  '晨星燈','金色', '星星', '星翼女帝','#ffcf48','M20 3 25 14 37 15 28 24 30 36 20 30 10 36 12 24 3 15 15 14Z'],
 ['bud',  '新芽燈','綠色', '葉子', '花冠之主','#5edb75','M8 28Q1 14 17 10Q29 8 34 3Q37 35 12 31L7 37 4 34ZM11 28Q17 20 28 13Q20 22 15 28Z'],
 ['sand', '紅珠燈','紅色', '圓珠', '耀沙守衛','#fb494b','M20 4a16 16 0 1 0 .01 0M9 16Q11 9 19 8L19 12Q14 13 13 17Z'],
 ['stone','回音燈','棕色', '菱形', '石堡公爵','#bc7942','M20 2 37 20 20 38 3 20ZM20 8 9 20 20 32 31 20ZM20 13 26 20 20 27 14 20Z'],
 ['sail', '順風燈','天藍色','三角帆','風帆騎士','#66d9ff','M21 2 5 25H21ZM24 9 35 25H24ZM2 28H38L31 35H10Z'],
 ['shell','貝鈴燈','粉紅色','愛心','銀貝女王','#ff94ce','M20 36C-12 15 10-4 20 11C30-4 52 15 20 36Z'],
 ['whale','好夢燈','紫色','彎月','鯨冠法師','#bd94ff','M17 3A17 17 0 1 0 37 24A15 15 0 0 1 17 3Z'],
 ['watch','真潮燈','深藍色','海浪','玄潮守護者','#3972e7','M2 15Q11 7 20 13T38 11V18Q29 26 20 20T2 22ZM2 27Q11 19 20 25T38 23V30Q29 38 20 32T2 34Z'],
 ['port', '暖港燈','橘色','花朵','提燈船長','#ff8a31','M13 12C9-1 31-1 27 12C41 8 41 29 27 26C31 40 9 40 13 26C-1 29-1 8 13 12ZM20 14a5 5 0 1 0 .01 0'],
 ['deep', '歸途燈','銀白色','四角星','幻潮龍皇','#f2f9ff','M20 1Q23 17 39 20Q23 23 20 39Q17 23 1 20Q17 17 20 1Z']
];
export const LAMPS = Object.freeze(Object.fromEntries(lanterns.map(([id,lamp,color,icon,guardian,hue,path])=>
 [id,Object.freeze({id,lamp,color,icon,guardian,hue,path})])));
const lampFor = id=>Object.hasOwn(LAMPS,id)?LAMPS[id]:null;

export function lampMax(b,base=shoreEnemies[b?.id]?.hp||0){
 if(!lampFor(b?.id))return base;
 return Math.max(base,Number.isSafeInteger(b.hp)?b.hp:0,Number.isSafeInteger(b.lampMax)?b.lampMax:0);
}

// Keep all grading, defense and ally turn transitions in answerChallenge.
// The fog closes before the hit so even a nearly defeated foe cannot be
// sealed on that attack. A fully restored foe always survives one legal
// strike (minimum starting HP 480, maximum level-100 attack 208).
export function lampAnswer(answerChallenge,state,c,correct,ids,held){
 const b=c.battle;
 const resolve=()=>answerChallenge(state,c,correct,ids);
 // A lone player has to defend between every two answers. Absorb half
 // the usual guarded damage before the lethal-hit check. Allies keep
 // their existing relay and neither mistakes nor a wrong lamp get help.
 if(b?.question&&b.balanceVersion===2&&b.turn==='defend'&&correct&&
     lampFor(b.id)&&b.id===held&&!ids?.length){
   const power=Math.max(1,shoreEnemies[b.id].attack-playerStats(state.expedition.level).defense);
   b.heroHP+=Math.floor(Math.ceil(power/4)/2);
   return resolve();
 }
 if(!b?.question || b.turn!=='attack' || !correct || !lampFor(b.id) || b.id===held)return resolve();
 const previous=b.hp,restored=lampMax(b)+Math.ceil(shoreEnemies[b.id].hp/10);
 b.hp=restored;
 let result;
 try{ result=resolve(); }
 finally{
   if(result==='hit'&&c.battle===b)b.lampMax=b.hp=restored;
   else b.hp=previous;
 }
 return result;
}

function styles(){
 if(document.getElementById('bs-light-sheet'))return;
 const style=document.createElement('style');
 style.id='bs-light-sheet';
 style.textContent=`
.bsp-lamp-badge{display:inline-flex;vertical-align:middle;align-items:center;gap:.38em;line-height:1.25;white-space:nowrap}
.bsp-sigil{display:inline-flex;width:1.55em;height:1.55em;flex:none;filter:drop-shadow(0 1px 1px #132d3f5c)}
.bsp-sigil svg,.bsp-light svg{display:block;width:100%;height:auto;overflow:visible}
.bsp-glowing{filter:drop-shadow(0 0 3px #fff5d3) drop-shadow(0 0 9px var(--bsp-glow))!important}
.bs-body[data-shore-battle]>.bsp-light{position:absolute;inset:0;z-index:1;overflow:hidden;pointer-events:none;user-select:none;contain:layout paint}
.bsp-light>span{position:absolute;display:block;transform:translate(-50%,-50%);box-sizing:border-box}
.bsp-light .bsp-aura{aspect-ratio:1;opacity:.8}
.bsp-aura:before,.bsp-aura:after{content:"";position:absolute;inset:14%;border:1px solid var(--bsp-glow);border-radius:50%;box-shadow:0 0 13px 2px var(--bsp-glow),inset 0 0 12px 2px var(--bsp-glow);opacity:.68}
.bsp-aura:after{inset:12%;border:1px dashed #fff6d9;box-shadow:none;opacity:.56}
.bsp-aura>i{position:absolute;width:4%;height:5.5%;background:#fff8e5;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}
.bsp-aura>i:first-child{top:12%;left:61%}
.bsp-aura>i:nth-child(2){top:38%;left:83%}
.bsp-aura>i:nth-child(3){top:69%;left:17%}
.bsp-light .bsp-rune,.bsp-light .bsp-pendant{filter:drop-shadow(0 1px 2px #172d35c2) drop-shadow(0 0 6px var(--bsp-glow));line-height:1}
.bsp-light .bsp-rune{border-radius:50%;box-shadow:0 0 0 2px var(--bsp-glow)}
.bsp-light .bsp-rune:after{content:"";position:absolute;inset:-11%;border:1px solid #fff4be;border-radius:50%}
.bsp-light .bsp-lumens{transform:translateX(-50%);border:1px solid #f2dcb3;background:#103439e3;padding:5px 12px;border-radius:14px;box-shadow:0 2px 8px #172c3229;color:#fff9e7;text-align:center;font:700 clamp(13px,1.6vw,17px)/1.35 system-ui;white-space:normal;width:max-content}
.bsp-light .bsp-lumens.bsp-fog-surge{color:#fff3cc;background:#653b43ed;border-color:#ffc68a}
.bsp-light .bsp-lumens.bsp-hidden{visibility:hidden}
@media(prefers-reduced-motion:no-preference){
 @keyframes bsp-brighten{from{opacity:.65}to{opacity:1}}
 @keyframes bsp-drift{from{transform:rotate(-3deg)}to{transform:rotate(4deg)}}
 .bsp-aura{animation:bsp-brighten 1.6s infinite alternate ease-in-out}
 .bsp-pendant svg{transform-origin:50% 0;animation:bsp-drift 1.5s infinite alternate ease-in-out}
 .bsp-light{transition:opacity .2s}
}
.bs-body article[inert]~.bsp-light{opacity:0}
`;
 document.head.append(style);
}
function node(cls,parent){
 const el=document.createElement('span');
 el.className='bsp-'+cls;
 if(parent)parent.append(el);
 return el;
}
function charm(el,lamp,lantern=false){
 el.style.setProperty('--bsp-glow',lamp.hue);
 const sign='<circle cx="20" cy="20" r="18.4" fill="#133340" stroke="#f3d18e" stroke-width="1.7"/>'+
 '<path d="'+lamp.path+'" fill-rule="evenodd" fill="'+lamp.hue+'" stroke="#fff5ce" stroke-opacity=".7" stroke-width=".7"/>';
 // All SVG path data and colours are fixed constants above.
 el.innerHTML=lantern?
 '<svg viewBox="0 0 56 88" aria-hidden="true">'+
 '<path d="M18 20V13a10 10 0 1 1 20 0v7M23 72l-3 12m8-12v15m5-15 3 12" stroke="#ffde90" stroke-width="3" fill="none" stroke-linecap="round"/>'+
 '<path d="M15 17H41L54 32V55L40 70H16L2 55V32Z" fill="'+lamp.hue+'" stroke="#64472f" stroke-width="2"/>'+
 '<path d="M16 19 8 35v17l8 15m24-48 8 16v17l-8 15M3 32l13-4h24l13 4M3 55l13 4h24l13-4" fill="none" stroke="#fff1bd" stroke-width="2"/>'+
 '<path d="M13 13H43L48 20H8ZM9 67H47L42 73H14Z" fill="#b07038" stroke="#f9d28b" stroke-width="2"/>'+
 '<g transform="translate(8 23)">'+sign+'</g></svg>':
 '<svg viewBox="0 0 40 40" aria-hidden="true">'+sign+'</svg>';
}
export function lampBadge(id,showText=true){
 styles();
 const spec=lampFor(id),el=node('lamp-badge');
 if(!spec){el.textContent='未提燈';return el;}
 const sigil=node('sigil',el);charm(sigil,spec);
 const label=spec.color+'・'+spec.lamp+'（'+spec.icon+'）';
 el.setAttribute('aria-label',label);el.title=label;
 if(showText)node('lamp-name',el).textContent=spec.color+'・'+spec.lamp;
 return el;
}
export function glowEnemy(img,id){
 if(!img)return;
 styles();
 const lamp=lampFor(id);
 img.classList.toggle('bsp-glowing',!!lamp);
 if(lamp)img.style.setProperty('--bsp-glow',lamp.hue);
 else img.style.removeProperty('--bsp-glow');
}
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
function at(el,x,y,size){
 el.style.left=Math.round(x)+'px';
 el.style.top=Math.round(y)+'px';
 if(size)el.style.width=Math.round(size)+'px';
}
function createParts(body,enemy,lamp,regrowing){
 const fx=node('light',body);fx.dataset.light=enemy.id;
 fx.dataset.held=lamp?.id||'';fx.dataset.healing=String(regrowing);
 const aura=node('aura',fx),rune=node('rune',fx);
 aura.style.setProperty('--bsp-glow',enemy.hue);
 for(let i=0;i<3;i++)aura.append(document.createElement('i'));
 charm(rune,enemy);
 rune.setAttribute('role','img');
 rune.setAttribute('aria-label','妖怪身上有'+enemy.color+'的'+enemy.icon+'圖案');
 if(lamp){
   const pendant=node('pendant',fx);charm(pendant,lamp,true);
   pendant.setAttribute('role','img');pendant.setAttribute('aria-label','我方提著'+lamp.color+lamp.lamp+'，圖案是'+lamp.icon);
 }
 const status=node('lumens',fx);
 status.setAttribute('role','status');
 status.textContent=regrowing?'毒霧讓妖怪回滿血了！':lamp?lamp.color+'・'+lamp.lamp:'還沒提燈';
 if(regrowing)status.classList.add('bsp-fog-surge');
 return fx;
}

// Called from the existing stage fit after the portrait and party are placed.
// The overlay is a sibling of the question and does not resize any hit target.
export function lightFight(body,b,held){
 const enemy=lampFor(b?.id),lamp=lampFor(held);
 let fx=body.querySelector('.bsp-light');
 if(!enemy){fx?.remove();return;}
 const target=body.querySelector('.bs-portrait'),hero=body.querySelector('.bs-fighter'),panel=body.querySelector('article');
 if(!target||!hero||!panel)return;
 const stage=body.getBoundingClientRect(),card=panel.getBoundingClientRect();
 const foe=target.getBoundingClientRect(),player=hero.getBoundingClientRect();
 const {width:w,height:h}=stage;
 if(!w||!h)return;
 styles();
 const healing=held!==b.id && b.lampMax>shoreEnemies[b.id].hp;
 if(fx&&(fx.dataset.light!==b.id||fx.dataset.held!==(lamp?.id||'')||fx.dataset.healing!==String(healing))){fx.remove();fx=null;}
 fx??=createParts(body,enemy,lamp,healing);
 const aura=fx.querySelector('.bsp-aura'),rune=fx.querySelector('.bsp-rune'),pendant=fx.querySelector('.bsp-pendant');
 const fh=Math.min(foe.height*.94,foe.width*1.35,h*.75);
 const x=foe.left-stage.left+foe.width*.5,y=foe.bottom-stage.top-fh*.48;
 const size=clamp(fh*.235,25,52);
 at(aura,x,y,1.46*fh);
 at(rune,clamp(x-fh*.35,size*.65,w-size*.65),clamp(y-fh*.34,size*.7,h-size*.7),size);
 if(pendant){
   const width=clamp(player.height*.26,23,48);
   const cx=player.left-stage.left+player.width*.5;
   let px=cx-player.width*.35;
   const py=clamp(player.bottom-stage.top-player.height*.32,width,h-width);
   const panelLeft=card.left-stage.left,panelRight=card.right-stage.left;
   if(py+width>card.top-stage.top && px+width/2>panelLeft && px-width/2<panelRight)px=cx+player.width*.35;
   at(pendant,clamp(px,width*.65,w-width*.65),py,width);
 }
 const status=fx.querySelector('.bsp-lumens');
 const left=card.left-stage.left,right=stage.right-card.right,wide=card.top-stage.top>53;
 const lane=wide?w:Math.max(left,right);
 if(wide)at(status,w/2,8);
 else at(status,left>=right?left*.5:w-right*.5,5);
 status.style.maxWidth=Math.max(0,lane-8)+'px';
 status.classList.toggle('bsp-hidden',lane<103||h<96||(wide&&card.top-stage.top<120&&w<460&&!healing));
}
