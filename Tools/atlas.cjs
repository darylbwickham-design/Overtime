'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
module.exports=function atlas({c,data,clean,sum,db,gates,fluid,unlocks,ref,root}){
 const {hardware,actions}=data;
 const pictures={},stages=[],research=[],stock=[];
 const system=(key)=>gates[key]||'';
 for(const s of c.schematics){
   const row={key:s.id,name:s.title,icon:s.icon,gate:system(s.id),i:sum(s.i),jobs:s.recipes,plants:s.builds,parents:s.parent,tree:s.tree,tier:s.tier};
   if(s.stock){stages.push(row);continue}
   research.push({...row,desc:s.text,kind:'study'});
 }
 const plants=c.buildings.map(b=>{
   pictures[b.id]='data:image/png;base64,'+fs.readFileSync(path.join(root,'tmp/HWArt4/Raw/I_'+b.id+'.png')).toString('base64');
   const hw=hardware.find(r=>r.kind==='plant'&&r.key===b.id);
   Object.assign(hw,{desc:b.desc,ports:b.ports,area:[b.w/100,b.l/100,b.h/100],tier:stages.find(u=>u.key==='Hub'+b.gate).tier});
   return hw.key;
 });
 for(const r of c.recipes){
   const a=actions.find(j=>j.key===r.id);
   a.research=r.gate.startsWith('Hub')?null:r.gate;
   a.plant=c.buildings.find(b=>b.n===r.machine)?.id;
   a.native=!!(r.native||r.also);
 }
 for(const h of hardware.filter(h=>h.kind==='schematic')){
   const stage=c.stock.find(s=>s.id===h.key)?.grant;
   h.unlock=stage;
   h.gate=(h.t?'T'+h.t+' · ':'')+h.name;
 }
 const details=require('../Design/phase-detail.json');
 const used=new Set(actions.map(a=>a.key));
 const routeIDs=new Set(details.phases.flatMap(p=>p.recipes.map(x=>x.id)));
 for(const r of Object.values(db.plans)){
   if(used.has(r.id)||r.build)continue;
   if(!routeIDs.has(r.id)&&(db.by[r.id].mRelevantEvents||/Alternate/i.test(r.path)||/^Unpackage|^Alternate:/i.test(r.title)||!r.at.some(a=>a.startsWith('Build_'))))continue;
   stock.push({key:r.id,name:r.title,i:sum(r.i,true),o:sum(r.o,true),s:r.s,station:r.at.filter(a=>a.startsWith('Build_')).map(a=>db.by[a]?.mDisplayName||a.slice(6,-2)).join(' / '),gate:unlocks[r.id]||'Standard production',stock:true});
 }
 for(const s of [...research,...stages]){
   assert(s.jobs.every(j=>used.has(j)),s.key);
   assert(s.plants.every(b=>plants.includes(b)),s.key);
 }
 const by=new Map([...actions,...stock].map(r=>[r.key,r]));
 const paths=details.phases.map((p,t)=>{
  assert.equal(p.counts.total,data.summary.highwater3.recipesUsed[t]);
  const ids=p.recipes.map(x=>{
   const r=by.get(x.id);assert(r,'Missing phase recipe '+x.id);
   assert.equal(r.stock?'stock':r.changed?'changed':'added',x.kind,x.id);
   assert.deepEqual(Object.keys(r.o).sort(),x.outputs.map(clean).sort(),x.id);
   assert.deepEqual(Object.keys(r.i).sort(),x.inputs.map(clean).sort(),x.id);
   return x.id;
  });
  assert.deepEqual(p.targets.map(clean).sort(),Object.keys(data.phases[t].i).sort());
  return {ids,counts:p.counts,maker:Object.fromEntries(Object.entries(p.producer).map(([k,v])=>[clean(k),v]))};
 });
 const items=c.items.map(x=>x.n);
 assert.equal(items.length,156);assert.equal(plants.length,19);assert.equal(research.length,23);
 assert.equal(research.flatMap(x=>x.jobs).length,49);
 for(const id of items){
  assert(actions.some(r=>r.o[id])||id==='Cassiterite',id+' has no supplier');
  assert([...actions,...hardware,...research,...data.phases].some(r=>r.i[id]),id+' has no outlet');
 }
 const useful=['plus','highwater2','highwater3'].map(k=>ref.measured[k]).map(x=>(x.includingStockProduction?.graph||x.base).multiOutputWithTwoUsedElsewhere);
 assert.deepEqual(useful.slice(0,2),[93,17]);assert(useful[2]>50);
 return {...data,union:details.union,plants,pictures,stages,research,stock,items,paths,fluid:[...fluid],useful};
};
