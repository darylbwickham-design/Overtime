// Angular bearing kit. Centre lines in metres. Face direction +Z.
function engineering({T,root,group,part,box,cyl,ball,hoop,beam,pipe,PI,ramp,lerp,skin,band}){
 const turn=[],blades=[],m=.077,step=PI*m
 const supportHeight=[0,6.4,17,28.2,54,85], gauge=[26.26,32.68,23.97,32.12,28.04]
 const radial=[20.38,20.38,21.68,25.25,29.37,31.28]
 const gears=new Map()
 const bore=(p,c,x,y,z,r,h,n=32)=>{const obj=cyl(p,c,x,y,z,r,h,n);obj.rotation.x=PI/2;return obj}
 // 20 degree involutes, with a small backlash allowance. A face plate
 // with cutouts, relieved roots and raised webs supports the hardened rim.
 function gearProfile(count){
  if(gears.has(count))return gears.get(count)
  const shape=new T.Shape(),R=count*m/2,base=R*Math.cos(PI/9),top=R+.875*m,rootR=R-1.12*m
  const involute=t=>Math.tan(t)-t
  const half=r=>(PI*.465/count+involute(PI/9)-involute(Math.acos(Math.min(1,base/r))))
  let first=true
  const pt=(a,r)=>{shape[first?'moveTo':'lineTo'](r*Math.cos(a),r*Math.sin(a));first=false}
  for(let j=0;j<count;j++){
   const a=2*PI*j/count
   pt(a-PI/count,rootR)
   pt(a-half(base)-.014,rootR)
   for(let k=0;k<=4;k++){let r=lerp(base,top,k/4);pt(a-half(r),r)}
   for(let k=4;k>=0;k--){let r=lerp(base,top,k/4);pt(a+half(r),r)}
   pt(a+half(base)+.014,rootR)
  }
  shape.closePath()
  for(let k=0;k<6;k++){
   const a=k*PI/3,h=new T.Path(),r=R*.535,rx=R*.126,ry=R*.146
   h.absellipse(Math.cos(a)*r,Math.sin(a)*r,rx,ry,0,PI*2,true,a)
   shape.holes.push(h)
  }
  const geo=new T.ExtrudeGeometry(shape,{depth:.283,bevelEnabled:true,bevelThickness:.011,bevelSize:.004,bevelSegments:1,curveSegments:5}).translate(0,0,-.1415)
  gears.set(count,geo)
  return geo
 }
 function wheel(p,N,x,y){
  const r=N*m/2,q=group(p,'Driven pinion',x,y,.715)
  bore(p,'black',x,y,.443,r*.304,.309,20)
  part(q,gearProfile(N),'iron',0,0,0)
  for(const [c,z,a,b] of [['nickel',.164,.758,.714],['gun',.173,.401,.318],['orange',.206,.346,.262]]){
   const ring=band(q,c,0,a*r,b*r,.048,36);ring.position.z=z;ring.rotation.x=PI/2
  }
  for(const [c,d,b,h] of [['black',.219,.271,.145],['nickel',.279,.195,.155],['gun',.376,.129,.097]])bore(q,c,0,0,d,r*b,h,16)
  for(let i=0;i<6;i++){
   const a=(i+.5)*PI/3
   const bridge=box(q,i===1?'orange':'iron',r*.542*Math.cos(a),r*.542*Math.sin(a),.176,r*.339,r*.088,.085,.024);bridge.rotation.z=a
   bore(q,'silver',r*.684*Math.cos(a),r*.684*Math.sin(a),.228,.044,.045,6)
  }
  return q
 }
 // One rack drive at each landing. Attach the motor to the preceding
 // pour. Only the rack is carried by the ascending concrete casting.
 for(const side of [-1,1])for(let n=0;n<5;n++){
  const angle=side*PI/6, R=gauge[n],w=8.03-.245*n
  const face=group(root,'Lift '+side+' / '+n,side*Math.sqrt(.75)*R+Math.sin(angle)*(w+.217),0,-R*.5+Math.cos(angle)*(w+.217),angle)
  const rise=supportHeight[n+1]-supportHeight[n]
  const drift=side*(radial[n+1]-radial[n]),H=Math.hypot(rise,drift)
  const width=28*m/2,pitch=16*m/2
  // In local coordinates +X runs along the level sill. The lead angle
  // belongs only to the slide. Locate the pinion one pitch radius away
  // from that line at a constant height above the load-bearing structure.
  const lead=-Math.atan2(drift,rise),sn=Math.sin(lead),cs=Math.cos(lead)
  const Y=1.632,D=(Y-width*sn)/cs,X=width*cs-D*sn,M=X+width+pitch+.004
  const landing=group(face,'Landing frame')
  const stand=group(landing,'Reduction case')
  const slide=group(face,'Inclined ways')
  slide.rotation.z=lead
  const rack=group(slide,'Rack')
  rack.userData.floor=n?supportHeight[n]-.008:-.013
  landing.userData.floor=n?supportHeight[n-1]-.008:-.013

  // Box section sill with recessed anchor bolts. The upper flange comes
  // forward beneath the motor. Wide cheek plates take the tipping load.
  const end=M+1.179
  box(stand,'gun',(end-1.464)*.5,-.113,-.091,end+1.464,.39,.983,.098)
  box(stand,'iron',(end-1.464)*.5,.081,.088,end+1.464,.126,.807,.056)
  box(stand,'black',(end+.237)*.5,.181,.549,end-.237,.163,1.552,.059)
  box(stand,'iron',(end+.237)*.5,.268,.644,end-.237,.102,1.528,.054)
  for(const x of [-1.199,.328,M-.766,M+.843]){
   box(stand,'gun',x,-.256,.257,.431,.874,.51,.079)
   box(stand,'iron',x,-.227,.517,.337,.741,.061,.036)
   for(const y of [-.463,-.007])bore(stand,'nickel',x,y,.568,.089,.085,6)
   if(x>0){
    box(stand,'iron',x,-.067,.891,.143,.436,.869,.038)
    beam(stand,'gun',[x,-.464,.453],[x,.169,1.338],.157,.176)
   }
  }
  // The backplate clears the running rack. Bearing pedestals carry the
  // shafts through the web, with a cast tunnel around each reduction.
  const web=new T.Shape()
  web.moveTo(.23,.282);web.lineTo(M+.803,.282)
  web.lineTo(M+.803,2.351);web.lineTo(M+.632,2.533)
  web.lineTo(X+1.036,2.533);web.lineTo(X+.786,2.897)
  web.lineTo(X-.398,2.897);web.lineTo(.23-.182*sn,1.084)
  web.closePath()
  part(stand,new T.ExtrudeGeometry(web,{depth:.362,bevelEnabled:false}),'gun',0,0,-.021)
  box(stand,'black',M,1.478,.298,1.907,1.972,.089,.036)
  function race(x,y,r,d,z,c){
   const a=band(stand,c,0,r,r-.123,d,40)
   a.rotation.x=PI/2;a.position.set(x,y,z)
  }
  for(const [x,r] of [[X,width],[M,pitch]]){
   bore(stand,'black',x,Y,.369,r+.087,.151,40)
   race(x,Y,r+.168,.108,.407,'iron')
   bore(stand,'nickel',x,Y,.471,r*.416,.147,24)
  }
  const follower=wheel(stand,28,X,Y),motor=wheel(stand,16,M,Y)
  // Stationary wrap-around oil galleries leave the rack side open for
  // inspection. Both front and back walls are tied into the bottom sump.
  function arc(x,r,from,to,z,deep,c){
   const a=skin(stand,c,-deep/2,deep/2,r,r,to-from,.111)
   a.rotation.order='ZXY';a.rotation.x=PI/2;a.rotation.z=(from+to)*.5+PI/2
   a.position.set(x,Y,z)
  }
  for(const [x,r,a,b] of [[X,width+.204,.741,2.231+lead],[X,width+.204,-2.231+lead,-.822],
   [M,pitch+.21,-1.713,1.552]]){
   arc(x,r,a,b,.663,.604,'gun')
   arc(x,r+.021,a,b,.976,.102,'iron')
   arc(x,r+.03,a+.057,b-.057,.885,.086,'orange')
  }
  box(stand,'gun',M+.053,.505,.752,1.815,.417,.854,.125)
  box(stand,'iron',M+.022,.651,1.129,1.467,.188,.25,.072)
  // Outboard pedestal and axial electric motor on the small gear. The
  // forward bridge retains both axle bearings without masking the mesh.
  box(stand,'iron',M+.746,1.29,.825,.338,1.673,1.077,.061)
  box(stand,'gun',M+.757,1.257,1.336,.269,1.457,.156,.038)
  for(const y of [.727,1.894])bore(stand,'nickel',M+.757,y,1.439,.074,.081,6)
  box(stand,'gun',(X+M)*.5,Y,1.195,M-X+.23,.349,.237,.084)
  box(stand,'trim',(X+M)*.5,Y,1.316,M-X-.34,.197,.066,.046)
  for(const [c,r,z,d] of [['gun',.425,1.178,.296],['iron',.36,1.357,.106],
    ['black',.242,1.412,.105],['nickel',.193,1.477,.087],['gun',.111,1.53,.05]])
   bore(stand,c,X,Y,z,r,d,28)
  const radialBolts=(x,y,z,r,count)=>{
   for(let i=0;i<count;i++)
    bore(stand,'nickel',x+r*Math.cos(i*2*PI/count),y+r*Math.sin(i*2*PI/count),z,.039,.059,6)
  }
  radialBolts(X,Y,1.429,.305,8)
  for(const [c,r,z,d] of [['gun',.467,1.134,.314],['orange',.526,1.322,.141],
    ['iron',.427,1.67,.66],['gun',.468,2.022,.162],['trim',.424,2.104,.067],
    ['black',.366,2.141,.048]])bore(stand,c,M,Y,z,r,d)
  for(let i=0;i<20;i++){
   const a=PI*i/10
   box(stand,'iron',M+.437*Math.cos(a),Y+.437*Math.sin(a),1.675,.096,.042,.538,.017).rotation.z=a
  }
  radialBolts(M,Y,2.162,.398,10)
  for(let j=-4;j<=4;j++)
   box(stand,'iron',M,Y+j*.077,2.173,2*Math.sqrt(.363**2-(j*.077)**2),.024,.025)
  box(stand,'gun',M+.519,Y,1.642,.26,.634,.654,.092)
  pipe(stand,'black',[[M+.65,Y+.122,1.648],[M+.902,Y+.136,1.648],
   [M+.974,.896,1.581],[M+.974,.381,1.077],[M+.89,.261,.91]],.074)
  box(stand,'orange',M+.613,Y,1.975,.152,.351,.081)
  box(stand,'ice',M+.613,Y+.056,2.019,.079,.124,.033)
  // Rack spine is anchored to the moving casting. The short lead-in is
  // already engaged when the next casting starts moving out of its well.
  const leadIn=D+.517,total=H+leadIn,rootX=-.089,tipX=.063
  box(rack,'gun',-.305,total*.5,.117,.415,total,.943,.047)
  box(rack,'iron',-.292,total*.5,.649,.421,total,.393,.036)
  box(rack,'nickel',-.509,total*.5,.707,.057,total,.234)
  const half=x=>step*.229-x*Math.tan(PI/9),tooth=new T.Shape()
  tooth.moveTo(rootX,-half(rootX));tooth.lineTo(tipX,-half(tipX))
  tooth.lineTo(tipX,half(tipX));tooth.lineTo(rootX,half(rootX));tooth.closePath()
  const gearFace=new T.ExtrudeGeometry(tooth,{bevelEnabled:false,depth:.304})
  for(let j=step*.5;j<total-.093;j+=step)part(rack,gearFace,'nickel',0,j,.563)
  for(let j=.349;j<H-.1;j+=1.267){
   bore(rack,'gun',-.313,j,.868,.082,.061,6)
   bore(rack,'silver',-.313,j,.902,.047,.028,6)
  }
  // A captive travel stop above the last tooth, and an anchor plate cast
  // into the lift. The stop stays clear of the pinion at its closest pass.
  box(rack,'iron',-.299,total-.14,.145,.535,.28,.976,.048)
  box(rack,'gun',-.30,total-.097,.66,.497,.193,.553,.025)
  box(rack,'orange',-.30,total-.103,.94,.391,.077,.033,.013)
  for(const x of [-.451,-.142])bore(rack,'silver',x,total-.104,.979,.035,.046,6)
  // The plate is tied into the lower course below the rack path. An
  // inspection strip and stiffeners break up the edge of the casting.
  if(n){
   box(stand,'iron',M*.5+.42,-.455,-.22,M+.982,.881,.559,.064)
   box(stand,'gun',M*.5+.42,-.517,.093,M+.854,.568,.128,.04)
   for(const x of [.393,M*.5,M+.409]){
    box(stand,'iron',x,-.501,.166,.33,.633,.136,.028)
    bore(stand,'nickel',x,-.716,.25,.087,.097,6)
   }
   box(stand,'orange',M*.67,-.665,.181,M*.184,.061,.068)
  }
  // Keep the return rollers captive on both sides of the guide casting.
  const runner=group(landing,'Thrust bearing')
  runner.rotation.z=lead
  const guides=[],gx=-.731
  const foot=(.015-(gx-.144)*sn)/cs
  box(runner,'gun',gx-.144,(foot+D+1.152)/2,.196,.482,D+1.152-foot,.506,.062)
  box(runner,'iron',gx-.187,(foot+D+.627)/2,.443,.293,D+.627-foot,.331,.043)
  box(runner,'iron',gx-.331,D,.596,.149,2.187,.898,.033)
  box(runner,'orange',gx-.302,D,1.079,.196,2.14,.113,.039)
  box(runner,'gun',gx,D,.992,.207,1.886,.122,.03)
  for(const y of [D-.784,D,D+.784]){
   const guide=group(runner,'Pressure roller',gx,y)
   bore(guide,'iron',0,0,.698,.192,.393,20)
   bore(guide,'nickel',0,0,.892,.137,.072,16)
   bore(runner,'gun',gx,y,1.033,.154,.173,16)
   bore(runner,'nickel',gx,y,1.152,.079,.078,6)
   box(runner,'iron',gx-.148,y,.987,.34,.188,.208)
   guides.push(guide)
  }
  box(stand,'gun',-1.007,.228,.231,.674,.498,.676,.079)
  turn.push({face,landing,rack,n,rise,H,side,follower,motor,width,pitch,guides,D,lead})
 }
 // Swept axial impellers. Each blade is a closed twisted airfoil with
 // decreasing pitch toward its outer tip, a swept leading edge and camber.
 const bladeGeom=(()=>{
   const pos=[],idx=[],U=16,V=16
   for(let i=0;i<=U;i++){
    const t=i/U,r=.302+.934*t,ch=.213+.274*Math.sin(PI*t*.71),skew=-.252*t*t
    for(let j=0;j<V;j++){
     const th=j*2*PI/V,q=.5*(1-Math.cos(th)),u=(q-.51)*ch
     const camber=.062*ch*Math.sin(q*PI)+.052*ch*Math.sin(th)*Math.sqrt(1.24-q)
     const angle=lerp(.732,.285,t)
     const x=u*Math.cos(angle)-camber*Math.sin(angle)+skew
     pos.push(x,u*Math.sin(angle)+camber*Math.cos(angle),Math.sqrt(Math.max(.001,r*r-x*x)))
     if(i){const a=i*V+j,b=i*V+(j+1)%V;idx.push(a-V,a,b,b,b-V,a-V)}
    }
   }
   for(let i=1;i<V-1;i++){idx.push(0,i,i+1);idx.push(U*V,U*V+i+1,U*V+i)}
   const geom=new T.BufferGeometry()
   geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setIndex(idx);geom.computeVertexNormals();return geom
 })()
 for(const x of [-4.427,4.427])for(const z of [-1.533,1.533]){
  const shroud=group(root,'Duct',x,5.489,20.917+z)
  cyl(shroud,'abyss',0,.014,0,1.4,.026,64)
  for(const [c,y,R,r,h] of [['black',.197,1.442,1.302,.35],['iron',.14,1.454,1.419,.2],['nickel',.369,1.416,1.315,.059],['orange',.35,1.466,1.423,.086],['gun',.439,1.404,1.261,.081]])
   band(shroud,c,y,R,r,h)
  const rotor=group(shroud,'Axial rotor',0,.212,0)
  for(let k=0;k<9;k++){const b=part(rotor,bladeGeom,k===0?'orange':'trim',0,0,0);b.rotation.y=PI*2*k/9}
  cyl(rotor,'gun',0,.006,0,.341,.289,36)
  cyl(rotor,'nickel',0,.165,0,.287,.103,32,.81)
  cyl(rotor,'orange',0,.217,0,.195,.04,32)
  cyl(rotor,'black',0,.229,0,.113,.034,6)
  for(let k=0;k<12;k++){
   const q=group(shroud,'Rim',0,0,0,k*PI/6)
   cyl(q,'nickel',0,.491,1.325,.035,.034,6)
   if(k%3===0)beam(q,'gun',[0,.528,1.37],[0,.527,.16],.028)
  }
  for(const r of [.32,.705,1.082,1.232])hoop(shroud,'gun',0,.493,0,r,.016,56)
  cyl(shroud,'iron',0,.512,0,.176,.081,12)
  blades.push(rotor)
 }
 return phase=>{
  const secs=typeof simClock==='number'?simClock:phase*30
  for(const [k,fan] of blades.entries())fan.rotation.y=secs*(1.506+.042*k)+k*1.4
  const active=id=>mechanics&&mechanics['Footing'+id]!==undefined&&matrices[16*mechanics['Footing'+id]+12]<999
  for(const {face,landing,rack,n,rise,H,side,follower,motor,width,pitch,guides,D,lead} of turn){
   const id=n*2+(side>0?1:0),base=supportHeight[n]
   landing.visible=n===0||!!active(id-2)
   rack.visible=landing.visible
   if(!landing.visible)continue
   const previous=n?rigPoint('Footing'+(id-2)):null
   const seat=n?previous[1]+base-supportHeight[n-1]:0
   const drift=n?Math.hypot(previous[0],previous[2])-radial[n-1]:0
   face.position.x=side*Math.sqrt(.75)*(gauge[n]+drift)+Math.sin(side*PI/6)*(8.247-.245*n)
   face.position.z=-(gauge[n]+drift)*.5+Math.cos(side*PI/6)*(8.247-.245*n)
   face.position.y=seat
   const lift=active(id)?rigPoint('Footing'+id)[1]:seat-rise+(n===0?.49:0)
   rack.position.y=(lift-seat)*H/rise
   // Pitch speed and direction are derived from actual slide travel.
   follower.rotation.z=lead+(D-rack.position.y)/width
   motor.rotation.z=(PI/16)-follower.rotation.z*width/pitch
   for(const guide of guides)guide.rotation.z=rack.position.y/.192
  }
 }
}
