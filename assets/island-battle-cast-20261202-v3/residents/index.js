import {records} from '../../island-battle-cast-20261202-v1/residents/catalog.js';
import {drawCostume,hasCostume,prepareCostume} from '../companions/wardrobe.js';
import {directions} from '../../island-battle-cast-20261202-v1/companions/directions.js';

const timings={idle:1600,attack:940,guard:1050,skill:1450,victory:1550,defeat:1250};
const chinese={idle:'待機',attack:'出招',guard:'防禦',skill:'施放技能',victory:'勝利',defeat:'落敗'};
const keyframes={
 idle:[[0,0],[.45,1],[.92,0]],
 attack:[[0,0],[.13,2],[.32,3],[.62,4],[.89,0]],
 guard:[[0,0],[.14,5],[.32,6],[.59,5],[.86,4],[.96,0]],
 skill:[[0,0],[.10,7],[.34,8],[.56,9],[.79,4],[.94,0]],
 victory:[[0,4],[.14,10],[.40,11],[.68,10],[.92,0]],
 defeat:[[0,0],[.095,13],[.34,5],[.57,14],[1,14]]
};
const victories={
 bow:[[0,4],[.15,10],[.36,12],[.73,12],[.89,0]],
 salute:[[0,4],[.13,0],[.28,10],[.79,10],[.94,0]],
 spin:[[0,4],[.14,12],[.30,11],[.46,10],[.56,11],[.78,10],[.94,0]],
 dive:[[0,2],[.20,3],[.42,11],[.63,4],[.78,10],[.96,0]],
 kick:[[0,4],[.13,2],[.27,11],[.50,10],[.62,11],[.87,0]],
 roll:[[0,0],[.14,12],[.29,11],[.55,10],[.84,12],[.96,0]],
 punch:[[0,4],[.15,2],[.34,11],[.65,10],[.79,11],[.97,0]],
 hop:[[0,2],[.12,11],[.39,4],[.54,11],[.81,4],[.92,0]]
};
const swatches={
 petal:['#ffacc5','#ae5077'],leaf:['#abe68e','#396a47'],weave:['#f2bd97','#a95d77'],
 stone:['#e1bf87','#766746'],wheel:['#e0b17b','#8c623e'],bubble:['#b7f5ff','#4a9fc4'],
 chime:['#f6de88','#599d99'],paint:['#efb3d3','#7e8bd2'],ball:['#ecf1db','#476653'],
 wave:['#9ce5e0','#439cae'],pearl:['#f9f4da','#b693cb'],dream:['#d5c9ff','#8875be'],
 lantern:['#fff0aa','#d18b52'],aurora:['#9eeed4','#a887cb'],spark:['#c7f0ff','#538ec2'],
 star:['#ffdd88','#7b8bc9'],prism:['#b5edee','#b783d0'],honey:['#ffd97a','#ad712e'],
 ice:['#d4f0fb','#749fc9'],sun:['#ffe88c','#d3903d'],moon:['#eff0c7','#a18bbe'],mail:['#ffe0a9','#9a704f']
};
export const residents=records.map(r=>({...r,actions:Object.fromEntries(Object.entries(timings).map(([action,durationMs])=>[action,{
 label:action==='skill'?r.skillLabel:chinese[action],durationMs,loop:action==='idle',
 origin:hasCostume(r.appearance,'resident')?'同套工作服左右分別繪製的全身動作':'薔薇爵士的原有雙向戰鬥圖',
 sheet:r.sheet
}]))}));
const byId=new Map();
for(const r of residents){for(const alias of new Set([r.id,...r.aliases]))byId.set(alias,r);}
export const residentById=id=>byId.get(id);
const loaded=new Map(),pending=new Map();
const cacheLimit=4;
let ballImage=null,ballJob=null;
function prepareFootball(){
 if(!ballJob)ballJob=new Promise((resolve,reject)=>{
  const im=new Image();im.onload=()=>{ballImage=im;resolve();};im.onerror=()=>reject(Error('Football artwork unavailable'));im.src=new URL('../../island-battle-cast-20261202-v2/residents/sheets/football.webp',import.meta.url).href;
 }).catch(error=>{ballJob=null;throw error;});
 return ballJob;
}
export async function prepareResident(id,{side}={}){
 const r=byId.get(id);if(!r)throw Error('Unknown resident '+id);
 if(hasCostume(r.appearance,'resident'))return (await prepareCostume(r.appearance,'resident',side)).image;
 if(r.prop==='ball')await prepareFootball();
 const url=new URL('../../island-battle-cast-20261202-v2/residents/'+r.sheet,import.meta.url).href;
 if(loaded.has(url)){const image=loaded.get(url);loaded.delete(url);loaded.set(url,image);return image;}
 if(pending.has(url))return pending.get(url);
 const job=new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>{if(img.naturalWidth!==1120||img.naturalHeight!==1248){reject(Error('Atlas shape '+id));return;}resolve(img);};
  img.onerror=()=>reject(Error('Resident artwork unavailable '+id));img.src=url;
 }).then(img=>{loaded.set(url,img);if(loaded.size>cacheLimit)loaded.delete(loaded.keys().next().value);return img;}).finally(()=>pending.delete(url));
 pending.set(url,job);return job;
}
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=t=>{const v=clamp(t);return v*v*(3-2*v);};
const pulse=(t,a,b)=>Math.sin(clamp((t-a)/(b-a))*Math.PI);
function mark(ctx,shape,r,light,dark){
 ctx.save();ctx.strokeStyle=dark;ctx.fillStyle=light;ctx.lineWidth=Math.max(.85,r*.13);ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();
 if(shape==='shield'){
  ctx.moveTo(0,-r);ctx.lineTo(r*.82,-r*.56);ctx.lineTo(r*.69,r*.36);ctx.quadraticCurveTo(r*.39,r*.81,0,r);ctx.quadraticCurveTo(-r*.39,r*.81,-r*.69,r*.36);ctx.lineTo(-r*.82,-r*.56);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(0,-r*.68);ctx.lineTo(0,r*.66);ctx.stroke();
 }else if(['wheel','clock','chime','music','orbit'].includes(shape)){
  ctx.arc(0,0,r,0,2*Math.PI);ctx.stroke();if(shape==='music'||shape==='chime'){ctx.beginPath();ctx.ellipse(-r*.25,r*.27,r*.29,r*.19,-.3,0,2*Math.PI);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(0,r*.27);ctx.lineTo(0,-r*.48);ctx.lineTo(r*.41,-r*.34);ctx.stroke();}else{ctx.beginPath();ctx.moveTo(-r*.5,0);ctx.lineTo(0,0);ctx.lineTo(r*.29,-r*.56);ctx.stroke();for(let k=0;k<4;k++){ctx.rotate(Math.PI/2);ctx.fillRect(-r*.06,-r*.92,r*.12,r*.2);}}
 }else if(['weave','ribbon','plank','chart','letter','mail'].includes(shape)){
  ctx.rect(-.9*r,-.59*r,1.8*r,1.18*r);ctx.fill();ctx.stroke();ctx.beginPath();
  if(shape==='letter'||shape==='mail'){ctx.moveTo(-.85*r,-.55*r);ctx.lineTo(0,.1*r);ctx.lineTo(.85*r,-.55*r);}
  else{for(let i=-1;i<2;i++){ctx.moveTo(i*r*.52,-.54*r);ctx.lineTo((i+.55)*r*.52,.55*r);}}ctx.stroke();
 }else if(['leaf','growth','thorn','rose','fern','carve','petal','lotus','spore'].includes(shape)){
  ctx.moveTo(-r,0);ctx.quadraticCurveTo(-r*.18,-r*1.1,r,0);ctx.quadraticCurveTo(r*.2,r*.85,-r,0);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-.8*r,0);ctx.lineTo(r*.7,-r*.03);ctx.stroke();
 }else if(['star','spark','moon','sun','lantern','aurora','dream','music','orbit','prism','glass','rainbow','hammer','stone','ice','blade'].includes(shape)){
  const tips=['prism','glass','ice','stone'].includes(shape)?3:4;
  for(let k=0;k<2*tips;k++){const a=-Math.PI/2+k*Math.PI/tips;const d=k%2?r*.38:r;const x=d*Math.cos(a),y=d*Math.sin(a);if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();
 }else{ctx.arc(0,0,r,0,2*Math.PI);ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(-.18*r,-.18*r,r*.48,3.3,4.8);ctx.strokeStyle='#fff9';ctx.stroke();}
 ctx.restore();
}
function effects(c,r,a,t,h,side,start,target,grip){
 const d=side==='hero'?-1:1;
 const [light,dark]=swatches[r.theme];const p=grip||{x:start.x+d*h*.11,y:start.y-h*.45};
 const dest=target??{x:start.x+d*h*1.19,y:p.y+d*h*.42};
 c.save();
 if(a==='attack'&&r.prop==='ball'){
  if(t>=.32&&t<.62&&ballImage){
   // The reaching leg's source ball was isolated before baking, so this is the only ball at impact.
   const u=clamp((t-.32)/.30),v=Math.sin(u*Math.PI);
   const sx=start.x+d*.31*h,sy=start.y-.085*h;const bx=sx+(dest.x-sx)*v,by=sy+(dest.y-sy)*v-.08*h*Math.sin(v*Math.PI);
   c.translate(bx,by);c.rotate(d*Math.PI*u*1.9);c.drawImage(ballImage,-h*.080,-h*.080,h*.16,h*.16);
  }
 }else if(a==='guard'&&t>.10&&t<.82){
  const k=pulse(t,.1,.82),gx=p.x+d*.09*h,gy=p.y+d*.025*h;
  c.translate(gx,gy);c.rotate(d*.14);c.globalAlpha*=.38+.58*k;
  c.strokeStyle=light;c.lineWidth=h*.017;c.beginPath();c.ellipse(0,0,h*.118,h*.213,0,d===1?-1.38:Math.PI-1.38,d===1?1.38:Math.PI+1.38);c.stroke();
  if(t>.32&&t<.55){c.globalAlpha*=pulse(t,.32,.55);c.beginPath();c.moveTo(d*.21*h,-d*.09*h);c.lineTo(d*.15*h,0);c.lineTo(d*.21*h,d*.064*h);c.stroke();}
 }else if(a==='attack'&&t>.25&&t<.72){
  c.globalAlpha*=pulse(t,.25,.72);
  const angle=Math.atan2(dest.y-p.y,dest.x-p.x);c.translate(p.x,p.y);c.rotate(angle);
  c.lineWidth=h*.026;c.strokeStyle=light;c.lineCap='round';c.beginPath();c.moveTo(.02*h,.018*h);c.quadraticCurveTo(.21*h,-.108*h,.37*h,-.012*h);c.stroke();
 }else if(a==='skill'){
  if(t>.13&&t<.59){const f=pulse(t,.13,.59);c.save();c.globalAlpha*=.84*f;c.translate(p.x,p.y);c.rotate(d*(t-.1)*2);c.strokeStyle=light;c.lineWidth=h*.011;c.beginPath();c.ellipse(0,0,h*.08*(.5+f),h*.115*(.5+f),0,.3,Math.PI*1.86);c.stroke();mark(c,r.prop,h*(.026+.021*f),light,dark);c.restore();}
  if(t>=.45&&t<.92){
   const u=smooth((t-.45)/.46),dx=dest.x-p.x,dy=dest.y-p.y;const pos=v=>[p.x+dx*v,p.y+dy*v-h*.105*Math.sin(v*Math.PI)];
   c.lineCap='round';for(let i=3;i>=0;i--){const v=Math.max(0,u-i*.047),[x,y]=pos(v);c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx)+d*(r.theme==='wheel'?u*6:u*.28));c.globalAlpha*=i?.19+.07*(3-i):.98;mark(c,r.prop,h*(i?.018+.004*(3-i):.068),light,dark);c.restore();}
  }
  if(t>.86){const f=smooth((t-.86)/.14);c.globalAlpha*=1-f;c.strokeStyle=light;c.lineWidth=h*.011;c.beginPath();c.arc(dest.x,dest.y,h*(.06+.14*f),0,2*Math.PI);c.stroke();}
 }
 c.restore();
}
export function drawResident(ctx,id,{x,y,height,side='enemy',action='idle',t=0,clock=0,target=null,effects:showEffects=true,reducedMotion=false,reduced=false}={}){
 const r=byId.get(id);if(!r||!ctx||!Number.isFinite(x+y+height)||height<=0)return false;
 if(hasCostume(r.appearance,'resident')){
   const character={tool:r.prop==='ball'?'kick':directions[r.appearance][1],celebration:r.celebration};
   const painted=drawCostume(ctx,r.appearance,'resident',character,{x,y,height,side,action,t,clock,target,reducedMotion:reducedMotion||reduced});
   if(!painted)return false;
   if(showEffects&&!reducedMotion&&!reduced&&!(action==='attack'&&r.prop==='ball'))effects(ctx,r,action,t,height,side,{x,y},painted.target,painted.origin);
   return true;
 }
 const image=loaded.get(new URL('../../island-battle-cast-20261202-v2/residents/'+r.sheet,import.meta.url).href);if(!image)return false;
 const a=Object.hasOwn(keyframes,action)?action:'idle';
 if(reduced||reducedMotion){t=a==='defeat'?1:a==='idle'?0:.53;clock=0;showEffects=false;}
 const time=a==='idle'?((clock%1.6)+1.6)%1.6/1.6:clamp(t);
 const poses=a==='victory'?(victories[r.celebration]||keyframes.victory):keyframes[a];
 let n=0;while(n+1<poses.length&&time>=poses[n+1][0])n++;
 const pose=poses[n][1]+(side==='hero'?15:0),s=height/157,d=side==='hero'?-1:1;
 let fx=0,fy=0,angle=0;
 if(a==='attack'){const rush=smooth((time-.22)/.14)*(1-smooth((time-.57)/.34));fx=d*height*(.18*rush-.052*pulse(time,.03,.30));fy=d*height*.05*rush-height*.034*pulse(time,.22,.68);angle=d*(.085*rush-.048*pulse(time,.03,.30));}
 if(a==='guard'){const cover=smooth(time/.18)*(1-smooth((time-.72)/.25));fx=-d*height*.039*pulse(time,.24,.66);angle=-d*.074*cover;}
 if(a==='skill'){fy=-height*.027*pulse(time,.19,.74);fx=d*height*.036*pulse(time,.47,.81);angle=d*(.043*pulse(time,.39,.86)-.036*pulse(time,.02,.42));}
 if(a==='victory'){
  const leap=['hop','kick','dive','spin'].includes(r.celebration);fy=-height*(leap?.12:.042)*pulse(time,.15,.82);
  if(r.celebration==='hop')fy=-height*.095*(pulse(time,.10,.42)+pulse(time,.46,.87));
  angle=d*.08*(r.celebration==='wave'||r.celebration==='spin'?Math.sin(time*4*Math.PI)*Math.sin(time*Math.PI):0);
 }
 if(a==='idle')fy=-height*.005*(1-Math.cos(time*2*Math.PI));
 if(a==='defeat'){fx=-d*height*(.085*smooth(time/.24)-.01*smooth((time-.27)/.49));angle=-d*(.12*pulse(time,.04,.52)+.135*smooth((time-.4)/.42));}
 // Direction is baked. Both the body and its asymmetric costume stay in the original pixel order.
 ctx.save();ctx.translate(x+fx,y+fy);ctx.rotate(angle);
 ctx.drawImage(image,(pose%5)*224,Math.floor(pose/5)*208,224,208,-111*s,-199*s,224*s,208*s);ctx.restore();
 if(showEffects)effects(ctx,r,a,time,height,side,{x:x+fx,y:y+fy},target);
 return true;
}
