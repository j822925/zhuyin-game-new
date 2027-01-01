import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {ADVENTURE_RELEASE_POLICY} from '../adventure-release-policy.js';

const root=path.resolve(import.meta.dirname,'..'),origin='http://localhost:31939';
let chromium;
try{({chromium}=createRequire(import.meta.url)('playwright'));}catch{}

test('a saved defense can cross the bridge, resume once, and return to its original field',{skip:!chromium},async t=>{
 const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}:{})});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,reducedMotion:'reduce'});
 const styles=ADVENTURE_RELEASE_POLICY.candidate.styles.map(s=>'<link rel="stylesheet" href="'+s+'">').join('');
 await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin||route.request().method()!=='GET')return route.abort();
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8>'+styles});
   const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
   if(!file.startsWith(root+path.sep))return route.abort();
   const type={'.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(file)];
   if(!type)return route.abort();
   try{return await route.fulfill({contentType:type,body:await readFile(file)});}catch{return route.fulfill({status:404});}
 });
 await page.goto(origin);
 const initial=await page.evaluate(async()=>{
   const [{createChapter},{freshState},{freshChapter,beginChallenge,QUESTS}]=await Promise.all([
     import('./adventure-chapter-ui.js'),import('./adventure-model.js'),import('./adventure-chapter-model.js')]);
   const state=freshState();
   const c=state.chapter={...freshChapter(),phase:'clear',stars:3,island:'baisha',
     quests:Object.fromEntries(QUESTS.map(q=>[q.id,q.id==='bud'?'active':'done']))};
   beginChallenge(state,c,'bud');
   Object.assign(c.battle,{heroHP:17,hp:73,turn:'defend'});
   c.island='xiyu';
   const {slotName,freshMail}=await import('./adventure-baisha-mail-run.js');
   window.ForestStudent={key:'offline-resume'};
   const chapter={...freshMail(),...c,bridgeReady:true,held:'bud',lamps:['fog','bud'],met:['bud'],mail:{stage:'sent',letters:3,partner:false}};
   localStorage.setItem(slotName(ForestStudent.key),JSON.stringify({chapter}));
   state.chapter=freshChapter();
   window.saved=()=>JSON.parse(localStorage.getItem(slotName(ForestStudent.key))).chapter.battle;
   const ui=createChapter({direct:true,state:()=>state,save:()=>true,available:()=>true,stop(){},paintHero(){},toast(){},returnToBridge(){},
     questionSource:()=>({current:()=>true,next:async()=>({mode:'single',label:'ㄅ',options:['ㄅ','ㄉ'],answer:'ㄅ'})}),
     presentation:{changeScene:fn=>fn()}});
   window.qa={ui,state};
   ui.enterBridge();ui.enterBridge();
   return c.battle;
 });
 const map=page.locator('#baisha-adventure[open]'),nav=map.locator('.bs-road-list');
 assert.equal(await nav.count(),0);
 const book=map.locator('.post-sheet');
 const checkBook=async()=>{
  await map.getByRole('button',{name:'任務手冊',exact:true}).tap();
  assert.match(await book.locator('.post-next').innerText(),/繼續挑戰/);
  assert.deepEqual(await book.locator('button').allTextContents(),['聽行程']);
  await book.getByRole('button',{name:'聽行程'}).tap();
  await map.getByRole('button',{name:'返回',exact:true}).tap();
  assert.equal(await book.count(),0);
 };
 await checkBook();
 const zoomOut=async()=>{
   const minus=map.getByRole('button',{name:'縮小地圖'});
   for(let i=0;i<6&&await minus.isEnabled();i++)await minus.click();
 };
 await zoomOut();
 const bud=map.getByRole('button',{name:'榕芽小徑',exact:true});
 await bud.click({timeout:4000});
 assert.ok(await map.getByRole('heading',{name:'月沙島'}).isVisible());
 await map.getByRole('heading',{name:'榕芽小徑'}).waitFor({timeout:14000});
 await zoomOut();
 const resume=async()=>{
   await map.getByRole('button',{name:'藤蔓螳螂'}).tap();
   await map.locator('[data-opponent=bud]').waitFor({timeout:12000});
   assert.deepEqual(await page.evaluate(()=>[saved().hp,saved().turn,qa.state.chapter.battle]),[initial.hp,initial.turn,null]);
 };
 await resume();
 await page.keyboard.press('Escape');
 await map.getByRole('heading',{name:'榕芽小徑'}).waitFor();
 await checkBook();
 assert.deepEqual(await page.evaluate(()=>[saved().hp,saved().turn,qa.state.chapter.battle]),[initial.hp,initial.turn,null]);
 await resume();
});
