// Offline contact audit for the authored solid primitives, in metres. A gap
// on even one world projection proves separation. Overlapping projections
// are candidates only, so this check can miss gaps in concave structures.
const path=require('path')
const assemble=require('./Rift/site.cjs')
const T=require(require.resolve('three',{paths:[__dirname,path.resolve(__dirname,'../../../tmp/BroodReference/motion-tools')]}))
const epsilon=Number(process.env.GAP||.004)
const minSize=Number(process.env.MIN||.18)
const axes=[[0,1,0],[1,0,0],[0,0,1]]
for(let i=0;i<16;i++){
 const a=i*Math.PI/16
 if(i%8)axes.push([Math.sin(a),0,Math.cos(a)])
 if(!(i%2)) for(let k of [-1,1])axes.push([Math.sin(a)*Math.SQRT1_2,k*Math.SQRT1_2,Math.cos(a)*Math.SQRT1_2])
}
// Reproduce Station.cpp's settled pose, excluding transient cargo. Flat
// ground below the landing deck gives every terrain jack the same stroke.
function pose(p,s){
 const {rig:r,index:i}=p.userData
 const m=p.matrixWorld.clone()
 const move=(x,y,z)=>m.multiply(new T.Matrix4().makeTranslation(x,y,z))
 const tilt=t=>m.multiply(new T.Matrix4().makeRotationX(t))
 const lift=s>=6?3.92:s===5?2.9:Math.max(0,s-2)*.56
 if(['Gantry','Lift','Bridge'].includes(r))m.premultiply(new T.Matrix4().makeRotationY(-48*Math.PI/180))
 if(['Slat','Apron','Dog'].includes(r))move(0,0,lift)
 if(r==='PitDoor'){
  if(i<16&&s>=4)move(i%8<4?-.54:.54,0,0)
  if(i>=16&&i<40&&s<4)move(0,0,-1.345*(12-(i-16)%12))
 }
 if(r==='Stay'){
  tilt(s<6?-1.3962634016:-Math.atan2(24.8,56.338))
  move(0,i%10*(s<6?.08:(Math.hypot(24.8,56.338)-9.5)/9),0)
 }
 if(r==='Toe'||r==='Shoe')move(0,-2,0)
 if(r==='Jack'||r==='Pile')m.scale(new T.Vector3(1,r==='Pile'?3.32:1.42,1))
 return m.multiply(p.matrixWorld.clone().invert())
}
function audit(s){
 const items=[],v=new T.Vector3(),tips=[],caps=[]
 for(const detail of [false,true]){
  const {root}=assemble(T,s,1,detail),moves=new Map()
  root.updateMatrixWorld(true)
  root.traverse(o=>{
   if(!o.isMesh)return
   let p=o
   while(p!==root&&!p.userData.rig)p=p.parent
   if(p.userData.rig==='Cassette'||(!s&&p.userData.rig==='Console'))return
   if(!moves.has(p))moves.set(p,pose(p,s))
   let m=new T.Matrix4().multiplyMatrices(moves.get(p),o.matrixWorld)
   // The large assembly can remain connected even with a missing return.
   // Check orange top rails independently, at both ends of every span.
   if(s===0&&!p.userData.rig&&o.geometry.type==='CylinderGeometry'&&o.name==='orange'){
    if(o.scale.x===.082&&o.scale.y===.146)caps.push(new T.Vector3().setFromMatrixPosition(m))
    if(o.scale.x===.058)for(const end of [-.5,.5])tips.push(new T.Vector3(0,end,0).applyMatrix4(m))
   }
   const attr=o.geometry.attributes.position
   let lo=Array(axes.length).fill(Infinity),hi=Array(axes.length).fill(-Infinity)
   let minR=Infinity,maxR=0
   for(let i=0;i<attr.count;i++){
    v.fromBufferAttribute(attr,i).applyMatrix4(m)
    const d2=v.x*v.x+v.z*v.z
    minR=Math.min(minR,d2)
    maxR=Math.max(maxR,d2)
    for(let k=0;k<axes.length;k++){
     const a=axes[k],q=v.x*a[0]+v.y*a[1]+v.z*a[2]
     if(q<lo[k])lo[k]=q
     if(q>hi[k])hi[k]=q
    }
   }
   // A centred annulus has no material in its bore. Use its innermost
   // polygon edge instead of just its enclosing convex hull.
   const e=m.elements,g=o.geometry.parameters
   if(o.geometry.type==='LatheGeometry'&&Math.abs(e[12])+Math.abs(e[14])+Math.abs(e[4])+Math.abs(e[6])<1e-7){
    minR=Math.sqrt(minR)*Math.cos(g.phiLength/(2*g.segments))
   }else{
    minR=0
    for(let k=0;k<axes.length;k++)if(!axes[k][1])minR=Math.max(minR,lo[k],-hi[k])
   }
   lo.push(minR);hi.push(Math.sqrt(maxR))
   const rig=(p.userData.rig||'Deck')+'#'+(p.userData.index||0)
   const id=rig+'/'+o.parent.name+'/'+o.name+'/'+o.geometry.type.replace('Geometry','')
   items.push({lo,hi,id,rig})
  })
 }
 const sorted=items.sort((a,b)=>a.lo[0]-b.lo[0])
 const parent=sorted.map((_,i)=>i)
 const find=i=>parent[i]===i?i:(parent[i]=find(parent[i]))
 for(let i=0;i<sorted.length;i++){
  const a=sorted[i]
  outer:for(let j=i+1;j<sorted.length;j++){
   const b=sorted[j]
   if(b.lo[0]-a.hi[0]>epsilon)break
   for(let k=1;k<a.lo.length;k++)if(a.lo[k]-b.hi[k]>epsilon||b.lo[k]-a.hi[k]>epsilon)continue outer
   const x=find(i),y=find(j)
   if(x!==y)parent[y]=x
  }
 }
 const groups=new Map()
 for(let i=0;i<sorted.length;i++){
  const root=find(i)
  if(!groups.has(root))groups.set(root,[])
  groups.get(root).push(sorted[i])
 }
 const loose=[...groups.values()].sort((a,b)=>b.length-a.length).slice(1).map(g=>{
  const min=[0,1,2].map(k=>Math.min(...g.map(a=>a.lo[k])))
  const max=[0,1,2].map(k=>Math.max(...g.map(a=>a.hi[k])))
  const span=max.map((x,k)=>x-min[k]),center=max.map((x,k)=>(x+min[k])/2)
  const size=Math.max(...span)
  const ids=[...new Set(g.map(a=>a.id))]
  return {size,center,span,max,ids,n:g.length}
 }).filter(x=>x.max[0]>.08&&x.size>=minSize).sort((a,b)=>b.size-a.size)
 console.log('Stage',s,sorted.length,'parts,',loose.length,'isolated groups above threshold')
 if(loose.length)process.exitCode=1
 if(s===0){
  const unseated=tips.filter(t=>!caps.some(p=>t.distanceTo(p)<.01))
  const open=tips.filter(t=>!tips.some(q=>t!==q&&t.distanceTo(q)<.01))
  // Two capped returns per staircase may terminate below the court.
  console.log('Rail ends:',tips.length,'unseated:',unseated.length,'return posts:',open.length)
  if(!tips.length||unseated.length||open.length!==4||open.some(p=>p.y>=0))process.exitCode=1
 }
 const seen=new Map(),fmt=x=>x.map(i=>i.toFixed(3)).join(',')
 for(const g of loose){
  const key=g.ids.map(i=>i.replace(/#\d+/,'' )).join()+'|'+g.center[0].toFixed(1)
  if(!seen.has(key))seen.set(key,{g,n:0})
  seen.get(key).n++
 }
 for(const {g,n} of seen.values())console.log(' ',n+'x',g.n,'parts',g.ids.slice(0,3).join(' '),'y,x,z',fmt(g.center),'size',fmt(g.span))
}
module.exports={pose}
if(require.main===module)for(const i of process.argv.length>2?process.argv.slice(2).map(Number):[0,1,2,3,4,5,6,7,8])audit(i)
