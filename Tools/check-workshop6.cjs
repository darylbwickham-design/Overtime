'use strict'
const assert=require('node:assert/strict')
const c=require('./catalog.cjs')
const jobs=c.recipes.filter(r=>c.buildings.some(b=>b.field&&b.n===r.machine))
assert.equal(jobs.length,25)
for(const r of jobs){
 assert(c.schematics.find(s=>s.id===r.gate).recipes.includes(r.id),r.id)
 assert(Object.keys(r.i).length<=3 && Object.keys(r.o).length<=5)
 assert(Object.values({...r.i,...r.o}).every(n=>Number.isInteger(n)&&n>0))
}
const stock={Siderite:48}
let time=0
function run(id,count){
 const r=jobs.find(x=>x.id===id)
 for(const [part,q] of Object.entries(r.i)){
  assert(stock[part]>=q*count,id)
  stock[part]-=q*count
 }
 for(const [part,q] of Object.entries(r.o))stock[part]=(stock[part]||0)+q*count
 time+=count*r.s
}
function construct(...ids){
 for(const id of ids)for(const [part,q] of Object.entries(c.buildings.find(b=>b.id===id).i)){
  assert(stock[part]>=q,id+' missing '+part)
  stock[part]-=q
 }
}
run('FieldCrush',12)
run('FieldIron',15)
run('FieldOrder',1)
construct('Breaker','Hearth','Rollstand')
assert.equal(time,348)
assert.deepEqual(Object.entries(stock).filter(([k,v])=>v>0),[['Crush',3],['Iron',1],['Iron Plate',1]])
stock.Iron+=34
run('FieldTools',1)
construct('Toolbench','Fittingtable')
for(const r of require('../Design/proposed-routes.json').proposed){
 const x=c.recipes.find(a=>a.id===r.id)
 for(const k of ['machine','gate','i','o','s'])assert.deepEqual(x[k],r[k])
}
const screen=c.recipes.find(r=>r.id==='StarterScreen')
assert.equal(60/screen.s*screen.o.Gangue,20)
console.log('25 workshop jobs, 5 starter builds, both orders, 26 routes verified')
