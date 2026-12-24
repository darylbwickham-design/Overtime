'use strict';
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const root=path.resolve(__dirname,'../../..'),pathTo=path.join(root,'output/Overtime-Dev/Motion.html');
  const page=await browser.newPage({viewport:{width:1220,height:800},offline:true,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>console.error(e.message)||errors.push(e.message));page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,225))});
  await page.goto(url.pathToFileURL(pathTo).href);
  await page.waitForSelector('canvas[data-loaded]',{timeout:60000});
  const count=require('./catalog.cjs').buildings.length;
  assert.equal(await page.locator('#select option').count(),count);
  const inspect=async i=>{
   await page.selectOption('#select',String(i));
   await page.waitForFunction(j=>document.querySelector('canvas').dataset.loaded===catalog[j].id,i);
   assert.equal(await page.evaluate(()=>gl.getError()),0);
  };
  const shot=async key=>page.screenshot({path:path.join(root,'tmp/OTDistrictMerged/'+key+'.png')});
  
  for(let i=count-1;i>=0;i--){
   await inspect(i);
   const id=await page.evaluate(()=>{
    for(let j=0;j<=96;j++){
     seconds=coast=j*period()/96;
     for(const o of objects){const a=motion(o.p,seconds);if(a&&!a.flat().every(Number.isFinite))throw Error(o.p.id)}
    }
    if(model.access)changeView("access");seek(.4*period());paint();
    changeView("closeup");seek(.56*period());paint();return model.id
   });
   if(/PrefabGantry|PaperMill|CoilWinder|ForgingHammer/.test(id))await shot(id);
   assert.equal(await page.evaluate(()=>gl.getError()),0);
   console.log(i,id)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
