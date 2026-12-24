'use strict';
// Work backwards through the first delivery. Only original HUB recipes are
// included. Aggregate the shared operations before sizing a single station.
const assert=require('node:assert/strict');
const {items,recipes,phases}=require('./catalog.cjs');
const recipesByOutput=new Map(recipes.filter(r=>/^Hub[0-3]$/.test(r.gate)).map(r=>[Object.keys(r.o)[0],r]));
function demand(goals){
 const flows={};
 function order(product,count,recipient){
  if(product==='Banded ore')return;
  const r=recipesByOutput.get(product);assert(r,product);
  const f=flows[product]||={units:0,consumers:{}};
  f.units+=count;
  f.consumers[recipient]=(f.consumers[recipient]||0)+count;
  for(const [key,v] of Object.entries(r.i))order(key,v*count/r.o[product],r.title);
 }
 for(const [key,v] of Object.entries(goals))order(key,v,'Space Elevator');
 return flows;
}
const targets=Object.entries(phases[0].i).map(([key,v])=>[key,v/20]);
const branches=[demand(Object.fromEntries(targets)),...targets.map(t=>demand(Object.fromEntries([t])))];
assert.equal(branches[0].Iron.units,60);
assert.equal(branches[1].Iron.units+branches[2].Iron.units,60);
const branchesByItem=[...recipesByOutput.entries()].filter(([,r])=>r.i.Iron).map(([key,r])=>{
 const rows=branches.map(flow=>{
  const units=flow[key]?.units||0;
  return {units,iron:units*r.i.Iron/r.o[key],to:flow[key]?.consumers||{}};
 });
 return {key,title:r.title,machine:r.station,id:items.find(a=>a.n===key).id,rows};
});
assert.equal(branchesByItem.length,10);
for(const [i,flow] of branches.entries())assert.equal(branchesByItem.reduce((s,r)=>s+r.rows[i].iron,0),flow.Iron.units);
module.exports={branchesByItem,totals:branches.map(f=>f.Iron.units)};
if(require.main===module)console.log(module.exports.totals);
