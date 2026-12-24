'use strict';
const db=require('./database.cjs'),assert=require('node:assert/strict');
// Key by class, never by display order. Retain each stock reward and trigger.
const orders={
StartingRecipes:['First Heat','Siderite','Break siderite at the bench. Smelt the crushed ore before rolling sheet or turning spindles.'],
'1-1':['Structural Bay','Channel','Roll channels and crush chalk for the concrete crew. Lay out foundations before setting the first row of machines.'],
'1-2':['Transfer Yard','Gear','Put a belt between the crusher and the furnace. The new separator also recovers heavy sand from screenings.'],
'1-3':['Sample Office','Core','Bring a cut core. The MAM can compare polished sections with samples from a copper seam.',{Core:3}],
'2-1':['Assembly Fixtures','Jig','Use a jig to keep repeated drilling operations aligned. Fit the first pump and commission the mechanical shop.'],
'2-2':['Clearing Detail','Gear','Prepare replacement cutters to open a path for longer belt runs.'],
'2-5':['Surplus Depot','Sheet','Collect excess material from a second outlet before it backs up a separator.'],
'3-2':['Powered Conveyors','Drum','Build drives and frames for the next belt speed.'],
'3-1':['Boiler Feed','Sump pack','Prime the coal supply with graded bituminous coal. Keep water flowing while the first fuel arrives.'],
'3-4':['Steel and Refractories','Liner','Protect the kiln with fired liners. Flux and grit also give the copper line a use for siderite screenings.',{Jig:3}],
'3-3':['Road Haulage','Cable hoist','Send heavy parts to an outlying mine. Bring back graded mineral loads.'],
'4-1':['Bearing Works','Bearing set','Smelt tin from sand and alloy it with copper. Machine the races before assembling the bearings.',{Loom:4}],
'4-3':['Grid Protection','Rack','Fit the switchgear into relay racks before extending the grid.',{Rack:2}],
'4-4':['Pneumatic Transit','Tube','Turn seamless tube into a fast connection between the yards.'],
'4-5':['Jig Shop','Jig','Set out a repeatable production bay and record its spacing.',{Jig:4}],
'5-3':['Steel Beltways','Ribbon','Move a full mine load over a steel-framed trunk line.'],
'5-1':['Crude Distillation','Manifold','Settle the crude, recover heat and feed the column. Reserve space for both fractions.',{Liner:6}],
'5-4':['Drum Filling','Casing','Fill and empty drums at opposite ends of a freight line. Allow space for the return belt.'],
'5-2':['Heavy Assembly','Rack','Interlock the gantry drives and plumb the manifold before lifting heavy frames.',{Rack:4}],
'5-5':['Fuel Manifolds','Valve chest','Meter fuel to a bank of generators and split off a reserve.'],
'6-1':['Governor Drives','Governor','Synchronise high-speed belts with the downstream buffers.'],
'6-3':['Rope and Rail','HaulRope','Bring bulk freight down the hill by ropeway. Marshal the long haul by rail.'],
'6-5':['Pressure Mains','Manifold','Complete the manifold and move more fluid through the main.'],
'6-7':['Block Signals','Trip relay','Protect junctions with relays and keep the control circuit independent of traction power.',{Rack:3}],
'6-6':['Drawing Office','Survey roll','Record the interfaces of an entire process cell before duplicating it.'],
'7-1':['Laterite Circuit','Laterite','Screen laterite into bauxite and grit. Route the grit back to the kiln and wash the bauxite separately.'],
'7-2':['Lightweight Conveyors','Bearing set','Fit low-mass belt frames with high-speed bearings.'],
'7-5':['Optical Controls','Sight pack','Wire an inspection station with a separate safety circuit.',{Rack:6}],
'7-4':['Flight Instruments','Sight glass','Test the optical assemblies before fitting airborne equipment.'],
'8-2':['Thermal Jackets','Jacket','Fit a cooling jacket around the hot end. Keep the return circuit clear.'],
'8-1':['Reactor Hall','Veinstone','Separate uraninite with water. Keep the ore line shielded and provide a route for the residue.'],
'8-4':['Cryogenic Works','Cold head','Couple the cold heads to the precision line. Leave room for the return manifold.'],
'8-5':['Beam Cooling','Line condenser','Fit condensers along the beam line before bringing the ring up to power.'],
'9-1':['Conversion Hall','Mirror','Align the optics and supply the final process cells with power and cooling.'],
'9-2':['Timing Arrays','Servo drive','Mount the servo drives alongside the timing lattice.',{Rack:8}],
'9-3':['Master Patterns','Servo board','Record an entire final assembly with its service connections.'],
'9-4':['Phase Alignment','Slew frame','Align the slew frame to the oscillator before loading the drive.'],
'9-5':['Final Calibration','Servo drive','Synchronise mesh production with the last servo assemblies.']
};
const start=[
 ['1','Bench Tools','Crush',{Crush:6}],
 ['1_5','Rolling Stock','Sheet',{Sheet:4,Rivets:8}],
 ['2','First Circuit','Spindle',{Spindle:4,Wire:12}],
 ['3','Drive Assembly','Gear',{Gear:4,Sheet:8,Cable:6}],
 ['4','Yard Supports','Channel',{Channel:6,Desc_Cement_C:10,Cable:8}],
 ['5','Works Dispatch','Core',{Core:4,Sheet:16,Gear:8,Wire:30}]
];
module.exports=({stock,schematics,items,siteKits})=>{
 Object.assign(siteKits.find(x=>x.id==='Recipe_TradingPost_C'),{after:{Siderite:20},title:'Overtime Field Station',description:'The field station houses the Craft Bench and the HUB terminal for milestone deliveries.'});
 stock.push({kind:'recipe',id:'Recipe_TradingPost_C',path:db.plans.Recipe_TradingPost_C.path,title:'Overtime Field Station',i:{Siderite:20},build:true});
 for(const [k,title,icon,text,i] of [
  ['2-3','Spring Launchers','Spring','Wind the springs and fit the stops before connecting the launch pads.',{Spring:24,Sheet:16,Cable:25}],
  ['4-2','Secured Stores','Jig','Drill matching locks for remote inventory access.',{Jig:8,Spindle:20,Wire:80}],
  ['6-2','Personal Thrusters','Manifold','Fit a compact fuel manifold and test the harness.',{Manifold:4,Loom:8,Desc_Motor_C:16}],
  ['7-3','Sealed Workwear','Liner','Prepare insulation and fine filters before handling uraninite.',{Liner:6,Gauze:60,Desc_AluminumCasing_C:32}],
  ['8-3','Lift Controls','Rack','Fit a local regulator to the aerial work platform.',{Rack:12,Desc_AluminumPlate_C:60,Desc_Computer_C:20}]
 ]){
  const id='Schematic_'+k+'_C';
  stock.push({kind:'schematic',id,path:db.steps[id].path,i});orders[k]=[title,icon,text];
 }
 for(const [k,title,icon,i] of start){
  const id='Schematic_Tutorial'+k+'_C';
  stock.push({kind:'schematic',id,path:db.steps[id].path,i});
  orders['Tutorial'+k]=[title,icon,'Deliver the requested parts to the HUB to complete this upgrade.'];
 }
 for(const x of stock.filter(x=>x.kind==='schematic')){
  const k=x.path.split('.').pop().slice(10,-2);
  const [title,icon,text,extra]=orders[k];
  assert(items.some(a=>a.n===icon),icon);
  Object.assign(x,{title,icon,text});
  if(extra)x.i={...x.i,...extra};
  if(x.grant)Object.assign(schematics.find(s=>s.id===x.grant),{title,icon,text,...(x.i?{i:x.i}:{})});
 }
};

module.exports.orders=orders;
