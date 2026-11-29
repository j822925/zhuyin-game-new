export function floorRoute(from,to,width,height,cell,walkable){
 const nx=Math.ceil(width/cell),ny=Math.ceil(height/cell);
 const index=p=>Math.floor(p.y/cell)*nx+Math.floor(p.x/cell);
 const center=k=>({x:(k%nx+.5)*cell,y:(Math.floor(k/nx)+.5)*cell});
 if(!walkable(from.x,from.y)||!walkable(to.x,to.y))return [];
 const start=index(from),end=index(to),previous=new Int32Array(nx*ny).fill(-1),queue=new Int32Array(nx*ny);
 if(start<0||end<0||start>=queue.length||end>=queue.length)return [];
 previous[start]=start;queue[0]=start;
 for(let head=0,tail=1;head<tail&&previous[end]===-1;head++){
  const k=queue[head],p=center(k);
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const x=p.x+dx*cell,y=p.y+dy*cell,n=k+dy*nx+dx;
   if(x<0||y<0||x>=width||y>=height||previous[n]!==-1||!walkable(x,y))continue;
   if(dx&&dy&&(!walkable(x,p.y)||!walkable(p.x,y)))continue;
   previous[n]=k;queue[tail++]=n;
  }
 }
 if(previous[end]===-1)return [];
 const result=[to];
 for(let n=end;n!==start;n=previous[n])result.push(center(n));
 return result.reverse();
}
