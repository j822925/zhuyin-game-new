import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {ADVENTURE_RELEASE_POLICY} from '../adventure-release-policy.js';

const root=path.resolve(import.meta.dirname,'..'),origin='http://localhost:31937',require=createRequire(import.meta.url);
let chromium;try{({chromium}=require('playwright'));}catch{}
test('locked bridge, mouse/touch opening and actual full-bleed mission artwork survive resize and dialogue',{skip:!chromium},async t=>{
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
 await page.evaluate(async()=>{
  const [{createChapter},{freshState},{freshChapter},{mountBridgeEntry}]=await Promise.all([
   import('../adventure-chapter-ui.js'),import('../adventure-model.js'),import('../adventure-chapter-model.js'),import('../adventure-baisha-bridge-entry.js')]);
  const state=freshState();state.chapter=freshChapter();window.fixture={state,saves:0,hint:''};
  const {freshMail,slotName}=await import('./adventure-baisha-mail-run.js');
  window.ForestStudent={key:'offline-map-test'};
  const mail={...freshMail(),phase:'clear',bridgeReady:true,met:['bud'],mail:{stage:'sent',letters:3,partner:false},quests:{bud:'active'}};
  localStorage.setItem(slotName(ForestStudent.key),JSON.stringify({chapter:mail}));
  const ui=createChapter({state:()=>state,save(){fixture.saves++;return true;},stop(){},paintHero(){},toast:s=>fixture.hint=s,returnToBridge(){},available:()=>true});
  const scene={area:'island',width:innerWidth,height:innerHeight,camera:{scale:1},toScreen:()=>({x:600,y:180})};
  const gate=mountBridgeEntry(document.querySelector('main'),()=>scene,()=>!ui.busy,ui.enterBridge);gate.position();
 });
 const gate=page.getByRole('button',{name:'前往月沙島'});await gate.click();
 assert.match(await page.evaluate(()=>fixture.hint),/十位守護者/);assert.equal(await page.evaluate(()=>fixture.saves),0);
 await page.evaluate(async()=>{
  const {ZONES}=await import('./data/adventure-zones.js');
  fixture.state.expedition.cards=Object.fromEntries(ZONES.map(z=>[z.id,{wins:1}]));
 });
 await gate.tap();
 const map=page.locator('#baisha-adventure[open][data-page=map]');
 await map.getByRole('button',{name:'路口 ▾'}).click();
 await map.getByRole('button',{name:'路口：榕芽小徑'}).click();
 const canvas=map.locator('.bs-world>canvas'),foe=map.getByRole('button',{name:'藤蔓螳螂'});
 for(const [width,height] of [[1915,862],[768,1024],[1024,768]]){
  await page.setViewportSize({width,height});await page.waitForFunction(([w,h])=>{
   const c=document.querySelector('.bs-world>canvas');if(!c||c.width!==w||c.height!==h)return false;
   const ctx=c.getContext('2d');return [1,w-2].every(x=>[1,h-2].every(y=>ctx.getImageData(x,y,1,1).data[3]===255));
  },[width,height]);
  assert.deepEqual(await canvas.boundingBox(),{x:0,y:0,width,height});
 }
 await foe.tap();await page.locator('#baisha-adventure[open] .post-talk').waitFor();
 assert.deepEqual(await page.locator('#baisha-adventure').boundingBox(),{x:0,y:0,width:1024,height:768});
 await page.getByRole('button',{name:'下一句 →'}).click();
 await page.getByRole('button',{name:'翻好友卡'}).click();
 assert.equal(await page.locator('.letter-deck .letter-lamp').count(),10);
 assert.deepEqual(await page.evaluate(()=>fixture.state.chapter.quests),{});
 assert.equal(await page.evaluate(()=>fixture.saves),0);
});
