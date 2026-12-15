'use strict';
// node Tools/plane-check.cjs              verify independent source meshes
// node Tools/plane-check.cjs --poses=24   include assembled sampled poses
// --report saves a passing check in Design/plane6.json. A relative-phase sweep
// tests stationary and independently moving hardware. It does not simulate
// the tick scheduler or replace a rendered review.
const assert=require('node:assert/strict');
const {buildings,items}=require('./catalog.cjs'),M=require('./Art/mesh.cjs');
const plant=require('./Art/plant.cjs'),{stock,outcrop}=require('./Art/stock.cjs');
const {cam}=require('./Art/motion.cjs'),cut=require('./Art/planes33.cjs');
const cycles=require('../Design/cycles-film.json').cycles;
const samples=Number((process.argv.find(v=>v.startsWith('--poses='))||'--poses=0').split('=')[1]);
assert(Number.isSafeInteger(samples)&&samples>=0);
const report={meshes:0,triangles:0,originalPairs:0,differentSwatchPairs:0,cutAreaCm2:0,remainingPairs:0,poses:0,crossPairs:0};
const rounded=p=>p.map(v=>Math.round(v*1e5)/1e5);
function check(m,name){
 const before=m.v.length,stats=cut(m,name);
 const p=cut.cuts(m);
 report.meshes++;
 report.triangles+=m.tri.length;
 report.originalPairs+=stats.pairs;
 report.differentSwatchPairs+=stats.kinds;
 report.cutAreaCm2+=stats.removedArea;
 report.remainingPairs+=p.pairs;
 if(p.pairs)console.error(name,'same mesh plane collisions',p.pairs,p.total);
 assert.equal(m.v.length,before+(m.planeParents?.length||0));
 if(m.planeParents)assert(m.planeParents.every(i=>i<before&&i>=0));
 // Never round a newly split triangle into a sliver with flipped winding.
 const raw=m.v.map(rounded);
 for(const [i,j,k] of m.tri){
  const a=M.cross(M.sub(m.v[j],m.v[i]),M.sub(m.v[k],m.v[i]));
  const b=M.cross(M.sub(raw[j],raw[i]),M.sub(raw[k],raw[i]));
  if(M.len(a)<1e-7||M.len(b)<1e-7||M.dot(a,b)<=0||M.dot(a,M.add(m.n[i],M.add(m.n[j],m.n[k])))>=0)
   throw Error('Invalid triangle '+name+' '+[i,j,k])
 }
}
function poseCheck(id,a){
 const recipe=cycles[id]?.recipe,curves=a.rigs.map(p=>cam(id,p));
 for(let j=0;j<samples;j++){
  const frame=M.merge(M.blank(),a.base),owner=Array(frame.tri.length).fill('Housing');
  for(const [i,p] of a.rigs.entries()){
   if(p.recipes?.length&&!p.recipes.includes(recipe))continue;
   const h=a.pieces[i],pose=curves[i].sample(j/samples);
   const v=pose.slice(3,6),scale=pose.slice(7,10);
   if(scale.some(s=>Math.abs(s)<1e-4))continue;
   const rotate=x=>M.add(x,M.mul(M.cross(v,M.add(M.cross(v,x),M.mul(x,pose[6]))),2));
   const target=h.v.map(coord=>rotate(coord.map((n,k)=>n*scale[k])));
   M.merge(frame,{...h,v:target},M.add(p.pivot,pose.slice(0,3)));
   for(let s=0;s<h.tri.length;s++)owner.push(p.name);
  }
  let names=new Set();
  const row=cut.cuts(frame,owner,(u,v)=>names.add([u.src,v.src].sort().join(' / ')));
  if(row.pairs)console.error(id,j+'/'+samples,Array.from(names).join(', '),row.pairs,row.total);
  report.poses++;report.crossPairs+=row.pairs
 }
}
for(const [i,b] of buildings.entries()){
 const a=plant(b,i);
 check(a.base,b.id);
 a.pieces.forEach((v,j)=>check(v,a.rigs[j].name));
 if(samples)poseCheck(b.id,a)
}
for(const p of items)check(stock(p.id),'P_'+p.id);
check(outcrop(),'Outcrop');
check(require('./Art/parts5.cjs').span(),'Span');
report.cutAreaCm2=+report.cutAreaCm2.toFixed(2);
console.log(JSON.stringify(report,null,2));
assert.equal(report.remainingPairs,0);
assert.equal(report.crossPairs,0);
if(process.argv.includes('--report')){
 const file=require('node:path').join(__dirname,'../Design/plane6.json');
 require('node:fs').writeFileSync(file,JSON.stringify(report,null,2)+'\n');
}
