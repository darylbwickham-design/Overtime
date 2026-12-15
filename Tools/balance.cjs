'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const c=require('./catalog.cjs'),db=require('./database.cjs');
const loopData=[
 ['Broaches','Broach','DriveShaft','MountBroach DrawShaft WetGrind','Broach LoadedBroach DullBroach','A fixture cuts four shafts from six coils. Wet grinding sends the broach back clean and releases grinding swarf. Sinter it with bronze, or blend it with steel offcuts.'],
 ['Lapping','PolishingPad','OpticalFlat','UsedPad SplitPad','PolishingPad SpentPad','A single pad carries three blanks at a time. Route the pad back to the Assembler. The flats can travel directly to the interferometer shop.'],
 ['Dies','Die','Gear','ChargeDie StampGears DressDie','Die PressKit WornDie','Machining one gear takes two billets. Each pressed gear takes one billet, plus abrasive at the dressing station. A small cutter can run on its own.'],
 ['Racks','EmptyTray','Bearing set','LoadTray Immerse','EmptyTray BearingTray','Dry bronze bearings consume tin. The quench route uses water at the washer and can run on steel alone. Send empty racks back to the works.'],
 ['Filters','FilterFrame','FilterCake','PackFilter StripFilter','FilterFrame LoadedFilter','Wet copper produces a cake you can ship away from the river. Washing it recovers salts for ceramics and twelve ordinary ingots from eight ore. Include both water draws when sizing pumps.'],
 ['Cells','SpentCell','Desc_Motor_C','ChargeCell FitCore ElectroMotor','SpentCell ChargedCell RotorCore','The refinery takes acid and returns water. Charging can stay near the acid supply while motors are assembled elsewhere. One missing cell reduces the available work in transit.']
];
const all=new Map(c.recipes.map(r=>[r.id,r]));
const loops=loopData.map(([title,seed,end,names,keys,note])=>{
 const jobs=names.split(' ').map(id=>all.get(id)),tools=keys.split(' '),i={},o={};
 for(let [j,r] of jobs.entries()){
  assert.equal(r.i[tools[j]],1);assert.equal(r.o[tools[(j+1)%tools.length]],1);
  for(let [k,n] of Object.entries(r.i))i[k]=(i[k]||0)+n;
  for(let [k,n] of Object.entries(r.o))o[k]=(o[k]||0)+n;
 }
 for(let k of tools){assert.equal(i[k],o[k]);delete i[k];delete o[k]}
 for(let k of Object.keys(o)){assert(!i[k]);assert(o[k]>0)}
 assert(o[end]>0&&Object.keys(i).length>0);
 const fill=c.recipes.find(r=>r.o[seed]&&!tools.some(t=>r.i[t]));
 assert(fill);
 const period=Math.max(...jobs.map(j=>j.s)),duration=jobs.reduce((a,j)=>a+j.s,0);
 return {title,seed,end,jobs:jobs.map(j=>j.id),tools,i,o,period,duration,note,fill:fill.id};
});
const dir=path.resolve(__dirname,'../Design');
fs.writeFileSync(path.join(dir,'returns.json'),JSON.stringify(loops,null,2)+'\n');
console.log(loops.map(l=>l.title+' '+l.o[l.end]*60/l.period+'/min').join(', '));
const types=new Set(c.items.map(i=>i.n)),fl=new Set(c.fluids);
for(const r of c.recipes){
 for(let x of [r.i,r.o]){
  assert(Object.keys(x).length);
  for(let [k,n] of Object.entries(x))assert((types.has(k)||c.raw[k])&&n>0&&Number.isInteger(n),r.id+' '+k);
 }
 const b=c.buildings.find(b=>b.n===r.machine);
 if(!b){assert(r.native,r.id);continue;}
 const counts=[false,true].flatMap(f=>[r.i,r.o].map(x=>Object.keys(x).filter(k=>fl.has(k)===f).length));
 counts.forEach((v,j)=>assert(v<=b.ports[j+1],r.id));
}
assert.equal(new Set(c.recipes.map(x=>x.id)).size,c.recipes.length);
assert(c.items.every(a=>a.uses.length||a.stockUses.length||c.phases.some(x=>x.i[a.n])||c.schematics.some(s=>s.i[a.n])), 'Unconsumed material');
module.exports={loops};
