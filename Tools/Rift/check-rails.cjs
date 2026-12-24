'use strict'
// Run node mods/OvertimeDev/Tools/Rift/check-rails.cjs [stage ...]
// Three coordinates, metres. UE (X,Y,Z) = (z,x,y)*100. Rest poses only.
const path=require('node:path')
const T=require(require.resolve('three',{paths:[__dirname,path.resolve(__dirname,'../../../../tmp/BroodReference/motion-tools')]}))
const assemble=require('./site.cjs'),{pose}=require('../check-rift-contacts.cjs')
const vec=(...xyz)=>new T.Vector3(...xyz)
const box=(a,b)=>new T.Box3(vec(...a),vec(...b))
const rot=a=>new T.Matrix4().makeRotationY(a)
const ft=p=>p.toArray().map(x=>x.toFixed(3)).join(',')
const stairways=[
 {name:'HUB',angle:0,x:2.19,z:26.638,n:10,dz:.319,dy:.186},
 {name:'workshop',angle:Math.PI,x:2.456,z:35.52,n:12,dz:.337,dy:.172}
]
function audit(s){
 const issues=new Set(),fail=message=>issues.add(message)
 const meshes=[],posts=[],docks=[],bars=[[],[]],guards=[],desk=[]
 for(const detail of [false,true]){
  const {root}=assemble(T,s,1,detail),matrices=new Map()
  root.updateMatrixWorld(true)
  root.traverse(o=>{
   if(o.userData.rig==='Bay')docks.push(o.getWorldPosition(vec()))
   if(!o.isMesh)return
   let p=o
   while(p!==root&&!p.userData.rig)p=p.parent
   const type=p.userData.rig||'Deck'
   if(type==='Cassette'||(type==='Console'&&!s))return
   if(!matrices.has(p))matrices.set(p,pose(p,s))
   const m=matrices.get(p).clone().multiply(o.matrixWorld)
   const g=o.geometry
   if(!g.boundingBox)g.computeBoundingBox()
   const bounds=g.boundingBox.clone().applyMatrix4(m)
   const inBurnerRow=bounds.max.z>=28.9&&bounds.min.z<=33.1
   if(bounds.min.y>(inBurnerRow?5:2.6)||bounds.max.y< -2.1) return
   const entry={g,m,bounds,type,part:o.parent.name+'/'+o.name}
   meshes.push(entry)
   if(type==='Console')desk.push(entry)
   if(type!=='Deck'||g.type!=='CylinderGeometry')return
   if(o.scale.x===.065&&o.scale.y===1.25&&o.name==='iron'){
    posts.push(vec(0,0,0).applyMatrix4(m))
    guards.push(entry)
   }
   if(o.scale.x===.058&&['nickel','orange'].includes(o.name)){
    bars[Number(o.name==='orange')].push(new T.Line3(...[-.5,.5].map(y=>vec(0,y,0).applyMatrix4(m))))
    guards.push(entry)
   }
  })
 }
 for(const [i,course] of bars.entries()){
  const colour=i?'orange':'nickel',y=i?1.22:.65
  const centres=posts.map(p=>p.clone().add(vec(0,y-.617,0)))
  const tips=course.flatMap(line=>[line.start,line.end])
  const ends=stairways.flatMap(g=>[-1,1].map(side=>vec(side*g.x,y-g.dy*(g.n-1),g.z+g.dz*(g.n-1)).applyMatrix4(rot(g.angle))))
  for(const t of tips){
   if(!centres.some(p=>t.distanceTo(p)<.005))fail(colour+' rail misses post at '+ft(t))
   const n=tips.filter(v=>v.distanceTo(t)<.005).length
   if(n!==(ends.some(v=>v.distanceTo(t)<.005)?1:2))fail(colour+' open/extra span at '+ft(t))
  }
  for(const t of ends)if(!tips.some(v=>v.distanceTo(t)<.005))fail(colour+' missing stair return '+ft(t))
  for(const direction of [-1,1]){
   const end=vec(0,y,42.7).applyMatrix4(rot(direction*2*Math.PI/3))
   if(!tips.some(t=>t.distanceTo(end)<.005))fail(colour+' missing lift bank closure')
  }
  for(const p of centres)if(!course.some(line=>line.closestPointToPoint(p,true,vec()).distanceTo(p)<.005))
   fail(colour+' unconnected deck post at '+ft(p))
  if(!centres.length||tips.length!==bars[0].length*2)fail('incomplete rail courses')
 }
 // Broad-phase in world space, then intersect indexed and unindexed
 // triangles against the clearance volume in its own local frame.
 function check(label,b,rotation=0,parts=meshes){
  const world=b.clone().applyMatrix4(rot(rotation)),inverse=rot(-rotation)
  const tri=new T.Triangle()
  for(const {g,m,bounds,type,part} of parts){
   if(!world.intersectsBox(bounds))continue
   const xf=inverse.clone().multiply(m),attr=g.attributes.position
   const vertex=(p,k)=>p.fromBufferAttribute(attr,g.index?g.index.getX(k):k).applyMatrix4(xf)
   for(let k=0;k<(g.index||attr).count;k+=3){
    vertex(tri.a,k);vertex(tri.b,k+1);vertex(tri.c,k+2)
    if(b.intersectsTriangle(tri)){fail(label+' overlaps '+type+'/'+part);break}
   }
  }
 }
 // Clear centre of the landing and each tread. The 1.5 m stride lane
 // and 2 m headroom are inspection dimensions, not game capsule settings.
 for(const g of stairways){
  const test=(name,z1,z2,y)=>check(g.name+' '+name,box([-.75,y+.06,z1],[.75,y+2,z2]),g.angle)
  test('entry',g.z-(g.n===10?.46:.8),g.z-.16,.069)
  for(let i=0;i<g.n;i++){
   const z=g.z+i*g.dz
   test('tread '+i,z-.13,z+.13,-g.dy*i)
  }
 }
 // Native actors are spawned separately. Check for the two seats at the
 // same offsets as OutpostPower.inl, overhead clearance and the route
 // from the top of the stairs around each stair rail to the fuel hatch.
 // A metre between the vent ends (25.49) and the stair post (26.52).
 check('HUB stair landing',box([-6.45,.17,25.5],[6.45,2.17,26.5]))
 for(const x of [-5.8,5.8]){
  const seat=meshes.find(o=>o.part==='Burner landing/black'&&
   o.bounds.getCenter(vec()).distanceTo(vec(x,.081,31))<.002&&Math.abs(o.bounds.max.y-.1)<.002)
  if(!seat)fail('missing burner seat at '+x)
  check('burner headroom',box([x-2,.145,29],[x+2,5,33]))
  check('refuelling approach',box([x-.75,.17,25.5],[x+.75,2.17,29]))
 }
 // HWSnapWorkshop and HWPlant::Envelopes use a 7 cm origin and
 // +/-99 cm horizontal bounds. The tallest starter stand is 172 cm.
 // Dock-painted mounting fixtures are part of the receiving pad.
 if(docks.length!==12)fail('expected 12 workshop docks')
 const other=meshes.filter(o=>!o.part.startsWith('Dock/')&&o.type!=='Bay')
 // The central and cross aisles must stay open down to boot height.
 const blocks=meshes.filter(o=>o.part.startsWith('Dock/')&&o.bounds.max.y>.1)
 const left=Math.max(...blocks.filter(o=>o.bounds.min.x<0).map(o=>o.bounds.max.x))
 const right=Math.min(...blocks.filter(o=>o.bounds.max.x>0).map(o=>o.bounds.min.x))
 if(right-left<2)fail('gap between dock feet below 2 m')
 const aisle=[box([-1,.1,-35.36],[1,2,-23.5]),box([-9.8,.1,-37.5],[-3.8,2,-35.1])]
 if(s){
  // A clear approach between the occupied rows, then toward the keyboard.
  aisle.push(box([-6.92,.1,-30.15],[1,2,-28.15]),box([-6.92,.1,-32.8],[-4.92,2,-28.15]))
  // Both paths around the console connect to the external service deck.
  aisle.push(box([-9.77,.1,-36.5],[-7.82,2,-33.63]),box([-4.14,.1,-36.5],[-3.31,2,-33.63]))
  if(!desk.length)fail('missing Rift console')
 }
 for(const b of aisle)check('walkway',b)
 for(const [i,p] of docks.entries()){
  const b=box([p.x-.99,.08,p.z-.99],[p.x+.99,1.79,p.z+.99])
  check('stand '+i,b,0,other)
  if(aisle.some(a=>a.intersectsBox(b)))fail('stand '+i+' in walkway')
  for(const q of docks.slice(i+1))if(Math.abs(p.x-q.x)<1.98&&Math.abs(p.z-q.z)<1.98)fail('stand '+i+' overlaps neighbour')
 }
 for(const piece of desk)check('Rift console',piece.bounds,0,guards)
 console.log('Stage',s,'posts',posts.length,'rail ends',bars.map(r=>2*r.length).join('/'),
  'stairs',stairways.length,'pads',docks.length,'gap between pad feet (m)',(right-left).toFixed(3),'issues',issues.size)
 if(issues.size){process.exitCode=1;for(const issue of issues)console.log(' ',issue)}
}
for(const s of process.argv.length>2?process.argv.slice(2).map(Number):[0,1,2,3,4,5,6,7,8])audit(s)
