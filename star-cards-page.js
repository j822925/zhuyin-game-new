import {createApiClient} from './api-client.js?v=20261220-health1';
import {createStudentAuth} from './student-auth.js?v=20261220-health1';
import {createStarCollection} from './star-cards-ui.js?v=20261220-health1';
const $=id=>document.getElementById(id),client=createApiClient('https://zhuyin-api.j822925.workers.dev/api',{timeoutMs:15000});
let config,seat='',busy=false;
const auth=createStudentAuth({demo:false,getConfig:()=>config,post:d=>client.post(d)});
const collection=createStarCollection({root:$('star-collection'),request:async d=>{const out=await auth.request({...d,seat});if(out.error)throw Error(out.error);return out;}});
$('open').onclick=async()=>{if(busy)return;seat=$('seat').value;if(!seat){$('home-message').textContent='請先選擇座號。';return;}busy=true;$('open').disabled=true;$('seat').disabled=true;try{if(!await auth.ensure(seat))return;auth.setPrimary(seat);$('home-message').textContent=seat+' 號的收藏；更換座號請回遊戲按「換人登入」。';$('login-area').hidden=true;$('star-collection').hidden=false;await collection.load();}catch{$('home-message').textContent='登入失敗，請再試一次。';}finally{busy=false;$('open').disabled=false;$('seat').disabled=false;}};
$('seat').onchange=()=>{$('star-collection').hidden=true;if($('seat').value!==auth.currentSeat())auth.forgetAll();};
async function load(){
 $('open').disabled=true;$('seat').disabled=true;
 $('home-message').textContent='正在讀取…';
 try{
  const data=await client.get({api:'config'});
  if(!Array.isArray(data?.seats))throw Error('config');
  config=data;
  $('seat').replaceChildren(new Option('選擇學號',''),...data.seats.map(s=>new Option(s+' 號',s)));
  $('home-message').textContent='';$('open').disabled=false;$('seat').disabled=false;
  if(data.seats.includes(auth.currentSeat())){$('seat').value=auth.currentSeat();await $('open').onclick();}
 }catch{
  const retry=document.createElement('button');retry.type='button';retry.textContent='重新讀取';retry.onclick=load;
  $('home-message').replaceChildren('暫時讀不到學號。',retry);
 }
}
void load();
