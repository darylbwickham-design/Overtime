// Verify the binary actually sent to Unreal, including the native frame junctions.
const path=require('path'),fs=require('fs')
const file=path.resolve(__dirname,'../../../../../tmp/RiftQC/Lance/Content/Lance.bin')
const b=fs.readFileSync(file),u=new Uint32Array(b.buffer,b.byteOffset,b.length/4),f=new Float32Array(b.buffer,b.byteOffset,u.length)
const [,hz,slots,ng]=u
const header=u[0]===0x52494634?21:13
let i=header+60
const zones=[],radii=new Float32Array(slots),tops=new Float32Array(slots).fill(-1e10)
for(let j=0;j<ng;j++){
 const n=u[i++],tri=u[i++],zone=u[i++]
 for(let k=0;k<n;k++,i+=8){
  const id=f[i+6];zones[id]=zone
  radii[id]=Math.max(radii[id],Math.hypot(f[i],f[i+1],f[i+2]))
  tops[id]=Math.max(tops[id],f[i+2])
 }
 i+=tri
}
const effects=441
const keys=[]
for(let j=0;j<slots;j++){
 const n=u[i++]
 keys.push(f.subarray(i,i+n*14));i+=n*14
}
if(i!==u.length)throw Error('geometry payload')
const anchors=Array.from(u.subarray(4,13))
function sample(id,frame){
 const a=keys[id]
 let lo=0,hi=a.length/14
 while(lo+1<hi){const mid=(lo+hi)>>1;if(a[mid*14]<=frame)lo=mid;else hi=mid}
 const p=lo*14
 if(lo+1===a.length/14||Math.abs(a[p+13]-a[p+27])>400)return a.subarray(p+1,p+14)
 const t=(frame-a[p])/(a[p+14]-a[p])
 return a.slice(p+1,p+14).map((x,k)=>x+(a[p+15+k]-x)*t)
}
const ends=[0,22,44,66,96,126,166,206,252]
for(let j=1;j<=8;j++){
 const report=[]
 for(const seconds of [ends[j-1],ends[j-1]+4,ends[j]]){
  const jumps=[]
  for(let k=0;k<slots-effects;k++){
   const a=sample(k,seconds*hz),d=sample(k,Math.min(252*hz,seconds*hz+1))
   if(Math.max(a[12],d[12])>=99900)continue
   const mag=Math.hypot(a[3]-d[3],a[7]-d[7],a[11]-d[11])
   if(mag>5&&Math.max(a[11],d[11])+radii[k]>Math.min(a[12],d[12]))jumps.push([k,Math.round(mag)])
  }
  if(jumps.length)report.push([seconds,jumps.length,jumps.slice(0,3)])
 }
 const xyz=id=>{const a=sample(id,ends[j]*hz);return [a[3],a[7],a[11],a[12]].map(x=>Math.round(x/10)/10)}
 console.log('Phase',j,'seam changes over 5 cm',JSON.stringify(report),'lift',xyz(anchors[Math.max(j-4,0)]),'dock',xyz(anchors[8]))
}
const bad=[]
let worst=0
for(let id=0;id<keys.length-effects;id++){
 const a=keys[id]
 let angle=0
 for(let j=0;j+14<a.length;j+=14){
  if(Math.max(a[j+13],a[j+27])>=99900)continue
  const n=j+1
  for(let k=0;k<3;k++){
   const m=n+k
   const ll=Math.hypot(a[m],a[m+4],a[m+8])*Math.hypot(a[m+14],a[m+18],a[m+22])
   if(ll<.0001)continue
   angle=Math.max(angle,Math.acos(Math.max(-1,Math.min(1,(a[m]*a[m+14]+a[m+4]*a[m+18]+a[m+8]*a[m+22])/ll)))*180/Math.PI)
  }
 }
 if(angle>10)bad.push([id,Math.round(angle)])
 worst=Math.max(worst,angle)
}
console.log('Peak rotation per key',worst,'\nLargest',bad.sort((a,b)=>b[1]-a[1]).slice(0,10))

// Measure the exported assembly at rest. Exclude weld streaks and the beam.
if(header===21){
 const assert=require('node:assert/strict')
 const probes=Array.from(u.subarray(13,21))
 assert.equal(new Set(probes).size,8)
 const finished=probes.map(id=>sample(id,252*hz)).sort((a,b)=>a[11]-b[11])
 const angles=finished.map(m=>Math.atan2(m[3],m[7])*180/Math.PI)
 console.log('Spiral by elevation (degrees)',angles.map(x=>Math.round(x)))
 for(let i=1;i<angles.length;i++){
  const step=(angles[i]-angles[i-1]+360)%360
  assert(step>63&&step<90,'Check spacing around optical helix')
 }
 for(let k=1;k<=8;k++){
  const frame=ends[k]*hz
  const count=probes.filter(id=>{
   const m=sample(id,frame)
   return m[12]<99900 && m[11]>60 && Math.hypot(m[3],m[7])>565
  }).length
  console.log('Focuses mounted after phase',k,count)
  assert.equal(count,k)
 }
 const final=keys.map((_,id)=>sample(id,ends[8]*hz))
 let p=header+60,high=0
 for(let j=0;j<ng;j++){
  const n=u[p++],tri=u[p++]; p++
  for(let k=0;k<n;k++,p+=8){
   const id=f[p+6],m=final[id]
   if(id>=slots-effects || m[12]>=99900)continue
   high=Math.max(high,f[p]*m[8]+f[p+1]*m[9]+f[p+2]*m[10]+m[11])
  }
  p+=tri
 }
 console.log('Maximum height above deck (m)',high/100)
 assert(Math.abs(high/100-223.36)<.05,'Check deployed height including rail caps')
}
