'use strict';
// Read back the actual integer keyframes compiled into the module. The tests
// fail if the authoring curves are valid but a runtime track or filter is stale.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {buildings,recipes,redirects,motionAliases}=require('./catalog.cjs'),rigs=require('../Design/rigs.json');
const {tracks}=require('./Art/tracks.cjs'),{N,cut0,cut1,ratio,bed}=require('./Art/machining.cjs');
const {raw}=require('./Art/finish.cjs'),dir=path.resolve(__dirname,'../Source/Highwater/Private');
const keys=fs.readFileSync(path.join(dir,'WorksTracks.inl'),'utf8');
const rows=fs.readFileSync(path.join(dir,'WorksMotion.inl'),'utf8');
const numbers=Array.from(keys.matchAll(/\{([-\d,]+)\}/g),m=>m[1].split(',').map(Number));
const summary={version:'6.0.0',machines:[],gear:{},fluids:{}};
const table=tracks(rigs),steps=new Map();
const alias=new Map(motionAliases.map(r=>[r.id,r]));
assert.equal(alias.size,motionAliases.length,'Conflicting operation aliases');
const jobsFor=b=>[
 ...recipes.filter(r=>r.machine===b.n).map(r=>({id:'HWMake'+r.id,key:r.id})),
 ...redirects.filter(r=>r.to===b.id).map(r=>({id:r.id}))
].map(r=>({...r,key:alias.get(r.id)?.motion||r.key}));
const selects=(job,p)=>!p.recipes?.length||p.recipes.includes(job.key);
const compiled=new Map();
for(const line of rows.split(/\r?\n/)){
 if(!line.startsWith('{'))continue;
 const match=line.match(/^\{TEXT\("(\w+)"\),\s*TEXT\("(\w+)"\),\s*FVector\([^)]*\),\s*(\d+),\s*(\d+),\s*(\d+),.*,\s*(true|false),\s*TEXT\("([^"]*)"\)\},/);
 assert(match,'Unrecognised compiled motion row '+line);
 const [,machine,name,mode,offset,length,hardware,filter]=match;
 assert(!compiled.has(name),'Duplicate motion component '+name);
 assert(!filter||/^\|(?:\w+\|)+$/.test(filter),name+' malformed recipe gate');
 compiled.set(name,{machine,mode:+mode,offset:+offset,length:+length,hardware:hardware==='true',filter:filter.split('|').filter(Boolean).sort()});
}
const visited=new Set(),animated=new Set();
let n=0;
for(const b of buildings){
 const list=rigs[b.id],a=jobsFor(b);
 assert(list?.length,b.id+' missing motion rig');
 const work=list.filter(p=>p.mode===40);
 const row={machine:b.id,parts:list.length,work:work.length,recipes:a.length,stock:a.filter(r=>r.id.startsWith('Recipe_')).length};
 if(b.ports[0]>0)assert(a.length,b.id+' no assigned jobs');
 for(const p of list){
  const t=table[p.name],po=compiled.get(p.name);
  assert(po,p.name);
  // Match whole class names as the game does. A substring check can miss a
  // stale or extra filter, especially on recipes that share one tool fixture.
  const filter=p.recipes?.length?a.filter(r=>selects(r,p)).map(r=>r.id).sort():[];
  if(p.recipes?.length)assert(filter.length,p.name+' no compatible jobs');
  assert.deepEqual(po,{machine:b.id,mode:p.mode,offset:n,length:t.frames.length,hardware:!!p.hardware,filter},p.name+' runtime mapping');
  compiled.delete(p.name);
  if(t.frames.some(f=>f.slice(0,10).some((v,j)=>Math.abs(v-t.frames[0][j])>16)))animated.add(p);
  for(const q of t.frames)assert.deepEqual(numbers[n++],q.map(v=>v||0),p.name);
  if(!t.frames.length)continue;
  steps.set(p,phase=>{
   const u=p.mode===40?phase:((t.beat||t.period)*phase/t.period)%1;
   const v=u*(t.frames.length-Number(p.mode===40)),j=Math.floor(v),lo=t.frames[j],hi=t.frames[(j+1)%t.frames.length];
   let k=v-j;
   if(p.mode===40&&Math.min(...lo.slice(7,10),...hi.slice(7,10))<=8)k=0;
   const sign=lo.slice(3,7).reduce((s,q,i)=>s+q*hi[3+i],0)<0?-1:1;
   const a=lo.map((q,i)=>(q*(1-k)+k*hi[i]*(i>=3&&i<=6?sign:1))/(i<3?32:i<7?32767:4096));
   const norm=Math.hypot(...a.slice(3,7));
   for(let i=3;i<=6;i++)a[i]/=norm;
   return a;
  })
 }
 for(const r of a){
  assert(!visited.has(r.id),r.id+' multiple machine assignments');
  visited.add(r.id);
  if(alias.has(r.id))assert.equal(alias.get(r.id).to,b.id,r.id+' alias routed to wrong machine');
  const active=work.filter(p=>selects(r,p));
  // Steam and condensate stay in opaque pressure vessels. Test each working
  // assembly here. Exposing surrogate solid pieces would misstate the job.
  if(r.id==='HWMakeExpandSteam'){
   assert.equal(b.id,'SteamTurbine');
   for(const label of ['Expansion rotor','Alternator fan','Throttle','Admission piston 0','Admission piston 1','Admission piston 2','Steam pressure'])
    assert(active.some(p=>p.label===label&&animated.has(p)&&table[p.name].frames.every(k=>k.slice(7,10).every(s=>s>8))),label);
   continue;
  }
  assert(active.some(p=>!p.hardware),r.id+' no material');
  if(work.some(p=>p.recipes?.length))assert(active.some(p=>p.recipes?.length),r.id+' only default material');
  assert(active.some(p=>!p.hardware&&animated.has(p)),r.id+' only stationary material');
  for(const p of active)assert(table[p.name].frames.some(k=>k.slice(7,10).every(s=>s>8)),r.id+' '+p.label+' never visible');
 }
 summary.machines.push(row)
}
assert.equal(n,numbers.length);
assert.equal(compiled.size,0,'Unrecognized compiled components');
assert.equal(visited.size,recipes.length+redirects.length,'Missing runtime jobs');
for(const id of alias.keys())assert(visited.has(id),id+' obsolete motion alias');
const pose=(id,label,t)=>steps.get(rigs[id].find(r=>r.label===label))(t);
const visible=s=>Math.min(...s.slice(7,10))>.002;
const gap=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.slice(3,7).reduce((s,q,i)=>s+q*b[i+3],0))));
const machine='Toolbench',get=(label,t)=>pose(machine,label,t);
const slugs=rigs[machine].filter(p=>p.label.startsWith('Rim stock'));
assert.equal(slugs.length,N);
// Each area between teeth needs a sheet of outward-facing triangles.
 // A closed top alone looks correct in a two-sided preview. Inspect the
 // actual wall at the working radius, including Unreal's triangle order.
const {cross,sub,dot}=require('./Art/mesh.cjs');
let outer=0;
for(const p of [...slugs,rigs[machine].find(r=>r.label==='Form cutter')]){
 const m=JSON.parse(fs.readFileSync(path.join(raw,'SM_'+p.name+'.json'),'utf8'));
 const points=m.v.map(q=>[q[0],q[1],q[2]]);
 let sides=0;
 for(const tri of m.tri){
  const [a,b,c]=tri.map(k=>points[k]);
  if(![a,b,c].every(v=>Math.abs(Math.hypot(v[0],v[1])-20.5*ratio)<.002))continue;
  if(Math.max(a[2],b[2],c[2])-Math.min(a[2],b[2],c[2])<8)continue;
  const rad=[a[0],a[1],0];
  assert(dot(cross(sub(b,a),sub(c,a)),rad)<0&&tri.every(k=>dot(m.n[k],rad)>0),p.label+' inside-out rim');
  ++sides;
 }
 assert.equal(sides,8,p.label+' incomplete rim');outer+=sides;
}
let prior=N,change=[],alignment=0,contact=0,clamp=0;
for(let i=0;i<=4800;i++){
 const t=i/4800,g=get('Six-spoke gear casting',t),cut=get('Form cutter',t);
 assert(visible(g)&&g[7]===1&&g[8]===1&&g[9]===1,'Gear stock lost or flattened');
 const amount=slugs.filter(p=>visible(steps.get(p)(t))).length;
 if(amount!==prior){
  assert.equal(prior-amount,1,'multiple slots removed');
  const d=258+cut[2]-(bed+ratio*1.35);
  assert(d<.55,'Gap opened away from cutter '+d);
  const j=N-prior,angle=Math.atan2(2*g[5]*g[6],1-2*g[5]*g[5]);
  const error=ratio*20.5*Math.abs(Math.sin(angle-j*Math.PI*2/N));
  assert(error<.1,'Cutter missed slot '+j);
  alignment=Math.max(alignment,error);
  change.push(+t.toFixed(5));prior=amount
 }
 if(t>cut0&&t<cut1){
  assert.deepEqual(g.slice(0,3),[0,0,0]);
  clamp=Math.max(clamp,gap(g,get('Feed quill',t))*20);
  for(const p of slugs){
   const s=steps.get(p)(t);
   if(s[9]>.01&&s[9]<.999){
    contact=Math.max(contact,Math.abs(bed+ratio*(1.35+s[9]*6.85)-258-cut[2]));
   }
  }
 }
}
assert.equal(change.length,16);
assert(clamp<.1&&contact<1.5,JSON.stringify({clamp,contact}));
summary.gear={outsideWallTriangles:outer,slotCutProgress:change,maxGapAxisErrorCm:alignment,maxArborErrorCm:clamp,maxToolContactErrorCm:contact};
let maxPitchDeviation=0;
for(let i=0;i<=1200;i++){
 const t=.229+(.777-.229)*i/1200;
 const a=get('Continuous winding 18',t),b=get('Continuous winding 4',t);
 assert(visible(a)&&visible(b));
 assert(gap(a,b)<1e-5&&gap(a,get('Winding mandrel',t))<1e-5);
 const theta=2*Math.atan2(a[5],a[6]),dz=get('Winding die',t)[2];
 const residual=dz+theta*4.15/(2*Math.PI);
 maxPitchDeviation=Math.max(maxPitchDeviation,Math.abs(residual-4.15*Math.round(residual/4.15)))
}
assert(maxPitchDeviation<.05,'Wire slipped against die');
summary.winding={turns:4,maxPitchDeviationCm:maxPitchDeviation};
const {px,py,reach,tank,dock}=require('./Art/mixer32.cjs');
for(const id of ['Mixer','Washdeck']){
 const jobs=jobsFor(buildings.find(b=>b.id===id));
 const baths=rigs[id].filter(p=>p.label.endsWith(' bath'));
 for(const r of jobs)assert.equal(baths.filter(b=>selects(r,b)).length,1,r.id);
 // Orthogonal projection of every static overhead triangle onto a 4 cm grid.
 // Count accessible lines of sight to the actual basin. Moving equipment
 // can reduce exposure further.
 const shell=JSON.parse(fs.readFileSync(path.join(raw,'SM_'+id+'.json')));
 const mask=new Set(),x0=id==='Mixer'?tank:0,r=id==='Mixer'?325:717;
 const z=id==='Mixer'?759:481;
 for(const tri of shell.tri){
  const q=tri.map(k=>shell.v[k]);
  if(q.some(c=>c[2]<z))continue;
  const [a,b,c]=q,x=q.map(v=>v[0]),y=q.map(v=>v[1]);
  const side=(p,q,i,j)=>(i-p[0])*(q[1]-p[1])-(j-p[1])*(q[0]-p[0]);
  if(Math.abs(side(a,b,...c))<1e-5)continue;
  for(let i=4*Math.ceil(Math.min(...x)/4);i<=Math.max(...x);i+=4)for(let j=4*Math.ceil(Math.min(...y)/4);j<=Math.max(...y);j+=4){
   const s=side(a,b,i,j),t=side(b,c,i,j),u=side(c,a,i,j);
   if((s>=0&&t>=0&&u>=0)||(s<=0&&t<=0&&u<=0))mask.add(i*10000+j)
  }
 }
 let area=0,window=0;
 for(let i=-900;i<=900;i+=4)for(let j=-800;j<=800;j+=4)if((i-x0)**2+j*j<r*r){
  area++;if(!mask.has(i*10000+j))window++
 }
 summary.fluids[id]={recipes:jobs.length,uncoveredPercent:+(window/area*100).toFixed(2)};
 assert(window>area*.015&&window<.29*area,id+' basin exposure '+window/area)
}
let armError=0,liftClearance=Infinity,seated=0,screenError=0,spray=0,gantryError=0,driveError=0;
for(let i=0;i<=2400;i++){
 const t=i/2400,m=k=>pose('Mixer',k,t),w=k=>pose('Washdeck',k,t);
 const h=m('Metering head'),a=m('Dosing arm');
 const x=px+reach*(1-2*h[5]*h[5]),y=py+reach*2*h[5]*h[6];
 const dx=Math.min(Math.hypot(x-tank,y),Math.hypot(x-dock,y));
 const tip=583.5+h[2];
 armError=Math.max(armError,reach*gap(h,a));
 if(dx>1)liftClearance=Math.min(liftClearance,tip-625);
 if(t>.463&&t<.571){assert(Math.hypot(x-tank,y)<.08&&tip<=584);seated++}
 assert(Math.abs(m('Sight indicator')[2]-120*m('Jacket level')[9])<.04);
 const screen=w('Drain screen');
 for(const d of [-1,1]){
  const drive=w('Throw wheel '+d);
  screenError=Math.max(screenError,Math.hypot(screen[0]-8*(1-2*drive[4]*drive[4]),screen[2]+16*drive[4]*drive[6]));
  const g=pose('Gantry','Track wheel '+d,t);
  gantryError=Math.max(gantryError,Math.abs(g[0]-pose('Gantry','Crosshead',t)[0]));
  const angle=2*Math.atan2(g[4],g[6]);
  driveError=Math.max(driveError,Math.abs(Math.sin((angle-g[0]/45)*.5)*90));
 }
 for(const j of ['First wash','Final rinse']){
  const jet=w(j);
  if(jet[9]>.998){
   const z=114-126*jet[9]-screen[2]-.128*screen[0];
   assert(z<0,j+' misses tilted screen');spray+=5
  }
 }
}
assert(armError<.1&&liftClearance>40&&seated>200);
assert(screenError<.12&&spray>5000,JSON.stringify({screenError,spray}));
assert(gantryError<.3&&driveError<.25,JSON.stringify({gantryError,driveError}));
Object.assign(summary.fluids.Mixer,{armErrorCm:armError,clearanceCm:liftClearance,chargeSamples:seated});
Object.assign(summary.fluids.Washdeck,{crankErrorCm:screenError,jetImpacts:spray});
summary.gantry={crossheadErrorCm:gantryError,wheelSlipCm:driveError,treadRadiusCm:45,railTopCm:1416,axleHeightCm:1461};
const paper=require('./Art/paper32.cjs');
const draw=fs.readFileSync(path.join(dir,'WorksWeb.inl'),'utf8').split('\n').slice(1).filter(Boolean).map(x=>parseInt(x));
assert.equal(draw.length,1001);
draw.forEach((a,i)=>assert.equal(a,Math.round(paper.feed(i/1000)*32)));
for(const f of ['roll','alloy','paper','station'])require('./'+f+'-check.cjs')({pose,rigs,visible,summary});
let err=0;
for(let j=0;j<3;j++)for(let i=0;i<=1200;i++){
 const u=i/1200,f=pose('Still','Float '+(j+1),u),r=pose('Still',['Charge receiver','Condensate level','Light fraction'][j],u);
 err=Math.max(err,Math.abs(547+f[2]-370-350*r[9]))
}
assert(err<.25,'Sight glass tracking '+err);
summary.fluids.Still={maxFloatErrorCm:err};
summary.keys=n;
summary.stockRecipes=summary.machines.reduce((q,r)=>q+r.stock,0);
summary.customRecipes=visited.size-summary.stockRecipes;
summary.totalRecipes=visited.size;
summary.motionAliases=alias.size;
summary.movingComponents=animated.size;
console.log(JSON.stringify({...summary,machines:summary.machines.length},null,1));
fs.writeFileSync(path.resolve(__dirname,'../Design/operation-check.json'),JSON.stringify(summary,null,2)+'\n')
