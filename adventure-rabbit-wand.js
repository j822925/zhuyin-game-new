// Locations of the near paw in each 128 × 160 reference cell.
const grips=[
 [[84,108],[85,107],[90,110],[88,110],[85,108],[87,107],[91,110],[85,109]],
 [[44,111],[54,111],[62,111],[74,109],[75,109],[65,113],[63,112],[49,110]],
 [[43,103],[44,104],[40,113],[43,111],[45,106],[42,105],[39,112],[43,110]],
 [[86,109],[74,113],[68,112],[57,108],[55,108],[61,111],[63,112],[76,110]]
];
export function drawSheetWand(c,{x,y,height=116,direction=0,casting=0},col){
 const [px,py]=grips[direction][col],unit=height/.91/160;
 c.save();c.translate(x+(px-64)*unit,y+(py-.945*160)*unit);c.scale(height,height);
 const side=direction===1||direction===2?-1:1;c.rotate(side*(.13+Math.sin(casting*Math.PI)*.8));c.lineCap='round';
 const rod=(color,width,points)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
 rod('#715939',.021,[[0,0],[0,-.235]]);rod('#bc975b',.01,[[-.003,0],[-.003,-.235]]);
 const star=(radius,color)=>{c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?radius*.46:radius;const x=Math.cos(a)*r,y=-.265+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fillStyle=color;c.fill();};
 star(.067,'#ce9c49');star(.052,'#ffe1a0');rod('#9caf83',.015,[[-.03,-.16],[.03,-.135],[0,-.105]]);c.restore();
}
