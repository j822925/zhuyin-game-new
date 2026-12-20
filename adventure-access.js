// No periodic polling and no student data in this public class setting.
import {withDeadline} from './game-requests.js?v=20261220-health1';
export function createForestAccess({classId='main',fetchImpl=globalThis.fetch,endpoint='https://zhuyin-api.j822925.workers.dev/api',onBlocked=()=>{},timeoutMs=12000}={}){
 let pending=null;
 return {check(){
  if(pending)return pending;
  pending=withDeadline(async signal=>{
   const url=new URL(endpoint);url.searchParams.set('api','forest-access');url.searchParams.set('class',classId);
   const response=await fetchImpl(url,{cache:'no-store',credentials:'omit',signal});
   if(!response.ok)throw Error();const data=await response.json();if(typeof data?.enabled!=='boolean')throw Error();
   return data.enabled;
  },timeoutMs).then(enabled=>{
   if(!enabled)onBlocked('closed');
   return enabled;
  },()=>{onBlocked('offline');return false;}).finally(()=>{pending=null;});
  return pending;
 }};
}
