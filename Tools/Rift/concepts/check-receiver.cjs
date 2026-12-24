// Test the moving receiver using the same pivots and parts that are baked for Unreal.
const {engine,lib}=require('./studio3.cjs')
const T=require(lib),assert=require('node:assert/strict')
const model=engine.slice(engine.indexOf('function workshop('),engine.indexOf('function conduits('))
const {workshop,thrust,focusCells,release}=new Function(`
 const lerp=(a,b,t)=>a+(b-a)*t
 const ramp=(x,a,b)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)}
 let release=0
 ${model}
 return {workshop,thrust,focusCells,release:t=>release=t}
`)()
const paints=new Proxy({},{get:(_,name)=>new T.MeshBasicMaterial({name})})
const parts=workshop(T,paints),receiver=new T.Group()
const move=thrust({...parts,root:receiver}),focus=focusCells({...parts,root:receiver})
const iris=receiver.getObjectByName('Transfer iris')
const xyz=new T.Vector3(),mx=new T.Matrix4()
function check(object,local,fn){
 object.traverse(q=>{
  if(!q.isMesh)return
  const p=q.geometry.attributes.position
  mx.multiplyMatrices(local,q.matrixWorld)
  for(let i=0;i<p.count;i++)fn(xyz.fromBufferAttribute(p,i).applyMatrix4(mx),q)
 })
}
const inverse=new T.Matrix4()
const cells=Array.from({length:5},(_,i)=>receiver.getObjectByName('Focus '+(i+1)+' sphere seat'))
const knees=receiver.getObjectByName('Bearing course 0').getObjectByName('Index table').children
let closest,sector=Infinity,feed=Infinity,prior=-1,error=0
const raised=[]
const sleeves=receiver.getObjectsByProperty('name','Sleeve')
assert.equal(sleeves.length,4)
let minWall=Infinity,minHinge=Infinity,upper=0
const leaves=receiver.getObjectsByProperty('name','Knee pin')
const measureWall=(frame)=>{
 const wall=sleeves.map(o=>o.position.y)
 if(frame<.968){
  assert(Math.max(...wall)+.577<0,'Sleeve emerged before the last folding cheek cleared')
 }else{
  const maxTop=Math.max(...wall)+.577
  assert(maxTop>=upper-1e-5,'Sleeve dropped back into base')
  upper=maxTop
  for(let j=1;j<4;j++)assert(Math.abs(wall[j]-wall[j-1])<1.154,'Telescope lost overlap')
  const m=new T.Matrix4()
  for (const leaf of leaves) check(leaf,m,p=>{
   if(p.y>=.005&&p.y<=maxTop)minHinge=Math.min(minHinge,Math.hypot(p.x,p.z)-5.12)
  })
 }
}
for(let f=0;f<=1440;f++){
 const t=Math.min(5,f/240);release(Math.max(0,f/240-5))
 move(t);focus(t);receiver.updateMatrixWorld(true)
 if(t<=1)measureWall(t)
 const elevation=iris.parent.position.y
 assert(elevation+.00001>=prior,'The receiver reversed during a lift')
 prior=elevation
 if(f%240===0&&f<=1200){
  raised.push(cells.filter(c=>{
   const e=c.getObjectByName('Mercer Sphere').matrixWorld.elements
   return e[13]>.6 && Math.hypot(e[12],e[14])>5.65
  }).length)
 }
 for(const s of knees){
  const arm=s.getObjectByName('Upper hinge'),base=s.getObjectByName('Knee pin')
  xyz.set(0,arm.position.y,0).applyMatrix4(arm.matrixWorld)
  const b=base.matrixWorld.elements
  error=Math.max(error,Math.hypot(xyz.x-b[12],xyz.z-b[14],xyz.y+.462-elevation))
 }
 if(f<1200 && f%120!==0)continue
 for(const leaf of iris.children){
  if(!leaf.isGroup)continue
  inverse.copy(leaf.matrixWorld).invert()
  check(leaf,inverse,(p,q)=>{
   const pt=p.clone().applyMatrix4(leaf.matrixWorld)
   for(let j=0;j<4;j++){
    const sy=sleeves[j].matrixWorld.elements[13]
    if(Math.abs(pt.y-sy)<=.577)minWall=Math.min(minWall,(5.024+.025*j)*Math.cos(Math.PI/84)-Math.hypot(pt.x,pt.z))
   }
   const d=p.z*Math.sin(Math.PI/16)-Math.abs(p.x)*Math.cos(Math.PI/16)
   if(d<sector){sector=d;closest=[f,q.parent.name,q.name,...p.toArray()]}
  })
 }
}
check(receiver,new T.Matrix4(),p=>{if(p.y>.04)feed=Math.min(feed,Math.hypot(p.x,p.z))})
console.log({closest,sector,feed,raised,error,minHinge,minWall,upper})
assert(minHinge>0 && minWall>0,"Receiver telescope interferes with a hinge or the iris")
assert(error<.00001,'The lift lost contact with its knee joint')
assert(sector>=-1e-5,'A moving receiver leaf crossed its adjacent sector')
assert(feed>4.78,'The open receiver blocked the cooling module')
assert.deepEqual(raised,[0,1,2,3,4,5])
