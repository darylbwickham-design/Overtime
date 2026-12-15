'use strict';
// Run with node Tools/chains4-test.cjs. Read-only. Test the actual unlocks,
// ingredient changes, native producer redirects and this game's installed Docs.
// Every expected ledger includes ALL feeds and discharges. An unlisted water,
// residue, solid byproduct, packing part or make-up stream fails the test.
const assert=require('node:assert/strict');
const data=require('./catalog.cjs');
const {by,steps,plans,fluid}=require('./database.cjs');
const index=(rows,k='id')=>new Map(rows.map(r=>[r[k],r]));
const edits=index(data.stock),routes=index(data.redirects),facilities=index(data.buildings);
const stations=index(data.buildings,'n'),gates=index(data.schematics);
const retired=new Set(data.retire.map(r=>r.id));
const item=id=>data.raw[id]?data.raw[id].split('/').at(-1)+'_C':id;
const liquid=id=>data.fluids.includes(id)||fluid(item(id));
const qty=(bill,docs=false)=>Object.fromEntries(Object.entries(bill).map(([k,n])=>[item(k),docs&&liquid(k)?n/1000:n]));
const add=(into,source,mult=1)=>{
 for(const [key,n] of Object.entries(source)){
  const sum=(into[key]||0)+mult*n;
  assert(Number.isFinite(sum),'Nonfinite flow of '+key);
  if(Math.abs(sum)<1e-8)delete into[key];else into[key]=+sum.toFixed(9)
 }
};
const near=(v,n,label)=>assert(Math.abs(v-n)<1e-7,label+' expected '+n+', got '+v);
let trials=0,blocked=0;

// Associate every stock recipe with its earliest ordinary unlock, including
// secondary Oil Processing and Bauxite Refinement cards. Exclude hard drives,
// MAM, seasonal content, shops, save compatibility and inaccessible prototypes.
const awards=new Map();
function unlock(id,tier,visited=new Set()){
 if(visited.has(id))return;
 visited.add(id);
 const step=steps[id];
 assert(step,'Unknown schematic '+id);
 for(const r of step.grants)awards.set(r,Math.min(tier,awards.get(r)??Infinity));
 for(const m of JSON.stringify(by[id].mUnlocks).matchAll(/\.(Schematic_[-\w]+_C)'/g))unlock(m[1],tier,visited)
}
for(const s of Object.values(steps))
 if(s.id==='Schematic_StartingRecipes_C'||['EST_Tutorial','EST_Milestone'].includes(s.type))unlock(s.id,s.tier);
for(const s of data.schematics.filter(s=>s.stock)){
 const stock=steps[s.stock.split('.').at(-1)];
 assert.equal(edits.get(stock.id)?.grant,s.id,'Missing native rewards for '+s.id);
 assert.equal(stock.tier,s.tier,s.id)
}
const jobs=new Map();
for(const r of data.recipes){
 const card=gates.get(r.gate),b=stations.get(r.machine);
 assert(card?.recipes.includes(r.id),'Ungrantable recipe '+r.id);
 assert(b,'Unknown station '+r.machine);
 jobs.set(r.id,{id:r.id,i:qty(r.i),o:qty(r.o),s:r.s,station:b.id,route:r.route,hand:!!r.hand,
  tier:card.stock?card.tier:Infinity,gate:r.gate})
}
for(const plan of Object.values(plans)){
 if(plan.build)continue;
 const x=edits.get(plan.id),route=routes.get(plan.id);
 // Unmodified native bills are litres. A patched input does not imply a
 // patched output. e.g. a Temporal Processor still vents 25 m³ per craft.
 jobs.set(plan.id,{id:plan.id,i:qty(x?.i||plan.i,!x?.i),o:qty(x?.o||plan.o,!x?.o),
  s:x?.s||plan.s,station:route?.to,hand:plan.at.includes('BP_WorkBenchComponent_C'),
  tier:awards.get(plan.id)??Infinity})
}
for(const r of data.retire){
 assert(!edits.has(r.id),'Retired factory still has construction edits '+r.id);
 assert(routes.size>0&&data.redirects.some(x=>x.from===r.from),'No substitute for '+r.from)
}
for(const r of data.redirects){
 const base=plans[r.id];
 assert(base&&!base.build&&base.at.includes(r.from),'Incorrect native producer '+r.id);
 assert(mw(r.to)>0,'Invalid factory for '+r.id)
}
const job=name=>{const r=jobs.get(name)||jobs.get('Recipe_'+name+'_C');assert(r,'Unknown job '+name);return r};
function mw(id){const b=facilities.get(id);assert(b,id);return b.ports[0]}

for(const lane of data.ropeways){
 const [out,back]=lane.jobs.map(job);
 assert.deepEqual(out.i,back.o);assert.deepEqual(out.o,back.i);
 assert(out.route===back.route&&out.route===lane.key);
 assert.equal(out.station,'Ropeway');assert.equal(back.station,'Ropeway')
}
for(const mine of data.recipes.filter(r=>r.node)){
 assert.equal(mine.machine,'MineHead');
 assert.equal(Object.values(mine.o).reduce((a,b)=>a+b),mine.nodeAmount);
 assert.equal(mine.o[mine.node]*60/mine.s,180);
 assert.equal(Object.keys(mine.i).filter(liquid).length,1)
}
line('Process steam',{CoalSteam:1,ExpandSteam:1,RecoverWater:1},{Coal:-30,Water:-20,FlyAsh:10});
line('Steam curing',{CoalSteam:5,ExpandSteam:5,RecoverWater:4,CureAsh:5,CastPanel:5},{Coal:-150,Water:-100,LimeMeal:-100,Limestone:-300,Gauze:-100,DeckPanel:200});
assert.equal(facilities.get('SteamTurbine').generation-mw('Boiler')-mw('Kiln'),128);
// Nominal machines at 100%. Fractional counts denote time sharing at the
// base clock. Power is gross draw before miners, pumps and distribution.
function line(name,machines,net,research=false){
 const all={};let draw=0;
 for(const [id,count] of Object.entries(machines)){
  const r=job(id),b=facilities.get(r.station);
  assert(b&&r.s>0&&count>0,'Invalid machine in '+name+' for '+id);
  assert(research||Number.isFinite(r.tier),'Nonstandard route in '+name+': '+id);
  for(const [i,bill] of [r.i,r.o].entries()){
   const keys=Object.keys(bill),pipes=keys.filter(liquid).length;
   assert(keys.length-pipes<=b.ports[1+i]&&pipes<=b.ports[3+i],id+' exceeds '+b.id+' connection count')
  }
  draw+=count*mw(b.id);
  const n=60*count/r.s;
  add(all,r.i,-n);add(all,r.o,n)
 }
 assert.deepEqual(all,qty(net),'Unexpected net flow in '+name+' per minute');
 trials++;
 return {draw,net:all}
}
function construction(title,order,bill){
 const total={};
 for(const [k,n] of Object.entries(order)){
  const id='Recipe_'+k+'_C';
  assert(plans[id]?.build&&!retired.has(id),'Unavailable build '+k);
  assert(Number.isInteger(n)&&n>0,k);
  add(total,qty(edits.get(id)?.i||plans[id].i),n)
 }
 assert.deepEqual(total,qty(bill),'Unexpected construction costs for '+title);
 trials++
}
const extractor=(id,resource)=>{
 const p=by['Build_'+id+'_C'];
 return 60*Number(p.mItemsPerCycle)/Number(p.mExtractCycleTime)/(liquid(resource)?1000:1)
};
const load=id=>Number(by['Build_'+id+'_C'].mPowerConsumption);
const miner=extractor('MinerMk1','Banded ore'),pump=extractor('WaterPump','Water'),oil=extractor('OilPump','Crude oil');
assert.deepEqual([miner,pump,oil],[60,120,120]);
line('Iron plates',{Crush:1,IngotIron:2,Sheet:2,IronPlate:2},{'Banded ore':-miner,'Iron Plate':60});
line('Rods and screws',{IngotIron:1,IronRod:2,Screw:3},{Crush:-30,Desc_IronScrew_C:120});
line('Copper cables',{IngotCopper:2,WireRod:2,Wire:4,Cable:2},{'Copper ore':-miner,Cable:60});
line('Concrete',{Meal:1,Concrete:1},{Limestone:-miner,Desc_Cement_C:20});
line('Iron and tin',{Crush:1,Gravitysplit:1,Liquidiron:1,Continuousiron:1,Recoveredtin:1},
 {'Banded ore':-miner,Desc_IronIngot_C:90,Tin:15});
line('Steel and fines',{Crush:3,ScreenCoal:4,BakeCoke:4,IngotSteel:4,FiredConcrete:4},
 {'Banded ore':-3*miner,Coal:-4*miner,Limestone:-4*miner,Desc_SteelIngot_C:180,Desc_Cement_C:120});
line('Wound stators',{Coil:1,FormCore:1,Stator:1},{Copper:-40,Strap:-10,Desc_SteelPipe_C:-10,Desc_Stator_C:5});
line('Turbine assembly',{Rotor:3,Cartridge:2},{Gear:-24,Spindle:-36,Flywheel:-6,Channel:-24,Turbine:6});
line('Etched boards',{LaminatePress:1,FreshBath:1,PanelEtching:1,StripCopper:1,CircuitBoard:1},
 {Desc_CopperSheet_C:-15,Desc_Plastic_C:-15,Bleach:-3.75,Water:-15,Quicklime:-3.75,'Switch block':-7.5,
  Desc_CircuitBoard_C:7.5,CopperFlake:3.75,Brine:7.5});
line('Optical flats',{QuartzSaw:6,CopperLap:6,Settle:4,MachineOil:1},
 {Desc_QuartzCrystal_C:-180,Gauze:-60,CopperFlake:-30,Water:-60,MineralSalt:-7.5,Creosote:-30,
  ActivatedCarbon:7.5,OpticalFlat:30,Grindings:30});
line('Pressure cubes',{FormJacket:1,FusedModularFrame:2,PressureConversionCube:3},
 {Desc_AluminumCasing_C:-60,Tube:-6,Seal:-3,Coolant:-12,Desc_ModularFrameHeavy_C:-3,Desc_NitrogenGas_C:-75,
 Desc_ModularFrameLightweight_C:-6,Manifold:-6,'Heat stack':-3,Desc_PressureConversionCube_C:3});
// Two imprinters exhaust 150 m³/min to the dark matter ring. A third
// diamond ring supplies the 30 extra crystals that the receiving ring needs.
line('Field works',{Graphitise:18,Diamond:3,Prism:6,TimeCrystal:5,TemporalProcessor:2,DarkMatter:1,QuantumEnergy:1},
 {CarbonBlock:-270,Coal:-540,'Kiln gas':90,OpticalFlat:-30,Desc_QuartzCrystal_C:-120,Desc_ComputerSuper_C:-6,
 Desc_FicsiteMesh_C:-90,Desc_QuantumEnergy_C:50,Desc_TemporalProcessor_C:6,Desc_DarkMatter_C:30});

construction('Switchyard',{ConveyorAttachmentSplitter:1,ConveyorAttachmentMerger:1,ConveyorPoleStackable:1},
 {Gear:1,TapBox:1,Idler:1,Trestle:1});
construction('Platform',{Foundation_8x1_01:16,Walkway_Straight:4,Railing_01:4},
 {Desc_Cement_C:48,Channel:16,Gauze:4,'Iron Rod':16,Rivets:8});
construction('Belt and lift',{ConveyorBeltMk3:5,ConveyorLiftMk3:1},{Idler:6,StripCoil:12,'Bearing set':1});
construction('Train',{Locomotive:1,FreightWagon:3},{Wheelset:16,Girder:16,Motor:4,TapBox:8,Desc_Rubber_C:8,StripCoil:18});
for(const [type,n] of [['Biomass_Automated',0],['Coal',1],['Fuel',3],['Nuclear',6]])
 assert.equal(edits.get('Recipe_Generator'+type+'_C').i.Turbine||0,n,type+' turbine count');

// Packing, transit and unloading. Compare actual returned quantities, then
// prove that one feeder keeps one packer occupied with no item accumulation.
line('Empty pallets',{Skid:1},{Channel:-20,Rivets:-40,Pallet:10},true);
for(const [loadName,part,count,feeder,rate,inputs] of [
 ['BeltLoad','Idler',5,'IdlerTrain',60,{Spindle:-20,Sheet:-20}],
 ['GridLoad','TapBox',6,'TapCabinet',30,{'Iron Plate':-15,Cable:-15,Wire:-30}],
 ['TrussLoad','Girder',6,'Truss',30,{Desc_SteelPlate_C:-15,Rivets:-30,Channel:-15}]
]){
 const pack=job('Pack'+loadName),empty=job('Empty'+loadName);
 assert.deepEqual(pack.i,{Pallet:1,[part]:count});
 assert.deepEqual(pack.o,{[loadName]:1});
 assert.deepEqual(empty.i,pack.o);
 assert.deepEqual(empty.o,pack.i);
 assert.equal(pack.s,empty.s);assert.equal(pack.gate,'Study07');assert.equal(empty.gate,pack.gate);
 line(loadName+' dispatch',{[feeder]:1,[pack.id]:1},{...inputs,Pallet:-rate/count,[loadName]:rate/count},true);
 line(loadName+' return',{[pack.id]:1,[empty.id]:1},{},true);
 const all=[...jobs.values()].filter(r=>r.i[loadName]||r.o[loadName]);
 const prefabs=all.filter(r=>r.gate==='Study08'&&r.station==='Gantry');
 assert.equal(prefabs.length,1);
 line(loadName+' prefab',{[prefabs[0].id]:1,[empty.id]:1},{...inputs,[part]:rate},true);
 assert.equal(all.filter(r=>r.route).length,2);
 assert.equal(all.length,5,'Unexpected alternate source or destination for '+loadName)
}
for(const part of ['Hoistcrate','Compressorskid']){
 const a=job('Pack'+part),b=job('Open'+part);
 assert.deepEqual(a.i,b.o);assert.deepEqual(a.o,b.i);
 line(part+' return',{[a.id]:1,[b.id]:1},{},true)
}

// Native power data uses MJ per item (per litre for fuels) and supplemental
// litres per MW-second. Test against actual fuel compatibility and waste data.
function burn(generator,fuel,count,expected){
 const g=by['Build_Generator'+generator+'_C'],key=item(fuel);
 const option=g.mFuel.find(f=>f.mFuelClass===key);
 assert(option,generator+' cannot burn '+fuel);
 const gross=Number(g.mPowerProduction)*count;
 const consumed=gross*60/Number(by[key].mEnergyValue)/(liquid(fuel)?1000:1);
 const water=gross*60*Number(g.mSupplementalToPowerRatio)/1000;
 if(water)assert.equal(option.mSupplementalResourceClass,item('Water'));
 const waste=consumed*Number(option.mByproductAmount);
 near(gross,expected.mw,'Gross MW');near(consumed,expected.fuel,fuel+'/min');
 near(water,expected.water,'Cooling water');near(waste,expected.waste||0,'Spent fuel');
 assert.equal(option.mByproduct,expected.byproduct||'','Waste descriptor');
 trials++;
 return {gross,consumed,water,waste}
}
const grid=burn('Coal','Coal',8,{mw:600,fuel:2*miner,water:3*pump});
const gridNet=grid.gross-2*load('MinerMk1')-3*load('WaterPump');
near(gridNet,530,'Net coal station MW');
assert(grid.water/60>Number(by.Build_Pipeline_C.mFlowLimit),'Single Mk.1 feed should overload');
const polymers=line('Polymer works',{FeedWater:1,FeedHeat:2,CutCrude:1,Beads:1,Latex:1,Plastic:1,Rubber:1,PetroleumCoke:1},
 {'Crude oil':-oil,Desc_Plastic_C:20,Desc_Rubber_C:20,Desc_PetroleumCoke_C:120});
const coke=burn('Coal','Desc_PetroleumCoke_C',24,{mw:1800,fuel:5*polymers.net.Desc_PetroleumCoke_C,water:9*pump});
const polymerNet=coke.gross-9*load('WaterPump')-5*(load('OilPump')+polymers.draw);
near(polymerNet,665,'Net five-line polymer works MW');
const fuel=line('Fuel works',{FeedWater:3,FeedHeat:6,CutCrude:3,LiquidFuel:3,ResidualFuel:2},
 {'Crude oil':-3*oil,Desc_LiquidFuel_C:200,Desc_PolymerResin_C:90});
burn('Fuel','Desc_LiquidFuel_C',10,{mw:2500,fuel:fuel.net.Desc_LiquidFuel_C,water:0});
const rods=line('Fuel rods',{NuclearFuelRod:1},
 {Desc_UraniumCell_C:-20,Desc_SteelPlateReinforced_C:-1.2,Desc_ElectromagneticControlRod_C:-2,Desc_NuclearFuelRod_C:.4});
burn('Nuclear','Desc_NuclearFuelRod_C',2,{mw:5000,fuel:rods.net.Desc_NuclearFuelRod_C,water:4*pump,waste:20,byproduct:'Desc_NuclearWaste_C'});
assert.deepEqual([mw('RidgeRotor'),mw('HighMast')],[-24,-150]);

// Reachability is intentionally generous about machines and extraction. Give
// every branch its raw resources and stations for free. Only ordinary recipes
// earned by this tier are allowed. A missing stage must remain impossible even
// then. Upgrade and machine construction costs are tested by cross-check.cjs.
const ordinary=[...jobs.values()].filter(r=>!r.route&&Number.isFinite(r.tier));
function close(allowed,start,forbidden){
 const found=new Map(start.map(k=>[item(k),'raw']));
 for(let gain=true;gain;){
  gain=false;
  for(const r of allowed){
   if(r.id===forbidden||!Object.keys(r.i).every(k=>found.has(k)))continue;
   for(const k of Object.keys(r.o))if(!found.has(k)&&k!==forbidden){
    found.set(k,r.id);gain=true
   }
  }
 }
 return found
}
// Replay the six non-skipped HUB payments in order using only bench recipes
// known before the payment. Iron ore alone must buy the first two upgrades.
const bench=new Set();
function unlockBench(id){
 const card=steps[id];
 const grant=edits.get(id)?.grant;
 for(const r of [...card.grants,...(gates.get(grant)?.recipes||[])])if(jobs.get(r)?.hand)bench.add(jobs.get(r))
}
unlockBench('Schematic_StartingRecipes_C');
for(const n of ['1','1_5','2','3','4','5']){
 const id='Schematic_Tutorial'+n+'_C';
 const materials=n==='1'||n==='1_5'?['Banded ore']:['Banded ore','Copper ore','Limestone'];
 const found=close(bench,materials);
 for(const part of Object.keys(edits.get(id)?.i||steps[id].i))assert(found.has(item(part)),id+' lacks bench recipe for '+part);
 unlockBench(id);trials++
}
const seeds=['Banded ore','Copper ore','Limestone','Coal','Water','Crude oil','Quartz','Bauxite','Cassiterite',
 'Desc_OreGold_C','Desc_Sulfur_C','Desc_SAM_C','Desc_NitrogenGas_C','Desc_OreUranium_C','Desc_Wood_C','Desc_Leaves_C','Desc_Mycelia_C'];
for(const [tier,target,...must] of [
 [0,'Desc_IronIngot_C','Crush'],[0,'Iron Plate','Crush','Sheet'],[0,'Wire','CuRod'],[0,'Cable','CuRod'],
 [0,'Desc_Cement_C','LimeMeal'],[1,'Idler','Sheet','Spindle'],[1,'TapBox','CuRod','Sheet'],
 [2,'Turbine','Desc_Rotor_C','Gear','Spindle'],[3,'Girder','Desc_SteelPlate_C','Channel'],
 [3,'Desc_SteelIngot_C','Crush','Coke','CokingCoal'],[3,'Desc_SteelPipe_C','Slab','StripCoil'],
 [4,'Desc_Stator_C','Armoured'],[4,'Desc_Motor_C','Armoured','Field cage'],
 [5,'Naphtha','DryCrude','HotCrude','FeedHeat','CutCrude'],
 [5,'Desc_Plastic_C','DryCrude','HotCrude','Naphtha'],[5,'Desc_Rubber_C','DryCrude','HotCrude','Naphtha'],
 [5,'Desc_CircuitBoard_C','EtchedPanel'],[6,'Desc_Computer_C','CleanWafer'],
 [7,'Desc_AluminumPlate_C','DigestLiquor'],[7,'Desc_CrystalOscillator_C','OpticalFlat'],
 [7,'Desc_HighSpeedConnector_C','EtchedPanel'],[8,'Desc_ModularFrameFused_C','Jacket'],
 [8,'Desc_PressureConversionCube_C','Jacket'],[9,'Desc_Diamond_C','GraphiteRod'],
 [9,'Desc_TimeCrystal_C','Prism','Desc_Diamond_C'],[9,'Desc_TemporalProcessor_C','Desc_TimeCrystal_C','GraphiteRod','Prism']
]){
 const active=ordinary.filter(r=>r.tier<=tier),k=item(target);
 assert(close(active,seeds).has(k),'Tier '+tier+' cannot start '+k);
 for(const stage of must){
  const after=close(active,seeds,item(stage));
  assert(!after.has(k),'Tier '+tier+' bypass of '+stage+' for '+k+' via '+after.get(k));
  blocked++
 }
}
console.log('Highwater chains verified. '+trials+' balances and HUB payments, '+blocked+' blocked shortcuts.');
console.log('Operating power after extraction and processing, excluding distribution and pipeline pumps');
console.log('  8 coal generators with 2 normal miners and 3 water extractors supply '+gridNet+' MW');
console.log('  5 oil lines producing 100 plastic/min and 100 rubber/min with 24 coke generators supply '+polymerNet+' MW');
