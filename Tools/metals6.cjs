'use strict'
module.exports=(c,add)=>{
 const items={
  MixedSulphides:['Vein Concentrate','Dense, intergrown sulphide grains from quartz veins. Pale galena cubes sit in darker sphalerite.'],
  Galena:['Argentiferous Galena','A silver-bearing lead sulphide with bright, stepped cleavage faces.'],
  Sphalerite:['Sphalerite','Brown, resinous crystals of zinc sulphide, separated by density.'],
  LeadMetal:['Lead Pig','A heavy, soft casting with recessed lifting lugs. Its density makes compact ballast possible.'],
  ZincMetal:['Zinc Slab','A shallow cast slab with a frosted surface. The zinc forms a sacrificial coating on exposed steel.'],
  SilverMetal:['Fine Silver','Small silver bars with high electrical conductivity and a reflective polished surface.'],
  BrassStock:['Brass Hex Bar','Copper and zinc alloy drawn into hexagonal stock for valve bodies and turned fittings.'],
  HoistBallast:['Counterweight','Cast lead enclosed in a bolted steel shoe. The mounting eyes take the load of a hoist return cable.'],
  LeadApron:['Shielding Sheet','A lead layer enclosed between folded steel skins. Overlapping edges cover the seam between panels.'],
  InspectedSet:['Matched Bearings','Two measured races and a roller cage secured in a sealed transport cradle.']
 }
 for(const [id,[title,description]] of Object.entries(items))c.items.push({id,n:id,title,district:id,description,fluid:false,optional:true,uses:[],makes:[],stockUses:[]})
 const step='VeinMetals'
 c.schematics.push({id:step,title:'Sulphide Metallurgy',n:'Sulphide Metallurgy',works:true,core:false,t:5,parent:['Hub6'],icon:'MixedSulphides',i:{BlackSand:12,Core:4,Gauze:8},builds:[],recipes:[],text:'Separate silver-bearing galena and sphalerite from heavy sand or quartz veins. Cast counterweights, draw brass stock and coat electrical contacts.'})
 function alt(id,title,source,s,i,o,gate=step,extra={}){
  const r=c.recipes.find(x=>x.id===source)
  if(!r)throw Error(source)
  add({id,title,name:title,station:r.station,machine:r.machine,gate,s,i,o,hand:false,...extra})
  c.motionAliases.push({id:'HWMake'+id,to:c.buildings.find(x=>x.n===r.machine).id,motion:source})
 }
 alt('MineVein','Quartz Vein Extraction','MineQuartz',12,{GrindingWheel:1,Emulsion:4},{Quartzite:34,MixedSulphides:8},step,{node:'Quartzite',nodeAmount:42})
 alt('VeinSand','Heavy Mineral Washing','AnodeRecovery',12,{BlackSand:8,Water:6},{MixedSulphides:4,Grit:4})
 alt('VeinSplit','Sulphide Separation','PanTin',12,{MixedSulphides:8},{Galena:3,Sphalerite:4,Grit:1})
 alt('VeinLead','Silver-Bearing Lead Smelting','Leantin',12,{Galena:3,DPCharcoal:1},{LeadMetal:2,SilverMetal:1})
 alt('VeinZinc','Zinc Condensation','Leantin',12,{Sphalerite:4,DPCharcoal:1},{ZincMetal:3})
 alt('VeinBrass','Brass Casting','Contact',12,{Copper:4,ZincMetal:2},{BrassStock:6})
 alt('VeinValve','Turned Brass Valves','Checkvalve',12,{BrassStock:3,Spring:2,Gauze:2},{'Check valve':2})
 alt('VeinShell','Brass Bearing Shells','DPMT05',15,{BrassStock:4},{DPBearingShell:4})
 alt('VeinContact','Silver Contacts','Contact',12,{Copper:2,SilverMetal:1},{Contact:4})
 alt('VeinBallast','Cast Counterweight','Checkvalve',12,{LeadMetal:2,Sheet:1,Rivets:2},{HoistBallast:1})
 alt('VeinHoist','Balanced Cable Hoists','Cablehoist',18,{Trestle:1,Drum:2,HoistBallast:1},{'Cable hoist':2})
 alt('VeinPanel','Galvanised Rail Panels','DPURailassembly',24,{DPRail:5,ZincMetal:1,Rivets:5},{DPRailPanel:3})
 alt('VeinLiner','Laminated Shielding','Sheet',12,{LeadMetal:2,Sheet:2},{LeadApron:2})
 alt('VeinScreen','Shielded Relay Panel','DPARelayPanel',24,{'Trip relay':3,Contact:6,Wire:20,LeadApron:2},{DPRelayPanel:2})
 alt('VeinMirror','Silvered Mirror Blanks','MountBlank',18,{OpticalFlat:3,SilverMetal:1,Seal:1},{MirrorBlank:3},'OpticalTools')
 alt('VeinSlime','Gold from Anode Slime','AnodeRecovery',12,{CuResidue:4,Water:4},{CopperFlake:1,DPPreciousConcentrate:1},'Tankhouse')
 alt('BearingInspect','Bearing Inspection','DPUBearingtest',60,{'Bearing set':4,DPLubricatingOil:4},{InspectedSet:1,DPWornBearing:3,DPDirtyLubricatingOil:3},'DPUFreight')
 alt('AxleMatched','Matched Railway Axles','DPUAxleassembly',10,{DPRailwayWheel:2,DPAxle:1,InspectedSet:2},{Wheelset:1},'DPUFreight')
}

