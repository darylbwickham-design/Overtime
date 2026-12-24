// Keep the Outpost chassis and use independently articulated machines above the deck.
const supported=new Set('Deck Well Bay Seal Slat Cover Console Apron Dog PitDoor Footing Crown Brace Socket Yoke Jack Shoe Toe Pile Saddle Stay Hanger'.split(' '))
let baseParticles=0,offset=1024, machines=[], chassis=[], hardware, crew, mechanics, phaseNow=0, startFlash=0
const paints=Object.fromEntries(variants.palette.map((name,i)=>[name,new T.MeshStandardMaterial({name})]))
const kit=workshop(T,paints)
const v0=new T.Vector3(),nn=new T.Matrix3()
function assemble(factory,variant){
 const root=new T.Group()
 const move=factory({...kit,root})
 const all=[],geos=[],parts=[],runs=new Map()
 let tris=0
 // Consolidate geometry in articulated pivot coordinates. Preserve separately
 // moving meshes and the visibility of all parents throughout the stroke.
 move(0);root.updateMatrixWorld(true)
 root.traverse(o=>{if(o.isMesh)all.push({o,m:o.matrix.clone(),initial:o.visible,dynamic:o.userData.separate===true})})
 for(let i=1;i<=48;i++){
  move(i/6)
  for(const r of all)if(!r.dynamic){
   r.o.updateMatrix()
   if(!r.o.matrix.equals(r.m)||r.o.visible!==r.initial)r.dynamic=true
  }
 }
 move(0);root.updateMatrixWorld(true)
 const index=new Map()
 for(const {o,dynamic} of all){
  let node=o
  while(node.parent&&node.parent!==root)node=node.parent
  const zone=node.userData.zone??0
  const p=dynamic?o:o.parent
  if(!index.has(p)){index.set(p,offset++);parts.push({p,k:index.get(p)})}
  let g=o.geometry,idx=g.index
  if(!g.attributes.normal)g.computeVertexNormals()
  const material=variants.palette.indexOf(o.material.name)
  if(material<0)throw Error(factory.name+' unknown paint '+o.material.name)
  if(!runs.has(zone))runs.set(zone,{vertices:0,indices:0,items:[]})
  const r=runs.get(zone)
  r.vertices+=g.attributes.position.count
  r.indices+=idx?idx.count:g.attributes.position.count
  r.items.push({matrix:dynamic?new T.Matrix4():o.matrix,slot:index.get(p),g,material})
 }
 if(offset>=NUM_ROWS*256)throw Error('Maximum pin count exceeded')
 for(const [zone,r] of runs){
  let pos=0,tri=0
  const p=new Float32Array(r.vertices*3),norm=new Int8Array(p.length),col=new Uint8Array(r.vertices),ids=new Uint16Array(r.vertices),indices=new Uint32Array(r.indices)
  for(const {matrix,slot,g,material} of r.items){
   nn.getNormalMatrix(matrix)
   const n=g.attributes.position.count,idx=g.index,neg=matrix.determinant()<0
   for(let j=0;j<n;j++){
    const dst=3*(pos+j)
    v0.fromBufferAttribute(g.attributes.position,j).applyMatrix4(matrix).toArray(p,dst)
    v0.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(nn)
    norm[dst]=Math.round(127*v0.x);norm[dst+1]=Math.round(127*v0.y);norm[dst+2]=Math.round(127*v0.z)
    col[pos+j]=material+20*(variant+1);ids[pos+j]=slot
   }
   for(let k=0;k<(idx?idx.count:n);k+=3){
    const u=idx?idx.array[k]:k,v=idx?idx.array[k+1]:k+1,w=idx?idx.array[k+2]:k+2
    indices[tri++]=pos+u;indices[tri++]=pos+(neg?w:v);indices[tri++]=pos+(neg?v:w)
   }
   pos+=n
  }
  const mesh=batch({p,norm,col,indices},ids,true);scene.add(mesh)
  geos[zone]=mesh;tris+=tri/3
 }
 console.log(factory.name,parts.length,'pivots',all.length,'parts',Math.round(tris),'triangles')
 const seams=variant<0?[]:seamTracks(root,move)
 return {geos,parts,move,root,variant,seams}
}
function positionRig(machine,phase){
 machine.move(phase);machine.root.updateMatrixWorld(true)
 for(const {p,k} of machine.parts){
  let off=false
  for(let j=p;j;j=j.parent)if(!j.visible){off=true;break}
  write(k,p.matrixWorld.elements,off?1000:machine.variant<0?(p.parent?.name==='Stay bearer'?34:-.05):.005)
 }
}
async function data(){
 const raw=new Float32Array(await inflate('clips'))
 let start=0
 for(const n of metadata.lengths){
  const tr=[]
  for(let k=start;k<start+n;){
   const mesh=raw[k++],kind=metadata.kinds[raw[k++]],id=raw[k++],count=raw[k++]
   if(supported.has(kind))tr.push({mesh,kind,id,count,keys:raw.subarray(k,k+13*count),slot:tr.length})
   k+=count*13
  }
  frames.push(tr);start+=n
 }
 nativeShapes=decode(await inflate('native'))
 scene.add(sparks,discharge)
 hardware=assemble(bearings,-1)
 crew=assemble(gantry,-1)
 for(const [v,f] of [foundry,helix,lance].entries()){
  $('progress').textContent='Assembling '+names[v]
  await new Promise(requestAnimationFrame)
  machines.push(assemble(f,v))
 }
}
function establish(i){
 if(current===i)return
 current=i
 for(const obj of chassis){scene.remove(obj);obj.geometry.dispose()}
 chassis=[]
 const tracks=frames[i],byMesh=new Map()
 mechanics={}
 for(const t of tracks){
  if(!byMesh.has(t.mesh))byMesh.set(t.mesh,[])
  byMesh.get(t.mesh).push(t.slot)
  mechanics[t.kind+t.id]=t.slot
 }
 if(tracks.length>1024)throw Error('Outpost capacity')
 for(const [id,slots] of byMesh){
  const g=batch(nativeShapes[id],slots);scene.add(g);chassis.push(g)
 }
}
function rigPoint(name){
 const b=mechanics[name]*16
 return [matrices[b+3],matrices[b+7],matrices[b+11]]
}
let shotTime=-10
function pose(level,t,opening,pulse){
 const index=level*2+(opening?1:0)
 establish(index)
 particles=0
 const u=opening?1:clamp(t*(level===8?42/36:1))
 phaseNow=Math.max(0,level-1+u)
 for(const track of frames[index]){
  // Do not drive a loaded rod through an occupied dock. Delay the end of
  // its stroke until the receiving pedestal has completed its travel.
  let time=t
  if(level>=4&&!opening&&['Brace','Crown','Yoke','Socket','Footing','PitDoor'].includes(track.kind)){
   time=lerp(0,level===8?36/42:1,ramp(u,.15,.993))
  }
  if(!opening&&level===6&&['Stay','Hanger'].includes(track.kind))time=ramp(u,.58,.998)
  animateTrack(track,time)
 }
 correctStroke()
 positionRig(hardware,phaseNow)
 positionRig(crew,phaseNow)
 for(const model of machines)positionRig(model,phaseNow)
 baseParticles=particles
 poseMap.needsUpdate=true
 shotTime=level===8&&!opening?t*42-36:-1
 const shot=shotTime
 const ray=ramp(shot,1.58,1.93)*(1-ramp(shot,2.76,3.2)),burst=ramp(shot,2.72,3.04)*(1-ramp(shot,3.04,4.5))
 beamGlow.scale.set(ray,1,ray);pulseGlow.scale.setScalar(burst)
 beamGlow.visible=ray>.0001;pulseGlow.visible=burst>.0001
 discharge.visible=beamGlow.visible||pulseGlow.visible
 uniforms.arc.value=ray+burst
 uniforms.energy.value=opening?.37*Math.sin(t*PI):.47*ramp(u,.51,.9)*(1-ramp(u,.9,1))+ramp(shot,0,2.92)*(1-ramp(shot,3.1,4.6))*3+pulse*2.5
}
const muzzles=[[76,301.5,0,1,0,0],[15*Math.cos(.32)+7*Math.sin(.32),259,-15*Math.sin(.32)+7*Math.cos(.32),Math.sin(.32),0,Math.cos(.32)],[0,217,0,0,1,0]]
function design(v,mix){
 welding(v,mix)
 for(let a=0;a<3;a++)for(let i=0;i<4;i++)if(machines[a].geos[i])machines[a].geos[i].visible=(mix?mix[i]:v)===a
 uniforms.paint.value=[...schemes[mix?mix[0]:v],...schemes.flat()]
 uniforms.accent.value.set(colors[v])
 const [x,y,z,dx,dy,dz]=muzzles[mix?mix[3]:v]
 discharge.position.set(x,y,z)
 discharge.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,dy,dz))
 beamGlow.position.y=-259;pulseGlow.position.y=0
}
