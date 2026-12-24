const path=require('path'),url=require('url'),assert=require('assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio','--disable-background-networking']});
 try{
  const root=path.resolve(__dirname,'../../..');
  for(const width of [1340,390]){
   const page=await browser.newPage({viewport:{width,height:900},offline:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url.pathToFileURL(path.join(root,'output/Highwater-1.4.0/Highwater Field Guide.html')).href);
   assert.equal(await page.locator('img').count(),46);
   assert.equal(await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>!i.naturalWidth).length),0);
   assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+2));
   assert.equal(await page.locator('#jobs tbody tr').count(),102);
   for(const [j,expected] of [[1,45],[2,15],[0,60]]){
    await page.locator('#trace button').nth(j).click();
    assert.equal(Number(await page.innerText('#ironIn')),expected);
    assert.equal(await page.locator('#ironRoutes .route:visible .use').evaluateAll(v=>v.reduce((n,e)=>n+parseFloat(e.textContent),0)),expected);
   }
   const supply=async(name)=>await page.locator('#net tbody tr').filter({hasText:name}).locator('td').nth(1).innerText();
   assert.equal(await supply('Iron Ore'),'60');
   await page.selectOption('#order','2');
   await page.selectOption('#route','Hearth');
   assert.equal(await supply('Iron Ore'),'135');
   await page.check('#tin');
   assert.equal(await supply('Iron Ore'),'75');
   assert.equal(await supply('Cassiterite'),'15');
   await page.selectOption('#order','3');
   await page.check('input[value="Felt-wound cage"]');
   await page.check('input[value="Printed relay"]');
   assert.equal(await supply('Copper ore'),'96');
   await page.selectOption('#order','5');
   await page.selectOption('#rate','2');
   assert.equal(await supply('Iron Ore'),'480');
   assert.equal(await page.locator('#patents input').count(),14);
   await page.click('#toggle');
   assert(await page.locator('#livePlan tbody tr').count()>50);
   assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+2));
   const exportFile=page.waitForEvent('download');
   await page.click('#download');
   const download=await exportFile;
   assert.equal(download.suggestedFilename(),'Highwater-Cloudbreak.csv');
   assert(require('fs').readFileSync(await download.path(),'utf8').includes('480 Iron Ore'));
   await page.click('#reset');
   assert.equal(await supply('Iron Ore'),'240');
   await page.click('#toggle');
   await page.selectOption('#order','1');
   assert.equal(await page.locator('#station option').count(),40);
   await page.selectOption('#station','39');
   assert((await page.locator('#spoken').textContent()).includes('Two cloud engines'));
   assert(await page.locator('#call').evaluate(el=>el.paused&&!el.autoplay&&el.src.startsWith('data:audio/wav;base64,')));
   assert.equal(await page.evaluate(async()=>{
    const c=new OfflineAudioContext(1,24000,24000);
    const clips=await Promise.all(library.map(async v=>{
     const data=Uint8Array.from(atob(v.data),ch=>ch.charCodeAt(0));
     let b=await c.decodeAudioData(data.buffer);
     return b.numberOfChannels===1&&Math.ceil(b.duration)===v.duration;
    }));
    return clips.filter(Boolean).length;
   }),40);
   await page.locator('summary').first().click();
   assert.equal(await page.locator('details[open] tbody tr').count(),18);
   if(process.env.QA_DIR)await page.screenshot({path:path.join(process.env.QA_DIR,'manual-'+width+'.png')});
   await page.fill('#lookup','cassiterite');
   assert.equal(await page.locator('#jobs tbody tr:visible').count(),1);
   await page.fill('#lookup','');
   assert.equal(await page.locator('#jobs tbody tr:visible').count(),102);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log('Guide OK at width '+width);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
