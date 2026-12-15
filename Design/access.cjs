// Verify the order of locks and paywalls separately from the steady-state model.
const fs=require('node:fs'),assert=require('node:assert/strict'),d=require('./design.js'),h=require('./works.js');
const bills=s=>Object.fromEntries(s.split(' + ').map(a=>{const [,n,k]=a.match(/^(\d+) (.+)$/);return[k,+n]}));
const prices=Object.fromEntries(d.buildings.map(([n,t,c])=>[n,bills(c)]));
const initial={'Breaker':1,'Hearth':2,'Roll stand':2,'Tool bench':1},owned={...initial};
const paths=[],plans=[];
const have=new Set(['Banded ore']), shops=new Set(Object.keys(initial));
const canPay=a=>Object.keys(a).every(x=>have.has(x));
const release={1:2,2:4,3:6,4:8,5:10};
function gate(r){
 if(r.p===1){if(['Crush','Iron','Sheet','Channel','Spindle','Gear','Flywheel'].includes(r.n))return 0;
 if(['Rivets','Drum','Trestle'].includes(r.n))return 1;if(r.n==='Sump pack')return 3;return 2}
 if(['Governor','Powered winch'].includes(r.n))return 5;
 if(['Trip relay','Pressure bed','Traction unit','Compressor','Mineral pulp','Card stock','Felt','Survey roll'].includes(r.n))return 7;
 if(['Line condenser','Cold head'].includes(r.n))return 9;
 return release[r.p];
}
const open={'Fitting table':1,Shaker:4,'Alloy pot':4,Kiln:6,Gantry:7,'Cylinder mill':7,'Melt tower':8,'Casting wheel':8,Still:8,'Clean bench':8,Mixer:8,'Wet assembly':7,'Wash deck':10};
for(const [idx,[name,,cost]] of d.hubs.entries()){
 if(idx>0)assert(canPay(bills(cost)),name+' payment unavailable');
 for(const raw of ({4:['Copper ore'],6:['Water','Limestone','Coal'],8:['Crude oil','Quartz'],10:['Bauxite']}[idx]||[]))have.add(raw);
 const steps=[];
 while(true){
   const prev=have.size+shops.size;
   for(const [m,price] of Object.entries(prices))if(!shops.has(m)&&open[m]<=idx&&canPay(price)){shops.add(m);steps.push('Build '+m)}
   for(const r of h.recipes)if(!r.family&&gate(r)<=idx&&shops.has(r.m)&&canPay(r.i)){
    for(const part of Object.keys(r.o))if(!have.has(part)){have.add(part);steps.push('Make '+part)}
   }
   if(have.size+shops.size===prev)break;
 }
 paths.push({name,steps});
 const stage=[3,5,7,9,10].indexOf(idx)+1;
 if(!stage)continue;
 const order=h.phases[stage-1];
 assert(canPay(order.d),'delivery blocked');
 for(const [s,n,,samples]of h.families)if(s===stage)assert(canPay(bills(samples)),n);
 for(const [id,,deps,c,n] of d.tech)if(+deps[0]===stage){assert(canPay(bills(c)),n);for(const x of deps.slice(1).match(/\d+/g)||[])assert(d.tech.some(t=>t[0]===x&&+x<+id&&+t[2][0]<=stage))}
 for(const r of h.recipes)if(r.p===stage)assert(shops.has(r.m)&&canPay(r.i)&&canPay(r.o),r.id);
 const x=h.solve(stage,order.route),ops={},buy={},materials={};
 for(const {r,n} of x.rows)ops[r.m]=(ops[r.m]||0)+n;
 for(const [m,n] of Object.entries(ops)){
  const k=n-(owned[m]||0);if(k<=0)continue;
  buy[m]=k;owned[m]=n;
  for(const [part,v] of Object.entries(prices[m]))materials[part]=(materials[part]||0)+k*v;
 }
 plans.push({stage,buy,materials,active:x.count,installed:Object.values(owned).reduce((n,v)=>n+v,0)});
}
assert.equal(shops.size,17);
fs.writeFileSync('access.json',JSON.stringify({paths,plans},null,2));
console.log('Progression reached',have.size,'materials including raw supplies and',shops.size,'buildings.');console.log(plans);
