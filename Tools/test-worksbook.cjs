const path=require('path'),url=require('url'),assert=require('assert/strict'),fs=require('fs');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio','--disable-background-networking']});
 const root=path.resolve(__dirname,'../../..'),errors=[];
 try{
 const p=await b.newPage({offline:true});p.setDefaultTimeout(15000);
 p.on('pageerror',e=>(console.error(e.message),errors.push(e.message)));
 for(const width of [1380,390]){
 await p.setViewportSize({width,height:915});
 await p.goto(url.pathToFileURL(path.join(process.env.HW_GUIDE_DEST||path.join(root,'output/Highwater-4.0.0'),'Highwater.html')).href);
 assert(!errors.length,errors.join(';'));
 const layout=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await layout();
 await p.screenshot({path:path.join(root,'tmp/HWLogs/desk-'+width+'.png')});
 const n=page=>p.locator('[data-page="'+page+'"]').click(),shot=key=>p.screenshot({path:path.join(root,'tmp/HWLogs/'+key+'-'+width+'.png')});
 await shot('industries');
 assert.equal(await p.locator('.sectors article').count(),9);
 await p.evaluate(async()=>Promise.all([...document.images].map(n=>n.decode())));
 const numbers=()=>p.locator('.yield strong').allTextContents();
 assert.deepEqual(await numbers(),['7.5','15','15','0']);
 await p.locator('.coalview .quick button').nth(1).click();
 assert.deepEqual(await numbers(),['0','36','18','0']);
 await p.locator('.coalview .quick button').nth(2).click();
 assert.deepEqual(await numbers(),['3.75','7.5','7.5','150']);
 for(const ctl of await p.locator('.sectors .launch').all()){
  await ctl.click();assert(await p.locator('dialog').isVisible());await p.keyboard.press('Escape');
 }
 await n('map');await layout();
 assert.equal(await p.locator('.recipeTile').count(),7);
 assert.equal(await p.locator('.index button').count(),156);
 await p.locator('#material').selectOption('Kiln gas');
 await p.locator('#gas').fill('100');assert.equal(await p.locator('#rolls').textContent(),'5 survey rolls / min');
 await p.locator('#gas').fill('0');assert.equal(await p.locator('#heads').textContent(),'3 cold heads / min');
 await p.locator('.recipeTile').first().click();assert(await p.locator('dialog').isVisible());
 await p.locator('dialog .line').first().click();assert(!await p.locator('dialog').isVisible());
 await p.locator('#material').selectOption('Gear');
 assert.deepEqual(await p.locator('.cycleBar b').allTextContents(),['150','200','1,660','2,188','3,792']);
 await p.locator('.cycleBar').first().click();
 assert.deepEqual(await p.locator('.needs .line b').allTextContents(),['120','20','10']);
 await shot('gear');
 await p.locator('#material').selectOption('Survey stamp');assert.equal(await p.locator('#outlets + .compact button').count(),7);
 await p.locator('#outlets + .compact button').first().click();await p.keyboard.press('Escape');
 await p.locator('#material').selectOption('Cloud engine');assert.equal(await p.locator('#outlets + .compact button').count(),1);
 await p.locator('#outlets + .compact button').click();await p.locator('dialog .minor').click();assert.equal(await p.locator('main .route button').count(),166);await layout();
 await n('machines');assert.equal(await p.locator('.exhibit').count(),19);await layout();await shot('machines');
 {
  assert.equal(await p.locator('.watch').count(),7);
  const linked=await p.locator('.reels a').evaluateAll(items=>items.map(a=>a.href));
  assert.equal(linked.length,6);
  if(!process.env.HW_GUIDE_DEST)for(const address of linked)assert(fs.statSync(url.fileURLToPath(address)).size>(address.endsWith('.html')?9000:100000));
  assert.equal(await p.locator('.playcycle').count(),17);
  for(const b of await p.locator(width>500?'.playcycle':'.watch').all()){
   await b.click();
   await p.waitForFunction(()=>document.querySelector('dialog video')?.readyState>=2);
   const movie=p.locator('dialog video');
   assert(await movie.evaluate(v=>v.muted&&v.loop&&v.videoWidth>=960&&v.duration>=3.9));
   await p.locator('.film .quick button').first().click();assert.equal(await movie.evaluate(v=>v.playbackRate),.25);
   const inspection=p.locator('dialog .inspection button');
   if(width<=500)assert(await inspection.count()>=4);
   for(const stop of await inspection.all()){
    const frame=Number(await stop.getAttribute('data-frame'));
    await stop.click();
    await p.waitForFunction(()=>!document.querySelector('dialog video').seeking);
    assert(await movie.evaluate((v,n)=>v.paused&&Math.abs(v.currentTime-n/30)<.0005,frame));
   }
   const src=await movie.getAttribute('src'),swap=p.locator('dialog .angle');
   if((await inspection.count())&&!src.endsWith('Toolbench.mp4')){
    const time=await movie.evaluate(v=>v.currentTime);
    for(let i=0;i<2;i++){
     await swap.click();
     await p.waitForFunction(()=>{const v=document.querySelector('dialog video');return v.readyState>=2&&!v.seeking});
     assert.equal((await movie.getAttribute('src'))===src,i===1);
     assert(await movie.evaluate((v,t)=>v.paused&&v.playbackRate===.25&&Math.abs(v.currentTime-t)<.0005,time));
    }
   }else assert.equal(await swap.count(),0);
   if(src.endsWith('Cylindermill.mp4'))await shot('paper');
   if((await movie.getAttribute('src')).endsWith('Toolbench.mp4')){
    await movie.evaluate(v=>{v.pause();v.currentTime=3.5});
    await p.waitForFunction(()=>!document.querySelector('dialog video').seeking);
    await p.locator('dialog .step').last().click();
    assert(await movie.evaluate(v=>v.paused&&Math.abs(v.currentTime-106/30)<.0005));
    await p.locator('dialog .step').first().click();
    await p.waitForFunction(()=>!document.querySelector('dialog video').seeking);
    assert(await movie.evaluate(v=>v.paused&&Math.abs(v.currentTime-3.5)<.0005));
    await shot('inGameGear');
    await p.locator('dialog .film .chip').click();
    assert.equal(await p.locator('dialog .exhibit').count(),1);
    await p.locator('dialog button').filter({hasText:'Watch a production cycle'}).click()
   }
   await p.locator('dialog .film .minor').click();
   assert.equal(await p.locator('dialog details').count(),1);
   await layout();await p.keyboard.press('Escape');
  }
 }
 await p.locator('.imageTile button').first().click();assert(await p.locator('dialog .spec').isVisible());await p.keyboard.press('Escape');
 await n('research');assert.equal(await p.locator('main article').count(),23);await layout();await shot('research');
 await p.locator('main .quick button').last().click();assert.equal(await p.locator('main article').count(),4);
 await n('recipes');
 const query=p.locator('input[type=search]');
 await query.fill('Survey Stamp');assert.equal(await p.locator('main .compact button').count(),7);
 await query.fill('Cloud Engine');assert.equal(await p.locator('main .compact button').count(),1);
 await n('steel');await layout();await shot('steel3');
 const steel=async o=>{const vals=await p.locator('#steelFlow').evaluate(n=>({...n.dataset}));for(const [k,v] of Object.entries(o))assert(Math.abs(Number(vals[k])-v)<0.00001,k+' '+vals[k]+' expected '+v)};
 const set=(id,n)=>p.locator('#steel'+id).fill(String(n));
 await steel({coke:30,beams:7.5,pipes:15,gross:0,pitch:0,scale:15,scrap:7.5,water:0,remelt:0});
 await set('Pipe',100);await set('Return',100);await steel({pipes:36,remelt:9,scale:18,scrap:0});
 await set('Power',100);await steel({gross:300,water:180,beams:0,pipes:0,scale:0});
 await set('Power',0);await set('Tar',100);await steel({pitch:15});await layout();
 const plan=idx=>p.locator('.planners button').nth(idx).click();
 await plan(1);await layout();await shot('bath3');
 const bath=async()=>Promise.all(['Scrap','Fresh','Return','Caustic','Water'].map(id=>p.locator('#bath'+id).textContent()));
 assert.deepEqual(await bath(),['180','30','90','7.5','72.5']);
 await p.locator('#bathRecover').fill('50');assert.deepEqual(await bath(),['180','75','45','18.75','106.25']);
 await p.locator('#bathRecover').fill('0');assert.deepEqual(await bath(),['180','120','0','30','140']);
 await plan(3);
 for(const j of [0,1,2,3,4,5]){
 await p.locator('.tabs button').nth(j).click();
 await layout();
 await p.evaluate(async()=>Promise.all([...document.images].map(n=>n.decode())));
 let rate=await p.locator('#rate').textContent();assert.equal(rate,[20,15,30,30,30,20][j]+' / min');
 await p.locator('#count').fill('1');assert.notEqual(rate,await p.locator('#rate').textContent());
 await p.locator('#count').fill('5');
 }
 await p.locator('.node').first().click();
 await p.locator('main .minor').last().click();
 assert((await p.locator('main article').count())>=2);
 await p.locator('input[type=search]').fill('');await p.locator('input[type=search]').dispatchEvent('input');
 assert.equal(await p.locator('main article').count(),373);
 await p.evaluate(async()=>Promise.all([...document.images].map(n=>n.decode())));
 await p.locator('select').nth(1).selectOption({label:'Per minute'});await layout();
 await p.locator('select').first().selectOption({label:'Changed recipes'});assert.equal(await p.locator('main article').count(),84);
 await p.locator('select').first().selectOption({label:'Hard drives'});assert.equal(await p.locator('main article').count(),47);
 await n('construction');assert.equal(await p.locator('main article').count(),110);await layout();
 await n('elevator');
 for(let j=0;j<5;j++){
   await p.locator('main .quick button').nth(j).click();await layout();
   assert.equal(await p.locator('.route button').count(),[26,46,94,137,166][j]);
   assert.equal(await p.locator('.cycleBar.active b').textContent(),['150','200','1,660','2,188','3,792'][j]);
   if(j===4)await shot('phase');
   const values=await p.locator('#target option').evaluateAll(list=>list.slice(1).map(o=>o.value));
   for(const x of values){
    await p.locator('#target').selectOption(x);assert((await p.locator('.route button').count())>0);
    assert(!/NaN|undefined/.test(await p.locator('main').textContent()));
    await layout();
   }
 }
 await n('compare');await layout();
 assert.equal(await p.locator('tbody tr').count(),16);
 await n('steel');await plan(2);await layout();
 await p.evaluate(async()=>Promise.all([...document.images].map(n=>n.decode())));
 const amounts=()=>p.locator('main article .line b').evaluateAll(a=>a.slice(0,2).map(x=>x.textContent));
 assert.deepEqual(await amounts(),['36','4']);
 assert.deepEqual(await p.locator('main article h3').allTextContents(),['60 ingots / min','75 ingots / min','90 ingots / min']);
 await p.locator('#gear').selectOption('form');
 assert.deepEqual(await amounts(),['36','6']);
 await p.locator('#ore').selectOption('120');
 await p.locator('#share').fill('0');
 assert.deepEqual(await amounts(),['0','30']);
 await p.locator('main article').last().locator('summary').click();
 await layout();
 assert.equal(await p.locator('main article').last().locator('details .line').count(),10);
 await p.locator('#ore').selectOption('60');
 await p.locator('#share').fill('60');
 await p.locator('main article').last().locator('summary').click();
 assert.equal(await p.locator('main article').last().locator('.line b').nth(2).textContent(),'15');
 assert(!/NaN|undefined/.test(await p.locator('main').textContent()));
 await p.screenshot({path:path.join(root,'tmp/HWLogs/iron-'+width+'.png')});
 if(width===1380){
   const check=await p.evaluate(()=>{
    const keys=Object.keys(D.labels),failure=[];
    for(const id of keys){
     show(6,id);
     if(!document.querySelector('.hub h2')||document.querySelector('.hub h2').textContent!==name(id)||/NaN|undefined|Infinity/.test(document.querySelector('main').textContent))failure.push('Map '+id);
    }
    for(const row of works){
     recipePopup(row);if(/undefined|NaN|Infinity/.test(modal.textContent))failure.push(row.name);
    }
    modal.close();return {failure,count:keys.length};
   });
   assert.deepEqual(check.failure,[]);console.log(check.count+' material maps and all recipe detail views passed');
   assert.deepEqual(await p.evaluate(()=>whole.map(a=>a.need.Spindle)),[150,240,1630,2139,3714]);
 }
 if(fs.existsSync(path.join(root,'output/Highwater-4.0.0/Cycles/Cylindermill.mp4'))&&!process.env.HW_GUIDE_DEST){
  await p.goto(p.url().split('#')[0]+'#machines/Cylindermill');
  await p.waitForFunction(()=>document.querySelector('dialog video')?.readyState>=2);
  assert.equal(await p.locator('dialog .inspection button').count(),6);
  assert.equal(await p.locator('dialog video').getAttribute('src'),'Cycles/Cylindermill.mp4');
  await p.keyboard.press('Escape');
  await p.locator('a[href="Inspection.html"]').click();
  for(const [id,n] of [['build',19],['part',39]]){
   await p.locator('#'+id).click();
   assert.equal(await p.locator('#choose option').count(),n);
   for(let i=0;i<n;i++){
    const result=await p.evaluate(async()=>{
     const image=document.querySelector('#photo');await image.decode();
     return [image.naturalWidth,image.naturalHeight,document.querySelectorAll('#names b').length,document.body.scrollWidth<=innerWidth];
    });
    assert.deepEqual(result,[1920,1080,id==='build'?2:5,true]);
    await p.locator('#next').click();
   }
  }
  await p.locator('#back').click();assert.equal(await p.locator('#count').textContent(),'39 / 39');
  await p.locator('a[href="Highwater.html#machines"]').click();
  await p.locator('.exhibit').first().waitFor();
 }
 assert.equal(errors.length,0,errors.join(';'));
 console.log(width+'px passed all twelve sections');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
