'use strict';
const {plans}=require('./database.cjs'),assert=require('node:assert/strict');
const units=[
 ['Settler','Settling Tank',6,1600,1600,1030,[4,0,0,1,2],{Sheet:24,Tube:8,'Check valve':4},'Separates produced water from the oil arriving at the works. The first pipe carries oil and the second carries water. Both outlets must drain.'],
 ['Preheater','Feed Heater',6,2400,1600,1220,[14,0,0,2,1],{'Desc_SteelPipe_C':16,Sheet:12,'Desc_CopperSheet_C':8},'Warms a metered stream of oil. Two heaters use the oil and water from one settling tank. Heat recovery frees water for other uses.'],
 ['Fractionator','Fractionating Column',6,2400,1600,2210,[26,0,0,1,2],{'Desc_SteelPipe_C':24,'Desc_ModularFrame_C':8,'Lift pump':2,'Check valve':6},'Splits heated feed into naphtha and heavy oil residue. Keep their pipelines separate. A blocked outlet holds up the next cut.'],
 ['Reactor','Process Reactor',6,1600,1600,1310,[30,2,1,2,1],{Casing:6,'Desc_SteelPipe_C':12,'Desc_Rotor_C':4,'Check valve':4},'Runs a stirred batch at controlled temperature. Use separate reactors for polymer pellets and uncured rubber or dedicate a vessel to recovering process chemicals.'],
 ['Filler','Filling Station',6,1600,1600,1100,[8,1,1,1,1],{'Desc_SteelPlate_C':6,'Check valve':2,Spindle:4},'Meters a liquid or gas into containers. To unload it, connect a return belt for the empty packaging.'],
 ['OilMill','Wet Machining Center',6,2400,1600,1170,[16,2,1,1,1],{Gear:8,Trestle:4,'Desc_SteelPipe_C':8,'Lift pump':2},'Clamps the work under a travelling cutter. Collect the used cutting fluid separately and return it through a recovery line.'],
 ['Accelerator','Induction Ring',8,3200,2400,1660,[500,2,1,1,0],{'Desc_ModularFrameHeavy_C':8,'Desc_Computer_C':12,'Desc_Motor_C':16,Coil:20},'Circulates a charge around a ring of powered magnets. Plan for a continuous 500 MW load while the ring operates.'],
 ['Transmuter','Matter Separator',10,2400,1600,1750,[250,2,1,1,1],{'Desc_ModularFrameFused_C':5,'Desc_ComputerSuper_C':6,Coil:20,'Cold head':4},'Aligns material in an alternating field before discharging the selected fraction. A separate connection handles process fluid.'],
 ['Imprinter','Quantum Imprinter',10,2400,1600,1750,[1000,3,1,1,1],{'Desc_ModularFrameFused_C':8,'Desc_ComputerSuper_C':10,'Cold head':8,'Servo board':4},'Registers layers in a field chamber. Keep the exhaust clear and reserve one gigawatt per operating chamber.']
];
function addUnits(data){
 for(const [id,title,gate,l,w,h,ports,i,desc] of units)data.buildings.push({id,n:id,title,desc,gate,l,w,h,ports,i});
 for(const [id,title,liquid] of [['DryCrude','Settled Crude Oil',1],['HotCrude','Heated Crude Oil',1],['Naphtha','Naphtha',1],['Pellet','Polymer Pellets'],['Gum','Uncured Rubber'],['Idler','Conveyor Idler'],['TapBox','Cable Junction Box'],['Girder','Lattice Girder'],['Pallet','Returnable Pallet'],['BeltLoad','Pallet of Idlers'],['GridLoad','Electrical Pallet'],['TrussLoad','Bundled Girders'],['LimeMeal','Ground Limestone'],['CuRod','Copper Wire Rod'],['Armoured','Wound Stator Core'],['Turbine','Turbine Cartridge']]){
  data.items.push({id,n:id,title,fluid:!!liquid,stockUses:[],uses:[],makes:[]});if(liquid)data.fluids.push(id)
 }
}
function install(data,mods){
 const {buildings,recipes}=data;
 function use(r,k){const b=buildings.find(x=>x.id===k);assert(b,k);r.machine=b.n;r.station=b.title;delete r.native;delete r.also}
 function add(id,title,k,gate,s,i,o){const r={id,title,name:title,gate,s,i,o};use(r,k);recipes.push(r);return r}
 function change(id,k,i,o,s,reason,pose){
  const full='Recipe_'+id+'_C',p=plans[full],redir=data.redirects.find(x=>x.id===full);assert(redir,full);
  const item={kind:'recipe',id:full,title:p.title,build:false,path:p.path,i,o,s,alternate:id.startsWith('Alternate_')};
  mods.set(full,item);redir.to=k;redir.why=reason;
  data.motionAliases=data.motionAliases.filter(x=>x.id!==full);
  const alias=pose||{Rollstand:'Sheet',Kiln:'Clinker',Still:'Oilsplit'}[k];
  const b=buildings.find(x=>x.id===k),liquid=x=>data.fluids.includes(x)||require('./database.cjs').fluid(x);
  const n=q=>Object.keys(q).filter(liquid).length;
  Object.assign(redir,{station:b.title,gate:'Hub'+b.gate,motion:alias,need:[Object.keys(i).length-n(i),Object.keys(o).length-n(o),n(i),n(o)]});
  if(alias)data.motionAliases.push({to:k,id:full,motion:alias})
 }
 function run(id,name,at,gate,seconds,feed,output,pose,hand=false) {
  const r=add(id,name,at,gate,seconds,feed,output);if(hand)r.hand=true;
  if(pose)data.motionAliases.push({id:'HWMake'+id,to:at,motion:pose})
 }
 // Forty limestone per minute to the crusher, twenty down the bypass.
 run('Meal','Ground Limestone','Breaker','Hub0',6,{Limestone:4},{LimeMeal:2},null,true);
 change('Concrete','Fittingtable',{LimeMeal:2,Limestone:2},{Desc_Cement_C:2},6,'Compact ground limestone around coarser aggregate.','Tripplate');
 // A normal copper line supplies two drawing benches. Each feeds half
 // of a single cabling bench, or the coils in the electrical shop.
 run('WireRod','Copper Wire Rod','Rollstand','Hub0',6,{Desc_CopperIngot_C:3},{CuRod:3},'Tube',true);
 change('Wire','Toolbench',{CuRod:1},{Desc_Wire_C:2},4,'Draw wire from annealed copper rod.','Coil');
 run('FormCore','Wound Stator Core','Fittingtable','Hub4',12,{Coil:2,Strap:2},{Armoured:1},'Motor');
 change('Stator','Fittingtable',{Armoured:1,Desc_SteelPipe_C:2},{Desc_Stator_C:1},12,'Secure the wound core inside its support cage.','Motor');
 run('Cartridge','Turbine Cartridge','Fittingtable','Hub3',20,{Desc_Rotor_C:2,Flywheel:1,Spindle:2,Channel:4},{Turbine:1},'Drum');
 // Use one return stream for all three loads. Each separator has
 // distinct unload and return belts. No packing materials disappear.
 run('Skid','Returnable Pallet','Fittingtable','Study07',6,{Channel:2,Rivets:4},{Pallet:1},'Trestle');
 for(const [id,key,n,caption] of [['BeltLoad','Idler',5,'Conveyor Idlers'],['GridLoad','TapBox',6,'Junction Boxes'],['TrussLoad','Girder',6,'Lattice Girders']]){
  run('Pack'+id,'Palletize '+caption,'Fittingtable','Study07',n===5?5:12,{Pallet:1,[key]:n},{[id]:1},'Trestle');
  run('Empty'+id,'Unload '+caption,'Shaker','Study07',n===5?5:12,{[id]:1},{[key]:n,Pallet:1},'StripFilter')
 }
 const freight=data.schematics.find(s=>s.id==='Study07');
 freight.title='Palletized Freight';freight.text='Pack idlers, junction boxes or girders for delivery. Unload them on an Ore Separator. Route its second outlet back to the loading site. Hoists can travel in their own crates.';
 // One 120 m³/min inlet, two simultaneous cuts, with no disposable residue.
 add('FeedWater','Oil and Water Separation','Settler','Hub6',6,{'Crude oil':12},{DryCrude:10,Water:2});
 add('FeedHeat','Feed Heating','Preheater','Hub6',6,{DryCrude:5,Water:1},{HotCrude:5});
 add('CutCrude','Atmospheric Distillation','Fractionator','Hub6',6,{HotCrude:10},{Naphtha:6,Desc_HeavyOilResidue_C:4});
 add('Beads','Polymer Pellets','Reactor','Hub6',6,{Naphtha:3},{Pellet:3});
 add('Latex','Uncured Rubber','Reactor','Hub6',6,{Naphtha:3},{Gum:3});
 add('IdlerTrain','Conveyor Idler','Fittingtable','Hub1',6,{Spindle:2,Sheet:2},{Idler:6});
 add('TapCabinet','Cable Junction Box','Fittingtable','Hub1',8,{'Iron Plate':2,Cable:2,Wire:4},{TapBox:4});
 add('Truss','Lattice Girder','Fittingtable','Hub4',8,{Desc_SteelPlate_C:2,Rivets:4,Channel:2},{Girder:4});
 // Use the rotary fixture for the conveyor spindle, the contact jig for
 // junction boxes and the frame bed for the riveted girder.
 data.motionAliases.push(
  {to:'Fittingtable',id:'HWMakeIdlerTrain',motion:'Drum'},
  {to:'Fittingtable',id:'HWMakeTapCabinet',motion:'Switchblock'},
  {to:'Fittingtable',id:'HWMakeTruss',motion:'Trestle'}
 );
 data.schematics.find(s=>s.id==='Family2').text='Use strip windings in place of a separate stator core. Pair contact plating with rolled spring stock to rebalance the sorter.';
 // Heat exchange is a water-saving choice. Index it to research, so no new
 // early-game bypass or second type of hot feed is needed.
 add('CoilHeat','Heat Recovery','Preheater','Family5',6,{DryCrude:5},{HotCrude:5});
 add('Raffinate','Residue Cracking','Reactor','Hub7',12,{Desc_HeavyOilResidue_C:6,Water:2},{Naphtha:3,Desc_PetroleumCoke_C:4});
 change('Plastic','Rollstand',{Pellet:3},{Desc_Plastic_C:2},6,'Roll the pellet stream into finished sheets.');
 change('Rubber','Kiln',{Gum:3},{Desc_Rubber_C:2},6,'Cure the compounded rubber before winding it for transport.');
 change('LiquidFuel','Still',{Naphtha:6},{Desc_LiquidFuel_C:4,Desc_PolymerResin_C:3},6,'Condense the light cut and recover resin.');
 change('Alternate_PolymerResin','Reactor',{Naphtha:6},{Desc_PolymerResin_C:13,Desc_HeavyOilResidue_C:2},6,'Trade light product for resin while retaining a heavy draw.');
 change('Alternate_HeavyOilResidue','Reactor',{Naphtha:3},{Desc_HeavyOilResidue_C:4,Desc_PolymerResin_C:2},6,'Divert a light stream into the heavy line.');
 change('Alternate_Diamond_OilBased','Accelerator',{Naphtha:10},{Desc_Diamond_C:2},3,'Supply a separated hydrocarbon feed.');
 for(const r of recipes){
  if(r.id==='Oilsplit'){r.i={Naphtha:4};r.title='Resin Distillation'}
  if(r.id==='WindCore')r.gate='Family2';
  if(r.id==='RegulatedCrystal'){delete r.i.Desc_QuartzCrystal_C;r.i.OpticalFlat=2}
  if(r.id==='CarbonPolish')r.i={ActivatedCarbon:1,Naphtha:6};
  if(r.id==='TyreRubber')r.i={CarbonBlack:2,Creosote:1,Gum:4};
  if(r.id==='Oilsplit')use(r,'Still');
  if(r.id!=='FeedWater')assert(!r.i['Crude oil']&&!r.i.Desc_LiquidOil_C,r.id)
 }
 const still=buildings.find(b=>b.id==='Still');
 still.title='Solvent Still';still.desc='Separates prepared feeds into fuel, solvent and recovered solids. Raw oil enters a settling tank first.';
 for(const r of [...data.redirects,...data.migrated])if(r.to==='Still')r.station=still.title;
 for(const r of recipes)r.station=buildings.find(b=>b.n===r.machine)?.title||r.station;
 data.schematics.find(s=>s.id==='Hub0').text='Crush iron ore, smelt it in a Smelting Furnace, then roll iron ingots into sheet. The Craft Bench can supply your first machines.';
 data.schematics.find(s=>s.id==='Hub6').text='Connect a settling tank to two feed heaters. Both outlets matter. Their combined discharge supplies one fractionating column.';
 data.buildings.find(b=>b.id==='Hearth').desc='Smelts ore and concentrates into ingots. Reheat iron ingots here for machining stock, or send them directly to a rolling mill.';
 data.buildings.find(b=>b.id==='Rollstand').desc='Forms sheet, channel and pipe. Add a separate line for polymer sheet once naphtha is available.';
 data.processPlants={crude:['FeedWater','FeedHeat','CutCrude','Beads','Latex','Recipe_Plastic_C','Recipe_Rubber_C','Recipe_PetroleumCoke_C'],construction:['IdlerTrain','TapCabinet','Truss']};
}
module.exports={addUnits,install,units};
