'use strict';
// Replay finished catalogue edits, independently of the order in which the
// plant, stock and specialist recipes were added. Node only. Writes no files.
const assert=require('node:assert/strict');
const c=require('./catalog.cjs'),db=require('./database.cjs'),cross=require('./cross-check.cjs');
const {selectedStock}=require('./fixture.cjs');
assert(cross.success,JSON.stringify(cross.issues));
const machines=new Map(c.buildings.map(b=>[b.id,b]));
const stock=new Map(c.stock.filter(r=>r.kind==='recipe').map(r=>[r.id,r]));
const routes=new Map(c.redirects.map(r=>[r.id,r]));
const aliases=new Map(c.motionAliases.map(m=>[m.id,m]));
const old=new Map(c.retire.map(row=>[row.from,row]));
const plans=Object.values(db.plans).filter(p=>p.at.some(a=>a.startsWith('Build_')));
assert.equal(plans.length,291,'Reconcile the installed game recipe extract');
assert.equal(routes.size,plans.length);
assert.equal(old.size,11);
assert.equal(aliases.size,c.motionAliases.length);
let manual=0;
for(const [id,r] of old){
 const p=db.plans[r.id];
 assert(p.build&&p.path===r.path&&p.o[id.replace(/^Build_/,'Desc_')],id);
 assert(!stock.has(r.id),r.id+' still gets a construction bill');
}
const checkPorts=(id,r,i,o)=>{
 const b=machines.get(r.to);
 assert(b&&b.ports[0]>0,id);
 assert.equal(r.station,b.title,id);
 assert.equal(r.gate,'Hub'+b.gate,id);
 const count=q=>Object.keys(q).filter(k=>c.fluids.includes(k)||db.fluid(k)).length;
 const need=[Object.keys(i).length-count(i),Object.keys(o).length-count(o),count(i),count(o)];
 assert.deepEqual(r.need,need,id+' port metadata');
 assert(need.every((v,j)=>v<=b.ports[j+1]),id);
};
for(const p of plans){
 const r=routes.get(p.id),mod=stock.get(p.id);
 assert(r&&r.path===p.path&&old.has(r.from)&&p.at.includes(r.from),p.id);
 assert.deepEqual(r.manual,p.at.filter(k=>k.startsWith('BP_')),p.id);
 manual+=r.manual.length;
 assert.deepEqual(p.at.filter(k=>k.startsWith('Build_')&&k!==r.from),r.duplicateFrom?[r.duplicateFrom]:[],p.id);
 if(r.motion)assert.deepEqual(aliases.get(p.id),{id:p.id,to:r.to,motion:r.motion},p.id);
 checkPorts(p.id,r,mod?.i||p.i,mod?.o||p.o);
}
assert.equal(manual,76);
assert.deepEqual(new Set(selectedStock.map(r=>r.from)),new Set(old.keys()),'Fixture missing an original producer');
assert.deepEqual(new Set(selectedStock.map(r=>r.to)),new Set(c.redirects.map(r=>r.to)),'Fixture missing a replacement');
const jobs=new Map(c.recipes.map(r=>[r.id,r]));
for(const r of c.recipes){
 assert(!r.native&&!r.also,r.id);
 const b=c.buildings.find(b=>b.n===r.machine);
 assert(b&&b.title===r.station,r.id);
 const a=aliases.get('HWMake'+r.id);
 if(a)assert.equal(a.to,b.id,r.id);
}
for(const route of c.migrated)assert.equal(jobs.get(route.id).machine,machines.get(route.to).n,route.id);
for(const [group,items] of Object.entries(c.processPlants)){
 for(const id of items)assert(cross.proof['automated:'+id],group+' missing '+id);
}
// Match full-speed machine counts without rounding. Only normalize untouched
// stock liquid amounts, which the game stores in litres.
function rate(id,item,end){
 const p=db.plans[id],m=stock.get(id),r=jobs.get(id);
 const edited=r?.[end]||m?.[end],a=(edited||p[end])[item];
 assert(a>0,id+' missing '+item);
 return a*60/(r?.s||m?.s||p.s)/(!edited&&db.fluid(item)?1000:1);
}
const make=(id,item)=>rate(id,item,'o'),take=(id,item)=>rate(id,item,'i');
const tie=(a,b,item,n=1,m=1)=>assert.equal(n*make(a,item),m*take(b,item),a+' -> '+b+' '+item);
tie('FeedWater','FeedHeat','DryCrude',1,2);
tie('FeedWater','FeedHeat','Water',1,2);
tie('FeedHeat','CutCrude','HotCrude',2);
assert.equal(make('CutCrude','Naphtha'),take('Beads','Naphtha')+take('Latex','Naphtha'));
tie('Beads','Recipe_Plastic_C','Pellet');
tie('Latex','Recipe_Rubber_C','Gum');
tie('Meal','Recipe_Concrete_C','LimeMeal');
tie('WireRod','Recipe_Wire_C','CuRod',1,2);
tie('QuartzSaw','CopperLap','LensBlank');
tie('CopperLap','Recipe_CrystalOscillator_C','OpticalFlat',1,5);
tie('FormJacket','Recipe_FusedModularFrame_C','Jacket',1,2);
tie('Graphitise','Recipe_Diamond_C','GraphiteRod',6);
tie('Recipe_Diamond_C','Recipe_TimeCrystal_C','Desc_Diamond_C',2,5);
tie('Prism','Recipe_TimeCrystal_C','Prism',6,5);
tie('Recipe_TimeCrystal_C','Recipe_TemporalProcessor_C','Desc_TimeCrystal_C',5,2);
tie('Recipe_TemporalProcessor_C','Recipe_DarkMatter_C','Desc_DarkEnergy_C',2,1);
console.log('Verified '+routes.size+' stock routes, '+manual+' hand stations, '+jobs.size+' custom jobs, '+old.size+' retired plans and 16 production ratios.');
