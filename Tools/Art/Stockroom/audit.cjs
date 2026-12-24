'use strict'
const path=require('path'),fs=require('fs'),assert=require('assert/strict'),hash=require('crypto')
const {ids,decode}=require('./catalogue.cjs'),{raw}=require('../finish.cjs')
const mod=path.resolve(__dirname,'../../..'),dir=path.dirname(raw)
const catalogue=fs.readFileSync(path.join(mod,'Source/Highwater/Private/WorksCatalog.cpp'),'utf8')
const published=path.resolve(mod,'../../tmp/OTFinish6/OTProfiles/Raw')
const digest=b=>hash.createHash('sha256').update(b).digest('hex')
const files=new Map()
for(const name of fs.readdirSync(published).filter(x=>/^(SM|I)_P_V3_/.test(x)))files.set(digest(fs.readFileSync(path.join(published,name))),name)
const baselines=files.size
const cooked=fs.readFileSync(path.join(dir,'Field.csv'),'utf8')
for(let id of ids){
 assert(catalogue.includes('UHWPart'+id+'>()->Setup('))
 assert(catalogue.split('UHWPart'+id+'>()->Setup(')[1].split('\n')[0].includes('TEXT("P_V3_'+id+'")'))
 for(let stem of ['I_P_V3_','SM_P_V3_']){
  const name=stem+id,file=path.join(raw,name+(stem[0]==='I'?'.png':'.json'))
  const key=digest(fs.readFileSync(file))
  assert(!files.has(key),name+' duplicates '+files.get(key));files.set(key,name)
  assert(cooked.includes('/'+name+'.uasset'),name+' missing')
  const asset=path.join(dir,'Mods/Highwater/Content/Works',name+'.uasset')
  assert(fs.statSync(asset).mtimeMs>=fs.statSync(file).mtimeMs,'stale '+name)
  if(stem[0]==='I'){
   const {w,h,out}=decode(file);assert(w===256&&h===256)
   let l=w,t=h,r=0,b=0
   for(let i=0;i<w*h;i++)if(out[i*4+3]>127){
    const x=i%w,y=i/w|0;l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)
   }
   assert(Math.min(l,t,w-1-r,h-1-b)>=7&&Math.max(r-l,b-t)>=224,name)
  }else{
   const m=JSON.parse(fs.readFileSync(file)),bounds=require('../mesh.cjs').bounds(m)
   assert(Math.abs(bounds.lo[2])<.0001&&Math.abs(Math.max(...bounds.size)-48)<.001,id)
   assert(m.tri.length>0&&m.tri.every(a=>a.every(k=>k>=0&&k<m.v.length)))
   assert(m.uv.every(a=>a.every(v=>v>0&&v<1)))
   console.log(id,m.tri.length,'triangles')
  }
 }
}
console.log('Checked',ids.length,'icon and mesh pairs against',baselines,'prior asset hashes')
