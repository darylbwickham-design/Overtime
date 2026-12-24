'use strict';
const d=require('./catalog.cjs'),db=require('./database.cjs'),assert=require('node:assert/strict');
const changes=new Map(d.stock.filter(s=>s.kind==='recipe'&&!s.build).map(x=>[x.id,x]));
const ids=new Set([...changes.keys(),...d.redirects.map(x=>x.id)]);
const stock=[...ids].map(id=>({...db.plans[id],...changes.get(id)})).filter(r=>r.i&&r.o);
function key(k){const id=d.raw[k]?d.raw[k].split('/').at(-1)+'_C':k;return d.canonical[id]||id}
const norm=b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[key(k),v]).sort());
const all=[...d.recipes,...stock].map(r=>({...r,i:norm(r.i),o:norm(r.o)}));
const pairs=new Map(),bills=new Map();
for(const r of all){
 if(r.route)continue;
 for(const i in r.i)for(const o in r.o){
  if(i===o){
   if(['DPCTrees','DPCFibreCrop','DPCOilCrop','DPBPropagateTree','DPBPropagateFibre'].includes(r.id)){
    assert(['DPTreeSeed','DPFibreSeed'].includes(i)&&r.i[i]===1&&r.o[i]===(r.id.startsWith('DPB')?2:1)&&r.i.DPCompost&&r.i.Desc_Water_C,r.id);
   }else assert(db.fluid(i)&&r.o[o]<r.i[i],r.id+' returns '+i);
  }
  const k=i+'>'+o;
  if(process.argv.includes('--returns')&&pairs.has(o+'>'+i))console.log('return path',pairs.get(o+'>'+i),r.id,k);
  pairs.set(k,r.id)
 }
 const bill=JSON.stringify([r.i,r.o]);
 assert(!bills.has(bill),r.id+' duplicates '+bills.get(bill));
 bills.set(bill,r.id);
}
console.log(d.recipes.length,'local',stock.length,'base recipes checked');
const get=id=>{const r=all.find(x=>x.id===id);assert(r,id);return r};
assert.deepEqual(get('Recipe_IronPlate_C').i,{Sheet:2});
assert.deepEqual(get('Recipe_IronPlate_C').o,{Desc_IronPlate_C:3});
for(const r of all)if(r.o.Desc_IronPlate_C)assert(!r.i.Strap&&!r.i.SlugBlank,r.id);
const balance={};
for(const [id,count] of Object.entries({Pierce:1,Upset:1,StackedPlate:2,Recipe_IronPlate_C:2/3})){
 const r=get(id);
 for(const [side,sign] of [[r.i,-1],[r.o,1]])for(const [id,n] of Object.entries(side))balance[id]=(balance[id]||0)+n*count*sign*60/r.s;
}
console.log(balance);
for(const k of ['Rivets','Desc_IronPlate_C','SlugBlank','Strap'])assert(Math.abs(balance[k])<1e-8,k);
assert.equal(balance.Desc_IronPlateReinforced_C,10);


