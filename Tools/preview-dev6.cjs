'use strict'
const c=require('./catalog.cjs'),fs=require('fs'),path=require('path')
const root=path.resolve(__dirname,'../../..'),out=path.join(root,'output/Overtime-Dev/Dev6-preview')
fs.mkdirSync(out,{recursive:true})
for(const name of ['Workshop','Inventory256','Inventory64','Inventory24','BeltStock']) fs.copyFileSync(path.join(root,'tmp/OTWorkshop6/OTProfiles',name+'.png'),path.join(out,name+'.png'))
fs.copyFileSync(path.join(out,'Inventory256.png'),path.join(out,'Metals.png'))
const ids=new Set(require('../Design/proposed-routes.json').proposed.map(r=>r.id))
const sections=[['Extraction and metals',[]],['Field workshop',[]],['Recovery and industrial supply',[]]]
const titles=new Map(c.items.map(i=>[i.n,i.title]))
for(let i of c.industrialProducts)titles.set(i.source,i.title)
const show=key=>titles.get(key)||({'Desc_Cement_C':'Chalk Concrete','Desc_GenericBiomass_C':'Biomass','Desc_Silica_C':'Silica','Desc_OreGold_C':'Caterium','Desc_AluminumCasing_C':'Aluminium Casing','Desc_Stator_C':'Stator','Desc_Wire_C':'Wire'})[key]||key
const bill=b=>Object.entries(b).map(([k,v])=>v+' '+show(k)).join(' + ')
for(let r of c.recipes){
 let idx=ids.has(r.id)?2:r.machine.startsWith('Field')?1:/^(MineVein|Vein|AxleMatched|BearingInspect)/.test(r.id)?0:-1
 if(idx<0)continue
 let unlock=c.schematics.find(s=>s.id===r.gate)
 sections[idx][1].push('| '+[r.title,r.station,unlock?.title||r.gate,bill(r.i),bill(r.o),r.s].join(' | ')+' |')
}
let doc=fs.readFileSync(path.resolve(__dirname,'../Design/dev6-notes.md'),'utf8')
doc=doc.replace('## A workshop before the grid','## A workshop before the grid\n\n![Three workshop machines](Workshop.png)').replace('## Sulphide Metallurgy','## Sulphide Metallurgy\n\n![Inventory icons](Inventory256.png)\n\n![Conveyor mesh previews](BeltStock.png)')
for(let [name,rows] of sections)doc+='\n## '+name+'\n\n| Recipe | Machine | Unlock | Input per batch | Output per batch | Seconds |\n|---|---|---|---|---|---:|\n'+rows.join('\n')+'\n'
fs.writeFileSync(path.join(out,'Overtime-dev6.md'),doc)

