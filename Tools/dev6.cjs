'use strict'
module.exports=c=>{
 const trial=require('../Design/proposed-routes.json')
 const names=['Dry Siderite Screening','Screened Concrete','Fine Chalk Concrete','Seed Biomass','Fibre Seed Biomass','Ash Concrete','Crushed Furnace Slag','Aggregate Concrete','Iron Offcut Remelt','Copper Trimming Remelt','Patched Filter Cloth','Oil Polishing','Gold-Plated Contacts','Grit Concrete','Charcoal Copper Smelting','Copper Slag Recovery','Recovered Copper','Heavy Sand Screening','Small-Batch Tin','Tinned Wire','Optical Sand Sorting','Mineral Reference Standard','Certified Scrap Charge','Cloth Filter Cartridge','Grit Grinding Wheel','Blended Ash Binder']
 const gate=id=>c.schematics.find(s=>s.id===id)
 function add(r){
  if(c.recipes.some(x=>x.id===r.id))throw Error(r.id)
  c.recipes.push(r);gate(r.gate).recipes.push(r.id)
 }
 for(let [j,r] of trial.proposed.entries()){
  if(!names[j])throw Error(r.id)
  add({...r,name:names[j],title:names[j]})
 }
 require('./metals6.cjs')(c,add)
 const starter=gate('Hub0')
 const defs=[['FieldCrusher','Sample Crusher','Breaker','Crush CopperBreak Meal CutCore'],['FieldFurnace','Crucible Furnace','Hearth',''],['FieldPress','Workshop Press','Toolbench','Sheet Channel Spindle Gear Flywheel Rivets WireRod']]
 c.sections.push({key:'Workshop',name:'Field Workshop',priority:1,ids:defs.map(d=>d[0])})
 for(let [id,title,model,ids] of defs){
  const b=c.buildings.find(x=>x.id===model)
  const stand={n:id,id,title,base:'AHWFieldStand',field:model,section:'Workshop',gate:0,l:168,w:156,h:id==="FieldFurnace"?172:id==="FieldPress"?164:140,ports:[0,0,0,0,0],singleYield:true,i:{},desc:'Hand-fed. Eight portable drives are shared across the world. Each stand holds one until dismantled. F6 opens the drive panel. No belts or grid connection.'}
  c.buildings.push(stand);starter.builds.push(id)
  for(let k of ids.split(' ').filter(Boolean)){
   const r=c.recipes.find(x=>x.id===k)
   add({...r,station:title,machine:id,id:'Field'+k,s:id==='FieldCrusher'?8:6,hand:false})
  }
 }
 function field(id,title,i,o,s=6,machine='FieldPress'){
  add({name:title,title,id:'Field'+id,station:c.buildings.find(x=>x.id===machine).title,machine,gate:'Hub0',i,o,s,hand:false})
 }
 field('Iron','Iron Billet',{Crush:3},{Iron:2},8,'FieldFurnace')
 field('Copper','Blister Copper',{'Copper ore':1},{Copper:1},8,'FieldFurnace')
 field('Bar','Round Bar',{Iron:1},{'Iron Rod':1})
 field('Plate','Cut Plate',{Sheet:2},{'Iron Plate':3})
 field('Wire','Wire',{CuRod:1},{Wire:2})
 field('Cable','Insulated Cable',{Wire:2},{Cable:1})
 field('Mix','Chalk Concrete',{LimeMeal:3},{Desc_Cement_C:2})
 field('BlankPlate','Cut Plate from Billets',{Iron:3},{'Iron Plate':3},12)
 field('Order','Workshop Order - Crusher, Furnace and Mill',{Iron:29},{'Iron Plate':15,'Iron Rod':10,Channel:2},132)
 field('Tools','Workshop Order - Machining Center and Assembler',{Iron:35},{'Iron Plate':6,Spindle:2,Channel:8,Gear:4,Rivets:12},126)

  c.schematics.push({id:'WorkshopDrives',title:'Field Tooling 1',n:'Field Tooling 1',t:9,works:true,core:false,parent:['Hub10'],icon:'Servo board',i:{'Servo board':1,'Bearing set':2,Desc_SAMFluctuator_C:1},builds:[],recipes:[],text:'Advanced field tooling unlocks additional portable workshop recipes. The shared pool supports eight stands.'})
 for(const key of ['DPARepairKit','DPUSurveytools','GritBond','Gauze']){
  const r=c.recipes.find(x=>x.id===key)
  add({...r,id:'Field'+key,station:'Workshop Press',machine:'FieldPress',gate:'WorkshopDrives',hand:false,s:Math.max(15,r.s*2)})
 }
}
