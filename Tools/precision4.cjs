'use strict';
// Ordinary late-game recipes keep their class, grant, batch time and products.
// Machine settings are shared with the other jobs that use the same fixtures.
const assert=require('node:assert/strict');
const {plans,fluid}=require('./database.cjs');
module.exports=function precision(data,mods){
 const {buildings,recipes,motionAliases,redirects}=data;
 const byPlant=id=>{const b=buildings.find(b=>b.id===id);assert(b,id);return b};
 function bind(id,b,motion){
  const prev=motionAliases.findIndex(x=>x.id===id);
  if(prev!==-1)motionAliases.splice(prev,1);
  if(motion)motionAliases.push({id,to:b.id,motion});
 }
 function stage(id,title,plant,gate,s,i,o,motion){
  assert(!recipes.some(r=>r.id===id),id);
  const b=byPlant(plant);
  recipes.push({id,title,name:title,gate,s,i,o,machine:b.n,station:b.title});
  bind('HWMake'+id,b,motion);
 }
 function update(key,i,why,station,motion){
  const id='Recipe_'+key+'_C',p=plans[id],r=redirects.find(r=>r.id===id);
  assert(p&&!p.build&&r,id);
  const change={kind:'recipe',build:false,id,path:p.path,title:p.title,...mods.get(id),i};
  mods.set(id,change);
  const b=byPlant(station||r.to);
  if(station){bind(id,b,motion);r.motion=motion}
  // Stock products are already in litres in Docs. Only the new inputs use
  // the mod's cubic-metre convention and must go through bill conversion.
  const n=bill=>Object.keys(bill).filter(k=>data.fluids.includes(k)||fluid(k)).length;
  const o=change.o||p.o,need=[Object.keys(i).length-n(i),Object.keys(o).length-n(o),n(i),n(o)];
  assert(need.every((qty,j)=>b.ports[j+1]>=qty),id+' incompatible ports');
  Object.assign(r,{to:b.id,gate:'Hub'+b.gate,station:b.title,need,why});
 }

 // Copper reclaimed from board etching provides the polishing compound.
 // The mill sends its spent cutting fluid to the same separator as the
 // axle line. Later the loaded lapping plate can return via a belt.
 stage('QuartzSaw','Quartz Sawing','OilMill','Hub6',12,
  {Desc_QuartzCrystal_C:6,Emulsion:4},{LensBlank:2,SumpOil:4});
 stage('CopperLap','Copper Lapping','Wetassembly','Hub6',12,
  {LensBlank:2,Gauze:1,CopperFlake:1,Water:2},{OpticalFlat:1},'LapLens');
 update('CrystalOscillator',{OpticalFlat:2,Contact:4,Cable:20,Desc_IronPlateReinforced_C:5},
  'Seat the lapped quartz between its contacts, then close the oscillator housing.');
 update('HighSpeedConnector',{Desc_HighSpeedWire_C:40,Contact:4,EtchedPanel:1,Cable:4},
  'Terminate the quickwire on the etched panel and lock the contact block into position.');

 // A jacket press produces one jacket every 20 seconds. Pair it with two
 // frame presses. General-purpose mechanical jackets remain interchangeable.
 stage('FormJacket','Jacket Hydroforming','Wetassembly','Hub9',20,
  {Desc_AluminumCasing_C:6,Tube:2,Seal:1,Coolant:4},{Jacket:1},'Coldhead');
 update('FusedModularFrame',{Desc_ModularFrameHeavy_C:1,Jacket:1,Desc_AluminumCasing_C:14,Desc_NitrogenGas_C:25},
  'Clamp a jacket and casings against the steel frame before bonding under nitrogen.','Wetassembly','RingFrame');
 update('PressureConversionCube',{Desc_ModularFrameFused_C:1,Desc_ModularFrameLightweight_C:2,Manifold:2,'Heat stack':1},
  'Lower the pressure manifold and heat exchanger into the frame before fitting the control units.','Gantry','SurveyRadio');

 // Six graphitising kilns feed the ring. One ring and three prism benches
 // supply 15 crystals/min. Two such lines share five matter separators and
 // serve two quantum imprinters. Their exhaust can supply a third ring.
 update('Diamond',{GraphiteRod:3,Coal:6},
  'Feed carbon between graphite electrodes and collect the diamond crystals.');
 const prism=recipes.find(r=>r.id==='Prism');assert(prism);
 prism.s=12;prism.i={OpticalFlat:1,Desc_QuartzCrystal_C:4};
 update('TimeCrystal',{Desc_Diamond_C:2,Prism:1},
  'Register a diamond pair against a polished prism before the field cycle.');

 data.processPlants.optics=['QuartzSaw','CopperLap','Recipe_CrystalOscillator_C','Recipe_HighSpeedConnector_C'];
 data.processPlants.frames=['FormJacket','Recipe_FusedModularFrame_C','Recipe_PressureConversionCube_C'];
 data.processPlants.fields=['Graphitise','Recipe_Diamond_C','Prism','Recipe_TimeCrystal_C','Recipe_TemporalProcessor_C'];
};
