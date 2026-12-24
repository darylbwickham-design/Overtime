const {root,cache,read,dump,output}=require('./bake.cjs')
const fs=require('fs'),path=require('path'),z=require('zlib')
const T=require(path.join(root,'tmp/BroodReference/motion-tools/node_modules/three'))
const palette=JSON.parse(read(path.join(root,'tmp/OTRift/palette.json'))).map(x=>x[0]).concat(['teal','red','mineral'])
const mat=Object.fromEntries(palette.map(name=>[name,new T.MeshStandardMaterial({name})]))
const PI=Math.PI
// Keep exactly the same shape, beam, pipe and bevel conventions as the production tool.
const site=read(path.join(__dirname,'../site.cjs'))
const helpers=new Function('T','mats',site.slice(site.indexOf(' const {Group'),site.indexOf(' root.name='))+site.slice(site.indexOf(' const get='),site.indexOf(' function round('))+'return {T,box,cyl,ball,pipe,beam,hoop,part,group,PI}')(T,mat)
const {box,cyl,ball,hoop,part,group}=helpers
const seats=[34,65,96,127.5,159,191,223,256],radius=[10.304,9.2,10.092,11.484,11.745,13.05,16.24].map(v=>v*1.09)
const {kinds,lengths}=JSON.parse(read(path.join(cache,'metadata.json')))
const raw=z.gunzipSync(fs.readFileSync(path.join(cache,'clips.bin'))),f=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
const refs=new Set()
for(let k=0;k<f.length;k+=4+13*f[k+3]){
 let kind=kinds[f[k+1]]
 if(['Knuckle','Gimbal','Breech','Shield','Spine','Mirror','Hatch'].includes(kind))refs.add(kind+'/'+f[k+2])
}
const manifest={seats,radius,palette,designs:[]}
for(let variant=0;variant<3;variant++){
 const design=['vault','tidal','vector'][variant], make=require('./'+design+'.cjs')
 const keys={},all=[]
 let total=0
 function store(key,node){
  if(!node.children.length)return
  const M=new T.Matrix3,V=new T.Vector3
  node.updateMatrixWorld(true)
  const xyz=[],normal=[],idx=[],m=[0,0,0]
  node.traverse(o=>{
   if(!o.isMesh)return
   const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,base=xyz.length/3,b=g.index
   M.getNormalMatrix(o.matrixWorld)
   const col=palette.indexOf(o.material.name)
   if(col<0)throw Error('Unknown paint '+o.material.name)
   for(let l=0;l<p.count;l++){
    V.fromBufferAttribute(p,l).applyMatrix4(o.matrixWorld)
    xyz.push(V.x,V.y,V.z)
    m[0]=Math.max(m[0],Math.abs(V.x));m[1]=Math.max(m[1],Math.abs(V.y));m[2]=Math.max(m[2],Math.abs(V.z))
    V.fromBufferAttribute(n,l).applyNormalMatrix(M)
    normal.push(Math.round(127*V.x),Math.round(127*V.y),Math.round(127*V.z),col)
   }
   const neg=o.matrixWorld.determinant()<0
   for(let a=0;a<(b?b.count:p.count);a+=3){
    const i=b?b.array[a]:a,j=b?b.array[a+1]:a+1,k=b?b.array[a+2]:a+2
    idx.push(base+i,base+(neg?k:j),base+(neg?j:k))
   }
  })
  if(!idx.length)return
  if(!m.every(Number.isFinite))throw Error('bad shape '+key)
  keys[key]=Object.keys(keys).length
  const v=Int16Array.from(xyz,(val,k)=>Math.round(32767*val/(m[k%3]||1)))
  all.push(Buffer.from(new Float32Array([xyz.length/3,idx.length,...m.map(x=>x/32767)]).buffer),Buffer.from(Uint32Array.from(idx).buffer),Buffer.from(Int8Array.from(normal).buffer),Buffer.from(v.buffer))
  if(v.byteLength%4)all.push(Buffer.alloc(2))
  total+=idx.length/3
 }
 for(let i=0;i<7;i++)for(let j=0;j<16;j++){
  let body=new T.Group,left=new T.Group,right=new T.Group
  const h=seats[i+1]-seats[i],r=radius[i]
  make({...helpers,i,j,h,r,body,left,right})
  for(let k=0;k<3;k++){
   const y=[.99,h*.485,h-1.13][k]
   // Barrel-height hinges on the armoured spines.
   for(const sign of [-1,1]){
    cyl(body,'gun',sign*.428,y,-.32,.101,.71,10)
    cyl(body,'nickel',sign*.428,y,-.32,.075,.93,10)
    for(const s of [-1,1])cyl(body,'orange',sign*.428,y+s*.32,-.32,.113,.09,10)
   }
  }
  for(const [a,o] of [body,left,right].entries())store([i,j,a].join('/'),o)
 }
 for(const key of refs){
  const [kind,index]=key.split('/'),id=Number(index),body=new T.Group()
  if(kind==='Hatch'){
   if(id<10)require('./service.cjs')({...helpers,variant,id,body})
  }else if(kind==='Mirror'){
   // Concept proxy in the game's 39 cm pickup envelope.
   const sphere=group(body,'Focusing cell',0,0,.506)
   ball(sphere,'mineral',0,0,0,.375)
   for(const s of [-1,0,1])hoop(sphere,'nickel',0,s*.164,0,s?.338:.376,.016,36).rotation.z=.63
  }else{
   let file=path.join(__dirname,['Knuckle','Gimbal'].includes(kind)?'emitter.cjs':'receiver.cjs')
   if(fs.existsSync(file))require(file)({...helpers,variant,kind,id,body})
  }
  store(key,body)
 }
 const data=z.gzipSync(output(all),{level:6})
 dump(design+'.bin',data)
 manifest.designs.push(keys)
 console.log(design,Object.keys(keys).length,total,data.length)
}
dump('variants.json',JSON.stringify(manifest))
