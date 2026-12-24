// Cold-start experiment. Each second credits raw supply. Batches start only when
// all ingredients exist. Fractional cycle carry prevents rounding loss. No belt
// latency, finite-buffer limits, power loss or output congestion in this test.
const h=require('./works.js'),fs=require('node:fs'),assert=require('node:assert/strict');
function simulate(i){
 const p=h.phases[i-1],z=h.solve(i,p.route),t={},bins={},first={},finish={},milestones=[];
 const cells=z.rows.flatMap(({n,r,clock})=>Array.from({length:n},()=>({id:r.id,i:Object.entries(r.i),o:Object.entries(r.o),cycle:r.s/clock,left:0,running:false})));
 const add=(k,v)=>bins[k]=(bins[k]||0)+v;
 const sorted=Object.keys(z.targets);
 for(let s=1;s<=7200;s++){
  for(const [k,v] of Object.entries(z.supply)) add(k,v/60);
  for(const c of cells)if(c.running&&(c.left-=1)<=1e-8){
   c.running=false;for(const [k,v] of c.o){
    if(z.excess[k])continue;
    add(k,v);first[k]??=s;
    if(z.targets[k]&&bins[k]>=p.minutes*z.targets[k]-1e-6)finish[k]??=s;
   }
  }
  for(const c of cells)if(!c.running&&c.i.every(([k,v])=>(bins[k]||0)>=v-1e-7)){
   c.running=true;c.left+=c.cycle;for(const [k,v] of c.i)add(k,-v)
  }
  if(s%600===0)milestones.push(Object.fromEntries(sorted.map(k=>[k,bins[k]||0])));
 }
 assert(sorted.every(k=>finish[k]));
 for(const k of sorted) t[k]={first:first[k],delivery:finish[k],last30:(milestones[11][k]-milestones[8][k])/30};
 return {phase:i,name:p.n,nominal:p.minutes*60,done:Math.max(...Object.values(finish)),results:t};
}
const data=h.phases.map((p,i)=>simulate(i+1));
fs.writeFileSync('startup.json',JSON.stringify(data,null,2)); console.log(JSON.stringify(data));
