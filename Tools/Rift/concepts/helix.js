// HELIX | Orbital injector. All dimensions in metres.
// The muzzle and the winding are articulated feed chains. No mesh is born
// above the deck. Only pin rotations and slides change during construction.
function helix({T,root,group,part,box,cyl,beam,pipe,PI,ramp,lerp}){
 const tau=PI*2, sin=Math.sin, cos=Math.cos, V=T.Vector3, updates=[]
 const zones=['Rotary receiver','Induction winding','Cold store','Orbital accelerator'].map((name,zone)=>{
  const p=group(root,name)
  p.userData.zone=zone
  return p
 })
 const [receiver,power,cooler,orbit]=zones
 function band(p,c,y,r,inside,height,n=32){
  const b=height*.5,k=Math.min(.135,(r-inside)*.27,b*.37)
  const shape=[[inside,-b+k],[inside+k,-b],[r-k,-b],[r,-b+k],[r,b-k],[r-k,b],[inside+k,b],[inside,b-k],[inside,-b+k]]
  return part(p,new T.LatheGeometry(shape.map(a=>new T.Vector2(...a)),n),c,0,y,0)
 }
 function torus(p,c,x,y,z,r,t,n=32){
  const o=part(p,new T.TorusGeometry(r,t,6,n),c,x,y,z)
  o.rotation.x=PI/2
  return o
 }
 function lens(p,x,y,z,r,c='teal'){
  for(const [m,f,d,h] of [['black',1,0,.292],[c,.887,.183,.127],['nickel',.726,.276,.117],
   ['lens',.639,.355,.084],['ice',.373,.412,.067]]){
   cyl(p,m,x,y,z+r*d,f*r,h*r,20).rotation.x=PI/2
  }
 }
 function globe(p,c,x,y,z,r){
  return part(p,new T.SphereGeometry(r,20,12),c,x,y,z)
 }
 function capsule(p,c,y,h,r){
  const a=h/2-r, points=[]
  for(const s of [-1,1])for(let n=0;n<=6;n++){
   const t=s<0?(n-6)*PI/12:n*PI/12
   points.push(new T.Vector2(r*cos(t),s*a+r*sin(t)))
  }
  part(p,new T.LatheGeometry(points,24),c,0,y,0)
  for(const s of [-1,1]){
   cyl(p,'gun',0,y+s*a,0,1.044*r,r*.46,24)
   cyl(p,'copper',0,y+s*a,0,1.056*r,r*.15,24)
   cyl(p,c==='teal'?'white':'teal',0,y+s*(a-.45*r),0,1.006*r,r*.324,24)
   cyl(p,'iron',0,y+s*(h*.5-.06*r),0,r*.387,r*.332,12)
  }
 }
 function stack(p,x,y,z,b,h,n,metal='iron'){
  box(p,'black',x,y,z,b,h,b*.24)
  for(let k=0;k<n;k++)box(p,k===0?'copper':metal,x,y+h*((k+.5)/n-.5),z+b*.14,b*.95,h*.47/n,b*.205).rotation.x=-.31
 }
 function shaft(p,h,r,bore,stock) {
  band(p,'gun',h/2,r-.15,bore,h)
  for(const y of [.49,h-.49]){
   band(p,'iron',y,r,bore+.047,.958)
   band(p,'teal',y,r+.085,r-.05,.444)
  }
  // Banks of bare ceramic, cooling jackets and exposed conductors are
  // continuous between flanges. Their terminations sit at different levels.
  for(let k=0;k<12;k++){
   const q=group(p,'Slip rail',0,0,0,k*tau/12+.082)
   const w=r*.476
   const joint=1.28+(h-2.56)*[.31,.47,.78,.66,.41][(stock+k)%5]
   if([0,4,5,9].includes(k)){
    box(q,'black',0,h/2,r-.093,w,h-2,.252)
    for(let a=0;a<3;a++){
     const x=(a-1)*w*.287
     cyl(q,a===1?'copper':'nickel',x,h/2,r+.052,w*.082,h-2,10)
    }
    for(const y of [1.84,joint,h-1.86])box(q,'iron',0,y,r+.169,w,.752,.213)
    stack(q,0,joint+.8,r+.046,w*.83,Math.min(5,h*.259),7)
   }else{
    for(const [lo,hi,paint] of [[.99,joint,k%3?'iron':'teal'],[joint,h-.99,k%4?'white':'teal']]){
     box(q,paint,0,(lo+hi)/2,r-.036,w,hi-lo-.22,.353,.136)
     box(q,'black',w*.26,(lo+hi)/2,r+.135,w*.115,hi-lo-.67,.082)
    }
    box(q,'gun',0,joint,r+.057,w,1.78,.377,.115)
    box(q,'copper',0,joint,r+.245,w*.856,.381,.046)
   }
  }
 }

 // I–V. A bearing, a turbine, a two-sided chiller, an eccentric rotary
 // trap and the long pedestal enter consecutively beneath one another.
 // The 9.84 m through bore is the transfer route for the later stages.
 const seats=[0,5,7,10,16,34]
 const crown=group(receiver,'Top bearing')
 for(const [m,y,r,h] of [['gun',2.5,5.283,5],['iron',.63,5.695,1.14],
  ['teal',1.335,5.727,.381],['white',3.02,5.512,2.77],['iron',4.59,5.787,.683],
  ['copper',4.24,5.823,.176],['ice',4.659,5.813,.137]])band(crown,m,y,r,m==='gun'?4.92:5.191,h,40)
 for(let i=0;i<19;i++){
  const q=group(crown,'Intake',0,0,0,i*tau/19)
  box(q,'gun',0,2.88,5.524,1.54,2.21,.412,.15)
  if(i%4===1)stack(q,0,2.84,5.623,1.23,1.78,5)
  else{
   box(q,i%4?'teal':'iron',.12,2.884,5.79,1.09,1.774,.209,.071)
   box(q,'black',-.293,2.883,5.903,.175,1.44,.073)
   box(q,'ice',-.293,3.016,5.937,.106,.909,.044)
  }
  cyl(q,'nickel',0,4.978,5.317,.144,.043,6)
 }
 // The twelve radial sectors pivot about the leading corner of each
 // casting. Once parked tangentially the entire lift path is clear.
 for(let i=0;i<12;i++){
  const joint=group(crown,'Loader iris',0,4.711+(i%2)*.024,0,tau*i/12)
  const door=group(joint,'Iris blade',1.328,0,4.981)
  function sector(c,shape,bottom,depth){
   const s=new T.Shape(shape.map(([x,z])=>new T.Vector2(x-1.328,4.981-z)))
   const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}).rotateX(-PI*.5)
   part(door,g,c,0,bottom,0)
  }
  sector('gun',[[-1.36,5.062],[-.01,-.04],[.01,-.04],[1.36,5.062]],-.18,.221)
  sector(i%4===1?'teal':'iron',[[-1.224,4.812],[0,.29],[1.225,4.812]],.043,.074)
  sector('black',[[-.931,4.616],[-.481,2.041],[.481,2.041],[.93,4.616]],.119,.044)
  sector('nickel',[[-.685,4.439],[-.386,2.389],[.386,2.389],[.685,4.439]],.163,.026)
  sector('ice',[[-.124,4.238],[-.068,2.57],[.068,2.57],[.124,4.238]],.191,.028)
  sector('teal',[[-.294,1.532],[0,.436],[.294,1.532]],.119,.094)
  cyl(door,'copper',0,.028,0,.213,.436,12)
  updates.push(t=>door.rotation.y=1.874*ramp(t,5+i*.001,5.086+i*.001))
 }
 for(const [k,angle,len,colour] of [[0,-.733,4.4,'teal'],[1,.887,2.69,'white'],[2,-1.897,3.51,'iron']]){
  const q=group(crown,'Orbiting intake',0,0,0,angle)
  const arm=group(q,'Intake pivot',0,4.29,5.45), end=group(arm,'Pump',0,0,len)
  arm.rotation.order='YXZ'
  box(arm,'gun',0,0,len*.5,.92,.61,len,.127)
  for(const s of [-1,1])beam(arm,'copper',[s*.318,.259,0],[s*.318,.259,len],.099)
  cyl(arm,'nickel',0,0,0,.43,1.12,16).rotation.z=PI/2
  globe(end,colour,0,0,0,k?1.183:1.507)
  torus(end,'gun',0,0,0,k?1.16:1.48,.123,24)
  lens(end,0,0,k?.99:1.32,k?.846:1.116,'copper')
  updates.push(t=>{
   const f=ramp(t,.662+.055*k,.88+.055*k)
   arm.rotation.y=lerp(2.93,0,f)
   arm.rotation.x=.455
   end.rotation.x=-arm.rotation.x
  })
 }
 const turbine=group(receiver,'Induction turbine')
 band(turbine,'gun',1,5.599,4.92,2)
 for(const a of [.207,1.774])band(turbine,'copper',a,5.74,5.484,.264)
 for(let n=0;n<23;n++){
  const pivot=group(turbine,'Turbine root',0,1,0,n*tau/23)
  const blade=group(pivot,'Swing bucket',0,0,5.514)
  box(blade,n%7===0?'white':'teal',.564,0,0,1.298,1.206,.422,.141)
  box(blade,'gun',.627,.011,.252,.869,.773,.111)
  box(blade,n%7?'nickel':'ice',.672,.076,.313,.393,.569,.063)
  cyl(blade,'nickel',0,0,0,.211,1.55,10)
  updates.push(t=>blade.rotation.y=-1.273*ramp(t,1.681+n*.005,1.882+n*.005))
 }
 const trap=group(receiver,'Return saddle')
 band(trap,'iron',1.5,5.706,4.92,3)
 for(const y of [.33,1.62,2.67])band(trap,'black',y,5.819,5.462,.246)
 for(let k=0;k<8;k++){
  const a=[.1,.43,.76,-1.7,-2.07,-2.44,-2.81,2.31][k]
  const mount=group(trap,'Differential pump',0,1.52,0,a)
  const can=group(mount,'Short accumulator',0,0,5.161)
  box(can,'gun',0,0,-.811,.765,.812,2.654,.139)
  capsule(can,k<3?'white':'teal',0,2.702,.713)
  lens(can,0,-.04,.639,.395,'copper')
  updates.push(t=>can.position.z=5.161+(k<3?1.988:1.352)*ramp(t,2.729+k*.013,2.902+k*.013))
 }
 const stator=group(receiver,'Feed deflector')
 band(stator,'gun',3,5.433,4.92,6)
 for(const y of [.39,5.61])band(stator,'iron',y,5.788,4.934,.72)
 for(const [i,a] of [-.72,.49,-2.07,2.54].entries()){
  const mount=group(stator,'Rotor shoe',0,0,0,a)
  const u=group(mount,'Dispatch arm',0,5.27,5.441)
  box(u,'iron',0,-2.144,0,.899,4.36,.629,.172)
  box(u,i===0?'white':'teal',0,-2.156,.387,.745,3.927,.334,.099)
  cyl(u,'gun',0,-4.18,0,.774,1.25,16).rotation.z=PI/2
  lens(u,0,-4.183,.573,.628)
  for(const s of [-1,1])beam(u,'copper',[s*.514,-.179,0],[s*.514,-4.16,0],.095)
  updates.push(t=>{
   const f=ramp(t,3.719+i*.026,3.913+i*.026)
   u.rotation.x=-[1.219,.581,.944,.33][i]*f
   u.position.z=5.101+.34*f
  })
 }
 for(let n=0;n<14;n++){
  const q=group(stator,'Generator coil',0,0,0,n*tau/14)
  box(q,n%3?'iron':'white',0,3,5.435,1.982,4.335,.477,.219)
  stack(q,0,3,5.554,1.43,3.563,7)
 }
 const plinth=group(receiver,'Worm drive')
 shaft(plinth,18,5.311,4.92,0)
 for(let n=0;n<3;n++){
  const path=[]
  for(let j=0;j<=15;j++){
   const a=1.58*n+j*.31
   path.push([5.628*sin(a),1.22+j*1.027,5.628*cos(a)])
  }
  pipe(plinth,n?'teal':'copper',path,.214)
 }
 const lifts=[crown,turbine,trap,stator,plinth]
 updates.push(t=>{
  let y=0
  for(let k=4;k>=0;k--){
   const h=seats[k+1]-seats[k]
   y+=h*ramp(t,k,k+.822)
   lifts[k].position.y=y-h
  }
  crown.rotation.y=-1.1+1.1*ramp(t,0,1)+1.64*ramp(t,2.02,2.88)-1.91*ramp(t,4,4.926)
  turbine.rotation.y=-3.76+3.76*ramp(t,1,2)+2.18*ramp(t,3,4)
  stator.rotation.y=.514*ramp(t,3,4)
 })

 // A roller chain is pulled from its nose. The guide is sampled by arc
 // length, then the preceding pin is found by solving the CHORD distance.
 // This keeps the exact same links around bends and on the straight lift.
 function chain({p,count,step,rail,end,first,last,build}){
  const axis=new V(),across=new V(),normal=new V(),mid=new V(),mat=new T.Matrix4()
  const pin=Array.from({length:count+1},()=>new V())
  const links=pin.slice(1).map((v,k)=>{
   const q=group(p,'Conveyor link '+k)
   const move=build(q,k,step)
   return {q,move}
  })
  function pose(t){
   let s=lerp(-6,end,ramp(t,first,last))
   rail(s,pin[0])
   for(let k=0;k<count;k++){
    const front=pin[k],back=pin[k+1],{q,move}=links[k]
    if(s<28)s-=step
    else{
     let lo=s-step*1.68,hi=s
     for(let n=0;n<24;n++){
      const b=(lo+hi)/2
      rail(b,back)
      if(back.distanceToSquared(front)>step*step)lo=b
      else hi=b
     }
     s=(lo+hi)*.5
    }
    rail(s,back)
    q.position.copy(mid.copy(back).lerp(front,.5))
    axis.subVectors(front,back).normalize()
    if(p===power && mid.y>34)normal.set(mid.x,0,mid.z).normalize()
    else normal.set(0,0,1)
    across.crossVectors(normal,axis).normalize()
    normal.crossVectors(axis,across).normalize()
    q.quaternion.setFromRotationMatrix(mat.makeBasis(axis,across,normal))
    move(t,mid,s)
   }
  }
  updates.push(pose)
  pose(last)
  return links
 }

 // VI. The live cable runs inside a white ceramic race. Turning shoes peel
 // away on one side to reveal its copper return and the luminous channel.
 const way=[new V(0,28,0),new V(0,33,0),new V(.19,36.15,1.46),new V(1.07,38.52,5.71)]
 for(let n=0;n<=84;n++){
  const t=n/84,a=.239+tau*2.282*t, r=9.54+.491*sin(a*2+.8)
  way.push(new V(r*sin(a),40.64+51.57*t,r*cos(a)))
 }
 const track=new T.CatmullRomCurve3(way)
 track.arcLengthDivisions=2400
 const path=track.getSpacedPoints(2400),length=track.getLength()
 function race(s,v){
  if(s<=28){v.set(0,s,0);return}
  const x=Math.min(2400,(s-28)*2400/length),k=Math.min(2399,Math.floor(x))
  v.copy(path[k]).lerp(path[k+1],x-k)
 }
 const wind=chain({p:power,count:26,step:5.568,rail:race,end:28+length,first:5.005,last:5.78,
  build(q,k,d){
   const type=k%7, side=type===1||type===5?-1:1
   box(q,'gun',0,0,-.38,d-.29,3.448,1.919,.302)
   box(q,'black',0,0,.635,d-.441,2.536,.663,.193)
   box(q,'copper',0,0,.946,d-.192,1.711,.391)
   box(q,'lens',0,0,1.17,d-.311,1.309,.27)
   box(q,'ice',0,0,1.312,d-.069,.55,.159)
   box(q,'iron',0,0,-1.297,d-.716,2.628,.489,.137)
   box(q,'black',0,0,-1.527,d-.837,1.979,.199)
   for(const a of [-1,1]){
    beam(q,a>0?'copper':'teal',[-d*.468,a*.469,-1.622],[d*.468,a*.469,-1.622],.239)
   }
   box(q,'white',-.489,0,-1.806,.737,2.407,.486,.107)
   box(q,'gun',-.489,0,-2.047,.399,1.998,.168)
   for(const s of [-1,1]){
    const pad=group(q,'Folding bus wall',0,s*1.28,.332)
    box(pad,s===side?'white':'teal',0,s*.462,.291,d-.784,1.28,1.8,.272)
    box(pad,'iron',0,s*.767,1.247,d-1.033,.399,.283,.092)
    if(s===side){
     for(const x of [-1.314,1.314])box(pad,'nickel',x,s*1.109,.277,.458,.437,1.667)
     box(pad,'copper',0,s*1.238,.44,d-.833,.232,.364)
    }
   }
   for(const s of [-1,1]){
    cyl(q,'iron',s*(d/2-.556),0,0,.519,3.792,12)
    cyl(q,'teal',s*(d/2-.556),0,0,.572,2.387,12)
   }
   globe(q,'iron',d*.5,0,0,1.388)
   lens(q,d*.5,0,1.072,.885,'copper')
   if(type===2||type===6||type===4){
    box(q,'iron',0,0,1.423,1.57,3.9,.678,.26)
    box(q,'teal',0,0,1.792,1.162,3.667,.324,.101)
    lens(q,0,0,1.928,.628,'copper')
   }
   const flap=group(q,'Waveguide shield',0,-side*1.741,-.147)
   box(flap,type===1?'white':'teal',0,-side*.39,-.58,d-1.228,2.66,1.475,.322)
   stack(flap,0,-side*1.148,.218,2.442,.973,3)
   return (t,v)=>flap.rotation.x=-side*lerp(1.423,.161,ramp(v.y,38.8,46.6))
  }
 })
 const hub=group(power,'Hollow field rotor')
 shaft(hub,62,4.283,3.637,2)
 for(const [k,{q}] of wind.entries()){
  if(![0,3,7,10,14,18,22,25].includes(k))continue
  const {x,y,z}=q.position
  const reach=Math.hypot(x,z)
  const a=group(hub,'Induction pedestal',0,y-34,0,Math.atan2(x,z))
  box(a,'gun',0,0,4.27,2.566,4.908,.898,.191)
  box(a,'nickel',0,0,4.758,1.817,3.658,.248)
  for(let m=0;m<4;m++){
   const carriage=group(a,'Transfer cylinder')
   box(carriage,m===3?'teal':m===0?'copper':'iron',0,0,0,2.33-.328*m,3.91-.504*m,1.635,.192)
   if(m===3)box(carriage,'gun',0,0,.623,2.669,3.622,.951,.187)
   updates.push(t=>carriage.position.z=3.543+(reach-4.5)*(m+1)/4*ramp(t,5.844+.058*(1-k/25),5.931+.069*(1-k/25)))
  }
 }
 updates.push(t=>hub.position.y=-62+96*ramp(t,5.555,5.967))
 // The shoe catches the emerging chain at the lower turn until the
 // full-height rotor can run up behind it and lock all eight pedestals.
 const shoe=group(power,'Chain saddle')
 box(shoe,'gun',0,.21,0,5.54,1.098,2.126,.28)
 for(const s of [-1,1]){
  beam(shoe,'iron',[s*1.955,.47,0],[s*1.955,6.126,3.201],.81,1.331)
  beam(shoe,'teal',[s*1.955,.49,.57],[s*1.955,6.436,3.69],.47,.571)
 }
 cyl(shoe,'gun',0,5.699,3.078,1.153,5.563,20).rotation.z=PI/2
 for(const s of [-1,1])cyl(shoe,'copper',s*2.549,5.699,3.078,1.22,.432,20).rotation.z=PI/2
 updates.push(t=>{
  const f=ramp(t,5.118,5.204)
  shoe.position.set(3.143*f,lerp(-7.1,34.24,ramp(t,5,5.121)),lerp(-1.379,5.046,f))
  shoe.rotation.y=.421*f
 })

 // VII. Separate derricks land at the transfer seat. The far tanks go
 // first and the angled counterweight is last. Each tank is a single
 // closed vessel or an insulated pair, never a scaled-up seed.
 const riser=group(cooler,'Refrigerant header')
 shaft(riser,79,3.067,2.576,4)
 // The header emerges as a packed column. Its longitudinal keys come
 // out in banks from the head down, extending the thrust bearing beyond
 // the narrower guide within the lower field winding.
 for(let k=0;k<12;k++){
  const root=group(riser,'Load key',0,0,0,k*PI/6+.31)
  const drive=k%3===0, service=k===2||k===5||k===9
  const breakAt=27.42+[1.23,12.04,3.16,6.27,2.03][k%5]
  for(const [i,lo,hi,r] of [[0,4,breakAt,4.194],[1,breakAt,59.36,4.724],
   [2,59.36,67.15,5.59],[3,67.15,78.96,6.788]]){
   const height=hi-lo, at=(hi+lo)/2
   const start=6.838+(3-i)*.023+.003*(k%4)
   const block=group(root,'Column expansion',0,at)
   const face=group(block,'Key face')
   const width=i<2?2.231:2.882
   box(block,'gun',0,0,0,2.267,height-.107,2.951,.193)
   box(face,'iron',0,0,0,width,height-.238,2.529,.157)
   if(i===3){
    box(face,drive?'teal':'gun',0,-.281,1.35,width,8.747,1.349,.294)
    stack(face,0,-.817,2.137,width*.856,5.815,7)
    for(const [y,paint] of [[-4.69,'iron'],[4.556,'white']]){
     box(face,paint,0,y,1.453,3.175,1.693,2.043,.281)
     box(face,'black',0,y,2.456,2.355,.751,.237)
     box(face,y>0?'ice':'copper',0,y,2.58,1.934,.294,.099)
    }
   }else if(i===2){
    box(face,'teal',0,0,1.377,width,6.583,1.102,.289)
    lens(face,0,.639,1.933,1.161,'copper')
    box(face,'gun',0,-2.237,1.773,2.679,.711,.66)
   }else if((service&&i===1)||drive){
    box(face,'black',0,0,1.368,2.164,height-.711,.712)
    for(const a of [-1,1]){
     cyl(face,a<0?'nickel':'copper',a*.502,0,1.742,.356,height-.88,12)
     for(const y of [1.548-height/2,height*.11,height/2-1.563])
      cyl(face,'iron',a*.502,y,1.742,.436,1.317,12)
    }
    stack(face,0,(k%2?1:-1)*height*.173,1.97,2.039,7.345,9)
   }else{
    box(face,k%2?'white':'teal',0,0,1.333,width*.936,height-1.416,1.09,.283)
    box(face,'gun',-.273,0,1.838,.988,height-.971,.279)
    box(face,k===1?'ice':'nickel',-.272,0,1.96,.324,height-3.371,.163)
    for(const a of [-1,1])box(face,'iron',0,a*(height*.5-1.661),1.695,2.362,1.533,.857,.237)
   }
   updates.push(t=>{
    const f=ramp(t,start,start+.069)
    // The deepest key runs in the outer socket of the intermediate one.
    block.position.z=lerp(.624,Math.min(4.382,r-.419),f)
    face.position.z=lerp(-.373,r-Math.min(4.382,r-.419),f)
   })
  }
 }
 const banks=[
  [-1.791,27.4,1.061,.021,45.3,'teal'],
  [-1.217,20.4,.742,.064,54.4,'white'],
  [-.636,14.1,.94,.117,41.8,'teal'],
  [-.065,11.719,.531,.067,54.77,'white'],
  [1.424,20.8,.973,-.219,45.81,'teal']
 ]
 for(const [i,[angle,L,swing,lean,H,colour]] of banks.entries()){
  const deck=group(cooler,'Tank carriage',0,0,0,angle)
  const foot=group(deck,'Delivery shoe')
  const arm=group(foot,'Feed arm')
  const tank=group(arm,'Cryostat',0,L,0)
  const r=i===2?2.606:2.934
  const twin=i===0||i===3
  box(foot,'iron',0,-.216,0,2.197,1.611,2.704,.221)
  for(const a of [-1,1])cyl(foot,a>0?'teal':'copper',a,0,0,.955,.411,20).rotation.z=PI/2
  box(arm,'gun',0,L/2,0,1.814,L,2.571,.339)
  for(const a of [-1,1]){
   box(arm,'teal',a*.924,L/2,.28,.441,L-2.37,1.653,.15)
   cyl(arm,'copper',a*.86,L/2,-.921,.305,L-2,14)
   for(const y of [1.287,L*.641,L-1.118])box(arm,'iron',0,y,0,2.45,.887,2.693,.142)
  }
  cyl(arm,'iron',0,L,0,1.344,4.661,20).rotation.z=PI/2
  cyl(tank,'gun',0,H*.5,0,1.568,H,20)
  if(twin){
   const m=H*(i?.381:.572)
   capsule(tank,colour,(1.87+m-.61)/2,m-2.48,r)
   capsule(tank,i?'teal':'white',(m+.61+H-1.01)/2,H-m-1.62,r*.97)
   cyl(tank,'copper',0,m,0,2.159,.863,24)
  }else capsule(tank,colour,(H+1.04)/2,H-3.187,r)
  const dial=group(tank,'Sight glass',0,0,0,-angle+.32+(i-2)*.097)
  for(const a of [-1,1]){
   const x=a*r*.662,z=r*.821
   pipe(dial,a<0?'copper':'nickel',[[x*.36,1.151,.61],[x,2.524,z],[x,4.312,z],
    [x,H-3.337,z],[x,H-1.612,z-.076],[x*.24,H-.699,.811]],.187)
   for(const y of [4.842,H*.47,H-4.33])cyl(dial,'gun',x,y,z,.273,.866,12)
  }
  const gauge=H*(twin?.203:.399),gY=H*(twin?(i?.692:.318):.585)
  box(dial,'iron',0,gY,r-.099,1.063,gauge,.596,.157)
  box(dial,'black',0,gY,r+.239,.797,gauge-.527,.183)
  box(dial,'ice',0,gY-gauge*.063,r+.343,.292,gauge*.662,.081)
  for(let k=0;k<6;k++)box(dial,'nickel',-.332,gY+gauge*(k-2.5)*.141,r+.353,.174,.137,.078)
  for(const f of twin?[.741]:[.208,.814]){
   cyl(tank,'gun',0,H*f,0,r+.128,1.653,24)
   cyl(tank,'nickel',0,H*f,0,r+.162,.749,24)
   cyl(tank,'copper',0,H*f+.439,0,r+.172,.146,24)
  }
  cyl(tank,'iron',0,H-.328,0,1.903,1.169,20)
  cyl(tank,'teal',0,H+.144,0,1.642,.582,20)
  cyl(tank,'ice',0,H+.458,0,1.108,.135,24)
  const s=6+.131*i, d=3.987
  // The secondary coolant returns pull out of two pockets on the side
  // of each cylinder. Every pipe is locked to a pair of rigid saddles.
  for(const a of [-1,1]){
   const y0=H*(a===1?.169:.36), y1=H*(a===1?.743:.879)
   const height=y1-y0
   const radiator=group(dial,'Coolant return',a*1.773,(y0+y1)/2,.693)
   const wing=(i===0||i===4)&&a===(i===4?1:-1)
   const w=wing?2.796:1.367
   const extension=wing?4.197:2.191
   box(radiator,'gun',0,0,0,w,height,1.497,.217)
   if(wing){
    box(radiator,'iron',0,0,.733,w*.94,height-1.19,.61,.157)
    stack(radiator,0,0,1.017,w*.883,height*.862,17,'nickel')
   }else{
    cyl(radiator,i%2?'teal':'iron',0,0,.623,.572,height-.211,12)
    cyl(radiator,'copper',0,0,1.077,.251,height-1,12)
    for(const y of [-height*.42,.681,height*.351])box(radiator,'nickel',0,y,.849,1.42,.674,1.067,.117)
   }
   for(const b of [-1,1]){
    const y=b*(height*.5-.584)
    box(radiator,'iron',-a*1.372,y,0,3.958,1.126,1.592,.155)
    box(radiator,'teal',-a*1.416,y,.83,3.233,.688,.348)
    pipe(radiator,'copper',[[-a*3.107,y,.217],[-a*2.903,y,1.311],[-a*2.294,y,1.627],
     [-a*.817,y,1.627],[0,y-b*.547,1.542],[0,y-b*1.411,1.026]],.212)
   }
   updates.push(t=>radiator.position.x=a*(1.003+extension*ramp(t,s+.254,s+.343)))
  }
  updates.push(t=>{
   const f=ramp(t,s+.188,s+.281)
   deck.position.y=lerp(-L-H-1,97.022,ramp(t,s,s+.192))
   foot.position.z=d*ramp(t,s+.19,s+.227)
   arm.rotation.x=swing*f
   tank.rotation.x=-(swing-lean)*f
  })
  const h=H*(twin?.741:.814),y=1.022+L*cos(swing)+h*cos(lean)
  const distance=d+L*sin(swing)+h*sin(lean)
  const saddle=group(riser,'Return valve',0,y,0,angle)
  const n=Math.ceil((distance-4)/4.72)
  // Swing the nested beam out before unlocking the telescopic stages.
  const boom=group(saddle,'Header jib',0,0,2.484)
  for(let k=0;k<n;k++){
   const piston=group(boom,'Sliding plunger')
   box(piston,k===0?'teal':k===n-1?'copper':'iron',0,2.847,0,1.837-k*.201,5.706,1.498-k*.183,.183)
   box(piston,'gun',0,5.314,0,1.945-k*.201,.653,1.542-k*.183)
   updates.push(t=>piston.position.y=k/Math.max(n-1,1)*(distance-9.262)*ramp(t,6.932+.008*i,6.994+.001*i))
  }
  updates.push(t=>boom.rotation.x=PI*.5*ramp(t,6.857+.009*i,6.932+.008*i))
 }
 updates.push(t=>riser.position.y=-79+175*ramp(t,6.648,6.907))

 // VIII. A two-rail rolling cradle puts the bottom tangent of the orbital
 // rail 15 m to starboard. The orbit is a 113 m centreline diameter ring.
 orbit.rotation.y=.32
 const radius=56.5, bend=15, shoulder=187.5, bendEnd=shoulder+bend*PI*.5
 const count=40, step=2*radius*sin(PI/count)
 const cradle=group(orbit,'Deflection frame')
 band(cradle,'iron',2.134,2.529,2.171,4.268)
 band(cradle,'teal',1.44,2.55,2.393,1.893)
 // The foot of the fork seats on a split, double-row thrust bearing.
 // Keep a transverse gap around the chain's vertical feed.
 for(let k=0;k<14;k++){
  const stage=group(cradle,'Thrust race',0,2.377,0,(k+.5)*tau/14)
  const bridge=group(stage,'Radial socket')
  const block=group(bridge,'Shoe')
  box(bridge,'iron',0,0,0,2.236,4.682,3.583,.16)
  box(block,'gun',0,0,0,2.865,4.476,3.286,.244)
  box(block,k%3?'teal':'iron',0,-.057,1.614,2.811,3.039,.708,.211)
  box(block,'black',0,.151,1.931,1.976,1.54,.369,.123)
  for(const s of [-1,1]){
   box(block,s===1?'nickel':'copper',0,s*1.744,1.462,2.928,.466,.955)
   cyl(block,'nickel',s*.527,.104,2.114,.252,.322,8).rotation.x=PI/2
  }
  updates.push(t=>{
   const f=ramp(t,7.164+.002*k,7.246+.002*k)
   bridge.position.z=3.83*f
   block.position.z=-.445+2.739*f
  })
 }
 for(const s of [-1,1]){
  const mount=group(cradle,'Roller carrier')
  const arm=group(mount,'Raking boom',0,10.697,0)
  const cross=group(arm,'Brace',0,21.271,0)
  box(mount,'gun',0,1.265,-s*.523,2.46,2.408,1.898,.237)
  const cheek=group(mount,'Over-centre lock')
  box(cheek,'iron',0,6.396,0,2.117,11.369,.945,.267)
  box(cheek,'teal',0,6.644,s*.452,1.52,9.747,.344,.134)
  cyl(cheek,'nickel',0,6.461,s*.677,.229,10.255,12)
  for(const y of [1.592,10.674]){
   box(cheek,'gun',-.851,y,0,3.49,1.409,1.183,.117)
   cyl(cheek,'copper',0,y,0,.918,1.659,16).rotation.x=PI/2
  }
  const strut=group(arm,'External bus')
  box(strut,'gun',0,10.164,0,1.743,17.972,1.199,.209)
  stack(strut,0,10.369,.577,1.686,11.738,10)
  for(const y of [2.671,17.847]){
   box(strut,'iron',-.862,y,0,3.612,2.158,1.346,.227)
   box(strut,'teal',-.862,y,.663,3.343,1.341,.383,.197)
  }
  box(mount,'gun',0,6.193,0,2.726,12.318,1.086,.137)
  box(mount,'teal',0,6.432,s*.516,1.892,11.817,.314)
  cyl(mount,'iron',0,10.697,0,1.313,1.111,20).rotation.x=PI/2
  lens(mount,0,10.697,.528,.976,'copper')
  box(arm,'iron',0,10.643,0,2.606,21.292,1.113,.288)
  box(arm,'teal',0,10.663,s*.562,1.767,19.209,.309,.107)
  box(arm,'gun',0,10.663,s*.739,.637,17.334,.115)
  box(arm,'ice',0,10.663,s*.806,.311,15.027,.085)
  for(const a of [-1,1])cyl(arm,'copper',a*1.238,10.424,0,.198,19.22,12)
  box(cross,'gun',0,1.31,0,2.53,4.822,1.33,.221)
  lens(cross,0,1.311,.624,1.061)
  updates.push(t=>{
   const f=ramp(t,7.168,7.331)
   mount.position.z=s*3.08*f
   cheek.position.x=lerp(.296,2.407,ramp(t,7.217,7.349))
   strut.position.x=lerp(.391,2.231,ramp(t,7.249,7.364))
   arm.rotation.z=-PI*.25*f
   cross.rotation.z=-arm.rotation.z
  })
 }
 // A forked rolling yoke carries the orbit at two additional pins. The
 // lower members come out in a straight line. First the pedestal clears
 // the receiver, then the left counterweight swings out and the long
 // starboard arm sets the guide angle. The jaws close after the last link.
 function spar(parent,name,L,sign,front,openAt,paint){
  const boom=group(parent,name)
  box(boom,'gun',0,L*.5,0,2.917,L+.424,2.113,.329)
  box(boom,paint,0,L*.5,front*.983,2.576,L-1.865,.583,.241)
  box(boom,'black',0,L*.5,front*1.297,1.734,L-2.407,.226)
  for(const side of [-1,1]){
   const flank=group(boom,'Fork web')
   box(flank,'iron',0,L*.5,0,2.35,L-.337,2.334,.28)
   box(flank,side===sign?'teal':'white',0,L*.491,front*1.07,2.064,L-2.663,.672,.158)
   box(flank,'gun',side*.412,L*.494,front*1.421,.705,L-4.573,.312)
   if(front===1&&side===sign)stack(flank,0,L*.582,1.405,1.834,L*.359,7)
   for(const y of [1.618,L-1.618]){
    box(flank,'gun',0,y,0,2.491,1.761,2.562,.203)
    box(flank,'nickel',0,y,front*1.223,2.186,.742,.538,.103)
   }
   cyl(boom,side>0?'copper':'nickel',side*.451,L*.5,front*1.434,.307,L-1.317,12)
   for(const y of [L*.268,L*.733])cyl(boom,'iron',side*.45,y,front*1.434,.375,.751,12)
   updates.push(t=>flank.position.x=side*2.335*ramp(t,openAt,openAt+.084))
  }
  return boom
 }
 function axle(p,front,openAt,c){
  // Wide split races. The shoes park behind the axle disk for transit.
  cyl(p,'black',0,0,0,1.764,2.888,20).rotation.x=PI*.5
  const cap=group(p,'Axle cover')
  lens(cap,0,0,0,2.056,c)
  for(let k=0;k<8;k++){
   const a=k*PI*.25
   const shoe=group(p,'Bearing block')
   shoe.rotation.z=-a
   box(shoe,'gun',0,0,0,2.628,2.677,2.652,.253)
   box(shoe,k%2?c:'iron',0,0,front*1.227,2.26,2.184,.726,.195)
   cyl(shoe,'nickel',0,0,front*1.673,.41,.248,8).rotation.x=PI*.5
   updates.push(t=>{
    const d=2.631*ramp(t,openAt,openAt+.089)
    shoe.position.set(sin(a)*d,cos(a)*d,0)
   })
  }
  updates.push(t=>cap.position.z=1.969*front*ramp(t,openAt,openAt+.102))
 }
 for(const side of [-1,1]){
  const left=side<0,theta=side*PI/5,delay=left?0:.058
  const baseX=side*4.827, baseY=6.212
  const elbowX=left?-19.51:31.076,elbowY=left?14.886:13.227
  const pinX=15+62.613*sin(theta),pinY=84-62.613*cos(theta)
  const l0=Math.hypot(elbowX-baseX,elbowY-baseY)
  const l1=Math.hypot(pinX-elbowX,pinY-elbowY)
  const a0=-Math.atan2(elbowX-baseX,elbowY-baseY)
  const a1=-Math.atan2(pinX-elbowX,pinY-elbowY)
  for(const front of [-1,1]){
   const foot=group(cradle,'Split saddle')
   const lower=spar(foot,'Transverse girder',l0,side,front,7.25+delay,'teal')
   const hinge=group(lower,'Offset bearing',0,l0)
   const upper=spar(hinge,'Rolling arm',l1,side,front,7.321+delay,'white')
   const seat=group(upper,'Arc support',0,l1)
   const vise=group(seat,'Locking caliper')
   const footCar=group(foot,'Load distributor')
   box(footCar,'gun',0,0,0,2.182,11.861,2.345,.332)
   box(footCar,'teal',0,.382,front*1.127,1.98,9.663,.671,.222)
   for(const y of [-4.676,4.776])box(footCar,'nickel',0,y,front*1.029,2.271,.84,.712)
   axle(hinge,front,7.298+delay,'copper')
   axle(foot,front,7.21+delay,'teal')
   // Two tangential jaws bridge three adjacent links. While the chain is
   // moving their guides stay behind the race, off the live conductors.
   for(const a of [-1,1]){
    const bracket=group(vise,'Bridge clamp')
    box(bracket,'iron',0,4.441,0,2.76,9.36,2.542,.307)
    box(bracket,'teal',0,4.673,front*1.189,2.345,7.641,.748,.238)
    box(bracket,'gun',0,4.944,front*1.543,.956,6.86,.382)
    box(bracket,'ice',0,4.631,front*1.738,.334,5.316,.108)
    const tooth=group(bracket,'Catch pivot',0,8.102)
    box(tooth,'gun',0,0,0,2.996,3.631,2.637,.321)
    box(tooth,'white',0,.236,-front*.851,2.761,2.417,1.422,.252)
    cyl(tooth,'copper',0,0,front*1.251,1.327,.636,16).rotation.x=PI/2
    cyl(tooth,'black',0,0,front*1.584,.806,.188,16).rotation.x=PI/2
    updates.push(t=>{
     const f=ramp(t,7.512+delay,7.687+delay)
     bracket.rotation.z=-a*1.499*f
     tooth.rotation.y=a*.681*ramp(t,7.806+delay,7.924+delay)
    })
   }
   axle(vise,front,7.586+delay,'teal')
   updates.push(t=>{
    const spread=ramp(t,7.16,7.24)
    const unfold=ramp(t,7.186+delay,7.358+delay)
    const tilt=ramp(t,7.237+delay,7.431+delay)
    const close=ramp(t,7.739+delay,7.864+delay)
    foot.position.set(baseX*spread,baseY,front*3.383*spread)
    footCar.position.x=-side*1.217*spread
    lower.rotation.z=a0*unfold
    upper.rotation.z=(a1-a0)*tilt
    seat.rotation.z=(theta-a1)*tilt
    vise.position.y=4.247*close
    vise.position.z=front*(1.157*tilt-1.482*close)
   })
   // Six return weights fold off the short arm to offset both the
   // loaded magazine and the starboard displacement of the beam line.
   if(left){
    const tail=group(hinge,'Counterweight runner')
    box(tail,'iron',0,7.676,0,2.359,16.583,2.183,.231)
    box(tail,'copper',0,7.982,front*1.093,1.785,14.718,.469,.149)
    for(let n=0;n<3;n++){
     const pendulum=group(tail,'Ballast pivot',0,6.346+4.162*n)
     box(pendulum,'gun',0,4.12,0,2.58,9.661,2.266,.312)
     for(const a of [-1,1]){
      const weight=group(pendulum,'Weight half')
      box(weight,n===1?'iron':'teal',0,4.371,0,2.044,8.868,2.436,.251)
      box(weight,'gun',0,4.334,front*1.165,1.787,6.002,.524,.14)
      box(weight,n===1?'copper':'nickel',0,4.247,front*1.447,1.531,1.133,.134)
      updates.push(t=>weight.position.x=a*.994*ramp(t,7.489+n*.034,7.631+n*.034))
     }
     cyl(pendulum,'copper',0,.236,0,1.467,2.745,16).rotation.x=PI/2
     updates.push(t=>pendulum.rotation.z=1.392*ramp(t,7.412+n*.035,7.657+n*.035))
    }
    updates.push(t=>tail.rotation.z=(1.691-a0)*ramp(t,7.276,7.441))
   }
  }
 }
 updates.push(t=>cradle.position.y=lerp(-73.21,175,ramp(t,7,7.172)))
 function guide(s,p){
  if(s<=shoulder)p.set(0,s,0)
  else if(s<=bendEnd){
   const a=(s-shoulder)/bend
   p.set(bend*(1-cos(a)),shoulder+bend*sin(a),0)
  }else{
   const a=(s-bendEnd)/radius
   p.set(bend+radius*sin(a),259-radius*cos(a),0)
  }
 }

 // The first optical arm brings up a cartridge, which tips 90 degrees to
 // face the observer once it reaches the shared focus. Its leaves unfold
 // from the axis, exposing the concave lens and its two charge rings.
 function objective(p){
  const lensBarrel=group(p,'Objective')
  cyl(lensBarrel,'gun',0,0,0,1.784,7.308,24)
  for(const [c,y,r,h] of [['copper',-3.346,1.971,.637],['white',1.418,2.026,2.493],
   ['teal',3.023,2.114,1.108],['iron',3.703,1.987,.72],['ice',4.067,1.622,.174]])
   cyl(lensBarrel,c,0,y,0,r,h,24)
  const optic=group(lensBarrel,'Projector')
  for(const [c,y,r,h] of [['black',0,1.46,2.872],['nickel',1.442,1.577,.323],
   ['teal',1.721,1.672,.411],['lens',1.983,1.419,.32],['ice',2.123,1.038,.238]])
   cyl(optic,c,0,y,0,r,h,32)
  globe(optic,'ice',0,2.164,0,.706)
  for(let i=0;i<10;i++){
   const base=group(lensBarrel,'Focusing shoe',0,2.27,0,i*tau/10)
   const leaf=group(base,'Optical leaf',0,0,1.439)
   box(leaf,i%3===0?'teal':'white',0,-2.726,0,.976,5.607,.993,.163)
   box(leaf,'gun',0,-3.211,.517,.738,4.339,.163)
   box(leaf,'ice',0,-3.411,.615,.219,3.218,.071)
   const end=group(leaf,'Condenser')
   box(end,'iron',0,-3.612,0,1.163,4.672,1.122,.213)
   cyl(end,'copper',0,-5.173,0,.745,1.212,12)
   lens(end,0,-5.334,.717,.637)
   const rim=group(leaf,'Objective rim')
   box(rim,'gun',0,0,0,6.058,2.164,1.784,.241)
   box(rim,i%3===0?'white':'teal',0,0,.868,5.871,1.76,.557,.221)
   box(rim,'black',0,0,1.149,5.743,.908,.263)
   box(rim,'ice',0,0,1.283,5.841,.491,.119)
   for(const a of [-1,1]){
    box(rim,'nickel',a*2.659,0,.042,.469,2.274,1.971,.179)
   }
   updates.push(t=>{
    leaf.rotation.x=-PI*.5*ramp(t,7.931+.003*i,7.981+.002*i)
    end.position.y=-3.218*ramp(t,7.953+.002*i,7.995)
    rim.rotation.z=PI*.5*(1-ramp(t,7.954+i*.001,7.996))
    rim.position.y=lerp(-2.416,-7.867,ramp(t,7.939+i*.001,7.991))
    rim.position.z=lerp(-.876,.621,ramp(t,7.939+i*.001,7.991))
   })
  }
  updates.push(t=>{
   lensBarrel.rotation.x=PI*.5*ramp(t,7.894,7.956)
   optic.position.y=4.134*ramp(t,7.921,7.998)
  })
 }
 function spoke(q,k){
  const node=group(q,'Optical bridge')
  cyl(q,'gun',0,0,0,1.943,2.453,20).rotation.x=PI/2
  lens(q,0,0,1.232,1.863,'copper')
  const main=k===38, reach=radius*cos(PI/count)-(main?0:2.59)
  const start=k===38?7.739:k===11?7.696:7.711
  for(let j=0;j<8;j++){
   const slide=group(node,'Cantilever slide')
   const b=3.276-.254*j
   box(slide,'gun',0,0,0,b,8.398,1.746-.145*j,.198)
   box(slide,j%3===0?'teal':'white',0,0,.87-j*.072,b*.848,7.481,.252,.115)
   box(slide,'black',0,0,1.018-j*.072,b*.486,7.017,.124)
   box(slide,j===7?'ice':'copper',0,0,1.097-j*.072,b*.249,5.817,.072)
   box(slide,'iron',0,3.482,0,b+.168,.786,2.114-j*.145,.179)
   for(const a of [-1,1])cyl(slide,'nickel',a*b*.447,0,.613-j*.07,.131,7.928,10)
   for(const a of [-1,1]){
    const panel=group(slide,'Return spar')
    const span=(a===1?1.977:1.531)-j*.119
    box(panel,a===1?'teal':'iron',0,0,-.126,span,7.837,1.106,.196)
    box(panel,'gun',0,0,.397,span*.719,6.113,.327)
    box(panel,j%3?'nickel':'ice',0,0,.567,span*.259,5.814,.142)
    box(panel,'iron',-a*.279,3.3,-.091,span+.642,.611,1.344,.086)
    updates.push(t=>panel.position.x=a*(b*.5+span*.5-.117)*ramp(t,start+.098+j*.006,start+.188+j*.003))
   }
   updates.push(t=>slide.position.y=(reach-3.845)*(j+1)/8*ramp(t,start+.061+j*.005,start+.177+j*.003))
  }
  updates.push(t=>node.rotation.z=PI*.5*(1-ramp(t,start,start+.082)))
  if(main){
   const carrier=group(node,'Focus pallet')
   objective(carrier)
   updates.push(t=>carrier.position.y=reach*ramp(t,start+.096,start+.198))
  }
 }
 // The pinion and field windings have discrete service breaks. Each
 // spacer slides radially and then the two ends of its jacket part to
 // make the longer outer chord. No scale changes on the return stroke.
 function driveSector(q,k){
  const bearing=group(q,'Field coil support')
  const pack=group(bearing,'Inductor')
  const motor=k===6||k===13||k===24||k===33
  const edge=k===10||k===14||k===28||k===34
  box(bearing,'iron',0,0,0,6.28,2.988,2.439,.236)
  box(bearing,'black',0,0,1.193,5.719,2.222,.503,.218)
  for(let j=-2;j<=2;j++)box(bearing,'copper',j*1.079,0,1.403,.567,2.118,.614,.115)
  box(pack,'gun',0,0,0,7.346,3.09,2.009,.237)
  const shells=[]
  for(const a of [-1,1]){
   const shell=group(pack,'Split shroud')
   shells.push(shell)
   box(shell,edge?'teal':k%5===1?'iron':'white',0,0,0,4.842,2.848,2.443,.336)
   box(shell,'gun',0,-.156,1.104,4.638,1.872,.714,.175)
   box(shell,'teal',0,-.227,1.488,4.255,1.071,.271)
   box(shell,'ice',0,-.227,1.647,4.204,.366,.128)
   box(shell,'copper',a*1.837,.19,1.387,.445,2.244,.679,.079)
  }
  if(motor){
   box(pack,'iron',0,0,.659,3.953,3.177,1.987,.237)
   lens(pack,0,0,1.513,1.623,'copper')
  }
  return (t,v,s)=>{
   // The long-travel left bank waits until it clears the zenith. The
   // short right bank latches as its final rollers sit in the calipers.
   const start=k<16?201:42
   const f=Math.max(ramp(s,bendEnd+start,bendEnd+start+37),ramp(t,7.726,7.814))
   const g=Math.max(ramp(s,bendEnd+start+21,bendEnd+start+66),ramp(t,7.798,7.861))
   bearing.position.y=-4.953*f
   pack.position.y=-(edge?1.421:2.457)*f
   for(let a=0;a<2;a++)shells[a].position.x=(a===0?-1:1)*(1.587+.911*g)
  }
 }
 chain({p:orbit,count,step,rail:guide,end:bendEnd+tau*radius,first:7.058,last:7.758,
  build(q,k,d){
   const focus=k===38||k===11||k===24
   const special=k%5===1, paint=k%9<4?'white':k%9===6?'iron':'teal'
   box(q,'gun',0,0,-.136,d-1.05,3.061,2.384,.277)
   box(q,'teal',0,0,1.067,d-.872,2.93,.507,.131)
   box(q,'black',0,0,1.288,d-.664,1.719,.458)
   box(q,'copper',0,0,1.551,d-.368,1.334,.144)
   box(q,'ice',0,0,1.662,d-.183,.572,.127)
   const journal=group(q,'Ring pin',d/2,0,0)
   cyl(journal,'gun',0,0,0,1.513,3.435,20).rotation.x=PI/2
   lens(journal,0,0,1.693,1.162,'teal')
   cyl(journal,'copper',0,0,-1.726,.922,.221,16).rotation.x=PI/2
   const shutters=[]
   for(const a of [-1,1]){
    const drum=group(q,'Magnet carrier')
    const shield=group(drum,'Magnet cowl')
    const guard=focus&&a>0
    box(drum,'iron',0,0,-.173,d-1.593,2.776,1.718,.351)
    box(shield,a>0?'teal':paint,0,0,.051,d-1.166,2.737,2.187,.352)
    box(shield,'gun',0,a*.417,1.109,d-1.971,1.194,.411,.114)
    box(shield,a>0?'ice':'nickel',0,a*.44,1.356,d-2.242,.423,.137)
    for(const b of [-1,1]){
     box(shield,'iron',b*2.847,-a*.561,1.24,.5,1.811,.422,.091)
     cyl(shield,'copper',b*2.845,a*.536,1.398,.185,.289,10).rotation.x=PI/2
    }
    if(special&&a<0){
     box(shield,'iron',0,0,.755,3.524,3.446,1.645,.285)
     lens(shield,0,0,1.527,1.239,'copper')
    }else if(k%4===2&&a<0)stack(shield,0,0,1.274,3.593,2.312,5)
    shutters.push(f=>{
     const open=f*a*(guard?.42:1)
     drum.position.y=open*1.842
     shield.position.y=open*(special&&a<0?1.537:1.218)
    })
   }
   if(focus)spoke(q,k)
   const drive=(k>=5&&k<=10)||(k>=12&&k<=14)||(k>=23&&k<=28)||(k>=32&&k<=34)
   const moveDrive=drive?driveSector(q,k):null
   return (t,v,s)=>{
    const f=Math.max(ramp(t,7.758,7.831),ramp(s,bendEnd+2,bendEnd+31+4*(k%4)))
    shutters[0](f)
    shutters[1](f)
    if(moveDrive)moveDrive(t,v,s)
   }
  }
 })
 return phase=>{
  for(let i=0;i<updates.length;i++)updates[i](phase)
 }
}
