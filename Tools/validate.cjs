'use strict';
// Exercise exactly the campaign that codegen ships. No hard drives, custom nodes or patents allowed on the trunk.
const {raw,items,recipes,buildings,schematics,phases,fluids}=require('./catalog.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const design=path.join(__dirname,'../Design'),model=require('../Design/works');
const ids=new Set(schematics.map(s=>s.id));
const unit=n=>fluids.includes(n)?1000:1;
const native=model.solve(2,'Hearth',1,[],{},null,true).rows.find(row=>row.r.id==='Cassiterite reduction').r;
for(const r of [...model.recipes,native]){
 const job=recipes.find(t=>t.name===r.id);
 for(const [a,b] of [['s','s'],['i','i'],['o','o'],['m','machine']])assert.deepEqual(r[a],job[b],r.id);
}
for(let s of schematics){
 assert(s.parent.every(p=>ids.has(p)),s.id+' dependency');
 assert(s.recipes.every(r=>recipes.some(y=>y.id===r)),s.id+' missing grant');
 assert(s.builds.every(b=>buildings.some(y=>y.id===b)),s.id+' missing build');
}
for(let r of recipes){
 assert(r.s>0&&Number.isFinite(r.s));
 for(let [k,v] of [...Object.entries(r.i),...Object.entries(r.o)])assert(Number.isInteger(v*unit(k))&&v>0&&v*unit(k)<2147483648,k);
 assert.equal(schematics.filter(s=>s.recipes.includes(r.id)).length,1,r.id);
 assert(!r.hand||![...Object.keys(r.i),...Object.keys(r.o)].some(k=>fluids.includes(k)));
}
const stage=[],resources=[['Iron Plate','Iron Rod','Wire','Cable','Banded ore','Copper ore','Limestone'],['Coal','Water'],['Crude oil','Quartz'],['Bauxite'],[]];
const unlocked=new Set(),shops=new Set(),stock=new Set(),made=new Set();
const pay=a=>Object.keys(a).every(k=>stock.has(k));
function grow(){
 let before;
 do{
  before=shops.size+made.size;
  for(const b of buildings)if(unlocked.has('Hub'+b.gate)&&pay(b.i))shops.add(b.n);
  for(const r of recipes)if(unlocked.has(r.gate)&&(r.hand||shops.has(r.machine))&&pay(r.i)){
   made.add(r.id);for(const k of Object.keys(r.o))stock.add(k);
  }
 }while(before<shops.size+made.size);
}
function buy(s){
 assert(s.parent.every(p=>unlocked.has(p)),s.id+' dependency');
 assert(pay(s.i),s.id+' unpaid '+Object.keys(s.i).filter(k=>!stock.has(k)));
 unlocked.add(s.id);grow()
}
for(let [i,p] of phases.entries()){
 resources[i].forEach(k=>stock.add(k));
 for(let s of schematics.filter(s=>s.t>0&&s.t<=Math.min(9,(i+1)*2)&&!unlocked.has(s.id)))buy(s);
 assert(pay(p.i),p.n+' elevator unavailable');
 for(let r of model.solve(i+1,model.phases[i].route).rows){
  let job=recipes.find(t=>t.name===r.r.id);
  assert(made.has(job.id)&&shops.has(job.machine),'Missing factory '+job.name);
  assert.deepEqual(job.i,r.r.i);assert.deepEqual(job.o,r.r.o);
 }
 stage.push({phase:p.n,tier:Math.min(9,2*i+2),order:p.i,shops:shops.size,recipes:made.size});
}
assert.equal(shops.size,buildings.length);
stock.add('Cassiterite');stock.add('Hard Drive');
for(let s of schematics.filter(s=>!s.t))buy(s);
assert.equal(made.size,recipes.length,recipes.filter(r=>!made.has(r.id)).map(r=>r.name).join(', '));
for(let i of items)assert(stock.has(i.n),i.n);
assert.equal(recipes.filter(r=>'Iron' in r.i&&r.gate.match(/^Hub[0-2]$/)).length,10);
const output={stage,shops:shops.size,processes:made.size,schematics:unlocked.size,items:items.length,coreInputs:resources.flat()};
fs.writeFileSync(path.join(design,'progression.json'),JSON.stringify(output,null,2)+'\n');
console.log(output);
