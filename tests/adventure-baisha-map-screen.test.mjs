import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {ADVENTURE_RELEASE_POLICY} from '../adventure-release-policy.js';

const root=path.resolve(import.meta.dirname,'..'),origin='http://localhost:31937',require=createRequire(import.meta.url);
let chromium;try{({chromium}=require('playwright'));}catch{}
async function openGame(t){
 const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}:{})});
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
  const [{createChapter},{freshState},{slotName,freshMail},{BRIDGE_END}]=await Promise.all([
    import('./adventure-chapter-ui.js'),import('./adventure-model.js'),import('./adventure-baisha-mail-run.js'),import('./adventure-chapter-model.js')]);
  window.ForestStudent={key:'offline-empress'};
  const state=freshState(),key=slotName(ForestStudent.key);
  const chapter={...freshMail(),phase:'star',lamps:['fog'],held:null,films:[0,1],mail:{stage:'sent',letters:3,partner:false}};
  localStorage.setItem(key,JSON.stringify({chapter}));
  window.saved=()=>JSON.parse(localStorage.getItem(key)).chapter;
  window.cross=()=>ui.step({x:BRIDGE_END.x-80,y:BRIDGE_END.y},BRIDGE_END);
  window.ui=createChapter({direct:true,state:()=>state,save(){throw new Error('base save');},stop(){},paintHero(){},toast(){},returnToBridge(){},available:()=>true});
  const panel=document.createElement('aside');panel.id='adventure-test-release';
  panel.innerHTML='<button>任務手冊</button><button>回正式版</button>';document.body.append(panel);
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
 await checkBook(page.locator('#adventure-test-release'));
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
 assert.match(await book.locator('h2').innerText(),/第二座橋/);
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
