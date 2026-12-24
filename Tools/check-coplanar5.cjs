'use strict';
require('os').setPriority(0,19);
const fs=require('fs'),path=require('path'),d=require('./catalog.cjs'),root=path.resolve(__dirname,'../../../tmp');
const dirs=['OTDistrictMerged','HWArt5','HWArt4','HWArt33'].map(n=>path.join(root,n,'Raw'));
const report=[];
for(const b of d.buildings){
 const key=b.refit||b.id,file=dirs.map(p=>path.join(p,'SM_'+key+'.json')).find(p=>fs.existsSync(p));
 if(!file){console.warn('Missing',key);continue}
 const {v,n,tri}=JSON.parse(fs.readFileSync(file));
 const verts=v.map(p=>p.map(a=>Math.round(a*100)).join(','));
 const seen=new Map();let overlaps=0,example;
 for(const [i,j,k] of tri){
  const id=[verts[i],verts[j],verts[k]].sort().join(';');
  if(seen.has(id)){
   const f=seen.get(id);
   if(n[i].reduce((t,a,r)=>t+a*n[f][r],0)>.9){overlaps++;example??=v[i]}
  }else seen.set(id,i)
 }
 report.push({key,triangles:tri.length,overlaps,example});
 if(overlaps)console.log(key,overlaps,example)
}
fs.writeFileSync(path.join(root,'OTFinish5/copied-faces.json'),JSON.stringify(report,null,2));
console.log('Checked',report.length,'flagged',report.filter(q=>q.overlaps).length)
