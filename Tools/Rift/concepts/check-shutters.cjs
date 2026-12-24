// node mods/OvertimeDev/Tools/Rift/concepts/check-shutters.cjs [--fps=30] [--all]
// Sample the five receiver strokes in metres (+Y up). A crossing of the
// conservative clearance envelope is a review point, not proof of collision.
// Exit 1 on any intrusion greater than half a millimetre. Matrices are
// local-to-world, printed as rows, with translation in the right-hand column.
'use strict'
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib')
const base=path.resolve(__dirname,'../../../../../tmp/RiftQC')
const T=require(path.resolve(base,'../BroodReference/motion-tools/node_modules/three'))
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8')
const cache=f=>fs.readFileSync(path.resolve(base,'concepts',f))
const stage=read('stage.js')
const fps=Number(process.argv.find(s=>s.startsWith('--fps='))?.slice(6)||30)
if(!Number.isInteger(fps)||fps<1||fps>240)throw Error('Expected integer --fps=1 to 240')
const all=process.argv.includes('--all')
const floor=.005,limit=.0005
const cell=(x,z)=>256*x+z
function boxRange(box,visit){
 for(let x=Math.floor(box.min.x);x<=box.max.x;x++)
  for(let z=Math.floor(box.min.z);z<=box.max.z;z++)if(visit(cell(x,z)))return true
 return false
}

// Verify envelope warnings against the open deck itself. Check the edges
// of both triangles, retaining the first non-coplanar hit per band/frame.
const ray=new T.Ray(),hit=new T.Vector3()
function crosses(A,B){
 for(let j=0;j<3;j++){
  ray.origin.copy(A[j])
  const len=ray.direction.subVectors(A[(j+1)%3],A[j]).lengthSq()
  if(!len)continue
  ray.direction.normalize()
  if(ray.intersectTriangle(B[0],B[1],B[2],false,hit)&&hit.distanceToSquared(A[j])<=len+1e-11)return true
 }
 return false
}
function touch(p,band){
 const index=p.g.index?.array,tri=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
 const box=new T.Box3()
 for(let i=0;i<(index?index.length:p.pts.length/3);i+=3){
  for(let j=0;j<3;j++)tri[j].fromArray(p.pts,3*(index?index[i+j]:i+j))
  box.setFromPoints(tri)
  if(box.min.y>band.hi||box.max.y<band.lo)continue
  if(boxRange(box,key=>{
   const batch=band.grid.get(key)
   if(batch)for(const q of batch)if(q.box.intersectsBox(box)&&
    (crosses(q.tri,tri)||crosses(tri,q.tri)))return true
   return false
  }))return true
 }
 return false
}

function build(src){
 const studio=read('studio3.cjs')
 const builder=studio.slice(studio.indexOf('const cut='),studio.indexOf('const engine='))
 const kit=new Function('site',builder+'\nreturn kit')(read('../site.cjs'))
 const tween=stage.slice(stage.indexOf('const clamp='),stage.indexOf('const names='))
 const palette=JSON.parse(cache('variants.json')).palette
 const mats=Object.fromEntries(palette.map(name=>[name,new T.MeshBasicMaterial({name})]))
 const root=new T.Group()
 const run=new Function('T','mats','root',tween+'\n'+kit+'\nlet release=0;\n'+src+'\n'+read('cells.js')+
   '\nconst ctx={...workshop(T,mats),root}, lift=thrust(ctx), optics=focusCells(ctx);'+
   'return t=>{lift(t);optics(t)}')(T,mats,root)
 for(let i=1;i<=5;i++){
  const seat=root.getObjectByName('Focus '+i+' sphere seat')
  if(!seat?.getObjectByName('Mercer Sphere'))throw Error('Missing mounted focus cell '+i)
 }
 return {root,run}
}

// Derive the fully retracted deck envelope from the source tracks. Each
// family contributes a separate cylindrical clearance over its actual
// height, including the nearest point along triangle edges, not just corners.
function deck(){
 const metadata=JSON.parse(cache('metadata.json'))
 const reaches=read('machine.js').match(/const reach\s*=\s*(\(\{Seal:[^\n]+?\}\)\[k\])\s*\*\s*s/)
 if(!reaches)throw Error('Recheck open deck reach in machine.js')
 const openReach=new Function('k','track','return '+reaches[1]+'||0')
 const unpack=name=>{
  const buf=z.gunzipSync(cache(name+'.bin'))
  return buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)
 }
 const decode=new Function(stage.slice(stage.indexOf('function decode'),stage.indexOf('const T=await loadThree'))+';return decode')()
 const shapes=decode(unpack('native')),raw=new Float32Array(unpack('clips'))
 const bands=new Map()
 for(let k=0;k<metadata.lengths[0];){
  const mesh=raw[k++],name=metadata.kinds[raw[k++]],id=raw[k++],n=raw[k++],a=k
  k+=n*13
  if(!raw[a+1]||!['Deck','Well','Cover','Slat','Apron','Dog','Seal'].includes(name))continue
  const m=new T.Matrix4().compose(new T.Vector3().fromArray(raw,a+2),
    new T.Quaternion().fromArray(raw,a+5),new T.Vector3().fromArray(raw,a+9))
  const b=m.elements,yaw=name==='Dog'?Math.atan2(b[12],b[14]):Math.atan2(b[8],b[10])
  const reach=openReach(name,{id})
  b[12]+=Math.sin(yaw)*reach;b[14]+=Math.cos(yaw)*reach
  const tag=name==='Seal'?name+Math.floor(id/16):name
  const band=bands.get(tag)||{tag,lo:Infinity,hi:-Infinity,r:Infinity,grid:new Map()}
  bands.set(tag,band)
  const {indices,p}=shapes[mesh],vertices=[]
  for(let i=0;i<p.length;i+=3)vertices.push(new T.Vector3().fromArray(p,i).applyMatrix4(m))
  for(let i=0;i<indices.length;i+=3){
   const tri=[]
   for(let j=0;j<3;j++){
    const u=vertices[indices[i+j]],v=vertices[indices[i+(j+1)%3]]
    if(u.y>=floor)tri.push(u)
    if((u.y<floor)!==(v.y<floor))tri.push(u.clone().lerp(v,(floor-u.y)/(v.y-u.y)))
   }
   let close=false
   for(let j=0;j<tri.length;j++){
    const u=tri[j],v=tri[(j+1)%tri.length],dx=v.x-u.x,dz=v.z-u.z
    const t=Math.min(1,Math.max(0,-(u.x*dx+u.z*dz)/(dx*dx+dz*dz||1)))
    const r=Math.hypot(u.x+dx*t,u.z+dz*t)
    if(r>10)continue
    close=true
    band.lo=Math.min(band.lo,u.y,v.y);band.hi=Math.max(band.hi,u.y,v.y)
    band.r=Math.min(band.r,r)
   }
   if(close)for(let j=2;j<tri.length;j++){
    const triangle=[tri[0],tri[j-1],tri[j]],box=new T.Box3().setFromPoints(triangle)
    const item={tri:triangle,box}
    boxRange(box,key=>{
     if(!band.grid.has(key))band.grid.set(key,[])
     band.grid.get(key).push(item)
    })
   }
  }
 }
 return [...bands.values()].filter(b=>Number.isFinite(b.r))
}

// The outermost point of a triangle clipped by a horizontal slab is
// either a vertex or an edge crossing of the lower or upper plane.
function check(src){
 const {root,run}=build(src),bands=deck(),stats=new Map()
 run(0);root.updateMatrixWorld(true)
 const top=Math.max(...bands.map(b=>b.hi))
 console.log('Deck envelopes [height] radius in m:',bands.map(b=>
   b.tag+' ['+b.lo.toFixed(3)+','+b.hi.toFixed(3)+'] '+b.r.toFixed(3)).join('  '))
 const edges=new Map()
 const parts=[]
 const rings=Array.from({length:5},(_,course)=>({course,name:'Bearing course '+course}))
 rings.push({course:0,name:'Crown carriage'})
 for(const {course,name} of rings){
  const ring=root.getObjectByName(name)
  if(!ring)throw Error('Missing '+name)
  ring.traverse(o=>{
   if(!o.isMesh)return
   const path=[],g=o.geometry
   let bay=null,bank=null,collar=null
   for(let j=o;j!==ring;j=j.parent){
    path.unshift(j.name)
    if(j.name==='Locking collar')collar=j
    if(j.name==='Panel'&&['Index table','Governor','Azimuth race','Crown carriage','Sleeve','Transfer iris'].includes(j.parent.name)){
     bay=j;bank=j.parent
    }
   }
   const family=bank?.children.filter(j=>j.name==='Panel')
   const index=family?.indexOf(bay)
   const moving=['Cheek hinge','Optical track','Coupling tooth','Induction vane','Induction carriage','Jack stage','Knee pin',
    'Relay hinge','Relay slides','Shell trunnion','Bus carrier','Vane hinge','Brake shoe','Locking collar']
    .find(name=>path.includes(name))
   const key=moving||bank?.name
   const axis=collar||bank
   const offset=bay&&!collar?Math.atan2(bay.matrix.elements[8],bay.matrix.elements[10]):0
   const half=bay?Math.PI/family.length:0
   if(!g.boundingSphere)g.computeBoundingSphere()
   if(!edges.has(g)){
    const rows=[],idx=g.index?.array,seen=new Set(),count=g.attributes.position.count
    for(let i=0;i<(idx?idx.length:count);i+=3)for(let j=0;j<3;j++){
     const a=idx?idx[i+j]:i+j,b=idx?idx[i+(j+1)%3]:i+(j+1)%3
     const token=Math.min(a,b)*count+Math.max(a,b)
     if(!seen.has(token)){rows.push(a*3,b*3);seen.add(token)}
    }
    edges.set(g,rows)
   }
   parts.push({o,axis,course,index,key,offset,path:path.join('/'),g,edge:edges.get(g),
    C:Math.cos(half),S:Math.sin(half),pts:new Float64Array(3*g.attributes.position.count)})
  })
 }
 for(const key of ['Cheek hinge','Optical track']){
  const rows=parts.filter(p=>p.key===key)
  if(!rows.length||rows.some(p=>!p.axis))throw Error('Incomplete bay coverage: '+key)
  console.log(key+' meshes in bay and deck checks:',rows.length)
 }
 const prev=[0,22,44,66,96,126],v=new T.Vector3()
 let time=0,phase=0
 function record(name,d,p,x,y,z,boundary){
  let r=stats.get(name)
  if(!r){r={name,d:-Infinity,events:[]};stats.set(name,r)}
  if(d>r.d){
   r.d=d
   r.best={time,phase,path:p.path,bay:p.index,world:[x,y,z],boundary,
    matrix:p.o.matrixWorld.clone().transpose().toArray()}
  }
  if(d<=limit)return
  let hit=r.events.at(-1)
  if(!hit||time-hit.to>1.01/fps){
   hit={from:time,to:time};r.events.push(hit)
  }
  hit.to=time
 }
 for(let level=1;level<=5;level++){
  const duration=prev[level]-prev[level-1]-4
  for(let frame=0;frame<=duration*fps;frame++){
   time=prev[level-1]+4+frame/fps
   phase=level-1+frame/(duration*fps)
   run(phase);root.updateMatrixWorld(true)
   meshes: for(const p of parts){
    if(p.course>=level)continue
    for(let a=p.o;a;a=a.parent)if(!a.visible)continue meshes
    const {g,o,axis,pts,edge,C,S}=p,m=o.matrixWorld
    const ball=g.boundingSphere,cy=v.copy(ball.center).applyMatrix4(m).y
    const radius=ball.radius*m.getMaxScaleOnAxis()
    if(cy+radius<floor)continue
    const nearDeck=cy-radius<=top
    if(!nearDeck&&!axis)continue
    // Test in the current carrier's meridian plane. This follows the
    // index wheel and the synchronized coupling instead of fixed world yaw.
    const e=axis?.matrixWorld.elements
    const yaw=axis?Math.atan2(e[8],e[10])+p.offset:0,cs=Math.cos(yaw),sn=Math.sin(yaw)
    let worst=-Infinity,cx=0,cy0=0,cz=0,wSide=0,lo=Infinity,hi=-Infinity
    const attr=g.attributes.position
    for(let k=0;k<attr.count;k++){
     v.fromBufferAttribute(attr,k).applyMatrix4(m)
     const i=k*3
     pts[i]=v.x;pts[i+1]=v.y;pts[i+2]=v.z
     if(nearDeck){lo=Math.min(lo,v.y);hi=Math.max(hi,v.y)}
     if(axis && v.y>=floor){
      const x=v.x*cs-v.z*sn,z=v.x*sn+v.z*cs
      const d=Math.abs(x)*C-z*S
      if(d>worst){worst=d;cx=v.x;cy0=v.y;cz=v.z;wSide=Math.sign(x)}
     }
    }
    if(axis&&lo<floor&&hi>floor)for(let i=0;i<edge.length;i+=2){
     const a=edge[i],b=edge[i+1],ay=pts[a+1],by=pts[b+1]
     if((ay-floor)*(by-floor)>=0)continue
     const t=(floor-ay)/(by-ay),X=pts[a]+t*(pts[b]-pts[a]),Z=pts[a+2]+t*(pts[b+2]-pts[a+2])
     const x=X*cs-Z*sn,d=Math.abs(x)*C-(X*sn+Z*cs)*S
     if(d>worst){worst=d;cx=X;cy0=floor;cz=Z;wSide=Math.sign(x)}
    }
    if(worst>-Infinity)record('Bay C'+(p.course+1)+' '+p.key,worst,p,cx,cy0,cz,wSide<0?'left':'right')
    if(!nearDeck||hi<floor||lo>top)continue
    for(const band of bands){
     if(hi<band.lo||lo>band.hi)continue
     let R=-1,X=0,Y=0,Z=0
     for(let i=0;i<pts.length;i+=3){
      if(pts[i+1]<band.lo||pts[i+1]>band.hi)continue
      const d=pts[i]*pts[i]+pts[i+2]*pts[i+2]
      if(d>R){R=d;X=pts[i];Y=pts[i+1];Z=pts[i+2]}
     }
     if(lo<band.lo||hi>band.hi)for(let i=0;i<edge.length;i+=2){
      const a=edge[i],b=edge[i+1],ay=pts[a+1],by=pts[b+1]
      for(let j=0;j<2;j++){
       const y=j?band.hi:band.lo
       if((ay-y)*(by-y)>=0)continue
       const t=(y-ay)/(by-ay)
       const x=pts[a]+t*(pts[b]-pts[a]),z=pts[a+2]+t*(pts[b+2]-pts[a+2])
       if(x*x+z*z>R){R=x*x+z*z;X=x;Y=y;Z=z}
      }
     }
     if(R>=0)record('Deck C'+(p.course+1),Math.sqrt(R)-band.r,p,X,Y,Z,band.tag)
     if(R>(band.r+limit)**2&&band.last!==time&&touch(p,band)){
      band.last=time
      record('Hit C'+(p.course+1)+' '+band.tag,Math.sqrt(R)-band.r,p,hit.x,hit.y,hit.z,band.tag)
     }
    }
   }
  }
 }
 let risks=0
 const fmt=x=>Number(x.toFixed(6))
 for(const r of [...stats.values()].sort((a,b)=>a.name.localeCompare(b.name))){
  const b=r.best,bad=r.d>limit
  if(bad)risks++
  console.log(r.name.startsWith('Hit')?'CONTACT':bad?'RISK':'clear',r.name,'clearance',(-1000*r.d).toFixed(2)+'mm',b.boundary,
   'at',b.time.toFixed(3)+'s',b.bay===undefined?'':'panel '+b.bay,
   r.events.map(e=>e.from.toFixed(3)+'-'+e.to.toFixed(3)+'s').join(', '))
  if(bad||all){
   console.log('  phase',fmt(b.phase),b.path,'point',b.world.map(fmt).join(', '))
   for(let j=0;j<4;j++)console.log(' ',b.matrix.slice(4*j,4*j+4).map(fmt).join('  '))
  }
 }
 console.log(fps+' fps, '+(106*fps+5)+' stroke samples, '+risks+' risk groups')
 return risks?1:0
}
if(require.main===module)process.exitCode=check(read('thrust.js'))
module.exports=check
