'use strict';
// Exercise the real quantized motion. The only independently authored
// references below are the known hinge positions, ram lengths and casting bed.
const assert=require('node:assert/strict');
const {add,mul,sub,len,cross}=require('./Art/mesh.cjs');
module.exports=({pose,rigs,visible,summary})=>{
 const parts=rigs.Alloypot;
 const get=(label,t)=>pose('Alloypot',label,t);
 const p=label=>parts.find(r=>r.label===label).pivot;
 const move=(q,v)=>{
  const n=q.slice(3,6),w=v.map((a,i)=>a*q[7+i]);
  return add(q.slice(0,3),add(w,mul(cross(n,add(cross(n,w),mul(w,q[6]))),2)))
 };
 const at=(label,t,v=[0,0,0])=>add(p(label),move(get(label,t),v));
 const distance=(a,b)=>len(sub(a,b));
 let rodError=0,axisError=0,seal=9999,lipError=0,transferError=0,number=0,dual=0,wet=0;
 const materials=parts.filter(r=>r.label.startsWith('Die casting '));
 assert.equal(new Set(materials.flatMap(r=>r.recipes)).size,6);
 for(let i=0;i<=1800;i++){
  const t=i/1800;
  let feeding=0;
  for(const s of [-1,1]){
   const n=s<0?'Primary ':'Secondary ';
   const ladle=get(n+'ladle',t);
   assert(visible(ladle));
   assert.equal(distance(at(n+'ladle',t),p(n+'ladle')),0);
   for(const d of [-1,1]){
    const a=n+'ram barrel '+d,b=n+'ram rod '+d;
    const eye=at(n+'ladle',t,[179*d,292,-146]);
    const rod=at(b,t),v=distance(eye,rod);
    rodError=Math.max(rodError,v);
    const free=distance(rod,p(a));
    axisError=Math.max(axisError,distance(rod,at(a,t,[0,0,free])));
    seal=Math.min(seal,215+254-free,free-254);
    number++
   }
   const tap=get(n+'tap',t),run=get(n+'run',t);
   if(visible(tap)&&tap[8]>.999&&visible(run)&&run[7]>.01){
    const bottom=at(n+'tap',t,[0,-32,-154]),pool=at(n+'run',t,[0,0,13]);
    assert(bottom[2]<=pool[2]+.2&&pool[2]-bottom[2]<2.5,n+'ribbon missed runner');
    assert(Math.abs(bottom[1]-pool[1])<.12&&Math.abs(bottom[0]-pool[0])<4);
    assert(distance(at(n+'tap',t),at(n+'ladle',t))<.5,n+'pour separated from nose');
    ++wet
   }
   const gate=get(n+'gate',t);
   if(visible(gate)&&gate[8]>.999&&visible(run)){
    const end=at(n+'run',t,[-s*Math.hypot(202,38),0,0]);
    const nozzle=at(n+'gate',t);
    lipError=Math.max(lipError,distance(end,nozzle));
    const reference=s<0?0:38*require('./Art/motion.cjs').stroke(.330,.284,.630,.23);
    const lower=at(n+'gate',t,[0,0,-122+reference]);
    const crest=at('Die bath',t,[0,0,38]);
    assert(lower[2]<=crest[2]+.2&&crest[2]-lower[2]<2.5,n+'missed receiver '+JSON.stringify({lower,crest,t}));
    assert(Math.abs(crest[1]-lower[1])<.12);
    feeding++
   }
  }
  if(feeding===2)dual++;
  const head=at('Transfer head',t,[10,0,0]);
  if(t>.77&&t<.986)for(const m of materials){
   const edge=at(m.label,t,[-74,0,0]);
   assert(visible(get(m.label,t)));
   transferError=Math.max(transferError,Math.hypot(head[0]-edge[0],head[1]-edge[1]));
   assert(Math.abs(edge[2]-474)<.1,'casting lifted off exit bed');
  }
 }
 assert(rodError<.2&&axisError<.3&&seal>10&&lipError<1.5&&transferError<.1,JSON.stringify({rodError,axisError,seal,lipError,transferError}));
 assert(wet>740&&dual>175,'Insufficient time connected to both streams');
 summary.alloy={ladles:2,castings:materials.length,ramSamples:number,maxRodErrorCm:rodError,maxAxisErrorCm:axisError,minEngagementCm:seal,impactSamples:wet,simultaneousGateSamples:dual,maxRunnerErrorCm:lipError,maxPushErrorCm:transferError}
};
