'use strict';
const fs=require('fs'),path=require('path'),db=require('./database.cjs'),c=require('./catalog.cjs'),{loops}=require('./balance.cjs');
const root=path.resolve(__dirname,'../../..'),dest=path.join(root,'output','Highwater-4.0.0');
fs.mkdirSync(dest,{recursive:true});
const pics=Object.fromEntries(c.items.map(p=>[p.n,'data:image/png;base64,'+fs.readFileSync(path.join(root,'tmp/HWArt4/Raw/I_P_'+p.id+'.png')).toString('base64')]));
const alias=new Map(Object.entries(c.raw).map(([k,path])=>[path.split('/').at(-1).replace(/_C$/,'')+'_C',k]));
const clean=k=>alias.get(c.raw[k]?c.raw[k].split('/').at(-1).replace(/_C$/,'')+'_C':k)||k,labels=Object.fromEntries(c.items.map(p=>[p.n,p.title])),fluid=new Set(c.fluids.map(clean));
function sum(b,vanilla=false){
 const v={};for(let [k,n] of Object.entries(b||{})){
  let key=clean(k);
  if(db.fluid(k))fluid.add(key);
  if(!labels[key])labels[key]=db.by[k]?.mDisplayName||db.by[c.raw[k]?.split('/').at(-1)+'_C']?.mDisplayName||k;
  v[key]=n/(vanilla&&db.fluid(k)?1000:1);
 }return v;
}
let actions=[],hardware=[],gates={};
const station={ConstructorMk1:'Constructor',ManufacturerMk1:'Manufacturer',OilRefinery:'Refinery',FoundryMk1:'Foundry',AssemblerMk1:'Assembler',Blender:'Blender'};
for(let s of c.schematics)gates[s.id]=(s.stock?s.tier?'T'+s.tier+' · ':'':'MAM · ')+s.title;
for(let r of c.recipes)actions.push({key:r.id,name:r.title,i:sum(r.i),o:sum(r.o),s:r.s,station:[r.station,r.also&&station[r.also],r.hand&&'Craft Bench'].filter(Boolean).join(' / '),gate:gates[r.gate],new:true});
let unlocks={};
for(let s of Object.values(db.steps))if(s.type==='EST_Milestone'||s.tier===0)for(let id of s.grants){
 if(s.type==='EST_Milestone'||!unlocks[id])unlocks[id]=(s.tier?'T'+s.tier+' · ':'')+s.title;
}
for(let p of c.stock){
 const orig=p.kind==='recipe'?db.plans[p.id]:db.steps[p.id];
 const e={key:p.id,name:p.title,kind:p.kind,old:sum(orig.i,true),i:p.i?sum(p.i):{},changed:true,alternate:!!p.alternate,gate:p.alternate?'Hard drive':unlocks[p.id]||'',t:orig.tier};
 if(p.kind==='schematic'||p.build){hardware.push(e); continue}
 actions.push({...e,o:p.o?sum(p.o):sum(orig.o,true),s:p.s||orig.s,station:orig.at.filter(a=>a.startsWith('Build_')).map(a=>db.by[a]?.mDisplayName||a.slice(6,-2)).join(' / ')});
}
for(let b of c.buildings)hardware.push({key:b.id,name:b.title,i:sum(b.i),gate:gates['Hub'+b.gate],kind:'plant'});
const ref=require('../Design/plus-audit.json'),data={labels,fluid:[...fluid],hardware,actions,pics,loops:loops.map(l=>({...l,i:sum(l.i),o:sum(l.o),end:clean(l.end)})),phases:c.phases.map(p=>({...p,i:sum(p.i)})),summary:ref.comparison};
const guide=require('./atlas.cjs')({c,data,clean,sum,db,gates,fluid,unlocks,ref,root});
const film=path.join(__dirname,'../Design/cycles-film.json');
if(fs.existsSync(film))guide.cycles=JSON.parse(fs.readFileSync(film,'utf8')).cycles;
const section=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const html=fs.readFileSync(path.join(__dirname,'worksbook.html'),'utf8').replace('/*ATLAS_CSS*/',()=>section('atlas.css')).replace('/*ATLAS_JS*/',()=>section('atlas.js')+'\n'+section('baths.js')+'\n'+section('steel.js')+'\n'+section('industries.js')).replace('/*DATA*/',()=>JSON.stringify(guide).replace(/</g,'\\u003c'));
fs.writeFileSync(path.join(process.env.HW_GUIDE_DEST||dest,'Highwater.html'),html);
console.log(actions.length,hardware.length,html.length);
