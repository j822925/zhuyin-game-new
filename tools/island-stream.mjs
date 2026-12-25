// Only the release's exact video and music routes run this handler before assets.
// The student API and its storage have no bindings in this project.
export function byteWindow(header,total){
 const parts=/^bytes=(\d*)-(\d*)$/i.exec(header.trim());
 if(!parts||(!parts[1]&&!parts[2]))return null;
 const start=parts[1]?Number(parts[1]):Math.max(0,total-Number(parts[2]));
 const end=parts[1]&&parts[2]?Math.min(total-1,Number(parts[2])):total-1;
 if(!Number.isSafeInteger(start)||start<0||start>end||start>=total)return null;
 return [start,end];
}

// Keep memory bounded when a whole class seeks in the same movie.
async function sendWindow(body,output,start,end){
 const reader=body.getReader(),writer=output.getWriter();
 let pos=0;
 try{
  while(pos<=end){
   const {done,value}=await reader.read();
   if(done)throw new Error('Short asset');
   const next=pos+value.byteLength;
   if(next>start)await writer.write(value.subarray(Math.max(0,start-pos),Math.min(value.byteLength,end+1-pos)));
   pos=next;
  }
  await writer.close();
 }catch(e){await writer.abort(e).catch(()=>{});}
 finally{await reader.cancel().catch(()=>{});}
}

export default {
 async fetch(request,env){
  const {pathname}=new URL(request.url);
  if(!/^\/assets\/[\w./-]+\.(?:mp4|m4a)$/i.test(pathname)||!['GET','HEAD'].includes(request.method)){
   return env.ASSETS.fetch(request);
  }
  const input=request.method==='GET'&&request.headers.get('range');
  // Read the uncompressed representation. Never forward cookies or authorization.
  const origin=await env.ASSETS.fetch(new Request(request.url,{
   method:request.method,headers:{'Accept-Encoding':'identity'}
  }));
  if(origin.status!==200)return origin;
  const headers=new Headers(origin.headers);
  headers.set('Accept-Ranges','bytes');
  headers.set('Access-Control-Allow-Origin','*');
  headers.set('Access-Control-Expose-Headers','Accept-Ranges, Content-Range, Content-Length, ETag');
  const key=request.headers.get('If-Range');
  if(!input||(key&&(key.startsWith('W/')||![headers.get('etag'),headers.get('last-modified')].includes(key)))){
   return new Response(origin.body,{status:200,headers});
  }
  let size=Number(headers.get('content-length')),buf;
  if(!Number.isSafeInteger(size)||size<=0||headers.has('content-encoding')){
   buf=new Uint8Array(await origin.arrayBuffer());
   size=buf.length;
  }
  headers.delete('content-encoding');headers.delete('content-length');
  const interval=byteWindow(input,size);
  if(!interval){
   if(!buf)await origin.body?.cancel();
   headers.set('Content-Range','bytes */'+size);
   return new Response(null,{status:416,headers});
  }
  const [start,end]=interval;
  headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);
  if(buf)return new Response(buf.subarray(start,end+1),{status:206,headers});
  const {readable,writable}=new FixedLengthStream(end-start+1);
  void sendWindow(origin.body,writable,start,end);
  return new Response(readable,{status:206,headers});
 }
};
