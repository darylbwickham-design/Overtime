'use strict';
const assert=require('node:assert/strict');
// Head output zero is always the ore under the drill. The two output amounts
// sum to the resource debit. Inputs are tool wear and service fluid only.
module.exports=function extraction(data,mods){
 const b={n:'MineHead',id:'MineHead',title:'Mine Head',base:'AHWMineHeadBase',gate:4,
  l:2400,w:1600,h:1990,ports:[34,1,2,1,0],
  i:{Desc_SteelPipe_C:12,Desc_SteelPlate_C:6,'Bearing set':4,'Lift pump':2},
  desc:'Place the centre within 24 m of an unoccupied solid node and select its ore. Connect the tool belt and service pipe. The first belt carries ore and the second carries screened material. A head reserves one node. Clear its recipe or dismantle to release it.'};
 assert(!data.buildings.some(p=>p.id===b.id));
 data.buildings.push(b);
 const profiles=[
  ['Iron','Iron Ore',4,'Banded ore','GrindingWheel','Water',12,36,'Limestone',4],
  ['Copper','Copper Ore',4,'Copper ore','Gauze','Water',12,36,'Desc_Silica_C',4],
  ['Stone','Limestone',4,'Limestone','Gauze','Water',8,36,'LimeMeal',4],
  ['Coal','Coal',4,'Coal','Gauze','Water',16,36,'CoalFines',6],
  ['Quartz','Raw Quartz',6,'Quartz','GrindingWheel','Emulsion',4,36,'Desc_Silica_C',6],
  ['Bauxite','Bauxite',8,'Bauxite','FilterMedia','Caustic',6,36,'Red sand',6]
 ];
 for(const [key,ore,t,node,tool,liquid,litres,quantity,fines,secondary] of profiles){
  const id='Mine'+key,title=ore+' Extraction',i={[tool]:1,[liquid]:litres},o={[node]:quantity,[fines]:secondary};
  assert(data.raw[node]&&data.fluids.includes(liquid),id);
  assert(!data.recipes.some(p=>p.id===id),id);
  data.recipes.push({id,name:title,title,machine:b.n,station:b.title,gate:'Hub'+t,s:12,i,o,node,nodeAmount:quantity+secondary});
 }
};
