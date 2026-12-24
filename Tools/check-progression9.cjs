'use strict';
// Run with node Tools/check-progression9.cjs. Add --compiled after codegen.
const assert=require('node:assert/strict');
const d=require('./catalog.cjs'),db=require('./database.cjs');
const x=require('./cross-check.cjs');
assert(x.success,JSON.stringify({issues:x.issues,main:x.base,extra:x.withResearch}));
assert.deepEqual(x.phases.map(p=>p.tier),[2,4,6,8,9]);
const jobs=new Map(d.recipes.map(r=>[r.id,r]));
const plants=new Map(d.buildings.map(b=>[b.id,b]));
const rigs={...require('../Design/rigs.json'),...require('../Design/district-rigs.json').rigs};
const aliases=new Map(d.motionAliases.map(a=>[a.id,a]));
const seen=new Set(), stationJobs=new Map(),grants=new Map();
assert.equal(jobs.size,d.recipes.length);
assert.equal(plants.size,d.buildings.length);
assert.equal(aliases.size,d.motionAliases.length);
assert.equal(d.workshopRoutes.filter(r=>r.stock).length,58);
assert.equal(d.workshopRoutes.filter(r=>!r.stock).length,32);
assert(!d.recipes.some(r=>r.hand));
assert(!d.redirects.some(r=>r.manual.includes('BP_WorkBenchComponent_C')));
assert(d.retire.some(r=>r.id==='Recipe_WorkBench_C'));
assert(!d.retire.some(r=>r.id==='Recipe_Workshop_C'));
assert(x.proof.Build_Workshop_C&&!x.proof.Build_WorkBench_C);
assert.deepEqual(Object.values(x.controls.workshopTutorial),[0,0,0,0,0,0]);
const equipment='BP_WorkshopComponent_C';
for(const plan of Object.values(db.plans).filter(p=>p.at.includes(equipment))){
 const redirect=d.redirects.find(r=>r.id===plan.id);
 assert(!redirect||redirect.manual.includes(equipment),plan.id);
 assert(!d.retire.some(r=>r.id===plan.id),plan.id);
}
const routeTable=[];
const research=Object.entries(db.by).filter(([key])=>key.startsWith('Research_')).map(([key,r])=>({
 name:r.mDisplayName||key,plans:JSON.stringify(r.mUnlocks||[])
}));
const norm=bill=>Object.fromEntries(Object.entries(bill).map(([k,v])=>{
 const raw=d.raw[k]?d.raw[k].split('/').at(-1)+'_C':k;
 return [d.canonical[raw]||raw,v];
}));
for(const link of d.workshopRoutes){
 const r=link.stock?{...db.plans[link.id],...d.stock.find(x=>x.id===link.id)}:jobs.get(link.id);
 assert(plants.get(link.to)?.field,link.id);
 const unlocks=link.stock?Object.values(db.steps).filter(s=>s.grants.includes(link.id)).map(s=>s.title):
  [d.schematics.find(s=>s.id===r.gate)?.title];
 if(link.stock&&!unlocks.length)for(const s of research)if(s.plans.includes(link.id))unlocks.push('MAM — '+s.name);
 assert(unlocks.length&&unlocks.every(Boolean),link.id+' has no unlock');
 routeTable.push([r.title,link.id,unlocks.join(' / '),plants.get(link.to).title]);
 assert(Object.keys(r.i).length<=4&&Object.keys(r.o).length<=5,link.id);
 assert(![...Object.keys(r.i),...Object.keys(r.o)].some(k=>d.fluids.includes(k)||db.fluid(k)),link.id);
 if(link.order){
  const order=jobs.get(link.order);
  assert.deepEqual(norm(order.i),norm(r.i),link.id);
  assert.deepEqual(norm(order.o),norm(r.o),link.id);
  if(link.stock){
   const gate=d.stock.find(s=>s.grant===order.gate).id;
   if(d.nativeLessons?.[link.id]){
    assert(d.training.indexOf(gate)>0&&d.training.indexOf(gate)<=d.training.indexOf(d.nativeLessons[link.id]),link.id);
   }else assert(db.steps[gate].grants.includes(link.id),link.id);
  }
 }
}
if(process.argv.includes('--write-routes')){
 const fs=require('node:fs'),file=require('node:path').join(__dirname,'../Design/bench-free.md');
 const intro=fs.readFileSync(file,'utf8').split('| Recipe | ID | Unlock | Workshop |')[0];
 const table=routeTable.sort((a,b)=>a[3].localeCompare(b[3])||a[0].localeCompare(b[0])).map(row=>'| '+row.join(' | ')+' |');
 fs.writeFileSync(file,intro+'| Recipe | ID | Unlock | Workshop |\n|---|---|---|---|\n'+table.join('\n')+'\n');
}
for(const s of d.schematics)for(const id of s.recipes){
 assert(!grants.has(id),'Duplicate grant '+id);
 grants.set(id,s.id);
}
function audit(id,r,b){
 assert(b&&Number.isFinite(r.s)&&r.s>0,id);
 assert(!seen.has(id),id);seen.add(id);
 if(b.field)return;
 if(!stationJobs.has(b.id))stationJobs.set(b.id,new Set());
 stationJobs.get(b.id).add(id);
 const a=aliases.get(id);
 if(a)assert.equal(a.to,b.id,'Wrong motion station '+id);
 const asset=rigs[b.id];
 if(asset.some(p=>p.recipes?.length)){
  assert(asset.some(p=>p.recipes?.some(q=>'HWMake'+q===id||q===a?.motion)),'No matching tool '+id);
 }
}
for(const r of d.recipes){
 const b=d.buildings.find(b=>b.n===r.machine);
 assert.equal(grants.get(r.id),r.gate,r.id);
 assert.equal(r.station,b.title,r.id);
 if(r.hand||b.field)assert(![...Object.keys(r.i),...Object.keys(r.o)].some(k=>d.fluids.includes(k)),r.id);
 audit('HWMake'+r.id,r,b);
}
for(const r of d.redirects)
 audit(r.id,{...db.plans[r.id],...d.stock.find(s=>s.id===r.id)},plants.get(r.to));
for(const b of d.buildings)if(b.ports[0]>0)assert(stationJobs.has(b.id),b.id+' has no jobs');
if(process.argv.includes('--compiled')){
 const rows=require('node:fs').readFileSync(require('node:path').join(__dirname,'../Source/Highwater/Private/WorksMotion.inl'),'utf8');
 const mapped=new Set();
 for(const [,id,filter] of rows.matchAll(/^\{TEXT\("(\w+)"\).*TEXT\("(\|[^"]+\|)"\)\},/gm)){
  for(const key of filter.split('|').filter(Boolean)){
   assert(stationJobs.get(id)?.has(key),'Obsolete motion '+id+' '+key);
   mapped.add(key);
  }
 }
 for(const [id,keys] of stationJobs)if(rigs[id].some(p=>p.recipes?.length))
  for(const key of keys)assert(mapped.has(key),'Missing motion '+id+' '+key);
}
const rate=(r,k)=>(r.o[k]??r.i[k])*60/r.s;
const iron=d.stock.find(r=>r.id==='Recipe_IngotIron_C');
assert.equal(rate(jobs.get('Crush'),'Crush'),60);
assert.equal(rate(iron,'Crush'),60);
assert.equal(rate(iron,'Iron'),40);
assert.equal(grants.get('StarterScreen'),'Hub1');
assert.equal(grants.get('ScreenIron'),'Hub4');
assert.equal(grants.get('BauxiteScreen'),'Hub8');
assert.equal(rate(jobs.get('StarterScreen'),'Crush'),60);
assert.equal(rate(jobs.get('ScreenIron'),'Crush'),70);
for(const id of ['Sheet','Channel','Spindle','Gear','Flywheel','Rivets','WireRod']){
 const press=jobs.get('Field'+id),industrial=jobs.get(id);
 assert.deepEqual(press.i,industrial.i);assert.deepEqual(press.o,industrial.o);
 assert(press.s>industrial.s,id);
}
require('./check-workshop6.cjs');
console.log(seen.size+' jobs including redirects, '+plants.size+' buildings, '+x.stats.branches+' research branches, 5 phase deliveries verified.');
