// Model authors label welds in the parent joint's local frame, with both
// ends of the seam and the phase window when the surfaces come together.
// This is deterministic under scrubbing or running a phase backwards.
function seamTracks(root){
 const events=[]
 root.traverse(o=>{
  const joint=o.userData.weld
  if(!joint)return
  let parent=o
  while(parent.parent&&parent.parent!==root)parent=parent.parent
  const {a,b,start,end}=joint
  if(!(end>start))throw Error('Invalid weld interval on '+o.name)
  events.push({start,end,zone:parent.userData.zone??0,id:events.length,
   path:{o,a:new T.Vector3(...a),b:new T.Vector3(...b)}})
 })
 return events
}
const seamPoint=new T.Vector3()
function welding(which,mix){
 particles=baseParticles-baseParticles%10
 for(const model of machines){
  if(!mix&&which!==model.variant)continue
  for(const event of model.seams){
   const {start,end,zone,id,path}=event
   if(phaseNow<=start||phaseNow>=end||(mix&&mix[zone]!==model.variant))continue
   const t=(phaseNow-start)/(end-start)
   const {o,a,b}=path
   seamPoint.copy(a).lerp(b,id%2?t:1-t).applyMatrix4(o.matrixWorld)
   if(seamPoint.y<.2)continue
   const size=(phaseNow<4?.71:phaseNow<5?1.38:phaseNow<7?2.04:2.89)*Math.sin(t*PI)**.35
   const yaw=Math.atan2(seamPoint.x,seamPoint.z)
   const x=Math.sin(yaw),z=Math.cos(yaw)
   // Hot arc at the contact, then a fan of ballistic droplets trailing
   // the torch. Keep the arc attached during the final few degrees of travel.
   for(let i=0;i<10&&particles<sparkN;i++){
    const phi=i*2.4+id*17.71,life=(t*3.6+i*.171+id*.73)%1
    const offset=i===0?.048:.043+(.36+.11*Math.cos(phi))*life
    const side=i===0?0:.624*Math.sin(phi)*life
    const h=i===0?0:life*(.52*Math.cos(phi*.35)-life*1.04)
    const d=i===0?.074:.124*(1.3-life)
    const k=particles++*6
    for(let l=0;l<2;l++){
     const u=offset+l*d,v=side+l*d*Math.sin(phi)*1.6
     const j=k+l*3
     sparkPts[j]=seamPoint.x+size*(x*u+z*v)
     sparkPts[j+1]=seamPoint.y+size*(h+l*d*(i===0?.35:.56*Math.cos(phi*.35)-2.08*life))
     sparkPts[j+2]=seamPoint.z+size*(z*u-x*v)
     sparkRGB[j]=6;sparkRGB[j+1]=i===0?5:2.2;sparkRGB[j+2]=i===0?4:.26
    }
   }
  }
 }
 sparks.visible=particles>0
 sparksG.setDrawRange(0,particles*2)
 if(particles){sparksG.attributes.position.needsUpdate=true;sparksG.attributes.color.needsUpdate=true}
}
