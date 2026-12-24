'use strict';
// The build gun still owns placement, snapping, lengths, upgrades, refunds and
// the event calendar. Only its per-recipe bill is changed. Use the installed
// game's complete recipe list, including the shop's nested material unlocks.
const assert = require('node:assert/strict');
const {by,plans,pathOf,fluid} = require('./database.cjs');

const producers = new Set([
 'SmelterBasicMk1','SmelterMk1','ConstructorMk1','AssemblerMk1','ManufacturerMk1',
 'OilRefinery','Blender','Packager','HadronCollider','Converter','QuantumEncoder'
]);
const sources = new Map();
for (const card of Object.values(by).filter(a=>a.mUnlocks)) {
 const type = card.ClassName==='Schematic_StartingRecipes_C'?'Starter':
  card.ClassName==='Schematic_SaveCompatibility_C'?'Legacy':
  /^Research_XMas_/i.test(card.ClassName)?'Seasonal':
  card.ClassName.startsWith('CBG_')?'Shop material':
  ({EST_Tutorial:'Tutorial',EST_Milestone:'HUB',EST_ResourceSink:'Shop',EST_MAM:'Research'})[card.mType]||'Hidden';
 for (const grant of card.mUnlocks) {
  for(const [,id] of String(grant.mRecipes||'').matchAll(/\.(Recipe_\w+_C)'/g)) {
   if(!plans[id]?.build)continue;
   if(!sources.has(id))sources.set(id,new Map());
   sources.get(id).set(card.ClassName,type);
  }
 }
}
const priority=['Starter','Tutorial','HUB','Shop','Shop material','Research','Seasonal','Legacy','Hidden'];
const bill = parts => Object.fromEntries(Object.entries(parts).map(([k,n])=>[
 k.startsWith('@')?'Desc_'+k.slice(1)+'_C':k,n
]));
function design(key,base,source) {
 const plan = (category,role,description,parts) => ({category,role,description,i:parts?bill(parts):null});
 const kit = (category,role,description,parts) => plan(category,role,description,{...base,...parts});

 if (producers.has(key))
  return plan('Production','Production equipment','The production schedule assigns this work to its replacement line.');
 if (key.startsWith('VehiclePath_'))
  return plan('Road freight','Route marker','Route markers stay free so a longer recording adds no cost to a vehicle.');
 if(source==='Legacy')
  return plan('Legacy','Existing structure','Save compatibility only. Keep the original refund and omit this piece from new layouts.');

 // Civil works. Match a profile across the straight, inverted, corner and
 // sloping variants. A change of direction must never add another supply line.
 if (/^(?:Foundation_Frame|Ramp_Frame|Flat_Frame|Wall_Frame|Pillar.*Frame)/.test(key)) {
  const size=key==='Pillar_Small_Frame'?1:key.startsWith('Pillar')?2:1;
  return plan('Structural steel','Open truss','Carry the deck on lattice girders and a prefabricated support frame. The opening leaves room for a service route.',{Girder:size,Trestle:1});
 }
 if(key==='FoundationGlass_01')
  return plan('Foundations','Inspection floor','Seat the transparent panel between two channels. Use this floor over a conveyor crossing.',{Channel:2,'@Silica':2});
 if(/^(?:Foundation_|Stair_|Ramp|InvertedRamp|(?:Down)?QuarterPipe)/.test(key)) {
  const units=key.startsWith('RampDouble')?2:1;
  if(/Asphalt/.test(key))
   return plan('Foundations','Roadbed','Bulk limestone forms the subbase. Use it at the quarry to stretch the concrete supply over long vehicle ramps.',{'@Cement':2*units,Limestone:3*units});
  if(/Polished/.test(key))
   return plan('Foundations','Finished slab','Fine cement goes over a mesh backing for a smooth finish in an enclosed production hall.',{'@Cement':3*units,Gauze:units});
  if(/Grip|Metal/.test(key))
   return plan('Foundations','Grip deck','Rolled sheet spans a channel rail. A rolling mill can supply a service floor without hauling concrete.',{Sheet:2*units,Channel:units});
  if(/Concrete/.test(key))
   return plan('Foundations','Cast slab','Cast solid decks from on-site concrete. Straight pieces, stairs and corners all take the same pour per span.',{'@Cement':4*units});
  return plan('Foundations','Precast bay','Seat the slab in a rolled channel. Run the same section into the conveyor uprights along its edge.',{'@Cement':3*units,Channel:units});
 }
 if(key.startsWith('Pillar')){
  const q=/Small/.test(key)?1:2;
  if(/Base/.test(key))return plan('Structural steel','Column shoe','Riveted anchor plates tie a column into its concrete footing.',{'@Cement':2*q,Rivets:2*q});
  if(/Concrete/.test(key))return plan('Structural steel','Reinforced pier','Use rods as internal reinforcement and keep the fluted channel stock for the deck above.',{'@Cement':2*q,'@IronRod':q});
  return plan('Structural steel','Built-up column','Join opposing channels to form a column that takes the same rivets as the surrounding cladding.',{Channel:2*q,Rivets:2*q});
 }
 if(key.startsWith('Beam')){
  if(/Connector|Support/.test(key)){
   const q=key.endsWith('Double')?2:1;
   return plan('Structural steel','Beam seat','Bend a saddle from sheet and bolt the end joint with the standard fastener stock.',{Sheet:q,Rivets:2*q});
  }
  if(key.startsWith('Beam_Cable'))return plan('Structural steel','Suspension cable','A cable run uses wound wire by length. The bundled profile carries three strands.',{Cable:key.endsWith('Cluster')?3:1});
  if(key==='Beam_Concrete')return plan('Structural steel','Lintel','A reinforced concrete lintel can be supplied by the same yard as the cast piers.',{'@Cement':1,'@IronRod':1});
  if(/Beam_H|Beam_Cross/.test(key))return plan('Structural steel','Flanged member','Use lattice girders to bridge wide bays above the main service spine.',{Girder:1});
  return plan('Structural steel','Secondary member','Use the smaller channel section by length for trim, ledgers and secondary supports.',{Channel:1});
 }
 if(key.startsWith('Roof')){
  if(/Window/.test(key))return plan('Roofs','Roof light','Run glazing bars across the roof light. Cut them from the same sections as the wall windows.',{'@Silica':2,Channel:1});
  if(/Tar/.test(key))return plan('Roofs','Seamed roof','A backing mesh and overlapping strips support the weatherproof surface.',{Gauze:1,Strap:1});
  if(/Metal|Roof_A_/.test(key))return plan('Roofs','Standing seam','Fold a seam in steel coil and secure it with a pair of rivets at the end of each bay.',{StripCoil:1,Rivets:2});
  return plan('Roofs','Light roof','Take the same rolled sheet as the walls, with a single channel under the seam.',{Sheet:1,Channel:1});
 }
 if(/^(?:Wall|SteelWall|BigGarageDoor|Gate_Automated)/.test(key)) {
  const steel=/Steel/.test(key),precast=/Concrete/.test(key);
  const skin=steel?{StripCoil:1}:precast?{'@Cement':2}:{Sheet:1};
  if(/Window/.test(key))return plan('Walls','Glazing bay','Set the window into a channel frame. Both fixed lights and opening sections share one glazing bill.',{'@Silica':2,Channel:1});
  if(/BigGarageDoor|Gate_Automated/.test(key))
   return plan('Walls','Powered doorway','A drum takes up the door above a pair of guide channels. The drive shares its cable stock with the lift line.',{...skin,Drum:1,Channel:2,Cable:2});
  if(/Door|Gate/.test(key))
   return plan('Walls','Access opening','The wall panel uses a spindle for its hinges and a channel to frame the opening.',{...skin,Spindle:1,Channel:1});
  if(/Conveyor/.test(key)){
   const n=Number(key.match(/_(\d\d)(?:_Steel)?$/)?.[1]||1);
   return plan('Walls','Belt opening','Allow one rolled liner around each opening. Carry matching spare sections to the conveyor run.',{...skin,Channel:n});
  }
  if (precast)return plan('Walls','Precast panel','Include an anchor pair in the concrete pour so these panels share fasteners with the column shoes.',{...skin,Rivets:2});
  return plan('Walls',steel?'Steel cladding':'Sheet cladding','Fasten the wall skin to the bay with the same rivets as the service deck.',{...skin,Rivets:2});
 }
 if(/^(?:Catwalk|Walkway)/.test(key))
  return plan('Access','Service gallery','One grated panel and two rails form a bay. Turns and junctions use the same stock as straight runs.',{Gauze:1,'@IronRod':2});
 if(/^(?:Fence|Railing|ChainLinkFence|TarpFence)/.test(key))
  return /ChainLink|Tarp/.test(key)?
   plan('Access','Screen fence','Stretch one mesh screen between the posts. The same mesh fits galleries above the line.',{Gauze:1,'@IronRod':1}):
   plan('Access','Guard rail','Attach a pair of rails with rivets left from the gallery supports.',{'@IronRod':2,Rivets:2});
 if(/^(?:Barrier|Concrete_Barrier)/.test(key))
  return plan('Access','Traffic barrier','A cast curb with a replaceable sheet face separates foot traffic from the truck lane.',{'@Cement':/Tall/.test(key)?3:2,Sheet:1});
 if(key==='Ladder')return plan('Access','Fixed ladder','Rivet the rungs directly to the frame. Keep each climbing segment cheap for tall stacks.',{'@IronRod':1,Rivets:2});
 if(key==='LookoutTower')return plan('Access','Survey tower','Four rolled uprights carry the inspection platform. It can go up before the assembly shop opens.',{Channel:4,Sheet:2,Rivets:4});
 if(key==='Elevator')return plan('Access','Lift shaft','Feed guide sections and glazing by length. Put the costly drive components at the stops.',{Channel:2,'@Silica':1});
 if(key==='ElevatorFloorStop')return plan('Access','Landing mechanism','A cable hoist and bearing pair operate the floor door, with one modular frame for its sill.',{'Cable hoist':1,'Bearing set':2,'@ModularFrame':1});

 // Keep sliding costs on the route. A support, junction or station is paid for
 // once when it is placed, irrespective of the length on either side.
 const belt=key.match(/^Conveyor(Belt|Lift)Mk([1-6])$/);
 if(belt) {
  const j=Number(belt[2])-1;
  const run=[{'@IronPlate':1},{Strap:2,Idler:1},{StripCoil:2,Idler:1},{'@SteelPlateReinforced':1,Idler:1},{'@AluminumPlate':1,Idler:1},{'@FicsiteMesh':1,'@TimeCrystal':1,Idler:1}][j];
  const drive=[{Spindle:1},{Gear:1},{'Bearing set':1},{DriveShaft:1},{PackingRing:1},{Magnet:1}][j];
  const title=['Starter plate','Punched strip','Coiled strip','Encased section','Aluminum slat','Ficsite carrier'][j];
  if(belt[1]==='Lift')return plan('Conveyors',title+' lift','Use the same tread as the horizontal belt. Add '+['a spindle','a gear','a bearing set','a splined shaft','gland packing','a magnet'][j]+' per lift section.',{...run,...drive});
  return plan('Conveyors',title+' belt',[
   'The first run takes starter plates. Keep the line available before Logistics unlocks the punch tooling.',
   'Punch two lengths from a pair of sheets. Send the centre blank to the rivet line for the supports.',
   'Slit the steel coil for long runs. Keep the scrap for a return furnace or expanded mesh.',
   'Bind a reinforced tread to the encased structural spine. Save splined shafts for changes in height.',
   'Use one light slat per length. Keep packing at the vertical sections so a long transfer does not consume seals.',
   'The last carrier pairs a ficsite lattice with a crystal. Keep its magnets at the lift.'
  ][j],run);
 }
 if(key==='ConveyorPoleStackable')return plan('Conveyors','Stackable support','A complete support frame carries one level of a conveyor rack. Use the punched strip for bracing and stamp the punchings into rivets.',{Trestle:1});
 if(key==='ConveyorPole')return plan('Conveyors','Floor support','Pair a rolled upright with a cast foot. Both come from the same supplies as a precast bay.',{Channel:1,'@Cement':1});
 if(/^(?:ConveyorCeilingAttachment|ConveyorPoleWall|ConveyorWallHole|FoundationPassthrough_Lift)$/.test(key))
  return plan('Conveyors','Suspended support','Use a formed channel and two rivets above the line or at a wall opening. No concrete foot is needed.',{Channel:1,Rivets:2});
 if(key==='ConveyorAttachmentSplitter')return plan('Conveyors','Indexing gate','A gear indexes the three discharge lanes. A junction box carries its wiring.',{Gear:1,TapBox:1});
 if(key==='ConveyorAttachmentMerger')return plan('Conveyors','Collector','One idler brings three incoming lanes onto a common belt. Pair it with a geared splitter for a bypass.',{Idler:1});
 if(key==='ConveyorAttachmentSplitterSmart')return plan('Conveyors','Selective gate','Add a logic board and rotor pair to the standard geared gate.',{Gear:1,'@Rotor':2,'@CircuitBoardHighSpeed':1});
 if(key==='ConveyorAttachmentSplitterProgrammable')return plan('Conveyors','Programmable gate','A dedicated board and gear for each exit let the computer route mixed loads.',{Gear:3,'@Computer':2,'@CircuitBoardHighSpeed':3});
 if(key==='ConveyorAttachmentMergerPriority')return plan('Conveyors','Priority collector','Add an oscillator to the common idler to meter priority infeed.',{Idler:1,'@ModularFrame':1,'@CrystalOscillator':1});
 if(key==='ConveyorMonitor')return plan('Conveyors','Belt counter','Couple the timing crystal to an idler and frame the readout in sheet.',{Idler:1,Sheet:2,'@QuartzCrystal':6,'@CrystalOscillator':1});

 if(/^Pipeline(?:MK2)?(?:_NoIndicator)?$/.test(key)) {
  if(key.includes('MK2'))return plan('Pipelines','Lined pipe','Upgrade the same tube with a polymer liner. The clean and indicator variants share a bill.',{Tube:1,'@Plastic':1});
  return plan('Pipelines','Rolled pipe','Roll an iron tube for each length. Keep the copper for the pump terminals and the check valves at the branches.',{Tube:1});
 }
 if(key==='PipelinePump')return plan('Pipelines','Booster pump','Put the non-return device inside the pump head. Add another valve to isolate the riser.',{'Lift pump':1,'Check valve':1,TapBox:1});
 if(key==='PipelinePumpMK2')return plan('Pipelines','Pressure booster','A manifold links the high-pressure pump to the riser. Fit its gland packing before connecting the motor.',{Manifold:1,'@Motor':1,PackingRing:2,'@ModularFrameHeavy':1});
 if(key==='Valve')return plan('Pipelines','Flow control','A check valve and spindle form the flow control body. Fit a packing ring where the stem leaves the housing.',{'Check valve':1,Spindle:1,PackingRing:1});
 if(key.startsWith('PipelineJunction_'))return plan('Pipelines','Branch fitting','Bring a tube for each leg. Crosses and tees can be supplied directly from the main pipe stock.',{Tube:key.endsWith('_T')?3:4});
 if(key==='PipeSupportStackable')return plan('Pipelines','Pipe rack','The same support frame as the stacked conveyor holds two formed saddles for a pipe rack.',{Trestle:1,Strap:2});
 if(key==='FoundationPassthrough_Pipe'||key.startsWith('PipeSupport'))return plan('Pipelines','Pipe saddle','Bend the punched strip around the pipe and rivet it to a channel. Carry the same fittings for penetrations.',{Strap:2,Channel:1,Rivets:2});
 if(key==='PipeStorageTank')return plan('Storage','Header tank','Keep a small buffer near the extractor. Rolled sheet forms the shell and a check valve protects the inlet.',{Sheet:8,Tube:2,'Check valve':1,Trestle:2});
 if(key==='IndustrialTank')return plan('Storage','Tank farm','Fit a pair of valve blocks to a common shell. The blocks also equip fluid freight platforms.',{Girder:4,StripCoil:6,'Valve chest':2,'@Plastic':12});
 if(key==='StorageContainerMk1')return plan('Storage','Yard bin','Build the first receiving bin with hand-rolled sheet and four corner channels.',{Sheet:6,Channel:4});
 if(key==='StorageContainerMk2')return plan('Storage','Double-deck store','A girder frame carries the upper bin. Stock one idler for each transfer port.',{Girder:4,StripCoil:8,Idler:4,Trestle:2});
 if(['StorageMedkit','StorageHazard','StoragePlayer'].includes(key)) {
  if(key==='StorageMedkit')return plan('Storage','Medical cabinet','A removable mesh tray fits inside a sheet enclosure with spring catches.',{Sheet:3,Gauze:1,Spring:2});
  if(key==='StorageHazard')return plan('Storage','Marked cabinet','A second sheet lining distinguishes the marked cabinet. Its storage rules remain the same.',{Sheet:6,Rivets:4,Channel:1});
  return plan('Storage','Tool chest','Fold the side walls from the sheet supply and pin the lid on a spindle.',{Sheet:3,Spindle:1,Rivets:2});
 }
 if(key==='StackableShelf')return plan('Storage','Open shelving','One channel braces the thin sheet shelf. Repeat the unit to extend the rack.',{Channel:1,Sheet:1});
 if(key==='CentralStorage')return plan('Storage','Depot connection','Terminate the belt at a serviceable drive. Preserve the Mercer Sphere and SAM requirement for each remote link.',{'@WAT2':1,'@SAMFluctuator':10,'@ModularFrame':10,TapBox:4,Idler:2});

 if(/^MinerMk/.test(key)){
  const j=Number(key.at(-1));
  const nr={'BP_ItemDescriptorPortableMiner_C':j};
  if(j===1)return plan('Extraction','Starter drill','Mount the portable miner in concrete and fit four spindles to its head. All components can be made before Logistics.',{...nr,'@Cement':8,Spindle:4,Channel:2});
  if(j===2)return plan('Extraction','Geared drill','Lower the rig with the same cable hoists as a truck terminal. Mount the drive in a pair of axle boxes.',{...nr,'@SteelPlateReinforced':8,Girder:4,'Cable hoist':2,Axlebox:2});
  return plan('Extraction','Deep drill','Each portable head has a separate traction unit. Keep the fused body and supervisory computers for the shared rig.',{...nr,'@ComputerSuper':4,'@ModularFrameFused':8,'Traction unit':3,Axlebox:6});
 }
 if(key==='WaterPump')return plan('Extraction','Intake station','Pair two lift pumps with a screened intake and a support frame. The mesh and valve line can run before the first water is available.',{'Lift pump':2,Gauze:6,Trestle:2,TapBox:2});
 if(key==='OilPump')return plan('Extraction','Oil well','A winch lowers the pump string. Fit the pump kits and glands at the surface before bringing up the first crude.',{'Powered winch':2,'Sump pack':2,Girder:8,PackingRing:4,Cable:20});
 if(key==='FrackingSmasher')return plan('Extraction','Central pressurizer','Six compressors charge one well group. Separate metering hardware travels to the individual outlets.',{'@ModularFrameLightweight':6,'@ModularFrameHeavy':12,Compressor:6,'Pressure bed':6,'@AluminumPlate':32});
 if(key==='FrackingExtractor')return plan('Extraction','Well outlet','Each satellite takes a manifold and a packing pair. Leave the compressor sets at the centre.',{Manifold:1,PackingRing:2,'@AluminumCasing':6});

 if(key==='GeneratorBiomass_Automated')return plan('Generation','Start-up set','A flywheel smooths the drive. The feed and generator can be built entirely from the starter workshop.',{Flywheel:2,Spindle:2,Wire:20,Sheet:6});
 if(key==='GeneratorCoal')return plan('Generation','Steam set','One turbine cartridge drives the generator. Fit a pump kit on the water side and a drum at the coal inlet. The entire set can be built before steel.',{Turbine:1,'Sump pack':1,Drum:1,'@IronPlateReinforced':10,TapBox:6});
 if(key==='GeneratorFuel')return plan('Generation','Liquid fuel set','Use three turbine cartridges under one governor. The pair of fuel manifolds uses the same fittings as the tank farm.',{Turbine:3,Governor:1,Manifold:2,Girder:8,'@HighSpeedWire':30});
 if(key==='GeneratorGeoThermal')return plan('Generation','Geyser station','A mechanical regulator and pump sets support the generator at the vent. Keep the high-speed connectors on its grid connection.',{Governor:1,'Sump pack':2,'@HighSpeedConnector':16,Girder:8,TapBox:8});
 if(key==='GeneratorNuclear')return plan('Generation','Steam turbine hall','Mount six turbine cartridges on pressure beds. Each cartridge has its own manifold on the cooling circuit. Keep the fuel feed on a separate route.',{Turbine:6,'@ComputerSuper':8,'@ModularFrameHeavy':16,'Pressure bed':12,Manifold:6,'@Cement':200});
 if(key==='AlienPowerBuilding')return plan('Generation','Alien power coupling','Route the augmenting field through winding assemblies and retain the original Somersloop requirement.',{'@WAT1':10,'@SAMFluctuator':50,'Field cage':6,'@SteelPlateReinforced':30,'@Computer':8});
 if(key==='PowerLine')return plan('Distribution','Line span','Charge cable by length. Place the tap hardware at the poles so long spans never multiply the number of boxes.');
 if(key.startsWith('PowerPole')){
  const wall=key.includes('Wall'),q=key.includes('Double')?2:1;
  if(key==='PowerPoleMk1')return plan('Distribution','Starter pole','A single channel in a concrete foot carries the first wire terminals. No manufactured junction box is needed before Logistics.',{Channel:1,'@Cement':1,Wire:3});
  const line=key.endsWith('Mk3')?{'@HighSpeedConnector':2*q,'@SteelPipe':q}:key.endsWith('Mk2')?{'@HighSpeedWire':4*q}:{};
  return plan('Distribution',wall?'Wall termination':'Distribution pole',wall?'A junction box serves each face. Double outlets take two boxes and keep both runs independently accessible.':'The same junction box fits the freestanding pole and wall termination. Upgrade the contacts for denser distribution.',{TapBox:q,...line,...(wall?{}:{Channel:1,'@Cement':1})});
 }
 if(key.startsWith('PowerTower'))return plan('Distribution','Transmission tower',key==='PowerTowerPlatform'?'Two service frames carry the work platform. Keep the tower fittings common along the rest of the route.':'Pair the long-span connections with a lattice mast. Bring the same junction boxes used on the local grid.',{Girder:4,TapBox:4,'@Cement':8,...(key==='PowerTowerPlatform'?{Trestle:2}:{})});
 if(key==='PowerStorageMk1')return plan('Distribution','Reserve bank','Pair the coil rack with magnetic cores and one junction box per bank.',{Coil:12,Magnet:6,TapBox:6,'@SteelPlateReinforced':4});
 if(key==='PriorityPowerSwitch')return plan('Distribution','Load selection','Connect two switch modules through the high-speed contacts to control priority groups.',{'Switch block':2,TapBox:2,'@HighSpeedConnector':2,'@HighSpeedWire':32});
 if(key==='PowerSwitch')return plan('Distribution','Section isolator','Place a junction box on each side of a common switch shaft and reserve the logic board for remote operation.',{TapBox:2,Spindle:1,'@CircuitBoardHighSpeed':1,'@HighSpeedWire':10});

 if(key==='RailroadTrack')return plan('Rail','Rail section','Lay one pair of steel rails and fasten them with punched clips. Leave the axle boxes and drive equipment at the depot.',{'@SteelPlate':1,Strap:2});
 if(key==='RailroadEndStop')return plan('Rail','Buffer stop','Spring buffers sit on a girder anchored to a concrete block at the end of a siding.',{Spring:6,Girder:2,'@Cement':12});
 if(key==='RailroadPathSignal'||key==='RailroadBlockSignal')return plan('Rail','Interlocking',key==='RailroadPathSignal'?'Use a switch module for route selection at a junction. Keep the computer and terminal common to both signal types.':'Use a contact pair on the block boundary. Keep the computer and terminal common to both signal types.',{'@Computer':1,TapBox:1,...(key==='RailroadPathSignal'?{'Switch block':1}:{Contact:2})});
 if(key==='TrainStation')return plan('Rail','Station throat','A common lattice deck carries the station head. Stock its wiring harness before placing the adjacent loading bays.',{Girder:10,'@Cement':40,TapBox:12,Governor:1,'@Plastic':20});
 if(key.startsWith('TrainPlatformEmpty'))return plan('Rail','Through bay','Carry the same base deck past a car that stays on the train. The walkway variant adds two grated panels.',{Girder:6,'@Cement':36,...(key.endsWith('_02')?{Gauze:2}:{})});
 if(key==='TrainDockingStation'||key==='TrainDockingStationLiquid'){
  const wet=key.endsWith('Liquid');
  return plan('Rail',wet?'Loading arm':'Transfer crane',wet?'Fit a manifold and two valve blocks to the common platform. Use these fittings again on the receiving tank.':'Fit powered winches to the common platform. Conveyor idlers bridge the platform and the freight store.',{Girder:6,'@Cement':36,TapBox:4,...(wet?{Manifold:1,'Valve chest':2}:{'Powered winch':2,Idler:4})});
 }
 if(key==='FreightWagon')return plan('Rail','Unpowered chassis','Each car rides on four wheelsets under a lattice frame. After pallet research, send full pallets to the site and route the empties back in a separate car.',{Wheelset:4,Girder:4,StripCoil:6});
 if(key==='Locomotive')return plan('Rail','Powered chassis','Use four wheelsets for the locomotive and four for each car. Install the geared motors on the locomotive alone.',{Wheelset:4,Girder:4,Motor:4,'@Rubber':8,TapBox:8});
 if(key==='Tractor')return plan('Road freight','Yard tractor','A pair of cable drums takes up the drive. Use a mechanical transmission to reach outlying sites before steel.',{Drum:2,'@ModularFrame':3,'@IronPlateReinforced':6,Gear:4});
 if(key==='TruckStation')return plan('Road freight','Truck loading bay','Hoist the first loads with a pair of cable hoists. Add idlers for the two storage lanes.',{'Cable hoist':2,'@ModularFrame':10,Idler:4,TapBox:6});
 if(key==='Truck'||key==='FluidTruck') {
  const wet=key==='FluidTruck';
  return plan('Road freight',wet?'Tank truck':'Freight truck',wet?'Fit the common road chassis with a lined tank and two valve blocks for liquid deliveries.':'Use six axle boxes for the road chassis and finish the loading body with steel coil.',{Axlebox:6,Motor:3,'@SteelPlateReinforced':8,...(wet?{'Valve chest':2,'@Plastic':20}:{StripCoil:8,'@Rubber':20})});
 }
 if(key==='FluidTruckStation')return plan('Road freight','Liquid loading bay','Meter the tanker through a manifold and two valve blocks. The same assembly serves a rail loading arm.',{Manifold:1,'Valve chest':2,'@ModularFrame':8,TapBox:4,'@Plastic':12});
 if(key==='Explorer')return plan('Road freight','Survey vehicle','Keep the oscillator for navigation. A pair of axles links the motor supply to the machine shop.',{'@CrystalOscillator':4,'@Motor':3,DriveShaft:2,'Bearing set':4,'@ModularFrame':6});
 if(key==='CyberWagon')return plan('Road freight','Novelty vehicle','Fit spindles and a flywheel to a reinforced plate shell.',{Spindle:4,Flywheel:1,'@IronPlateReinforced':6});
 if(key==='DroneStation')return plan('Air freight','Drone apron','Commission the winch and loading lane on the apron. Reserve optical sensors for the landing approach.',{'@ModularFrameHeavy':12,'@AluminumPlate':30,'Sight pack':2,'Powered winch':2,Idler:4});
 if(key==='DroneTransport')return plan('Air freight','Freight drone','Install a pair of optical sensors for docking and a geared motor for each rotor drive.',{Motor:4,'Sight pack':2,'@ModularFrameLightweight':1,'@AluminumPlate':8,'BP_ItemDescriptorPortableMiner_C':1});

 if(key==='PipeHyperStart')return plan('Transit','Launch station','The entrance uses drive bearings and check valves. Keep these fittings at the entrance to reduce the cost of the tube run.',{'Check valve':2,'Bearing set':2,TapBox:1,'@SteelPipe':6});
 if(key==='PipeHyper')return plan('Transit','Transit tube','Slide a thin guide tube inside the reinforced outer pipe. Carry bearings only for the launch stations.',{Tube:1,'@SteelPipe':1});
 if(key==='HyperPoleStackable')return plan('Transit','Stacked transit support','An extra channel adapts a standard conveyor rack to the larger transit tube.',{Trestle:1,Channel:1});
 if(key==='HyperTubeJunction'||key==='HyperTubeTJunction')return plan('Transit','Passenger junction','Guide incoming traffic through a steel collar. Add a sleeve for each outgoing route.',{Girder:1,Tube:key==='HyperTubeJunction'?4:3,TapBox:1});
 if(/^HyperTubeWall|^PipeHyperSupport|^FoundationPassthrough_Hypertube/.test(key))
  return plan('Transit','Transit collar','Two channels form the tube collar and a punched strip closes the joint.',{Channel:2,Strap:1});
 if(key==='JumpPadAdjustable')return plan('Transit','Adjustable launch pad','A pivot shaft and two rotors form the launch cradle. A tap box takes the supply lead.',{Spindle:1,'@Rotor':2,Sheet:8,TapBox:1});
 if(key==='UJellyLandingPad')return plan('Transit','Recovery pad','Stretch a mesh cradle across four frame sections before packing the biomass.',{Gauze:6,Channel:4,'@GenericBiomass':160,TapBox:1});
 if(key==='Portal'||key==='PortalSatellite'){
  const main=key==='Portal';
  return plan('Transit',main?'Portal drive':'Receiving portal',main?'Keep the servo drives at the transmitting station and assemble a matching ring at each destination.':'Use the same ring and oscillator stock as the main station. Only the main station takes servo drives.',{'@ModularFrameLightweight':main?8:4,'@QuantumOscillator':main?12:8,'@FicsiteMesh':main?40:20,'Slew ring':2,...(main?{'Servo drive':2}:{})});
 }
 if(key==='PortalPotty')return plan('Site services','Remote spawn point','Combine the original biomass and SAM supply with a formed shell and pipe fittings.',{'@GenericBiomass':100,'@SAMIngot':20,Casing:4,'@SteelPipe':12});

 if(key==='TradingPost')return plan('Site services','First landing','Place the HUB from raw iron ore. Its workbench starts the hand-tool line before any powered installation is needed.');
 if(key==='WorkBench')return plan('Site services','Local craft bench','Keep a bench in each new district. Its starter plate and rod stock can come from the HUB.');
 if(key==='Workshop')return plan('Site services','Tool workshop','Pin the tool rack to a rolled worktop. These hand-crafted fittings precede automated mining.',{Sheet:4,Spindle:1,Rivets:4});
 if(key==='SpaceElevator')return plan('Site services','Elevator foundation','Fit four cable hoists to a precast base. The hoist shop can keep supplying the first delivery after the base is complete.',{'@Cement':320,Trestle:16,'Cable hoist':4,Wire:600});
 if(key==='Mam')return plan('Site services','Research bench','Fit two interchangeable spindles and a shield over the specimen table. The research bench can be built without research-only components.',{Spindle:2,Sheet:4,'@IronPlateReinforced':3,Cable:8});
 if(key==='ResourceSink')return plan('Site services','Reclamation line','Use a gear train to take excess stock off the line. Bring a concrete footing and starter wiring to the site.',{Gear:6,'@Cement':24,Sheet:12,Cable:16});
 if(key==='ResourceSinkShop')return plan('Site services','Coupon counter','Mount the counter on a sheet frame and use a spindle pair for the coupon feed.',{Spindle:2,Sheet:6,Cable:6});
 if(key.startsWith('BlueprintDesigner')){
  if(key.endsWith('Mk3'))return plan('Site services','Automated layout table','Fit a servo board to each of the indexed axes and use the same precision optics as the later production line.',{'@TemporalProcessor':6,'@ModularFrameFused':12,'@FicsiteMesh':60,'Servo board':4,Interferometer:2});
  if(key.endsWith('Mk2'))return plan('Site services','Drawing office','Produce survey rolls at the paper mill and fit the larger table with a mechanised carriage.',{'@Computer':6,'@ModularFrameHeavy':6,'Survey roll':6,'Powered winch':2,'@Cement':50});
  return plan('Site services','Layout table','Support the layout bed on lattice girders. Mechanical indexing comes from the instrument workshop.',{Girder:8,Escapement:2,'@ModularFrame':6,'@Cement':60});
 }
 if(key==='RadarTower')return plan('Instrumentation','Survey mast','Fit a mechanical drive below the crystal array and terminate the cabling at the mast base.',{'@Computer':6,'@CrystalOscillator':12,Girder:6,TapBox:8,Governor:1});
 if(key.startsWith('StandaloneWidgetSign')){
  const large=!!base.Desc_CrystalOscillator_C;
  const count=base.Desc_IronPlate_C||base.Desc_IronPlateReinforced_C||base.Desc_SteelPlateReinforced_C;
  return large?plan('Instrumentation','Wide display','Use full-size junction boxes along a steel display truss. Preserve the oscillator count for each display size.',{Girder:Math.ceil(count/3),TapBox:Math.ceil(count/2),'@CrystalOscillator':base.Desc_CrystalOscillator_C}):
   plan('Instrumentation','Local readout','Set the quartz display into a folded sheet bezel. Size the bezel and glass together.',{Sheet:count,'@QuartzCrystal':base.Desc_QuartzCrystal_C});
 }
 if(['StreetLight','FloodlightPole','FloodlightWall','CeilingLight'].includes(key)){
  const tower=key==='FloodlightPole'||key==='CeilingLight';
  return plan('Lighting',tower?'Area light':'Local light',tower?'Place a pair of terminal boxes on the lattice support. Retain the quickwire feed for the lamp bank.':'Use one boxed connection and a steel mounting channel on each lamp.',{'@HighSpeedWire':base.Desc_HighSpeedWire_C,TapBox:tower?2:1,...(tower?{Girder:2}:{Channel:2})});
 }
 if(key==='LightsControlPanel')return plan('Lighting','Lighting panel','Group the lighting feeds at a pair of terminal boxes. Keep digital control in the panel.',{TapBox:2,'@CircuitBoardHighSpeed':2,Sheet:2});
 if(key==='LargeVent'||key==='LargeFan')return plan('Site services','Ventilation trim','Use a replaceable mesh cover on the enclosure. These fittings are decorative.',{Sheet:1,Gauze:1,...(key==='LargeFan'?{Spindle:1}:{})});
 if(source==='Seasonal'){
  if(key==='TreeGiftProducer')return kit('Seasonal','Gift collection','Add an idler at the collection point for the seasonal output line.',{Idler:1});
  if(key==='xmassLights')return plan('Seasonal','Festive lighting','Wire the light chain with the same cable as the rest of the grid. Keep the seasonal baubles at their normal cost.');
  if(key==='XMassTree')return plan('Seasonal','Display base','Support the event tree on channels and a cast plinth. Only the display needs the seasonal branches.',{'@XmasBranch':100,Channel:20,'@Cement':240});
  if(key==='Snowman'||key==='CandyCaneDecor'||key==='WreathDecor')return kit('Seasonal','Hanging and display hardware','Add a small riveted mounting to the seasonal stock. The decoration remains tied to its event unlock.',{Rivets:2});
  return kit('Seasonal','Snow display','Add a sheet enclosure to the seasonal display and retain its event materials.',{Sheet:2});
 }
 throw new Error('Unclassified placement recipe '+key);
}

module.exports = function siteKits(data,mods) {
 const parts=new Map(data.items.map(i=>[i.n,i]));
 const legalPath=/^\/(?:[\w-]+\/)+[\w-]+\.[\w-]+$/;
 const alias=k=>data.raw[k]?data.raw[k].split('/').at(-1)+'_C':k;
 const supported=k=>parts.has(k)?!parts.get(k).fluid:!!pathOf[alias(k)]&&!fluid(alias(k));
 const unresolved=[];
 const rows=[];
 for(const p of Object.values(plans).filter(r=>r.build)) {
  const grants=sources.get(p.id)||new Map();
  const source=priority.find(t=>[...grants.values()].includes(t))||'Hidden';
  const key=p.id.slice(7,-2);
  const {category,role,description,i}=design(key,p.i,source);
  const previous=mods.get(p.id);
  const requested=i||previous?.i||p.i;
  const invalid=Object.keys(requested).filter(k=>!supported(k));
  if(!legalPath.test(p.path))invalid.push(p.path);
  if(invalid.length)unresolved.push({id:p.id,invalid});
  const apply=i&&source!=='Hidden'&&source!=='Legacy'&&!invalid.length;
  if(apply){
   assert(Object.keys(i).length>0,'Empty construction cost '+p.id);
   assert(Object.values(i).every(n=>Number.isSafeInteger(n)&&n>0),'Bad construction cost '+p.id);
   assert.equal(new Set(Object.keys(i).map(alias)).size,Object.keys(i).length,'Alias conflict '+p.id);
   if(Object.keys(i).length===Object.keys(p.i).length&&Object.entries(i).every(([k,n])=>p.i[k]===n))
    mods.delete(p.id);
   else mods.set(p.id,{kind:'recipe',id:p.id,title:p.title,path:p.path,build:true,i});
  }
  const after=mods.get(p.id)?.i||p.i;
  const row={id:p.id,title:p.title,category,role,description,before:{...p.i},after:{...after},source,grants:[...grants.keys()]};
  if(invalid.length)row.unresolved=invalid;
  rows.push(row);
 }
 assert.equal(rows.filter(x=>x.category==='Production').length,producers.size,'Unexpected production roster');
 assert.equal(rows.length,new Set(rows.map(r=>r.id)).size,'Duplicate construction row');
 data.siteKits=rows;
 return {count:rows.length,unresolved};
};
