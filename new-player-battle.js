// Constructed after the profile check and before the trial's private storage
// takes over. Give the island a question reader, never the live session.
export function guideBattleReader({current,session,endpoint,fetchImpl=globalThis.fetch.bind(globalThis)}){
 const scopes={
  config:{path:'api?api=config&class=main',pick:({symbols,compounds,spellingApproved})=>({symbols,compounds,spellingApproved})},
  'hanzi/bootstrap':{path:'hanzi/bootstrap',pick:({catalog,scope,writingReadyItemIds})=>({catalog,scope,writingReadyItemIds})},
  'arithmetic/island-scope':{path:'arithmetic/island-scope',pick:({rules})=>({rules})}
 };
 const signedOut='登入已過期，請回學習廣場重新登入。';
 const unavailable='題目暫時沒讀到，請再試一次。';
 return async function read(route,signal){
  if(!current())throw Error(signedOut);
  signal?.throwIfAborted?.();
  // The normal mixer skips missing pools. No class names or weekly
  // editions (which can create a new edition) in the private trial.
  if(route==='hanzi/copy/bootstrap')return {nameReady:false};
  if(route==='hanzi/weekly-set')return {cards:[]};
  if(typeof route!=='string'||!Object.hasOwn(scopes,route))throw Error('這個項目沒有開放試玩。');
  const scope=scopes[route],url=new URL('/'+scope.path,endpoint);
  const options={cache:'no-store',credentials:'omit',redirect:'error',signal};
  if(route!=='config'){
   const user=session();
   if(!user||!current())throw Error(signedOut);
   options.method='POST';
   options.headers={Authorization:'Bearer '+user.token,'Content-Type':'application/json'};
   options.body=JSON.stringify({classId:'main'});
  }
  let response,data;
  try{
   response=await fetchImpl(url.href,options);
   if(response.ok)data=await response.json();
  }catch(e){
   if(signal?.aborted)throw e;
   throw Error(unavailable);
  }
  if(!current()||response.status===401||data?.error==='authentication_required')throw Error(signedOut);
  signal?.throwIfAborted?.();
  if(response.status===403)return {};
  if(!response.ok||!data||data.error)throw Error(unavailable);
  return scope.pick(data);
 };
}
