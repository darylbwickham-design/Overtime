'use strict';
// Build the offline comparison book from actual inventory renders and game screenshots.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{execFileSync}=require('child_process');
const {items,recipes,buildings,phases,schematics,fluids}=require('./catalog.cjs');
const {name}=require('./labels.cjs');
const root=path.resolve(__dirname,'../../..'),logs=path.join(root,'tmp/HWLogs'),old=path.resolve(__dirname,'../Design/Inventory-1.3');
const dest=path.join(root,'output/Highwater-1.4.0'),now=path.join(root,'tmp/HWArt11/Raw');
const geometry=require('../Design/geometry.json'),prev=require(path.join(old,'geometry.json'));
const art=(dir,id)=>'data:image/png;base64,'+fs.readFileSync(path.join(dir,'I_P_'+id+'.png')).toString('base64');
const bill=bag=>Object.entries(bag).map(([n,a])=>a+(fluids.includes(n)?' m³ ':' × ')+name(n)).join(' + ');
const list=items.map(({n,id,title,fluid},idx)=>{
 const k='P_'+id,box=geometry[k],t=box.tris,p=prev[k].tris;
 const first=art(old,id),last=art(now,id);
 assert(first!==last && t!==p && box.min[2]===0 && box.max.every((v,j)=>v-box.min[j]<=101.001),id);
 const points=JSON.parse(fs.readFileSync(path.join(now,'SM_P_'+id+'.json'),'utf8')).v;
 assert(points.every(([x,y,z])=>z>=0&&z<=94.001&&Math.hypot(x,y)<=54.001));
 const output=recipes.filter(r=>r.o[n]).map(r=>({name:r.title,where:r.station,gate:schematics.find(g=>g.id===r.gate)?.title,rate:Number((r.o[n]*60/r.s).toFixed(2)),in:bill(r.i),out:bill(r.o)}));
 const use=[...new Set(recipes.filter(r=>r.i[n]).flatMap(r=>Object.keys(r.o)).filter(k=>k!==n).map(x=>name(x)))];
 return {id,title,fluid,idx,first,last,t,p,output,use,hubs:schematics.filter(s=>s.i[n]).map(s=>s.title),orders:phases.filter(p=>p.i[n]).map(p=>p.index),builds:buildings.filter(b=>b.i[n]).map(b=>b.title)};
});
assert.equal(list.length,80);
const summaryBox=i=>geometry['P_'+items[i].id];
const trays=[],run=process.argv[2];
if(run){
 assert(/^Trays\d+$/.test(run));
 const log=fs.readFileSync(path.join(logs,run+'-stdout.log'),'utf8');
 assert(log.includes('QA parts loaded=80/80')&&log.includes('QA film complete 20 frames')&&!log.includes('LogHighwater: Error:'));
 const ffd=process.env.FFMPEG_BIN||'C:/Program Files/Tracktion/Waveform 13';
 for(let i=0;i<20;i++){
  for(let j=0;j<5;j++){
   const expected=j?'SM_P_'+items[i*4+j-1].id:'';
   assert(log.includes('QA part row='+i+' slot='+j+' mesh='+expected));
  }
  const file=path.join(root,'tmp/HWPlay/Frames',run,'Tray-'+String(i).padStart(2,'0')+'.bgra');
  const size=fs.statSync(file).size,w=Math.sqrt(size*4/9),h=w*9/16;
  assert(Number.isInteger(w)&&w>=1280&&w<=2160);
  for(let j=0;j<4;j++){
   const item=summaryBox(i*4+j);
   const entry=log.split('QA part row='+i+' slot='+(j+1)+' ')[1].split('\n')[0];
   const match=entry.match(/size=X=([0-9.]+) Y=([0-9.]+) Z=([0-9.]+)/);
   assert(match&&item.max.every((v,k)=>Math.abs(v-item.min[k]-Number(match[k+1]))<.15),'Cooked part size '+entry);
  }
  const buf=execFileSync(path.join(ffd,'ffmpeg.exe'),['-loglevel','error','-f','rawvideo','-pixel_format','bgra','-video_size',w+'x'+h,'-i',file,'-vf','crop=iw:ih*0.70:0:ih*0.15','-frames:v','1','-q:v','2','-f','image2pipe','-c:v','mjpeg','-'],{windowsHide:true,maxBuffer:4000000});
  assert(buf.length>15000);trays.push('data:image/jpeg;base64,'+buf.toString('base64'));
 }
}
const summary={release:'1.4.0',before:list.reduce((n,o)=>n+o.p,0),after:list.reduce((n,o)=>n+o.t,0),nativeTrays:trays.length,items:list.map(({title,t,p,idx,id})=>({id,title,previous:p,triangles:t,box:geometry['P_'+id],tray:1+Math.floor(idx/4)}))};
fs.writeFileSync(path.join(dest,'parts.json'),JSON.stringify(summary,null,2));
const page=fs.readFileSync(path.join(__dirname,'part-book.html'),'utf8').replace('/*PART_LIST*/',()=>JSON.stringify(list)).replace('/*IN_GAME*/',()=>JSON.stringify(trays));
fs.writeFileSync(path.join(dest,'Highwater Parts.html'),page);
console.log(summary.before,summary.after,'triangles. Native trays:',trays.length);
