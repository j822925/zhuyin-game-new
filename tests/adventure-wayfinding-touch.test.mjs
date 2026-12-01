import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

let chromium;
try { ({chromium}=createRequire(import.meta.url)('playwright')); }
catch { try { ({chromium}=createRequire(path.join(path.dirname(process.execPath),'../node_modules/playwright/package.json'))('playwright')); } catch {} }
const chrome=process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined;
const available=chromium&&(!chrome||fs.existsSync(chrome));
const root=fileURLToPath(new URL('../',import.meta.url));

test('one touch on a neighborhood doorway identifies it even after the camera synthesizes its own click',{skip:!available},async t=>{
  const browser=await chromium.launch({headless:true,executablePath:chrome});t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true});
  const fixture=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/adventure-wayfinding.css"><dialog id="expedition"><nav></nav>
    <main class="exp-field" style="position:relative;width:600px;height:400px">
    <div class="exp-world"><button style="position:absolute;left:300px;top:180px">門</button></div></main></dialog>
    <script type="module">
      import {installWayfinding,markWaypoint} from '/adventure-wayfinding.js';
      import {communityZoom} from '/adventure-community-camera.js';
      const field=document.querySelector('.exp-field'),door=field.querySelector('button');
      window.entries=0;door.onclick=()=>entries++;markWaypoint(door,'石屋');installWayfinding();
      document.querySelector('dialog').showModal();
      communityZoom(field,document.querySelector('nav'),()=>{},()=>{},()=>({x:50,y:50}));
      window.ready=true;
    </script>`;
  await page.route('https://island.test/**',async route=>{
    const name=new URL(route.request().url()).pathname.slice(1);
    if(!name)return route.fulfill({body:fixture,contentType:'text/html'});
    const contentType=name.endsWith('.css')?'text/css':name.endsWith('.json')?'application/json':'text/javascript';
    return route.fulfill({path:path.join(root,name),contentType});
  });
  await page.goto('https://island.test/');await page.waitForFunction(()=>window.ready);
  const door=page.locator('.exp-world button');
  await door.tap();assert.equal(await page.locator('.way-confirm').textContent(),'石屋　›');assert.equal(await page.evaluate(()=>entries),0);
  await door.tap();assert.equal(await page.evaluate(()=>entries),1);
  await door.tap();await page.locator('.way-confirm').tap();assert.equal(await page.evaluate(()=>entries),2);
});
