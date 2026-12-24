'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const d=require('./catalog.cjs'),plant=require('./Art/plant.cjs'),M=require('./Art/mesh.cjs');
const {raw}=require('./Art/finish.cjs'),{draw}=require('./Art/studio.cjs'),{cam}=require('./Art/motion.cjs');
const rigs=require('../Design/rigs.json'),preview=path.resolve(raw,'../Originals');
assert.equal(path.basename(path.dirname(raw)),'OTDistrictMerged');
fs.mkdirSync(preview,{recursive:true});
const save=(name,m)=>fs.writeFileSync(path.join(preview,'SM_'+name+'.json'),JSON.stringify({v:m.v,n:m.n,uv:m.uv,tri:m.tri}));
const report={};
for(const [index,b] of d.buildings.entries()){
 if(b.district)continue;
 console.log(b.id);
 if(process.argv.length>2&&!process.argv.slice(2).includes(b.id)){report[b.id]=require('../Design/refits.json')[b.id];continue}
 const m=plant(b,index),original=rigs[b.id],full=M.merge(M.blank(),m.base);
 assert.equal(m.rigs.length,original.length+(b.id==='Rollstand'?5:0),b.id);
 const sample=d.recipes.find(r=>r.machine===b.n&&!r.district)||d.recipes.find(r=>r.machine===b.n);
 const delta={};
 for(const [j,p] of m.rigs.entries()){
  const old=original[j],piece=m.pieces[j];
  if(!old){
   assert(b.refit&&p.mode===40&&p.recipes.length);
   M.save(p.name,piece);save(p.name,piece);continue
  }
  assert.equal(p.name,old.name);assert.equal(p.mode,old.mode);assert.equal(p.label,old.label);
  if(p.pivot.some((x,i)=>Math.abs(x-old.pivot[i])>.01)){
   assert(b.refit&&[2,4].includes(p.mode),p.name);delta[p.name]=p.pivot
  }
  save(p.name,piece);
  if(p.recipes?.length&&!p.recipes.includes(sample?.id))continue;
  const f=cam(b.id,p).sample(.42),q=f.slice(3,6);
  if(Math.min(...f.slice(7,10))<.001)continue;
  const rotate=x=>M.add(x,M.mul(M.cross(q,M.add(M.cross(q,x),M.mul(x,f[6]))),2));
  M.merge(full,{...piece,v:piece.v.map(x=>rotate(x.map((v,i)=>v*f[i+7]))),n:piece.n.map(rotate)},M.add(p.pivot,f.slice(0,3)));
 }
 const icon=draw(full,384,[1.12,-1.73,.9],2,.93);
 if(b.refit){
  M.save(b.refit,m.base,[]);
  fs.writeFileSync(path.join(raw,'I_'+b.refit+'.png'),icon);
 }else{
  save(b.id,m.base);fs.writeFileSync(path.join(preview,'I_'+b.id+'.png'),icon)
 }
 const {lo,hi}=M.bounds(m.base);
 if(b.refit)assert(lo[0]>=-b.l/2-1&&hi[0]<=b.l/2+1&&lo[1]>=-b.w/2-1&&hi[1]<=b.w/2+1&&lo[2]>=-1&&hi[2]<=b.h+1,b.id);
 report[b.id]={refit:b.refit,added:m.rigs.slice(original.length),delta,lo,hi,sample:sample?.id};
 Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,90);
}
fs.writeFileSync(path.resolve(__dirname,'../Design/refits.json'),JSON.stringify(report,null,2)+'\n');

