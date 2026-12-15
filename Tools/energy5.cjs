'use strict';
// All liquids and vapour are specified in m³. The common code generator
// converts each of these amounts to the game's inventory litres once.
const assert=require('node:assert/strict');
module.exports=function thermal(data,mods){
 const {buildings,recipes,items,fluids}=data;
 for(const k of ['Steam','Condensate','FlyAsh']){
  const fluid=k!=='FlyAsh';
  assert(items.some(x=>x.n===k&&!!x.fluid===fluid),'Missing stock '+k);
  if(fluid&&!fluids.includes(k))fluids.push(k)
 }
 function plant(id,title,h,ports,i,desc,extra={}){
  assert(!buildings.some(x=>x.id===id),id);
  buildings.push({id,n:id,title,gate:4,l:2400,w:1600,h,ports,i,desc,...extra})
 }
 plant('Boiler','Water-Tube Boiler',1780,[8,2,1,1,1],
  {Desc_SteelPipe_C:12,Desc_SteelPlate_C:6,Casing:4,'Lift pump':2,'Check valve':2},
  'Supply 30 coal and 100 m³ of water per minute. Send 80 m³ of steam to a turbine and 10 fly ash to a kiln. Start with fresh water, then switch the feed pipe to recovered water.');
 plant('SteamTurbine','Steam Turbine',1310,[0,0,0,2,1],
  {Turbine:2,Tube:8,'Bearing set':4,Coil:8,TapBox:4},
  'Generates 150 MW at full speed. Pipe in 80 m³ of steam and 20 m³ of cooling water per minute. Return 100 m³ of condensate through a kiln on Feedwater Recovery. Keep separate starting power for the boiler and kiln.',
  {base:'AHWSteamBase',generation:150});
 function run(id,title,building,tier,s,i,o,motion){
  const b=buildings.find(x=>x.id===building);
  assert(b&&!recipes.some(r=>r.id===id),id);
  recipes.push({id,title,name:title,machine:b.n,station:b.title,gate:'Hub'+tier,s,i,o});
  if(motion)data.motionAliases.push({id:'HWMake'+id,to:b.id,motion})
 }
 // An external source supplies the first boiler charge and primes the pipes.
 // Each subsequent charge loses 2 m³ on blowdown. The same quantity of
 // make-up water enters through the second turbine connection.
 run('CoalSteam','Coal Firing','Boiler',4,6,{Coal:3,Water:10},{FlyAsh:1,Steam:8});
 // The second grate burns screen rejects with coke. One screen and one
 // coking hearth feed one fast boiler. Two of these supply three turbines.
 run('CokeSteam','Mixed Coke Firing','Boiler',4,4,{Coke:2,CoalFines:1,Water:10},{FlyAsh:1,Steam:8});
 run('PetcokeSteam','Petroleum Coke Firing','Boiler',6,6,{Desc_PetroleumCoke_C:5,Water:10},{FlyAsh:1,Steam:8});
 run('ExpandSteam','Steam Expansion','SteamTurbine',4,6,{Steam:8,Water:2},{Condensate:10});
 run('RecoverWater','Feedwater Recovery','Kiln',4,6,{Condensate:10},{Water:10},'Gastopup');
 run('AshCement','Fly Ash Concrete','Kiln',4,6,{FlyAsh:1,Limestone:2},{Desc_Cement_C:2},'Clinker');
 data.processPlants.thermal=['CoalSteam','ExpandSteam','RecoverWater','AshCement'];
};
