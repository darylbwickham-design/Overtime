'use strict';
const assert=require('node:assert/strict');
const {plans,steps}=require('./database.cjs');
// Reuse the industrial recipe class (and thus its unlock) unless an equivalent
// field order already has its own saved class, batch time and tray setup.
module.exports=function workshop(d){
 const bench='BP_WorkBenchComponent_C';
 const jobs=new Map(d.recipes.map(r=>[r.id,r]));
 const gate=id=>d.schematics.find(s=>s.id===id);
 const relocate=(key,to)=>{
  const job=jobs.get(key),from=gate(job.gate);
  assert(from.recipes.includes(key)&&!to.recipes.includes(key));
  from.recipes=from.recipes.filter(k=>k!==key);
  to.recipes.push(key);job.gate=to.id;
 };
 const starter=gate('Hub0');
 const note='Build the free Sample Crusher, Crucible Furnace and Workshop Press from Field Workshop. Load them by hand. Eight shared drives are available. Dismantle a stand to reuse its drive.';
 starter.text=note;
 d.stock.find(s=>s.grant==='Hub0').text=note;
 d.stock.find(s=>s.id==='Schematic_Tutorial1_C').text='Place a Sample Crusher from Field Workshop. Load Siderite and collect the crushed ore for this upgrade.';
 // Attach the existing copper and concrete field orders to the same tutorial
 // grants as the corresponding stock recipes. No separate milestones to buy.
 for(const [id,key,ids,text] of [
  ['Hub18','Schematic_Tutorial1_5_C',['FieldCopper','FieldWire','FieldCable'],'Smelt crushed chalcopyrite in the Crucible Furnace. Use the Workshop Press for copper rod, wire and insulated cable.'],
  ['Hub19','Schematic_Tutorial2_C',['FieldMix'],'Grind chalk in the Sample Crusher. Use the Workshop Press for concrete, screws and reinforced plates.']
 ]){
  const row=d.stock.find(x=>x.id===key);
  assert(row&&!row.grant&&row.path===steps[key].path);
  row.grant=id;row.text=text;
  const step={id,stock:row.path,n:row.title,title:row.title,t:1,tier:0,i:row.i,text,icon:row.icon,parent:[],recipes:[],builds:[]};
  d.schematics.push(step);
  for(const job of ids)relocate(job,step);
 }
 relocate('FieldGauze',gate('Hub2'));
 const benchPlan=plans.Recipe_WorkBench_C;
 d.retire.push({from:'Build_WorkBench_C',id:benchPlan.id,title:benchPlan.title,path:benchPlan.path});
 d.siteKits.find(k=>k.id===benchPlan.id).description='Retired. Use the hand-fed Field Workshop stands.';
 d.siteKits.find(k=>k.id==='Recipe_TradingPost_C').description='Deploy the Outpost to commission the drive-powered field workshops and drills.';
 // Drill jigs enter the catalogue after the original build kits are parsed.
 const drone=d.stock.find(r=>r.id==='Recipe_DroneTransport_C');
 delete drone.i.BP_ItemDescriptorPortableMiner_C;
 drone.i.Jig=1;
 d.siteKits.find(r=>r.id===drone.id).after=drone.i;
 const stockOrders={IngotIron:'Iron',IngotCopper:'Copper',IronRod:'Bar',IronPlate:'Plate',Wire:'Wire',Cable:'Cable',Concrete:'Mix'};
 const routes=d.workshopRoutes=[];
 for(const r of d.redirects.filter(r=>plans[r.id].at.includes(bench))){
  assert(r.manual.includes(bench));
  r.manual=r.manual.filter(k=>k!==bench);
  const match=stockOrders[r.id.slice(7,-2)];
  if(match)r.fieldOrder='Field'+match;
  else r.workshop=r.to==='Breaker'?'FieldCrusher':r.id.startsWith('Recipe_Ingot')?'FieldFurnace':'FieldPress';
  routes.push({id:r.id,stock:true,order:r.fieldOrder,to:r.workshop||jobs.get(r.fieldOrder).machine});
 }
 for(const r of d.recipes.filter(r=>r.hand)){
  r.hand=false;
  const other=jobs.get('Field'+r.id);
  if(other){
   assert.equal(r.gate,other.gate,r.id);
   assert.deepEqual(r.i,other.i);assert.deepEqual(r.o,other.o);
   r.fieldOrder=other.id;
  }else r.workshop=r.machine==='Breaker'?'FieldCrusher':'FieldPress';
  routes.push({id:r.id,stock:false,order:r.fieldOrder,to:r.workshop||other.machine});
 }
 for(const b of d.buildings.filter(b=>b.field))b.speed=.75;
};
