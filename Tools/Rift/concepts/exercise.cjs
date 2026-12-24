const path=require('path'),{pathToFileURL}=require('url')
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))
const root=path.resolve(__dirname,'../../../../..'),cache=path.join(root,'tmp/RiftQC/concepts')
const source=path.join(root,'output/Overtime-Dev/Rift-Studies',process.env.RIFT_VIEWER||'Rift Studio II.html')
const assert=require('assert').strict
;(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--no-first-run']})
 try{
 const page=await browser.newPage({viewport:{width:1520,height:922}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(pathToFileURL(source).href,{timeout:90000})
 await page.waitForSelector('#loader',{state:'hidden',timeout:60000})
 const get=async(id,attr='textContent')=>page.evaluate(([id,a])=>document.getElementById(id)[a],[id,attr])
 const key=k=>page.keyboard.press(k)
 await key('Home')
 assert.match(await get('phase'),/00/)
 await key('PageUp');await page.waitForTimeout(600)
 assert.match(await get('phase'),/01/)
 await key('Space')
 let prev=await get('scrub','value');assert(+prev>0)
 await key('ArrowRight');assert(+(await get('scrub','value'))>+prev)
 for(const [k,name] of [['1','Foundry'],['2','Helix'],['3','Lance'],['m','Mix'],['c','Compare']]){
  await key(k);assert.equal(await page.textContent('#modes [aria-pressed=true]'),name)
 }
 await key('End');await key('Insert');await page.waitForTimeout(350);await key('Space')
 await key('F10');await page.waitForTimeout(700);assert.equal(await page.getAttribute('#run','aria-pressed'),'true')
 await key('Space')
 await page.click('#stages button:last-child')
 await key('PageDown');await page.waitForTimeout(1900);await key('Space')
 assert(+(await get('scrub','value'))<10000)
 await key('m')
 await page.locator('#choices button').nth(5).click()
 await page.locator('#choices button').nth(7).click()
 const readMix=()=>page.locator('#choices [aria-pressed=true]').allTextContents()
 assert.equal((await readMix()).join(''),'ACBC')
 await key('l')
 await page.mouse.move(750,480);await page.mouse.down();await page.mouse.move(1010,531,{steps:4});await page.mouse.up()
 await page.mouse.wheel(0,-205);await page.waitForTimeout(450)
 await page.screenshot({path:path.join(cache,'mixed.png')})
 await key('l');await key('r');await key('c')
 for(const mode of ['c','2']){
  await key(mode)
  await key('Insert')
  await page.waitForTimeout(400)
  const fps=await page.evaluate(async()=>{
   const t=performance.now(),f=+document.querySelector('canvas').dataset.frame
   while(performance.now()-t<1700)await new Promise(requestAnimationFrame)
   return 1000*(document.querySelector('canvas').dataset.frame-f)/(performance.now()-t)
  })
  console.log('Animation FPS',mode,fps)
  await key('Space')
 }
 await key('Home');await key('c')
 // The first and last poses in every release and growth track.
 const response=await page.evaluate(async()=>{
  let tested=0
  for(let i=1;i<=8;i++){
   const d=[0,22,22,22,30,30,40,40,46][i]
   document.getElementById('stages').children[i].click()
   for(const s of [.02,3.95,4.01,d*.57,d]){
    const sc=document.getElementById('scrub')
    sc.value=10000*s/d;sc.dispatchEvent(new Event('input'))
    await new Promise(requestAnimationFrame)
    tested++
   }
  }
  return tested
 })
 console.log('Rendered samples',response,'errors',errors.slice(0,2))
 assert.equal(errors.length,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
