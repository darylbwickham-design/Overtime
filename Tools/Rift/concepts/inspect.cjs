// Run the actual bundled solver and its exported tracks in an isolated page.
// Inject probes into the in-memory test copy only, never the delivered file.
const path=require('path'),{pathToFileURL}=require('url'),fs=require('fs')
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))
const viewer=path.resolve(__dirname,'../../../../../output/Overtime-Dev/Rift-Studies/Rift Studio II.html')
async function qc(){
 const pt=s=>new T.Vector3().fromArray(rigPoint(s))
 const live=()=>{const r=matrices.slice(1024*16,offset*16);for(let n=0;n<r.length;n+=16){if(r[n+12]>800||(r[n+12]===34&&r[n+7]<31))r.fill(0,n,n+16)}return r}
 const delta=(a,b)=>{let m=0;for(let i=0;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-b[i]));return m}
 const joints=[]
 let max=0,gap=0,back=0,rows=0
 for(let k=1;k<=8;k++){
  pose(k-1,1,false,0);let a=live()
  pose(k-1,0,true,0);gap=Math.max(gap,delta(a,live()))
  pose(k-1,1,true,0);a=live()
  pose(k,0,false,0);gap=Math.max(gap,delta(a,live()))
  const saved=[]
  const at=i=>pose(k,i/100*(k===8?36/42:1),false,0)
  for(let j=0;j<=100;j++){
   at(j)
   if(j%10===0)saved.push(live())
   for(let n=0;n<4;n++){
    const h=pt('Brace'+(3*n+2)),w=pt('Socket'+n)
    const axis=pt('Socket'+n).sub(pt('Brace'+3*n)).normalize()
    max=Math.max(max,h.addScaledVector(axis,9.045).distanceTo(w))
    rows++
   }
  }
  for(let j=10;j>=0;j--){
   at(j*10)
   back=Math.max(back,delta(saved[j],live()))
  }
 }
 return {pivots:offset-1024,pinSamples:rows,maxPinErrorM:max,boundaryDelta:gap,reverseDelta:back,
         seamTracks:machines.map(m=>m.seams.length)}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage()
  const copy=fs.readFileSync(viewer,'utf8').replace('await data()',()=>`await data()
window.checked=await (${qc.toString()})()`)
  page.on('pageerror',e=>console.error(e.message))
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  await page.route('**/*.html',route=>route.fulfill({body:copy,contentType:'text/html'}))
  await page.goto(pathToFileURL(viewer).href)
  await page.waitForFunction(()=>window.checked,null,{timeout:60000})
  const report=await page.evaluate(()=>window.checked)
  console.log(report)
  if(!(report.maxPinErrorM<.008&&report.boundaryDelta<.005&&report.reverseDelta<.005))process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
