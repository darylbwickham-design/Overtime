'use strict';
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const work=path.resolve(__dirname,'../../../tmp/OTWorkshop6/OTProfiles');
process.env.HW_ART6=work;
const d=require('./catalog.cjs'),M=require('./Art/mesh.cjs'),plant=require('./Art/plant.cjs');
const ports=require('./Art/port-layout.cjs'),district=require('./Art/district/rig.cjs');
const designs=Object.assign({},...['heat','lines','vessels','assembly','works'].map(k=>require('./Art/district/'+k+'.cjs')));
const manifest=path.join(work,'early-pass.json'),spec=JSON.parse(fs.readFileSync(manifest));
spec.assets=spec.assets.filter(k=>k!=='Fittingtable');
for(const m of spec.machines)if(m.id==='Fittingtable')m.body='Grid9_Fittingtable';
const targets=[],audit=[];
let index=0;
for(const [i,b] of d.buildings.entries()){
 if(b.field)continue;
 const key=ports.body(b),slots=ports.sockets(b);
 let m;
 if(b.district){
  const g=district.rig(b,index++,true);
  m=M.extract(()=>{require('./Art/district/foundations.cjs')(g);designs[g.key](g);require('./Art/district/finish.cjs')(g)});
 }else m=plant(b,i).base;
 // Check actual rim vertices, not only the planned socket table.
 const face=m.v.filter(v=>Math.abs(Math.abs(v[0])-b.l/2+5)<.001);
 for(const q of slots.filter(p=>!p.fluid)){
  assert.equal(q.y%100+0,0,b.id);
  const side=face.filter(v=>Math.sign(v[0])===q.s);
  for(const hand of [-1,1]){
   const y=q.y+hand*95.677*q.scale;
   assert(side.some(v=>Math.abs(v[1]-y)<.001),b.id+' missing lip '+q.s+' '+y);
  }
  for(const p of slots.filter(p=>p!==q&&p.s===q.s&&p.yaw===q.yaw)){
   assert(Math.abs(q.y-p.y)>116*q.scale+116*(p.scale||1),b.id+' trim overlaps');
  }
 }
 for(const [start,count] of m.charts){
  const box=M.bounds({v:m.v.slice(start,start+count)});
  if(Math.min(...box.size)<20&&Math.max(...box.size)>90&&box.lo[2]>300)
   for(let j=start;j<start+count;j++){
    const [u,v]=m.uv[j];
    if(Math.floor(u*8)+8*Math.floor(v*8)===6)m.uv[j]=[u-6/8,v+1/8];
   }
 }
 if(!key.startsWith('DP'))m.tri=require('./Art/unique-faces.cjs')(m);
 M.save(key,m,[]);
 targets.push('SM_'+key);
 if(!spec.assets.includes(key))spec.assets.push(key);
 audit.push({id:b.id,key,slots,triangles:m.tri.length});
 console.log(key,m.tri.length);
}
assert.equal(new Set(targets).size,targets.length);
fs.writeFileSync(manifest,JSON.stringify(spec,null,2));
fs.writeFileSync(path.join(work,'grid9.json'),JSON.stringify(audit,null,2));
fs.writeFileSync(path.join(work,'grid9.txt'),targets.join(','));
console.log(targets.length,'bodies',audit.flatMap(b=>b.slots).filter(p=>!p.fluid).length,'belts');
