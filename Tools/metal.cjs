'use strict';
const assert=require('node:assert/strict');
module.exports=function metal(data,bill){
 const {items,recipes,buildings}=data;
 const edit=(id,fields)=>{const r=recipes.find(x=>x.id===id);assert(r,id);Object.assign(r,fields);return r};
 const item=(n,title)=>items.find(x=>x.n===n).title=title;
 const plant=(id,cost,desc,gate)=>{let b=buildings.find(x=>x.id===id);if(cost)b.i=bill(cost);if(desc)b.desc=desc;if(gate!==undefined)b.gate=gate;return b};
 item('Iron','Iron Billet');item('Copper','Copper Anode');item('Steel','Tool Steel');item('Aluminium','Aluminum Alloy');
 item('Motor','Geared Motor');item('Sheet','Rolled Sheet');item('Mineral pulp','Mineral Pulp');
 // The two foundries differ in what they do. Only precision stock requires
 // hot working. Sheet, channels, wire mesh and tubing use ordinary ingots.
 for(const id of ['Sheet','Channel','Tube','Gauze','Rivets','Spring']){let r=edit(id,{});r.i=bill({'@IronIngot':r.i.Iron})}
 edit('Directiron',{title:'Iron Billet',i:bill({'@IronIngot':3})});
 edit('Rivets',{gate:'Hub0'});edit('Sheet',{title:'Rolled Sheet',s:6});
 edit('Richironsmelt',{title:'Iron Ingot (Concentrate)',o:bill({'@IronIngot':3})});
 edit('Continuousiron',{title:'Iron Ingot (Continuous Casting)',o:bill({'@IronIngot':6})});
 edit('Copper',{title:'Copper Anode',i:bill({'@CopperIngot':6})});
 edit('Bronze',{i:bill({'@CopperIngot':2,Tin:1})});
 edit('Ribbon',{i:bill({'@CopperIngot':2})});
 edit('Fieldcage',{i:bill({'Bearing set':1,Coil:1,'@Stator':1}),gate:'Hub5'});
 edit('Motor',{title:'Geared Motor',i:bill({'@Motor':1,Gear:2,Casing:1,'Bearing set':1})});
 edit('Valvechest',{i:bill({'Lift pump':1,'@SteelPipe':2,'Check valve':2})});
 edit('Aluminium',{title:'Aluminum Alloy',i:bill({Alumina:3,'@AluminumIngot':3})});
 edit('Steel',{title:'Tool Steel',i:bill({'@SteelIngot':4,'@PetroleumCoke':2}),o:{Steel:4},gate:'Hub7'});
 edit('Servoboard',{i:bill({'@CircuitBoard':1,Contact:2,Wafer:1,Potting:1})});
 edit('Servodrive',{i:bill({'@Motor':1,'@ModularFrameLightweight':1,'Servo board':2,Prism:1})});
 edit('Cloudengine',{i:bill({'Cloud louvre':2,'@PressureConversionCube':1,'Sump pack':1})});
 // Filters and housings no longer depend on a fictitious order number.
 edit('Drum',{i:bill({Flywheel:1,Spindle:1,Gear:1,Cable:3})});
 edit('Trestle',{i:bill({Channel:2,Sheet:2,Rivets:4})});
 edit('Sumppack',{i:bill({'Lift pump':1,'Check valve':2,'@Rotor':1})});
 edit('Poweredwinch',{i:bill({'Cable hoist':1,Governor:1,'@Motor':1})});
 edit('Compressor',{i:bill({Motor:1,Manifold:1,'Trip relay':1,'Pressure bed':1})});
 edit('Coldhead',{i:bill({Jacket:1,'Heat stack':1,'Sight pack':1,Coolant:10})});
 // Gears and pins can be turned on existing constructors as well. The
 // machining center's multi-piece work stays on its dedicated fixture.
 for(const n of ['Gear','Spindle','Rivets','Spring','Flywheel'])edit(n,{also:'ConstructorMk1'});
 for(const n of ['Crush'])edit(n,{s:4});
 for(const n of ['Bronze','Contact','Steel','Aluminium'])edit(n,{also:'FoundryMk1'});
 for(const n of ['Cablehoist','Switchblock','Fieldcage','Escapement','Triprelay','Servoboard','Surveyroll']){
  let r=edit(n,{});r.also=Object.keys(r.i).length<=2?'AssemblerMk1':'ManufacturerMk1';
 }
 // Affordable essentials for a raw Grass Fields start, expensive rotors
 // for remote industrial use after obtaining real generating technology.
 plant('Breaker',{'Iron Rod':4,'Iron Plate':4},'Reduces iron ore to smelter feed. Crushed ore also goes straight into a steel foundry.');
 plant('Hearth',{'Iron Plate':6,Channel:2},'Heat-treats iron billets and refines tin, copper and iron concentrate.');
 plant('Rollstand',{'Iron Rod':6,'Iron Plate':4},'Rolls ingots into sheet, channel and tube. Constructors cut rolled sheet into plates.');
 plant('Toolbench',{'Iron Plate':6,Spindle:2});
 plant('Shaker',{'@ModularFrame':4,Drum:2,Trestle:3},'Recovers iron concentrate and tin together. Either full outlet stops separation.');
 plant('Kiln',{'Powered winch':2,'@SteelPipe':10,'@SteelPlateReinforced':4},'Fires clinker and ceramic insulators. Collect the exhaust gas or the kiln will stop.');
 plant('Castingwheel',null,'Casts standard iron ingots at 90 per minute from molten iron.');
 plant('Still',{'Traction unit':2,'@ModularFrameHeavy':4,Manifold:6},'Distils crude into light oil and resin. Both outlets must have room.');
 plant('Washdeck',{'Line condenser':2,'@AluminumCasing':20,'Pressure bed':4},'Separates bauxite into alumina and red sand. Red sand supplies silica recovery and control fins.');
 plant('Gantry',{'@ModularFrameHeavy':2,Motor:2,'Trip plate':2});
 plant('Cleanbench',{'@Computer':4,Governor:2,Insulator:8});
 plant('RidgeRotor',{'@Motor':6,Governor:2,'@SteelPlate':20,'@Cable':24},'A self-governing 24 MW turbine for an isolated pump or mine.',5);
 plant('HighMast',{'@Computer':6,'@ModularFrameHeavy':10,'@Battery':16,'Powered winch':6},'A remote 150 MW supply with battery-backed governor.',9);
};
