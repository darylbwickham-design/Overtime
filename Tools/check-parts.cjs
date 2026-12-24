'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const root=path.resolve(__dirname,'../../..'),base=path.join(root,'output/Highwater-1.4.0');
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1320,height:940},offline:true,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url.pathToFileURL(path.join(base,'Highwater Parts.html')).href);
  const sizes=await p.evaluate(async()=>{
   if(trays.length!==20||list.length!==80)throw Error('Incomplete part comparison');
   for(let part of list){
    choose(part.id);
    await Promise.all([by('row'),by('before'),by('after')].map(el=>el.decode()));
    if(by('row').naturalWidth<1280||by('title').textContent!==part.title||by('after').naturalWidth!==256||by('before').naturalWidth!==256)throw Error(part.id);
    const ops=by('meta').querySelector('select');
    if(ops)for(let i=0;i<ops.options.length;i++){ops.selectedIndex=i;ops.onchange()}
   }
   choose('Cloudengine');return [trays.length,list.length];
  });
  await p.screenshot({path:path.join(root,'tmp/HWLogs/Book14.png')});
  await p.fill('#query','compressor');assert.equal(await p.locator('#title').textContent(),'Compressor');
  await p.fill('#query','nothing named like this');assert(await p.locator('#next').isDisabled());
  await p.fill('#query','');await p.selectOption('#pick','Cloudengine');await p.click('#prev');await p.click('#next');
  await p.setViewportSize({width:390,height:844});
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1));
  await p.click('#meta a');await p.waitForFunction(()=>document.querySelector('canvas')?.dataset.loaded==='P_Cloudengine');
  assert.deepEqual(errors,[]);console.log(sizes.join(' trays, ')+' parts. Search, production routes, phone layout and deep link OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
