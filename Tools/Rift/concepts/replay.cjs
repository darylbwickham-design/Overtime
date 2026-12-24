const path=require('path'),{pathToFileURL}=require('url'),fs=require('fs')
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))
const root=path.resolve(__dirname,'../../../../..'),cache=path.join(root,'tmp/RiftQC/concepts')
const source=path.join(root,'output/Overtime-Dev/Rift-Studies',process.argv[2]||'Rift Studio.html')
const prefix=process.argv[3]||'first'
;(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--no-first-run']})
 try{
 const page=await browser.newPage({viewport:{width:1080,height:780}})
 page.on('pageerror',e=>console.log(e.message))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,1200))})
 await page.goto(pathToFileURL(source).href,{timeout:90000})
 await page.waitForSelector('#loader',{state:'hidden',timeout:30000})
 await page.selectOption('#speed','4')
 await page.keyboard.press('F10')
 const t=Date.now()
 for(let i=1;i<=8;i++){
 const [data,n]=await page.evaluate(async tier=>{
  const g=document.createElement('canvas');g.width=600;g.height=4*300
  const ctx=g.getContext('2d'),c=document.getElementById('art')
  let n=0
  for(let j=0;j<4;j++){
   const from=performance.now()
   while((parseInt(document.getElementById('phase').innerText.match(/\d+/)[0])<tier||+document.getElementById('scrub').value < [2640,4760,6820,9710][j]) && performance.now()-from<18000){
    await new Promise(requestAnimationFrame);n++
   }
   ctx.drawImage(c,0,0,c.width,c.height,0,300*j,600,300)
  }
  return [g.toDataURL('image/jpeg',.91).split(',')[1],n]
 },i)
 fs.writeFileSync(path.join(cache,prefix+i+'.jpg'),Buffer.from(data,'base64'));console.log('stage',i,n,'frames @4x',Date.now()-t)
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
