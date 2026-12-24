'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const d=require('./catalog.cjs'),M=require('./Art/mesh.cjs'),{draw}=require('./Art/studio.cjs');
const root=path.resolve(__dirname,'../../..'),work=path.join(root,'tmp/OTWorkshop6/OTProfiles');
const district=path.join(root,'tmp/OTDistrictMerged'),raw=path.join(work,'Raw');
// Follow unlock prerequisites rather than the legacy numeric machine gate.
function earlyUnlock(id,seen=new Set()){
 if(seen.has(id))return false;
 const s=d.schematics.find(s=>s.id===id);if(!s)return false;
 if((s.tier??(s.stock?s.t:0))>2)return false;
 const next=new Set(seen);next.add(id);
 return s.parent.every(k=>earlyUnlock(k,next));
}
const scope=d.buildings.filter(b=>d.schematics.some(s=>s.builds.includes(b.id)&&earlyUnlock(s.id)));
const old=require('../Design/rigs.json'),extra=require('../Design/refits.json'),districtRigs=require('../Design/district-rigs.json').rigs;
const manifest={machines:[],assets:[],review:[]};
function find(key){
 for(const dir of [path.join(district,'Raw'),path.join(district,'Originals'),raw,path.join(root,'tmp/HWArt6/Raw'),path.join(root,'tmp/HWArt5/Raw')]){
  const p=path.join(dir,'SM_'+key+'.json');if(fs.existsSync(p))return p;
 }throw Error('Missing '+key);
}
for(const b of scope){
 const key=b.refit||b.id;
 if(b.id.startsWith('Field')){
  const mesh=JSON.parse(fs.readFileSync(find(key)));
  fs.writeFileSync(path.join(work,'Early-'+b.id+'.png'),draw(mesh,420,[1.1,-1.65,.85],1,.94));
  manifest.machines.push({id:b.id,name:b.title,body:key,parts:[],primary:6,secondary:31,changes:['Retain fixed white ceramic cartridges, smooth shell normals and exposed process tooling']});
  continue;
 }
 const pieces=(b.district?districtRigs[b.id]:[...(old[b.id]||[]),...(extra[b.id]?.added||[])]).map(p=>p.name);
 const entry={id:b.id,name:b.title,body:key,parts:pieces,primary:6,secondary:8,changes:['Dedicated smooth finish; neutral frame and tooling; fixed safety colour; secondary paint restricted to narrow casing trim']};
 for(const asset of [key,...pieces]){
  const file=find(asset),mesh=JSON.parse(fs.readFileSync(file));
  if(mesh.hull===undefined)mesh.hull=asset===key?[]:null;
  if(b.id==='Breaker'&&/^Drive_Breaker_[23]$/.test(asset)){
   // Crushing teeth and roll bodies are hardened steel, including the
   // teeth previously assigned the casing's orange paint swatch.
   mesh.uv=mesh.uv.map(([u,v])=>Math.floor(u*8)+8*Math.floor(v*8)===6?[u-3/8,v]:[u,v]);
  }
  const before=mesh.tri.length;mesh.tri=require('./Art/unique-faces.cjs')(mesh);
  if(asset===key)for(const [start,count] of mesh.charts||[]){
   const points=mesh.v.slice(start,start+count),box=M.bounds({v:points});
   const spans=box.size;
   // Only narrow painted trim receives the accent. The frame remains steel.
   if(Math.min(...spans)<20&&Math.max(...spans)>90&&box.lo[2]>300)
    for(let i=start;i<start+count;i++){
     const [u,v]=mesh.uv[i];
     if(Math.floor(u*8)+8*Math.floor(v*8)===6)mesh.uv[i]=[u-6/8,v+1/8];
    }
  }
  // Preserve full UV charts for valid tangents. Uniform paint sampling belongs
  // in the shader, while printed instrument cells retain their original UVs.
  fs.writeFileSync(path.join(raw,'SM_'+asset+'.json'),JSON.stringify(mesh));
  manifest.assets.push(asset);if(before>mesh.tri.length)entry.changes.push(asset+': removed '+(before-mesh.tri.length)+' duplicate triangles');
  if(asset===key){fs.writeFileSync(path.join(work,'Early-'+b.id+'.png'),draw(mesh,420,[1.1,-1.65,.85],1,.94));}
 }
 manifest.machines.push(entry);
}
require('child_process').execFileSync(process.execPath,[path.join(__dirname,'Art/early-crusher.cjs')],{env:{...process.env,HW_ART6:work},stdio:'inherit'});
manifest.review=['Retain existing recipe mechanisms and identifiers','Primary casing orange by default; fixed yellow safety rails; neutral tools and frames; secondary teal trim','Production simulation remains in the factory','Visual approval and in-game factory profiling remain pending'];
fs.writeFileSync(path.join(work,'early-pass.json'),JSON.stringify(manifest,null,2));
console.log(JSON.stringify({machines:manifest.machines.map(x=>x.name),assets:manifest.assets.length}));
