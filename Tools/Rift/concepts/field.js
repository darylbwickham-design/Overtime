// Magnetic circuits on the four arm ends and the smaller front stays.
// Run the native bearings first. Every emitter then inherits its actual
// shoe, including the short vertical correction on the last landing.
function fieldBearings(ctx){
 const {T,root,group,part,cyl,ramp,PI}=ctx
 const move=bearings(ctx),pads=[],stays=[],paths=[]
 root.traverse(p=>{
  if(p.name==='Insulated dock shoe')pads.push(p)
  if(p.name==='Stay crosshead')stays.push(p)
 })
 // Depth at each receiver, from radial probes into the latched casing.
 // The three outside poles land at x=±2.88, y=-.55, 0, .55. The fourth
 // is the return at x=±.74 on the copper insert. Stage V has two distinct
 // door profiles. Distances are expressed relative to the old contact
 // plane, independent of the air gap or position of the current saddle.
 const lands=[
  [[1.955,2.395,1.918,1.555],[1.893,2.102,1.86,1.236]],
  [[1.863,1.863,1.884,1.097],[1.673,1.709,2.065,.888]],
  [[1.624,1.624,1.444,.942]],
  [[1.448,1.583,1.624,.942]],
  [[1.609,1.679,1.688,.997]]
 ]
 const eastV=[[2.066,2.066,2.066,1.106],[1.675,1.711,2.067,1.038]]
 const impulse=new T.SphereGeometry(1,10,6)
 // Form a flux line in a plane. Its end points remain at fixed transverse
 // coordinates while its axial reach follows the measured air gap.
 function link(p,hand,k,aux,index){
  const inner=k===3
  const x0=aux?1.087:inner?.74:2.617, x1=aux?1.42:inner?.74:2.88
  const z0=aux?-2.354:inner?-.817:-.241
  const y=aux||inner?0:(k-1)*.55
  const bow=aux?.385:inner?.357:k===1?1.461:.94
  const w=aux?.032:inner?.042:k===1?.061:.037
  const lane=group(p,'Flux path',hand*x0,y,z0)
  const V=(x,z)=>new T.Vector3(hand*x,0,z)
  const arc=new T.CubicBezierCurve3(V(0,0),V(bow,-.066),V(x1-x0+bow*.82,-.837),V(x1-x0,-1))
  const shape=new T.TubeGeometry(arc,aux?10:16,w,6,false)
  part(lane,shape,'ice',0,0,0)
  // Each current packet follows its own curve. There are no travelling
  // lights on the small stays or on the thin return conductors.
  let pulse=null
  if(!aux&&k===1){
   pulse=group(p,'Charge packet')
   part(pulse,impulse,'ice',0,0,0)
  }
  paths.push({p,aux,hand,k,index,lane,z0,x0,y,arc,pulse})
 }
 for(const [i,p] of pads.entries())for(const s of [-1,1]){
  // The sockets are part of the shoe and stay visible when power is off.
  for(const k of [0,1,2]){
   const y=(k-1)*.55
   cyl(p,'gun',s*2.627,y,-.241,.181,.092,12).rotation.z=PI/2
   cyl(p,'copper',s*2.68,y,-.241,.121,.045,12).rotation.z=PI/2
   link(p,s,k,false,i)
  }
  link(p,s,3,false,i)
 }
 for(const [i,p] of stays.entries())for(const s of [-1,1])link(p,s,1,true,i)
 const v=new T.Vector3()
 return phase=>{
  move(phase)
  const clock=typeof simClock==='number'?simClock:phase*30
  // Keep the outgoing field alive during release, not during a change
  // of elevation. The incoming circuit catches just before the lock.
  const stage=Math.floor(phase+.25),u=phase-stage
  for(const f of paths){
   const {p,aux,hand,k,index,lane,pulse}=f
   const lag=(hand>0?.008:0)+index*.006
   const enabled=stage>=4&&stage<=8&&typeof mechanics!=='undefined'&&mechanics
   const head=aux?p:p.parent.parent
   const height=aux?p.position.y:head.position.y+p.position.y
   const target=aux?61.188:[13.659,26,35.29,65.9,95.649][stage-4]
   const aligned=enabled?1-ramp(Math.abs(height-target),.013,.052):0
   const feed=aux?ramp(phase,5.947+lag,5.982+lag):
     ramp(u,-.191+lag,-.063+lag)*(1-ramp(u,.003,.074))
   const strength=aligned*feed
   lane.visible=!!(strength>.002&&p.parent.visible)
   if(pulse)pulse.visible=lane.visible
   if(!lane.visible)continue
   const beat=clock*(aux?1.62:2.1)+index*2.61+hand*1.2+k*.69
   const load=ramp(phase,3.71,8)
   const gain=(aux?.49+.64*load:.32+1.34*load)*strength
   let distance
   if(aux)distance=p.position.z-14.2+3.049
   else{
    const contact=stage===4?(index?5.764:5.761):stage===5?(index?5.708:5.706):11.669
    const table=stage===5&&index?eastV:lands[stage-4]
    const d=(table[hand>0?1:0]||table[0])[k]
    distance=head.position.z-4.48-contact+d+(stage===4&&index?.003:0)
   }
   const reach=distance+f.z0+.009
   lane.scale.set(1,gain*(1+.127*Math.sin(beat)),reach)
   if(pulse){
    // Alternating current reverses at each pole without a position reset.
    const t=.5-.5*Math.cos(clock*(.609+.018*index)+1.63*index+hand)
    f.arc.getPoint(t,v)
    pulse.position.set(hand*f.x0+v.x,f.y,f.z0+reach*v.z)
    pulse.scale.setScalar(.118*gain*Math.sin(PI*t)**2+.0001)
   }
  }
 }
}
