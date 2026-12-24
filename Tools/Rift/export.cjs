// Write the animation pivots and the rigid geometry from the same scene.
const path=require('path'),fs=require('fs'),crypto=require('crypto'),build=require('./site.cjs')
const mod=path.resolve(__dirname,'../..'),workspace=path.resolve(mod,'../..')
const T=require(require.resolve('three',{paths:[__dirname,path.join(workspace,'tmp/BroodReference/motion-tools')]}))
const detail=process.argv.includes('--detail')
const work=path.join(workspace,detail?'tmp/OTDetails/OTRift':'tmp/OTRift'),out=path.join(work,'Raw')
fs.mkdirSync(out,{recursive:true})
const names=new Map(),lines=[],spec=[],stats=[]
const clean=x=>Number(x.toFixed(5))
for(let level=0;level<9;level++){
 const {root,mats}=build(T,level,1,detail)
 root.updateMatrixWorld(true)
 const batches=new Map()
 let tri=0
 root.traverse(o=>{
  if(!o.isMesh)return
  let pivot=o
  while(pivot!==root&&!pivot.userData.rig)pivot=pivot.parent
  if(!batches.has(pivot))batches.set(pivot,{v:[],n:[],uv:[],tri:[]})
  const b=batches.get(pivot),base=b.v.length,g=o.geometry
  const M=new T.Matrix4().copy(pivot.matrixWorld).invert().multiply(o.matrixWorld),N=new T.Matrix3().getNormalMatrix(M)
  const idx=Object.keys(mats).indexOf(o.material.name)
  if(idx<0)throw Error(o.material.name)
  let v=new T.Vector3,n=new T.Vector3()
  for(let i=0;i<g.attributes.position.count;i++){
   v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(M)
   n.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(N)
   b.v.push([v.z,v.x,v.y].map(t=>clean(t*100)))
   b.n.push([n.z,n.x,n.y].map(clean))
   let u=g.attributes.uv.getX(i),w=g.attributes.uv.getY(i)
   b.uv.push([clean((idx+.5+.3*Math.tanh(u))/16),clean(idx===14?Math.hypot(v.x,v.z)/9.48:w*.17+.25)])
  }
  for(let i=0;i<(g.index?g.index.count:g.attributes.position.count);i+=3){
   let t=[0,2,1].map(j=>base+(g.index?g.index.getX(i+j):i+j))
   const [a,c,d]=t.map(j=>new T.Vector3(...b.v[j]))
   if(c.sub(a).cross(d.sub(a)).lengthSq()<1e-10)continue
   b.tri.push(t);tri++
  }
 })
 let mirrors=0
 for(let [pivot,b] of batches){
  let type=pivot.userData.rig||'Deck',id=pivot.userData.index||0
  const data=JSON.stringify(b),hash=crypto.createHash('sha1').update(data).digest('hex')
  if(!names.has(hash)){
   let name='SM_R10_'+type+'_'+hash.slice(0,9)
   names.set(hash,name)
   fs.writeFileSync(path.join(out,name+'.json'),data)
  }
  let p=new T.Vector3,q=new T.Quaternion,z=new T.Vector3
  pivot.matrixWorld.decompose(p,q,z)
  if(type==='Mirror'){mirrors++;if(Math.abs(z.x-1)>1e-5)throw Error('Reflector scale')}
  let coords=[p.z*100,p.x*100,p.y*100,q.z,q.x,q.y,q.w,z.z,z.x,z.y].map(clean)
  if(!coords.every(Number.isFinite))throw Error(type)
  if(pivot.userData.stroke)coords.push(clean(pivot.userData.stroke*100))
  // A second locking ring captures the heels of every link. Both races
  // use the same machined mesh, with independent placement and timing.
  if(type==='Race')lines.push('{'+level+', ERiftRig::Race, '+(10+id)+', TEXT("'+names.get(hash)+'"), 0, 0, '+[0,0,500,700,1000,1600][id]+', 0, 0, 0, 1, 1, 1, 1},')
  lines.push('{'+level+', ERiftRig::'+type+', '+id+', TEXT("'+names.get(hash)+'"), '+coords.join(', ')+'},')
 }
 if(!detail&&mirrors!==level)throw Error('Sphere mismatch')
 stats.push([level,tri,batches.size,mirrors,clean(new T.Box3().setFromObject(root,true).max.y)])
 if(!level)fs.writeFileSync(path.join(work,'palette.json'),JSON.stringify(Object.entries(mats).map(([k,m])=>[k,...m.color.toArray(),m.metalness,m.roughness])))
}
fs.writeFileSync(path.join(work,'meshes.json'),JSON.stringify([...names.values()]))
fs.writeFileSync(path.join(mod,'Source/Highwater/Private/'+(detail?'RiftSkin':'RiftParts')+'.inl'),lines.join('\n')+'\n')
fs.writeFileSync(path.join(work,'stats.json'),JSON.stringify(stats))
console.log(names.size,'unique meshes',stats)
