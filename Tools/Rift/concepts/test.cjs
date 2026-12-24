const path=require('path'),{pathToFileURL}=require('url')
const {chromium}=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))
const root=path.resolve(__dirname,'../../../../..'),cache=path.join(root,'tmp/RiftQC/concepts')
const source=path.join(root,'output/Overtime-Dev/Rift-Studies',process.env.RIFT_VIEWER||'Rift Studio II.html')
let failed=false
;(async()=>{
 const viewport={width:Number(process.env.WIDTH||1440),height:Number(process.env.HEIGHT||932)}
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--no-first-run']})
 try{
 const page=await browser.newPage({viewport})
 page.on('pageerror',e=>{console.log(e.message,e.stack?.slice(0,450));failed=true})
 page.on('console',m=>{if(m.type()==='error')failed=true;console.log(m.type(),m.text().slice(0,1300))})
 const start=Date.now()
 await page.goto(pathToFileURL(source).href,{timeout:90000})
 await page.waitForFunction(()=>document.querySelector('#loader').hidden||document.getElementById('progress').innerText.includes('requires'),null,{timeout:90000})
 const state=await page.evaluate(()=>{const c=document.querySelector('canvas'),g=c.getContext('webgl2');return [document.querySelector('#progress').innerText,g?.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]})
 console.log(state,Date.now()-start)
 if(!await page.evaluate(()=>document.querySelector('#loader').hidden))throw Error('Viewer init failed')
 const captures=process.argv.slice(2)
 for(const item of captures.length?captures:['8-0-0']){
  const [s,m,l,u,action]=item.split('-').map(Number)
  const f=await page.evaluate(async({s,m,l,u,action})=>{
   const click=(id,i)=>document.getElementById(id).children[i].click(),c=document.querySelector('canvas'),prior=c.dataset.frame
   if(document.getElementById('modes').children.length>1)click('modes',m);click('stages',s);click('lenses',l)
   if(Number.isFinite(u)){const sc=document.querySelector('#scrub');sc.value=u*10000;sc.dispatchEvent(new Event('input'))}
   if(action)document.querySelector('#light').click()
   return prior
  },{s,m,l,u,action})
  await page.waitForFunction(last=>document.querySelector('canvas').dataset.frame!==last,f,{timeout:60000})
  await page.waitForTimeout(270)
  const filename=path.join(cache,'studio-'+item+'.png')
  await page.screenshot({path:filename,timeout:90000})
  console.log(item,Date.now()-start)
  if(failed)break
 }
 }finally{await browser.close()}
 if(failed)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1})
