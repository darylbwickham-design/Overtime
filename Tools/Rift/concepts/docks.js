// Each pair of moving pins carries a solid crosshead with a vertically
// guided pressure shoe. Travel comes from the native pivots on every frame.
function bearings({T,root,group,part,box,cyl,ball,hoop,beam,pipe,PI,ramp,lerp}){
 const trucks=[],brackets=[]
 for(const side of [-1,1]){
  const wing=group(root,'Tower rail',0,0,0,side*PI*2/3)
  const head=group(wing,'Paired pin saddle')
  const key=group(head,'Radial slide',0,0,-2.38)
  box(key,'gun',0,0,0,9.5,2.17,1.24,.24)
  box(key,'iron',0,0,-.69,8.34,2.38,.63,.19)
  box(key,'black',0,0,.65,1.6,1.59,.24,.16)
  for(const q of [-1,1]){
   box(key,'orange',0,q*1.12,0,9.59,.19,1.28,.12)
   box(key,'white',0,q*1.23,-.26,4.54,.14,.58,.09)
   box(key,'ice',0,q*.33,.79,.9,.12,.05)
   for(let n=0;n<7;n++)cyl(key,'nickel',q*4.8,-.86+n*.28,.05,.093,.135,6).rotation.z=PI/2
  }
  const clamps=[],lights=[]
  const seat=group(key,'Insulated dock shoe',0,0,-1.267)
  box(seat,'gun',0,0,-.074,5.12,3.52,.83,.34)
  box(seat,'iron',0,0,-.461,3.771,2.681,.298,.204)
  box(seat,'black',0,0,-.647,2.328,2.206,.208,.152)
  box(seat,'copper',0,0,-.764,1.936,1.533,.138,.084)
  for(const s of [-1,1]){
   box(seat,'orange',s*1.407,0,-.642,.34,2.322,.166)
   for(const k of [-1,1])cyl(seat,'nickel',s*1.41,k*.871,-.738,.144,.105,6).rotation.x=PI/2
  }
  for(const q of [-1,1]){
   box(seat,'orange',q*2.41,0,0,.43,3.66,1.02,.14)
   box(seat,'white',q*2.41,0,.52,.36,1.6,.1)
   for(const k of [-1,1]){
    const claw=group(key,'Lock jaw',q*2.63,k*1.36,.24)
    box(claw,'black',0,0,0,3.75,.5,1.41,.14)
    box(claw,'trim',0,0,.36,3.69,.39,1.68,.1)
    for(const j of [-1,1]){
     box(claw,'orange',j*1.23,0,1.07,.82,.47,.64,.15)
     cyl(claw,'nickel',j*1.22,k*.248,1.08,.135,.09,6)
    }
    box(claw,'gun',0,0,1.24,1.07,.24,.16)
    const lamp=box(claw,'ice',0,0,1.329,.84,.13,.04);lamp.userData.separate=true;lights.push(lamp)
    box(key,'iron',q*2.63,k*1.19,-.36,2.28,1.81,.56,.14)
    clamps.push({claw,k,q})
   }
   for(const [c,w,r,x] of [['black',.33,.88,4.87],['orange',.19,.69,5.07],['gun',.16,.53,5.2],['silver',.09,.36,5.3]]){
    cyl(key,c,q*x,0,-.14,r,w,18).rotation.z=PI/2
   }
  }
  trucks.push({side,head,key,seat,clamps,lights})
 }
 // The fork rides on the end pin of the original diagonal stay. A
 // short, level shoe extends from this pin to the copper landing strip.
 for(const [i,deg] of [40,-40,80,-80].entries()){
  const pivot=group(root,'End bearing',0,0,0,deg*PI/180)
  const head=group(pivot,'Stay crosshead')
  box(head,'gun',0,0,-.53,2.285,1.757,1.943,.233)
  box(head,'trim',0,0,-1.49,2.562,1.791,.286,.121)
  box(head,'iron',0,0,-2.116,2.187,1.479,1.172,.071)
  box(head,'copper',0,0,-2.7725,1.998,1.342,.189,.067)
  for(const s of [-1,1]){
   box(head,'orange',s*1.113,0,-.592,.147,1.022,1.371,.043)
   for(const [c,x,r] of [['black',1.177,.684],['silver',1.242,.509],['gun',1.327,.343],['orange',1.403,.216]])
    cyl(head,c,x*s,0,0,r,.164,12).rotation.z=PI/2
  }
  brackets.push({pivot,head,i})
 }
 return phase=>{
  if(!mechanics)return
  const tier=Math.min(8,Math.floor(phase)+1)
  const f=phase-(tier-1)
  const latch=phase<3?0:phase<4?ramp(f,.89,.985):1-ramp(f,0,.14)+ramp(f,.89,.985)
  for(const {side,head,key,seat,clamps,lights} of trucks){
   const lane=side===1?2:0,a=rigPoint('Socket'+lane),b=rigPoint('Socket'+(lane+1))
   const radius=.5*Math.hypot(a[0]+b[0],a[2]+b[2])
   const half=.5*Math.hypot(a[0]-b[0],a[2]-b[2])
   head.position.set(0,a[1],radius)
   // Drop to the final orange land just below the cooling jacket.
   seat.position.y=-ramp(a[1],88,95.5)
   for(const {claw,k,q} of clamps){
    claw.position.set(q*half,k*(1.91-.59*latch),.07+.23*latch)
    if(latch>0&&latch<1&&f>.87){
     claw.updateWorldMatrix(true,false)
     weld(claw.matrixWorld,-1.71+3.42*latch,-k*.23,1.14,f,11*side+q+3*k+21,1.2)
    }
   }
   for(const l of lights)l.visible=latch>.96
  }
  for(const {pivot,head,i} of brackets){
   const slot=mechanics['Stay'+(10*i+9)]
   pivot.visible=slot!==undefined
   if(!pivot.visible)continue
   const n=16*slot
   const x=matrices[n+3]+9.5*matrices[n+1],z=matrices[n+11]+9.5*matrices[n+9]
   head.position.set(0,matrices[n+7]+9.5*matrices[n+5],Math.hypot(x,z))
  }
 }
}
