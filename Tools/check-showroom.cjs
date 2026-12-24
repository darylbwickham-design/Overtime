'use strict';
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const root=path.resolve(__dirname,'../../..'),pathTo=path.join(root,'output/Highwater-1.4.0/Highwater Model Viewer.html');
  const page=await browser.newPage({viewport:{width:1220,height:800},offline:true,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,225))});
  await page.goto(url.pathToFileURL(pathTo).href);
  await page.waitForSelector('canvas[data-loaded]',{timeout:15000});
  assert.equal(await page.locator('#select option').count(),100);
  const inspect=async i=>{
   await page.selectOption('#select',String(i));
   await page.waitForFunction(j=>document.querySelector('canvas').dataset.loaded===catalog[j].id,i);
   assert.equal(await page.evaluate(()=>gl.getError()),0);
  };
  const shot=async key=>page.screenshot({path:path.join(root,'tmp/HWLogs/'+key+'.png')});
  await shot('Viewer');
  const paths=await page.evaluate(()=>{
   let seen=0;
   const saved=model,was=job,at=seconds;
   for(const b of catalog.slice(0,17)){
    model=b;
    for(const [slot,plan] of b.jobs.entries()){
     job=slot;live=true;seconds=0;
     const active=b.parts.filter(p=>p.mode===40&&(!p.recipes.length||p.recipes.includes(plan.id)));
     if(!active.length||period()!==plan.s)throw Error('Missing batch '+plan.id);
     let work=0;
     for(const p of b.parts.filter(o=>o.mode===40)){
      let present=false;
      for(let i=0;i<100;i++){
       const pose=motion(p,plan.s*i/100);
       if(!pose)continue;
       if(!pose.flat().every(Number.isFinite)||!active.includes(p))throw Error('Wrong pose '+p.name+' '+plan.id);
       present=true;
      }
      if(present)work++;
     }
     if(active.length!==work)throw Error('Invisible work in '+plan.id);
     tick(plan.s*.42);const stop=seconds;live=false;tick(1);if(seconds!==stop)throw Error('Advanced when unpowered');
     live=true;tick(plan.s*.59);if(Math.floor(seconds/period())!==1)throw Error('Wrong count '+plan.id);
     seen++;
    }
   }
   model=saved;job=was;live=true;seconds=at;coast=speed=signal=accel=needle=0;return seen;
  });
  assert.equal(paths,102);console.log(paths,'recipe and pause checks passed');
  const drift=await page.evaluate(()=>{
   const saved=model;
   let worst=0;
   for(const m of catalog.slice(0,19)){
    model=m;let reference;
    for(const fps of [24,30,60,144]){
     seconds=coast=speed=signal=accel=needle=0;
     const snapshots=[];
     for(const [on,duration] of [[true,1],[false,.5],[true,4],[false,1],[true,.5],[false,8]]){
      live=on;
      for(let i=0;i<duration*fps;i++){
       const before=seconds;tick(1/fps);
       if(seconds<before||!Number.isFinite(speed)||speed>1.08)throw Error('Motor unstable '+model.title);
      }
      snapshots.push(seconds,speed)
     }
     if(!reference)reference=snapshots;
     worst=Math.max(worst,...snapshots.map((x,i)=>Math.abs(x-reference[i])))
    }
   }
   model=saved;live=true;seconds=coast=speed=signal=accel=needle=0;return worst
  });
  assert(drift<.001,'Drive drift '+drift);
  console.log('Interrupted drives at 24/30/60/144 Hz, largest speed or phase difference',drift);
  await page.click('#step');assert.equal(await page.evaluate(()=>seconds),.25);
  await page.click('#run');await page.waitForFunction(()=>seconds>.39);await page.click('#run');
  await page.click('#front');await page.click('#rear');
  await page.click('#access');await page.waitForSelector('#measure',{state:'visible'});await shot('Deck');
  await page.click('#closeup');await page.waitForSelector('#measure',{state:'hidden'});
  await page.click('#motor');await page.waitForFunction(()=>speed<.03);
  await page.click('#motor');await page.waitForFunction(()=>speed>.98);
  await page.click('#run');
  assert(await page.evaluate(()=>live&&!playing&&speed>.98));
  await page.locator('#cursor').fill('5000');
  assert(await page.evaluate(()=>Math.abs(seconds-period()*.5)<.0001));
  await shot('Transfer');
  await inspect(3);await page.click('#closeup');await page.locator('#cursor').fill('8830');await shot('Gear13');
  await inspect(13);await page.click('#closeup');await page.locator('#cursor').fill('9120');await shot('Board13');
  await inspect(1);await shot('Hearth');
  await inspect(8);await page.click('#access');await shot('Access');
  await page.click('#closeup');await shot('Carrier');
  await inspect(10);await page.click('#closeup');await page.locator('#cursor').fill('225');await shot('Cast');
  await inspect(0);await shot('Crusher');
  if(process.argv.includes('--poses')){
   const moments=[[0,.86,1.63],[0,.69,1.56],[0,.94,2.12],[0,1.22,1.77],[0,1.15,2.95],[0,.16,.42],[0,2.5,3.89],[0,.45,2.65],[0,1.04,5.68],[0,2.8,6.93],[0,1.27,3.81],[0,2.31,5.02],[0,1,2.07],[0,.84,1.51],[0,2.14,3.74],[0,1.66,3.27],[0,.36,1.13],[0,.32,.54],[0,.79,1.46]];
   await page.setViewportSize({width:1000,height:740});
   for(let j=0;j<19;j+=5){
    const frame=await page.evaluate(async data=>{
     const board=document.createElement('canvas');
     board.width=3*420;board.height=data.times.length*280;
     const ctx=board.getContext('2d');ctx.fillStyle='#e7e8e5';ctx.fillRect(0,0,board.width,board.height);
     for(let i=0;i<data.times.length;i++){
      await choose(i+data.base);
      changeView('closeup');
      for(let x=0;x<3;x++){
       const t=data.times[i][x];seek(t);paint();
       ctx.drawImage(canvas,0,canvas.height*.139,canvas.width,canvas.height*.67,x*420,i*280,418,278);
       ctx.font='bold 13px Segoe UI';ctx.fillStyle='#25282b';ctx.fillText(model.title+'  /  '+t.toFixed(2)+' s',x*420+9,i*280+21)
      }
     }
     return board.toDataURL().split(',')[1]
    },{base:j,times:moments.slice(j,j+5)});
    require('fs').writeFileSync(path.join(root,'tmp/HWLogs/Poses'+j+'.png'),Buffer.from(frame,'base64'))
   }
  }
  if(process.argv.includes('--all'))for(let i=2;i<100;i++)await inspect(i);
  await page.setViewportSize({width:390,height:844});await inspect(4);await shot('Mobile');
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.click('#access');await page.waitForFunction(()=>!glide&&viewKey==='access'&&!document.querySelector('#measure').hidden);
  await shot('MobileDeck');
  await page.click('#home');await page.waitForFunction(()=>!glide&&viewKey==='home');
  assert.deepEqual(errors,[]);
  console.log('Model viewer OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
