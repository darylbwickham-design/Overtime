'use strict';
const {cam,timing}=require('./motion.cjs');
const q=[32,32,32,32767,32767,32767,32767,4096,4096,4096,4096];
function tracks(rigs){
 const all={};
 for(const [id,parts] of Object.entries(rigs)){
  for(const p of parts){
   const {period,sample}=cam(id,p);
   // Forty-eight samples/sec, higher for short clips. Both players interpolate subframes.
   const count=[2,4].includes(p.mode)?0:Math.max(64,Math.ceil(period*(id==='Toolbench'?144:id==='Cylindermill'&&p.mode===40?256:['Shaker','Rollstand','Alloypot','Mixer'].includes(id)?120:48)));
   if(!isFinite(count)||!(period>0)||!timing[id])throw Error('Invalid timeline '+p.name);
   const frames=Array.from({length:count+Number(p.mode===40)},(_,i)=>sample(i/count).map((v,j)=>{
    const value=Math.round(v*q[j]);
    if(!(Math.abs(value)<=32767))throw Error(p.name+' track overflow '+i+' '+j+': '+v);
    return value
   }));
   const {locked,beats}=require('./work.cjs');
   all[p.name]={period,frames,timing:timing[id],beat:locked(id,p)?beats[id]:0}
  }
 }
 return all
}
module.exports={tracks};
