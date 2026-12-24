// VI • Overtime bus galleries. The feed elevator carries four folded
// quadrants per pass. Each delivery contains its own bore plate, parallel
// links, insulated bus and two curved returns on separate captive slides.
function conduits({T,root,group,part,box,cyl,beam,pipe,PI,ramp,lerp,skin}){
 const zone=group(root,'VI · Armoured power tunnels')
 zone.userData.zone=1
 const turns=[],loads=[],sides=[-1,1]
 const pitch=PI/12,throat=5.43,rim=10.53,span=rim-throat
 const linkLength=Math.hypot(span,.293)
 const folded=Math.asin(1.921/linkLength),open=Math.atan2(span,.293)
 const move=(a,b,fn)=>turns.push({a,b,fn})
 const latch=(u,bias)=>u+bias*u*(1-u)
 function panel(p,c,x,y,z,w,h,d,t=.224){
  const q=box(p,c,x,y,z,w,d,h,t)
  q.rotation.x=PI/2
  return q
 }
 function port(p,c,x,y,z,r,d,n=12){
  const q=cyl(p,c,x,y,z,r,d,n)
  q.rotation.x=PI/2
  return q
 }
 function slab(p,c,pts,z,d){
  const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)))
  const g=new T.ExtrudeGeometry(shape,{depth:d-.057,bevelSegments:1,
   bevelThickness:.0285,bevelSize:.034,curveSegments:1})
  return part(p,g,c,0,0,z+.0285)
 }
 function ribs(p,x,y,z,w,h,n){
  const dy=h/(n+.33)
  box(p,'black',x,y,z,w,h,.097)
  for(let j=0;j<n;j++)
   box(p,j===0?'copper':'iron',x,y+dy*(j-(n-1)/2),z+.09,w*.91,.519*dy,.186).rotation.x=-.26
 }
 function key(p,x,y,z,D){
  for(const [c,r,v,d,n] of [['gun',1,.03,.171,16],['nickel',.841,.112,.094,20],
    ['black',.692,.156,.084,16],['orange',.561,.202,.13,12],['gun',.339,.268,.112,6]])
   port(p,c,x,y,z+v*D,D*r,d*D,n)
  for(let i=0;i<6;i++)port(p,'nickel',x+D*.77*Math.cos(i*PI/3),y+D*.77*Math.sin(i*PI/3),z+D*.17,.054*D,.07*D,6)
 }
 // Segmented Fresnel mirrors on the inside of each insulated runner.
 // The flared faces and their collector lines lie behind the copper lands.
 // Neighbouring leaves complete each reflector as the returns lock.
 function reflectors(p,H,col,upper){
  const backing=col%3===0?5.014:4.97
  const sector=pitch-.009
  const strip=(c,y,h,r,sweep=sector)=>skin(p,c,y,y+h,backing,backing,sweep,backing-r)
  const beam=upper?'ice':'signal'
  const ends=[1.862,H*.454-.785,H*.454+.798,H-1.907]
  for(let i=0;i<4;i+=2){
   const lo=ends[i],hi=ends[i+1]
   const taper=upper?.132:.236
   strip('black',lo,hi-lo,4.946)
   // A shallow, bright run between two independent focusing rings.
   strip((col+i)%4?'glass':'copper',lo+1.039,hi-lo-2.078,4.925,.167)
   strip((col+i)%4?'silver':beam,lo+1.167,hi-lo-2.334,4.911,.029)
   for(const sign of sides){
    const y=sign<0?lo:hi-.955
    const profile=[[4.894,0],[backing,0],[backing,.955],[4.939,.955],
      [4.897,.657],[4.941,.647],[4.897,.349],[4.941,.339],[4.894,0]]
    const points=profile.map(([r,t])=>new T.Vector2(r,y+(sign<0?t:.955-t)))
    if(sign>0)points.reverse()
    part(p,new T.LatheGeometry(points,5,-sector/2,sector),upper?'silver':'gold',0,0,0)
    const v=sign<0?lo+.958:hi-1.038
    strip((col+1)%6===0?'orange':beam,v,.078,4.879,taper)
   }
  }
 }
 // The reflector on the top sill is made of separate radial slides.
 // Its stepped grooves angle inwards to the clear bore. Each slide
 // carries its own exposed collector, witness mark and outer bezel.
 function mirrorRim(p,H,k,j,upper){
  const r=[5.839,6.77,8.255][k],R=[6.614,8.113,9.621][k]
  const y=H-.233-.027*k,arc=pitch-.006
  const points=[[r,y],[R,y],[R,H-.037],[R-.099,H-.037],
   [r+.097,y+.047],[r+.061,H-.117],[r,H-.117],[r,y]]
  part(p,new T.LatheGeometry(points.map(q=>new T.Vector2(...q)),5,-arc/2,arc),
    k===1?'silver':k===0?'trim':'iron',0,0,0)
  skin(p,k===0?'ice':k===1?(upper?'lens':'copper'):'black',H-.149,H-.074,r+.06,r+.06,arc,.081)
  if(k!==0)skin(p,j%4===0?'orange':k===1?'ice':'nickel',H-.077,H-.031,R-.013,R-.013,arc*.849,.099)
 }
 // The same staggered flange profile runs across all three leaves. The
 // faceted outer edge is machined flat at the service-jack elevations.
 function collar(p,base,H,top,index){
  const at=(y,d,c,r,b)=>skin(p,c,y-d/2,y+d/2,r,r,pitch-.001,b)
  const foot=top?2.0:1.032,head=top?H-1.05:H-2.905
  at(foot,1.92,'gun',11.254,1.116)
  at(foot+.653,.357,'nickel',11.446,.36)
  at(foot-.561,.517,'iron',11.425,.48)
  at(foot+.022,.271,index%5===1?'white':'orange',11.32,.196)
  at(head,2.011,'iron',11.2,.983)
  at(head-.66,.441,'gun',11.309,.337)
  at(head-.525,.128,'copper',11.333,.157)
  at(head+.157,.584,'black',11.231,.187)
  at(head+.157,.143,index%7===0?'signal':'trim',11.268,.199)
  if(top){
   at(.462,.878,'iron',10.982,.765)
   at(H-.211,.377,'trim',11.2,.298)
  }else{
   at(H-.948,1.75,'black',10.735,.623)
   for(let i=0;i<3;i++)at(H-.417-.535*i,.315,'copper',10.911,.354)
  }
  if(index%4===0){
   for(const y of [foot,head]){
    panel(p,'gun',0,y,11.364,1.823,1.523,.296,.244)
    panel(p,'iron',0,y,11.503,1.537,1.211,.114,.152)
    for(const x of [-.49,.49])for(const s of sides)port(p,'nickel',x,y+.298*s,11.598,.139,.139,6)
    box(p,'orange',0,y,11.613,.291,1.037,.111)
   }
  }
 }
 // A deep routed power trench. Terminal boxes are offset so the three
 // conductors separate before the elbow, then converge again at the lug.
 function trunk(p,a,b,sign,hot,variant){
  const h=b-a,mid=(a+b)/2,y=a+h*(variant?.37:.64)
  skin(p,'black',a,b,10.408,10.408,.257,.299)
  for(const s of sides){
   box(p,'iron',s*1.22,mid,10.807,.226,h-.087,1.226,.095)
   box(p,s===sign?'white':'trim',s*1.236,mid,11.417,.192,h-.54,.163,.072)
  }
  for(let k=0;k<3;k++){
   const x=sign*(-.719+k*.546)
   const path=[[x,a+.253,10.501],[x,a+1.314,10.646],[x,a+2.157,10.714],
    [x,y-1.384,10.714],[x,y-.713,10.714],[x+.327*sign,y+.76,10.786],
    [x+.327*sign,y+1.417,10.786],[x+.327*sign,b-2.114,10.786],
    [x+.327*sign,b-1.052,10.709],[x+.327*sign,b-.131,10.515]]
   pipe(p,k===2?'nickel':'copper',path,.227)
   if(k===0||hot&&k===1){
    const inset=path.map(([u,v,w])=>[u,v,w+.204])
    pipe(p,hot?'signal':'gold',inset,k?.062:.093)
   }
  }
  for(const c of [a+1.673,y-2.091,y+2.134,b-1.636]){
   panel(p,'gun',0,c,11.061,2.309,.593,.366,.162)
   box(p,'nickel',0,c,11.247,1.988,.196,.087)
   for(const x of [-.827,.827])port(p,'iron',x,c,11.297,.117,.091,6)
  }
  if(hot){
   for(const [lo,hi,x] of [[a+2.35,y-2.532,.94],[y+2.61,b-2.334,-.943]]){
    box(p,'glass',x*sign,(lo+hi)/2,10.817,.272,hi-lo,.437)
    box(p,'signal',x*sign,(lo+hi)/2,11.043,.152,hi-lo-.451,.052)
   }
  }
  // A single heavy removable dog bridges the tunnel above the bent conductors.
  const points=[[-1.28,-1.272],[.78,-.347],[1.302,-.094],[1.301,1.167],[-.991,.297],[-1.28,.091]]
  slab(p,hot?'white':'iron',points.map(([u,v])=>[sign*u,y+v]),11.064,.489)
  beam(p,'orange',[-sign*1.036,y-.757,11.565],[sign*1.061,y+.117,11.565],.194,.067)
  for(const s of sides)port(p,'gun',s*sign*.923,y+s*.406,11.578,.147,.119,6)
 }
 // Large ceramic castings with a raked seam, stepped shoulders and one
 // accessible latch per casting. The uninterrupted areas are deliberate.
 function armour(p,a,b,c,side,cut,style){
  const lo=a+.119,hi=b-.119,h=hi-lo
  const k=side*cut
  const mid=lo+h*[.32,.61,.467,.78][style%4]
  skin(p,'iron',a,b,10.827,10.827,pitch-.001,.437)
  const coat=(low,high,m,d0,d1,z)=>{
   const pts=[[-1.318,low+.363-d0],[ -.947,low-d0*.71],[1.109,low+d0*.82],[1.322,low+.293+d0],
    [1.322,high-.53+d1],[.907,high+d1*.681],[-.97,high-d1*.713],[-1.318,high-.347-d1]]
   slab(p,m,pts,10.644,z-10.644)
  }
  if(style===0){
   coat(lo,hi,c,0,0,11.253)
   for(const y of [lo+.735,hi-.861]){
    box(p,'gun',side*.414,y,11.275,1.048,.523,.081)
    box(p,'orange',side*.414,y,11.314,.526,.29,.073)
   }
   return
  }
  const wide=style===1?1.68:style===3?2.401:.473
  const lower=style===1?'iron':c,upper=style===2?'trim':c
  coat(lo,mid-wide,lower,0,k,11.296)
  coat(mid+wide,hi,upper,k,0,11.366)
  if(wide>1){
   ribs(p,0,mid,10.972,1.748,wide*1.43,wide>2?7:5)
   for(const x of [-1.04,1.04])box(p,'gun',x,mid,11.042,.163,wide*2,.223)
  }else{
   beam(p,'copper',[-1.187,mid-k*.91,10.937],[1.187,mid+k*.91,10.937],.316,.164)
  }
  const y=style===1?hi-1.367:lo+1.462,z=style===1?11.389:11.327
  panel(p,'gun',-.176*side,y,z,1.749,1.141,.103,.196)
  box(p,'orange',-.176*side,y,z+.066,1.184,.328,.076)
  for(const s of sides)port(p,'nickel',s*.68-.176*side,y,z+.078,.106,.114,6)
 }
 function manifold(p,a,b,hand,seatAt){
  const H=b-a
  const y=a+H*(hand<0?.697:.324),centre=y+.503
  const runs=seatAt?[[a,centre-1.064],[centre+1.064,b]]:[[a,b]]
  for(const [l,u] of runs)skin(p,'gun',l,u,10.65,10.65,pitch-.002,.358)
  for(const x of [-.675,.033,.719]){
   const r=x<0?.372:x>0.2?.231:.194
   for(const [l,u] of runs)cyl(p,x<0?'iron':x>0.2?'copper':'nickel',x*hand,(l+u)/2,10.882,r,u-l,14)
   for(const y of [a+2.416,a+H*.467,b-2.141]){
    cyl(p,'gun',x*hand,y,10.882,r+.081,.773,12)
    cyl(p,'orange',x*hand,y+.131,10.882,r+.108,.228,12)
   }
  }
  if(seatAt){
   for(const s of sides){
    panel(p,'trim',s*1.153,centre,11.061,.351,2.156,.653,.089)
    panel(p,'trim',0,centre+1.383*s,11.061,2.654,.663,.653,.114)
   }
   panel(p,'gun',0,y-1.911,11.061,2.654,1.387,.653,.211)
   const seat=group(p,'Power sphere seat',0,centre,9.4)
   const parts=[]
   for(let j=0;j<4;j++){
    const pin=group(p,'Socket ram',0,centre,9.4)
    port(pin,j%2?'nickel':'iron',0,0,-.09,.597-.087*j,.532,20)
    parts.push(pin)
   }
   port(seat,'gun',0,0,.107,.789,.228,32)
   port(seat,'orange',0,0,.263,.623,.156,32)
   port(seat,'nickel',0,0,.368,.472,.088,24)
   move(seatAt+.033,seatAt+.091,u=>{
    const travel=1.53*latch(u,.781)
    seat.position.z=9.4+travel
    for(let j=0;j<4;j++)parts[j].position.z=9.4+travel*j/3
   })
  }else{
   panel(p,'trim',0,y,11.062,2.654,5.132,.646,.335)
   key(p,0,y+.503,11.388,1.013)
  }
  ribs(p,0,y-1.516,11.412,1.915,1.049,4)
 }
 // Individual machine bays. All fittings use the same shallow mounting
 // plane so that the two leaves can still nest on the gallery slide.
 function instrument(p,kind,L,d,code){
  const x=d*.592,u=L*.5,w=Math.min(L-1.277,5.768)
  const y=(L-w-.966)*((code%3)-1)*.319
  if(kind===0){
   // Armoured neutral return. The mark wraps diagonally over the seam.
   const low=(code%2?-.33:.33)*L
   for(const k of [0,1])beam(p,k?'trim':'orange',
     [d*.17,low+.326*k,.365],[d*.996,low+.38+.326*k,.365],k?.077:.249,.06)
  }else if(kind===1){
   // Differential gauge with graduated arc, pointer and two pressure taps.
   const cy=y+w*.19
   panel(p,'gun',x,y,.352,.871,w,.056,.109)
   port(p,'nickel',x,cy,.393,.397,.063,20)
   port(p,'black',x,cy,.426,.329,.026,20)
   for(let i=0;i<9;i++){
    const a=PI*(i-4)*.17
    box(p,i===8?'orange':i===0?'ice':'trim',x+.268*Math.sin(a),cy+.268*Math.cos(a),.444,
     .029,i%2?.048:.091,.024).rotation.z=-a
   }
   const a=.387*(code%7-3)
   beam(p,'orange',[x,cy,.464],[x+.224*Math.sin(a),cy+.224*Math.cos(a),.464],.047,.035)
   port(p,'silver',x,cy,.487,.054,.039,8)
   for(const s of sides){
    const dy=y-w*.281
    box(p,s<0?'copper':'iron',x+s*.17,(cy+dy-.349)*.5,.402,.112,cy-dy-.349,.088)
    port(p,'nickel',x+s*.17,dy,.408,.139,.088,8)
    port(p,s<0?'orange':'black',x+s*.17,dy,.463,.086,.045,6)
   }
  }else if(kind===2){
   // Isolated high-voltage disconnect, ceramic sheds and copper knife.
   panel(p,'black',x,y,.361,.826,w,.052,.12)
   const run=w*.602
   box(p,'copper',x,y,.405,.166,run,.09)
   for(const s of sides){
    const b=y+s*run*.5
    port(p,'iron',x,b,.407,.285,.081,12)
    port(p,'orange',x,b,.465,.162,.064,6)
    for(let i=0;i<3;i++)
     box(p,'white',x,b-s*(.349+i*.131),.428,.511-i*.041,.087,.103)
   }
   box(p,'gun',x,y,.443,.252,run*.246,.085)
   box(p,'ice',x,y,.493,.192,.105,.037)
  }else if(kind===3){
   // Sight glass and calibrated fill gauge on the coolant side.
   const height=w-.493,level=.318+.141*(code%5)
   panel(p,'gun',x,y,.355,.763,w,.081,.144)
   box(p,'glass',x-d*.097,y,.401,.349,height,.053)
   box(p,'ice',x-d*.097,y-(1-level)*height*.5,.433,.225,height*level,.026)
   for(let i=0;i<9;i++)
    box(p,i===7?'orange':'trim',x+d*.197,y+height*(i/10-.4),.413,i%2?.137:.203,.048,.042)
   for(const s of sides)box(p,'nickel',x,y+s*height*.5,.416,.664,.139,.087)
  }else if(kind===4){
   // Purge outlets and quick-release hexagonal caps.
   const count=w<2.93?2:3
   panel(p,'iron',x,y,.35,.86,w,.062,.141)
   for(let i=0;i<count;i++){
    const cy=y+(.5-(i+.5)/count)*w
    port(p,'gun',x,cy,.397,.358,.069,8)
    port(p,i===0?'orange':'nickel',x,cy,.437,.282,.072,8)
    port(p,'black',x,cy,.472,.201,.035,12)
    box(p,'iron',x,cy,.496,.314,.065,.028).rotation.z=-.496
   }
  }else if(kind===5){
   // Reverse-flow vanes in a chamfered service opening.
   panel(p,'gun',x,y,.341,.86,w,.059,.152)
   const n=Math.min(8,Math.floor(w/.389))
   for(let j=0;j<n;j++){
    box(p,j===0?'orange':'trim',x,y+(j-(n-1)*.5)*w/(n+.28),.418,.712,w/(n+.28)*.53,.079).rotation.z=d*.272
   }
  }else if(kind===6){
   const sy=(u-.805)*(code%2?1:-1)
   panel(p,'gun',x,sy,.356,.658,.712,.09,.109)
   box(p,'orange',x,sy,.43,.189,.533,.076).rotation.z=d*.43
  }
 }
 // Each side rack carries a narrow torsion box. Its end lands stay
 // attached to the slide. The three shutter pairs travel on separate
 // vertical pins, folded edge-on into the depth of the return gallery.
 function returns(p,a,b,finish,side,style,hot,far,start,seed,bay){
  const h=b-a,z=10.787
  const cut=[0,[.223,.347,.406,.282,.267,.431][seed],
   [.731,.689,.623,.554,.672,.794][seed],1]
  const sequence=[[0,1,2],[2,1,0],[1,2,0],[2,0,1],[1,0,2],[0,2,1]][seed]
  box(p,'gun',0,(a+b)/2,z-.091,.261,h,.697,.053)
  box(p,'iron',0,(a+b)/2,z+.286,.232,h,.113,.031)
  for(let row=0;row<3;row++){
   const low=a+h*cut[row]+.071,high=a+h*cut[row+1]-.071,L=high-low,y=(low+high)*.5
   const timing=sequence[row]
   const alt=row===1?side:-side
   const lead=far?alt:-alt
   box(p,row===1?'copper':'nickel',0,y,z+.363,.108,L-.352,.071)
   if(hot||style===0)box(p,hot?'ice':'orange',0,y,z+.406,.073,L-.635,.051)
   for(const dir of sides){
    const pivot=group(p,'Folded return',dir*.13,y,z)
    const rack=group(pivot,'Door leaf')
    const axis=.97+((row+seed)%3)*.197
    const code=(29+bay*7+row*11+(dir===side?5:0))%29
    const tint=code===2||code===10?'orange':code===8||code===17?'gun':
      dir===alt&&row===1&&style!==0?(hot?'white':style===1?'iron':'trim'):finish
    // Cast seams rake in opposite directions at the two ends of the bay.
    // Their backs are flat, allowing each skin to nest beside the spine.
    const u=L*.5,bevel=row===1?.49:.268
    const pts=[[.042,-u+.114],[.727,-u+.049],[1.152,-u+bevel],
       [1.152,u-.21],[.892,u-.035],[.046,u-.112]]
    slab(rack,tint,pts.map(([x,v])=>[x*dir,v]),-.015,.361)
    box(rack,'iron',dir*.645,0,-.032,1.089,L-.681,.118,.062)
    box(rack,'gun',dir*1.117,0,.355,.081,L-.986,.102)
    for(const v of [-1,1]){
     const sy=v*(u-.43)
     cyl(pivot,'iron',0,sy,0,.115,.804,12)
     cyl(pivot,'orange',0,sy,.002,.121,.252,12)
     box(p,'gun',dir*.083,y+sy,z+.037,.18,.279,.346,.049)
    }
    if(dir===alt&&row===1&&hot){
     const length=Math.min(L-1.256,row===1?6.376:3.66)
     panel(rack,'black',dir*.594,0,.355,.636,length,.093,.111)
     box(rack,'copper',dir*.442,0,.411,.138,length-.266,.057)
     box(rack,hot?'ice':'trim',dir*.709,0,.412,.17,length-.273,.059)
     for(const v of [-1,1])box(rack,'gun',dir*.584,v*(length*.5-.225),.463,.722,.191,.078)
    }else{
     const kind=row===1?[1,4,5,7,2,0,3,5,1,2,3,6,7][code%13]:
       [7,7,6,0,2,5,7,7,0,4,7,6,3,7,7,0,6,5,7,1,7,0,7,7,6,7,3,2,7][code]
     instrument(rack,kind,L,dir,code)
    }
    const begin=start+.031+.0051*timing+(dir===lead?0:.0061)
    // Fast breakaway, short damping stroke. Retain a little positive
    // lead on one hinge until the other leaf has cleared its rebate.
    const end=Math.min(5.994,begin+.044+.004*((seed+row)%3))
    rack.userData.weld={a:[1.117*dir,-u+.52,.412],b:[1.117*dir,u-.52,.412],start:end-.012,end}
    move(begin,end,u=>{
     pivot.rotation.y=dir*axis*(1-latch(u,.67))
    })
   }
  }
 }
 // Opening a guide first frees the return behind it. The bearing remains
 // at the edge of the central casting during the full roll.
 function guide(mount,hand,y,start,finish,bright,upper){
  const hinge=group(mount,'Folding cable guard',1.231*hand,y,11.373)
  for(const s of sides){
   cyl(hinge,'iron',0,s*2.002,0,.232,.947,16)
   cyl(hinge,'orange',0,s*2.001,0,.249,.389,16)
  }
  panel(hinge,bright?'white':'iron',hand*1.113,0,-.071,2.316,4.516,.347,.378)
  panel(hinge,'gun',hand*1.142,0,.109,1.697,3.257,.141,.179)
  const x=hand*1.131
  if(bright&&upper){
   // Current transformer. Keep the terminals inside the closed guard.
   port(hinge,'nickel',x,.435,.195,.738,.068,24)
   port(hinge,'black',x,.435,.227,.641,.043,24)
   for(let i=-6;i<=6;i++){
    const a=i*.374
    box(hinge,i>3?'orange':'white',x+.522*Math.sin(a),.435+.522*Math.cos(a),
     .255,.059,i%2?.121:.184,.019).rotation.z=-a
   }
   beam(hinge,'orange',[x-.136*hand,.331,.262],[x+.384*hand,.726,.262],.082,.032)
   port(hinge,'silver',x,.435,.267,.115,.032,10)
   for(let i=0;i<4;i++)box(hinge,i<3?'ice':'iron',x+(i-1.5)*.275,-.62,.217,.189,.4,.091)
   box(hinge,'trim',x,-.968,.212,1.278,.085,.098)
  }else if(bright){
   // Captive isolator lever. A recessed slot indicates the travel.
   panel(hinge,'iron',x,-.028,.201,.672,2.243,.071,.23)
   panel(hinge,'black',x,-.028,.226,.37,1.986,.041,.172)
   for(const d of sides){
    box(hinge,'orange',x+.514*d,.587,.222,.159,1.026,.077)
    port(hinge,'silver',x+.49*d,-.445,.226,.155,.076,8)
   }
   panel(hinge,'orange',x,-.478,.251,1.479,.378,.065,.118)
   for(let i=-2;i<=2;i++)box(hinge,'gun',x+i*.163,-.478,.291,.062,.236,.018)
  }else box(hinge,'orange',x,-.116,.213,.472,2.316,.108)
  for(const s of sides)port(hinge,'nickel',hand*1.135,s*1.318,.215,.161,.126,6)
  move(start,finish,f=>{hinge.rotation.y=-hand*lerp(PI-.071,-.263,latch(f,.88))})
 }
 const order=[[0,4,6,2],[3,7,1,5],[5,1,3,7],[2,6,0,4]]
 const starts=[5.035,5.233,5.435,5.652]
 for(let load=0;load<4;load++){
  const upper=load>=2,base=upper?64:34,H=upper?32:30
  for(let b=0;b<4;b++){
   const j=order[load][b],angle=j*PI/4
   const start=starts[load]+[0,.009,.018,.024][b]
   const up=start+(upper?.149:.135),drive=up+.074
   const direction=[1,-1,1,1,-1,1,-1,-1][(j+(upper?3:0))%8]
   const station=group(zone,'Magazine · '+(load+1)+' / '+j,0,0,0,angle)
   loads.push({station,start,up,H,base,load})
   const shoe=group(station,'Bore runner')
   const inner=group(shoe,'Insulated throat',0,0,-throat)
   skin(inner,'gun',.025,H-.013,5.632,5.632,pitch-.001,.631)
   reflectors(inner,H,j*3,upper)
   for(const y of [1.005,H*.454,H-.935]){
    skin(inner,'iron',y-.533,y+.54,5.756,5.756,pitch,.821)
    skin(inner,'copper',y-.141,y+.147,5.782,5.782,pitch,.897)
   }
   const outer=group(shoe,'Floating bus carriage')
   const face=group(outer,'Fixed centre plate',0,0,-rim)
   const rods=[]
   for(const y of [.962,H*.453,H-5.242]){
    const hinge=group(shoe,'Parallel lift arms',0,y,0)
    rods.push(hinge)
    box(hinge,'iron',0,linkLength/2,0,1.053,linkLength,.544,.118)
    box(hinge,'gun',0,linkLength/2,.249,.779,linkLength-.394,.227)
    for(const s of sides){
     cyl(hinge,'nickel',s*.381,linkLength*.5,.249,.108,linkLength-.691,10)
     for(const u of [0,linkLength])cyl(hinge,'orange',.521*s,u,0,.26,.148,12).rotation.z=PI/2
    }
    box(outer,'gun',0,y+.293,-.202,1.383,.944,.677,.173)
   }
   const a=upper?3.001:2.029,e=upper?H-2.097:H-4.01
   const hot=upper?j===1||j===5:j===0||j===5
   const type=upper?[1,0,3,4,2,0,3,2][j]:[0,1,3,4,2,0,4,1][j]
   const socket=!upper&&j===2
   if(socket){
    const cy=a+(e-a)*.697+.503
    skin(face,'black',.012,cy-1.014,10.353,10.353,pitch,.227)
    skin(face,'black',cy+1.014,H-.012,10.353,10.353,pitch,.227)
   }else skin(face,'black',.012,H-.012,10.353,10.353,pitch,.227)
   if(type===0||type===1)trunk(face,a,e,direction,hot,upper)
   else if(type===3)manifold(face,a,e,socket?-1:direction,socket?drive:0)
   else armour(face,a,e,type===4?'iron':'white',direction,.557,type===2?1:3)
   collar(face,base,H,upper,3*j)
   // The guard sweeps outside the elbow. Keep it against the folded pack
   // until the elbow is straight and the shoe has started its radial run.
   const guarded=type===0||type===3&&!socket
   if(guarded)guide(face,direction,a+(e-a)*(upper?.268:.721),up+.046,drive+.006,hot,upper)
   const banks=[]
   const lead=(guarded?.011:0)+[.004,.001,.006,0,.005,.002,.007,.003][(j+load*3)%8]
   const bias=[.77,.92,.69,.86,.95][(load+j*3)%5]
   const lag=.009+.002*((j+load)%4)
   for(const s of sides){
    const carrier=group(face,'Rack quadrant')
    const flap=group(carrier,'Sliding side plate')
    const hub=group(inner,'Bore slide')
    const hinge=group(hub,'Return fillet')
    const far=s===direction
    const shift=lead+(far?lag:0)
    const style=hot?(far?0:2):[2,1,3,0,2,3,0][(3*j+(s>0?2:0)+load)%7]
    const c=hot?(far?'gun':'orange'):style===1?'trim':(j+load)%3===0?(far?'iron':'white'):far?'white':'iron'
    const release=drive+shift
    // Thin runners initially carry a pair of folded return skins. Each
    // pair opens from the spigot before the next pair catches its seam.
    skin(flap,'gun',.016,a,10.485,10.485,pitch,.365)
    skin(flap,'gun',e,H-.016,10.485,10.485,pitch,.365)
    const truck=group(flap,'Return carriage')
    const runway=socket&&!far?.821:far?.372:.516
    for(const y of [a+.019,e-.019]){
     box(flap,'iron',0,y,10.416,.235,.207,1.09,.069)
     box(truck,'nickel',0,y,10.727,.194,.109,.429)
    }
    returns(truck,a,e,c,s,style,hot,far,release,(3*j+load+(s>0?3:0))%6,3*j+s+(upper?24:0))
    collar(flap,base,H,upper,(3*j+s+24)%24)
    skin(hinge,'iron',.026,H-.026,5.421,5.421,pitch,.466)
    reflectors(hinge,H,(3*j+s+24)%24,upper)
    for(const y of [1.192,H*.454,H-1.306]){
     skin(hinge,'gun',y-.431,y+.431,5.538,5.538,pitch,.643)
     if(y<a||y>e)skin(flap,'iron',y-.221,y+.221,10.183,10.183,pitch,.181)
    }
    // Hinged safety runners stay attached at the ends of the rack.
    const guides=[]
    for(const y of [1.036,H-1.01]){
     const step=group(face,'Guide rail',0,y,9.992)
     box(step,'iron',0,0,0,2.277,.338,.366,.074)
     box(step,'nickel',0,.148,.126,2.19,.075,.167)
     guides.push(step)
    }
    banks.push({s,far,carrier,flap,truck,runway,hub,hinge,shift,guides})
   }
   // The crown is a shiplapped annulus. Its four concentric slides retract
   // over each other in the feed elevator and seat on the rotating leaves.
   const rings=[]
   for(const s of [-1,0,1]){
    const crown=group(station,'Pressure collar')
    for(let k=0;k<4;k++){
     const shell=group(crown,'Annular slide')
     const R=[6.695,8.163,9.677,11.2][k]
     for(const top of [false,true]){
      const y=top?H-(k<3?.254:.124)-.027*k:.06+.037*k
      skin(shell,k%2?'gun':'iron',y-.051,y+.051,R,R,pitch,1.719)
      if(top&&k<3)mirrorRim(shell,H,k,3*j+s,upper)
      if(top&&k===3)skin(shell,'trim',y+.009,y+.111,R-.063,R-.063,pitch,.194)
     }
     rings.push({shell,k,R})
    }
    if(s){
     const delay=lead+(s===direction?lag:0)
     move(drive+delay,drive+delay+.051,f=>{crown.rotation.y=s*pitch*latch(f,bias)})
    }
   }
   move(up,drive+.083,(f,t)=>{
    const reach=ramp(t,up+.038,drive)
    const baseR=lerp(1.357,throat,reach)
    const theta=lerp(folded,open,ramp(t,up,up+.038))
    const radius=linkLength*Math.sin(theta)
    shoe.position.z=baseR
    outer.position.y=linkLength*Math.cos(theta)-.293
    // The feed shoe follows the elbow vertically until the upper shoulder
    // stops at its seat. Only then may the throat shoes travel radially.
    station.position.y-=outer.position.y
    outer.position.z=radius
    for(let i=0;i<rods.length;i++)rods[i].rotation.x=theta
    for(let k=0;k<banks.length;k++){
     const {s,carrier,flap,truck,runway,hub,hinge,shift,far,guides}=banks[k]
     const u=latch(ramp(t,drive-.003+shift,drive+.048+shift),bias)
     hub.rotation.y=s*pitch*u
     carrier.rotation.y=s*pitch*u
     flap.position.z=-(far?1.261:.622)*(1-ramp(u,.842,1))
     truck.position.z=-runway*(1-ramp(u,.811,.994))
     hinge.position.z=(far?.732:.382)*(1-ramp(u,.413,1))
     for(let n=0;n<guides.length;n++){
      guides[n].position.x=1.491*s*u
      guides[n].position.z=9.992-.141*u
     }
    }
    for(let i=0;i<rings.length;i++){
     const piece=rings[i]
     piece.shell.position.z=(2.538+piece.k*.275-piece.R)*(1-reach)
    }
   })
  }
 }
 return phase=>{
  for(let i=0;i<loads.length;i++){
   const m=loads[i],ready=ramp(phase,m.start,m.up)
   let park=0
   for(let k=0;k<m.load;k++)park+=1-ramp(phase,starts[k],starts[k]+.155)
   m.station.position.y=lerp(-m.H-5.167-39*park,m.base,ready)
  }
  for(let i=0;i<turns.length;i++){
   const m=turns[i]
   m.fn(ramp(phase,m.a,m.b),phase)
  }
 }
}
