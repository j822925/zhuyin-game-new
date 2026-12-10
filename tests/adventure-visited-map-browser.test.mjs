import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {freshState} from '../adventure-model.js';
import {atlasPointId} from '../adventure-visited-map-points.js';

const root=path.resolve(import.meta.dirname,'..');
const req=createRequire(import.meta.url);
let chromium;
try{({chromium}=req('playwright'));}catch{try{({chromium}=req(req.resolve('playwright',{paths:[path.resolve(path.dirname(process.execPath),'../node_modules')]})));}catch{}}

test('a saved map opens real rooms, stores, regional houses and accessible classmate rooms', {skip:!chromium,timeout:85000}, async()=>{
  const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}:{})});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const state=freshState();state.groveUnlocked=true;state.world={visited:true,shops:[],places:['gallery','pond','shop:seeds','home:bud:0','shop:region-bud','peer:999991:bedroom','peer:999992:room']};
    state.life.pondUnlocked=true;
    await page.addInitScript(s=>{
      let saved=JSON.parse(localStorage.getItem('travel-qa')||'null')||s;
      window.ForestStudent={seat:'999990',classId:'test',cards:['rabbit'],get state(){return saved;},get currentState(){return saved;},
        save(next){saved=structuredClone(next);localStorage.setItem('travel-qa',JSON.stringify(saved));return true;},
        flush:async()=>true,publish:async()=>true,visitRequest:async payload=>{
          if(payload.kind==='visit-list')return {open:true,peers:[{seat:'999991',open:true,ready:true},{seat:'999992',open:false,ready:true}]};
          if(payload.kind==='visit-snapshot'&&payload.target==='999991')return {snapshot:{},readOnly:true};
          throw Error('unexpected request');
        }};
      window.arrivals=[];document.addEventListener('island-place-arrived',e=>window.arrivals.push(e.detail.id));
    },state);
    const missing=[];
    await page.route('**/*',async route=>{
      const u=new URL(route.request().url());let name=decodeURIComponent(u.pathname).replace(/^\/+/,'');
      if(u.hostname!=='travel.test'){missing.push(u.pathname);await route.abort();return;}
      if(!name)name='adventure-preview.html';
      const file=path.resolve(root,name);
      if(!file.startsWith(root+path.sep)){await route.abort();return;}
      try{
        if(name==='adventure-preview.html'){
          const html=(await fs.readFile(file,'utf8')).replace(/adventure-entry\.bundle\.js\?[^"]+/,'adventure-preview.js');
          await route.fulfill({contentType:'text/html; charset=utf-8',body:html});
        }else await route.fulfill({path:file});
      }catch{
        // Sparse frontend checkouts may omit images still tracked in this same release.
        if(name.startsWith('assets/')&&name.endsWith('.webp')){
          try{const body=execFileSync('git',['show','HEAD:'+name],{cwd:root,maxBuffer:32*1024*1024,stdio:['ignore','pipe','ignore']});
            await route.fulfill({contentType:'image/webp',body});return;}catch{}
        }
        missing.push(name);await route.fulfill({status:404,body:''});
      }
    });
    await page.goto('https://travel.test/');
    const arrival=async id=>{
      try{await page.waitForFunction(id=>window.arrivals.at(-1)===id,id,{timeout:16000});}
      catch{assert.fail('Expected '+id+'; '+JSON.stringify(await page.evaluate(()=>({arrivals:window.arrivals,dialog:document.querySelector('dialog[open]')?.id,message:document.querySelector('.visit-message')?.textContent,toast:document.querySelector('#map-toast')?.textContent})))+' '+errors.join(', ')+' missing '+missing.slice(-12).join(', '));}
    };
    const map=page.locator('#visited-map'),item=id=>map.locator('[data-place="'+id+'"]');
    const use=async(button,id)=>{
      await page.locator(button).click();
      const pin=map.locator('[data-atlas-point="'+atlasPointId(id)+'"]');
      await pin.click();
      if(await map.isVisible())await item(id).click();
      await arrival(id);
    };
    await arrival('forest');
    // Enter the child's home naturally, then check that it becomes a return destination.
    await page.locator('#house-button').click();await page.locator('.way-confirm').click();
    await arrival('room');
    await use('#trail-open','shop:seeds');
    await use('#island-shop .visited-map-open','home:bud:0');
    await use('#expedition .visited-map-open','shop:region-bud');
    await use('#island-shop .visited-map-open','room');
    await page.locator('#trail-open').click();
    await map.locator('[data-atlas-point="harbor"]').click();
    assert.equal(await item('peer:999992:room').count(),0);
    if(await map.isVisible())await item('peer:999991:bedroom').click();
    await arrival('peer:999991:bedroom');
    await use('#island-visits .visited-map-open','forest');
    await use('#trail-open','gallery');
    await use('.gallery-room .visited-map-open','pond');
    await use('#life-actions .visited-map-open','forest');
    await page.reload();await arrival('forest');
    await page.locator('#trail-open').click();assert(await item('room').isVisible());
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});
