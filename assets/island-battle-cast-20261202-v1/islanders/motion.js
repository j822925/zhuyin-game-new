// An articulated profile with four separately keyed extremities and a fixed floor.
// Time t covers one full take. The near and far hands have distinct trajectories.
const sin=Math.sin, PI=Math.PI,clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>(x=clamp(x),x*x*(3-2*x));
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const env=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
const sizeOf={human:.93,ears:1.15,wings:1.2,claws:.82,petals:.90,tail:1.08,shell:.70,arms:1.1,leaves:1,wing:.95,cloud:.92,feelers:.76,fins:1.03,cap:1};
export function motion(profile,action,t,clock,direction,flipAnchors=false){
 const p=profile, hand=orient(p.hand), tip=orient(p.tip), other=orient(p.other), extra=orient(p.otherTip), head=orient(p.head), mult=sizeOf[p.sector];
 const human=p.sector==='human',moves=[],phase=clock*2.5, amplitude=human?.011:.022;
 const reach=p.style==='shield'?.70:p.style==='wind'?1.16:p.style==='lantern'?.87:1;
 const anticipation=env(t,.015,.25,.27,.46),strike=env(t,.28,.47,.60,.94);
 const protect=env(t,.02,.29,.74,1),charge=env(t,.01,.46,.56,.86),spell=env(t,.44,.61,.75,1);
 const rejoice=env(t,.035,.41,.79,1),fall=ramp(t,.10,.82);
 let x=0,y=0,roll=0,angle=0,breath=0,headX=0,headY=0,armX=0,armY=0,offX=0,offY=0,tipX=0,tipY=0,extraX=0,extraY=0,hipY=0,kneeX=0,eye=0;
 const frontHand=hand[0]>=other[0]?1:-1;
 function orient(point){return [flipAnchors?1-point[0]:point[0],point[1]];}
 function add(pos,rx,ry,dx,dy){moves.push({x:pos[0],y:pos[1],rx:rx*1.18,ry:ry*1.18,dx:rx*.66*Math.tanh(dx/(rx*.66)),dy:ry*.66*Math.tanh(dy/(ry*.66))});}
 if(action==='idle'){
   breath=sin(phase)*amplitude;headY=-breath*.32;offY=.4*breath;armY=-.34*breath;tipY=breath*.52;
   x=.006*direction;
   if(['cloud','wing','wings','fins','tail','petals'].includes(p.sector)&&p.mass<.9)y-=.016*(1+sin(phase*.75));
 }else if(action==='attack'){
   const chargeBack=-.042*anticipation,advance=.16*strike;
   x=direction*(chargeBack+advance);y=.024*anticipation+.035*strike*direction;roll=direction*(-.045*anticipation+.082*strike);
   headX=direction*(.028*strike-.025*anticipation);headY=.025*anticipation;
   armX=direction*reach*(.21*strike-.10*anticipation);armY=-.095*anticipation+.03*strike*direction;
   tipX=direction*reach*(.26*strike-.12*anticipation);
   tipY=-.19*anticipation+((p.style==='shield'?-.07:.075*direction)*strike);
   offX=-direction*.078*strike;offY=-.073*anticipation;extraX=-direction*.10*strike;extraY=-.045*anticipation;
   hipY=.018*anticipation;kneeX=.045*direction*(strike-anticipation);
   if(p.sector==='tail'){tipY-=.12*strike;extraY+=.07*strike;}
   if(p.sector==='wings'||p.sector==='wing'){tipY-=.16*strike;extraY-=.12*strike;y-=.065*strike;}
   if(p.sector==='cap'){headY=.067*anticipation-.043*strike;tipY+=.08*strike;}
 }else if(action==='guard'){
   x=-direction*.052*protect;roll=-direction*.085*protect;headX=-direction*.055*protect;headY=.10*protect;
   const screenFront=.53+.16*direction;
   armX=(screenFront-hand[0])*.32*protect;offX=(screenFront-other[0])*.34*protect;
   armY=-.13*protect;offY=-.14*protect;tipX=(screenFront-tip[0])*.25*protect;extraX=(screenFront-extra[0])*.26*protect;
   tipY=(p.style==='shield'?-.16:-.08)*protect;extraY=-.12*protect;
   hipY=.05*protect;kneeX=.043*direction*protect;eye=.65*protect;
   if(p.sector==='wings'||p.sector==='wing'){tipX=(.50-tip[0])*.29*protect;extraX=(.50-extra[0])*.29*protect;tipY=.10*protect;extraY=.11*protect;}
   if(['cap','shell','claws','cloud','leaves'].includes(p.sector)){headY+=.066*protect;tipY-=.04*protect;}
 }else if(action==='skill'){
   x=direction*(-.035*charge+.078*spell);y=-.035*charge;
   roll=direction*(-.04*charge+.035*spell);
   headX=direction*(.017*charge+.04*spell);headY=-.032*charge;
   armX=(.5-hand[0])*.22*charge+direction*.145*spell;
   armY=-.15*charge-.06*spell+direction*.028*spell;
   offX=(.50-other[0])*.23*charge+direction*.065*spell;offY=-.095*charge-.045*spell;
   tipX=(.5-tip[0])*.13*charge+direction*.22*spell;tipY=-.14*charge+.045*direction*spell;
   extraX=(.50-extra[0])*.15*charge+direction*.08*spell;extraY=-.12*charge-.07*spell;
   if(p.sector==='wings'||p.sector==='wing'||p.sector==='petals'){tipY-=.11*charge;extraY-=.11*charge;}
   if(p.style==='ink'){tipY+=.16*spell;extraY+=.12*spell;}
 }else if(action==='victory'){
   const bob=sin(rejoice*PI),wave=sin(t*PI*5)*rejoice;
   switch(p.celebration){
    case 'flourish':tipX=.12*wave;tipY=-.21*rejoice;armY=-.105*rejoice;offX=-.06*wave;roll=direction*.036*wave;break;
    case 'salute':armX=(head[0]-hand[0])*.32*rejoice;armY=-.18*rejoice;tipY=-.17*rejoice;headY=-.02*rejoice;break;
    case 'standard':armY=-.15*rejoice;tipY=-.19*rejoice;offX=-frontHand*.085*rejoice;tipX=frontHand*.034*wave;break;
    case 'curtsy':headY=.063*rejoice;hipY=.044*rejoice;offX=(other[0]-.5)*.23*rejoice;tipY=-.064*rejoice;roll=.047*rejoice;break;
    case 'orbit':armX=direction*.075*wave;armY=-.15*rejoice;tipX=.13*wave;tipY=-.12*rejoice;offY=-.07*rejoice;y=-.035*rejoice;break;
    case 'soar':tipY=-.18*rejoice-.075*wave;extraY=-.18*rejoice-.075*wave;y=-.09*rejoice;headX=direction*.042*rejoice;break;
    case 'juggle':tipY=-.16*rejoice+.085*wave;extraY=-.16*rejoice-.085*wave;roll=.025*wave;break;
    case 'coil':tipX=-.11*wave;tipY=-.17*rejoice;headY=-.055*rejoice;roll=direction*.052*wave;break;
    case 'hop':y=-.11*Math.abs(sin(t*PI*2))*rejoice;tipY=-.10*rejoice;headY=-.04*rejoice;break;
    default:tipX=(tip[0]-.5)*.25*rejoice;extraX=(extra[0]-.5)*.25*rejoice;tipY=-.13*rejoice;extraY=-.12*rejoice;y=-.025*bob;break;
   }
 }else if(action==='defeat'){
   const stagger=sin(t*PI*3)*(1-fall)*ramp(t,0,.2);
   x=-direction*(.03*stagger+.069*fall);roll=-direction*(.04*stagger+.085*fall);
   headX=-direction*.09*fall;headY=.165*fall;
   armX=(.5-hand[0])*.16*fall;offX=(.5-other[0])*.17*fall;
   armY=.13*fall;offY=.11*fall;tipY=.165*fall;extraY=.17*fall;
   tipX=(.5-tip[0])*.17*fall;extraX=(.5-extra[0])*.16*fall;
   hipY=.086*fall;kneeX=.09*direction*fall;eye=.92*fall;
   if(p.sector==='wings'||p.sector==='wing'||p.sector==='petals'){tipY+=.13*fall;extraY+=.12*fall;}
   if(['cap','shell','leaves','feelers'].includes(p.sector)){headY+=.040*fall;tipY+=.055*fall;}
 }
 const dx=human?1:.92;
 // Upper torso distributes weight while feet remain pinned. Hands and tips use small,
 // independent influence radii so the face never follows a moving weapon.
 add([.50,.43],.26,.27,direction*(headX*direction*.27),hipY*.50+breath*.55);
 add(head,human?.14:.19,human?.14:.17,headX,headY);
 add(hand,.12,.14,armX*dx,armY*mult);
 add(tip,.15,.14,tipX*dx,tipY*mult);
 add(other,.12,.14,offX*dx,offY*mult);
 add(extra,.14,.14,extraX*dx,extraY*mult);
 add([.50,.66],.26,.16,-headX*.12,hipY);
 add([.34,.78],.12,.13,kneeX,hipY*.68);add([.67,.79],.13,.13,-kneeX*.6,hipY*.60);
 if(human&&['rune','star','pearl','vine'].includes(p.style)){
  const grip=moves[2],end=moves[3];
  // Run an intermediate attachment along the staff/cane; a pinned handle
  // without support halfway down the shaft bends like cloth.
  const mid=[(hand[0]+tip[0])*.5,(hand[1]+tip[1])*.5];
  add(mid,.16,.19,(grip.dx+end.dx)*.34,(grip.dy+end.dy)*.34);
 }
 // Preserve the paint's local orientation. On narrow limbs overlapping weighted
 // pins otherwise pull too hard and fold a triangle back across an eye or template.
 // Bound neighboring axis compression while allowing a common translation of a limb.
 let worst=0;
 for(let j=0;j<16;j++)for(let i=0;i<14;i++){
  const u=(i+.5)/14,v=(j+.5)/16;let xx=0,xy=0,yx=0,yy=0;
  for(const q of moves){const a=(u-q.x)/q.rx,b=(v-q.y)/q.ry,z=1-a*a-b*b;
   if(z<=0)continue;const fac=-12*z*(1-z),gu=fac*a/q.rx,gv=fac*b/q.ry;
   xx+=gu*q.dx;xy+=gv*q.dx;yx+=gu*q.dy;yy+=gv*q.dy;
  }
  const e=.5*(xx+yy-Math.hypot(xx-yy,xy+yx));worst=Math.max(worst,-e);
 }
 if(worst>.63){const scale=.63/worst;for(const q of moves){q.dx*=scale;q.dy*=scale;}}
 // These broad joints carry the shoulders and pelvis together. The short
 // accessory pins above supply small local articulation on top of that pose.
 if(action==='defeat'){
  const bowed=human?.135:(p.sector==='tail'||p.sector==='cloud'?.055:.085);
  moves.push({x:head[0],y:.18,rx:1.12,ry:.67,dx:-direction*.078*fall,dy:bowed*fall});
  moves.push({x:.5,y:.60,rx:.92,ry:.36,dx:direction*.038*fall,dy:.037*fall});
  roll-=direction*(human?.065:.11)*fall; if(!human&&p.mass<.90)y+=.035*fall;
 }else if(action==='guard'){
  moves.push({x:head[0],y:.19,rx:.9,ry:.61,dx:-direction*.047*protect,dy:.073*protect});
  moves.push({x:other[0],y:other[1],rx:.28,ry:.31,dx:direction*.026*protect,dy:-.042*protect});
 }else if(action==='attack'){
  moves.push({x:.5,y:.26,rx:.87,ry:.63,dx:direction*(.062*strike-.038*anticipation),dy:.044*anticipation});
 }else if(action==='victory'){
  if(['salute','standard','flourish','orbit','juggle'].includes(p.celebration)){
   moves.push({x:hand[0],y:hand[1],rx:.33,ry:.38,dx:direction*.019*rejoice,dy:-.073*rejoice});
  }
 }
 return {pins:moves,x,y,roll,eye,direction,charge,spell,protect,fall};
}
