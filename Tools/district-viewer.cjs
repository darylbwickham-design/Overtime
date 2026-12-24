'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),{raw}=require('./Art/finish.cjs');
const {buildings,items,recipes}=require('./catalog.cjs'), {rigs,tracks}=require("../Design/district-rigs.json"),details=require("../Design/district-details.json");
const {layout}=require('./Art/access.cjs');
const output=path.resolve(__dirname,'../../../output/Overtime-Dev');
fs.mkdirSync(output,{recursive:true});
const b64=f=>fs.readFileSync(path.join(raw,f)).toString('base64');
const {originals,rigFor,refits}=require('./original-assets.cjs');
const classic=Object.fromEntries(buildings.filter(b=>!b.district).map(b=>[b.id,rigFor(b)]));
Object.assign(rigs,classic);Object.assign(tracks,require('./Art/tracks.cjs').tracks(classic));
function packet(id,folder=raw){
 const m=JSON.parse(fs.readFileSync(path.join(folder,'SM_'+id+'.json'),'utf8'));
 const scale=m.v.reduce((n,v)=>Math.max(n,...v.map(Math.abs)),1)/32760;
 const bytes=Buffer.alloc(m.v.length*16+m.tri.length*12);
 for(let i=0;i<m.v.length;i++){
  const at=i*16;
  for(let j=0;j<3;j++){
   bytes.writeInt16LE(Math.round(m.v[i][j]/scale),at+j*2);
   bytes.writeInt8(Math.round(m.n[i][j]*127),at+j+6)
  }
  for(let j=0;j<2;j++)bytes.writeUInt16LE(Math.round(m.uv[i][j]*65535),at+10+j*2)
 }
 let pos=m.v.length*16;
 for(let t of m.tri)for(let v of t){bytes.writeUInt32LE(v,pos);pos+=4}
 return {id,scale,count:m.v.length,tri:m.tri.length,blob:z.gzipSync(bytes).toString('base64')}
}
const d=require('./catalog.cjs'),db=require('./database.cjs'),sourceMap=d.raw;
const peers=Object.fromEntries(d.industrialProducts.map(x=>[x.source,x.title]));
for(const item of items.filter(x=>x.source))peers[sourceMap[item.host].split('/').at(-1)+'_C']=item.title;
for(const [id,key] of Object.entries(d.canonical))peers[id]=items.find(i=>i.n===key).title;
const label=k=>peers[k]||peers[sourceMap[k]?.split('/').at(-1)+'_C']||items.find(x=>x.n===k)?.title||db.by[sourceMap[k]?.split('/').at(-1)+'_C']?.mDisplayName||db.by[k]?.mDisplayName||k;
const bill=data=>Object.fromEntries(Object.entries(data).map(([k,v])=>[label(k),d.fluids.includes(k)?v+' m³':v]));
const folder=path.join(output,'Viewer');fs.mkdirSync(folder,{recursive:true});
const machines=buildings,models=machines.map(({id,title,desc,w,l,h,ports},index)=>{
 const body=machines[index],root=body.district?raw:originals,baseDir=body.refit?raw:root;
 const jobs=recipes.filter(r=>r.machine===body.n),sample=(details[id]||refits[id]).sample;
 const parts=[packet(body.refit||id,baseDir),...rigs[id].map(p=>{
  const clips=p.recipes||[],aliases=d.motionAliases.filter(a=>a.to===id&&clips.includes(a.motion)&&a.id.startsWith('HWMake')).map(a=>a.id.slice(6));
  return {...packet(p.name,root),...p,recipes:clips.concat(aliases),track:tracks[p.name]}
 })];
 jobs.sort((a,b)=>Number(b.id===sample)-Number(a.id===sample));
 const blobs=parts.map(p=>{const v=p.blob;delete p.blob;return v});
 if(id==='DPErectionGantry')id='DPPrefabGantry';
 fs.writeFileSync(path.join(folder,id+'.js'),JSON.stringify(blobs)+'.forEach((v,i)=>catalog['+index+'].parts[i].blob=v)');
 const iconPath=path.join(baseDir,'I_'+(body.refit||id)+'.png'),icon=fs.readFileSync(iconPath).toString('base64');
 fs.copyFileSync(iconPath,path.join(folder,id+'.png'));
 const focus=[0,-30,Math.max(646,h*.52),Math.min(2.32,Math.hypot(w,l,h)/1490),-1.2,.58];
 const site=require('./Art/district/siting.cjs')(body),utility=site?.sockets.filter(p=>p.fluid&&p.yaw===90)||[];
 return {id,title,desc,w,l,h,ports,utility,icon,focus,access:layout(body),jobs:(body.district?jobs.slice(0,1):jobs).map(r=>({id:r.id,title:r.title,s:r.s,i:bill(r.i),o:bill(r.o)})),work:jobs.map(j=>j.title),parts}
});
let html=fs.readFileSync(path.join(__dirname,'district-viewer.html'),'utf8').replace('/*CATALOG*/',()=>JSON.stringify(models));
for(let key of ['Finish','Surface','Normal'])html=html.replace('/*'+key+'*/',()=>b64('T_DP'+key.toLowerCase()+'.png'));
fs.writeFileSync(path.join(output,'Motion.html'),html);
fs.writeFileSync(path.join(output,'Machines.html'),`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Overtime · Machines</title>
<style>*{box-sizing:border-box}body{background:#12191c;color:#edf2ed;margin:4vw;font:16px system-ui}header,main{max-width:1580px;margin:auto}header{border-bottom:2px solid #fca655;margin-bottom:24px;padding:20px 0}h1{font-size:clamp(32px,5vw,68px);margin:14px 0;letter-spacing:-.04em}small,b{font: bold 13px Consolas,monospace;color:#fca655;letter-spacing:.08em}input{background:#222e32;border:1px solid #506367;border-radius:4px;font:inherit;color:inherit;padding:12px;width:min(100%,420px)}a{color:#9fded4}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(288px,100%),1fr));gap:18px}main a{display:flex;flex-direction:column;border:1px solid #38454a;background:#20292d;color:inherit;border-radius:6px;padding:16px;text-decoration:none}main a:hover,main a:focus{border-color:#ffb35d;background:#28363b}img{width:100%;aspect-ratio:1;background:radial-gradient(#526168,transparent 70%)}h2{margin:8px 0;font-size:21px}p{color:#becdcf;line-height:1.5;margin:0 0 18px}b{margin-top:auto}aside{margin:13px 0;color:#b6c8c9}a[hidden]{display:none}</style>
<header><small>OVERTIME &nbsp; / &nbsp; 8.0.0 DEV 3</small><h1>${models.length} machines</h1><p>Open a machine to watch one batch, inspect the service deck or step through the mechanism. Choose an original machine to compare its recipes. The newer machines show a sample batch.</p><input type=search placeholder="Find a machine or recipe" aria-label="Find a machine or recipe"> &nbsp; <a href="Works-register.html">Works register</a> &nbsp; <a href="Machine-review.md">Machine changes</a></header>
<main>${models.map((m,i)=>'<a href="Motion.html#'+m.id+'" data-jobs="'+m.work.join(' ').toLowerCase()+'"><small>'+String(i+1).padStart(2,'0')+' &nbsp; / &nbsp; '+m.l/100+' × '+m.w/100+' m</small><img loading="lazy" src="Viewer/'+m.id+'.png" alt=""><h2>'+m.title+'</h2><p>'+m.desc+'</p><b>▶ &nbsp; '+(m.jobs.length?m.jobs[0].title+' · '+m.jobs[0].s+' s':'Inspect machine')+'</b></a>').join('')}</main><script>document.querySelector('input').oninput=e=>{for(const a of document.querySelectorAll('main a'))a.hidden=!(a.innerText.toLowerCase()+' '+a.dataset.jobs).includes(e.target.value.toLowerCase().trim())}</script>`);
console.log(models.length,'machines');
