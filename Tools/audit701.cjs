'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const c=require('./catalog.cjs'),db=require('./database.cjs'),proof=require('./cross-check.cjs');
const read=k=>fs.readFileSync(path.join(__dirname,'../Source/Highwater/Private/'+k),'utf8');
const code=read('WorksCatalog.cpp'),solids=read('WorksSolids.inl');
assert(proof.success);
assert(!read('Dispatch.inl').includes('mDisplayName'));
assert(!read('Research.cpp').includes('Phase->mDisplayName='));
for(const r of c.stock.filter(r=>r.kind==='schematic'))assert.equal(r.title,db.steps[r.id].title);
for(const x of c.industrialProducts){
 assert(db.by[x.source]);assert(db.pathOf[x.source]===x.path);
 assert(code.includes('Products.Add(Origin,UHWProduct'+x.id+'::StaticClass())'));
 assert.equal(solids.includes('UHWProduct'+x.id+'::StaticClass(),'),!db.fluid(x.source));
}
for(const name of c.retiredJobs){
 assert(!c.schematics.some(s=>s.recipes.includes(name)));
 assert(!code.includes('GetMutableDefault<UHWMake'+name+'>()->Setup'));
}
for(const x of [...c.recipes,...c.stock,...c.buildings,...c.schematics,...c.phases]){
 for(const key of [...Object.keys(x.i||{}),...Object.keys(x.o||{})])
  assert(!['Limestone','Coal','Banded ore','Desc_IronIngot_C','Desc_CopperIngot_C'].includes(key),x.id+' '+key);
}
const gates={};
for(const s of c.schematics.filter(s=>s.t)){
 assert.equal(c.stock.find(x=>x.path===s.stock).grant,s.id);
 gates[s.title]={recipes:s.recipes,buildings:s.builds,cost:s.i};
}
for(const [id,gate] of Object.entries({MountSection:'Hub11',ExpandSteam:'Hub12',MineIron:'Hub14',GreenWash:'Hub16',PrintedServo:'Hub17'}))assert.equal(c.recipes.find(r=>r.id===id).gate,gate);
const article=n=>c.recipes.find(r=>r.id===n);
assert.deepEqual(article('Crush').i,{Siderite:4});
assert.deepEqual(article('Meal').i,{Marl:6});
assert.deepEqual(c.stock.find(r=>r.id==='Recipe_Concrete_C').i,{LimeMeal:3});
assert.deepEqual(article('WireRod').i,{Copper:3});
assert(code.includes('TEXT("P_DrawnBars")'));
const external=[...new Set([...code.matchAll(/FItemAmount\((Base\w+),/g)].map(m=>m[1]))];
const summary={products:c.industrialProducts.length,solids:c.industrialProducts.filter(x=>!db.fluid(x.source)).length,workshopRecipes:c.recipes.length,stockTargets:c.stock.length,grants:Object.keys(gates).length,reachablePhases:proof.phases.length};
fs.writeFileSync(path.join(__dirname,'../Design/audit701.json'),JSON.stringify({summary,external,gates,products:c.industrialProducts},null,2));
console.log(summary);
