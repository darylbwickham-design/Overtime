// From the workspace root:
//   node mods/OvertimeDev/Tools/Rift/concepts/check-poses.cjs
// Use --save only on the approved version, before changing the motion.
// Existing baselines are never overwritten. A nonzero exit means at least
// one visible endpoint sample changed. This does not test intermediate poses.
'use strict'
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib')
const base=path.resolve(__dirname,'../../../../../tmp/RiftQC')
const target=path.join(base,'thrust-endpoints.v1.bin.gz')
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8')
const T=require(path.resolve(base,'../BroodReference/motion-tools/node_modules/three'))
const palette=JSON.parse(fs.readFileSync(path.join(base,'concepts/variants.json'))).palette
const mats=Object.fromEntries(palette.map(name=>[name,new T.MeshBasicMaterial({name})]))

// Use the same kit and ramp as the exporter, without invoking the exporter,
// loading the surrounding machinery, or submitting anything to the GPU.
function build(src){
 const studio=read('studio3.cjs'),stage=read('stage.js')
 const builder=studio.slice(studio.indexOf('const cut='),studio.indexOf('const engine='))
 const kit=new Function('site',builder+'\nreturn kit')(read('../site.cjs'))
 const tween=stage.slice(stage.indexOf('const clamp='),stage.indexOf('const names='))
 const root=new T.Group()
 const run=new Function('T','mats','root',tween+'\n'+kit+'\nlet release=0;\n'+src+
   '\nreturn thrust({...workshop(T,mats),root})')(T,mats,root)
 return {root,run}
}

// Sample surfaces in world space. The nearest triangle on each camera ray
// wins, so hidden rails and changes of parent or pivot do not affect results.
// Seven views include the top of the iris and every side of the cylinder.
const angles=[[0,.18],[60,.21],[120,.14],[180,.22],[240,.12],[300,.19],[22,Math.PI/2]]
const heights=[0,5,7,10,16,34],times=[0,22,44,66,96,126]
const ppm=20,W=400
function sample(root,level,az,tilt){
 const h=heights[level],H=2*Math.ceil((h/2*Math.cos(tilt)+10*Math.sin(tilt)+3)*ppm)
 const N=W*H,Z=new Float64Array(N).fill(-Infinity),pixels=new Uint32Array(N)
 const ca=Math.cos(az*Math.PI/180),sa=Math.sin(az*Math.PI/180),ct=Math.cos(tilt),st=Math.sin(tilt)
 const v=new T.Vector3()
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const mat=palette.indexOf(o.material.name)+1
  if(!mat)throw Error('Unknown material '+o.material.name)
  const geo=o.geometry,attr=geo.attributes.position,idx=geo.index?.array
  let clip=.005
  for(let p=o;p;p=p.parent)if(p.userData.floor!==undefined)clip=p.userData.floor
  if(!geo.boundingSphere)geo.computeBoundingSphere()
  const ball=geo.boundingSphere,m=o.matrixWorld
  if(v.copy(ball.center).applyMatrix4(m).y+m.getMaxScaleOnAxis()*ball.radius<clip)return
  const P=new Float64Array(3*attr.count)
  for(let i=0;i<attr.count;i++){
   v.fromBufferAttribute(attr,i).applyMatrix4(m)
   const a=sa*v.x+ca*v.z,b=v.y-h/2
   P[i*3]=(ca*v.x-sa*v.z)*ppm+W/2-.5
   P[i*3+1]=(ct*b-st*a)*ppm+H/2-.5
   P[i*3+2]=ct*a+st*b
   if(!Number.isFinite(P[i*3+2]))throw Error('Invalid geometry at '+o.parent.name)
  }
  const sign=m.determinant()<0?-1:1
  for(let i=0;i<(idx?idx.length:attr.count);i+=3){
   const a=3*(idx?idx[i]:i),b=3*(idx?idx[i+1]:i+1),c=3*(idx?idx[i+2]:i+2)
   const X=P[a],Y=P[a+1],bx=P[b]-X,by=P[b+1]-Y,cx=P[c]-X,cy=P[c+1]-Y
   const det=bx*cy-by*cx
   if(det*sign<=1e-12)continue
   const x0=Math.max(0,Math.ceil(Math.min(X,P[b],P[c]))),x1=Math.min(W-1,Math.floor(Math.max(X,P[b],P[c])))
   const y0=Math.max(0,Math.ceil(Math.min(Y,P[b+1],P[c+1]))),y1=Math.min(H-1,Math.floor(Math.max(Y,P[b+1],P[c+1])))
   for(let y=y0;y<=y1;y++){
    const baseY=h/2+(y+.5-H/2)*ct/ppm
    for(let x=x0;x<=x1;x++){
     const u=((x-X)*cy-(y-Y)*cx)/det,w=(bx*(y-Y)-by*(x-X))/det
     if(u<0||w<0||u+w>1)continue
     const depth=P[a+2]+u*(P[b+2]-P[a+2])+w*(P[c+2]-P[a+2]),k=y*W+x
     if(depth<=Z[k]+1e-9||baseY+st*depth<clip)continue
     Z[k]=depth
     pixels[k]=(Math.round(depth*1000)+32768)*256+mat
    }
   }
  }
 })
 return pixels
}

function check(src,save=false){
 const {root,run}=build(src)
 const previous=save?null:z.gunzipSync(fs.readFileSync(target))
 let cursor=0,changed=false
 const blocks=[]
 for(let stage=1;stage<=5;stage++){
  run(stage)
  root.updateMatrixWorld(true)
  let union=0,outline=0,repaint=0,moved=0,peak=0,diffs=0
  for(const [az,tilt] of angles){
   const now=sample(root,stage,az,tilt)
   const old=save?now:new Uint32Array(previous.buffer,previous.byteOffset+cursor,now.length)
   cursor+=now.byteLength
   if(save)blocks.push(Buffer.from(now.buffer))
   for(let i=0;i<now.length;i++){
    const a=old[i],b=now[i]
    if(!a&&!b)continue
    union++
    if(a===b)continue
    diffs++
    if(!a||!b){outline++;continue}
    if((a&255)!==(b&255))repaint++
    const mm=Math.abs((a>>>8)-(b>>>8))
    if(mm){moved++;peak=Math.max(peak,mm)}
   }
  }
  if(!union)throw Error('No visible samples for stage '+stage)
  changed ||= diffs>0
  console.log('Stage',stage,'at',times[stage]+'s',save?'captured':diffs?'CHANGED':'matches',
   diffs+'/'+union,'different,',outline,'silhouette,',repaint,'paint,',moved,'depth, max',peak+'mm')
 }
 if(save){
  fs.writeFileSync(target,z.gzipSync(Buffer.concat(blocks)),{flag:'wx'})
  console.log('Saved',target)
 }else if(previous.length!==cursor)throw Error('Unexpected baseline size')
 return changed?1:0
}
if(require.main===module)process.exitCode=check(read('thrust.js'),process.argv.includes('--save'))
module.exports=check
