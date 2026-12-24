// LANCE. The central lift delivers each folded carriage to the docking
// face. Offset assemblies open on paired cranks with a common upright.
function lance({T,root,group,part,box,cyl,ball,hoop,beam,pipe,PI,ramp,lerp}){
 const drives=[],loaders=[],seat=[0,5,7,10,16,34,96,175,320],tau=2*PI
 const zones=['Pulse receiver','Feed galleries','Condensers','Split accelerator'].map((label,k)=>{
  const node=group(root,label)
  node.userData.zone=k
  return node
 })
 const zone=n=>zones[Math.max(0,n-5)]
 const move=(n,a,b,drive)=>drives.push(phase=>drive(ramp(phase,n-1+a,n-1+b)))
 function shaft(n,label,packed,a,b,turn=0){
  const p=group(zone(n),label)
  p.userData.stage=n
  if(n>=5&&a===0)loaders.push([p,n])
  move(n,a,b,f=>{
   p.position.y=lerp(-packed-.22,seat[n-1],f)
   p.rotation.y=turn*(1-f)
  })
  return p
 }
 function slide(p,label,n,a,b,x,y,z,dx,dy,dz){
  const node=group(p,label)
  move(n,a,b,f=>node.position.set(x+dx*f,y+dy*f,z+dz*f))
  return node
 }
 function turn(p,label,n,a,b,x,y,z,axis,closed,open){
  const node=group(p,label,x,y,z)
  move(n,a,b,f=>node.rotation[axis]=lerp(closed,open,f))
  return node
 }
 // Faceted forging loft. Sections are axial height, lateral limits and
 // half-depth. A swept edge or a return is built into the actual solid.
 function forge(p,c,profile,z=0,side=1){
  const pts=[],vec=[]
  for(const [y,u,v,d] of profile){
   const x=side>0?u:-v,X=side>0?v:-u,t=Math.min(.22*(X-x),.43*d)
   const ring=[[x+t,-d],[X-t,-d],[X,-d+t],[X,d-t],[X-t,d],[x+t,d],[x,d-t],[x,-d+t]]
   vec.push(ring.map(([a,b])=>[a,y,b]))
  }
  for(let k=1;k<vec.length;k++){
   const a=vec[k-1],b=vec[k]
   for(let j=0;j<8;j++){
    const h=(j+1)%8
    pts.push(...a[j],...b[j],...a[h],...b[j],...b[h],...a[h])
   }
  }
  const lo=vec[0],hi=vec[vec.length-1]
  for(let k=1;k<7;k++)pts.push(...lo[0],...lo[k],...lo[k+1],...hi[0],...hi[k+1],...hi[k])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.computeVertexNormals()
  return part(p,g,c,0,0,z)
 }
 function pin(p,x,y,z,R,D,colour='red'){
  for(const [c,k,v,l] of [['gun',1,0,D],['nickel',.85,D*.5,R*.22],
    [colour,.73,D*.5+R*.14,R*.18],['black',.48,D*.5+R*.25,R*.2],['silver',.26,D*.5+R*.39,R*.14]]){
   cyl(p,c,x,y,z+v,R*k,l,16).rotation.x=PI/2
  }
 }
 function fins(p,x,y,z,w,H,count){
  box(p,'black',x,y,z,w,H,w*.21)
  for(let j=0;j<count;j++){
   const q=box(p,j?'iron':'nickel',x,y+((j+.5)/count-.5)*H,z+w*.12,
    .945*w,H/count*.54,w*.234)
   q.rotation.x=-.36
  }
 }
 function bolts(p,y,R,N,r){
  for(let j=0;j<N;j++)cyl(p,'silver',R*Math.sin(tau*j/N),y,R*Math.cos(tau*j/N),r,r*.82,6)
 }
 function disk(p,y,R,H,color='red'){
  const n=p.userData.stage
  if(n&&n<8&&Math.abs(y+H-seat[n]+seat[n-1])<.01){
   const Y=y+H
   // Two semi-circular shuttle doors cover the deep socket. The nested
   // contacts unlock and slide apart before the next head comes through.
   cyl(p,'black',0,y+H*.28,0,R*.95,H*.56,24)
   for(const [c,r,h,a] of [['iron',1,.52,.22],['red',.969,.79,.099],['nickel',.94,.92,.079]]){
    const prof=[[R*.81,y+a*H],[R*r,y+a*H],[R*r,y+(a+h)*H],[R*.81,y+(a+h)*H],[R*.81,y+a*H]]
    part(p,new T.LatheGeometry(prof.map(q=>new T.Vector2(...q)),32),c,0,0,0)
   }
   bolts(p,Y-.046*H,R*.881,16,H*.054)
   for(const s of [-1,1]){
    const wing=group(p,'Locking shutter')
    if(n<5)drives.push(t=>{
     const open=ramp(t,n,n+.111)-ramp(t,n+.842,n+.987)
     wing.position.x=s*R*.825*open
    })
    for(const [c,lo,hi,f,h] of [['gun',0,.81,.64,.225],['iron',.178,.787,.864,.056],
     ['red',.562,.671,.912,.056],['ice',.268,.313,.912,.057],['nickel',.039,.207,.902,.056]]){
     const ring=[[lo*R,y+f*H],[hi*R,y+f*H],[hi*R,y+(f+h)*H],[lo*R,y+(f+h)*H],[lo*R,y+f*H]]
     part(wing,new T.LatheGeometry(ring.map(q=>new T.Vector2(...q)),20,
      s<0?PI+.008:.008,PI-.016),c,0,0,0)
    }
    for(let k=0;k<6;k++){
     const shoe=group(wing,'Radial lock',0,Y-.064*H,0,s*PI*(k+.5)/6)
     box(shoe,k===0?'red':'gun',0,0,.435*R,R*.091,H*.087,R*.174)
     box(shoe,'nickel',0,.039*H,.433*R,R*.044,H*.05,R*.142)
    }
    box(wing,'black',s*.036*R,Y-.051*H,0,.053*R,.091*H,1.47*R)
   }
   return
  }
  for(const [c,dr,f,l] of [['gun',.95,.5,1],['iron',1,.29,.32],['nickel',.97,.54,.12],
    [color,.985,.77,.22],['black',.814,.942,.11]])cyl(p,c,0,y+f*H,0,dr*R,H*l,16)
  bolts(p,y+.958*H,.87*R,12,Math.min(H*.075,R*.039))
 }
 function mirror(p,x,y,z,r,heading=0){
  const q=group(p,'Clamped reflector',x,y,z,heading)
  for(const [c,dr,d,w] of [['iron',1.68,0,.53],['red',1.53,.29,.26],['black',1.32,.5,.34]])
   cyl(q,c,0,0,r*d,r*dr,r*w,20).rotation.x=PI/2
  hoop(q,'ice',0,0,r*.72,1.19*r,r*.053,24).rotation.x=0
  ball(q,'silver',0,0,r*1.24,r)
  for(const s of [-1,1]){
   box(q,'gun',s*r*1.244,0,r,r*.482,r*.698,r*1.474,r*.096)
   box(q,'red',s*r*1.089,0,r*1.397,r*.312,r*.471,r*.631)
  }
 }
 // Two fixed-length arms swing together. The upper and lower bearings
 // have the same separation on both rails, so the saddle stays upright.
 function crank(p,n,a,b,side,L,y,gap,w,yaw=0,end=1.395){
  const bed=group(p,'Bearing bed',0,y,0,yaw)
  box(bed,'gun',0,gap*.5,0,w*1.8,gap+w,2.23*w,w*.21)
  let carriage
  for(let k=0;k<2;k++){
   const hinge=turn(bed,'Parallel link',n,a,b,0,k*gap,0,'z',0,-side*end)
   forge(hinge,'iron',[[0,-w*.64,w*.64,.86*w],[L*.24,-w*.45,w*.45,.74*w],
    [L*.8,-w*.41,w*.41,.72*w],[L,-w*.62,w*.62,.86*w]])
   for(const d of [-1,1]){
    box(hinge,'black',0,.52*L,d*.76*w,w*.62,L*.61,w*.12)
    box(hinge,k?'nickel':'red',0,.52*L,d*.84*w,w*.323,L*.58,w*.09)
    cyl(hinge,'silver',d*.472*w,.475*L,0,.088*w,.677*L,10)
   }
   for(const t of [0,L])pin(hinge,0,t,0,.751*w,1.998*w)
   if(!k)carriage=turn(hinge,'Levelling knuckle',n,a,b,0,L,0,'z',0,side*end)
  }
  box(carriage,'gun',0,gap*.5,0,1.38*w,gap+w,1.62*w,.17*w)
  return carriage
 }
 // The vessel has a spun shoulder and neck at each end. Two raised
 // safety bands and a longitudinal liquid gauge sit outside the jacket.
 function vessel(q,r,H,paint='nickel'){
  const curve=[[.27,0],[.27,.36*r],[.57,.48*r],[.86,.75*r],[.986,1.12*r],[1,1.36*r]]
  const section=curve.concat(curve.slice().reverse().map(([u,v])=>[u,H-v]))
  const g=new T.LatheGeometry(section.map(([u,v])=>new T.Vector2(u*r,v)),24)
  part(q,g,paint,0,0,0)
  for(const s of [-1,1]){
   const y=s>0?0:H
   for(const [c,z,d,a] of [['gun',.18,.32,.451],['copper',.4,.097,.464],
    ['red',1.47,.44,1.031],['gun',1.82,.282,1.089],['nickel',1.84,.086,1.11]])
    cyl(q,c,0,y+s*r*z,0,r*a,r*d,24)
  }
  cyl(q,'gun',0,H*.43,0,1.044*r,.54*r,24)
  cyl(q,'ice',0,H*.43,0,1.056*r,.124*r,24)
  box(q,'black',0,H*.59,r,.381*r,H*.212,.104*r)
  for(let j=0;j<5;j++)
   box(q,j===4?'red':'ice',0,H*(.516+.036*j),1.06*r,.215*r,H*.019,.041*r)
 }

 // I. A grounded transverse pulse chamber. The red and titanium guards
 // open in succession around its ring gear and first optical cartridge.
 {
  const p=shaft(1,'Transverse chamber',5.2,0,.575,-.75)
  disk(p,0,2.79,.69)
  cyl(p,'black',0,2.65,0,1.67,4.2,12)
  for(const [x,l,r,c] of [[0,3.72,1.45,'iron'],[-1.28,1.03,1.58,'gun'],
    [-1.546,.11,1.612,'ice'],[1.328,.63,1.582,'red'],[1.712,.22,1.59,'nickel']])
   cyl(p,c,x,2.423,0,r,l,32).rotation.z=PI/2
  for(let j=0;j<7;j++)cyl(p,'copper',-.941+.29*j,2.423,0,1.539,.146,28).rotation.z=PI/2
  for(const s of [1,-1]){
   const t=s===1?.426:.623
   const q=turn(p,'Counterweighted cheek',1,t,t+.306,s*1.37,.648,0,'z',0,-s*(s===1?.378:.194))
   forge(q,s===1?'red':'iron',[[0,-.51,.51,1.1],[.71,-.48,.734,1.63],
    [2.33,-.34,.672,1.6],[s>0?3.61:3.213,-.24,.205,.743]],0,s)
   pin(q,s*.078,1.047,1.605,.421,.221)
   fins(q,s*.096,2.084,1.56,.619,.799,5)
   pin(p,s*1.37,.658,0,.376,2.75)
  }
  const focus=slide(p,'First focusing socket',1,.69,.946,0,2.637,.721,0,0,1.122)
  cyl(focus,'gun',0,0,-.696,.846,1.535,20).rotation.x=PI/2
  mirror(focus,0,0,0,.467)
  disk(p,4.12,2.176,.88,'iron')
 }
 // II. Staggered arc segments turn on independent bearing races.
 {
  const p=shaft(2,'Induction clutch',2.1,0,.517,.892)
  disk(p,0,2.186,.36)
  cyl(p,'gun',0,1,0,1.882,1.67,20)
  for(let k=0;k<5;k++)cyl(p,k===1?'ice':'copper',0,.466+k*.23,0,1.958,.119,32)
  for(let j=0;j<5;j++){
   const a=.31+.078*j,angle=[-.37,.638,2.061,3.35,4.37][j]
   const q=turn(p,'Clutch shoe',2,a,a+.301,0,1,0,'y',angle+.483,angle)
   const profile=[[1.85,-.62],[2.327,-.62],[2.449,-.41],[2.449,.31],[2.292,.58],[1.85,.58],[1.85,-.62]]
   part(q,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),12,-.39,.78),
    j===0?'red':j%2===1?'iron':'white',0,0,0)
   if(!j)mirror(q,0,0,2.417,.302)
   else fins(q,0,.02,2.44,1.133,.718,4)
  }
  disk(p,1.638,2.298,.362)
 }
 // III. The first offset high-pressure compressor folds away from the
 // optical axis. A smaller bypass rises on its own delayed pin.
 {
  const p=shaft(3,'Pressure tap',5.69,0,.52,-.41)
  cyl(p,'gun',0,1.48,0,1.913,2.96,14)
  for(let k=0;k<8;k++)cyl(p,k===1?'ice':'iron',0,.24+.317*k,0,2,.183,14)
  for(const s of [-1,1]){
   const a=s>0?.487:.632
   const q=crank(p,3,a,a+.351,s,s>0?2.782:2.469,.228,.955,.398,s>0?-.26:.16,1.481)
   vessel(q,s>0?.631:.484,s>0?2.48:2.23,s>0?'red':'nickel')
  }
  const block=turn(p,'Pump shroud',3,.409,.842,0,0,0,'y',-1.4,.22)
  forge(block,'red',[[.139,-.82,.86,.38],[.72,-1.196,1.134,.578],
   [2.13,-1.094,.421,.544],[2.71,-.74,-.12,.25]],1.945)
  mirror(block,-.253,1.26,2.536,.377)
  disk(p,2.619,2.423,.381)
 }
 // IV. A folding bank of raked heat sinks and a single insulated horn.
 {
  const p=shaft(4,'Flux rectifier',6.2,0,.498,.78)
  cyl(p,'black',0,2.9,0,2.055,5.8,16)
  for(let j=0;j<11;j++)cyl(p,j%4?'copper':'iron',0,.317+.474*j,0,2.117,.238,20)
  const gate=turn(p,'Polar horn',4,.364,.861,1.476,.38,0,'z',0,-.449)
  forge(gate,'red',[[0,-.772,.754,.862],[2.053,-.71,.991,1.294],
   [4.03,-.842,.913,1.214],[5.71,-.28,.242,.424]])
  fins(gate,.082,2.966,1.229,.91,1.69,7)
  pin(gate,0,.941,1.006,.571,.402)
  for(let j=0;j<4;j++){
   const q=turn(p,'Flux vane',4,.473+.076*j,.719+.073*j,-1.65,.433+.941*j,0,'z',0,1.131-.109*j)
   const H=3.084-.342*j
   forge(q,j===0?'red':'iron',[[0,-.444,.433,.76],[H*.63,-.273,.424,1.103],[H,-.164,.213,.65]])
   pin(q,0,0,0,.373,2.286)
   beam(q,'ice',[0,H*.29,1.012],[.018,H*.71,1.09],.103,.08)
  }
  box(p,'gun',0,2.977,2.074,1.816,4.81,.73,.178)
  mirror(p,0,3.361,2.473,.455)
  fins(p,0,1.585,2.46,1.273,1.139,5)
  disk(p,5.324,2.562,.676,'iron')
 }
 // V. A pivoting field coil forms a broad, open-sided saddle. The first
 // arm carries a ceramic bow and the return carries the copper conductor.
 {
  const p=shaft(5,'Breech riser',18.5,0,.431,-.61)
  cyl(p,'gun',0,9,0,2.218,17.92,16)
  for(let k=0;k<19;k++)cyl(p,k%7===1?'ice':k%3?'iron':'black',0,.631+k*.913,0,2.336,.638,16)
  disk(p,0,2.68,.89)
  for(const s of [1,-1]){
   const q=shaft(5,'Bow delivery',20.7,s===1?.139:.283,s===1?.551:.691)
   const t=s>0?.542:.683
   const L=s>0?5.931:4.92
   const arm=crank(q,5,t,t+.289,s,L,.991,12.991,.978,.32)
   const u=group(arm,'Winding shoe')
   forge(u,'gun',[[-.37,-.67,.62,1.084],[2.12,-.84,1.236,1.482],
    [10.6,-.807,1.192,1.39],[13.76,-.434,.531,.916]],0,s)
   for(let k=0;k<4;k++){
    const z=(k-1.5)*.718
    pipe(u,'copper',[[0,1,z],[s*1.122,1.74,z],[s*1.687,3.8,z],
     [s*1.687,9.8,z],[s*1.114,11.661,z],[0,12.594,z]],.262)
   }
   const cover=turn(u,'Winding visor',5,t+.112,t+.307,-s*.531,0,1.11,'y',-s*1.596,0)
   forge(cover,s===1?'red':'white',[[1.38,.176,.866,.31],[3.489,.092,2.472,.526],
    [8.49,.13,2.287,.512],[12.426,.22,.764,.29]],0,s)
   fins(cover,s*1.184,5.14,.49,1.435,2.386,6)
   beam(cover,'black',[s*.722,7.01,.494],[s*.722,10.614,.414],.422,.115)
   beam(cover,'ice',[s*.722,7.174,.56],[s*.722,10.463,.479],.209,.081)
  }
  disk(p,16.72,3.211,1.28)
  const g=turn(p,'Optical pickup',5,.358,.776,0,8.02,0,'y',-2.05,.13)
  box(g,'iron',0,0,2.331,2.164,6.11,.984,.268)
  mirror(g,0,.796,2.771,.516)
  fins(g,0,-1.421,2.796,1.763,1.783,6)
 }
 // Discrete hooked runners. The light catcher goes first, then the
 // separate jaw rolls over its pin while its bogie is still travelling.
 function catchers(p,n,s,a,b,x,z,levels,paint){
  const last=levels[0][0]+levels[0][1]
  cyl(p,'nickel',x,last*.5,z,.237,last,12)
  cyl(p,'gun',x-s*.376,last*.5,z-.152,.215,last,12)
  for(let k=0;k<levels.length;k++){
   const [y,H,W]=levels[k],t=a+(b-a)*.555*k/levels.length
   const t1=t+(b-a)*.52,home=k*.469
   const tab=slide(p,'Travelling latch',n,t,t1-.024,x,home+.61,z,0,y+.473-home,0)
   cyl(tab,'red',0,0,0,.511,.645,12)
   box(tab,'black',-.426*s,0,.17,.852,.521,.643,.078)
   box(tab,'ice',-.418*s,0,.506,.531,.289,.106)
   const rail=slide(p,'Captured shoe',n,t+.021,t1,x,home,z,0,y-home,0)
   cyl(rail,'iron',0,.144,0,.556,1.611,12)
   const jaw=turn(rail,'Rolling hook',n,t+(t1-t)*.544,t1+.017,0,0,0,'y',s*1.538,0)
   forge(jaw,k%3===2?'iron':paint,
    [[-.51,.028,W*.481,.372],[H*.18,.223,W,.591],[H*.686,.212,W*.922,.584],
     [H-.34,.15,W*.352,.433]],0,s)
   box(jaw,'gun',s*W*.895,H*.421,-.718,W*.189,H*.47,1.486,.129)
   cyl(jaw,'nickel',s*W*.857,H*.638,-1.287,.272,.566,10)
   if(k%2===0)fins(jaw,s*W*.572,H*.426,.551,W*.438,H*.339,5)
   else for(let j=0;j<3;j++)
    beam(jaw,j===2?'white':'black',[s*.376*W,H*(.29+j*.091),.577],
     [s*.84*W,H*(.365+j*.091),.577],H*.042,.183)
  }
 }
 // VI. Two genuinely open power galleries. Each of the dog-leg busways is
 // an armoured trough with a copper floor, two cheeks and a luminous core.
 {
  const p=shaft(6,'Primary pulse conductor',62.14,0,.421,.72)
  disk(p,0,3.297,2.167)
  cyl(p,'black',0,30.8,0,2.739,60.961,16)
  for(let j=0;j<6;j++){
   const q=group(p,'Induction winding',0,0,0,j*tau/6+.041)
   for(let k=0;k<3;k++){
    const y=2.1+19.52*k
    forge(q,j%3?'iron':'red',[[y,-.656,.72,.3],[y+1.663,-1.135,1.07,.636],
     [y+15.821,-1.135,1.076,.66],[y+19.12,-.412,.62,.327]],2.713)
    box(q,'black',0,y+8.866,3.381,1.269,12.764,.236,.092)
    box(q,'ice',.012,y+8.881,3.524,.384,11.513,.138)
    for(const t of [3.871,11.83,13.726])
     box(q,'nickel',0,y+t,3.626,1.702,.335,.319)
   }
  }
  for(const y of [2.6,19.17,22.026,38.917,58.35])disk(p,y,3.781,1.197,'iron')
  disk(p,59.745,3.469,2.255)
  for(const s of [1,-1]){
   const a=s===1?.105:.227,b=s===1?.502:.598
   const v=shaft(6,'Busway lift',66,a,b)
   const rail=crank(v,6,b-.015,b+.21,s,s>0?8.41:7.732,2.273,49.23,1.824,.272,1.407)
   const H=s>0?54.873:51.66
   const line=s>0?[[0,0],[8.84,-.7],[24.671,-.7],[29.152,.716],[46.82,.716],[H,0]]:
    [[0,0],[6.856,.556],[11.76,-.643],[31.748,-.643],[37.971,.967],[H,.967]]
   const trough=(c,u,d,t,z)=>forge(rail,c,line.map(([y,x])=>
    [y,x+u-d,x+u+d,t]),z,s)
   trough('gun',0,2.573,1.437,-.71)
   trough('black',0,1.782,.352,.936)
   trough('copper',0,1.076,.305,1.379)
   trough('ice',0,.426,.232,1.677)
   for(const k of [-1,1]){
    trough(k===1?'iron':'red',k*1.791,.543,1.347,1.413)
    trough(k===1?'white':'gun',k*1.791,.198,.131,2.749)
    trough('nickel',k*.96,.131,.204,1.786)
   }
   for(const j of [3,7,16,19,34,41,H-4]){
    const x=line.findIndex(([y])=>y>j)
    const [Y,U]=line[x-1],[Z,V]=line[x]
    const dx=s*lerp(U,V,(j-Y)/(Z-Y))
    box(rail,'iron',dx,j,2.091,3.444,1.219,.736,.17)
    box(rail,'black',dx,j,2.487,2.361,.82,.224)
    box(rail,j===3?'ice':'nickel',dx,j,2.644,1.981,.211,.155)
   }
   for(const k of [0,H-2.062]){
    box(rail,'gun',0,k+1,0,5.152,2.269,5.772,.409)
    pin(rail,0,k+1,2.899,1.055,.46)
   }
   if(s>0)catchers(rail,6,-s,.61,.973,2.873,2.86,[[39,13.482,3.372],
    [29.624,9.245,2.32],[20.352,9.149,1.663],[8.522,11.67,3.08]],'red')
   else {
    const q=turn(rail,'Service spine',6,.673,.914,-2.777,0,0,'y',-1.48,0)
    for(const d of [-1,1])cyl(q,'copper',-.783,23.584,d*.647,.427,43.61,16)
    for(let k=0;k<5;k++){
     const y=3.275+k*9.82
     box(q,'iron',-.521,y,0,1.814,2.559,3.428,.338)
     fins(q,-.568,y,1.657,1.32,1.808,4)
    }
    mirror(q,-.437,22.73,1.861,.568)
   }
  }
 }
 // VII. The staggered cryogenic rack has one tall pressure vessel, one
 // short two-stage condenser and a bank of cross-flow heat exchangers.
 {
  const p=shaft(7,'Cryogen manifold',79,0,.397,-.639)
  cyl(p,'iron',0,38.73,0,3.16,77.46,20)
  disk(p,0,3.671,2.48)
  disk(p,76.19,3.853,2.81,'iron')
  for(let j=0;j<9;j++){
   const g=group(p,'Cryogenic return',0,0,0,tau*j/9)
   cyl(g,j%3?'gun':'copper',0,39.671,3.16,.416,73.99,12)
   box(g,'iron',0,38.764,3.53,.366,71.842,.304)
   for(let k=0;k<8;k++)box(g,k%3===0?'red':'black',0,k*8.74+8,3.466,1.726,2.631,.953,.113)
  }
  for(const y of [7.2,16.04,33.32,50.81,68.601])disk(p,y,4.244,2.043,'iron')
  for(const [j,angle,L,Y,H,R] of [[0,.163,8.394,2.727,68.66,3.632],
    [1,PI+.763,8.863,9.48,61.822,3.126],[2,-1.235,8.663,4.35,53.27,2.645]]){
   const a=.082+.116*j,b=.437+.119*j
   const q=shaft(7,'Accumulator hoist',H+L+Y+2,a,b)
   const arm=crank(q,7,b-.013,b+.194,1,L,Y,H-3.43,1.743,angle,1.387)
   if(j===0){
    vessel(arm,R,H,'nickel')
    for(let k=0;k<3;k++){
     const pos=.221+k*.164
     const q=turn(arm,'Outer heat shield',7,.679+k*.058,.832+k*.068,
      0,H*pos,0,'y',-1.448,.746)
     const shell=[[3.753,-3.55],[4.11,-3.489],[4.572,-2.921],[4.572,2.742],[4.032,3.922],[3.746,3.977],[3.753,-3.55]]
     part(q,new T.LatheGeometry(shell.map(v=>new T.Vector2(...v)),12,-.415,.871),'red',0,0,0)
     fins(q,0,0,4.488,2.776,4.771,7)
    }
    for(const s of [-1,1])pipe(arm,s>0?'iron':'copper',[[0,1,0],[0,1,s*3.814],
     [.056,6,s*4.067],[.056,H-6,s*4.067],[0,H-1,s*3.81],[0,H-1,0]],.255)
   }else if(j===1){
    vessel(arm,R,H*.57,'red')
    const top=group(arm,'Condensation drum',0,H*.57,0)
    vessel(top,R*.89,H*.43,'white')
    disk(arm,H*.57-1.31,R*1.256,2.593)
   }else{
    box(arm,'gun',0,H*.5,0,4.255,H,4.637,.629)
    for(const s of [-1,1]){
     cyl(arm,s===1?'red':'nickel',s*1.926,H*.5,2.426,.46,H*.95,12)
     for(let k=0;k<3;k++){
      const y=H*(.161+.333*k)
      fins(arm,0,y,2.533*s,2.784,H*.271,11)
     }
    }
    for(let k=0;k<8;k++){
     const q=turn(arm,'Variable pitch louvre',7,.721+.021*k,.842+.021*k,
      1.745,3.58+k*5.91,0,'z',0,-1.037+.048*k)
     const l=6.39-k*.297
     forge(q,k===0?'red':'iron',[[0,-.393,.563,2],[l*.59,-.707,.687,2.35],[l,-.239,.241,1.871]])
     pin(q,0,0,2.216,.661,.365)
    }
    mirror(arm,0,H*.346,2.501,.707)
   }
  }
 }
 // VIII. The throat is fixed on the vertical firing axis. Side rails have
 // independent rise, splay, extension and closing drives. Their asymmetric
 // contact shoes leave a clear path all the way above the throat.
 {
  const p=shaft(8,'Axial launch throat',42.1,0,.355,.417)
  disk(p,0,4.471,3.113)
  cyl(p,'black',0,21,0,3.636,41.74,20)
  for(let j=0;j<10;j++){
   const g=group(p,'Throat return',0,0,0,j*tau/10+.082)
   forge(g,j%3?'iron':'red',[[2,-.641,.623,.423],[9,-.938,.938,.866],
    [31,-1.033,1.013,.786],[39.2,-.499,.518,.337]],3.721)
   box(g,'gun',0,19.42,4.535,1.369,18.484,.444,.16)
   box(g,'ice',0,19.42,4.786,.398,16.832,.123)
   fins(g,0,31.313,4.457,1.366,4.842,6)
  }
  disk(p,6,4.964,2.036,'iron')
  disk(p,35.248,4.76,2.828)
  for(let j=0;j<5;j++)cyl(p,j%2?'copper':'gun',0,38.624+j*.58,0,4.263-j*.191,.536,24)
  hoop(p,'ice',0,41.748,0,2.922,.174,32)
  cyl(p,'lens',0,41.907,0,2.689,.158,32)
  hoop(p,'ice',0,41.979,0,.872,.02,24)
  mirror(p,0,11.884,4.514,.686)
  for(const s of [-1,1]){
   const high=s===-1, span=high?16.671:13.248, pitch=high?1.444:1.36
   const lower=3.12+span*Math.cos(pitch)
   const full=(high?145:95.58)-lower, a=high?.058:.203, b=high?.391:.509
   const rig=shaft(8,high?'Long rail lift':'Short rail lift',80.4,a,b)
   const rail=crank(rig,8,b-.01,b+.215,s,span,3.12,24,2.965,.32,pitch)
   const heel=group(rail,'Armoured heel')
   forge(heel,'gun',[[-2.61,-1.981,1.483,1.423],[.341,-2.98,2.882,2.782],
    [23,-3.161,3.153,2.926],[36,-2.791,2.786,2.493],[47.69,-1.777,2.558,2.13]],0,s)
   for(const k of [-1,1]){
    forge(heel,k===1?'iron':'black',[[.07,-2.245,1.01,.875],[5.13,-2.562,2.594,1.121],
     [27.38,-2.23,2.581,1.119],[41,-1.095,1.761,.65]],k*2.548,s)
    for(const y of [3.523,25.642])pin(heel,0,y,k*3.233,2.021,1.336)
    fins(heel,0,13.11,k*3.543,3.68,11.239,9)
   }
   // The large side fairing unrolls from the back edge on a long pin.
   const wing=turn(rail,'Raked fairing',8,b+.073,b+.328,s*2.244,0,-1.53,'y',-s*1.604,0)
   const W=high?7.881:7.314
   cyl(wing,'nickel',0,21.7,0,.681,43.832,12)
   forge(wing,'iron',[[.481,0,1.36,.84],[8.335,0,W,2.331],
    [25.67,0,W*.922,2.612],[39.92,0,W*.49,2.164],[45.18,.063,.883,.864]],0,s)
   forge(wing,'red',[[5.156,.419,2.418,.812],[11,.256,W-.594,1.681],
    [24,.412,W*.821,1.751],[37.81,.369,W*.299,.932]],2.112,s)
   for(let k=0;k<3;k++)beam(wing,k===2?'white':'gun',
    [s*1.18,12.23+k*2,3.815],[s*W*.68,14.53+k*2,3.815],1.053,.476)
   const blade=slide(rail,'Telescoping back iron',8,b+.086,b+.37,0,2,0,0,38.71,0)
   const edge=turn(blade,'Sidewall latch',8,b+.292,b+.462,s*2.113,1.842,-1.66,'y',-s*1.603,0)
   forge(edge,'iron',[[0,-.24,1.532,1.33],[8.913,-.117,5.061,1.962],
    [28.194,.014,4.127,1.866],[39.184,.031,1.559,.933]],0,s)
   forge(edge,high?'red':'gun',[[1.522,.122,1.037,.67],[11.42,.262,4.463,.953],
    [22.711,.267,3.654,.951],[38.105,.144,1.058,.573]],1.709,s)
   for(let k=0;k<4;k++)box(edge,'nickel',s*2.41,11.477+k*2.132,2.687,2.539,.558,.341)
   const L=high?52.3:full-40.71
   forge(blade,'iron',[[0,-1.818,1.623,1.883],[11,-2.722,2.661,2.512],
    [L*.634,-2.683,2.65,2.241],[L-7.78,-2.266,high?2.214:1.172,1.865],
    [L,high?-1.992:-2.771,high?1.99:-.442,1.143]],0,s)
   for(const d of [-1,1]){
    const profile=[[2,-1.921,1.46,.76],[12,-1.831,2.116,.961],
     [L-12,-1.773,1.783,.846],[L-3.89,-1.584,.14,.517]]
    forge(blade,'black',profile,d*1.982,s)
    forge(blade,d===1?'red':'gun',[[5,-.972,1.001,.421],[14,-.753,1.591,.639],
     [L-14,-.391,1.377,.512],[L-6,-1.123,-.311,.296]],d*2.798,s)
    beam(blade,'ice',[-s*1.37,6.93,d*2.808],[-s*1.33,L-8.179,d*2.719],.546,.371)
   }
   for(const y of [7.021,L*.605,L-9.068]){
    box(blade,'gun',0,y,0,5.791,1.926,5.669,.41)
    box(blade,'nickel',0,y+.195,2.881,4.774,.612,.592)
   }
   if(high){
    const top=slide(blade,'Needle carrier',8,.616,.922,0,2,0,0,44.3,0)
    const N=full-40.71-46.3
    forge(top,'gun',[[0,-1.82,1.824,1.617],[9.871,-2.651,2.897,2.26],
     [N*.577,-3.291,2.123,1.912],[N-9.4,-4.611,-.087,1.048],
     [N,-5.235,-4.471,.371]],0,s)
    for(const k of [-1,1]){
     forge(top,'red',[[5.898,-1.59,1.72,.769],[15,-2.148,2.556,.849],
      [N*.55,-2.42,1.52,.731],[N-10.1,-3.343,-.305,.621],[N-3.1,-4.424,-3.72,.218]],k*1.464,s)
     forge(top,'ice',[[8.091,-2.346,-1.783,.318],[N*.54,-3.114,-2.33,.331],
      [N-9.816,-4.468,-3.691,.214],[N-.389,-5.15,-4.968,.12]],k*.896,s)
    }
    // A long folded heat spreader breaks the outer edge of the needle.
    // It opens only after its heel has cleared the top catcher.
    const knife=turn(top,'Ablative side blade',8,.793,.993,-1.462,1.29,1.484,'y',-1.551,.116)
    forge(knife,'iron',[[1,-1.46,.31,1.085],[10,-5.707,.143,1.633],
     [19.116,-5.143,.156,1.549],[34.771,-1.421,.307,.941],
     [40.24,.263,.752,.627]])
    forge(knife,'red',[[3.331,-1.319,.2,.493],[11.351,-4.813,-.18,.729],
     [17.175,-4.307,-.137,.747],[30.191,-1.067,-.166,.366]],1.225)
    for(let j=0;j<5;j++)beam(knife,j===4?'ice':'gun',[-3.744,10.74+j*1.464,1.97],
     [-.942,12.005+j*1.464,1.97],.692,.237)
    cyl(knife,'nickel',0,12.483,0,.36,23.946,12)
    for(const y of [5.611,23.179])pin(knife,0,y,1.251,1.146,1.37)
    beam(top,'ice',[1.747,10.01,1.813],[2.875,29.395,1.976],.633,.313)
    catchers(blade,8,-s,.668,.975,-s*2.58,1.889,
     [[36.6,12,3.141],[22.294,13.932,4.27],[9.779,12.37,4.513]],'iron')
    // Individual gravity vanes fan downwards from one end of the rail.
    // The two raked profiles travel with the hinge, including the bright tip.
    for(let j=0;j<8;j++){
     const t=.588+.039*j,y=3.22+j*5.48,length=19.119-1.74*j
     const g=turn(blade,'Quench fin',8,t,t+.122,2.247*s,y,0,'z',0,
      -s*(2.284-.083*j))
     forge(g,j===0||j===5?'red':'iron',[[0,-1.18,1.232,1.701],
      [length*.255,-1.707,1.76,1.83],[length*.89,-1.119,1.191,1.281],
      [length,-.342,.46,.827]])
     beam(g,'black',[0,length*.229,1.826],[0,length*.864,1.318],.87,.374)
     beam(g,j===0?'ice':'nickel',[0,length*.448,1.868],[0,length*.788,1.586],.324,.192)
     pin(g,0,0,0,1.671,4.363,j%2?'red':'white')
    }
   }else{
    // The short rail terminates in an exposed breech and one service
    // magazine. No reflected copy of the long needle or its vane pack.
    const magazine=turn(blade,'Side magazine',8,.691,.927,s*2.451,0,0,'y',s*1.704,0)
    for(const y of [1,25.22]){
     const g=group(magazine,'Quench bottle',2.166,y,0)
     vessel(g,2.08,y===1?23.3:13.62,y===1?'white':'nickel')
     for(const h of [y+2.76,y+(y===1?19.4:10.822)])
      box(magazine,'gun',1.719,h,0,5.588,1.166,4.212,.431)
    }
    catchers(rail,8,-s,.613,.951,-s*2.684,2.926,
     [[34.488,9.712,2.791],[19.941,14.129,3.419],[4.731,14.99,4.31]],'red')
    for(let j=0;j<4;j++){
     const g=turn(blade,'Field divider',8,.764+.044*j,.856+.044*j,
      -2.211,10.389+j*7.131,0,'z',0,.877+j*.171)
     forge(g,j===3?'red':'gun',[[0,-.627,.667,1.049],[3.261,-.871,.693,1.753],
      [6.16+j*.611,-.299,.301,.769]])
     pin(g,0,0,0,1.208,3.92)
    }
   }
  }
 }
 // Split the pressure housings on the same oblique plane as the cranks.
 // Keep both halves on parallel guide stages for the entire loading cycle.
 // Clipping the faces here at fabrication time preserves the original
 // profiles and makes the two travelling casings separate rigid meshes.
 function splitHousing(p,n){
  const H=n===8?42:seat[n]-seat[n-1],angle=.32,u=Math.sin(angle),v=Math.cos(angle)
  const out=[new Map(),new Map()],optical=p.children.find(o=>o.name==='Optical pickup')
  if(optical)p.remove(optical)
  p.updateMatrixWorld(true)
  p.traverse(mesh=>{
   if(!mesh.isMesh)return
   const g=mesh.geometry,idx=g.index,attr=g.attributes.position,colour=mesh.material.name
   const vertices=[]
   for(let k=0;k<attr.count;k++){
    const a=new T.Vector3().fromBufferAttribute(attr,k).applyMatrix4(mesh.matrixWorld)
    vertices.push([a.x*v-a.z*u,a.y,a.x*u+a.z*v])
   }
   for(let k=0;k<(idx?idx.count:attr.count);k+=3){
    const face=[0,1,2].map(j=>vertices[idx?idx.getX(k+j):k+j])
    for(let m=0;m<2;m++){
     const s=m?1:-1,poly=[]
     for(let j=0;j<3;j++){
      const a=face[j],b=face[(j+1)%3]
      if(s*a[2]>=0)poly.push(a)
      if(a[2]*b[2]<0){
       const t=a[2]/(a[2]-b[2])
       poly.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t),0])
      }
     }
     if(poly.length<3)continue
     if(!out[m].has(colour))out[m].set(colour,[])
     const arr=out[m].get(colour)
     for(let j=1;j+1<poly.length;j++)arr.push(...poly[0],...poly[j],...poly[j+1])
    }
   }
  })
  p.clear()
  const deck=group(p,'Split loader bed',0,0,0,angle)
  const reach=[0,0,0,0,0,2.44,3.943,5.012,5.421][n]
  const width=[0,0,0,0,0,2.154,2.675,3.065,3.561][n]
  for(let m=0;m<2;m++){
   const s=m?1:-1, q=group(deck,'Pressure shutter')
   if(optical&&m)group(q,'Optical sled',0,0,0,-angle).add(optical)
   for(const [colour,points] of out[m]){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.computeVertexNormals()
    part(q,g,colour,0,0,0)
   }
   const shoe=group(deck,'Nested guide')
   const start=[0,0,0,0,0,.296,.298,.248,.211][n]
   const end=[0,0,0,0,0,.881,.796,.858,.696][n]
   drives.push(t=>{
    const f=ramp(t,n-1+start,n-1+start+.119)-ramp(t,n-1+end,n-.006)
    // Reopen the existing split cases in sequence. Each later carrier
    // rides up the same through-track, not through a locked lower case.
    let d=reach*f
    for(let next=n+1;next<=8;next++){
     const delay=.044*(n-5)
     const enter=next-1+.031+delay
     const exit=next-1+[0,0,0,0,0,0,.593,.673,.512][next]+delay
     d+=reach*(ramp(t,enter,enter+.114)-ramp(t,exit,exit+.153))
    }
    q.position.z=s*(d+.012)
    shoe.position.z=s*d*.48
   })
   box(q,'gun',0,H*.5,.141*s,2*width,H-.148,.302)
   for(const d of [-1,1]){
    const x=d*width*.884
    cyl(q,'nickel',x,H*.491,0,.164,H*.956,10)
    box(q,'ice',x,H*.491,-s*.159,.112,H*.886,.072)
    for(const y of [H*.061,H*.298,H*.762,H*.944]){
     box(q,'iron',x,y,0,.661,H*.044,.816,.085)
     box(q,'red',x,y,-s*.396,.443,H*.021,.12)
    }
    const r=reach*.553
    box(deck,'black',x,.613,s*r*.5,.684,.832,r+.168,.08)
    box(shoe,'nickel',x,.614,s*r*.5,.517,.496,r+.464)
    box(q,'gun',x,.623,s*.352,.789,.948,1.091,.131)
   }
  }
 }
 for(const [p,n] of loaders)splitHousing(p,n)
 function update(phase){
  for(let k=0;k<drives.length;k++)drives[k](phase)
 }
 update(0)
 return update
}
