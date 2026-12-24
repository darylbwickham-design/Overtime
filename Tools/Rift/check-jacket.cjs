// Sample the production workshop and sphere meshes directly, without a renderer.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {engine,lib}=require('./concepts/studio3.cjs')
const T=require(lib),root=new T.Group()
const source=name=>fs.readFileSync(path.join(__dirname,'concepts',name+'.js'),'utf8')
const lerp=(a,b,t)=>a+(b-a)*t
const ramp=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const start=engine.indexOf('function workshop(')
const end=engine.indexOf('ramp,lerp}}',start)+'ramp,lerp}}'.length
assert(start>0&&end>start)
const kit=new Function('T','ramp','lerp',engine.slice(start,end)+';return workshop(T,{})')(T,ramp,lerp)
const run=new Function('ctx',source('jacket')+';return jacket(ctx)')({...kit,root})
const optic=new Function('ctx',source('cells')+';return focusCells(ctx)')({...kit,root})
const rows=root.getObjectByName('Thermal jacket').children
const joints=[],meshes=[],seams=[]
root.traverse(o=>{
 if(o.name==='Pivot carriage')joints.push(o)
 if(o.isMesh)meshes.push(o)
 if(o.userData.weld)seams.push(o.userData.weld)
})
assert.equal(rows.length,6)
assert.equal(joints.length,6)
assert(seams.every(w=>w.start>=6&&w.end<=7&&w.end>w.start))
const v=new T.Vector3(),target=new T.Vector3()
let maxFeed=0,maxRadius=0,bore=Infinity,separation=Infinity,error=0,highest=-Infinity
for(let i=0;i<=180;i++){
 const phase=6+i/180
 run(phase);optic(phase);root.updateMatrixWorld(true)
 for(let j=1;j<rows.length;j++)if(rows[j].position.y<0)
  separation=Math.min(separation,rows[j-1].position.y-rows[j].position.y-52)
 for(const frame of joints){
  const knee=frame.getObjectByName('Toggle pivot'),end=knee.getObjectByName('Moving elbow')
  v.set(0,end.position.y,0).applyMatrix4(end.matrixWorld)
  target.set(0,knee.position.y,0).applyMatrix4(frame.getObjectByName('Tank hinge').matrixWorld)
  error=Math.max(error,v.distanceTo(target))
 }
 for(const mesh of meshes){
  const points=mesh.geometry.attributes.position
  for(let j=0;j<points.count;j++){
   v.fromBufferAttribute(points,j).applyMatrix4(mesh.matrixWorld)
   const r=Math.sqrt(v.x*v.x+v.z*v.z)
   if(v.y<96-1e-6)maxFeed=Math.max(maxFeed,r)
   if(i===180)bore=Math.min(bore,r)
   highest=Math.max(highest,v.y)
   maxRadius=Math.max(maxRadius,r)
  }
 }
}
root.getObjectByName('Jacket sphere seat').getWorldPosition(v)
const azimuth=Math.atan2(v.x,v.z)*180/Math.PI
console.log({maxFeed,bore,maxRadius,highest,separation,error,azimuth,welds:seams.length})
assert(maxFeed<4.834&&bore>4.84&&separation>.8&&error<1e-7)
assert(Math.abs(highest-148)<1e-6&&Math.abs(azimuth-169.5)<.001)
