import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..');
const origin='http://localhost:31936';
const require=createRequire(import.meta.url);
let chromium;
try{({chromium}=require('playwright'));}catch{
 try{({chromium}=require(path.join(path.dirname(process.execPath),'../node_modules/playwright')));}catch{}
}

test('the ten-card duel keeps the bridge visible and a cancelled food choice preserves the answer', {skip:!chromium}, async t=>{
 const browser=await chromium.launch({headless:true,executablePath:process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:768,height:1024},hasTouch:true,reducedMotion:'reduce'});
 const html='<meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href="adventure-candidate-baisha-v1.css"><link rel=stylesheet href="adventure-island-wayfinding.css"><button id="visit">星門長橋</button>';
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:html});
  const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
  if(!file.startsWith(root+path.sep))return route.abort();
  const type={'.js':'application/javascript','.css':'text/css','.webp':'image/webp'};
  try{return await route.fulfill({body:await readFile(file),contentType:type[path.extname(file)]});}
  catch{return route.fulfill({status:404});}
 });
 await page.goto(origin);
 await page.evaluate(async()=>{
  const {createChapter}=await import('./adventure-chapter-ui.js');
  const {createBattlePresentation}=await import('./adventure-battle-presentation.js');
  const {freshState}=await import('./adventure-model.js');
  const {ZONES}=await import('./data/adventure-zones.js');
  const state=freshState();
  for(const zone of ZONES)state.expedition.cards[zone.id]={wins:1};
  state.life.nutrition.energy=40;state.life.nutrition.meals.soup=1;
  const chapter=createChapter({state:()=>state,save:()=>true,stop(){},paintHero(){},presentation:createBattlePresentation(),
   questionSource:()=>({current:()=>true,next:async()=>({mode:'math',prompt:'一加一',q:{op:'add',a:1,b:1}})})});
  document.getElementById('visit').onclick=()=>chapter.visit('bridge');
 });
 await page.getByRole('button',{name:'星門長橋'}).click();
 await page.getByRole('button',{name:'來切磋'}).click();
 const fight=page.locator('.baisha-chapter[open]'),ground=fight.locator('[data-opponent=empress]');
 await fight.getByRole('button',{name:'2',exact:true}).click();
 assert.match(await ground.evaluate(el=>getComputedStyle(el).backgroundImage),/bridge-battle\.webp/);
 const openBag=fight.getByRole('button',{name:'食物背包'});
 await openBag.click();
 const bag=page.getByRole('dialog',{name:'切磋食物背包'});
 await bag.getByRole('button',{name:'回到切磋'}).click();
 assert.equal(await fight.locator('output').textContent(),'2');
 await openBag.click();
 await bag.getByRole('button',{name:'蔬菜暖湯，剩下 1 份'}).click();
 await fight.getByText(/守住這一回合/).waitFor();
 await openBag.click();
 await bag.getByText('背包裡還沒有食物。').waitFor();
 assert.equal(await bag.getByRole('button',{name:/蔬菜暖湯/}).count(),0);
});
