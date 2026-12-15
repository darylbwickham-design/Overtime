'use strict';
const assert=require('node:assert/strict'),db=require('./database.cjs');
module.exports=function industry(data,bill,mods){
 const {items,recipes,buildings,fluids}=data;
 const native={AssemblerMk1:'Assembler',ManufacturerMk1:'Manufacturer',ConstructorMk1:'Constructor',Blender:'Blender',OilRefinery:'Refinery',FoundryMk1:'Foundry'};
 const unique=new Set([...items.map(x=>'part:'+x.id),...recipes.map(x=>'job:'+x.id)].map(x=>x.toLowerCase()));
 const check=id=>{assert(!unique.has(id.toLowerCase()),'Duplicate '+id);unique.add(id.toLowerCase())};
 const kit={
  part(id,title,fluid=false){
   check('part:'+id);assert(/^[A-Za-z][a-zA-Z0-9]*$/.test(id),id);
   items.push({id,n:id,title,fluid:!!fluid,uses:[],makes:[],stockUses:[]});if(fluid)fluids.push(id);
  },
  add(id,title,machine,gate,s,i,o){
   check('job:'+id);
   const plant=buildings.find(b=>b.n===machine);
   const station=plant?.title||native[machine];assert(station,'Unknown machine '+machine);
   assert(Number.isInteger(s)&&s>0,id);
   assert(data.schematics.some(x=>x.id===gate),gate);
   const r={id,name:title,title,machine,station,gate,s,i:bill(i),o:bill(o)};
   if(!plant)r.native=machine;
   recipes.push(r);return r
  },
  edit(id,fields){
   const r=recipes.find(x=>x.id===id);assert(r,'No recipe '+id);
   const plus={...fields};for(const k of ['i','o'])if(fields[k])plus[k]=bill(fields[k]);
   if(fields.machine){
    const b=buildings.find(x=>x.n===fields.machine);
    plus.station=b?.title||native[fields.machine];assert(plus.station,id);
    if(!b)plus.native=fields.machine;else delete r.native;
    delete r.also;
   }
   return Object.assign(r,plus)
  },
  patch(short,i,s,o){
   const id='Recipe_'+short+'_C',base=db.plans[id];assert(base,'Missing stock recipe '+id);
   const row=mods.get(id)||{kind:'recipe',id,path:base.path,title:base.title,build:base.build};
   row.i=bill(i);
   if(s!=null)row.s=s;if(o)row.o=bill(o);
   if(short.startsWith('Alternate_')||/Alternate/i.test(base.path))row.alternate=true;
   mods.set(id,row);return row;
  }
 };
 for(const file of ['mills','carbon','brine','alternates'])require('./'+file+'.cjs')(data,bill,kit);
 // Furnaces keep their stock class, so steel feeds both unmodified and revised machinery.
 kit.patch('IngotSteel',{Crush:3,Coke:2},4,{'@SteelIngot':3});
 for(const s of data.schematics)if(s.t)s.text='';
};
