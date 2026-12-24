// Re-solve the exported arm strokes for the new receivers. Never scale
// the rams. Tip position, wrist, keys and sleeve starts use one axis.
function correctStroke(){
 if(phaseNow<=3)return
 const v=name=>new T.Vector3().fromArray(rigPoint(name))
 const m=new T.Matrix4(), rot=new T.Matrix4(), q=new T.Quaternion()
 for(let i=0;i<4;i++){
  const base=v('Brace'+i*3),tip=v('Socket'+i)
  const before=tip.clone().sub(base),dir=before.clone().normalize()
  const wing=new T.Vector3(i<2?-Math.sqrt(.75):Math.sqrt(.75),0,-.5)
  const inwardDistance=tip.dot(wing)
  const lift=ramp(phaseNow,5.015,5.293)
  const release=ramp(phaseNow%1,.008,.135)*(1-ramp(phaseNow%1,.813,.987))
  // Hold an air gap for the magnetic poles. The copper face is 4.48 m
  // inboard of the pins. Retract the complete wrist before lifting.
  const landing=lerp(6.84,7.58,ramp(phaseNow,4.008,4.115))
  const limit=4.48+lerp(landing,12.02,lift)+release*.923
  if(inwardDistance>=limit)continue
  const ground=new T.Vector3(dir.x,0,dir.z).normalize()
  const delta=Math.min((limit-inwardDistance)/-ground.dot(wing),
    Math.hypot(before.x,before.z)-Math.sqrt(Math.max(0,9.045**2-before.y**2)))
  if(delta<=0)continue
  const diff=ground.multiplyScalar(-delta)
  const after=before.clone().add(diff),axis=after.clone().normalize()
  const ratio=clamp((after.length()-9.045)/Math.max(.0001,before.length()-9.045))
  q.setFromUnitVectors(dir,axis);rot.makeRotationFromQuaternion(q)
  for(let j=0;j<3;j++){
   const name='Brace'+(i*3+j),slot=mechanics[name],index=slot*16
   const stroke=v(name).distanceTo(base)*ratio
   m.fromArray(matrices,index).transpose()
   m.premultiply(rot).setPosition(base.clone().addScaledVector(axis,stroke))
   write(slot,m.elements,matrices[index+12])
  }
  for(const name of ['Socket'+i,'Yoke'+i,'Yoke'+(i+4)]){
   const start=16*mechanics[name]
   matrices[start+3]+=diff.x;matrices[start+11]+=diff.z
  }
 }
}
