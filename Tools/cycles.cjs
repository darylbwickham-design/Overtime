'use strict';
// Physical inventories, never timers. Carrier conservation is audited in
// Tools/balance.cjs. The input and recovery recipes can be continents apart.
module.exports=(d,bill)=>{
 const {items,recipes,schematics,buildings}=d;
 for(const [id,title] of Object.entries({
  Die:'Gear Die',WornDie:'Worn Gear Die',PressKit:'Loaded Gear Die',BearingBlank:'Bearing Race',
  BearingTray:'Loaded Quench Rack',EmptyTray:'Quench Rack',FilterFrame:'Filter Basket',LoadedFilter:'Loaded Filter Basket',
  FilterCake:'Copper Filter Cake',CeramicBed:'Porous Ceramic',CopperSludge:'Copper Sludge',MineralSalt:'Mineral Salts',
  PackingRing:'Gland Packing',ServiceKit:'Maintenance Kit',CellStack:'Electrode Stack',SpentCell:'Discharged Cell',
  ChargedCell:'Charged Cell',RotorCore:'Motor Armature'
 }))items.push({n:id,id,title,fluid:false,uses:[],makes:[]});
 function study(index,name,gate,icon,i,text){
  const id='Cycle'+index;
  schematics.push({n:name,title:name,id,t:0,parent:['Hub'+gate],i:bill(i),icon,tree:5,x:index*2-2,y:0,text});
 }
 study(1,'Closed-die forming',4,'Die',{'@SteelPlate':12,Gear:20,'@Cement':30},'A hard die stamps several gears from one billet charge. A worn die keeps its steel. Dress the face with abrasive and send it back.');
 study(2,'Water hardening',4,'BearingTray',{'Bearing set':6,'@SteelPipe':20,Spring:8},'Cool entire racks of bearing races to harden the surface. The rack leaves the washer on its own belt.');
 study(3,'Copper filtration',6,'FilterFrame',{'@CopperSheet':20,Clinker:12,Gauze:15},'A reusable filter recovers copper and mineral salts from wet ore. A dry smelter still makes sense where water is scarce.');
 study(4,'Electroforming',8,'ChargedCell',{CellStack:4,'@AluminumCasing':12,'@CircuitBoard':10},'Transfer electrical work between sites in rechargeable cells. Return the discharged cell to the acid plant.');
 function add(id,title,machine,gate,s,i,o){
  const b=buildings.find(a=>a.n===machine);
  const native=b?null:machine;
  const labels={AssemblerMk1:'Assembler',ManufacturerMk1:'Manufacturer',ConstructorMk1:'Constructor',Blender:'Blender',OilRefinery:'Refinery',FoundryMk1:'Foundry'};
  if(!b&&!labels[machine])throw Error(machine);
  recipes.push({id,name:title,title,machine,station:b?b.title:labels[machine],...(native?{native}:{}),gate,s,i:bill(i),o:bill(o)});
 }
 const A='AssemblerMk1',M='ManufacturerMk1',C='ConstructorMk1',B='Blender',R='OilRefinery',F='FoundryMk1',S='Shaker',W='Wash deck';
 // Dies can circulate with power, iron and common abrasive. The original
 // cutter is cheaper for a single line. This process pays off at scale.
 add('DieCut','Gear Die',A,'Cycle1',20,{'@SteelPlate':4,Gear:1},{Die:1});
 add('ChargeDie','Load Gear Die',A,'Cycle1',12,{Die:1,Iron:6},{PressKit:1});
 add('StampGears','Die-formed Gears',S,'Cycle1',12,{PressKit:1},{Gear:6,WornDie:1});
 add('DressDie','Resurface Gear Die',A,'Cycle1',12,{WornDie:1,'@Cement':1},{Die:1});
 add('DiamondDress','Diamond Dressing',A,'Cycle1',12,{WornDie:20,'@Diamond':1},{Die:20});
 // Racks are permanent inventory. Two material choices reach the same rack.
 add('BendTray','Quench Rack',A,'Cycle2',15,{'@SteelPipe':4,Spring:6},{EmptyTray:1});
 add('TurnRace','Bearing Race',C,'Cycle2',6,{'@SteelPipe':2},{BearingBlank:3});
 add('AlloyRace','Bronze-lined Race',F,'Cycle2',8,{Bronze:1,'@SteelIngot':2},{BearingBlank:6});
 add('LoadTray','Load Quench Rack',A,'Cycle2',12,{EmptyTray:1,BearingBlank:6},{BearingTray:1});
 add('Immerse','Quenched Bearings',W,'Cycle2',12,{BearingTray:1,Water:12},{'Bearing set':6,EmptyTray:1});
 // No ocean-biome requirement. Limestone, quartz and sulfur support a dry
 // route. The river branch delivers both copper and recovered mineral salts.
 add('SaltRoast','Mineral Salts',F,'Hub6',8,{Limestone:4,'@Sulfur':1},{MineralSalt:4});
 add('Permeable','Porous Ceramic','Kiln','Hub6',8,{Clinker:2,'@Silica':2},{CeramicBed:2});
 add('Sintered','Salt-fired Ceramic','Kiln','Hub6',8,{Clinker:3,MineralSalt:1},{CeramicBed:2});
 add('CopperSeal','Crush Washer',A,'Hub5',8,{Ribbon:2,Spring:2},{PackingRing:2});
 add('Oakum','Fibre Gland Packing',A,'Hub5',10,{'@GenericBiomass':6,Gauze:2},{PackingRing:2});
 add('Braid','Gland Packing',A,'Hub6',6,{Gauze:2,'@Rubber':1},{PackingRing:3});
 add('FibreBraid','Braided Gland Packing',A,'Hub7',8,{Felt:2,Ribbon:1},{PackingRing:6});
 add('Maintenance','Maintenance Kit','Fitting table','Hub6',12,{'Bearing set':2,'Check valve':1,PackingRing:3},{ServiceKit:2});
 add('WetCopper','Copper Sludge',R,'Cycle3',8,{'Copper ore':8,Water:12},{CopperSludge:4});
 add('FilterPress','Filter Basket',A,'Cycle3',10,{CeramicBed:2,Gauze:4},{FilterFrame:1});
 add('PackFilter','Load Filter Basket',A,'Cycle3',8,{FilterFrame:1,CopperSludge:4},{LoadedFilter:1});
 add('StripFilter','Strip Filter Basket',S,'Cycle3',8,{LoadedFilter:1},{FilterCake:4,FilterFrame:1});
 add('SaltLeach','Copper Recovery',W,'Cycle3',8,{FilterCake:4,Water:4},{'@CopperIngot':12,MineralSalt:2});
 add('SaltResin','Resin Treatment',R,'Cycle3',8,{MineralSalt:2,'@HeavyOilResidue':4},{'@Plastic':4,'@LiquidFuel':1});
 add('SaltAcid','Acid Recovery','Mixer','Hub8',8,{MineralSalt:8,Water:8},{'@SulfuricAcid':2});
 // A disposable rotor cartridge has a different transport problem from a
 // distributed cell line. Both discharge to ordinary stock items.
 add('AnodeStack','Electrode Stack',M,'Hub8',16,{Copper:4,CeramicBed:2,Contact:2,'@AluminumCasing':4},{CellStack:2});
 add('NewCell','Industrial Cell',A,'Cycle4',16,{CellStack:2,PackingRing:4},{SpentCell:1});
 add('ChargeCell','Cell Charging',R,'Cycle4',12,{SpentCell:1,'@SulfuricAcid':3},{ChargedCell:1,Water:2});
 add('FitCore','Motor Armature',M,'Cycle4',12,{ChargedCell:1,'@Rotor':4,'@Stator':2,Coil:2},{RotorCore:1});
 add('ElectroMotor','Electroformed Motors',S,'Cycle4',12,{RotorCore:1},{'@Motor':4,SpentCell:1});
 add('WetBattery','Ceramic Battery',B,'Hub9',6,{CellStack:1,'@AluminumCasing':2,'@SulfuricAcid':4,'@AluminaSolution':4},{'@Battery':2,Water:3});
 // New uses for ordinary plant and packaging. All default processes remain
 // accessible with no recovered carriers, drive finds or MAM patents.
 add('RelayRack','Insulated Control Rod',M,'Hub9',24,{'Trip relay':2,'@Stator':3,CeramicBed:4,'@CircuitBoardHighSpeed':1},{'@ElectromagneticControlRod':3});
 add('GasketTank','Sealed Fluid Canisters',A,'Hub6',10,{'@CopperSheet':3,PackingRing:1},{'@FluidCanister':8});
 add('PaperSpacer','Laminated Contact',A,'Hub7',10,{'Card stock':4,'@HighSpeedWire':12},{Contact:6});
 add('WindCore','Wound Stator',A,'Hub5',10,{'@SteelPipe':3,Ribbon:3},{'@Stator':1});
 add('CableReel','Cable Winding',A,'Hub4',8,{Coil:1,Wire:4},{Cable:8});
 add('BeltBush','Riveted Support',A,'Hub3',10,{Channel:2,'Iron Plate':4},{Trestle:1});
 add('ClayForm','Dry Clinker','Kiln','Hub6',8,{Limestone:8,'@PetroleumCoke':4},{Clinker:3});
 add('GauzeSieve','Sift Tin',S,'Hub4',8,{Cassiterite:4},{'Tin fines':4,Limestone:1});
 add('TinSolder','Tinned Wire',A,'Hub4',8,{Tin:1,Wire:6},{Contact:3});
 add('SpunSpring','Wire Springs',C,'Hub3',8,{Wire:6},{Spring:4});
 add('StampedCase','Stamped Machine Casing',A,'Hub3',12,{Sheet:2,Rivets:4},{Casing:2});
 add('SinterRing','Machined Packing','Tool bench','Hub8',8,{Seal:1},{PackingRing:4});
 add('PorcelainLiner','Ceramic Pipe Insulation',A,'Hub6',12,{CeramicBed:2,'@SteelPipe':2},{Insulator:4});
 add('DepositGlass','Wash Quartz',W,'Hub8',6,{Quartz:4,Water:6},{'Sight glass':2,'@Silica':2});
 add('ShredRag','Recover Pulp','Cylinder mill','Hub7',8,{'@Fabric':3,Water:4},{'Mineral pulp':6});
 add('BypassPulp','Dry Fibre',C,'Hub7',8,{'@Fabric':3},{Felt:4});
 add('EncasedPressure','Encased Platen',A,'Hub7',10,{'@SteelPlateReinforced':1,Clinker:4},{'Pressure bed':1});
 add('CastPin','Steel Spindles',C,'Hub4',6,{'@SteelIngot':2},{Spindle:3});
 // The wet and dry routes intersect the construction and project graph.
 const set=(id,v)=>{let r=recipes.find(x=>x.id===id);if(!r)throw Error(id);r.i=bill(v)};
 set('Valvechest',{'Lift pump':1,'@SteelPipe':2,PackingRing:3});
 set('Potting',{Resin:6,'Light oil':6});
 set('Linecondenser',{'Traction unit':1,'Cold head':1,ServiceKit:2});
 set('Cloudlouvre',{'Sky rudder':1,'Line condenser':1,CellStack:3});
 const wash=buildings.find(b=>b.id==='Washdeck');
 wash.gate=4;wash.i=bill({'@SteelPlate':8,'@SteelPipe':12,'Lift pump':2,'@ModularFrame':4});
 wash.desc='Quenches loaded racks and washes ores. The return belt carries racks, salts or tailings depending on the feed.';
};
