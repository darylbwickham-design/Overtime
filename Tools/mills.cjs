'use strict';
module.exports=function mills(data,bill,{add,part,patch,edit}){
 for(const [id,title] of Object.entries({
  Strap:'Punched Strip',SlugBlank:'Iron Punchings',Slab:'Steel Slab',MillScale:'Mill Scale',
  StripCoil:'Steel Coil',Scrap:'Steel Offcuts',GrindingWheel:'Grinding Wheel',
  Broach:'Spline Broach',LoadedBroach:'Broaching Fixture',DullBroach:'Worn Broach',
  Grindings:'Grinding Swarf',DriveShaft:'Splined Shaft',Axlebox:'Axle Box',Wheelset:'Wheelset',
  Ferrite:'Ferrite Powder',Magnet:'Permanent Magnet',RotorStack:'Magnetic Rotor',
  PolishingPad:'Polishing Pad',SpentPad:'Loaded Lapping Plate',
  OpticalFlat:'Optical Flat',LensBlank:'Lens Blank',Interferometer:'Interferometer',
  Inverter:'Traction Inverter',BearingSteel:'Bearing Steel'
 }))part(id,title);
 part('Emulsion','Cutting Fluid',true);part('SumpOil','Spent Cutting Fluid',true);
 const S='Shaker',C='ConstructorMk1',A='AssemblerMk1',F='FoundryMk1',W='Wash deck',R='OilRefinery',K='Kiln',B='Blender',P='Fitting table',Q='Clean bench',G='Gantry';
 const plant=id=>data.buildings.find(p=>p.id===id);
 // The separator can sort the punched holes out of a strip long before ore dressing.
 Object.assign(plant('Shaker'),{i:bill({Channel:4,Drum:1,Gear:4}),gate:1,
  desc:'Separates strips from punchings, steel from scale and concentrates from ore. Leave room for both conveyor outlets.'});
 add('Pierce','Punched Strip',S,'Hub1',6,{Sheet:2},{Strap:2,SlugBlank:1});
 add('Upset','Cold-Headed Rivets',C,'Hub1',6,{SlugBlank:1},{Rivets:4});
 add('BlankRod','Drawn Iron Rod',C,'Hub1',4,{SlugBlank:2},{'Iron Rod':1});
 add('Shim','Shim Spring',P,'Hub2',6,{SlugBlank:1,Strap:1},{Spring:3});
 add('StackedPlate','Laminated Iron Plate',P,'Hub1',6,{Strap:2,SlugBlank:1},{'Iron Plate':3});
 edit('Trestle',{i:{Channel:2,Strap:2,Rivets:4}});
 // 45/min steel supplies one hot line. One pass can serve 15 beams or
 // 30 pipes per minute. The second cut recovers steel for a smaller melt.
 add('HotRoll','Hot Rolling',S,'Hub4',4,{'@SteelIngot':3},{Slab:2,MillScale:1});
 add('Skelp','Steel Coil',S,'Hub4',4,{Slab:2},{StripCoil:3,Scrap:1});
 patch('SteelBeam',{Slab:2},4,{'@SteelPlate':1});
 patch('SteelPipe',{StripCoil:3},4,{'@SteelPipe':2});
 add('Remelt','Offcut Remelting','Hearth','Hub4',16,{Scrap:4},{'@SteelIngot':2});
 add('OxideCement','Iron Oxide Cement',A,'Hub4',4,{MillScale:1,Limestone:4},{'@Cement':2});
 add('FerriteBake','Ferrite Powder',F,'Hub4',8,{MillScale:3,Coke:1},{Ferrite:2});
 add('DirectFerrite','Roasted Ferrite',F,'Hub4',8,{'Rich iron':4,CoalFines:1},{Ferrite:2});
 add('Magnetise','Permanent Magnet',A,'Hub4',8,{Ferrite:2,Coil:1},{Magnet:2});
 add('ScrapLath','Expanded Metal',S,'Hub4',8,{Scrap:3},{Gauze:3,SlugBlank:1});
 add('RoughShaft','Splined Shaft','Tool bench','Hub4',8,{Slab:2},{DriveShaft:1});
 add('Hone','Grinding Wheel',A,'Hub4',12,{MillScale:2,'@Cement':1},{GrindingWheel:1});
 add('PowderBearing','Sintered Bearing',F,'Hub5',10,{Grindings:3,Bronze:1},{'Bearing set':2});
 // One broach is returned after a charge of six coils. Spent tools can
 // be dry-ground or wet-ground. A direct cut works without any tooling.
 add('ToolGrind','Spline Broach',P,'Hub5',16,{Slab:3,GrindingWheel:2,Spindle:2},{Broach:1});
 add('MountBroach','Load Broaching Fixture',A,'Hub5',12,{StripCoil:6,Broach:1},{LoadedBroach:1});
 add('DrawShaft','Broached Shafts',S,'Hub5',12,{LoadedBroach:1},{DriveShaft:4,DullBroach:1});
 add('WetGrind','Broach Grinding',W,'Hub5',12,{DullBroach:1,Water:6},{Broach:1,Grindings:1});
 add('Reface','Dry Sharpening',A,'Hub5',16,{DullBroach:1,GrindingWheel:1},{Broach:1});
 add('BearingBlend','Bearing Steel',F,'Hub5',12,{Scrap:4,Grindings:2},{BearingSteel:2});
 add('AlloyBearing','Alloy Bearing Steel',F,'Hub5',8,{Slab:2,Coke:1},{BearingSteel:2});
 add('CastRace','Ground Bearing Race',S,'Hub5',8,{BearingSteel:2},{'Bearing set':3,Grindings:1});
 add('Journal','Axle Box',P,'Hub5',12,{DriveShaft:1,'Bearing set':2,PackingRing:2},{Axlebox:1});
 add('WheelForge','Wheelset',P,'Hub5',15,{Axlebox:2,'@SteelPlate':2,StripCoil:2},{Wheelset:1});
 add('WindRotor','Magnetic Rotor',P,'Hub5',10,{Magnet:2,DriveShaft:1,Ribbon:1},{RotorStack:1});
 add('MagneticMotor','Permanent Magnet Motor',A,'Hub5',12,{RotorStack:1,'Field cage':1},{'@Motor':1});
 edit('Poweredwinch',{i:{'Cable hoist':1,Governor:1,'@Motor':1,DriveShaft:1}});
 edit('Fieldcage',{i:{'Bearing set':1,Coil:1,'@Stator':1,Magnet:1}});
 edit('Tractionunit',{i:{'Powered winch':1,Compressor:1,Wheelset:1,Inverter:1}});
 // Freight and power absorb the same production parts even between shipments.
 patch('FreightWagon',{'@ModularFrame':5,'@SteelPlate':10,Wheelset:2});
 patch('Truck',{'@SteelPlateReinforced':20,'@ModularFrame':20,'@Rubber':40,Motor:4,Axlebox:6});
 patch('ConveyorBeltMk4',{'@SteelPlateReinforced':1,Strap:1});
 patch('TrainStation',{'@SteelPlateReinforced':10,'@Plastic':50,'@Cement':50,'Powered winch':4,Axlebox:4});
 // Cutting fluid can be shipped as creosote feed, cleaned between batches,
 // or recovered into fuel. An isolated works can still use dry cutters.
 add('MachineOil','Cutting Fluid',K,'Hub6',8,{MineralSalt:1,Creosote:4},{Emulsion:4,ActivatedCarbon:1});
 add('CutBearing','Oil-Honed Bearings',R,'Hub6',8,{BearingSteel:2,Emulsion:4},{'Bearing set':4,SumpOil:4});
 add('CutGear','Gear Hobbing',R,'Hub6',8,{Iron:6,Emulsion:4},{Gear:5,SumpOil:4});
 add('CutAxle','Precision Shaft Grinding',R,'Hub6',8,{StripCoil:6,Emulsion:4},{DriveShaft:3,SumpOil:4});
 add('Settle','Cutting Fluid Recovery',R,'Hub6',8,{Gauze:1,SumpOil:4},{Grindings:1,Emulsion:3});
 add('BrakeFuel','Waste Oil Fuel',K,'Hub6',8,{CoalFines:1,SumpOil:4},{CarbonBlack:1,'@LiquidFuel':2});
 add('Degrease','Solvent Centrifuging','Mixer','Hub7',8,{SumpOil:4,Solvent:1},{Grindings:1,Emulsion:4});
 add('Extrude','Continuous Steel Pipe',R,'Hub6',8,{Slab:4,Emulsion:4},{'@SteelPipe':4,SumpOil:4});
 add('InverterModule','Traction Inverter',P,'Hub7',12,{Magnet:2,EtchedPanel:2,'@CircuitBoard':1,CarbonBrush:2},{Inverter:1});
 add('CompactInverter','Ceramic Inverter','Wet assembly','Hub7',15,{CeramicBed:2,RotorStack:1,'@CircuitBoard':2,Solvent:2},{Inverter:2});
 // A return circuit between the paper, optical and mineral shops.
 add('LapPad','Polishing Pad',A,'Hub7',12,{Felt:4,GrindingWheel:1},{PolishingPad:2});
 add('GlassCast','Lens Blank',K,'Hub8',8,{Quartz:4,Quicklime:1},{LensBlank:2,'Kiln gas':1});
 add('GlassPreform','Lens Preform',S,'Hub8',8,{'Sight glass':5},{LensBlank:4,'@Silica':1});
 add('CutLens','Ground Optical Flat',P,'Hub8',12,{LensBlank:2,GrindingWheel:1,Felt:2},{OpticalFlat:1});
 add('LapLens','Optical Polishing','Wet assembly','Hub8',12,{LensBlank:3,PolishingPad:1,Coolant:2},{OpticalFlat:3});
 add('UsedPad','Load Lapping Plate',A,'Hub8',12,{LensBlank:3,PolishingPad:1},{SpentPad:1});
 add('SplitPad','Optical Flat Separation',S,'Hub8',12,{SpentPad:1},{OpticalFlat:3,PolishingPad:1});
 add('OpticalGauge','Interferometer',Q,'Hub8',16,{OpticalFlat:2,CleanWafer:1,'Sight pack':1,Inverter:1},{Interferometer:1});
 edit('Slewframe',{i:{'Slew ring':3,'Cable hoist':1,Axlebox:2,Inverter:1}});
 edit('Linecondenser',{i:{'Traction unit':1,'Cold head':1,ServiceKit:2,Interferometer:1}});
 patch('RadioControlUnit',{'@AluminumCasing':16,Interferometer:1,'@Computer':2,'@CrystalOscillator':1});
};
