// Keep the Outpost chassis and use independently articulated machines above the deck.
const supported=new Set('Deck Well Bay Seal Slat Cover Console Apron Dog PitDoor Footing Crown Brace Socket Yoke Jack Shoe Toe Pile Saddle Stay'.split(' '))
let baseParticles=0,offset=1024, machines=[], chassis=[], hardware, crew, mechanics, phaseNow=0, systems,simClock=0,release=0
const paints=Object.fromEntries(variants.palette.map((name,i)=>[name,new T.MeshStandardMaterial({name})]))
const kit=workshop(T,paints)
const v0=new T.Vector3(),nn=new T.Matrix3()
function receiver(ctx){return thrust(ctx)}
function assemble(factory,variant){
 const root=new T.Group()
 const ctx={...kit,root}
 const articulate=factory(ctx),optic=variant>=0?focusCells(ctx):null
 const move=t=>{articulate(t);if(optic)optic(t)}
 const all=[],geos=[],parts=[],runs=new Map()
 let tris=0
 // Consolidate geometry in articulated pivot coordinates. Preserve separately
 // moving meshes and the visibility of all parents throughout the stroke.
 move(0);root.updateMatrixWorld(true)
 root.traverse(o=>{if(o.isMesh)all.push({o,m:o.matrix.clone(),initial:o.visible,dynamic:o.userData.separate===true})})
 for(let i=1;i<=160;i++){
  move(i/20)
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
  const flux=p.name==='Flux path'||p.name==='Charge packet'
  const material=flux?19:variants.palette.indexOf(o.material.name)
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
 // The submitted meshes are baked. Per-frame updates only need actual
 // moving pivots, their ancestors, and moving weld emitters.
 const links=new Set()
 function link(o){if(o&&!links.has(o)){link(o.parent);links.add(o)}}
 for(const v of parts)link(v.p)
 for(const s of seams)link(s.path.o)
 const nodes=Array.from(links)
 return {geos,parts,move,root,variant,seams,nodes,last:-1}
}
function positionRig(machine,phase){
 if(machine.fixed&&machine.last===phase)return
 machine.last=phase
 machine.move(phase)
 for(const o of machine.nodes){
  o.updateMatrix()
  if(o.parent)o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix)
  else o.matrixWorld.copy(o.matrix)
 }
 for(const {p,k} of machine.parts){
  let clip=machine.variant<0?-.05:.005
  for(let j=p;j;j=j.parent){
   if(!j.visible){clip=1000;break}
   if(j.userData.floor!==undefined)clip=j.userData.floor
  }
  write(k,p.matrixWorld.elements,clip)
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
 // Remove the four static blade sets, hubs and duct floors from the packed deck.
 const deck=nativeShapes[metadata.assets.findIndex(n=>n.includes('_Deck_'))]
 let at=0
 for(let i=0;i<deck.indices.length;i+=3){
  let old=true
  for(let j=i;j<i+3;j++){
   const n=3*deck.indices[j],dx=Math.abs(deck.p[n])-4.427,dy=deck.p[n+1],dz=Math.abs(deck.p[n+2]-20.917)-1.533
   if(dy<5.445||dy>5.79||dx*dx+dz*dz>1.38**2){old=false;break}
  }
  if(!old){for(let j=i;j<i+3;j++)deck.indices[at++]=deck.indices[j]}
 }
 console.log('Removed old fan triangles',(deck.indices.length-at)/3)
 deck.indices=deck.indices.slice(0,at)
 scene.add(sparks,discharge)
 hardware=assemble(fieldBearings,-1)
 crew=assemble(gantry,-1)
 systems=assemble(engineering,-1)
 for(const [id,f] of [receiver,conduits,jacket,accelerator].entries()){
  $('progress').textContent='Assembling '+['the Outpost receiver','power tunnels','cooling system','launch rails'][id]
  await new Promise(requestAnimationFrame)
  const model=assemble(f,0)
  model.fixed=id!==0
  model.id=id
  machines.push(model)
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
 release=opening?t:level===6&&t===0?1:0
 simClock=durations.slice(0,level+(opening?1:0)).reduce((sum,v)=>sum+v,0)+(opening?t*4:level?4+t*(durations[level]-4):0)
 for(const track of frames[index]){
  // Do not drive a loaded rod through an occupied dock. Delay the end of
  // its stroke until the receiving pedestal has completed its travel.
  let time=t
  if(level>=4&&!opening&&['Brace','Crown','Yoke','Socket','Footing','PitDoor'].includes(track.kind)){
   time=lerp(0,level===8?36/42:1,ramp(u,.15,.993))
  }
  if(!opening&&level===6&&['Stay','Hanger'].includes(track.kind))time=ramp(u,.58,.998)
  if(['Slat','Cover','Seal','Apron','Dog'].includes(track.kind)){
   const s=level>0?1:opening?ramp(t,.02,.965):0
   const home=frames[0].find(m=>m.kind===track.kind&&m.id===track.id)
   if(home){
    animateTrack({...home,slot:track.slot},0)
    const b=track.slot*16,k=track.kind
    const a=k==='Dog'?Math.atan2(matrices[b+3],matrices[b+11]):Math.atan2(matrices[b+2],matrices[b+10])
    const reach=({Seal:4.18-1.49*Math.floor(track.id/16),Cover:5.93,Slat:1.8,Apron:1.8,Dog:1.684})[k]*s
    matrices[b+3]+=Math.sin(a)*reach;matrices[b+11]+=Math.cos(a)*reach
    continue
   }
  }
  animateTrack(track,time)
 }
 correctStroke()
 positionRig(hardware,phaseNow)
 positionRig(crew,phaseNow)
 positionRig(systems,phaseNow)
 for(const model of machines){
  const id=model.id,active=!id||phaseNow>id+4
  if(active)positionRig(model,id?Math.min(phaseNow,id+5):phaseNow)
  else positionRig(model,0)
  for(const mesh of model.geos)if(mesh)mesh.visible=active
 }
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
const greys=schemes[0]
uniforms.paint.value=[...greys,...greys,...greys,...greys]
uniforms.accent.value.set('#ff942f')
function design(){
 welding(0,null)
 discharge.position.set(0,177.32,0)
 beamGlow.position.y=-259;pulseGlow.position.y=0
}
