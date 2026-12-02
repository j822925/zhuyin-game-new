const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const beat=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
const swing=t=>Math.sin(Math.PI*clamp(t));

// The planted foot (or hovering centre) moves in world coordinates. Every limb,
// ornament and face in the chosen drawing shares the same rigid transform.
export function motion(p,action,t,clock,dir){
 const air=p.mass<.92,weight=Math.min(1.25,Math.max(.8,p.mass));
 let x=0,y=0,roll=0,frame=0;
 if(action==='attack'){
  const aim=beat(t,0,.22,.25,.42),hit=beat(t,.25,.45,.58,.95);
  x=dir*(-.039*aim+.134*hit)/weight;y=dir*.032*hit-(air?.045:.014)*hit;
  roll=dir*(-.057*aim+.089*hit)/weight;frame=t<.10||t>.90?0:t<.32?2:t<.66?4:7;
 }else if(action==='guard'){
  const hold=beat(t,0,.21,.73,.99),impact=beat(t,.26,.38,.42,.71);
  x=-dir*(.027*hold+.038*impact);y=.015*hold;roll=-dir*(.05*hold+.041*impact);
  frame=t<.1||t>.92?0:t<.33?1:t<.72?3:2;
 }else if(action==='skill'){
  const gather=beat(t,.01,.34,.41,.62),cast=beat(t,.39,.57,.72,.98);
  x=dir*(-.028*gather+.066*cast);y=-(air?.047:.023)*gather+dir*.019*cast;
  roll=dir*(-.051*gather+.057*cast);frame=t<.10||t>.92?0:t<.39?2:t<.74?5:7;
 }else if(action==='victory'){
  const hold=beat(t,.01,.31,.72,.98),arc=swing((t-.08)/.85);
  switch(p.celebration){
   case 'hop': y=-.10*Math.abs(Math.sin(t*2*Math.PI))*arc;break;
   case 'soar':case 'orbit':y=-.079*arc;x=dir*.026*arc;roll=dir*.058*arc;break;
   case 'curtsy':case 'salute':roll=dir*.083*hold;y=.008*hold;break;
   case 'juggle':case 'flourish':roll=dir*.05*Math.sin(t*3*Math.PI)*arc;y=-.024*arc;break;
   case 'coil':roll=-dir*.079*arc;y=-.027*hold;break;
   default:roll=-dir*.052*arc;y=-.035*hold;
  }
  frame=t<.1||t>.89?0:t<.3?1:t<.62?4:7;
 }else if(action==='defeat'){
  const recoil=beat(t,0,.13,.17,.44),rest=ramp(t,.21,.80);
  x=-dir*(.047*recoil+.062*rest);roll=-dir*(.09*recoil-.135*rest);
  y=air?.037*rest:0;frame=t<.10?0:t<.29?1:t<.52?3:5;
 }else{
  frame=Math.floor(Math.max(0,clock)*(p.sector==='human'?3.5:4.3))%8;
  if(air)y=-.008*(1-Math.cos(clock*2.45));
 }
 return {x,y,roll,frame};
}
