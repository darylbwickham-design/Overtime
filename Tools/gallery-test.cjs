'use strict';
const c=require('./catalog.cjs'),assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio','--disable-background-networking','--disable-gpu']});
 try{
  const local=url.pathToFileURL(path.resolve(__dirname,'../../../output/Highwater-6.0.0/Machines.html')).href;
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(local);
  assert.equal(await page.locator('option').count(),c.buildings.length);
  for(const width of [1280,375]){
   await page.setViewportSize({width,height:880});
   for(const b of c.buildings){
    await page.locator('#pick').selectOption(b.id);
    await page.waitForFunction(id=>document.getElementById('image').src.endsWith('/'+id+'.png'),b.id);
    const report=await page.evaluate(async()=>{
     const img=document.getElementById('image');await img.decode();
     return [img.naturalWidth,document.querySelector('h1').textContent,document.querySelectorAll('svg circle,svg rect').length-1,document.body.scrollWidth<=innerWidth];
    });
    assert.deepEqual(report,[1440,b.title,b.ports.slice(1).reduce((n,x)=>n+x),true],b.id);
   }
   await page.locator('#next').click();
   await page.waitForFunction(()=>document.querySelector('#pick').selectedIndex===0);
   if(process.argv.includes('--proof')&&width===1280){
    await page.goto(local+'#Shaker');await page.waitForFunction(()=>document.querySelector('h1').textContent==='Ore Separator');
    await page.locator('figure img').evaluate(i=>i.decode());
    await page.screenshot({path:path.resolve(__dirname,'../../../tmp/HWLogs/gallery6.png')});
   }
  }
  assert.deepEqual(errors,[]);console.log('32 machine plans, 114 connections at both display widths verified.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
