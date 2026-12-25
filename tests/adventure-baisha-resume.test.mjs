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
 await nav.getByRole('button',{name:/^路口/}).click();
 const menu=nav.locator('div'),meter=map.locator('.bs-zoom-number');
 const before=await meter.textContent(),r=await menu.boundingBox();
 await page.mouse.move(r.x+20,r.y+33);await page.mouse.wheel(0,205);
 await page.waitForFunction(()=>document.querySelector('.bs-road-list>div').scrollTop>0);
 assert.equal(await meter.textContent(),before);
 await page.keyboard.press('End');await page.keyboard.press('Escape');
 assert.equal(await menu.isVisible(),false);
 await nav.getByRole('button',{name:/繼續挑戰/}).tap();
 await map.locator('[data-opponent=bud]').waitFor();
 assert.deepEqual(await page.evaluate(()=>[saved().hp,saved().turn,qa.state.chapter.battle]),[initial.hp,initial.turn,null]);
 await page.keyboard.press('Escape');
 await map.getByRole('heading',{name:'榕芽小徑'}).waitFor();
 assert.deepEqual(await page.evaluate(()=>[saved().hp,saved().turn,qa.state.chapter.battle]),[initial.hp,initial.turn,null]);
 const book=map.locator('.post-sheet');
 await map.getByRole('button',{name:'任務手冊'}).tap();
 assert.match(await book.locator('.post-next').innerText(),/繼續挑戰/);
 await book.getByRole('button',{name:'挑戰紀錄'}).tap();
 assert.equal(await book.locator('.post-score').count(),10);
 await page.keyboard.press('Escape');
 await book.locator('.post-next').waitFor();
 await map.getByRole('button',{name:'返回',exact:true}).tap();
 assert.equal(await book.count(),0);
 assert.deepEqual(await page.evaluate(()=>[saved().hp,saved().turn,qa.state.chapter.battle]),[initial.hp,initial.turn,null]);
 await map.getByRole('button',{name:'任務手冊'}).tap();
 await book.getByRole('button',{name:'繼續挑戰',exact:true}).tap();
 await map.locator('[data-opponent=bud]').waitFor();
 assert.deepEqual(await page.evaluate(()=>[saved().hp,saved().turn,qa.state.chapter.battle]),[initial.hp,initial.turn,null]);
});
