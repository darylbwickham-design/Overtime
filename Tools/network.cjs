'use strict';
// Keys beginning with @ identify a base item. Costs are per batch. Keep the
// original producer and recipe identity so templates, belt filters and alts work.
const {by,steps,plans,fluid,pathOf}=require('./database.cjs');
const assert=require('node:assert/strict');
const stock=x=>x.startsWith('@')?'Desc_'+x.slice(1)+'_C':x;
const entries=obj=>Object.fromEntries(Object.entries(obj).map(([x,v])=>[stock(x),v]));
const native=['StartingRecipes','1-2','1-1','2-1','3-4','4-1','5-1','5-2','7-1','8-2','9-1'];
const gates=native.map(n=>steps['Schematic_'+n+'_C']);
module.exports=function network(data){
 const {items,schematics,buildings,recipes,raw,fluids}=data;
 const mods=new Map(),notes=[];
 const phase=(n,i)=>({n,index:notes.push(n),i:entries(i)});
 // Stocks are no longer duplicated for five orders. Each branch returns to
 // the ordinary Project Assembly line at a different point in manufacturing.
 data.phases=[
  phase('Load handling',{'@SpaceElevatorPart_1':50,'Cable hoist':20,'Sump pack':10}),
  phase('Grid connection',{'@SpaceElevatorPart_2':250,'@SpaceElevatorPart_3':100,'Powered winch':40,'Switch block':80}),
  phase('Freight terminals',{'@SpaceElevatorPart_4':100,'@SpaceElevatorPart_5':50,'Traction unit':30,'Survey roll':120}),
  phase('Orbital assembly',{'@SpaceElevatorPart_6':200,'@SpaceElevatorPart_7':80,'@SpaceElevatorPart_8':50,'@SpaceElevatorPart_9':40,'Line condenser':24}),
  phase('Project Assembly',{'@SpaceElevatorPart_10':120,'@SpaceElevatorPart_11':60,'@SpaceElevatorPart_12':100,'Cloud engine':24})
 ];
 function patch(k,i,s,o){
  const p=plans['Recipe_'+k+'_C'];assert(p,k);
  assert(!mods.has(p.id),p.id);
  const e={kind:'recipe',id:p.id,title:p.title,path:p.path,build:p.build,i:entries(i),...(s?{s}:{}),...(o?{o:entries(o)}:{})};
  mods.set(p.id,e);
 }
 // Different milestones can be pursued in either order. Entries are on the
 // existing HUB cards and use the same purchase and reward preview as stock.
 function hub(k,i){
  const p=steps['Schematic_'+k+'_C'];assert(p,k);
  const num=native.indexOf(k);
  mods.set(p.id,{kind:'schematic',id:p.id,title:p.title,path:p.path,...(i?{i:entries(i)}:{}),...(num>=0?{grant:'Hub'+num}:{})});
 }
 hub(native[0]);
 hub('1-1',{'@Cement':60,Channel:20,'Iron Plate':30});
 hub('1-2',{'Iron Plate':40,Gear:8,Wire:80});
 hub('1-3',{'@IronScrew':60,Spindle:10,Cable:24});
 hub('2-1',{'@IronPlateReinforced':18,Flywheel:8,Spindle:12,Cable:40});
 hub('2-2',{'@IronScrew':40,Gear:8,Cable:20});
 hub('2-5',{'@Cement':80,Channel:12,Wire:120,'Iron Plate':40});
 hub('3-2',{'@IronPlateReinforced':20,Drum:6,Channel:30});
 hub('3-1',{'@Rotor':20,'Sump pack':4,'@IronPlateReinforced':30,Cable:60});
 hub('3-4',{'@ModularFrame':20,'Cable hoist':8,'@Cement':80,'@Rotor':20});
 hub('3-3',{'@ModularFrame':15,'Cable hoist':4,'@Rotor':25});
 hub('4-1',{'@SteelPipe':60,'Bearing set':12,'@ModularFrame':30,Contact:24});
 hub('4-3',{'@SteelPlateReinforced':20,Coil:40,'Switch block':12});
 hub('4-4',{'@SteelPipe':70,Tube:80,'Check valve':20});
 hub('4-5',{'@ModularFrame':32,'@SteelPlate':40,Escapement:8,Cable:120});
 hub('5-3',{'@SteelPlate':100,'Bearing set':16,'@SteelPipe':50});
 hub('5-1',{'@Motor':30,'@SteelPlateReinforced':50,'Sump pack':8,'Powered winch':10});
 hub('5-4',{'@Plastic':160,'@SteelPipe':40,'Valve chest':10});
 hub('5-2',{'@ModularFrame':60,'@Motor':30,'@CircuitBoard':24,Manifold:10});
 hub('5-5',{'@Motor':40,'@Rubber':80,'Powered winch':12,'Valve chest':12});
 hub('6-1',{'@SteelPlateReinforced':50,'@Rubber':120,Governor:8});
 hub('6-3',{'@Motor':60,'@SteelPlate':240,'Powered winch':12,'Bearing set':48});
 hub('6-5',{'@Plastic':120,'@Rubber':120,Manifold:24});
 hub('6-7',{'@Computer':20,'@SteelPipe':80,'Trip relay':20});
 hub('6-6',{'@Computer':24,'@ModularFrameHeavy':30,'Survey roll':40});
 hub('7-1',{'@Computer':30,'@ModularFrameHeavy':40,'Traction unit':10,'Pressure bed':40});
 hub('7-2',{'@AluminumPlate':150,'@SteelPlateReinforced':100,'Bearing set':60});
 hub('7-5',{'@AluminumCasing':100,'@Computer':60,'Sight pack':20,'Trip relay':48});
 hub('7-4',{'@ModularFrameLightweight':24,'@AluminumPlate':80,'@Motor':50,'Sight pack':12});
 hub('8-2',{'@ModularFrameLightweight':32,'@AluminumCasing':150,Jacket:12,'Heat stack':12});
 hub('8-1',{'@ComputerSuper':24,'@ModularFrameHeavy':50,Compressor:24,'Trip relay':60});
 hub('8-4',{'@ModularFrameFused':20,'@ComputerSuper':24,'Cold head':10});
 hub('8-5',{'@MotorLightweight':20,'@ModularFrameFused':20,'Line condenser':6});
 hub('9-1',{'@ModularFrameFused':32,'@ModularFrameLightweight':75,'Line condenser':12});
 hub('9-2',{'@TimeCrystal':24,'@FicsiteMesh':100,'Servo drive':12,'@ComputerSuper':40});
 hub('9-3',{'@TemporalProcessor':20,'@TimeCrystal':20,'Servo board':24});
 hub('9-4',{'@QuantumOscillator':24,'@MotorLightweight':25,'Slew frame':12});
 hub('9-5',{'@FicsiteMesh':250,'@AluminumPlate':400,'Servo drive':20});
 // The first smelter takes the actual crusher product. Plates, rods and
 // foundries all share the same iron ingot. Forgings are for rotating parts.
 patch('IngotIron',{Crush:1});
 patch('IronPlate',{Sheet:2},6,{'@IronPlate':3});
 patch('IronPlateReinforced',{'Iron Plate':4,Rivets:8});
 patch('Rotor',{Spindle:2,Gear:2});
 patch('ModularFrame',{'@IronPlateReinforced':2,Channel:4});
 patch('IngotSteel',{Crush:3,Coal:3});
 patch('Stator',{Coil:2,'@SteelPipe':2});
 patch('Motor',{'@Rotor':2,'Field cage':1});
 patch('CircuitBoard',{'Switch block':1,'@Plastic':3});
 patch('ModularFrameHeavy',{'@ModularFrame':4,'@SteelPipe':8,'@SteelPlateReinforced':4,Trestle:2});
 patch('Computer',{'@CircuitBoard':3,'@Cable':6,'@Plastic':8,'Trip plate':2});
 patch('HeatSink',{'@AluminumPlate':4,Ribbon:6});
 patch('RadioControlUnit',{'@AluminumCasing':16,'Sight pack':1,'@Computer':2,'@CrystalOscillator':1});
 patch('CoolingSystem',{'@AluminumPlateReinforced':2,Seal:4,Water:5,'@NitrogenGas':20});
 patch('FusedModularFrame',{'@ModularFrameHeavy':1,'@AluminumCasing':20,Coolant:4,'@NitrogenGas':25});
 patch('MotorTurbo',{'@CoolingSystem':2,'@ModularFrameLightweight':1,'@Motor':3,'Cold head':1});
 patch('ComputerSuper',{'@Computer':3,'@CircuitBoardHighSpeed':2,'@HighSpeedConnector':2,'Trip relay':2});
 patch('SAMFluctuator',{'@SAMIngot':6,Coil:1,'@SteelPipe':2});
 patch('SuperpositionOscillator',{'@DarkMatter':6,'Servo board':1,'@CrystalOscillator':1,'@QuantumEnergy':25});
 patch('SpaceElevatorPart_1',{'@IronPlateReinforced':1,'@Rotor':1},20);
 patch('SpaceElevatorPart_2',{'@ModularFrame':1,Trestle:1});
 patch('SpaceElevatorPart_3',{'@Stator':1,'Switch block':1});
 patch('SpaceElevatorPart_4',{'@Motor':2,'@SpaceElevatorPart_1':2,'Cable hoist':1,'@Rubber':6});
 patch('SpaceElevatorPart_5',{'@SpaceElevatorPart_3':3,'@Computer':1,'@ModularFrameHeavy':1,'Trip relay':1});
 patch('SpaceElevatorPart_6',{'@SpaceElevatorPart_2':4,'@ElectromagneticControlRod':2});
 patch('SpaceElevatorPart_7',{'@SpaceElevatorPart_5':1,'@ComputerSuper':1});
 patch('SpaceElevatorPart_8',{'@SpaceElevatorPart_4':4,'@MotorLightweight':1,'Traction unit':1,'@ModularFrameFused':2});
 patch('SpaceElevatorPart_9',{'@CopperDust':160,'@PressureConversionCube':1});
 patch('SpaceElevatorPart_10',{'@SpaceElevatorPart_7':1,'@FicsiteMesh':60,Water:20});
 patch('SpaceElevatorPart_11',{'@SpaceElevatorPart_8':1,'@SingularityCell':3,'@QuantumOscillator':1,'Sky rudder':1});
 patch('SpaceElevatorPart_12',{'@SpaceElevatorPart_6':1,'@TemporalProcessor':1,'@QuantumOscillator':1,'@QuantumEnergy':20});
 // Construction kits replace a stock component. Never add a fixed component
 // cost to every centimetre of belt, power line or pipe.
 function refit(id,from,k,v){
  const p=plans['Recipe_'+id+'_C'];assert(p,id);
  const old=stock('@'+from);assert(p.i[old],id+' '+from);
  const i={...p.i};delete i[old];i[k]=v;patch(id,i);
 }
 const fit=[
 ['SmelterBasicMk1','IronRod','Channel',2],['ConstructorMk1','IronPlateReinforced','Gear',3],
 ['MinerMk1','IronPlate','Spindle',4],['StorageContainerMk1','IronRod','Channel',4],
 ['ConveyorAttachmentSplitter','IronPlate','Gear',1],['ConveyorAttachmentMerger','IronPlate','Spindle',1],
 ['AssemblerMk1','IronPlateReinforced','Channel',6],['SpaceElevator','IronRod','Cable hoist',4],
 ['ResourceSink','Cable','Gear',6],['GeneratorCoal','Rotor','Sump pack',2],['WaterPump','Rotor','Lift pump',2],
 ['PipelinePump','Rotor','Check valve',2],['PipeStorageTank','CopperSheet','Tube',8],
 ['SmelterMk1','Rotor','Casing',4],['MinerMk2','SteelPipe','Cable hoist',2],
 ['Tractor','Rotor','Drum',2],['TruckStation','Rotor','Cable hoist',2],
 ['PowerStorageMk1','Wire','Coil',12],['PipeHyperStart','Rotor','Check valve',3],
 ['BlueprintDesigner','Cable','Escapement',2],['OilPump','Motor','Powered winch',2],
 ['OilRefinery','Motor','Manifold',2],['Packager','Rubber','Valve chest',2],
 ['GeneratorFuel','Motor','ServiceKit',6],['IndustrialTank','CopperSheet','Valve chest',2],
 ['ManufacturerMk1','Motor','Powered winch',3],['StorageContainerMk2','SteelPipe','Drum',2],
 ['TrainStation','Wire','Powered winch',4],['TrainDockingStation','Motor','Powered winch',3],
 ['TrainDockingStationLiquid','Motor','Manifold',3],['Locomotive','Motor','Motor',4],
 ['FreightWagon','SteelPipe','Bearing set',8],['Truck','Motor','Motor',4],
 ['BlueprintDesigner_Mk2','Rubber','Survey roll',8],['PipelinePumpMK2','Motor','Manifold',1],
 ['Blender','Motor','Compressor',3],['FrackingSmasher','Motor','Compressor',6],
 ['DroneStation','HighSpeedConnector','Sight pack',4],['DroneTransport','Motor','Sight pack',2],
 ['GeneratorNuclear','Cable','Trip relay',12],['MinerMk3','MotorLightweight','Traction unit',4],
 ['HadronCollider','CoolingSystem','CellStack',10],['Converter','CoolingSystem','Line condenser',2],
 ['QuantumEncoder','CoolingSystem','Servo drive',4],['BlueprintDesigner_Mk3','TimeCrystal','Servo board',8]
 ];
 for(const a of fit)refit(...a);
 // A built belt, rather than the research bill, is a persistent material sink.
 // Mk.1 remains the plate a player starts with. A lift also needs its drum.
 patch('ConveyorLiftMk1',{Drum:1});patch('ConveyorLiftMk2',{'@IronPlateReinforced':1,Gear:1});
 patch('ConveyorBeltMk3',{Channel:1,'@SteelPlate':1});
 patch('ConveyorLiftMk3',{'@SteelPlate':1,'Bearing set':1});
 patch('ConveyorLiftMk4',{'@SteelPlateReinforced':1,'Bearing set':1});
 patch('ConveyorLiftMk5',{'@AluminumPlate':1,'Bearing set':1});
 patch('ConveyorLiftMk6',{'@FicsiteMesh':1,'Servo board':1});
 // Custom production changes are applied before binding the unlocks.
 require('./metal.cjs')(data,entries);
 for(const r of require('./processes.cjs'))recipes.push({...r,station:buildings.find(b=>b.n===r.machine).title});
 require('./cycles.cjs')(data,entries);
 require('./industry.cjs')(data,entries,mods);
 const works=require('./plant4.cjs');
 works.addUnits(data);
 require('./site-kits.cjs')(data,mods);
 require('./process-map.cjs')(data,mods);
 works.install(data,mods);
 require('./precision4.cjs')(data,mods);
 require('./district5.cjs')(data,mods);
 require('./research6.cjs')(data,mods);
 for(const b of buildings)assert.equal(b.ports.length,5);
 for(const s of schematics){
   s.recipes=recipes.filter(r=>r.gate===s.id).map(r=>r.id);
   s.builds=buildings.filter(b=>'Hub'+b.gate===s.id).map(b=>b.id);
   if(s.t){const a=gates[+s.id.slice(3)];s.stock=a.path;s.title=a.title;s.tier=a.tier;s.i=mods.get(a.id)?.i||{};s.parent=[]}
 }
 data.stock=[...mods.values()];
 const bills=[...recipes,...data.stock,...buildings,...schematics,...data.phases];
 for(const x of bills)for(const k of [...Object.keys(x.i||{}),...Object.keys(x.o||{})]){
   if(items.some(i=>i.n===k)||raw[k])continue;
   const a=pathOf[k];assert(a,k+' in '+(x.id||x.n));
   raw[k]=a.startsWith('/Game/FactoryGame/Resource/')?a.slice('/Game/FactoryGame/Resource/'.length):a;
   if(fluid(k)&&!fluids.includes(k))fluids.push(k);
 }
 for(const item of items){
   item.uses=recipes.filter(r=>!r.route&&item.n in r.i).map(r=>r.name);
   item.makes=recipes.filter(r=>!r.route&&item.n in r.o).map(r=>r.machine);
   item.stockUses=data.stock.filter(r=>r.i?.[item.n]).map(r=>r.title);
 }
};
