'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const c=require('./catalog.cjs'),proof=require('../Design/cross-check.json');
const steps=c.schematics.filter(s=>!s.t),stock=c.items.slice(180,220),analyses=[];
assert(proof.success&&proof.issues.length===0);
assert.equal(steps.length,61);
assert.equal(new Set(steps.map(s=>s.tree)).size,9);
assert.equal(steps.filter(s=>s.core).length,28);
assert.deepEqual(proof.stats.edges,{local:54,external:45,milestone:36});
assert.deepEqual(stock.map(p=>p.id),require('./Art/parts6.cjs').names);
for(const p of stock){
 assert(p.makes.length&&p.uses.length,p.id+' has no industrial use or source');
 assert.equal(!!p.fluid,c.fluids.includes(p.n),p.n);
}
for(const entry of proof.research){
 assert.equal(entry.core,!!entry.firstRequiredOrder);
 assert(new Set(entry.parents).size===entry.parents.length);
 assert(Object.values(entry.recipes).every(t=>t===entry.tier));
 const s=steps.find(s=>s.id===entry.id);
 if(!s.id.startsWith('Study'))assert(s.recipes.length,s.id);
}
const archive=steps.find(s=>s.id==='Archive');
assert.equal(archive.i['Hard Drive'],1);
assert(steps.filter(x=>x.id.startsWith('Family')).every(x=>x.i.Pattern>0&&x.parent.length));
assert(!proof.proof.Archive&&proof.optionalProof.Archive);
assert(steps.filter(x=>x.core).every(x=>proof.proof[x.id]));
for(const p of c.items.slice(220)){
 assert(p.source||p.makes.length,p.id+' source');
 assert(p.uses.length||p.stockUses.length||steps.some(x=>x.i[p.n]),p.id+' outlet');
}
function line(name,loads,net){
 const balance={};
 for(const [id,machines] of Object.entries(loads)){
  const job=c.recipes.find(r=>r.id===id);assert(job,id);
  for(const [bill,sign] of [[job.i,-1],[job.o,1]])for(const [k,n] of Object.entries(bill)){
   balance[k]=(balance[k]||0)+sign*60*n*machines/job.s;
  }
 }
 const exposed=Object.fromEntries(Object.entries(balance).filter(([,n])=>Math.abs(n)>1e-8));
 assert.deepEqual(exposed,net,name);
 analyses.push({name,loads,net:exposed});
}
line('Brick works',{Elutriate:1,PressBrick:1,FireBrick:2},{Limestone:-60,Water:-80,Coke:-20,LimeMeal:10,Fireclay:40});
line('Return firing cases',{SealCase:2,ShakeOut:1,Reline:1,PinLinks:2},
 {Spindle:-20,Steam:-20,Condensate:20,Clay:-10,CoalFines:-10,StripCoil:-20,Rivets:-80,LeafChain:40});
line('Salt for the ceramics shop',{Soften:1,RechargeBed:1,Crystallise:1},
 {Water:-90,SoftWater:120,Brine:-45,SaltBlock:15});
line('All salt recycled',{Soften:1,RechargeBed:1,Crystallise:1,SaltReturn:1},
 {Water:-120,SoftWater:120,Brine:-15});
line('Coupled glaze and water works',{Soften:1,RechargeBed:1,Crystallise:1,SaltReturn:.5,GlazeMill:1,PorcelainFire:2},
 {Water:-105,SoftWater:60,Brine:-30,Desc_Silica_C:-52.5,Clay:-60,Porcelain:30});
line('Winding shop',{RollFoil:1,CoatStock:1,SpiralWind:2,CloseCan:2},
 {Desc_CopperSheet_C:-20,'Card stock':-30,Varnish:-30,SoftWater:-40,Casing:-40,Bushing:-40,Capacitor:40});
line('Vacuum coating',{ChargeChamber:2,ReleaseMirrors:1},
 {MirrorBlank:-30,Charge:-5,Getter:-5,Mirror:30});
line('Siderite tailings',{ScreenIron:3,WindSand:3,PanTin:2},{Siderite:-180,Crush:210,Grit:50,Cassiterite:10});
line('Copper matte',{RoastMatte:1,CleanCopper:1},{Chalcopyrite:-60,Flux:-15,Water:-60,'Copper ore':75,BlackSand:7.5});
line('Wiring loom',{CableEnds:1,TieLoom:1},{Cable:-20,Rivets:-20,Gauze:-40/3,Loom:40/3});
// Empty-loop start and starvation test. All consumable inlets have enough for
// four cycles. One missing return must stall after the first load.
for(const [load,unload,rebuild,carrier] of [['ChargeChamber','ReleaseMirrors',null,'VacuumBench'],['SealCase','ShakeOut','Reline','Saggar'],['Soften','RechargeBed',null,'Zeolite']]){
 const cycle=[load,unload,rebuild].filter(Boolean).map(key=>c.recipes.find(p=>p.id===key));
 const inside=new Set(cycle.flatMap(r=>Object.keys(r.o)).filter(k=>cycle.some(p=>k in p.i)));
 function simulate(prime,block){
  const store={};for(const item of inside)store[item]=item===carrier?prime:0;
  for(let lap=0;lap<4;lap++)for(const r of cycle){
   for(const [k,n] of Object.entries(r.i))if(inside.has(k)){
    if(store[k]<n)return lap;
    store[k]-=n;
   }
   for(const [k,n] of Object.entries(r.o))if(inside.has(k)&&(!block||k!==carrier))store[k]+=n;
  }
  assert.equal(store[carrier],prime);return 4
 }
 assert.equal(simulate(0,false),0);assert.equal(simulate(1,false),4);assert.equal(simulate(1,true),1);
}
const out={studies:steps.length,project:steps.filter(s=>s.core).length,controls:proof.stats.edges,balances:analyses};
fs.writeFileSync(path.resolve(__dirname,'../Design/research-lines.json'),JSON.stringify(out,null,2)+'\n');
console.log(steps.length+' studies, '+analyses.length+' line balances, 3 unprimed, primed and blocked loops verified.');
