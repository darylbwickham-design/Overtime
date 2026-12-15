'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const c=require('./catalog.cjs'),db=require('./database.cjs'),{raw}=require('./Art/finish.cjs');
const name={},unit={},stock=new Map(c.stock.map(r=>[r.id,r]));
const id=k=>c.raw[k]?c.raw[k].split('/').at(-1)+'_C':k;
function bill(inputs,litres=false){
 const ret={};
 for(const [k,v] of Object.entries(inputs)){
  const z=id(k);name[z]=c.items.find(i=>i.n===k)?.title||db.by[z]?.mDisplayName||(z==='Desc_HardDrive_C'?'Hard Drive':z);
  unit[z]=db.fluid(z)||c.fluids.includes(k)?'m³':'';
  assert(!ret[z],z);ret[z]=v/(litres&&db.fluid(z)?1000:1)
 }
 return ret
}
const label=k=>c.schematics.find(s=>s.id===k)?.title||db.steps[k]?.title||db.by[k]?.mDisplayName;
const facilities=c.buildings.map(b=>({id:b.id,title:b.title,desc:b.desc,gate:label('Hub'+b.gate),cost:bill(b.i),
 dim:[b.l,b.w,b.h].map(n=>n/100),ports:b.ports,generation:b.generation||0,tier:c.schematics.find(s=>s.id==='Hub'+b.gate).tier,icon:'data:image/png;base64,'+fs.readFileSync(path.join(raw,'I_'+b.id+'.png')).toString('base64')}));
const jobs=c.recipes.map(r=>({id:r.id,title:r.title,at:c.buildings.find(x=>x.n===r.machine).id,gate:label(r.gate),i:bill(r.i),o:bill(r.o),s:r.s,route:r.route,node:r.node?id(r.node):null,debit:r.nodeAmount,kind:/^Hub/.test(r.gate)?'Line':'MAM',hand:!!r.hand}));
for(const red of c.redirects){
 const p=db.plans[red.id],mod=stock.get(red.id);
 const gate=[...new Set(red.grants.map(label).filter(Boolean))].join(' / ');
 const alt=!!(mod?.alternate||red.id.startsWith('Recipe_Alternate_'));
 jobs.push({id:p.id,title:p.title,at:red.to,gate:gate||(alt?'Alternate research':'Special unlock'),i:bill(mod?.i||p.i,!mod?.i),o:bill(mod?.o||p.o,!mod?.o),s:mod?.s||p.s,kind:alt?'Alternate':mod?'Revised':'Reassigned',hand:!!red.manual.length,why:red.why})
}
for(const j of jobs)assert(j.s>0&&j.title&&j.at,j.id);
const ropeways=c.ropeways.map(r=>{
 const [load,receive]=r.jobs.map(k=>jobs.find(j=>j.id===k));
 const send=id(r.send),back=id(r.back);
 assert(load.route===r.key&&receive.route===r.key);
 assert(load.i[send]===r.capacity&&receive.o[send]===r.capacity);
 assert(load.o[back]===r.returnCapacity&&receive.i[back]===r.returnCapacity);
 return {...r,send,back,gate:load.gate};
});
const mines=jobs.filter(j=>j.at==='MineHead');
for(const j of mines)assert(j.node&&j.o[j.node]&&j.debit===Object.values(j.o).reduce((a,b)=>a+b,0),j.id);
const civil=c.civil;
assert(civil&&ropeways.length&&mines.length);
const section=(title,note,rows)=>({title,note,rows:rows.split(' ').map(t=>{let [key,f]=t.split('*');assert(jobs.some(j=>j.id===key&&!j.route&&!j.node),key);return [key,f?+f:1]})});
const circuits=[
 section('First iron','Leave one branch for plates and the other for rods. Redirect ingots to billets when you start gearing.','Crush Recipe_IngotIron_C*2 Sheet Recipe_IronPlate_C Recipe_IronRod_C*2'),
 section('Wire and cable','Two drawing benches share one rolling mill. Route their combined output to a single cable line or divert some wire to the junction box shop.','Recipe_IngotCopper_C WireRod Recipe_Wire_C*2 Recipe_Cable_C'),
 section('Concrete','Send two thirds of your limestone to the crusher. The remaining third goes straight into the assembler. The two belts arrive at the same rate.','Meal Recipe_Concrete_C'),
 section('Cast iron','Replace the two starter furnaces with a separator, an induction furnace and a caster. Bring a fourth machine for the tin concentrate.','Crush Gravitysplit Recoveredtin Liquidiron Continuousiron'),
 section('Steel and cement','Screen the coal before firing. Send the fine fraction to a second kiln at the limestone quarry. Keep room to drain the fines belt.','ScreenCoal BakeCoke Recipe_IngotSteel_C FiredConcrete'),
 section('Stator winding','Wind the coils around the punched strip and fit the steel pipes separately. Divert the punchings to your plate press.','Coil Pierce*0.5 FormCore Recipe_Stator_C'),
 section('Turbine shop','An early steam set can be assembled before steel. Feed this line in batches when building a new station.','Cartridge'),
 section('Construction freight','Each load returns one empty pallet at the separator. Make a first batch of pallets before connecting the return belt. Keep the three packed outputs on separate lines or sort them at the depot.','IdlerTrain PackBeltLoad EmptyBeltLoad TapCabinet PackGridLoad EmptyGridLoad Truss PackTrussLoad EmptyTrussLoad'),
 section('Oil works','Split both settled crude and water between the heaters. Allow the pipes to fill before measuring output. A finite charge can leave the last batch a few litres short. Keep the cuts separate and give heavy residue a reliable consumer.','FeedWater FeedHeat*2 CutCrude Beads Recipe_Plastic_C Latex Recipe_Rubber_C Recipe_PetroleumCoke_C'),
 section('Cutting fluid','Charge the system with cutting fluid first. Solvent lets the second machine return all of the fluid to the cutter. Collect swarf on the belt.','CutGear Degrease'),
 section('Optical shop','Supply the lap with copper flake reclaimed from the etching line. Return the saw’s spent fluid to the cutting-fluid circuit.','QuartzSaw CopperLap Recipe_CrystalOscillator_C*5'),
 section('Frame bonding','One press forms the jacket and feeds two presses bonding frames. Keep coolant and nitrogen on separate headers.','FormJacket Recipe_FusedModularFrame_C*2'),
 section('Temporal processors','Run a shared prism shop. Both imprinters discharge to a third induction ring set to dark matter. Plan for power at the full commissioned load and route kiln gas away.','Graphitise*12 Recipe_Diamond_C*2 Prism*6 Recipe_TimeCrystal_C*5 Recipe_TemporalProcessor_C*2 Recipe_DarkMatter_C'),
 section('Coal steam station','Start the boiler on fresh water. Reserve 20 m³/min for the turbine and send its condensate to a kiln. Recovered water replaces the boiler feed. The second kiln needs limestone to clear the ash belt.','CoalSteam ExpandSteam RecoverWater AshCement'),
 section('Precast works','Split 100 m³/min of condensate. Send 20 to steam curing and 80 to recovery. Both kiln outlets feed the boiler. Store the ash or switch it to concrete before pausing panel assembly.','CoalSteam ExpandSteam RecoverWater*0.8 CureAsh CastPanel'),
 section('Coke steam station','Two mixed-fuel boilers supply three turbines. Split the 300 m³/min condensate return across two pipes if the header is constraining flow. Prime the boiler feeds before closing the loop.','ScreenCoal*2 BakeCoke*2 CokeSteam*2 ExpandSteam*3 RecoverWater*3 AshCement*3'),
 section('Prefab yard','Each gantry sends one product to its own separator. Prime the three circuits with at least six, two and two pallets respectively. Add pallets in transit to prevent idle time.','YardIdlers EmptyBeltLoad YardTerminals EmptyGridLoad YardGirders EmptyTrussLoad'),
 section('Gear die return','Cut the first dies from steel and gears. Return worn dies from the separator for dressing. The return belt carries five dies per minute while the product belt takes thirty gears.','ChargeDie StampGears DressDie'),
 section('Quench racks','Make a stock of racks before loading the first blanks. Each rack carries six races to the bath. Divert the bearings and send the empty racks straight back to loading.','TurnRace LoadTray Immerse'),
 section('Copper and resin','Make filter baskets before starting the press. Return the stripped baskets to loading. Reserve a separate pipe for the recovered fuel and take the salts to the resin plant.','WetCopper PackFilter StripFilter SaltLeach SaltResin'),
 section('Motor cell exchange','Make the first cells at the assembler. Charge them at the acid plant, ship them to the motor shop and return discharged cells on the backhaul. Drain ten cubic metres of water per minute from charging.','ChargeCell FitCore ElectroMotor'),
 section('Pressure plates from kiln gas','Branch kiln exhaust to two mixers. Each press draws twenty units of mineral filler per minute. Three presses keep both mixers running.','Fillerrecovery*2 Filledpressurebed*3'),
 section('Survey certification','Feed each precision assembler from two pressure gauge lines. Send the test records from both assemblers to one machining center. Supply ten check valves per minute.','Makegauge*4 Parallelinspection*2 Certifysurvey'),
 section('Canisters from flue gas','Take the mixer output to two presses. Split plastic and cardstock evenly between them. Each press delivers thirty empty canisters a minute.','Fillerrecovery FilledCanister*2'),
 section('Ridge waterworks','Split atmospheric water between two quench baths. Each bath needs its own rack return. Keep spare sight glass on the ridge in case the supply belt stalls.','Mistcollection TurnRace*2 LoadTray*2 Immerse*2'),
 section('Firebrick yard','Split green brick across two kilns. At full speed the yard makes twenty firing cases a minute. Divert the spare ground limestone before the washer backs up.','Elutriate PressBrick FireBrick*2 BuildCase'),
 section('Chain hardening','Fill the return belt with firing cases from the brick yard. Two kilns feed one knockout separator. Split the pins between the chain lines and send every spent case for relining. Route the condensate back to steam recovery.','SealCase*2 ShakeOut Reline PinLinks*2'),
 section('Brine recovery','Charge the softener with exchange medium. Dissolve the salt in recovered water and top up the regeneration line with fifteen cubic metres of fresh brine each minute.','Soften RechargeBed Crystallise SaltReturn'),
 section('Porcelain terminals','Keep the exchange medium circulating. Mill the salt cake with soft water instead of returning it to the brine line. Each mixer supplies two porcelain kilns. A separate water return goes back to the intake.','Soften RechargeBed Crystallise GlazeMill*2 PorcelainFire*4 Insert*4'),
 section('Capacitor winding','Feed three paper mills from two varnish reactors. Pair each mill with a foil line and two winding stations. Each winding station keeps one precision assembler busy.','RollFoil*3 MakeVarnish*2 CoatStock*3 SpiralWind*6 CloseCan*6'),
 section('Drive assembly','Send three contactors a minute to the interlocks. The remaining eighteen go to two gantries running at 90%. Split the capacitor supply equally between switchgear and final assembly.','ArcSwitch*2.8 Interlocked*0.5 BreakerPanel*1.8 SpeedDrive*1.8'),
 section('Vacuum chamber works','Split forty-five bellows a minute evenly between pumps, windows and cold traps. Two windows fit each chamber. Stop chamber assembly once the coating line has enough vessels in circulation.','Hydroform*3 VacPump*2 SealGlass*2.5 TrapVapour*1.5 Chamber*3'),
 section('Mirror coating','Prime both deposition gantries with vacuum chambers. Send loaded chambers to one separator. Return each empty chamber to the next free gantry and collect mirrors on the other belt.','MountBlank*2.5 ChargeChamber*2 ReleaseMirrors'),
 section('Spectrum laboratory','Cut twenty-four coupons a minute. Keep six for calibration and send eighteen to the spectrometer line. Divide calibration standards equally between instrument assembly and sample measurement.','SliceTest*0.6 OptRef*0.6 Spectrum*0.9 Measure'),
 section('Certified pins','Start with a few test records for calibration. Send half the spectrum records to batch acceptance. Return six test records per minute to calibration and send the rest to the survey shop.','SliceTest*0.6 OptRef*0.6 Spectrum*0.9 Measure Grade*2.4 Acceptance*0.6')
];
const phases=c.phases.map(row=>({title:row.n,i:bill(row.i)}));
const trees=['Factory Diagnostics','Fluid Processing','Freight Logistics','Quality Control','Alternate Recipes','Tooling and Recovery','Ceramics','Electrical Engineering','Vacuum Systems'];
// A HUB milestone can depend on a MAM study. Keep both kinds of vertex
// in the graph and count research costs only once at a shared ancestor.
const studies=c.schematics.map(s=>({
 id:s.id,title:s.title,note:s.stock?s.text:s.text.replace(/^Project research\. /,'').replace(/ Also requires [^.]+\.$/,''),
 parent:s.parent,i:bill(s.i),jobs:s.recipes,builds:s.builds||[],
 ...(s.stock?{tier:s.tier}:{tree:s.tree,core:s.core===true})
}));
const index=new Map(studies.map(r=>[r.id,r]));
assert.equal(index.size,studies.length,'Duplicate research ID');
assert.equal(new Set(studies.filter(r=>'tree' in r).map(r=>r.tree)).size,trees.length,'Missing research branch');
const active=new Set(),done=new Set();
function visit(id){
 const r=index.get(id);
 assert(r,'Missing prerequisite '+id);
 if(done.has(id))return;
 assert(!active.has(id),'Cycle through '+id);
 active.add(id);
 r.parent.forEach(visit);
 active.delete(id);done.add(id);
}
for(const r of studies){
 visit(r.id);
 if('tree' in r)assert(trees[r.tree],r.id+' needs a MAM branch');
 if(r.core)for(const key of r.parent){
  const p=index.get(key);
  if('tree' in p)assert(p.core,r.id+' depends on optional study '+key)
 }
 for(const key of r.jobs)assert(jobs.some(j=>j.id===key),r.id+' unlocks unknown '+key)
}
for(const j of jobs){
 const owner=studies.find(s=>s.jobs.includes(j.id));
 if(owner)j.research=owner.id;
}
const data={jobs,name,unit,facilities,phases,studies,trees,circuits,ropeways,civil};
const dest=path.resolve(__dirname,'../../../output/Highwater-6.0.0');
fs.mkdirSync(dest,{recursive:true});
const page=fs.readFileSync(path.join(__dirname,'plantbook4.html'),'utf8').replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
fs.writeFileSync(path.join(dest,'Highwater.html'),page);
console.log(jobs.length,'operations',facilities.length,'machines',circuits.length,'layouts',Object.keys(name).length,'resources');
