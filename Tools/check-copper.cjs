'use strict';
const d=require('./catalog.cjs'),assert=require('node:assert/strict');
const c=require('./copper-goods.cjs'),rigs=require('../Design/rigs.json');
for(const id of Object.keys(c)){
 const item=d.items.find(i=>i.id===id);
 assert(item.makes.length&&item.uses.length,id);
 assert.equal(item.fluid,d.fluids.includes(id));
}
for(const a of d.motionAliases){
 if(!d.recipes.slice(-22).some(r=>'HWMake'+r.id===a.id))continue;
 assert(rigs[a.to].some(track=>track.recipes?.includes(a.motion)),a.id);
}
function line(name,machines,expected){
 let mw=0,net={};
 for(const [id,n] of Object.entries(machines)){
  const r=d.recipes.find(r=>r.id===id);
  const b=d.buildings.find(b=>b.n===r.machine);
  mw+=n*b.ports[0];
  for(const [bill,sign] of [[r.i,-1],[r.o,1]])for(const [k,v] of Object.entries(bill))
   net[k]=(net[k]||0)+sign*n*v*60/r.s;
 }
 const result=Object.fromEntries(Object.entries(net).filter(([,v])=>Math.abs(v)>1e-7));
 assert.deepEqual(result,expected,name);console.log(name,mw+' MW',JSON.stringify(result));
}
line('Stamp and recover',{StampContacts:3,ReturnTrim:1},{Ribbon:-72,Contact:120,Copper:9});
line('Solder shop',{StampContacts:1,ScrapSolder:1},{Ribbon:-24,Tin:-20,SolderWire:28,Contact:40});
line('Gas recovery',{RoastMatte:1,BlowMatte:1,BreakTap:1,ScrubOffgas:1,SlagConcrete:1},{Chalcopyrite:-60,Flux:-22.5,Copper:90,LimeMeal:-15,Water:-45,Gypsum:15,Desc_Cement_C:-7.5,Gauze:-7.5,DeckPanel:7.5});
line('Two lines with a shared tankhouse',{RoastMatte:2,BlowMatte:2,BreakTap:2,OffgasAcid:1,ScrubOffgas:1,AnodeCast:4,CathodePlate:4,StripRack:4,CathodeRod:2,CathodeFoil:2,AnodeRecovery:2,SetRetarder:2,SlagGrit:2},
 {Chalcopyrite:-120,Flux:-45,Water:-90,LimeMeal:-15,Coke:-30,Clinker:-30,CuRod:120,Foil:240,CopperFlake:7.5,Desc_OreGold_C:7.5,Desc_Cement_C:60,GrindingWheel:15});
line('Washed concentrate',{WetCopper:1,PackFilter:1,StripFilter:1,SaltLeach:1},{'Copper ore':-60,Water:-90,MineralSalt:15,Flux:-7.5,CopperMatte:52.5});
assert(!d.recipes.some(r=>r.machine==='Wash deck'&&(r.o.Copper||r.o.CopperMatte||r.o.Aluminium)));
assert(!d.recipes.some(r=>r.o.Aluminium&&r.i.Alumina));
assert(!d.recipes.some(r=>r.o['Trim vane']&&r.i['Red sand']));
