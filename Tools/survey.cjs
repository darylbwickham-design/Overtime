'use strict';
// Convert only the public actor locations emitted by the Highwater test fixture.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const file=process.argv[2]||path.resolve(__dirname,'../../../tmp/HWLogs/field.log');
let points=[],starts=[],keys={OreIron:'Iron',OreCopper:'Copper',Stone:'Limestone',Coal:'Coal',RawQuartz:'Quartz',OreBauxite:'Bauxite'};
for(const row of fs.readFileSync(file,'utf8').split(/\r?\n/)){
 let match=row.match(/LogHighwater: Display: (SPAWN|ORE) (.*?) X=(-?[\d.]+) Y=(-?[\d.]+) Z=(-?[\d.]+)/);if(!match)continue;
 let [,,kind,x,y,z]=match,p={x:+x/100,y:+y/100,z:+z/100};
 if(match[1]==='SPAWN')starts.push({...p,area:kind});else {
  let m=kind.match(/^Desc_(\w+)_C (\d)$/);if(!m||!keys[m[1]])continue;
  points.push({...p,kind:keys[m[1]],rate:[30,60,120][+m[2]]})
 }
}
assert.equal(starts.length,19);assert.equal(points.filter(p=>p.kind==='Iron').length,132);
let kinds=Object.values(keys);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const data=starts.map(s=>{
 let local=points.map(p=>({...p,d:distance(p,s)})).sort((a,b)=>a.d-b.d);
 const by=n=>local.filter(x=>x.kind===n);
 function reach(n,target){let q=0;for(let spot of by(n)){q+=Math.min(60,spot.rate);if(q>=target)return Math.ceil(spot.d)}}
 let iron=by('Iron'),anchor=iron[0];
 return {region:s.area,x:Math.round(s.x),y:Math.round(s.y),height:Math.round(s.z),ironX:Math.round(anchor.x),ironY:Math.round(anchor.y),purity:['impure','normal','pure'][[30,60,120].indexOf(anchor.rate)],elevation:Math.round(anchor.z-s.z),intake:reach('Iron',60),switchyard:Math.max(reach('Iron',60),reach('Copper',60)),...Object.fromEntries(kinds.map(n=>[n,Math.round(by(n)[0].d)]))}
});
const out=path.join(__dirname,'../Design');
fs.writeFileSync(path.join(out,'landing.csv'),[Object.keys(data[0]),...data.map(Object.values)].map(a=>a.join(',')).join('\n')+'\n');
const areas=[...new Set(starts.map(s=>s.area))];
for(let region of areas){
 let rows=data.filter(x=>x.region===region);
 console.log(region,rows.length,...['intake','switchyard','Coal','Quartz','Bauxite'].map(k=>[Math.min(...rows.map(r=>r[k])),Math.max(...rows.map(r=>r[k]))].join('-')))
}
console.log('node count',points.length,'starts',starts.length);
