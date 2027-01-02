import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {ADVENTURE_RELEASE_POLICY} from '../adventure-release-policy.js';

const root=path.resolve(import.meta.dirname,'..'),origin='http://localhost:31937',require=createRequire(import.meta.url);
let chromium;try{({chromium}=require('playwright'));}catch{}
async function openGame(t){
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:process.platform==='win32'?{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}:{})});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1915,height:862},hasTouch:true,reducedMotion:'reduce'});
 const styles=ADVENTURE_RELEASE_POLICY.candidate.styles.map(s=>'<link rel="stylesheet" href="'+s+'">').join('');
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.origin!==origin||route.request().method()!=='GET')return route.abort();
  if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">'+styles+'<main id="bridge"></main>'});
  const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!file.startsWith(root+path.sep))return route.abort();
  const types={'.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
  try{return await route.fulfill({body:await readFile(file),contentType:types[path.extname(file)]});}catch{return route.fulfill({status:404});}
 });
 await page.goto(origin);
 return page;
}
test('locked bridge, mouse/touch opening and actual full-bleed mission artwork survive resize and dialogue',{skip:!chromium},async t=>{
 const page=await openGame(t);
 await page.evaluate(async()=>{
  const [{createChapter},{freshState},{freshChapter},{mountBridgeEntry}]=await Promise.all([
   import('../adventure-chapter-ui.js'),import('../adventure-model.js'),import('../adventure-chapter-model.js'),import('../adventure-baisha-bridge-entry.js')]);
  const state=freshState();state.chapter=freshChapter();window.fixture={state,saves:0,hint:''};
  const {freshMail,slotName}=await import('./adventure-baisha-mail-run.js');
  window.ForestStudent={key:'offline-map-test'};
  const mail={...freshMail(),phase:'clear',bridgeReady:true,met:['bud'],mail:{stage:'sent',letters:3,partner:false},quests:{bud:'active'}};
  localStorage.setItem(slotName(ForestStudent.key),JSON.stringify({chapter:mail}));
  const ui=createChapter({state:()=>state,save(){fixture.saves++;return true;},stop(){},paintHero(){},toast:s=>fixture.hint=s,returnToBridge(){},available:()=>true});
  const {BRIDGE_END}=await import('./adventure-chapter-model.js');
  const scene={player:{x:0,y:0},area:'island',width:innerWidth,height:innerHeight,camera:{scale:1},toScreen:()=>({x:600,y:180})};
  const gate=mountBridgeEntry(document.querySelector('main'),()=>scene,()=>!ui.busy,ui.enterBridge);gate.position();
  if(!document.querySelector('.baisha-bridge-sign').hidden||gate.tap(BRIDGE_END))throw new Error('distant gate');
  scene.player={...BRIDGE_END};gate.position();
 });
 const gate=page.getByRole('button',{name:'前往月沙島'});await gate.click();
 assert.match(await page.evaluate(()=>fixture.hint),/十位守護者/);assert.equal(await page.evaluate(()=>fixture.saves),0);
 await page.evaluate(async()=>{
  const {ZONES}=await import('./data/adventure-zones.js');
  fixture.state.expedition.cards=Object.fromEntries(ZONES.map(z=>[z.id,{wins:1}]));
 });
 await gate.tap();
 const map=page.locator('#baisha-adventure[open][data-page=map]');
 assert.equal(await map.locator('.bs-road-list').count(),0);
 const zoomOut=async()=>{
   const minus=map.getByRole('button',{name:'縮小地圖'});
   for(let i=0;i<6&&await minus.isEnabled();i++)await minus.click();
 };
 await zoomOut();
 const bud=map.getByRole('button',{name:'榕芽小徑',exact:true});
 await bud.click({timeout:4000});
 assert.ok(await map.getByRole('heading',{name:'月沙島'}).isVisible());
 await map.getByRole('heading',{name:'榕芽小徑'}).waitFor({timeout:14000});
 const canvas=map.locator('.bs-world>canvas'),foe=map.getByRole('button',{name:'藤蔓螳螂'});
 for(const [width,height] of [[1915,862],[768,1024],[1024,768]]){
  await page.setViewportSize({width,height});await page.waitForFunction(([w,h])=>{
   const c=document.querySelector('.bs-world>canvas');if(!c||c.width!==w||c.height!==h)return false;
   const ctx=c.getContext('2d');return [1,w-2].every(x=>[1,h-2].every(y=>ctx.getImageData(x,y,1,1).data[3]===255));
  },[width,height]);
  assert.deepEqual(await canvas.boundingBox(),{x:0,y:0,width,height});
 }
 await zoomOut();await foe.tap();await page.locator('#baisha-adventure[open] .post-talk').waitFor();
 assert.deepEqual(await page.locator('#baisha-adventure').boundingBox(),{x:0,y:0,width:1024,height:768});
 await page.getByRole('button',{name:'下一句 →'}).click();
 await page.getByRole('button',{name:'翻好友卡'}).click();
 assert.equal(await page.locator('.letter-deck .letter-lamp').count(),10);
 await page.locator('.letter-deck button').first().click();
 assert.equal(await page.locator('#baisha-adventure').getByRole('button',{name:/去找|前往|帶我|換燈|換上/}).count(),0);
 assert.deepEqual(await page.evaluate(()=>fixture.state.chapter.quests),{});
 assert.equal(await page.evaluate(()=>fixture.saves),0);
});

test('handbook is local in island and shop rooms, the empress never starts a crossing by switching lamps',{skip:!chromium},async t=>{
 const page=await openGame(t);
 await page.setViewportSize({width:844,height:390});
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 await page.evaluate(async()=>{
  const [{createChapter},{freshState},{slotName,freshMail}]=await Promise.all([
    import('./adventure-chapter-ui.js'),import('./adventure-model.js'),import('./adventure-baisha-mail-run.js')]);
  window.ForestStudent={key:'offline-empress'};
  const state=freshState(),key=slotName(ForestStudent.key);
  const chapter={...freshMail(),phase:'star',lamps:['fog'],held:null,films:[0,1],mail:{stage:'sent',letters:3,partner:false}};
  localStorage.setItem(key,JSON.stringify({chapter}));
  window.saved=()=>JSON.parse(localStorage.getItem(key)).chapter;
  const {bridgeFoot}=await import('./adventure-baisha-bridge-guard.js');
  window.cross=()=>ui.step({...bridgeFoot,y:bridgeFoot.y+13},{...bridgeFoot});
  window.ui=createChapter({direct:true,state:()=>state,save(){throw new Error('base save');},stop(){},paintHero(){},toast(){},returnToBridge(){},available:()=>true});
  const panel=document.createElement('aside');panel.id='adventure-test-release';
  panel.innerHTML='<button>回正式版</button>';document.body.append(panel);
  const dock=document.createElement('nav');dock.className='world-actions';
  dock.innerHTML='<button id="island-bag-open">背包</button>';document.body.append(dock);
  ui.restore();
 });
 const book=page.locator('#baisha-adventure[open]');
 const checkBook=async host=>{
   await host.getByRole('button',{name:'任務手冊',exact:true}).tap({timeout:4000});
   assert.match(await book.locator('.post-next').innerText(),/星門長橋/);
   assert.deepEqual(await book.locator('button').allTextContents(),['返回','聽行程']);
   await book.getByRole('button',{name:'聽行程'}).click();
   await book.getByRole('button',{name:'返回'}).click();
   assert.equal(await host.isVisible(),true);
 };
 assert.equal(await page.locator('#adventure-test-release .post-journal').count(),0);
 assert.equal(await page.locator('#bs-post-start + #island-bag-open').count(),1);
 await checkBook(page.locator('.world-actions'));
 for(const [id,view] of [['island-shop','room'],['expedition','community'],['expedition','field']]){
   await page.evaluate(([id,view])=>{
    const field=document.getElementById(id)||document.createElement('dialog');field.id=id;
    field.dataset.stage=view;field.dataset.view=view;field.replaceChildren();
    field.style.cssText='width:100vw;height:100vh;max-width:100vw;max-height:100vh;position:fixed;inset:0;padding:0;';
    document.body.append(field);field.showModal();
   },[id,view]);
   await checkBook(page.locator('#'+id));
   if(view!=='field')await page.evaluate(id=>document.getElementById(id).close(),id);
 }
 const initial=await page.evaluate(()=>saved());
 await page.evaluate(()=>ui.visit('bridge'));
 await book.getByRole('button',{name:'換上晨星燈'}).click({timeout:3500});
 assert.equal(await book.count(),0);
 assert.equal(await page.locator('#expedition[open]').count(),1);
 assert.deepEqual(await page.evaluate(()=>saved()),{...initial,held:'fog'});
 await page.evaluate(()=>ui.visit('bridge'));
 assert.match(await book.locator('.post-words').innerText(),/晨星燈.*金色.*星星.*妖怪.*毒霧/);
 assert.equal(await book.getByRole('button',{name:/換上|換回/}).count(),0);
 await book.getByRole('button',{name:'知道了'}).click();
 assert.deepEqual(await page.evaluate(()=>saved()),{...initial,held:'fog'});
 await page.evaluate(()=>{document.querySelector('#expedition').close();cross();});
 assert.match(await book.locator('h2').innerText(),/鹿王擋住了橋頭/);
 assert.deepEqual(await page.evaluate(()=>saved().films),[0,1]);
 await book.locator('video[aria-label="霧裡的第二座橋"]').waitFor({timeout:6000});
 assert.deepEqual(await page.evaluate(()=>saved().films),[0,1,2]);
 assert.deepEqual(errors,[]);
});

test('losing with a different lamp offers clues, never a remote lamp exchange', {skip:!chromium},async t=>{
 const page=await openGame(t);
 await page.evaluate(async()=>{
  const [{createChapter},{freshState},{slotName,freshMail}]=await Promise.all([
   import('./adventure-chapter-ui.js'),import('./adventure-model.js'),import('./adventure-baisha-mail-run.js')]);
  window.ForestStudent={key:'offline-report'};
  const key=slotName(ForestStudent.key),state=freshState();
  const snapshot={level:1,hp:5,xp:0,energy:72,stars:0,stats:{hp:20,attack:10,defense:10}};
  const chapter={...freshMail(),phase:'clear',bridgeReady:true,island:'baisha',lamps:['fog','bud'],held:'fog',met:['bud'],
   quests:{bud:'active'},mail:{stage:'sent',letters:3,partner:false},report:{id:'bud',won:false,wrong:true,roundId:'qa',snapshot}};
  localStorage.setItem(key,JSON.stringify({chapter}));
  window.lamp=()=>JSON.parse(localStorage.getItem(key)).chapter.held;
  const ui=createChapter({direct:true,state:()=>state,save(){throw new Error('base save');},stop(){},paintHero(){},toast(){},returnToBridge(){},available:()=>true});
  ui.restore();
 });
 const modal=page.locator('#baisha-adventure[open]');
 await modal.getByRole('button',{name:'繼續',exact:true}).click({timeout:3500});
 assert.equal(await modal.getByRole('button',{name:/換燈|換星燈|換上|這盞燈/}).count(),0);
 await modal.getByRole('button',{name:'任務手冊'}).click({timeout:3500});
 assert.match(await modal.locator('.post-next').innerText(),/花冠之主.*換燈/);
 await modal.getByRole('button',{name:'返回'}).click();
 assert.equal(await modal.getByRole('button',{name:'星燈',exact:true}).count(),0);
 assert.equal(await page.evaluate(()=>lamp()),'fog');
});

test('summoned opponents fall one by one, only actual party members attack, then the stag and one reward receipt',{skip:!chromium},async t=>{
 const page=await openGame(t);
 page.setDefaultTimeout(10000);
 await page.setViewportSize({width:1024,height:768});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.evaluate(async()=>{
  const [{createChapter},{freshState},{slotName,freshMail},{createBattlePresentation}]=await Promise.all([
   import('./adventure-chapter-ui.js'),import('./adventure-model.js'),import('./adventure-baisha-mail-run.js'),import('./adventure-battle-presentation.js')]);
  const state=freshState(),key=slotName('offline-wave');
  window.ForestStudent={key:'offline-wave'};
  Object.assign(state.expedition,{level:30,hp:214,xp:0});
  window.base=state;
  const chapter={...freshMail(),phase:'star',stars:3,bridgeReady:true,island:'baisha',held:'fog',lamps:['fog'],mail:{stage:'sent',letters:3,partner:false}};
  localStorage.setItem(key,JSON.stringify({chapter,stars:0}));
  window.data=()=>JSON.parse(localStorage.getItem(key));
  const ui=createChapter({direct:true,state:()=>state,party:{members:['bud','sand']},
   questionSource:()=>({current:()=>true,next:async()=>({mode:'single',prompt:'選出注音',audio:'test.wav',choices:['ㄅ','ㄆ','ㄇ','ㄈ'],answer:'ㄅ'})}),
   save(){throw Error('cloud write');},stop(){},paintHero(){},toast(){},returnToBridge(){},available:()=>true,presentation:createBattlePresentation()});
  ui.restore();
 });
 const game=page.locator('#baisha-adventure[open]');
 const out=async()=>{
  const minus=game.getByRole('button',{name:'縮小地圖'});
  for(let i=0;i<6&&await minus.isEnabled();i++)await minus.click();
 };
 await out();await game.getByRole('button',{name:'星鹿霧原',exact:true}).click();
 await game.getByRole('heading',{name:'星鹿霧原'}).waitFor({timeout:15000});
 await out();await game.getByRole('button',{name:'霧森鹿王',exact:true}).click();
 await game.getByRole('button',{name:'下一句 →'}).click();
 await game.getByRole('button',{name:'開始封印'}).click();
 const ready=game.locator('[data-wave]:not([data-summoning],[data-appearing]) article:not([inert]) .study-keys');
 await ready.waitFor();
 assert.equal(await game.locator('.bs-wave-mob').count(),3);
 assert.equal(await game.locator('.party-fighter').count(),2);
 for(const [width,height] of [[1024,768],[844,390],[390,844]]){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const rects=await game.locator('.bs-wave-mob,.party-fighter,.bs-fighter').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
  const panel=await game.locator('article').evaluate(el=>el.getBoundingClientRect().toJSON());
  for(const r of rects){
    assert.ok(r.width>0&&r.height>0&&r.left>=-1&&r.right<=width+1&&r.bottom<=height+1&&r.top>=0,JSON.stringify(r));
    assert.ok(r.right<=panel.left+1||r.left>=panel.right-1||r.bottom<=panel.top+1,JSON.stringify({r,panel}));
  }
 }
 await page.setViewportSize({width:1024,height:768});
 const input=game.locator('article:not([inert]) .study-keys button').first();
 const play=async()=>{
 for(let i=0;i<45;i++){
  if(await page.evaluate(()=>!!data().chapter.report))break;
  await input.click();
  await page.waitForFunction(()=>document.querySelector('#baisha-adventure article[inert]')||data().chapter.report);
  await page.waitForFunction(()=>!document.querySelector('#baisha-adventure article[inert]')||data().chapter.report);
 }
 };
 await play();
 const report=page.locator('.spar-report[open]');
 await report.waitFor();
 assert.match(await report.innerText(),/封印成功/);
 assert.match(await report.innerText(),/星幣 \+100/);
 assert.match(await report.innerText(),/經驗 \+500/);
 assert.deepEqual(await page.evaluate(()=>[data().chapter.bonusXP,data().stars]),[680,115]);
 const next=async()=>{
  const level=report.getByRole('button',{name:/看升級/});
  if(await level.isVisible())await level.click();
  await report.getByRole('button',{name:'繼續 →'}).click();
 };
 const act=name=>game.getByRole('button',{name,exact:true}).click();
 await next();
 for(const name of ['略過動畫','下一句 →','下一句 →','等阿橘過橋','略過動畫'])await act(name);
 await out();await act('再戰霧森鹿王');
 await act('開始再戰');await ready.waitFor();await play();
 await report.waitFor();
 assert.match(await report.innerText(),/再戰成功/);
 assert.match(await report.innerText(),/星幣 \+50/);
 assert.match(await report.innerText(),/經驗 \+250/);
 await next();
 await game.getByRole('heading',{name:'星鹿霧原'}).waitFor();
 assert.deepEqual(await page.evaluate(()=>[data().chapter.bonusXP,data().stars,data().chapter.bossWins.fog,data().chapter.pending]),[1110,180,2,null]);
 assert.deepEqual(errors,[]);
 assert.deepEqual(await page.evaluate(()=>[base.expedition.level,base.expedition.xp]),[30,0]);
});

test('the stag blocks the near end before film 3, and only a correct choice unlocks a walk to the far shore',{skip:!chromium},async t=>{
 const page=await openGame(t);
 page.setDefaultTimeout(6500);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const start=async()=>page.evaluate(async()=>{
  const [{createChapter},{freshState},{slotName,freshMail},{islandMapPoint},{BRIDGE_END}]=await Promise.all([
   import('./adventure-chapter-ui.js'),import('./adventure-model.js'),import('./adventure-baisha-mail-run.js'),import('./data/island-map-space.js'),import('./adventure-chapter-model.js')]);
  const state=freshState(),key=slotName('offline-bridge');
  window.ForestStudent={key:'offline-bridge'};
  const chapter={...freshMail(),phase:'star',held:'fog',lamps:['fog'],mail:{stage:'sent',letters:3,partner:false}};
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({chapter,stars:0}));
  window.saved=()=>JSON.parse(localStorage.getItem(key)).chapter;
  const canvas=document.createElement('canvas');
  canvas.width=innerWidth;canvas.height=innerHeight;canvas.style='position:fixed;inset:0';
  document.body.append(canvas);
  const player=islandMapPoint(1185,160),view={player,canvas,camera:{scale:.78},toScreen:(x,y)=>({x:innerWidth*.42+(x-player.x)*.78,y:innerHeight*.6+(y-player.y)*.78})};
  const art=new Image();art.src='assets/exploration/island-xiyu-open-v5.webp';await art.decode();
  const ctx=canvas.getContext('2d'),origin=view.toScreen(0,0),size=islandMapPoint(1536,1024);
  ctx.drawImage(art,origin.x,origin.y,size.x*.78,size.y*.78);
  const ui=createChapter({direct:true,state:()=>state,islandScene:()=>view,
   save(){throw Error('cloud write');},stop(){},paintHero(){},toast(){},returnToBridge(){},available:()=>true});
  ui.restore();
  window.step=()=>{const before={...player};player.y-=7;ui.step(before,player);return before.y===player.y;};
  window.cross=()=>ui.step({x:BRIDGE_END.x-68,y:BRIDGE_END.y+15},{...BRIDGE_END});
 });
 await page.setViewportSize({width:960,height:620});
 await start();
 const game=page.locator('#baisha-adventure[open]');
 const click=label=>game.getByRole('button',{name:label,exact:true}).click();
 const stag=game.locator('.post-bridge-stag[data-ready]');
 assert.equal(await page.evaluate(()=>step()),true);
 await stag.waitFor();
 assert.equal(await stag.evaluate(e=>e.naturalWidth>0),true);
 assert.equal(await game.locator('video').count(),0);
 assert.equal(await page.evaluate(()=>saved().films.includes(2)),false);
 await game.locator('video[aria-label="霧裡的第二座橋"]').waitFor();
 await click('略過動畫');
 const choose=async()=>{
  await click('下一句 →');await click('下一句 →');await click('看明信片');
 };
 await choose();
 await game.locator('[data-choice=old]').click();
 await stag.waitFor();
 assert.match(await game.innerText(),/不讓你過去/);
 assert.deepEqual(await page.evaluate(()=>[saved().bridgeReady,saved().island,saved().stars]),[false,'xiyu',0]);
 await click('稍後再來');
 await page.reload();await start();
 assert.equal(await page.evaluate(()=>step()),true);
 await stag.waitFor();
 await choose();
 await game.locator('[data-choice=old]').click();
 await click('再選一次');
 await game.locator('[data-choice=new]').click();
 await game.waitFor({state:'hidden'});
 assert.deepEqual(await page.evaluate(()=>[saved().bridgeReady,saved().island,saved().stars,saved().films]),[true,'xiyu',3,[2]]);
 assert.equal(await page.evaluate(()=>step()),false);
 await page.evaluate(()=>cross());
 await game.getByRole('heading',{name:'月沙島'}).waitFor();
 assert.equal(await page.evaluate(()=>saved().island),'baisha');
 assert.deepEqual(errors,[]);
});

test('tower and bridge signs remain separate at walking zoom and never start a remote crossing',{skip:!chromium},async t=>{
 const page=await openGame(t);
 await page.addStyleTag({url:'./adventure-candidate-baisha-v1-mail.css'});
 await page.evaluate(async()=>{
  const {mountBridgeEntry}=await import('./adventure-baisha-bridge-entry.js');
  const {islandMapPoint:pt}=await import('./data/island-map-space.js');
  const stage=document.querySelector('main');stage.id='map-stage';
  const s={area:'island',player:pt(1185,157),camera:{scale:.55},
   toScreen(x,y){return {x:s.width/2+(x-s.player.x)*s.camera.scale,y:s.height/2+(y-s.player.y)*s.camera.scale};}};
  window.log=[];
  const entry=mountBridgeEntry(stage,()=>s,()=>true,()=>log.push('far'));
  entry.directions({visit:()=>log.push('queen'),cross:p=>log.push(p.x===pt(1220,127).x?'first span':p.x===pt(1185,157).x?'shore':'unexpected')});
  window.layout=scale=>{s.width=innerWidth;s.height=innerHeight;s.camera.scale=scale;entry.position();};
  window.taps=()=>{entry.tap(pt(1175,149));entry.tap(pt(1185,157));};
  window.backToShore=()=>{s.player=pt(1220,127);entry.position();entry.tap(pt(1185,157));return log.at(-1);};
 });
 for(const [width,height,scale] of [[320,568,.55],[390,844,.55],[844,390,.66],[1024,768,.8]]){
  await page.setViewportSize({width,height});await page.evaluate(n=>layout(n),scale);
  const left=page.getByRole('button',{name:'找星翼女帝'}),right=page.getByRole('button',{name:'過橋',exact:true});
  const [a,b]=await Promise.all([left.boundingBox(),right.boundingBox()]);
  assert.ok(a.x>=0&&a.x+a.width+6<=b.x&&b.x+b.width<=width&&a.height>=44&&b.height>=44,JSON.stringify({a,b}));
  await left.tap();await right.tap();
 }
 await page.evaluate(()=>taps());
 assert.deepEqual(await page.evaluate(()=>window.log),Array(5).fill(['queen','first span']).flat());
 await page.evaluate(()=>layout(.15));
 assert.equal(await page.locator('.bs-crossing:visible').count(),0);
 assert.equal(await page.evaluate(()=>backToShore()),'shore');
});

async function journalFixture(page,{teacher=true,stage='new',baisha=false}={}){
 await page.evaluate(async({teacher,stage,baisha})=>{
  const [{createChapter},{freshState},{slotName,freshMail},{startAdventureRelease},{ADVENTURE_RELEASE_POLICY}]=await Promise.all([
   import('./adventure-chapter-ui.js'),import('./adventure-model.js'),import('./adventure-baisha-mail-run.js'),
   import('./adventure-release.js'),import('./adventure-release-policy.js')]);
  document.body.className='immersive island-profile-ready adventure-polished on-painted-island island-wayfinding';
  document.body.innerHTML='<main class="app-shell"><div class="world-card"><div class="map-stage" id="map-stage"></div>'+
   '<div class="island-map-dock"><button class="joystick"></button><nav class="island-zoom-controls"><button>−</button><button>全島</button><button>◎</button><button>＋</button></nav>'+
   '<div class="world-actions"><button class="adventure-control" id="island-bag-open" data-ui-icon="🎒" data-ui-label="背包">背包</button>'+
   '<button class="adventure-control" id="trail-open" data-ui-icon="🗺️" data-ui-label="地圖">地圖</button><button class="adventure-control" id="guardian-cards-open" data-ui-icon="🃏" data-ui-label="好友卡">好友卡</button></div></div></div></main>';
  const html=await(await fetch('/adventure-preview.html')).text();
  const shell=new DOMParser().parseFromString(html,'text/html');
  document.head.append(shell.querySelector('style'));
  await Promise.all([...shell.querySelectorAll('link[rel=stylesheet]'),Object.assign(document.createElement('link'),{rel:'stylesheet',href:'./adventure-island-wayfinding.css'})].map(l=>new Promise((done,fail)=>{
   const node=document.createElement('link');node.rel='stylesheet';node.onload=done;node.onerror=()=>fail(Error(l.href));node.href=l.href;document.head.append(node);
  })));
  const student=window.ForestStudent={key:'mock-journal',classId:'fixture',seat:'000000',trialGrant:'baisha-v1:direct'};
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('fixture:000000'));
  const policy={...ADVENTURE_RELEASE_POLICY,screeningAudience:teacher?[Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')]:[]};
  const state=freshState(),key=slotName(student.key),chapter=freshMail();
  chapter.letterIntro=true;chapter.mail.stage=stage;
  chapter.keeps.earned=true;
  if(baisha)Object.assign(chapter,{island:'baisha',phase:'clear',bridgeReady:true,lamps:['fog'],held:'fog',films:[0,1,2],quests:{bud:'active'}});
  localStorage.setItem(key,JSON.stringify({chapter}));
  localStorage.setItem('other-slot','unchanged');
  window.saved=()=>JSON.parse(localStorage.getItem(key)).chapter;
  const release=await startAdventureRelease({student,policy,loadStable(){throw Error('unexpected fallback');},loadCandidate(){
   window.ui=createChapter({state:()=>state,direct:student.chapterShortcut,available:()=>true,save(){throw Error('base save');},toast(){},stop(){},paintHero(){},returnToBridge(){}});
   ui.restore();
  }});
  if(release!=='candidate'||teacher!==student.teacherScreening)throw Error('trial gate changed');
  await new Promise(resolve=>{const css=document.querySelector('#bs-post-style');if(css.sheet)resolve();else css.addEventListener('load',resolve,{once:true})});
 },{teacher,stage,baisha});
}

test('accepting the search reveals a single book next to the bag, restarting is teacher-confirmed and local',{skip:!chromium},async t=>{
 const page=await openGame(t);page.setDefaultTimeout(6500);
 await journalFixture(page);
 const modal=page.locator('#baisha-adventure[open]'),journal=page.locator('#bs-post-start'),panel=page.locator('#adventure-test-release');
 const act=label=>modal.getByRole('button',{name:label,exact:true}).click();
 assert.equal(await journal.count(),0);
 assert.equal(await panel.getByText('任務手冊').count(),0);
 for(const decision of ['等等再來','一起找信']){
  await page.evaluate(()=>ui.visitMail('home'));await act('下一句 →');
  assert.equal(await journal.count(),0);await act(decision);
 }
 assert.equal(await page.evaluate(()=>saved().mail.stage),'search');
 for(const [width,height] of [[1024,768],[844,390],[390,844],[320,568],[500,792]]){
  await page.setViewportSize({width,height});
  const [book,bag,zoom]=await Promise.all([journal,page.locator('#island-bag-open'),page.locator('.island-zoom-controls')].map(x=>x.boundingBox()));
  assert.ok(book.width>=44&&book.height>=44&&book.x>=0&&book.y+book.height<=height+1&&bag.x+bag.width<=width+1);
  assert.ok(Math.abs(book.y-bag.y)<2&&book.x+book.width<=bag.x+1&&book.x>width/2-102,JSON.stringify({book,bag,width}));
  assert.ok(zoom.x+zoom.width<=book.x+1||zoom.y+zoom.height<=book.y+1,JSON.stringify({book,bag,zoom,width}));
  await journal.tap();assert.match(await modal.locator('.post-next').innerText(),/遺失的兩封信/);
  await act('返回');
 }
 const restart=panel.getByRole('button',{name:'重置白沙線'});
 const before=await page.evaluate(()=>saved());
 await restart.click();await act('保留進度');
 assert.deepEqual(await page.evaluate(()=>saved()),before);
 await restart.click();await act('確定重置白沙線');
 assert.equal(await journal.count(),0);
 assert.deepEqual(await page.evaluate(()=>[saved().mail.stage,saved().letterIntro,saved().keeps.earned,localStorage.getItem('other-slot')]),['new',false,true,'unchanged']);
});
test('existing quest reload, Baisha map cancel, real reset and no rehearsal controls for other players',{skip:!chromium},async t=>{
 const page=await openGame(t);page.setDefaultTimeout(7000);
 for(const teacher of [false,true]){
  await page.reload();await page.setViewportSize({width:390,height:844});
  await journalFixture(page,{teacher,stage:'sent',baisha:true});
  const modal=page.locator('#baisha-adventure[open]'),act=label=>modal.getByRole('button',{name:label,exact:true}).click();
  assert.equal(await page.locator('#bs-post-start + #island-bag-open').count(),1);
  await act('任務手冊');await act('返回');
  const before=await page.evaluate(()=>saved());
  assert.equal(await modal.getByRole('button',{name:'重置白沙線'}).count(),Number(teacher));
  assert.equal(await page.locator('#adventure-test-release button').count(),teacher?2:1);
  if(!teacher)continue;
  await act('重置白沙線');await page.keyboard.press('Escape');
  assert.equal(await modal.getAttribute('data-page'),'map');
  assert.deepEqual(await page.evaluate(()=>saved()),before);
  await act('重置白沙線');await act('確定重置白沙線');
  assert.deepEqual(await page.evaluate(()=>[saved().island,saved().held,saved().films,saved().mail.stage]),['xiyu',null,[],'new']);
  assert.equal(await modal.count(),0);assert.equal(await page.locator('#bs-post-start').count(),0);
 }
});
test('seedling portrait follows the current line in both directions and smiles again for the new leaves',{skip:!chromium},async t=>{
 const page=await openGame(t);page.setDefaultTimeout(5000);
 await page.evaluate(async()=>{
  const [{sceneCopy,mountPostStyle},{postScenes}]=await Promise.all([import('./adventure-baisha-post-view.js'),import('./data/baisha-mail-story.js')]);
  mountPostStyle();const host=document.querySelector('main');
  const show=lines=>{host.replaceChildren();sceneCopy(host,lines,[],{picture:'assets/baisha-battles-v1/bud.webp'});};
  window.afterLeaves=()=>show(postScenes.bud.after);show(postScenes.bud.start);
 });
 const src=()=>page.locator('.vn-cast img').evaluate(async img=>{await img.decode();return img.getAttribute('src');});
 assert.equal(await src(),'assets/dialogue/seedling.webp');
 await page.getByText('下一句 →').click();
 assert.match(await page.locator('.post-words').innerText(),/長不出來/);
 assert.equal(await src(),'assets/dialogue/seedling-worried.webp');
 await page.getByText('上一句').click();assert.equal(await src(),'assets/dialogue/seedling.webp');
 await page.evaluate(()=>afterLeaves());assert.equal(await src(),'assets/dialogue/seedling.webp');
});
