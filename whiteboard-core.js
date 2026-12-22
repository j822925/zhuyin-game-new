// 1000 × 640 coordinates keep handwriting aligned across all screens.
export const colors=['#20344b','#cf3c37','#225bc1','#098450','#9047b1','#df7418','#ffffff'];
export function applyInk(lines,change){
 if(change.op==='draw')return [...lines,change.line];
 if(change.op==='undo')return lines.slice(0,-1);
 if(change.op==='clear')return [];
 return lines;
}
export function paint(ctx,line){
 if(!line||line.length<4)return;
 const color=colors[line[0]],width=(line[0]===6?[24,48,84]:[5,10,19])[line[1]];
 ctx.strokeStyle=ctx.fillStyle=color;
 ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
 if(line.length===4){ctx.arc(line[2],line[3],width/2,0,Math.PI*2);ctx.fill();return;}
 ctx.moveTo(line[2],line[3]);
 for(let i=4;i<line.length;i+=2)ctx.lineTo(line[i],line[i+1]);
 ctx.stroke();
}
export function renderInk(canvas,lines,live){
 const c=canvas.getContext('2d');
 c.setTransform(canvas.width/1000,0,0,canvas.height/640,0,0);
 c.fillStyle='#ffffff';c.fillRect(0,0,1000,640);
 for(const line of lines)paint(c,line);
 if(live)paint(c,live);
}
export function addPoint(line,x,y){
 x=Math.max(0,Math.min(1000,Math.round(x)));y=Math.max(0,Math.min(640,Math.round(y)));
 if(line.length>2&&line.at(-2)===x&&line.at(-1)===y)return;
 if(line.length>=1026){
  // Drop alternating samples on a very long continuous line. Retain both endpoints.
  const half=line.slice(0,2);
  for(let i=2;i<line.length-2;i+=4)half.push(line[i],line[i+1]);
  half.push(...line.slice(-2));line.splice(0,line.length,...half);
 }
 line.push(x,y);
}
export function boardSocket({issue,url,receive,status}){
 let gen=0,attempts=0,ws,opening,heartbeat,backoff,closed=true,ready=false,last=0;
 function detach(){
  gen++;ready=false;clearTimeout(backoff);clearTimeout(opening);clearInterval(heartbeat);
  const old=ws;ws=null;old?.close();
 }
 function fail(code){
  detach();
  if(closed)return;
  if([4000,4001,4003,4010].includes(code)){closed=true;status(code===4001?'replaced':code===4010?'limit':'denied');return;}
  if(navigator.onLine===false||attempts>=2){status('offline');return;}
  attempts++;status('retrying');
  backoff=setTimeout(connect,attempts===1?1400+Math.random()*800:5000+Math.random()*1200);
 }
 async function connect(){
  detach();closed=false;
  if(navigator.onLine===false){status('offline');return;}
  const v=gen;status('connecting');
  opening=setTimeout(()=>fail(0),15000);
  try{
   const t=await issue();if(gen!==v)return;
   if(!t?.ticket)throw Error('denied');
   const u=new URL(url,location.href);u.protocol=u.protocol==='http:'?'ws:':'wss:';
   const socket=ws=new WebSocket(u);
   socket.onopen=()=>{if(v===gen)socket.send(t.ticket);};
   socket.onmessage=e=>{
    if(v!==gen)return;
    last=Date.now();if(e.data==='pong')return;
    let d;try{d=JSON.parse(e.data);}catch{return fail(0);}
    if(!ready){
     if(d.type!=='state')return fail(0);
     clearTimeout(opening);ready=true;
     heartbeat=setInterval(()=>{
      if(v!==gen)return;
      if(Date.now()-last>46000)return fail(0);
      if(socket.readyState===1)socket.send('ping');
     },20000);
     status('ready');
    }
    receive(d);
   };
   socket.onclose=e=>{if(v===gen)fail(e.code);};
  }catch(e){if(v===gen)fail(e.message==='denied'?4003:e.message==='limit'?4010:0);}
 }
 function send(data){
  if(!ready||ws?.readyState!==1)return false;
  if(ws.bufferedAmount>60000){fail(0);return false;}
  try{ws.send(JSON.stringify(data));return true;}catch{fail(0);return false;}
 }
 const stop=()=>{closed=true;detach();};
 addEventListener('offline',()=>{if(!closed)fail(0);});
 addEventListener('online',()=>{if(!closed&&!ready&&attempts<2){attempts++;void connect();}});
 return {send,start(){attempts=0;void connect();},stop,interrupt(){if(!closed)fail(0);},get ready(){return ready;}};
}
