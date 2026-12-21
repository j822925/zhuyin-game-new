// Fetch the small entrance modules in parallel on supporting browsers, then
// attach them in a fixed order so controls never jump under the guide.
const entrances=[
 './forest-home-entry.js?v=20261220-health1',
 './child-navigation.js?v=20261220-health1',
 './reading-entry.js?v=20261220-health1',
 './tone-entry.js?v=20261220-health1',
 './teacher-hub.js?v=20261220-health1',
 './annual-challenge-entry.js?v=20261220-health1',
 './arithmetic-entry.js?v=20261220-health1',
 './hanzi-entry.js?v=20261220-health1',
 './helper-entry.js?v=20261201-fragments1'
];
function offerRetry(message){
 const root=document.getElementById('home')||document.getElementById('app');
 if(!root)return;
 let button=document.getElementById('plaza-reload');
 if(!button){
  button=document.createElement('button');button.id='plaza-reload';button.type='button';
  button.onclick=()=>location.reload();root.prepend(button);
 }
 button.textContent=message+'　重新讀取 ↻';
}
// One stalled download must not keep all the following lessons out of reach.
// Imports cannot be aborted. Keep their original promises so late arrivals
// mount just once and can dismiss the reload notice without a refresh.
export async function attachEntrances(files,load,finish,notify,firstWait=4000,nextWait=250){
 let pending=0,failed=false,attached=false;
 const report=()=>{if(attached)notify(failed||pending>0);};
 async function step(start){
  const wait=pending?nextWait:firstWait;
  pending++;
  let timer;
  const task=Promise.resolve().then(start).catch(()=>{failed=true;}).then(()=>{pending--;report();});
  try{await Promise.race([task,new Promise(resolve=>{timer=setTimeout(resolve,wait);})]);}
  finally{clearTimeout(timer);}
 }
 for(const file of files)await step(()=>load(file));
 await step(finish);
 attached=true;report();
}
async function openPlaza(){
 if(location.hostname==='j822925.github.io'&&!window.schoolTeacherPreview&&new URLSearchParams(location.search).has('demo')){
  const url=new URL(location.href);url.searchParams.delete('demo');history.replaceState(null,'',url.href);
 }
 const slow=setTimeout(()=>offerRetry('連線較慢'),15000);
 try{
  const main=import('./app.js?v=20261221-entry1');
  void import('./preparation.js?v=20261220-health1').then(m=>m.bootPreparation()).catch(()=>{});
  if(document.createElement('link').relList?.supports?.('modulepreload')){
   for(const file of entrances){
    const link=document.createElement('link');link.rel='modulepreload';
    link.href=new URL(file,import.meta.url).href;document.head.append(link);
   }
  }
  await main;
  await attachEntrances(entrances,file=>import(file),()=>import('./island-names.js?v=20261023-exam1'),incomplete=>{
   if(incomplete)offerRetry('部分入口尚未載入');
   else document.getElementById('plaza-reload')?.remove();
   const challenge=document.getElementById('island-challenge');
   const tools=document.getElementById('helper-home-entry');
   if(challenge&&tools&&tools.parentElement!==challenge)challenge.append(tools);
   const home=document.getElementById('home');
   if(home&&!home.hasAttribute('data-plaza-ready'))home.setAttribute('data-plaza-ready','');
  });
 }catch{offerRetry('連線暫時不穩');}
 finally{clearTimeout(slow);}
}
if(typeof document!=='undefined')void openPlaza();
