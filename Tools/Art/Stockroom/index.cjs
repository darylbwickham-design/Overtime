'use strict'
const fs=require('fs'),path=require('path'),assert=require('assert'),{createHash}=require('crypto'),{items,stock,tmp,out,workshop,file,resize}=require('./depot.cjs')
const {decode,ids}=require('./catalogue.cjs'),cat=require('../../catalog.cjs'),{png}=require('../finish.cjs')
fs.mkdirSync(out,{recursive:true})
const all=[...items,...ids.map(id=>({id,name:cat.items.find(x=>x.id===id).title}))]
const parts=all.map(({id,name},i)=>({id,name,image:file(i<items.length?stock(true):workshop,id)}))
const machines=cat.buildings.map(b=>{
 let id=b.refit||b.id,image=[workshop,...['OTDistrictMerged','HWArt4','HWArt5'].map(d=>path.join(tmp,d,'Raw'))].map(dir=>path.join(dir,'I_'+id+'.png')).find(f=>fs.existsSync(f))
 assert(image,id)
 return {name:b.title,id:b.id,image}
})
const digest=b=>createHash('sha256').update(b).digest('hex')
function audit(){
 let compare=[],hash=new Set(),geo=new Map(),names=new Set(),dupes=[]
 const W=20*60,H=27*60,buffer=Buffer.alloc(W*H*4,218)
 for(let j=0;j<parts.length;j++){
  let {id,name,image}=parts[j],img=decode(image),sm=resize(img,16),tile=resize(img,58)
  let key=digest(sm);assert(!hash.has(key),name);hash.add(key)
  let m=JSON.parse(fs.readFileSync(path.join(path.dirname(image),'SM_P_V3_'+id+'.json'))),g=digest(JSON.stringify(m.v))
  if(geo.has(g))dupes.push([name,geo.get(g)])
  geo.set(g,name);names.add(name)
  for(let y=0;y<60;y++)for(let x=0;x<60;x++){
   let q=4*((Math.floor(j/20)*60+y)*W+(j%20)*60+x),p=4*(y*58+x),a=tile[p+3]/255
   if(x<58&&y<58)for(let k=0;k<3;k++)buffer[q+k]=tile[p+k]*a+198*(1-a)
   buffer[q+3]=255
  }
  for(let p=0;p<sm.length;p+=4)for(let k=0;k<3;k++)sm[p+k]=sm[p+k]*sm[p+3]/255
  compare.push(sm)
 }
 const near=[]
 for(let i=0;i<compare.length;i++)for(let j=0;j<i;j++){
  let a=compare[i],b=compare[j],d=0
  for(let k=0;k<a.length;k++)d+=Math.abs(a[k]-b[k])
  near.push([+(d/a.length).toFixed(2),i,j,parts[i].name,parts[j].name])
 }
 near.sort((a,b)=>a[0]-b[0])
 const data={parts:hash.size,geometry:geo.size,names:names.size,dupes,machines:machines.length,machineImages:new Set(machines.map(x=>digest(fs.readFileSync(x.image)))).size,nearest:near.slice(0,45)}
 fs.writeFileSync(path.join(out,'Stock-audit.json'),JSON.stringify(data,null,2))
 fs.writeFileSync(path.join(out,'Stock-check.png'),png(W,H,buffer))
 console.log({...data,nearest:near.slice(0,12)})
}
if(process.argv.includes('--audit'))audit()
for(const [name,list] of Object.entries({Parts:parts,Machines:machines})){
 fs.writeFileSync(path.join(tmp,'OTParts6',name+'.json'),JSON.stringify(list))
}
