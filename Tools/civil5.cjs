'use strict';
// Take empty pallets all the way back to the fabrication plant. The gantry
// can build one shipment in place of a loose-part line and a packing line.
// Resolve lot sizes from the actual assembler, packing and separator recipes.
const assert=require('node:assert/strict');
module.exports=function civil(data,mods){
 const {recipes,schematics,buildings,motionAliases}=data;
 const gantry=buildings.find(b=>b.id==='Gantry'),study=schematics.find(s=>s.id==='Study08');
 assert(gantry&&study?.parent.includes('Hub'+gantry.gate)&&study.parent.includes('Study07'));
 const yard=data.civil={rangeM:40,terminalM:32,stages:[1,2,4,8],jobs:[]};
 function line(id,title,rawId,load,part,motion){
  const make=recipes.find(r=>r.id===rawId),pack=recipes.find(r=>r.id==='Pack'+load);
  const unpack=recipes.find(r=>r.id==='Empty'+load);
  assert(make?.o[part]&&pack?.i[part]&&pack.i.Pallet===1&&pack.o[load]===1&&unpack);
  assert.deepEqual(unpack.o,pack.i);
  assert.deepEqual(unpack.i,pack.o);
  const perPallet=pack.i[part],perCycle=make.o[part];
  let pallets=1;
  while((pallets*perPallet)%perCycle)++pallets;
  const parts=pallets*perPallet,cycles=parts/perCycle;
  const i={Pallet:pallets},o={[load]:pallets},s=pallets*unpack.s;
  for(const [k,v] of Object.entries(make.i))i[k]=v*cycles;
  assert(Object.keys(i).length<=gantry.ports[1]&&s>0&&!recipes.some(r=>r.id===id));
  recipes.push({id,title,name:title,gate:study.id,s,i,o,machine:gantry.n,station:gantry.title});
  motionAliases.push({id:'HWMake'+id,to:gantry.id,motion});
  yard.jobs.push({id,part,load,pallets,perPallet,seconds:s,partsPerMinute:60*parts/s,empty:unpack.id});
 }
 line('YardIdlers','Palletized Idler Assembly','IdlerTrain','BeltLoad','Idler','Compressor');
 line('YardTerminals','Palletized Junction Box Assembly','TapCabinet','GridLoad','TapBox','SurveyRadio');
 line('YardGirders','Bundled Girder Fabrication','Truss','TrussLoad','Girder','WeldedHeavyFrame');
 study.title='Prefabricated Shipments';
 study.text='An Assembly Gantry can make and load idlers, junction boxes or lattice girders in a single pass. One Ore Separator keeps up. Return empty pallets on its second belt. Compressors travel four to a skid.';
};
