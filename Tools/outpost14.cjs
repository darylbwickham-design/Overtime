'use strict';
const assert=require('node:assert/strict');
const orders=require('./contracts.cjs').orders;
const training=[
 ['StartingRecipes',0,'Landing kit','Siderite','Place the Outpost on clear ground with the Build Gun under Production, Field Workshop.',{},[],[]],
 ['Tutorial1',20,'Sample preparation','Crush','Place a Field Drill on a siderite node. Collect the ore for the sample crusher upgrade.',{Siderite:4},['FieldCrusher'],['FieldCrush','FieldCutCore']],
 ['Tutorial1_5',18,'First heat','Iron','Set the Sample Crusher to Crushed Siderite. Run two batches to unlock the Crucible Furnace.',{Crush:6},['FieldFurnace'],['FieldIron']],
 ['Tutorial2',19,'Press tooling','Spindle','Smelt six Crushed Siderite in the Crucible Furnace to make the billets for the Workshop Press.',{Iron:4},['FieldPress'],['FieldSheet','FieldChannel','FieldSpindle','FieldGear','FieldFlywheel','FieldRivets','FieldBar','FieldPlate','FieldBlankPlate','FieldOrder','FieldTools']],
 ['Tutorial3',21,'Copper service','Sheet','Use the Workshop Press. Roll six iron billets into sheet and press two more into rivets.',{Sheet:4,Rivets:8},[],['FieldCopperBreak','FieldCopper','FieldWireRod','FieldWire','FieldCable']],
 ['Tutorial4',22,'Mineral preparation','Gear','Press iron billets into spindles. Crush and smelt chalcopyrite, then press the copper into rod and draw wire.',{Spindle:4,Wire:12},[],['FieldMeal','FieldMix']],
 ['Tutorial5',23,'Factory floor','Channel','Crush chalk and press the meal into concrete. Press iron billets into gears and wire into cable.',{Gear:4,Desc_Cement_C:10,Cable:8},['Breaker','Hearth','Rollstand','Toolbench','Fittingtable'],['Crush','Sheet','Channel','Spindle','Gear','Flywheel','Rivets','Meal','WireRod','CopperBreak','CutCore']]
];
module.exports=d=>{
 const card=k=>d.stock.find(x=>x.id==='Schematic_'+k+'_C');
 const original=d.schematics.filter(s=>[0,18,19].includes(+s.id.slice(3))&&s.id.startsWith('Hub'));
 for(const [key,index] of [['builds',6],['recipes',7]])
  assert.deepEqual(original.flatMap(s=>s[key]).sort(),training.flatMap(s=>s[index]).sort());
 for(const [k,no,title,icon,text,i,builds,recipes] of training){
  const row=card(k),id='Hub'+no;
  let s=d.schematics.find(v=>v.id===id);
  if(!s){s={id,stock:row.path,t:1,tier:0,parent:[]};d.schematics.push(s)}
  Object.assign(s,{title,n:title,icon,text,i,builds,recipes});
  Object.assign(row,{title,icon,text,grant:id});if(no)row.i=i;
  for(const key of builds)d.buildings.find(b=>b.id===key).gate=no;
  for(const key of recipes)d.recipes.find(r=>r.id===key).gate=id;
 }
 const main=new Map(require('../Design/expedition.json').filter(r=>r[1]>0&&r[1]<18).map(r=>['Hub'+r[1],r[0].replace(' | ',' / ')]));
 for(const row of d.stock.filter(x=>x.kind==='schematic'&&x.path.includes('/Progression/'))){
  const [label,icon,details]=orders[row.id.slice(10,-2)];
  const title=main.get(row.grant)||'Outpost / '+label;
  const text=details+(row.grant&&row.text.startsWith('Unlocks ')?' '+row.text:'');
  Object.assign(row,{title,icon,text});
  if(row.grant)Object.assign(d.schematics.find(s=>s.id===row.grant),{title,icon,text});
 }
 d.training=training.map(([k])=>card(k).id);
 // These are the powered recipes. Their hand-fed equivalents use workshop receipts.
 d.nativeLessons=Object.fromEntries(d.training.flatMap(key=>require('./database.cjs').steps[key].grants).map(plan=>{
  const name=plan.slice(7,-2);
  const gate=['Workshop','PowerLine','XenoZapper'].includes(name)?4:['PowerPoleMk1','Screw','IronPlateReinforced','ConveyorPole','ConveyorBeltMk1','StorageContainerMk1'].includes(name)?5:6;
  return [plan,d.training[gate]];
 }));
 d.commission={Sheet:16,Gear:8,Wire:30,Core:4,Desc_WAT2_C:1};
};
