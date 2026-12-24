'use strict';
const d=require('./catalog.cjs'),p=require('../Design/industry-plan.json'),proof=require('../Design/cross-check.json'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs'),crypto=require('crypto');
const raw=path.resolve(__dirname,'../../../tmp/OTDistrictMerged/Raw'),dest=path.resolve(__dirname,'../../../output/Overtime-Dev'),src=path.resolve(__dirname,'../Source/Highwater/Private');
const cpp=fs.readFileSync(path.join(src,'WorksCatalog.cpp'),'utf8'),motion=require('../Design/district-rigs.json'),bounds=require('../Design/district-placement.json');
fs.mkdirSync(dest,{recursive:true});
const extra=a=>a.filter(x=>x.district),plants=extra(d.buildings),items=extra(d.items),jobs=extra(d.recipes),cards=extra(d.schematics);
assert(proof.success&&proof.stats.highwaterRecipes===d.recipes.length);
const names=new Map(),icons=new Map(),meshes=new Map();
function unique(index,k,name){assert(!index.has(k),name+' duplicates '+index.get(k));index.set(k,name)}
for(const a of [...d.items,...d.industrialProducts])if(a.title)unique(names,a.title.toLowerCase(),a.id);
function verify(key,icon=true){
 for(const [file,index] of [['SM_'+key+'.json',meshes],...(icon?[['I_'+key+'.png',icons]]:[])]){
  const data=fs.readFileSync(path.join(key.startsWith('P_V3_')?path.resolve(raw,'../../OTProfiles/Raw'):raw,file));if(!icon){assert(data.length>0);continue}unique(index,crypto.createHash('sha256').update(data).digest('hex'),file);
 }
}
for(const i of items){
 verify('P_V3_'+i.id);assert(cpp.includes('TEXT("P_V3_'+i.id+'")'));
 assert(jobs.some(r=>r.o[i.n]),i.id);
 assert([...d.recipes,...d.phases,...d.schematics,...d.buildings].some(r=>r.i[i.n]),i.id);
}
for(const b of plants){
 verify(b.id);
 assert(cpp.split('AHWPlant'+b.id+'::AHWPlant'+b.id+'()')[1].split('\n')[0].includes([b.l,b.w,b.h,...b.ports].join(',')),b.id);
 const plan=require('./Art/access.cjs').layout(b);
 assert(plan&&plan.ladders.length&&plan.point[2]===400);
 assert(b.w>=Math.max(b.ports[1]+b.ports[3],b.ports[2]+b.ports[4])*275+300);
 const bands=bounds.find(x=>x.machine===b.id);
 assert(bands&&bands.parts.length&&bands.retained<=1);
 const rig=motion.rigs[b.id];
 assert.equal(rig.filter(p=>p.mode===2).length,1);
 assert(rig.some(p=>p.mode===40)&&rig.some(p=>[0,40].includes(p.mode)&&!/^Feed|^Goods/.test(p.name)&&new Set(motion.tracks[p.name].frames.map(JSON.stringify)).size>=3),b.id);
 for(const piece of rig){
  verify(piece.name,false);const track=motion.tracks[piece.name];
  for(const frame of track.frames){
   assert(frame.length===11&&frame.every(n=>Number.isInteger(n)&&Math.abs(n)<=32767),piece.name);
   assert(Math.abs(Math.hypot(...frame.slice(3,7))-32767)<1.1)
  }
 }
}
for(const s of cards){assert(s.recipes.length&&s.recipes.every(id=>jobs.some(r=>r.id===id&&r.gate===s.id)));assert(cpp.includes('UHW'+s.id+'::StaticClass()'))}
const census=new Map(p.recipes.map(r=>[r.id,r])),matched=jobs.filter(r=>census.has(r.district));
const rate=(bill,s)=>Object.fromEntries(Object.entries(bill).map(([k,n])=>[k,n*60/s]));
function agrees(a,b){return Object.keys(a).length===Object.keys(b).length&&Object.entries(a).every(([k,v])=>Math.abs(v-b[d.districtMap[k]])<1e-6)}
const ledger=matched.map(r=>{
 const plan=census.get(r.district),i=rate(r.i,r.s),o=rate(r.o,r.s);
 return {id:plan.id,era:plan.era,title:r.title,station:r.station,plannedStation:plan.building==='Erection Gantry'?'Prefab Gantry':plan.building,branch:r.gate,seconds:r.s,inputs:i,outputs:o,exact:agrees(plan.inputs,i)&&agrees(plan.outputs,o)}
});
const stages=Array.from({length:9},(_,j)=>({era:j+1,planned:p.recipes.filter(r=>r.era===j+1).length,implemented:ledger.filter(r=>r.era===j+1).length}));
const counts={plannedJobs:p.recipes.length,mappedJobs:ledger.length,originalRates:ledger.filter(row=>row.exact).length,additionalJobs:jobs.length-ledger.length,materials:Object.keys(d.districtMap).filter(k=>p.materials.some(m=>m.id===k)).length,branches:cards.length,roles:new Set(ledger.map(x=>x.plannedStation)).size,machines:d.buildings.length,additionalMachines:plants.length,consolidated:d.removedPlants.length,items:items.length,icons:icons.size,distinctBodiesAndProducts:meshes.size,movingPieces:Object.keys(motion.tracks).length,stages};
fs.writeFileSync(path.join(dest,'coverage.json'),JSON.stringify({counts,ledger,omitted:p.recipes.filter(r=>!ledger.some(t=>t.id===r.id)).map(r=>r.id)},null,2));
fs.copyFileSync(path.resolve(__dirname,'../Design/Overtime.html'),path.join(dest,'Works-register.html'));
console.log(counts);
