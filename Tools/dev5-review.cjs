process.env.OT_BASELINE='5'
const c=require('./catalog.cjs'),{plans}=require('./database.cjs'),p=require('./cross-check.cjs'),fs=require('fs'),path=require('path')
const norm=k=>{let id=c.raw[k]?c.raw[k].split('/').pop()+'_C':k;return c.canonical[id]||id}
const bag=o=>Object.fromEntries(Object.entries(o||{}).map(([k,n])=>[norm(k),n]))
const stock=id=>({...plans[id],...c.stock.find(x=>x.id===id)})
const recipe=id=>c.recipes.find(x=>x.id===id)||stock(id)
function bill(list,auto=[]){
 let todo={},left={},raw={},jobs={}
 function add(k,n){k=norm(k);let take=Math.min(n,left[k]||0);left[k]=(left[k]||0)-take;n-=take;if(!n)return
 let id=p.proof[k]?.from.find(x=>x.startsWith('made:'))?.slice(5)
 if(!id){raw[k]=(raw[k]||0)+n;return}
 let r=recipe(id),out=bag(r.o)[k],times=Math.ceil(n/out);if(!out)throw Error(k)
 left[k]+=times*out-n;jobs[id]=(jobs[id]||0)+times
 for(let [j,q] of Object.entries(r.i))add(j,q*times)}
 for(let b of list)for(let [k,q] of Object.entries(b))add(k,q)
 return {raw,jobs,batches:Object.values(jobs).reduce((a,b)=>a+b,0)}}
const tutorial=c.stock.filter(x=>x.id.startsWith('Schematic_Tutorial')).map(x=>x.i)
const line=c.buildings.slice(0,5).map(b=>b.i)
const bills={tutorial:bill(tutorial),line:bill(line),miner:bill([stock('Recipe_MinerMk1_C').i]),logistics:bill([c.schematics[1].i]),combined:bill([...tutorial,...line,stock('Recipe_MinerMk1_C').i,c.schematics[1].i])}
const tier=r=>p.proof['made:'+r.id]?.tier??p.optionalProof['made:'+r.id]?.tier
const jobs=c.recipes.filter(r=>!r.route),all=[...jobs,...c.redirects.map(x=>stock(x.id))]
const name=k=>c.items.find(x=>x.id===k||x.n===k)?.title||k
const outputs=jobs.filter(r=>Object.keys(r.o).length>1)
let uses={}
for(let r of all)for(let k of Object.keys(bag(r.i)))(uses[k]??=[]).push(r)
let co=outputs.flatMap(r=>Object.entries(bag(r.o)).map(([k,q],idx)=>({id:r.id,recipe:r.title,tier:tier(r),product:name(k),key:k,idx,rate:+(60*q/r.s).toFixed(2),consumers:(uses[k]||[]).filter(x=>x.id!==r.id).map(x=>[x.id,tier(x)])})))
const rates=jobs.map(r=>({id:r.id,title:r.title,tier:tier(r),machine:r.station,input:rate(r.i),output:rate(r.o),s:r.s}))
function rate(o){return bag(o)}
for(let r of rates)for(let b of [r.input,r.output])for(let k in b)b[k]=+(60*b[k]/r.s).toFixed(3)
const icons=fs.readFileSync(path.resolve(__dirname,'../../../tmp/OTFinish6/OTProfiles/dev5-thumbs.txt'),'utf8').trim().split(/\r?\n/).map(x=>x.split(' ')).map(([k,s])=>[k,Buffer.from(s,'base64')])
let pairs=[]
for(let [i,[a,x]] of icons.entries())for(let j=0;j<i;j++){let [b,y]=icons[j],d=0;for(let n=0;n<x.length;n++)d+=(x[n]-y[n])**2;pairs.push([+Math.sqrt(d/x.length).toFixed(2),a,b])}
pairs.sort((a,b)=>a[0]-b[0])
let summary={proof:p.success,phases:p.phases.map(x=>x.tier),jobs:jobs.length,multi:outputs.length,early:outputs.filter(x=>tier(x)<=1).length,earlyTotal:jobs.filter(x=>tier(x)<=1).length,products:new Set(co.map(x=>x.key)).size,icons:icons.length,pairs:pairs.length}
fs.writeFileSync(path.resolve(__dirname,'../Design/dev5-review.json'),JSON.stringify({summary,bills,co,rates,closest:pairs.slice(0,60)},null,2))
console.log(summary,bills,pairs.slice(0,12))
