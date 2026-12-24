// In-memory candidate only. No generated game files.
process.env.OT_BASELINE='5'
const c=require('./catalog.cjs'),assert=require('assert/strict'),fs=require('fs'),path=require('path')
const changes=[],job=id=>c.recipes.find(x=>x.id===id),gate=id=>c.schematics.find(x=>x.id===id)
function add(id,g,m,s,i,o){
 const b=c.buildings.find(x=>x.n===m);assert(b&&gate(g)&&!job(id))
 c.recipes.push({id,name:id,title:id,station:b.title,machine:m,gate:g,s,i,o,hand:false})
 gate(g).recipes.push(id);changes.push(id)
}
// Keep established throughput available on faster belts.
add('StarterScreen','Hub1','Shaker',6,{Siderite:6},{Crush:6,Gangue:2})

add('DryMix','Hub1','Fitting table',6,{Gangue:2,LimeMeal:2},{Desc_Cement_C:2})
add('FineMix','DPMField','Fitting table',10,{'Mineral filler':3,LimeMeal:3},{Desc_Cement_C:3})
add('SeedMealEarly','WorksTimber','Breaker',30,{DPTreeSeed:1},{Desc_GenericBiomass_C:2})
add('FibreMealEarly','DPCField','Breaker',60,{DPFibreSeed:1},{Desc_GenericBiomass_C:2})
add('AshFill','WorksTimber','Fitting table',30,{DPAsh:1,LimeMeal:5},{Desc_Cement_C:4})
add('SlagBase','WorksTimber','Breaker',12,{DPFurnaceSlag:2},{DPAggregate:1})
add('BaseMix','WorksTimber','Fitting table',6,{DPAggregate:2,LimeMeal:2},{Desc_Cement_C:2})
add('ReturnBar','WorksRolling','Hearth',20,{DPIronScrap:3},{Iron:2})
add('WireEnds','WorksRolling','Hearth',30,{CuTrim:2},{Copper:1})
add('ShortFilter','WorksAssembly','DPMechanicalAssembler',60,{DPClothScrap:2,DPFibre:1},{DPFilterCloth:1})
add('OilPolish','DPUFreight','DPFilterPress',60,{DPDirtyLubricatingOil:3},{DPLubricatingOil:2})

add('GiltContact','DPMFurnace','Alloy pot',10,{DPPreciousConcentrate:4,Copper:4},{Contact:8})
add('GritMix','Hub1','Fitting table',18,{Grit:5,LimeMeal:5},{Desc_Cement_C:5})
// More copper per furnace than baseline, partially recover metal in an auxiliary line.
add('MatteCampaign','DPMField','Hearth',12,{Chalcopyrite:12,DPCharcoal:2},{Copper:10,CuSlag:2})
add('CopperRecovery','DPMField','Breaker',12,{CuSlag:2},{CopperFlake:1})
add('RecoveredBar','DPMField','Hearth',12,{CopperFlake:1},{Copper:1})
// Reuse existing part IDs and stations for an early tin trickle.
add('TinStarter','Hub1','Shaker',18,{BlackSand:2},{Cassiterite:1,Grit:1})
add('TinBatch','Hub1','Hearth',18,{Cassiterite:1},{Tin:1})
add('TinnedWire','Hub1','Tool bench',18,{Tin:1,CuRod:3},{Wire:8})

add('GradedSand','OpticalSort','Shaker',12,{BlackSand:6},{Cassiterite:3,DPFoundrySand:2,Grit:1})
add('SectionStandard','Sampling','Clean bench',12,{Sample:2,Mirror:1,Section:2,'Test record':2},{Standard:3})
add('SortedCharge','Certification','Alloy pot',10,{StripCoil:4,Standard:1,DPIronScrap:3},{BearingSteel:8})
add('ClothCartridge','Hub7','Fitting table',12,{Gauze:2,DPFilterCloth:2,CarbonBlack:1},{FilterMedia:4})
add('GritBond','Hub7','Fitting table',12,{Grit:4,MillScale:2,Desc_Cement_C:1},{GrindingWheel:2})
add('BlendedBinder','Hub12','Kiln',6,{FlyAsh:1,DPAsh:1,LimeMeal:2,Condensate:2},{AshBinder:5,Water:2})
const proof=require('./cross-check.cjs')
let report={ok:proof.success,phases:proof.phases.map(x=>x.tier),proposed:changes.map(id=>({...job(id),earliest:(proof.proof['automated:'+id]||proof.optionalProof['automated:'+id])?.tier})),gaps:proof.base}
console.log(report.ok,report.phases,report.proposed.map(r=>[r.id,r.earliest]))
assert(report.ok)

assert.deepEqual(report.phases,[2,4,6,8,9])
for(let x of report.proposed)assert(x.earliest===(proof.proof[x.gate]||proof.optionalProof[x.gate]).tier,x.id)
let cells=[]
function cell(label,runs,internal){
 const net={},load={}
 for(let [id,n] of Object.entries(runs)){
  const r=job(id);assert(r)
  load[id]=n*r.s/1800;assert(load[id]<=1,id)
  for(let [b,sign] of [[r.i,-1],[r.o,1]])for(let [k,q] of Object.entries(b))net[k]=(net[k]||0)+sign*q*n
 }
 for(let k of (Array.isArray(internal)?internal:internal.split(' ')))assert.equal(net[k],0,label+' '+k)
 cells.push({label,runs,net,load})
}
cell('First building line',{StarterScreen:300,DryMix:300},'Gangue')
cell('Timber to iron and construction',{DPCFieldWood:60,DPCCharcoal:60,DPMI02:300,SlagBase:150,BaseMix:75,AshFill:60,SeedMealEarly:60},'DPWood DPTreeSeed DPCharcoal DPAsh DPFurnaceSlag DPAggregate')
cell('Tin detour',{StarterScreen:300,WindSand:200,TinStarter:100,TinBatch:100,TinnedWire:100,GritMix:100},'Gangue BlackSand Cassiterite Tin Grit')
cell('Copper recovery',{MatteCampaign:150,CopperRecovery:150,RecoveredBar:150},'CuSlag CopperFlake')
cell('Gold and roads',{DPMP01:180,GiltContact:180,DPML16:180},'DPPreciousConcentrate DPAggregate BlackSand')
cell('Iron sheet',{DPMI03:90,ReturnBar:30},'DPIronScrap')
cell('Wire',{DPMC03:50,WireEnds:25},'CuTrim')
cell('Filters',{DPCCloth:60,ShortFilter:30},'DPClothScrap')
cell('Polishing',{DPUBearingtest:30,OilPolish:30},'DPDirtyLubricatingOil')
cell('Filler',{DPML18:180,FineMix:180},['Mineral filler'])
cell('Fibre',{DPCFieldFibre:30,FibreMealEarly:30},'DPFibreSeed')
cell('Foundation kit variant',{DPMP01:30,GiltContact:30,DPML16:30,DPBBackfillroad:90,DPML13:60,DPFoundations:90},'DPPreciousConcentrate DPAggregate BlackSand DPBackfill DPRoadbedFill DPPrecastSection')
cell('Gold with tin and construction',{DPMP01:100,GiltContact:100,BaseMix:250,TinStarter:50,TinBatch:50,TinnedWire:50,GritMix:10},'DPPreciousConcentrate DPAggregate BlackSand Cassiterite Tin Grit')
cell('Bearing service',{DPUBearingtest:28,OilPolish:28,DPMT09:7},'DPDirtyLubricatingOil DPWornBearing')
cell('Optical sand recovery',{CoreRead:180,GradedSand:60,Cassiteritereduction:60,GritBond:15},'BlackSand Cassiterite Grit')
cell('Reference standards',{MountSection:60,SectionStandard:60,SortedCharge:180},'Section Standard')
cell('Industrial filters',{DPCCloth:60,ShortFilter:30,ClothCartridge:105},'DPClothScrap DPFilterCloth')
cell('Binder',{DPCFieldWood:60,DPCCharcoal:60,BlendedBinder:60,SeedMealEarly:60},'DPAsh DPTreeSeed DPWood')
cell('Partial use of screenings',{StarterScreen:300,DryMix:90},[])
assert.equal(cells.at(-1).net.Gangue,420)
report.cells=cells
assert.equal(new Set(cells.flatMap(x=>Object.keys(x.runs)).filter(x=>changes.includes(x))).size,changes.length)
fs.writeFileSync(path.join(__dirname,'../Design/proposed-routes.json'),JSON.stringify(report,null,2))
console.log(cells.map(x=>[x.label,Object.fromEntries(Object.entries(x.net).filter(([k,n])=>n))]))
const title=k=>c.items.find(i=>i.n===k)?.title||c.industrialProducts.find(i=>i.source===k)?.title||({Desc_Wood_C:'Wood',Desc_Leaves_C:'Leaves','Desc_GenericBiomass_C':'Biomass','Desc_Cement_C':'Chalk Concrete',Wire:'Wire',Iron:'Iron Billet',Copper:'Blister Copper',Marl:'Chalk'})[k]||k
const parts=b=>Object.entries(b).map(([k,n])=>n+' '+title(k)).join(' + ')
const rows=report.proposed.map(r=>['',r.id,gate(r.gate).title,r.earliest,r.station,r.s,parts(r.i),parts(r.o),''].join('|'))
const net=(b,s)=>parts(Object.fromEntries(Object.entries(b).filter(([k,n])=>n*s>0).map(([k,n])=>[k,+(s*n/30).toFixed(2)])))
const table=cells.map(r=>['',r.label,net(r.net,-1),net(r.net,1),''].join('|'))
fs.writeFileSync(path.join(__dirname,'../Design/route-bills.md'),['# Candidate route book','','Design only. Names in the first column are internal test IDs. Earliest tier assumes the required research and other available branches.','', '| ID | Unlock | Tier | Station | Seconds | In per batch | Out per batch |','|---|---|---:|---|---:|---|---|',...rows,'','## Linked production cells','','Average rates per minute from integer batches over 30 minutes. Inputs are supplied from outside each cell. Outputs include unsold surplus. Repeated stations require separate machines.','', '| Cell | External supply | Net output |','|---|---|---|',...table].join('\n'))
