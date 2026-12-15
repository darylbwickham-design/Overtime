'use strict';
const assert=require('assert/strict');
const parts=[
 ['Steam','Process Steam',true],['Condensate','Condensate',true],['FlyAsh','Fly Ash'],['AshBinder','Ash Binder'],
 ['DeckPanel','Precast Panel'],['Sheave','Cable Sheave'],['HaulRope','Winding Rope'],['HaulSkip','Freight Skip']
];
function district(data,mods){
 for(const [id,title,fluid=false] of parts){
  data.items.push({id,n:id,title,fluid,uses:[],makes:[],stockUses:[]});
  if(fluid)data.fluids.push(id)
 }
 require('./extraction5.cjs')(data,mods);
 require('./energy5.cjs')(data,mods);
 require('./civil5.cjs')(data,mods);
 const rope={id:'Ropeway',n:'Ropeway',base:'AHWRopeBase',title:'Ropeway Terminal',l:1600,w:1600,h:1690,ports:[12,1,1,0,0],gate:4,
  i:{Sheave:4,HaulRope:8,HaulSkip:1,Girder:6,'Cable hoist':2},
  desc:'Link two powered terminals over a clear span of 36 to 600 m. Aim at each with Ctrl+J. Use Ctrl+Shift+J to disconnect. Choose opposite freight settings at the ends. Items wait on the sending side until delivery. An empty return is automatic.'};
 data.buildings.push(rope);
 function add(id,title,at,gate,s,i,o,motion){
  const b=data.buildings.find(b=>b.id===at);assert(b,at);
  const r={id,title,name:title,gate:typeof gate==='string'?gate:'Hub'+gate,machine:b.n,station:b.title,s,i,o};
  data.recipes.push(r);
  if(motion)data.motionAliases.push({to:at,id:'HWMake'+id,motion});
  return r
 }
 // The turbine discharge doubles as curing water. The remainder goes
 // through the deaerator. Keep a boiler bypass for a fully backed-up yard.
 add('CureAsh','Steam Curing','Kiln',4,6,{FlyAsh:1,LimeMeal:2,Condensate:2},{AshBinder:4,Water:2},'Clinker');
 add('CastPanel','Precast Panel','Fittingtable',4,6,{AshBinder:4,Limestone:6,Gauze:2},{DeckPanel:4},'Tripplate');
 add('RimTurn','Cable Sheave','Fittingtable',4,12,{Flywheel:1,'Bearing set':1,Spindle:1},{Sheave:2},'Drum');
 add('Strand','Winding Rope','Toolbench',4,6,{StripCoil:2},{HaulRope:4},'Coil');
 add('HangSkip','Freight Skip','Fittingtable',4,20,{Sheave:2,Sheet:6,Rivets:8,Channel:4},{HaulSkip:1},'Trestle');

 // A manifest is a pair of filters, never an item conversion. The ropeway
 // overrides factory production. Both directions exchange only identical items.
 const lanes=[
  ['Iron','Iron Ore','Banded ore',72,'GrindingWheel',2,4],
  ['Copper','Copper Ore','Copper ore',72,'Gauze',2,4],
  ['Coal','Coal','Coal',72,'Gauze',2,4],
  ['Stone','Limestone','Limestone',72,'Gauze',2,4],
  ['Ash','Fly Ash','FlyAsh',40,'Coal',72,4],
  ['Panels','Precast Panels','DeckPanel',40,'Gauze',20,4],
  ['Steel','Steel Coils','StripCoil',30,'Coal',60,4],
  ['Quartz','Quartz','Quartz',72,'GrindingWheel',2,6],
  ['Bauxite','Bauxite','Bauxite',72,'FilterMedia',2,8],
  ['Idlers','Idler Pallets','BeltLoad',12,'Pallet',12,'Study07'],
  ['Electrical','Electrical Pallets','GridLoad',12,'Pallet',12,'Study07'],
  ['Girders','Girder Bundles','TrussLoad',12,'Pallet',12,'Study07']
 ];
 data.ropeways=[];
 for(const [key,title,a,n,b,q,gate] of lanes){
  const pair=[];
  for(const back of [false,true]){
   const id='Lift'+key+(back?'Return':'Load');
   const r=add(id,title+(back?' • Receiving':' • Loading'),'Ropeway',gate,30,{[back?b:a]:back?q:n},{[back?a:b]:back?n:q});
   r.title=r.name=r.title.replace(' • ',' - ');r.route=key;r.returning=back;pair.push(id);
  }
  data.ropeways.push({key,title,jobs:pair,send:a,capacity:n,back:b,returnCapacity:q})
 }
 function refit(id,key,value,extra){
  const row=mods.get('Recipe_'+id+'_C');assert(row,id);
  if(key&&row.i[key])delete row.i[key];row.i.DeckPanel=value;
  const kit=data.siteKits.find(p=>p.id===row.id);kit.after=row.i;kit.description=extra
 }
 for(const [id,n] of [['TrainStation',12],['TrainDockingStation',8],['TrainDockingStationLiquid',8],['GeneratorFuel',8],['GeneratorNuclear',40],['IndustrialTank',6],['DroneStation',8]]){
  refit(id,'Desc_Cement_C',n,'Cast a reinforced bed from limestone, mesh and steam-cured ash. Leave room for the service route beside the foundation.')
 }
 // The first long-range industrial step commissions the boiler works.
 // The ash and condensate pair make a functioning turbine worth connecting.
 const oil=mods.get('Schematic_5-1_C');
 oil.i.DeckPanel=32;
 const freight=mods.get('Schematic_6-3_C');
 freight.i.Sheave=24;freight.i.HaulRope=60;
 data.processPlants.works=['CoalSteam','ExpandSteam','RecoverWater','CureAsh','CastPanel','RimTurn','Strand','HangSkip'];
}
module.exports=Object.assign(district,{parts});
