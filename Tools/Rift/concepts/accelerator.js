// Phase VIII — pressure cannon. Axial delivery, radial extension, two
// hinged returns and a final sliding latch. All transport is rigid.
function accelerator({T,root,group,part,box,cyl,ball,hoop,beam,pipe,PI,ramp,lerp,skin,band}){
 const barrel=group(root,'Orbital pressure cannon')
 barrel.userData.zone=3
 const drives=[],N=12,pitch=2*PI/N,arc=pitch/3
 const motion=(a,b,fn)=>drives.push(t=>fn(ramp(t,a,b)))
 const settle=(u,bias=.84)=>u+bias*u*(1-u)
 function lift(parent,label,y,h,a,b){
  const q=group(parent,label)
  motion(a,b,f=>q.position.y=lerp(-h-1.7,y,settle(f)))
  return q
 }
 // Turned segments use chamfers on the front and side edges. The low
 // segment count here is sufficient for the short plate arcs.
 function face(p,c,a,b,r,R,d,angle=arc){
  const v=Math.min(.09,d*.23,(b-a)*.114)
  const profile=[[r-d,a],[r-v,a],[r,a+v],[R,b-v],[R-v,b],[R-d,b],[r-d,a]]
  const g=new T.LatheGeometry(profile.map(x=>new T.Vector2(...x)),angle>.17?4:2,-angle*.5,angle)
  return part(p,g,c,0,0,0)
 }
 function bolt(p,x,y,z,r,colour='nickel'){
  cyl(p,'black',x,y,z,r,.168,8).rotation.x=PI*.5
  cyl(p,colour,x,y,z+.135,r*.72,.172,6).rotation.x=PI*.5
 }
 function valve(p,y,z,r){
  for(const [c,k,d] of [['gun',1,.22],['nickel',.862,.19],['orange',.706,.171],
   ['black',.51,.132],['ice',.28,.069]]){
   cyl(p,c,0,y,z+d*.5,r*k,d,12).rotation.x=PI/2
   z+=d
  }
 }
 function louvres(p,y,z,w,h,n){
  box(p,'black',0,y,z,w,h,.327,.138)
  for(let k=0;k<n;k++)
   box(p,k===0?'copper':'iron',0,y+(k+.5-n*.5)*h/n,z+.241,w*.949,h*.546/n,.49).rotation.x=-.39
 }
 // The compact neck and head need only a single optical cartridge. It
 // follows the last shoulder through the same feed, below the seated fork.
 const foot=148, neck=13.32, crownHeight=19
 const optic=neck+crownHeight-3
 const liner=lift(barrel,'Feed throat',foot,optic,.559,.648)
 const r=4.517,length=optic-2.15
 cyl(liner,'gun',0,length*.5,0,r,length,32)
 for(const y of [.756,9.41,18.31,length-1.39]){
  cyl(liner,'iron',0,y,0,r+.114,.934,32)
  cyl(liner,'copper',0,y+.519,0,r+.139,.193,32)
 }
 for(let j=0;j<8;j++){
  const q=group(liner,'Drive key',0,0,0,j*PI/4)
  box(q,'black',0,length*.5,r-.06,.699,length-2.602,.241)
  box(q,'nickel',0,length*.5,r+.071,.223,length-3.038,.101)
 }
 // The face of the recessed ceramic optical stop is at Y=177.32.
 cyl(liner,'iron',0,optic-1.235,0,4.416,1.928,40)
 band(liner,'copper',optic-.454,4.644,3.69,.409,48)
 cyl(liner,'lens',0,optic-.154,0,3.705,.308,48)
 for(const [r,s] of [[3.502,.079],[1.837,.132],[.674,.062]])
  hoop(liner,'ice',0,optic-.089,0,r,s,40)
 cyl(liner,'ice',0,optic-.039,0,.472,.076,24)

 // Counterbalanced loading order. Each outgoing saddle has 24 m of clear
 // conveyor behind it so the next packet cannot overrun a docking bay.
 const queue=[0,8,4,11,2,6,1,9,5,10,3,7]
 // The two split rail magazines lead, then their shoulder cassettes.
 const muzzleOrder=[10,4,9,5,11,3,1,7,0,6,2,8]
 function jaw(p,j,m,R){
  const high=j>7
  const lane=j-(high?10:4)
  if(Math.abs(lane)>1||lane&&m!==-lane)return
  const direction=high?1:-1
  const centre=lane===0, last=high&&lane<=0?3:2
  const start=(high?.655:.762)+Math.abs(lane)*.02+(lane<0?.004:0)+(m+1)*.003
  const end=(high?.797:.873)-Math.abs(lane)*.003+m*.001
  const height=(high?[47.82,62.17,40.41]:[35.42,45.64,39.06])[lane+1]
   -(centre?(m<0?5.97:m>0?3.98:0):0)
  const angle=high?-.072:-.038
  const first=16.61,L=16.79
  const step=(height-first-L*Math.cos(angle))/(last-1)
  // The feet of all the nested rails plug into the rotary head. Each
  // travelling heel retains an overlap with the slide immediately below.
  const rack=group(p,'Jaw magazine',0,0,R-.487)
  const strip=(parent,c,stations)=>{
   const pts=[],profile=stations.map(([y,x,z,d])=>{
    const e=Math.min(.18,x*.29,d*.56)
    return [[-x+e,y,z-d],[x-e,y,z-d],[x,y,z-d+e],[x,y,z+d-e],
     [x-e,y,z+d],[-x+e,y,z+d],[-x,y,z+d-e],[-x,y,z-d+e]]
   })
   for(let k=1;k<profile.length;k++){
    const a=profile[k-1],b=profile[k]
    for(let i=0;i<8;i++){
     const h=(i+1)%8
     pts.push(...a[i],...b[i],...a[h],...a[h],...b[i],...b[h])
    }
   }
   const a=profile[0],b=profile[profile.length-1]
   for(let i=1;i<7;i++)pts.push(...a[0],...a[i],...a[i+1],...b[0],...b[i+1],...b[i])
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   geo.computeVertexNormals()
   part(parent,geo,c,0,0,0)
  }
  // Each slide travels with the one below it. The long rail rakes over
  // while its tip extends. The short contact stays upright until its full
  // stroke, then closes towards the bore on the heel bearing.
  const slides=[]
  drives.push(t=>{
   const f=(t-start)/(end-start)
   const lift=settle(ramp(f,0,high?.39:.464),high?.91:.73)
   const rake=angle*settle(high?ramp(f,.302,.91):ramp(f,.704,1))
   const firstSlide=step*settle(ramp(f,high?.22:.374,high&&last===3?.709:.799))
   const tipSlide=step*settle(ramp(f,.553,1),.93)
   const heel=lerp(.349,first,lift)
   for(let k=0;k<slides.length;k++){
    const face=slides[k],run=k===0?0:k===1?firstSlide:firstSlide+tipSlide
    face.position.y=heel+run
    face.position.z=run*Math.tan(rake)-(.163+k*.267)*lift
    face.rotation.x=rake
   }
  })
  for(let k=0;k<last;k++){
   const crown=k===last-1,wide=1.278-.132*k,small=wide-.142
   const face=group(rack,'Sloping recoil slide')
   slides.push(face)
   // Traverse the transverse seam where each rail seats into its heel.
   if(k)face.userData.weld={a:[-wide*.91,.39,.853],b:[wide*.91,.39,.853],
    start:7+end-.008,end:7+end+.026}
   const t0=lerp(start,end,.249+.132*k),t1=lerp(start,end,1-(last-k-1)*.178)
   // Two nested contacts spread towards the bore. The
   // luminous contact surface faces inwards, the actuator faces out.
   for(const a of [1,2]){
    const shoe=group(face,'Contact carrier')
    motion(t0,t1,f=>shoe.position.z=-a*1.189*settle(f))
    const half=wide-.123*a
    strip(shoe,a===2?'iron':'gun',[[0,half,0,.617],[2.134,half,0,.682],
     [L-3.156,half-.14,0,.638],[L-(crown?(2-a)*1.824:.154),half*.741,0,.552]])
    if(lane!==0||centre&&m!==0&&k>0){
     const x=(lane||m)*(half-.049)
     box(shoe,a===2?'iron':'red',x,6.734,0,.279,10.787,1.131,.123)
     if(a===2){
      box(shoe,'black',x+(lane||m)*.154,6.457,0,.099,6.779,.875)
      box(shoe,'ice',x+(lane||m)*.219,6.457,0,.061,5.894,.245)
     }
     for(const y of [1.928,11.477]){
      cyl(shoe,'gun',x+(lane||m)*.191,y,0,.49,.18,12).rotation.z=PI/2
      cyl(shoe,'nickel',x+(lane||m)*.31,y,0,.307,.135,6).rotation.z=PI/2
     }
    }
    if(a===2){
     box(shoe,'copper',0,L*.47,-.659,half*1.384,L*.72,.213)
     box(shoe,'ice',0,L*.475,-.817,half*.617,L*.641,.121)
     for(let h=0;h<4;h++)box(shoe,'nickel',0,2.65+h*3.348,-.836,half*1.79,.404,.291)
    }
   }
   strip(face,'black',[[0,wide,0,.82],[4.045,wide,.026,1.008],
    [12.081,small,.019,.918],[L-(crown?4.41:.491),small,.02,.702]])
   const finish=centre&&(high||m===0)||lane*direction===1?'red':m===-1?'iron':'white'
   strip(face,finish,[[.74,wide*.86,.552,.511],[2.19,wide*.93,.794,.698],
    [9.956,small*.967,.797,.68],[crown?12.397:15.98,small*.741,.59,.508]])
   if(m===0){
    box(face,'gun',0,6.968,1.477,wide*1.206,7.859,.229)
    box(face,'ice',0,6.945,1.628,.383,6.573,.096)
   }else if(lane===0||k===0)louvres(face,6.966,1.449,wide*1.3,6.633,5)
   else for(const y of [2.569,5.719,8.868])bolt(face,0,y,1.474,.264)
   // A bearing at the exposed end of each rail carries a swept quench
   // vane. Length and angle step down along the outside of the long jaw.
   if(centre&&k===last-1&&high){
    // The outside cheek of the long needle has a deep, swept heel.
    // Its ceramic leading edge tapers away before the contact tip.
    strip(face,'red',[[.213,small*.901,1.012,.407],[3.818,small,1.654,1.196],
     [9.071,small*.877,1.507,1.112],[13.533,small*.639,.496,.777],
     [15.114,small*.247,-.422,.416]])
    for(let h=0;h<3;h++)
     beam(face,'black',[-.616,4.063+h*1.181,2.792],[.616,4.654+h*1.181,2.792],.402,.18)
   }else if(high||lane===1||k===0&&centre){
    const l=high?4.094-k*.728:3.316-k*.441
    const fin=group(face,'Quench vane',0,9.97,.797)
    const unlatch=lerp(start,end,(high?.579:.742)+k*.068)
    motion(unlatch,end+.007+.004*k,f=>fin.rotation.x=lerp(PI,2.301+.144*k,settle(f)))
    strip(fin,m===0?'red':'iron',[[0,small*.896,0,.497],[l*.346,small*.873,0,.622],
     [l-.717,small*.728,0,.476],[l,small*.547,0,.277]])
    cyl(fin,'nickel',0,0,0,.674,small*1.966,12).rotation.z=PI/2
    box(fin,'gun',0,l*.526,-.575,small*.911,l*.632,.135)
   }
  }
 }
 // Each bank locks before the next one swings out. The second train
 // waits below the deck while the first pair of doors take their seats.
 const speed=2300
 const levels=[
  // y, height, radius, arrival
  [foot,neck,13.586,.084],[foot+neck,crownHeight,15.521,.331]
 ]
 for(let level=0;level<levels.length;level++){
  const [y,H,R,first]=levels[level]
  const crown=level===1
  for(let j=0;j<N;j++){
   const rank=crown?muzzleOrder.indexOf(j):queue[j]
   const arrive=first+rank*(H+24)/speed
   const sector=group(barrel,'Cartridge lane',0,0,0,j*pitch)
   const q=group(sector,'Axial carrier')
   drives.push(t=>{
    const d=(arrive-t)*speed
    q.position.y=y-(d<=0?0:d<6?d*d/12:d-3)
   })
   const open=arrive,close=arrive+.038+.00057*R
   const shell=group(q,'Travelling saddle')
   const maxDelay=close+.044+(j%4)*.003
   // The inner carriage sets down first, followed by the longer-running
   // outboard slides. They all start with their leading edge inside the bore.
   const extend=(node,travel)=>drives.push(t=>{
    const lead=Math.min(7.382,travel)
    node.position.z=lead*settle(ramp(t,open,open+.0051))
      +(travel-lead)*settle(ramp(t,open+.0051,close))-travel
   })
   const gap=crown?6.715:5.177
   const M=Math.ceil((R-gap)/3.65)
   // Rigid nested radial shoes keep every carrier seated as it unfurls.
   // The last course uses three parallel runs to close the full crown
   // deck right up to the 13.4 m clear aperture.
   for(const m of [-1,0,1]){
    const rail=group(q,'Radial guide',0,0,0,m*arc)
    for(let k=0;k<M;k++){
     const radius=gap+(R-gap)*(k+1)/M
     const length=(R-gap)/M+.088
     const carriage=group(rail,'Nested radial shoe')
     const base=crown?H-3.06+k*.143:.044+k*.202
     face(carriage,k%2?'iron':'gun',base,base+1.482,radius,radius,length,arc+.001)
     if(k>=M-2){
      face(carriage,'gun',0,crown?1.797:base+.161,radius,radius,length,arc+.0004)
     }
     if(crown){
      face(carriage,k===0?'copper':k===2?'black':k===M-1?'white':'iron',
       base+1.469,base+1.924,radius,radius,length)
      face(carriage,k===0?'ice':k===M-2?'orange':'gun',base+1.916,base+2.024,
       radius-.154,radius-.154,k===0?.52:.24)
      if(k===1||k===4){
       cyl(carriage,'black',0,base+1.986,radius-1.218,.29,.151,12)
       cyl(carriage,'silver',0,base+2.089,radius-1.218,.183,.147,6)
      }
      if(!k){
       face(carriage,'black',.062,base+1.581,radius,radius,length)
       face(carriage,'ice',H-5.329,H-4.719,gap+.18,gap+.18,.277)
       face(carriage,'nickel',H-3.883,H-3.359,gap+.19,gap+.19,.261)
      }
     }else{
      if(k===0&&m===0){
       face(carriage,'gun',.012,H-.018,gap+.694,gap+.694,.697,pitch-.001)
       for(const h of [1.313,H-1.726]){
        face(carriage,'iron',h,h+.738,gap+.13,gap+.13,.301,pitch-.001)
        face(carriage,'copper',h+.357,h+.491,gap+.024,gap+.024,.231,pitch-.001)
       }
      }
      face(carriage,k===0?'orange':'nickel',base+1.461,base+1.731,
       radius-.151,radius-.151,length-.333)
      if(!m)face(carriage,'iron',H-2.842+k*.128,H-1.597+k*.128,radius,radius,length)
     }
     extend(carriage,radius-length*.5)
    }
   }
   extend(shell,R-.334)
   // The two leaves fold back against the saddle on long hinge pins.
   // Their absolute radial curvature never changes during the stroke.
   for(const m of [0,-1,1]){
    let p=shell
    if(m){
     const x=R*Math.sin(m*arc*.5),z=R*Math.cos(arc*.5)
     const joint=group(shell,'Roller hinge',x,0,z)
     const arm=group(joint,'Return cheek',-x,0,-z)
     p=group(arm,'Curved facing',0,0,0,m*arc)
     // Catch the neck in pairs. Each crown cheek follows the centre
     // of its own saddle, opening the shoulder side first.
     let begin=close,stop=maxDelay
     if(!crown){
      begin=close+(rank%2===0?(H+24)/speed:0)
      stop=begin+.029
     }else{
      begin=close-(m>0?.005:.012)
      stop=rank<6?close+.025:maxDelay-(m>0?0:.017)
     }
     const tooth=(rank*7+level*3+(m>0?5:0))%11
     const edge=m*R*Math.sin(arc/2)
     p.userData.weld={a:[edge,.82,R+.42],b:[edge,H-.55,R+(crown?1.36:1.6)],start:7+stop-.012,end:7+stop+.021}
     motion(begin+.00058*tooth,stop,f=>joint.rotation.y=m*1.638*(1-settle(f,.72+tooth*.026)))
     cyl(shell,'iron',x,H*.5,z-.368,.218,H-.849,10)
     for(const Y of [1.54,H*.59,H-1.614])cyl(shell,'nickel',x,Y,z-.368,.269,.931,10)
    }
    const W=R*arc
    const wrap=(c,a,b,r,t,d=.63,angle=arc-.003)=>face(p,c,a,b,R+r,R+t,d,angle)
    // Full backed wall, plus the rebates between adjacent courses.
    wrap('black',.003,H,-.147,-.147,1.123,arc+.0007)
    if(!crown){
     // A single flared thrust collar replaces the long stack of casings.
     // Interrupted copper windings stay exposed between the load plates.
     wrap('iron',.005,1.657,-.059,.536,1.273)
     wrap('gun',1.662,3.639,.45,.461)
     wrap('ice',2.221,2.627,.572,.572)
     wrap('gun',3.61,10.11,.172,.172)
     if(m===1||[1,4,9,10].includes(j)){
      for(let k=0;k<4;k++)wrap(k===2?'iron':'copper',3.932+1.45*k,4.981+1.45*k,.891,.937,1.128)
     }else{
      wrap(j%4?'white':'orange',3.764,5.811,.303,1.311,1.446)
      wrap(j===0||j===5?'red':j%3?'iron':'white',5.824,9.998,1.314,1.314,1.537)
      if(j===8&&!m)group(p,'Optic sphere seat',0,7.86,R+1.314)
      else if(!m)valve(p,7.86,R+1.334,1.046)
      else louvres(p,7.913,R+1.336,1.844,3.156,4)
     }
     wrap('iron',10.141,11.79,.389,.794,1.124)
     wrap(j%3===1?'red':'iron',11.814,H-.016,.862,1.689,1.956)
    }else{
     jaw(p,j,m,R)
     wrap('black',.005,6.729,-.023,.082)
     for(let k=0;k<4;k++)wrap(k===1?'copper':'iron',.33+k*1.414,1.29+k*1.414,.455,.455,.84)
     wrap('gun',6.109,H-.036,.317,.317)
     wrap('nickel',H-1.11,H-.007,.684,.684)
     const shoe=group(p,'Muzzle dog')
     // The jaw magazines arrive shrouded. Draw the cover down on the
     // seated saddle, let the rail clear, then clamp the exposed heel.
     const lane=j-(j>7?10:4)
     if(!lane||Math.abs(lane)===1&&m===-lane){
      const t0=(j>7?.61:.709)+Math.abs(lane)*.005+(m+1)*.0015
      const seat=(j>7?.854:.887)+Math.abs(lane)*.009+(m+1)*.002
      drives.push(t=>shoe.position.y=-4.161*(settle(ramp(t,t0,t0+.039))-settle(ramp(t,seat,seat+.053))))
     }else motion(close,maxDelay,f=>shoe.position.y=lerp(-4.161,0,settle(f)))
     // Deep shoulders under the two blades, recessed cooling bridges in between.
     const railDistance=Math.abs(j%6-4),underRail=railDistance<=1
     const enamel=underRail?(m?'red':'gun'):(m?'iron':'gun')
     const cut=underRail ? 0 : 2.97
     face(shoe,enamel,6.06,9.211,R+.293,R+1.586,1.654,arc-.004)
     face(shoe,enamel,9.243,H-1.572-cut,R+1.59,R+1.59,1.898,arc-.004)
     if(cut)face(shoe,'black',H-1.538-cut,H-1.57,R+1.59,R+.41,1.23,arc-.004)
     if(m===0){
      box(shoe,'gun',0,13.344,R+1.595,1.896,6.418,.532,.213)
      valve(shoe,14.027,R+1.879,.847)
      box(shoe,'ice',0,11.918,R+1.892,1.324,.377,.211)
     }else for(const t of [10.069,16.404-cut])bolt(shoe,0,t,R+1.627,.403)
    }
   }
  }
 }
 let previous=-1
 function update(phase){
  const t=Math.max(0,Math.min(1,phase-7))
  if(previous===t)return
  previous=t
  for(let k=0;k<drives.length;k++)drives[k](t)
 }
 update(0)
 return update
}
