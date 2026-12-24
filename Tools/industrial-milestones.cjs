'use strict';
const assert=require('node:assert/strict');
module.exports=d=>{
 const steps=d.schematics,B=d.buildings,R=d.recipes;
 const find=id=>steps.find(s=>s.id===id);
 const words=s=>s.split(' ').filter(Boolean);
 const owner=new Map();
 function order(id,t,title,parents,icon,i,machines,recipes=''){
  const builds=words(machines).map(k=>k.startsWith('@')?k.slice(1):'DP'+k);
  const s={id:'Works'+id,t,title,n:title,parent:words(parents).map(k=>k.startsWith('Hub')?k:'Works'+k),icon,i,builds,recipes:words(recipes),works:true,core:true};
  assert(!find(s.id)&&d.items.some(x=>x.n===icon),title);
  for(const key of builds){
   const b=B.find(x=>x.id===key);assert(b&&!owner.has(key),key);
   for(const old of steps)old.builds=old.builds.filter(x=>x!==key);
   owner.set(key,s.id);b.milestone=s.id;
  }
  for(const key of s.recipes){
   const r=R.find(x=>x.id===key);assert(r&&r.district&&find(r.gate).district,key);
   const old=find(r.gate);old.recipes=old.recipes.filter(x=>x!==key);assert(old.recipes.length,old.id);
   r.gate=s.id;
  }
  s.text='Unlocks '+builds.map(k=>B.find(b=>b.id===k).title).join(', ')+'.'+(s.recipes.length?' Includes '+s.recipes.map(k=>R.find(r=>r.id===k).title.toLowerCase()).join(', ')+'.':'');
  steps.push(s)
 }
 order('Timber',1,'Timber and Charcoal','Hub0','DPCharcoal',{Sheet:6,Rivets:8,CuRod:3},'TimberSplitter SmeltingFurnace','DPCFieldWood DPCCharcoal DPMI02');
 order('Rolling',1,'Continuous Rolling','Timber Hub1','Sheet',{DPCharcoal:5,Iron:12,Gear:4},'RollingMill','DPMI03 DPMI04 DPMC03');
 order('Stone',1,'Stone and Lime','Hub2 Timber','LimeMeal',{LimeMeal:12,Channel:6,Spindle:4},'OreCrusher RotaryKiln','DPML01 DPML02 DPML14');
 order('Tools',1,'Field Tools','Hub11','DPSurveyCompass',{Core:2,Wire:12,Rivets:12},'EquipmentBench FieldBench','DPBHandrod DPBHandwire');
 order('Casting',2,'Pattern Casting','Hub3 Rolling','Casing',{Casing:3,Flywheel:4,Sheet:16},'MachiningCenter AlloyFurnace','DPMI07 DPMI08 DPMI09 DPMI10 DPMQ02');
 order('Sort',2,'Bulk Screening','Stone Rolling Hub3','Crush',{DPAggregate:10,LimeMeal:5,Gauze:3},'OreSeparator IndustrialMixer','DPMI13');
 order('Assembly',2,'Production Tooling','Hub3 Tools','Jig',{Casing:4,Spindle:8,Gear:6},'MechanicalAssembler WorkshopBench PalletPress','DPUPallet DPCCloth');
 order('Pulp',3,'Pulp and Paper','Assembly Hub4','DPPulp',{DPWood:20,DPFibre:20,Gear:5},'PropagationNursery PaperMill FibreGrader','DPCPulpSimple DPCFibreGrade');
 order('Wash',3,'Water Treatment','Sort Assembly Hub12','DPProcessWater',{DPFilterCloth:6,Quicklime:10,Tube:12},'FilterPress OreWasher SettlingTank LimeSlaker','DPCWaterFilter DPCSludgePress');
 order('Air',3,'Compressed Air','Assembly Hub4','DPCompressedAir',{Tube:12,Casing:4,DPFibre:10},'AirCompressor FieldClinic','DPUAir');
 order('Kilns',3,'Cement and Ceramics','Sort Hub4','DPCeramic',{DPAggregate:24,Quicklime:12,Gear:6},'ClinkerCooler CementMill SlagGranulator TunnelKiln','DPML07 DPML09 DPMK01');
 order('Glass',3,'Float Glass','Kilns Wash','DPGlass',{Quicklime:24,Sheet:24,Tube:10},'GlassFurnace FloatBath AnnealingLehr HydraulicPress','DPMQ05 DPMQ06 DPMQ07');
 order('Carbon',3,'Coke and Coal Gas','Hub4 Casting','DPCoal',{DPCharcoal:20,Tube:16,Casing:4},'CokeOvenBattery GasScrubber TarStill RecoveryBoiler','DPCCoal DPCCoke DPCGasClean');
 order('Iron',3,'Blast Smelting','Carbon','DPPigIron',{Coke:12,Flux:8,Gear:8},'BlastFurnace','DPMI19');
 order('Copper',3,'Copper Converting','Casting Hub4','CopperMatte',{Copper:24,Flux:10,Spindle:6},'MatteSmelter CopperConverter ContinuousCaster','DPMC07 DPMC08 DPMC09');
 order('Chemistry',3,'Industrial Chemistry','Carbon Wash','Resin',{Tube:20,Gauze:8,Quicklime:16},'ProcessReactor AcidPlant SolventStill','DPCGasAcid DPCWoodResin');
 order('Coils',2,'Coil Winding','Assembly Rolling','Coil',{Wire:48,CuRod:12,Spindle:6},'CoilWinder ContactPress','DPAWoundCoil DPAContact');
 order('Control',3,'Control Systems','Coils Hub4','Gauge',{Coil:6,Spring:8,Casing:4},'PrecisionAssembler SwitchgearAssemblyBay CalibrationBench','DPARelay DPAPressureGauge');
 order('Steam',3,'Plant Steam','Hub12 Wash Carbon','Steam',{Tube:24,DPFilterCloth:6,Spindle:8},'BoilerHouse AirCondenser','DPUHeatstart DPUCondensateearly');
 order('Road',3,'Road Haulage','Hub13 Air Casting','Gear',{Gear:12,Casing:6,Spindle:10},'TransportWorkshop','DPUSmallengine DPUGearbox');
 order('Wheels',4,'Rail and Wheel Forging','Hub5 Iron','DPRail',{Steel:32,Gear:12,Spindle:8},'ForgingHammer WheelLathe','DPMI22 DPMI24');
 order('Precast',4,'Precast Construction','Hub5 Kilns','DPAggregate',{DPAggregate:40,Steel:24,Rivets:48},'PrecastBed ErectionGantry','DPML13 DPUPrefab');
 order('Paper',4,'Chemical Pulping','Hub5 Pulp Chemistry','DPWood',{DPWood:40,Quicklime:24,Tube:16},'TimberYard PulpDigester','DPCWoodChip');
 order('Cooling',4,'Condensing Steam','Hub5 Steam','Tube',{Tube:40,Steel:24,Gauze:12},'FeedHeater WaterTubeBoiler SurfaceCondenser CoolingTower','DPCBoilerDistill DPUCondenser');
 order('Drums',4,'Drum Handling','Hub5 Chemistry','DPEmptyDrum',{Sheet:24,Tube:10,Rivets:36},'FillingStation','DPUDrum');
 order('Handling',4,'Heavy Handling','Hub5 Control','DPTensionMember',{Steel:30,Casing:8,Coil:12},'AssemblyGantry','DPAHandlingFrame');
 order('Rail',4,'Rail Freight','Wheels Road','DPRailwayWheel',{DPRail:15,Steel:24,Gear:8},'RailServiceDepot','DPURailassembly');
 order('Gases',5,'Air Separation','Hub6 Air','DPOxygen',{Tube:32,DPFilterCloth:12,Steel:24},'PressureSwingSeparator','DPUSwing');
 order('Converter',5,'Oxygen Steelmaking','Gases Iron','Steel',{DPPigIron:24,Steel:32,Casing:8},'SteelConverter');
 order('Fibre',5,'Glass Fibre','Hub6 Glass','DPGlassTube',{DPGlass:30,Tube:16,Wire:60},'FibreBushing');
 order('Oil',5,'Vacuum Distillation','Hub6 Drums','DPDiesel',{Tube:40,Steel:30,Casing:10},'FractionatingColumn RubberCalender','DPCDesalt DPCDistill');
 order('Printed',5,'Printed Electronics','Hub6 Control Paper','DPCladPanel',{Coil:12,Wire:80,Sheet:36},'LaminatePress EtchingLine ElectrolyticRecoveryCell','DPACladPanel DPAEtchPanel');
 // Two 30-second sawing cycles feed two charcoal batches per minute.
 const recipe=k=>R.find(x=>x.id===k);
 find('DPCField').parent.push('Hub11');
 recipe('DPCFieldWood').s=30;
 recipe('DPCFieldWood').i.Desc_Wood_C=5;
 recipe('DPCFieldWood').o.DPWood=10;
 recipe('DPCCharcoal').s=30;
 Object.assign(recipe('DPMI02'),{i:{Crush:6,DPCharcoal:1},s:6,title:'Charcoal iron smelting',o:{Iron:5,DPFurnaceSlag:1}});
 Object.assign(recipe('DPMI04'),{s:30,i:{Iron:7},o:{'Iron Rod':12,DPIronScrap:1}});
 // One crusher supplies one starter furnace: 60 crushed ore -> 40 iron per minute.
 Object.assign(d.stock.find(x=>x.id==='Recipe_IngotIron_C'),{i:{Crush:3},o:{Iron:2},s:3});
 // The elevator's pad uses four batches of fill and two batches of rebar.
 Object.assign(d.phases[0].i,{DPBackfill:24,DPRebar:30});
 find('WorksTimber').text='Split timber and fire it into charcoal. A cupola fed with charcoal recovers five iron billets from six crushed siderite.';
 find('WorksRolling').text='Roll billets into sheet or round bar. Both recipes discharge trimmings through a second outlet.';
 find('WorksStone').text='Crush chalk for aggregate and ground chalk. Fire chalk in a kiln or reclaim extra aggregate from furnace slag.';
 find('WorksSort').text='Separate siderite into crushed ore, heavy sand and aggregate. Research Dry mineral recovery in the MAM to mix backfill.';
 for(const s of steps.filter(x=>x.district)){
  const gates=s.recipes.map(k=>owner.get(B.find(b=>b.n===R.find(r=>r.id===k).machine)?.id)).filter(Boolean);
  s.parent=[...new Set([...s.parent,...gates])];
  s.text='Unlocks '+s.recipes.slice(0,3).map(k=>R.find(r=>r.id===k).title.toLowerCase()).join(', ')+'.'
 }
 assert(B.filter(b=>b.district).every(b=>owner.has(b.id)));
 for(const s of steps.filter(x=>x.works))assert(s.parent.every(k=>find(k)&&find(k).t<=s.t),s.title);
};
