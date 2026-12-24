// Check external arm and platform geometry against the eight sphere envelopes.
// Distances are cm in the baked Unreal coordinates. Ignore the spheres' own bearings.
const fs=require('fs'),path=require('path')
const T=require(require('./studio3.cjs').lib)
const run=fs.readFileSync(path.join(__dirname,'test-unreal.cjs'),'utf8').split('const ends=')[0]
eval(run+'\n('+audit.toString()+')()')
function audit(){
 const boxes=Array.from({length:slots},()=>new T.Box3()),faces=boxes.map(()=>[])
 const pt=new T.Vector3(),tri=new T.Triangle(),near=new T.Vector3()
 const targets=Array.from(u.subarray(13,21))
 let p=header+60
 for(let g=0;g<ng;g++){
  const n=u[p++],ni=u[p++],zone=u[p++],end=p+8*n
  // Zone 0 also contains the receiver as one batch, including its clamped optics.
  let external=zone===0
  for(let v=p;external&&v<end;v+=8)if(targets.includes(f[v+6]))external=false
  if(external){
   for(let v=p;v<end;v+=8)boxes[f[v+6]].expandByPoint(pt.fromArray(f,v))
   for(let x=end;x<end+ni;x+=3){
    const a=p+8*u[x]
    faces[f[a+6]].push(a,p+8*u[x+1],p+8*u[x+2])
   }
  }
  p=end+ni
 }
 const parts=boxes.map((box,id)=>({id,box,clusters:[]})).filter(a=>a.id<slots-effects&&!a.box.isEmpty())
 for(const {id,clusters} of parts){
  const geom=faces[id]
  for(let start=0;start<geom.length;start+=192){
   const end=Math.min(geom.length,start+192),b=new T.Box3()
   for(let j=start;j<end;j++)b.expandByPoint(pt.fromArray(f,geom[j]))
   clusters.push({b,start,end})
  }
 }
 const local=new T.Box3()
 const matrix=new T.Matrix4(),world=new T.Box3(),centres=targets.map(()=>new T.Vector3())
 const scanRadius=90,required=42,closest=targets.map(()=>scanRadius),at=targets.map(()=>null)
 for(let frame=0;frame<=252*hz;frame++){
  const live=[]
  for(const [i,id] of targets.entries()){
   const m=sample(id,frame)
   if(m[12]>m[11]||m[11]<50)continue
   centres[i].set(m[3],m[7],m[11])
   live.push(i)
  }
  for(const {id,box,clusters} of parts){
   const m=sample(id,frame)
   if(m[12]>99000)continue
   matrix.set(m[0],m[1],m[2],m[3],m[4],m[5],m[6],m[7],m[8],m[9],m[10],m[11],0,0,0,1)
   world.copy(box).applyMatrix4(matrix)
   for(const i of live){
    const center=centres[i]
    if(world.distanceToPoint(center)>=closest[i])continue
    const geom=faces[id]
    for(const {b,start,end} of clusters){
     if(local.copy(b).applyMatrix4(matrix).distanceToPoint(center)>=closest[i])continue
     for(let j=start;j<end;j+=3){
      tri.a.fromArray(f,geom[j]).applyMatrix4(matrix)
      tri.b.fromArray(f,geom[j+1]).applyMatrix4(matrix)
      tri.c.fromArray(f,geom[j+2]).applyMatrix4(matrix)
      const distance=tri.closestPointToPoint(center,near).distanceTo(center)
      if(distance<closest[i]&&near.z>=m[12]){
       closest[i]=distance
       at[i]={id,time:frame/hz}
      }
     }
    }
   }
  }
 }
 console.log('External hardware clearance (cm, capped at 48)',closest.map(x=>(x-required).toFixed(2)),at)
 if(closest.some(x=>x<required))throw Error('Check sphere against external hardware')
}
