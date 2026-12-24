'use strict';
// A forward proof. A recipe is evidence only after its unlock, inputs and an
// actual place to craft it are available. Cycles without an independent source
// cannot start themselves. A second run audits optional research separately.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {by, steps, plans, fluid} = require('./database.cjs');
const data = require('./catalog.cjs');
const rift=process.argv.includes('--expedition')?require('./rift-tiers.cjs'):null;
if(rift){
 for(const card of data.schematics.filter(s=>s.works)){
  const id=card.id.replace(/ /g,'');
  const tier=rift.get(id)||[...rift].find(([key])=>key.toLowerCase()===id.toLowerCase())?.[1];
  assert(tier,'Unscheduled '+id);
  card.t=tier;
 }
 data.nativeLessons.Recipe_ObjectScanner_C=data.training[4];
 for(const type of ['Foundation','Ramp'])for(const height of [1,2,4])
  data.nativeLessons['Recipe_'+type+'_8x'+height+'_01_C']=data.training[5];
 data.nativeLessons.Recipe_Mam_C=data.training[6];
}
const edits = new Map(data.stock.map(x => [x.id, x]));
const retired = new Set(data.retire.map(row=>row.id));
const oldMachines = new Set(data.retire.map(row=>row.from));
const doors = new Map(data.redirects.map(r=>[r.id,r]));
const plants = new Map(data.buildings.map(b=>[b.id,b]));
assert.equal(retired.size,data.workshopRoutes?12:11,'Retired construction plans');
assert.equal(doors.size,data.redirects.length,'Duplicate stock redirects');
assert.equal(data.recipes.filter(r=>r.native||r.also).length,0,'Unconverted jobs');
const sites=new Map((data.siteKits||[]).map(q=>[q.id,q]));
const stepsByID = new Map(data.schematics.map(s => [s.id, s]));
assert.equal(edits.size, data.stock.length, 'Duplicate stock target');
for (const change of data.stock) {
  const source = (change.kind==='recipe'?plans:steps)[change.id];
  assert(source && source.path===change.path,'Stock class mismatch for '+change.id);
}
const alias = k => {const id=data.raw[k]?data.raw[k].split('/').at(-1)+'_C':k;return data.canonical[id]||id};
const keys = b => Object.keys(b || {}).map(alias);
const liquid = k => fluid(alias(k)) || data.fluids.includes(k);
const issue = [];
const portChecks = [];
const counts = (i,o) => [i,o].flatMap(b => {
  const kk = Object.keys(b), f = kk.filter(liquid).length;
  return [kk.length-f, f];
});
// The Docs connection arrays are blank. Use the maximum actually demonstrated
// by unmodified recipes on each native producer, including its alternatives.
// Alternatives inform port capacity only and cannot supply campaign items.
const limits = {};
for (const p of Object.values(plans)) for (const at of p.at.filter(a=>a.startsWith('Build_'))) {
  const n = counts(p.i,p.o);
  limits[at] = n.map((v,j)=>Math.max(v,limits[at]?.[j]||0));
}
for (const b of data.buildings) {
  const [,i,o,f,g] = b.ports;
  if(b.field)assert.deepEqual(b.ports,[0,0,0,0,0]);
  // FieldStand::EnsureTrays resizes for the selected recipe.
  limits[b.n] = b.field?[4,0,5,0]:[i,f,o,g];
}
function fits(id,at,i,o) {
  const use = counts(i,o), max = limits[at];
  const ok = max && use.every((v,j)=>v<=max[j]);
  if (!ok) issue.push({portLimit:id,at,use,max});
  portChecks.push({id,at,use,ok});
  return ok;
}
const rules = [], cards = [], stockPlans = new Set(), machineProof = new Set();
const add = (out,inputs,stage=0,optional=false) => rules.push({out,inputs:[...new Set(inputs)],stage,optional});
const ids = (value,pattern) => [...String(value||'').matchAll(pattern)].map(m=>m[1]);
const recipe = id => 'plan:'+id;
const done = id => 'made:'+id;
const phase = n => 'phase:'+n;
const unlock = s => {
  for (const id of s.grants) {
    if (retired.has(id)||id.startsWith('Recipe_Alternate_')||edits.get(id)?.alternate) continue;
    stockPlans.add(id);
    add(recipe(id),[process.argv.includes('--expedition')&&data.nativeLessons?.[id]||s.id]);
  }
  const grant = edits.get(s.id)?.grant;
  if (grant) {
    if (stepsByID.get(grant)?.stock!==s.path) issue.push({wrongMilestone:s.id,grant});
    add(grant,[s.id]);
  }
};

const start = 'Schematic_StartingRecipes_C';
const tutorial = 'Schematic_Tutorial5_C';
const hub = 'Build_TradingPost_C', power = 'Power connection', pipe = 'Build_Pipeline_C';
add(start,[]);
add('BP_BuildGun_C',[]);
if(!data.workshopRoutes){
 add('BP_WorkBenchComponent_C',[hub]);
 add('BP_WorkBenchComponent_C',['Build_WorkBench_C']);
}
add('BP_WorkshopComponent_C',['Build_Workshop_C']);
add(power,[hub,'Build_PowerLine_C','Desc_Wood_C','Schematic_Tutorial1_5_C']);
for (const s of Object.values(steps)) {
  if (!(s.id===start || ['EST_Tutorial','EST_Milestone'].includes(s.type))) continue;
  if (s.id!==start) {
    const needed = [hub, ...keys(edits.get(s.id)?.i || s.i)];
    for (const dep of by[s.id].mSchematicDependencies) {
      const parents = ids(dep.mSchematics,/\.(Schematic_[-\w]+_C)'/g);
      if (!parents.length || (parents.length>1 && dep.mRequireAllSchematicsToBePurchased!=='True'))
        throw Error('Unhandled dependency on '+s.id);
      needed.push(...parents);
    }
    if (s.tier>0) needed.push(tutorial);
    if (!rift&&s.tier>2) needed.push(phase(Math.floor((s.tier-1)/2)));
    add(s.id,needed,rift?.get(s.id)??s.tier);
  }
  cards.push(s);
  unlock(s);
  for (const child of ids(JSON.stringify(by[s.id].mUnlocks),/\.(Schematic_[-\w]+_C)'/g)) {
    assert(steps[child],child);
    add(child,[s.id,...keys(steps[child].i)]);
    unlock(steps[child]);
  }
}

// Only the following MAM paths are admitted as independent sources. Include
// their real research payments and predecessor branches, not free outputs.
const mam = {
  Quartz_0:null, Quartz_1_1:'Quartz_0', Quartz_1_2:'Quartz_0', Quartz_2:'Quartz_1_1',
  Caterium_0:null, Caterium_1:'Caterium_0', Caterium_2:'Caterium_1', Caterium_3:'Caterium_2',
  Caterium_4_1:'Caterium_3', Caterium_5:'Caterium_4_1',
  Mycelia_1:null, Mycelia_2:'Mycelia_1', Mycelia_GasMask:'Mycelia_2'
};
for (const [branch,parent] of Object.entries(mam)) {
  const id = 'Research_'+branch+'_C', s = by[id];
  assert(s,id);
  const need = ['Build_Mam_C',...ids(s.mCost,/\.(\w+_C)'/g).map(alias)];
  if(parent) need.push('Research_'+parent+'_C');
  add(id,need,1);
  unlock({id,grants:ids(JSON.stringify(s.mUnlocks),/\.(Recipe_\w+_C)'/g)});
}

function field(kind){const id='Desc_'+kind+'_C';return data.items.find(x=>x.source===id)?.n||id}
for(const kind of ['OreIron','OreCopper','Stone','Leaves','Wood']) add(field(kind),[]);
for(const [kind,t] of Object.entries({RawQuartz:1,OreGold:1,Mycelia:1,Coal:3,Sulfur:3,OreBauxite:7,OreUranium:7,SAM:9})) {
  const prerequisites = kind==='Mycelia'?[tutorial]:['Build_MinerMk1_C',power];
  if (t>2) prerequisites.push(phase(Math.floor((t-1)/2)));
  add(field(kind),prerequisites,t);
}

add('Desc_HardDrive_C',[tutorial],1,true);
for (const [kind,need] of Object.entries({Water:['WaterPump'],LiquidOil:['OilPump'],NitrogenGas:['FrackingSmasher','FrackingExtractor']}))
  add('Desc_'+kind+'_C',[power,pipe,...need.map(n=>'Build_'+n+'_C')]);
for (const [rod,waste] of [['NuclearFuelRod','NuclearWaste'],['PlutoniumFuelRod','PlutoniumWaste']])
  add('Desc_'+waste+'_C',['Build_GeneratorNuclear_C','Desc_'+rod+'_C','Desc_Water_C',power]);

function manufacture(id,i,o,at,build) {
  for (const list of [i,o]) {
    const names = keys(list);
    if (new Set(names).size!==names.length) issue.push({duplicateItem:id,list});
    if (Object.values(list).some(n=>!Number.isSafeInteger(n)||n<=0)) issue.push({invalidAmounts:id,list});
  }
  const x=data.recipes.find(r=>r.id===id);
  const needs = [recipe(id),...keys(i),...x?.node?[alias(x.node)]:[],...x?.route?keys(o):[]];
  for (const station of at) {
    const machine = station.startsWith('Build_') || !station.startsWith('BP_');
    if (machine && !fits(id,station,i,o)) continue;
    const prerequisites = [...needs,station];
    if (machine) {
      if(!plants.get(station)?.field) prerequisites.push(power);
      if ([...Object.keys(i),...Object.keys(o)].some(liquid)) prerequisites.push(pipe);
      // A hand-fed alternative must never prove a powered production line.
      const key = (plants.get(station)?.field && x?.machine!==station?'workshop:':'automated:')+id;
      add(key,prerequisites);
      if (station!=='Build_AutomatedWorkBench_C'&&!plants.get(station)?.field) machineProof.add(id);
    }
    add(done(id),prerequisites);
  }
  if(x?.route)return; // Two filters. No local transformation.
  for (const k of keys(o)) add(build?k.replace(/^Desc_/,'Build_'):k,[done(id)]);
}
for (const id of stockPlans) {
  const original = plans[id];
  if(!original){issue.push({unknownStockPlan:id});continue;}
  const p = {...original,...edits.get(id)};
  if(rift&&id==='Recipe_ObjectScanner_C')p.i={Sheet:2,Rivets:6,Wire:12};
  const redirect=doors.get(id);
  const producers=redirect?[plants.get(redirect.to).n,...redirect.manual]:p.at;
  if(redirect?.workshop)producers.push(redirect.workshop);
  manufacture(id,p.i,p.o,p.build?['BP_BuildGun_C']:producers,p.build);
}
// The main path never assumes optional recipes. Verify actual port capacity
// of these recipes too without treating an optional unlock as free progress.
for(const p of Object.values(plans)){
  if(!p.at.some(a=>a.startsWith('Build_')))continue;
  const redirect=doors.get(p.id);
  assert(redirect&&p.at.includes(redirect.from)&&oldMachines.has(redirect.from),p.id+' missing stock route');
  const machine=plants.get(redirect.to);
  assert(machine&&machine.ports[0]>0,redirect.to);
  if(!stockPlans.has(p.id)){
    const job={...p,...edits.get(p.id)};
    fits(p.id,machine.n,job.i,job.o);
  }
}
for (const s of data.schematics) {
  if(s.works)add(s.id,[hub,tutorial,...s.parent,...keys(s.i),...(!rift&&s.t>2?[phase(Math.floor((s.t-1)/2))]:[])],s.t);
  if (!s.t) add(s.id,['Build_Mam_C',...s.parent,...keys(s.i)],0,!s.core);
  for(const id of s.recipes) {
    assert.equal(data.recipes.find(x=>x.id===id)?.gate,s.id,'Recipe gate '+id);
    add(recipe(id),[process.argv.includes('--expedition')&&data.nativeLessons?.[id]||s.id]);
  }
  for(const id of s.builds) {
    assert.equal(data.buildings.find(x=>x.id===id)?.milestone||'Hub'+data.buildings.find(x=>x.id===id)?.gate,s.id,'Building gate '+id);
    add('permit:'+id,[s.id]);
  }
}
for (const b of data.buildings) add(b.n,['permit:'+b.id,'BP_BuildGun_C',...keys(b.i)]);
for (const r of data.recipes) manufacture(r.id,r.i,r.o,[r.machine,...r.workshop?[r.workshop]:r.hand?['BP_WorkBenchComponent_C']:[]],false);
for (const p of data.phases) {
  const req = ['Build_SpaceElevator_C',...keys(p.i)];
  if (p.index>1) req.push(phase(p.index-1));
  add(phase(p.index),req,Math.min(2*p.index,9));
}

function solve(optional, allowed=null, excluded=new Set()) {
  const proof = new Map(), tiers = [];
  for (let stage=0;stage<=9;stage++) {
    let added = true;
    while(added) {
      added=false;
      for (const row of rules) {
        if (proof.has(row.out)||row.stage>stage||excluded.has(row.out)) continue;
        if (row.optional && (!optional || (allowed&&!allowed.has(row.out)))) continue;
        if (row.inputs.every(k=>proof.has(k))) {
          proof.set(row.out,{tier:stage,from:row.inputs});
          added=true;
        }
      }
    }
    const unlocked = [...proof.keys()].filter(k=>proof.get(k).tier===stage);
    const blocked = cards.filter(s=>s.tier===stage && !proof.has(s.id)).map(s=>s.id);
    const phases = data.phases.filter(p=>Math.min(p.index*2,9)===stage && !proof.has(phase(p.index)));
    tiers.push({tier:stage,unlocked:unlocked.filter(k=>steps[k]||stepsByID.has(k)||k.startsWith('phase:')),blocked,blockedPhase:phases.map(p=>p.index)});
  }
  // Replay in discovery order. Every link in this particular proof must point
  // backwards, even if other production choices would create recycling loops.
  const replay = new Set();
  for (const [result,rule] of proof) {
    assert(rule.from.every(k=>replay.has(k)&&proof.get(k).tier<=rule.tier),result);
    replay.add(result);
  }
  if (allowed || excluded.size) return proof;
  const missing = names=>[...new Set(names)].filter(k=>!proof.has(k));
  const requested = new Set([...stockPlans,...data.recipes.filter(r=>optional||
    ((r.gate.startsWith('Hub')||stepsByID.get(r.gate)?.core) && !keys(r.i).includes('Desc_HardDrive_C'))).map(r=>r.id)]);
  const gaps = {
    phases:missing(data.phases.map(p=>phase(p.index))),
    schematics:missing([...cards.map(s=>s.id),...data.schematics.filter(s=>optional||s.t||s.core).map(s=>s.id)]),
    buildings:missing(data.buildings.map(b=>b.n)),
    changes:missing(data.stock.filter(p=>!p.alternate&&!retired.has(p.id)&&
      !(p.build&&sites.has(p.id)&&!stockPlans.has(p.id))).map(p=>p.kind==='recipe'?done(p.id):p.id)),
    recipes:missing(Array.from(requested,done)),
    automatic:missing([...machineProof].filter(id=>requested.has(id)).map(id=>'automated:'+id)),
    items:optional ? missing(data.items.map(x=>x.n)) : []
  };
  const unresolved={};
  function trace(k) {
    if (proof.has(k)||k in unresolved) return;
    const options=rules.filter(r=>r.out===k && (optional||!r.optional));
    unresolved[k]=options.map(r=>missing(r.inputs));
    for (const list of unresolved[k]) list.forEach(trace);
  }
  Object.values(gaps).flat().forEach(trace);
  return {tiers,gaps,unresolved,proof};
}
if(process.argv.includes('--expedition')){
 const campaign=require('../Design/expedition.json');
 // Check the bootstrap before treating the HUB as reachable in the route audit.
 const readSource=name=>fs.readFileSync(path.join(__dirname,'../Source/Highwater/Private',name),'utf8');
 const landing=readSource('Works.cpp');
 const kitBill='{FItemAmount(UHWOutpostKit::StaticClass(),1)}';
 assert(landing.includes('auto* Kit=UHWOutpostKit::StaticClass()')&&landing.includes('Stack=FInventoryStack(1,Kit)'), 'Pod must yield one Outpost Kit');
 assert(landing.includes('!Have&&Bag->AddStack(FInventoryStack(1,Kit)'), 'Missing skipped onboarding kit');
 assert(landing.includes('GetMutableDefault<UHWPlaceOutpost>()->Setup(TEXT("Outpost"),'+kitBill+','), 'Outpost must cost only one kit');
 assert(readSource('WorksCatalog.cpp').includes('Recipe_TradingPost.Recipe_TradingPost_C"), '+kitBill+','), 'Native starter bill differs from Outpost');

 const drills=[...fs.readFileSync(path.join(__dirname,'../Source/Highwater/Private/MineHead.cpp'),'utf8')
  .matchAll(/\{(\d+),UHWDrill(\w+)::StaticClass\(\),UHWPart(\w+)::StaticClass/g)];
 const ores=new Set(data.items.filter(x=>x.host).map(x=>x.n));
 assert.equal(drills.length,ores.size);
 for(const [,gate,job,ore] of drills){assert.equal(job,ore);assert(ores.has(ore));}
 const removed=new Set(['Build_MinerMk1_C','Build_MinerMk2_C','Build_MinerMk3_C','BP_ItemDescriptorPortableMiner_C','Build_WorkBench_C']);
 assert(!edits.get('Recipe_DroneTransport_C').i.BP_ItemDescriptorPortableMiner_C);

 const progression=new Set([hub,'Build_SpaceElevator_C',...campaign.filter(r=>r[1]>=0).map(r=>stepsByID.get('Hub'+r[1]).stock.split('.').pop()),...Array.from({length:5},(_,i)=>phase(i+1)),...Object.keys(steps).filter(k=>k.startsWith('Schematic_Tutorial'))]);
 const extras=Object.fromEntries(Object.entries(require('../Design/rift-trials.json')).map(([idx,bill])=>[idx,Object.fromEntries(Object.entries(bill).map(([id,n])=>[data.items.find(i=>i.id===id).n,n]))]));

 const schedule=campaign.flatMap(([name,h,p],idx)=>{
  if(idx===1)return data.training.slice(1).map((id,j)=>[idx,edits.get(id).title,edits.get(id).grant,0,j+1]);
  return [[idx,name,idx===2?'commission':'Hub'+h,p,0]];
 });
 assert.deepEqual(schedule.slice(1,4).map(row=>stepsByID.get(row[2]).builds[0]),['FieldCrusher','FieldFurnace','FieldPress']);
 assert.equal(data.commission.Desc_WAT2_C,1);
 assert.equal(data.training.length,7);
 // The recorded tutorial quotes actual quantities, including two batches
 // of crusher feed and the split of eight billets between sheet and rivets.
 const bills=data.training.slice(1).map(key=>edits.get(key).i);
 assert.deepEqual(bills,[{Siderite:4},{Crush:6},{Iron:4},{Sheet:4,Rivets:8},
  {Spindle:4,Wire:12},{Gear:4,Desc_Cement_C:10,Cable:8}],'Review the spoken training orders');
 const batch=id=>data.recipes.find(r=>r.id===id);
 assert.equal(2*batch('FieldCrush').o.Crush,bills[1].Crush+2);
 assert.equal(bills[2].Iron/batch('FieldIron').o.Iron*batch('FieldIron').i.Crush,6);
 assert.equal(bills[3].Sheet/batch('FieldSheet').o.Sheet*batch('FieldSheet').i.Iron,6);
 assert.equal(bills[3].Rivets/batch('FieldRivets').o.Rivets*batch('FieldRivets').i.Iron,2);
 assert.deepEqual(data.commission,{Sheet:16,Gear:8,Wire:30,Core:4,Desc_WAT2_C:1},'Review the spoken Rift I bill');
 // Work backwards in whole workshop batches. Pool the billet requirement
 // before rounding, and keep the core samples out of the crushing line.
 function workshopFeed(bill){
  const needs={...bill};
  for(const key of ['Sheet','Gear','Rivets','CutCore','Wire','WireRod','Copper','CopperBreak','Iron','Crush']){
   const plan=batch('Field'+key);
   const [[output,qty]]=Object.entries(plan.o);
   if(!needs[output])continue;
   const runs=Math.ceil(needs[output]/qty);
   delete needs[output];
   for(const [input,n] of Object.entries(plan.i))needs[input]=(needs[input]||0)+runs*n;
  }
  return needs;
 }
 assert.deepEqual(workshopFeed(data.commission),{Siderite:76,Chalcopyrite:16,Desc_WAT2_C:1});
 assert.deepEqual(workshopFeed({Sheet:2,Rivets:6,Wire:12}),{Siderite:12,Chalcopyrite:8});

 // Remove each study in turn to find its first unavoidable delivery.
 // Only a positive proof of availability lets the next technology open.
 const coreOnly=process.argv.includes('--core-only');
 function route(excluded){
 const available=new Set([hub,start,'Desc_WAT2_C']);
 let tier=0,spheres=0;
 for(const [idx,name,key,p,lesson] of [...schedule,[campaign.length,'Postgame']]){
  if(idx===2)tier=1;
  for(const [,gate,,ore] of drills)if(idx>=Number(gate)){
   if(lesson&&((ore==='Chalcopyrite'&&lesson<=4)||(ore==='Marl'&&lesson<=5)))continue;
   available.add(ore);
  }

  let changed=true;
  while(changed){
   changed=false;
   for(const {out,stage,inputs,optional} of rules){
    if(out===excluded)continue;
    if(coreOnly&&(optional||out==='Hard Drive'||out==='Desc_HardDrive_C'))continue;
    if(stage>tier||progression.has(out)||available.has(out)||removed.has(out)||ores.has(out))continue;
    if(idx<3&&['Breaker','Hearth','Roll stand','Tool bench','Fitting table'].includes(out))continue;
    if(out===power&&!available.has('Build_GeneratorBiomass_Automated_C'))continue;
    if(inputs.every(k=>available.has(k))){available.add(out);changed=true}
   }
  }
  if(!excluded&&process.argv.includes('--timing')&&idx<campaign.length){
   for(const label of require('../Design/journey.json')[idx].slice(1))
    assert(available.has('Industry'+label.replaceAll(' ','')), 'Unavailable production hint at '+idx+': '+label);
  }
  if(!excluded&&process.argv.includes('--timing')&&(idx===campaign.length||campaign[idx][1]<0)){
   const scheduled=data.schematics.filter(s=>s.works&&s.t===tier);
   const late=scheduled.filter(s=>!available.has(s.id));
   const locked=s=>rules.filter(r=>r.out===s.id).flatMap(r=>r.inputs.filter(i=>!available.has(i)));
   const open=cards.filter(s=>rift.get(s.id)===tier&&!available.has(s.id));
   console.log('Tier',tier,'scheduled:',scheduled.length+cards.filter(s=>rift.get(s.id)===tier).length,
    'late:',[...late,...open].map(s=>s.id+' needs '+locked(s).join('+')).join('; '));
   assert.equal(late.length+open.length,0,'Unreachable milestones in Tier '+tier);
  }
  if(idx===campaign.length)break;
  const s=stepsByID.get(key);
  if(idx===2)for(const unlock of ['made:Recipe_ObjectScanner_C','made:Recipe_Mam_C',...['Foundation','Ramp'].flatMap(n=>[1,2,4].map(h=>'made:Recipe_'+n+'_8x'+h+'_01_C'))])
   assert(available.has(unlock),'Unavailable before first Sphere: '+unlock);
  if(s&&idx>=3)assert.equal(rift.get(s.stock.split('.').pop()),tier,name);
  const need=keys(idx===2?data.commission:s?s.i:p?data.phases[p-1].i:extras[idx]);
  if(idx===2){spheres++;available.add('Build_SpaceElevator_C')}
  else if(!s){need.push('Desc_WAT2_C');spheres++}
  const missing=need.filter(k=>!available.has(k));
  if(missing.length&&!excluded&&process.argv.includes('--trace')){
   const seen=new Set();
   function explain(key){
    if(available.has(key)||seen.has(key))return;
    seen.add(key);
    for(const rule of rules.filter(r=>r.out===key&&!r.optional)){
     const blocked=rule.inputs.filter(x=>!available.has(x));
     console.log(key,'T'+rule.stage,blocked.join(', '));
     if(rule.stage<=tier)blocked.forEach(explain);
    }
   }
   missing.forEach(explain);
  }
  if(missing.length)return {idx,name,missing};
  if(s)available.add(s.stock.split('.').pop());

  if(p)available.add(phase(p));
  if(!s&&idx!==2)++tier;
 }
 assert.equal(tier,9);
 return {available,spheres};
 }
 const baseline=route(null);
 assert(!baseline.missing,JSON.stringify(baseline));
 const {available,spheres}=baseline;
 let failures=0;
 if(process.argv.includes('--journey')){
  const stages=campaign.map(([name])=>({name:name.replace(' | ',' / '),hub:[],mam:[]}));
  for(const step of data.schematics.filter(s=>s.works||!s.t)){
   const stop=route(step.id);
   if(stop.missing)stages[stop.idx][step.t?'hub':'mam'].push(step.title);
  }
  const report=['','## First deliveries blocked by missing research','',
   'Each row lists additional prerequisites. Keep earlier unlocks. The check removes one technology at a time and allows alternative recipes. Where several technologies substitute for each other, none is individually required.','',
   '| Before | HUB | MAM |','|---|---|---|'];
  for(const row of stages)if(row.hub.length||row.mam.length)report.push('| '+row.name+' | '+(row.hub.join(', ')||'-')+' | '+(row.mam.join(', ')||'-')+' |');
  const guide=path.join(__dirname,'../Design/Journey.md');
  fs.writeFileSync(guide,fs.readFileSync(guide,'utf8').split('## First deliveries')[0].trimEnd()+'\n'+report.join('\n')+'\n');
 }
 const branches=data.schematics.filter(s=>s.id.startsWith('Industry'));
 if(branches.length){
  const jobs=branches.flatMap(s=>s.recipes);
  const missing=branches.filter(s=>!available.has(s.id)).map(s=>s.title);
  const unavailable=jobs.filter(id=>!available.has('automated:'+id));
  console.log(branches.length,'industrial branches,',jobs.length,'processes, blocked:',missing,unavailable);
  failures+=missing.length+unavailable.length;
 }
 assert.equal(spheres,9);
 console.log(schedule.length,'steps,',spheres,'spheres,',failures,'with unavailable materials');
 process.exit(failures?1:0);
}
const main=solve(false), extra=solve(true);
const fieldOnly=solve(false,null,new Set([power,'BP_WorkBenchComponent_C',...data.buildings.filter(b=>!b.field).map(b=>b.n)]));
const workshopTutorial=Object.fromEntries(cards.filter(s=>s.type==='EST_Tutorial').map(s=>[s.id,fieldOnly.get(s.id)?.tier??null]));
for(const [id,tier] of Object.entries(workshopTutorial))if(tier!==0)issue.push({workshopTutorial:id,tier});
for (const stage of main.tiers) if (stage.blocked.length||stage.blockedPhase.length)
  issue.push({missedTier:stage.tier,milestones:stage.blocked,phases:stage.blockedPhase});
// Removing resources from a second run rules out accidental shortcuts. These
// tests deliberately retain HUB fuel. Biomass here is the manufactured item.
const dry = solve(false,null,new Set(['Desc_GenericBiomass_C']));
const withoutAluminum = solve(true,new Set(['Cycle4']),new Set(['Desc_AluminumCasing_C']));
const withoutAcid = solve(true,new Set(['Cycle4']),new Set(['Desc_SulfuricAcid_C']));
const oilWorks=['Settler','Preheater','Fractionator','Reactor','Still'];
for(const id of oilWorks)assert(plants.has(id),'Missing oil unit '+id);
// Take each inlet stage out of service separately. A process can recycle
// resin or light ends, but a closed loop must never provide the first feed.
// Retain side routes from the light and heavy cuts after separation.
const feedDependencies={};
for(const id of ['Settler','Preheater','Fractionator']){
  const excluded=new Set([plants.get(id).n]);
  const noFeed=solve(true,null,excluded);
  const bypasses=['Naphtha','Gum','Pellet','Desc_Plastic_C','Desc_Rubber_C'].filter(k=>noFeed.has(k));
  feedDependencies[id]=!bypasses.length;
  if(bypasses.length)issue.push({bypassedOilStage:id,bypasses});
}
const noReactor=solve(false,null,new Set([plants.get('Reactor').n]));
const firstPolymerJobs=['Recipe_Plastic_C','Recipe_Rubber_C'];
const polymerTiers=Object.fromEntries(firstPolymerJobs.map(id=>[id,main.proof.get('automated:'+id)?.tier??null]));
for(const [id,tier] of Object.entries(polymerTiers)){
  if(tier==null||tier>5||noReactor.has(done(id)))issue.push({reactorDependency:id,tier});
}
const oilDry=Object.fromEntries(oilWorks.map(id=>[id,dry.get(plants.get(id).n)?.tier??null]));
const starters=['IngotIron','IronPlate','IronRod','IngotCopper','Wire','Cable','Concrete','Screw','IronPlateReinforced','IngotSteel','SteelBeam','SteelPipe','Motor','AluminumSheet'];
const starterTiers=Object.fromEntries(starters.map(name=>[name,main.proof.get('automated:Recipe_'+name+'_C')?.tier??null]));
const expectedTiers=[0,0,0,0,0,0,0,0,0,3,3,3,4,7];
for(const [j,k] of starters.entries())if(starterTiers[k]==null||starterTiers[k]>expectedTiers[j])issue.push({lateAutomation:k,tier:starterTiers[k],target:expectedTiers[j]});
for(const k of oldMachines)if(main.proof.has(k)||extra.proof.has(k))issue.push({retiredStillPresent:k});
const controls = {
  workshopTutorial,
  dryPackingSource:dry.get('PackingRing')?.from[0]||null,
  oilWorksWithoutProcessedBiomass:oilDry,feedDependencies,polymerTiers,starterTiers,
  cellResearchNeedsAluminum:extra.proof.has('Cycle4')&&!withoutAluminum.has('Cycle4'),
  batteryChargingNeedsAcid:extra.proof.has(done('ChargeCell'))&&!withoutAcid.has(done('ChargeCell'))
};
if (!oilWorks.length||Object.values(oilDry).some(t=>t==null||t>5)) issue.push({oilWorksBootstrap:oilDry});
if (!controls.cellResearchNeedsAluminum||!controls.batteryChargingNeedsAcid) issue.push({cellGate:controls});
// Require each branch to start from the ordinary campaign and its declared
// parents only, without unrelated patents. A drive is admitted only on a path through Archive.
const research = [];
for (const card of data.schematics.filter(s=>!s.t)) {
  const branch = new Set();
  function visit(id) {
    if (branch.has(id)) return;
    const s = stepsByID.get(id);
    assert(s,'Missing predecessor '+id);
    if (!s.t) {branch.add(id);s.parent.forEach(visit);}
  }
  visit(card.id);
  if(branch.has('Archive'))branch.add('Desc_HardDrive_C');
  const proof = solve(true,branch);
  const blocked = [card.id,...card.recipes.map(n=>'automated:'+n)].filter(n=>!proof.has(n));
  if (blocked.length) issue.push({research:card.id,blocked});
  research.push({id:card.id,core:!!card.core,parents:card.parent,tier:proof.get(card.id)?.tier,
    recipes:Object.fromEntries(card.recipes.map(n=>[n,proof.get('automated:'+n)?.tier??null]))});
}
// Remove each project study, even with optional alternatives available.
// A "project" label must name something the player actually needs to finish.
// A study may not need a second unrelated study for one of its own rewards.
const occupied=new Set(),edges={local:0,external:0,milestone:0};
for(const entry of research){
  const s=stepsByID.get(entry.id),key=[s.tree,s.x,s.y].join('/');
  if(occupied.has(key))issue.push({sameResearchSlot:key});
  occupied.add(key);
  if(new Set(s.parent).size!==s.parent.length)issue.push({duplicateLink:s.id});
  for(const id of s.parent){
    const p=stepsByID.get(id);
    if(s.core&&!p.t&&!p.core)issue.push({optionalParentOfRequired:s.id,parent:id});
    if(p.t)edges.milestone++;
    else if(p.tree!==s.tree)edges.external++;
    else {
      edges.local++;
      // Follow each tile exactly as UHWTree::Layout does, including the final vertical entry.
      let {x,y}=p;
      const occupied=(a,b)=>data.schematics.some(n=>n.tree===s.tree&&n.x===a&&n.y===b&&n!==s);
      let bad=p.y>=s.y;
      while(x!==s.x){
        y+=1-x%2;x+=Math.sign(s.x-x);
        if(y>=s.y||occupied(x,y))bad=true;
      }
      while(++y<s.y)if(occupied(x,y))bad=true;
      if(bad)issue.push({badRoad:[id,s.id]});
    }
  }
  if(entry.core){
    const disabled=solve(true,null,new Set([entry.id]));
    const lost=data.phases.find(p=>!disabled.has(phase(p.index)));
    entry.firstRequiredOrder=lost?.index;
    if(!lost)issue.push({unneededProjectStudy:entry.id});
  }
  for(const [id,tier] of Object.entries(entry.recipes))if(tier>entry.tier)issue.push({prematureJob:id,card:entry.id});
}
const items = data.items.map(x=>{
  const source=main.proof.get(x.n)||extra.proof.get(x.n);
  return {name:x.n,source:source?.from[0]||null,tier:source?.tier??null,optional:!main.proof.has(x.n)};
});
// The construction catalogue also covers discontinued, seasonal, shop and
// variant pieces. Distinguish those from the explicit campaign proof.
const siteAudit = [];
for(const p of Object.values(plans).filter(x=>x.build)){
  if(!sites.size)break;
  const site=sites.get(p.id);
  if(!site){issue.push({missingSite:p.id});continue;}
  const effective=edits.get(p.id)?.i||p.i;
  const state=retired.has(p.id)?'retired':stockPlans.has(p.id)?'campaign':'auxiliary';
  if (state!=='retired'){
    if(!effective||Object.values(effective).some(v=>!Number.isInteger(v)||v<=0))issue.push({invalidKit:p.id});
    if(JSON.stringify(site.after)!==JSON.stringify(effective))issue.push({kitDisagrees:p.id});
  }
  const independentInputs=state==='auxiliary'?keys(effective).filter(k=>!extra.proof.has(k)):[];
  const missing=independentInputs.filter(k=>!['Desc_WAT1_C','Desc_WAT2_C'].includes(k)&&
    !(site.category==='Seasonal'&&/^Desc_(?:Xmas|Snow|CandyCane|Gift)/.test(k)));
  if(missing.length)issue.push({unavailableKitInputs:p.id,missing});
  siteAudit.push({id:p.id,category:site.category,state,tier:main.proof.get(done(p.id))?.tier??null,independentInputs});
}
const stats = {
  retired:retired.size,redirects:doors.size,optionalRoutesChecked:[...doors.keys()].filter(id=>!stockPlans.has(id)).length,
  siteKits:siteAudit.length,auxiliarySites:siteAudit.filter(s=>s.state==='auxiliary').length,
  independentHUB:data.schematics.filter(s=>s.works).length,
  milestones:cards.filter(s=>s.type==='EST_Milestone').length,
  tutorial:cards.filter(s=>s.type==='EST_Tutorial').length,
  stockSchematics:data.stock.filter(s=>s.kind==='schematic').length,
  stockConstruction:data.stock.filter(s=>s.build).length,
  stockManufacturing:data.stock.filter(s=>s.kind==='recipe'&&!s.build&&!s.alternate).length,driveChanges:data.stock.filter(s=>s.alternate).length,
  highwaterRecipes:data.recipes.length,highwaterOnNativeMachines:data.recipes.filter(r=>r.native).length,
  highwaterBuildings:data.buildings.length,items:items.length,optionalItems:items.filter(x=>x.optional).length,
  edges,projectStudies:research.filter(r=>r.core).length,branches:research.length,phases:data.phases.length
};
for(const s of data.schematics.filter(x=>x.works)){
  for(const id of [s.id,...s.builds.map(k=>data.buildings.find(b=>b.id===k).n),...s.recipes.map(k=>'automated:'+k)]){
    if(!(main.proof.get(id)?.tier<=s.t))issue.push({order:s.id,late:id,expected:s.t});
  }
  for(const id of s.builds)assert.equal(data.schematics.filter(x=>x.builds.includes(id)).length,1,id);
}
const success = !issue.length&&!Object.keys(main.unresolved).length&&!Object.keys(extra.unresolved).length;
const report={
  success,stats,issues:issue,controls,siteAudit,
  assumptions:[
    'Hand-mined Siderite pays for the HUB. Free hand-fed workshops bootstrap production. The first HUB biomass burner can run from collected wood.',
    'Raw nodes are accessible at the listed tiers with a powered miner. Water, oil and nitrogen require built extraction equipment and a pipeline.',
    'Only project studies and the specified stock MAM paths supply phase orders. No optional studies, alternate rolls, crash-site parts or shop purchases.',
    'Each optional research branch is checked with its own parent chain. The separate all-jobs audit includes a found hard drive for the optional analysis recipe.',
    'The construction audit separates campaign buildings from optional variants, seasonal pieces and shop grants. Auxiliary rows check bills and list sources outside the campaign proof. They do not prove access to an event or a shop.',
    'A route proves an unlocked recipe and reachable inputs and producer. This check does not simulate power capacity, production rates, item disposal or save migration.'
  ],
  tiers:main.tiers,research,items,
  phases:data.phases.map(p=>({phase:p.index,title:p.n,tier:main.proof.get(phase(p.index))?.tier??null,bill:p.i})),
  base:main.gaps,withResearch:extra.gaps,blocked:main.unresolved,extraBlocked:extra.unresolved,
  portOrder:['solid inputs','pipe inputs','solid outputs','pipe outputs'],limits,portChecks,
  proof:Object.fromEntries(main.proof),optionalProof:Object.fromEntries([...extra.proof].filter(([id])=>!main.proof.has(id)))
};
if(require.main===module){
  fs.writeFileSync(path.join(__dirname,'../Design/cross-check.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({success,stats,issues:issue,base:main.gaps,extra:extra.gaps}));
  if(!success) process.exitCode=1;
}
module.exports=report;

