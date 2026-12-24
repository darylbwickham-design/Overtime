'use strict';
if(!process.argv.includes('--all'))process.argv.push('--expedition');
const fs=require('node:fs'),assert=require('node:assert/strict'),d=require('./catalog.cjs');
const steps=new Map(d.schematics.map(s=>[s.id,s]));
const branches=fs.readFileSync(__dirname+'/../Design/industry-branches.txt','utf8').trim().split(/\r?\n/);
const costs=require('../Design/industry-costs.json');
const names=new Map();
for(const [n,row] of branches.entries()){
 const [tier,h,title,gate,jobs]=row.split('|'),src=steps.get('Hub'+h);
 const id='Industry'+title.replaceAll(' ','');
 const recipes=jobs.split(' '),i={};
 const parent=gate.startsWith('@')?gate.slice(1).split('+').map(p=>/^\d+$/.test(p)?'Hub'+p:names.get(p)):['Hub23'];
 Object.assign(i,costs[n]);
 for(const k of recipes){
  assert(src.recipes.includes(k),k);
  src.recipes.splice(src.recipes.indexOf(k),1);
  d.recipes.find(r=>r.id===k).gate=id;
 }
 names.set(title,id);
 d.schematics.push({id,t:+tier,n:title,title,recipes,builds:[],works:true,core:true,i,parent});
}
const result=require('./cross-check.cjs');
console.log(JSON.stringify({success:result.success,branches:names.size,issues:result.issues,base:result.base,extra:result.withResearch}).slice(0,1300));
assert(result.success);

