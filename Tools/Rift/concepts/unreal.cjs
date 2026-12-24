// Bake the one articulated design into compact GPU rigid-body tracks.
// Each row keeps its original pivot. No topology switches or morph targets.
const path=require('path'),fs=require('fs')
const {engine,payload,lib,cache,root}=require('./studio3.cjs')
const T=require(lib),z=require('zlib')
const dir=path.join(root,'tmp/RiftQC/Lance/Content')
fs.mkdirSync(dir,{recursive:true})
const source=engine.slice(0,engine.indexOf('const icons='))
 .replace('const T=await loadThree()','')
 .replace(/const renderer=new T.WebGLRenderer.*\n/,'const renderer={extensions:{has:()=>false}}\n')
 .replace(/const \$=id=>.*/, 'const $=id=>({})')
 .replace(/async function inflate\(id\)\{[\s\S]*?\n\}/,'')
 .replace('const NUM_ROWS=24','const NUM_ROWS=32')
const inflate=id=>{const b=z.gunzipSync(payload[id]);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const variants={palette:JSON.parse(fs.readFileSync(path.join(cache,'variants.json'))).palette}
async function bake(){
 const durations=[0,22,22,22,30,30,40,40,46]
 await data()
 const out=fs.openSync(path.join(dir,'Lance.pending'),'w')
 const send=a=>fs.writeSync(out,Buffer.from(a.buffer,a.byteOffset,a.byteLength))
 const u32=(...v)=>send(Uint32Array.from(v))
 const chunks=[]
 function emit(g,slot,zone=0){
  const {position:p,normal:n,shade:c,slot:s}=g.attributes
  const m=p.count,vs=new Float32Array(m*8)
  for(let k=0;k<m;k++){
   const a=8*k
   vs[a]=p.getX(k)*100;vs[a+1]=p.getZ(k)*100;vs[a+2]=p.getY(k)*100
   vs[a+3]=n.getX(k);vs[a+4]=n.getZ(k);vs[a+5]=n.getY(k)
   vs[a+6]=slot??s.getX(k);vs[a+7]=c.getX(k)%20
   // The archived deck lettering was authored with the opposite front axis.
   if(vs[a+7]===12&&Math.abs(vs[a])<120&&vs[a+2]>350&&vs[a+2]<440&&Math.abs(Math.abs(vs[a+1]-2091.7)-425)<10){
    vs[a]*=-1;vs[a+3]*=-1
   }
  }
  const ix=Uint32Array.from(g.index.array)
  for(let j=0;j<ix.length;j+=3){
   const q=8*ix[j]
   if(vs[q+7]===12&&Math.abs(vs[q])<120&&vs[q+2]>350&&vs[q+2]<440&&Math.abs(Math.abs(vs[q+1]-2091.7)-425)<10)
    [ix[j+1],ix[j+2]]=[ix[j+2],ix[j+1]]
  }
  chunks.push({vs,ix,zone})
 }
 const native=new Map()
 for(const arr of frames)for(const t of arr){
  const id=t.kind+t.id+'/'+t.mesh
  if(!native.has(id)){
   const slot=native.size;native.set(id,slot)
   emit(batch(nativeShapes[t.mesh],[slot]).geometry,slot)
  }
  t.dest=native.get(id)
 }
 if(native.size>1024)throw Error('native slot overflow')
 for(const model of [hardware,crew,systems,...machines]){
  for(const g of model.geos)if(g)emit(g.geometry,null,model.id?model.id+4:0)
 }
 const gearRows=Array.from({length:5},(_,j)=>{
  const pinion=systems.root.getObjectByName('Lift 1 / '+j).getObjectByName('Driven pinion')
  return systems.parts.find(t=>t.p===pinion).k
 })
 const sparkSlot=offset,sparkTotal=440
 const streak=new T.CylinderGeometry(.005,.023,1,6)
 streak.setAttribute('shade',new T.BufferAttribute(new Uint8Array(streak.attributes.position.count).fill(13),1))
 const arc=new T.SphereGeometry(.061,8,6)
 arc.setAttribute('shade',new T.BufferAttribute(new Uint8Array(arc.attributes.position.count).fill(12),1))
 for(let i=0;i<sparkTotal;i++)emit(i%10===0?arc:streak,offset++)
 const beamSlot=offset++,tube=new T.CylinderGeometry(.84,.84,1000,36)
 tube.setAttribute('shade',new T.BufferAttribute(new Uint8Array(tube.attributes.position.count).fill(12),1))
 emit(tube,beamSlot)
 if(offset>8192)throw Error('too many slots')
 const fps=30
 const sockets=machines.flatMap(m=>m.parts.filter(t=>t.p.name==='Mercer Sphere').map(t=>t.k))
 if(sockets.length!==8)throw Error('Missing optical anchors '+sockets.length)
 u32(0x52494634,fps,offset,chunks.length,...gearRows,...Array.from({length:4},(_,i)=>[...native.entries()].find(([key])=>key.startsWith('Socket'+i+'/'))[1]),...sockets)
 for(const c of greys)send(Float32Array.of(c.r,c.g,c.b))
 for(const {vs,ix,zone} of chunks){
  u32(vs.length/8,ix.length,zone)
  send(vs);send(Uint32Array.from(ix))
 }
 const showers=new Uint32Array(9)
 const rows=Array.from({length:offset},()=>[])
 const prev=new Float32Array(16*offset).fill(NaN),fout=new Float32Array(16*offset)
 const active=new Uint8Array(offset)
 const a=new T.Vector3(),b=new T.Vector3(),yaxis=new T.Vector3(0,1,0),transform=new T.Matrix4(),rot=new T.Quaternion(),vscale=new T.Vector3()
 let maxPinError=0,checks=0
 for(let frame=0;frame<=252*fps;frame++){
  let seconds=frame/fps,k=1
  while(k<8&&seconds>durations[k])seconds-=durations[k++]
  const start=seconds<=4
  pose(start?k-1:k,start?seconds/4:(seconds-4)/(durations[k]-4),start,0)
  design()
  if(frame%15===0)for(let i=0;i<4;i++){
   const pt=name=>new T.Vector3().fromArray(rigPoint(name)),end=pt('Socket'+i)
   const axis=end.clone().sub(pt('Brace'+3*i)).normalize()
   maxPinError=Math.max(maxPinError,pt('Brace'+(3*i+2)).addScaledVector(axis,9.045).distanceTo(end));checks++
  }
  active.fill(0)
  const record=(src,dst)=>{
   const x=src*16,d=dst*16;r=matrices[x+12]
   if(r>800)return
   active[dst]=1
   for(let i=0;i<3;i++){
    const p=x+[0,8,4][i],j=d+4*i
    fout[j]=matrices[p];fout[j+1]=matrices[p+2];fout[j+2]=matrices[p+1];fout[j+3]=matrices[p+3]*100
   }
   fout[d+12]=r*100
  }
  let r
  for(const track of frames[current])record(track.slot,track.dest)
  for(const mod of [hardware,crew,systems,...machines])if(mod.geos.some(g=>g?.visible))for(const p of mod.parts)record(p.k,p.k)
  showers[k]=Math.max(showers[k],particles)
  for(let i=0;i<sparkTotal&&i<particles;i++){
   a.fromArray(sparkPts,i*6);b.fromArray(sparkPts,i*6+3).sub(a)
   const size=phaseNow<4?.751:phaseNow<5?1.251:phaseNow<7?2.22:2.98
   vscale.set(size,i%10===0?size:Math.max(.022,b.length()),size)
   a.addScaledVector(b,.5)
   transform.compose(a,rot.setFromUnitVectors(yaxis,b.normalize()),vscale)
   write(sparkSlot+i,transform.elements,.01);record(sparkSlot+i,sparkSlot+i)
  }
  if(beamGlow.visible){
   const opticY=discharge.position.y
   transform.makeScale(beamGlow.scale.x,1,beamGlow.scale.x).setPosition(0,opticY+tube.parameters.height*.5,0)
   write(beamSlot,transform.elements,opticY);record(beamSlot,beamSlot)
  }
  for(let i=0;i<offset;i++){
   const j=i*16
   if(!active[i])fout[j+12]=100000
   if(fout[j+12]===100000&&prev[j+12]===100000)continue
   let same=true
   for(let l=0;l<13;l++)if(fout[j+l]!==prev[j+l]){same=false;break}
   if(same)continue
   const row=rows[i]
   if(row.length&&row[row.length-14]<frame-1)row.push(frame-1,...prev.subarray(j,j+13))
   row.push(frame,...fout.subarray(j,j+13))
   prev.set(fout.subarray(j,j+13),j)
  }
  if(frame%900===0)console.log('Baked',frame/fps,'s')
 }
 for(let i=0;i<rows.length;i++){
  const row=rows[i]
  if(!row.every(Number.isFinite))throw Error('Bad transform '+i)
  u32(row.length/14);send(Float32Array.from(row))
 }
 fs.closeSync(out)
 if(maxPinError>.008)throw Error('Docking tolerance exceeded')
 fs.renameSync(path.join(dir,'Lance.pending'),path.join(dir,'Lance.bin'))
 console.log({showers,slots:offset,native:native.size,groups:chunks.length,checks,maxPinError,gearRows,triangles:chunks.reduce((s,g)=>s+g.ix.length/3,0)})
}
const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor
new AsyncFunction('T','fs','path','dir','inflate','variants','metadata','requestAnimationFrame',source+'\nconst durations=[0,22,22,22,30,30,40,40,46];await ('+bake.toString()+')()')(T,fs,path,dir,inflate,variants,payload.metadata,cb=>cb()).catch(e=>{console.error(e);process.exitCode=1})
