const h=require('./works.js'),fs=require('node:fs'),assert=require('node:assert/strict');
const eps=1e-6,eq=(x,y,tag)=>{if(Math.abs(x-y)>eps)throw Error(tag+' '+x+' / '+y)};
const expected=[[60],[60,60],[120,120,60,30,60],[120,240,60,30,120,60,30],[240,360,60,120,240,120,60,120]];
const goals=[],variations=[],seen=new Set();
const rates=(q,f)=>Object.entries(q).map(([k,v])=>Number((v*f).toFixed(6))+' '+k).join(' + ');
const csv=(file,rows)=>fs.writeFileSync(file,'\ufeff'+rows.map(row=>row.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n'));
const out=[['Stage','Job','Building','Count','Clock % each','Input /min','Output /min','MW process']],recipeRows=[['Stage','Job','Building','Cycle seconds','Batch inputs','Batch outputs','Full-rate inputs','Full-rate outputs','Research']];
for(const r of h.recipes){
 const x=h.machines[r.m],f=h.fluids;
 const ports=[...['i','o'].map(a=>Object.keys(r[a]).filter(k=>!f.includes(k)).length),...['i','o'].map(a=>Object.keys(r[a]).filter(k=>f.includes(k)).length)];
 assert(x&&ports.every((n,k)=>n<=x[k+1]),'Ports '+r.id);
 assert(r.s>0&&[...Object.values(r.i),...Object.values(r.o)].every(v=>v>0&&Number.isInteger(v)));
 recipeRows.push([r.p,r.id,r.m,r.s,rates(r.i,1),rates(r.o,1),rates(r.i,60/r.s),rates(r.o,60/r.s),r.family?h.families[r.family-1][1]:'Core']);
}
assert.equal(Object.keys(h.byId).length,h.recipes.length);
function check(z,phase){
 const a={...z.supply};const inc=(k,v)=>a[k]=(a[k]||0)+v;
 for(const {r,n,clock} of z.rows){
  assert(r.p<=phase&&n>0&&Number.isInteger(n)&&clock<=1+eps&&clock>0);
  const b=60*n*clock/r.s;seen.add(r.id);
  for(const [k,v] of Object.entries(r.i))inc(k,-b*v);
  for(const [k,v] of Object.entries(r.o))inc(k,b*v);
 }
 for(const dict of [z.targets,z.excess])for(const [k,v] of Object.entries(dict))inc(k,-v);
 for(const [k,v] of Object.entries(a))eq(v,0,k);
 // No cyclic bootstrap and no missing predecessor, even when recipes are swapped.
 const avail=new Set(Object.keys(z.supply));
 let jobs=z.rows.map(x=>x.r);while(jobs.length){let pending=[];
  for(const r of jobs)if(Object.keys(r.i).every(k=>avail.has(k)))Object.keys(r.o).forEach(k=>avail.add(k));else pending.push(r);
  if(pending.length===jobs.length)throw Error('Bootstrap '+pending.map(x=>x.id));
  jobs=pending;
 }
}
let checks=0,localChecks=0;
for(const [i,p] of h.phases.entries()){
 const phase=i+1, main=h.solve(phase,p.route);
 h.raw.forEach((k,j)=>eq(main.supply[k]||0,expected[i][j]||0,k));
 assert.deepEqual(main.excess,phase===3?{'Kiln gas':15}:{});
 const active=h.alts.filter(x=>x.p<=phase),routes=['Hearth',...phase>=2?['Sort']:[],...phase>=4?['Cast']:[]];
 const res={phase,count:0,ratios:main.supply,shops:main.count,MW:main.power,lowestClock:1, highestOre:0};
 for(const row of main.rows){
   const {r,b,n,clock,w}=row;out.push([phase,r.id,r.m,n,+(clock*100).toFixed(6),rates(r.i,b),rates(r.o,b),+w.toFixed(5)]);
   for(const [k,v] of [...Object.entries(r.i),...Object.entries(r.o)])assert(v*b/n<=(h.fluids.includes(k)?300:p.belt)+eps,'Local belt '+r.id);
 }
 for(const route of routes)for(let mask=0;mask<(1<<active.length);mask++){
  const picks=active.filter((x,b)=>mask&(1<<b)).map(x=>x.a);
  const z=h.solve(phase,route,1,picks);check(z,phase);res.count++;checks++;
  if(z.lean>eps){
   const local=h.solve(phase,route,1,picks,{},null,true);
   check(local,phase);localChecks++;
   eq(local.supply.Cassiterite,z.lean,'Tin shortfall');
   eq(local.supply['Banded ore'],z.supply['Banded ore']-4*z.lean,'Iron saved');
  }
  res.highestOre=Math.max(res.highestOre,z.supply['Banded ore']);
  res.lowestClock=Math.min(res.lowestClock,...z.rows.map(x=>x.clock));
  if(picks.length<=1)variations.push([phase,route,picks.join('')||'Standard',...h.raw.map(k=>+(z.supply[k]||0).toFixed(4)),rates(z.excess,1),z.count,+z.power.toFixed(3)]);
 }
 goals.push(res);
}
const failures=[];
for(const [phase,goal] of [[1,{'Cable hoist':3}],[1,{'Sump pack':1}],[2,{Governor:3}],[2,{'Cable hoist':3,'Sump pack':1}],[3,{Compressor:3}],[3,{'Survey roll':5}],[4,{'Cold head':3}],[4,{Seal:15}],[5,{'Sky rudder':3}]]){
 const z=h.solve(phase,h.phases[phase-1].route,1,[],{},goal);check(z,phase);failures.push({phase,goal,supply:z.supply,excess:z.excess});
}
assert(seen.delete('Cassiterite reduction'));
assert.equal(seen.size,h.recipes.length);
const paper=h.alts.filter(r=>r.family===7).map(x=>x.id);
for(const p of [3,4,5]){const z=h.solve(p,h.phases[p-1].route,1,paper);eq(z.supply['Copper ore'],expected[p-1][1]-24,'Paper copper');eq(z.supply.Limestone,p===3?90:120,'Paper stone')}
csv('factory-schedules.csv',out);csv('recipes.csv',recipeRows);csv('route-tests.csv',[['Stage','Iron route','Variation',...h.raw,'Overflow/min','Buildings','Process MW'],...variations]);
const results={checks,localChecks,recipeCount:seen.size,goals,isolated:failures};fs.writeFileSync('checks.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,1));
