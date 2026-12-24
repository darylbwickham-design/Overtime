// Each pair of moving pins carries a crosshead, with back-sliding keys and
// transverse clamps. Travel comes from the native pivots on every frame.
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
  const sliders=[],clamps=[],lights=[]
  for(let i=0;i<4;i++){
   const stage=group(key,'Captive ram '+i)
   const w=6.3-i*.75,h=2.87-i*.43
   box(stage,i===0?'iron':'gun',0,0,-1,w,h,2.5,.22)
   box(stage,i===0?'gun':'silver',0,0,-2.13,w+.1,h+.08,.31,.11)
   for(const side of [-1,1]){
    box(stage,'nickel',side*w*.5,0,-1,.08,h*.57,1.79)
    box(stage,'orange',side*w*.504,.03,-1.2,.1,h*.17,1.4)
    box(stage,'black',side*w*.4,h*.5,-1,.41,.07,1.83)
   }
   sliders.push(stage)
  }
  const seat=group(key,'Bearing plate')
  // The exposed underside of the travelling carriage is the mating face;
  // wear runners and a pair of cone locators engage the column under load.
  for(const s of [-1,1]){
   box(seat,'iron',s*1.18,0,-.52,1.98,3.08,.32,.2)
   box(seat,'black',s*1.18,0,-.727,1.53,2.61,.12,.16)
   for(const v of [-1,1]){
    box(seat,'trim',s*1.18+v*.74,0,-.83,.182,2.66,.16,.05)
    box(seat,'orange',s*1.18,v*1.13,-.839,1.22,.18,.13)
    for(const q of [-1,1])cyl(seat,'nickel',s*1.18+v*.74,q*1.19,-.932,.071,.082,6).rotation.x=PI/2
   }
   for(const [c,r,z,h,t] of [['gun',.66,-.83,.14,1],['orange',.512,-.93,.14,1],['black',.438,-1,.123,1],['nickel',.371,-1.145,.32,.465],['gun',.126,-1.317,.05,1]])
    cyl(seat,c,s*1.18,0,z,r,h,16,t).rotation.x=-PI/2
  }
  box(seat,'gun',0,0,0,5.12,3.52,.9,.34)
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
  trucks.push({side,head,key,seat,sliders,clamps,lights})
 }
 // Separate knuckles on the four long outriggers. Three nested steel
 // channels travel out with the pin block, bridging it to the load core.
 for(const [i,deg] of [40,-40,80,-80].entries()){
  const pivot=group(root,'Stay bearer',0,0,0,deg*PI/180)
  const track=[]
  for(let k=0;k<3;k++){
   const rail=group(pivot,'Telescoping radial lintel')
   const w=3.7-.59*k,h=3.6-.46*k
   box(rail,k===2?'iron':'gun',0,0,0,w,h,4.37,.29)
   box(rail,'black',0,0,1.87,w+.29,h+.28,.69,.17)
   box(rail,k===1?'white':'orange',0,0,2.06,w+.37,h+.36,.18,.11)
   for(const sign of [-1,1]){
    box(rail,'trim',sign*w*.5,0,-.18,.1,h*.6,3.2)
    box(rail,'iron',sign*(w*.5+.07),0,-.18,.05,h*.32,2.68)
    for(const y of [-1,1])cyl(rail,'nickel',sign*(w*.5+.15),y*h*.3,1.84,.135,.15,8).rotation.z=PI/2
   }
   track.push(rail)
  }
  brackets.push({pivot,track,i})
 }
 return phase=>{
  if(!mechanics)return
  const tier=Math.min(8,Math.floor(phase)+1)
  const f=phase-(tier-1)
  const latch=phase<3?0:phase<4?ramp(f,.89,.985):1-ramp(f,0,.14)+ramp(f,.89,.985)
  for(const {side,head,key,seat,sliders,clamps,lights} of trucks){
   const lane=side===1?2:0,a=rigPoint('Socket'+lane),b=rigPoint('Socket'+(lane+1))
   const radius=.5*Math.hypot(a[0]+b[0],a[2]+b[2])
   const half=.5*Math.hypot(a[0]-b[0],a[2]-b[2])
   head.position.set(0,a[1],radius)
   const reach=Math.max(0,Math.min(6.15,radius-7.08))*ramp(phase,3.71,3.968)
   for(let i=0;i<4;i++)sliders[i].position.z=-.47-i*reach/3
   seat.position.z=-2.66-reach
   for(const {claw,k,q} of clamps){
    claw.position.set(q*half,k*(1.91-.59*latch),.07+.23*latch)
    if(latch>0&&latch<1&&f>.87){
     claw.updateWorldMatrix(true,false)
     weld(claw.matrixWorld,-1.71+3.42*latch,-k*.23,1.14,f,11*side+q+3*k+21,1.2)
    }
   }
   for(const l of lights)l.visible=latch>.96
  }
  for(const {pivot,track,i} of brackets){
   pivot.visible=phase>=5&&mechanics['Hanger'+(4+i)]!==undefined
   if(!pivot.visible)continue
   const p=rigPoint('Hanger'+(4+i))
   pivot.position.y=p[1]
   const r=Math.hypot(p[0],p[2])
   for(let j=0;j<3;j++)track[j].position.z=lerp(2.6,Math.max(2.6,r-1.95),j/2)
  }
 }
}
