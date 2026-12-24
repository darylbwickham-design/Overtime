// JACKET • Plate-and-shell cooling train. Metres in the deck coordinate frame.
// Each load is a pair of curved pressure doors folded back to back at a pintle.
function jacket({T,root,group,part,box,cyl,beam,pipe,PI,ramp,lerp,skin}){
 const bank=group(root,'Thermal jacket')
 bank.userData.zone=2
 const tau=2*PI,arc=PI/6,axis=11.01
 const pinX=axis*Math.sin(arc*.5),pinZ=axis*Math.cos(arc*.5)
 const motion=[]
 const weld=(node,a,b,start,end)=>{node.userData.weld={a,b,start,end}}
 let delivery=0
 // Keep both load-bearing collars in their original sections. Only the
 // axial runs between the shoulders are shorter on the 52 m jacket.
 const station=y=>7.05+(y-7.05)*40.11/67.11

 // Draw a raked casting directly on the cylinder. Width stations are in
 // fractions of a 30-degree sector, so the left and right lips remain
 // concentric even at a diagonal scarf or a change in outer radius.
 function cast(p,c,back,stations){
  const vertices=[],indices=[],n=7
  const xyz=(x,y,r)=>[r*Math.sin(arc*x),y,r*Math.cos(arc*x)]
  function quad(a,b,c,d){
   const k=vertices.length/3
   vertices.push(...a,...b,...c,...d)
   indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  let previous
  for(const [i,[y,l,r,outer]] of stations.entries()){
   const edge=[]
   for(let j=0;j<=n;j++){
    const u=l+(r-l)*j/n
    edge.push([xyz(u,y,back),xyz(u,y,outer-(j===0||j===n?.172:0))])
   }
   if(i){
    for(let j=0;j<n;j++){
     quad(previous[j][1],previous[j+1][1],edge[j+1][1],edge[j][1])
     quad(previous[j][0],edge[j][0],edge[j+1][0],previous[j+1][0])
    }
    quad(previous[0][0],previous[0][1],edge[0][1],edge[0][0])
    quad(previous[n][0],edge[n][0],edge[n][1],previous[n][1])
   }
   for(let j=0;j<n;j++){
    if(i===0)quad(edge[j][0],edge[j+1][0],edge[j+1][1],edge[j][1])
    if(i===stations.length-1)quad(edge[j][0],edge[j][1],edge[j+1][1],edge[j+1][0])
   }
   previous=edge
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  part(p,g,c,0,0,0)
 }
 // Face-mounted flanged valve. Axial offsets are relative to its diameter.
 function wheel(p,x,y,z,r,c='orange'){
  for(const [colour,a,b,k] of [['black',-.115,.126,1],['iron',.126,.258,.921],
   [c,.258,.344,.778],['gun',.344,.409,.548],['nickel',.409,.473,.312]]){
   cyl(p,colour,x,y,z+r*(a+b)*.5,r*k,r*(b-a),k<.4?8:20).rotation.x=PI/2
  }
  if(r>1.3){
   for(let k=0;k<8;k++){
    const a=k*PI/4
    cyl(p,'gun',x+.832*r*Math.sin(a),y+.832*r*Math.cos(a),z+.28*r,.056*r,.111*r,6).rotation.x=PI/2
   }
  }
 }
 function vents(p,x,y,z,w,h,n,colour){
  box(p,'black',x,y,z,w,h,.286)
  for(let j=0;j<n;j++){
   box(p,j===0?'copper':colour,x,y+h*((j+.5)/n-.5),z+.162,w*.945,h*.44/n,.538).rotation.x=-.298
  }
 }
 function hinge(p,y){
  cyl(p,'gun',0,y,0,.505,2.078,14)
  cyl(p,'nickel',0,y,0,.561,1.057,14)
  cyl(p,'orange',0,y,0,.584,.351,14)
 }

 // Three rings of converging field shoes. Each segment runs up the shaft
 // flat against its carrier. Opposed trunnions then turn the silver pole
 // faces inwards, with the copper windings visible through the open ribs.
 function focus(p,k){
  for(const [n,y] of [14.75,27.51,45.334].entries()){
   const side=n===2?-1:1,r=10.826,central=n===1
   const pivot=group(p,'Field trunnion',0,y,r)
   const leaf=group(pivot,'Converging pole',0,0,-r)
   const R=central?5.087:5.381
   for(const x of [-1,1]){
    box(p,'iron',x*.804,y,10.912,.466,.429,.244,.043)
    cyl(p,'orange',x*.804,y,r,.136,.692,12).rotation.z=PI/2
    box(leaf,'iron',x*.814,0,(r+R)/2,.343,.205,r-R)
    box(leaf,'nickel',x*.812,0,(r+R)/2,.152,.237,r-R-.337)
    box(leaf,'copper',x*.516,0,8.154,.156,.167,4.333)
   }
   box(leaf,'gun',0,0,8.211,.714,.152,4.877)
   for(const s of [-1,1]){
    box(leaf,central?'signal':'ice',0,s*.083,8.411,.147,.04,3.858)
    for(const b of [6.624,8.94,9.712])box(leaf,'gun',0,s*.091,b,1.944,.044,.228)
   }
   for(const [c,a,b,offset,depth] of [
    ['iron',R,R+.93,0,.164],['black',R+.868,R+1.246,0,.137],
    ['copper',R+.291,R+.876,0,.204],['ice',R,R+.283,0,.216],
    ['gun',R+.324,R+.447,0,.239],['gun',R+.668,R+.791,0,.239],
    [central?'signal':'orange',R+.981,R+1.171,0,.175]
   ])skin(leaf,c,offset-depth/2,offset+depth/2,b,b,arc-.013,b-a)
   // Both windings remain captive on the shoe, one above and one below.
   const windings=[]
   for(const s of [-1,1]){
    const w=group(leaf,'Field winding')
    const guide=group(leaf,'Pole shank')
    for(const x of [-.86,.86]){
     box(guide,'iron',x,0,R+.421,.276,.359,.344,.039)
     box(guide,'orange',x,0,R+.268,.121,.302,.088)
    }
    skin(w,'gun',-.067,.067,R+.792,R+.792,arc-.048,.636)
    skin(w,'copper',-.086,.086,R+.723,R+.723,arc-.065,.492)
    skin(w,'ice',-.097,.097,R+.521,R+.521,arc-.069,.122)
    windings.push({w,guide})
   }
   const start=delivery+.203+[.004,.021,0][n]+(k%2)*.009
   // Run across the two landing shoulders where the tangential shoes meet.
   if(central){
    const angle=arc/2-.0065
    const point=d=>[d*Math.sin(angle),.086,d*Math.cos(angle)]
    weld(leaf,point(R+.07),point(R+1.182),6.946+(k%3)*.003,6.981+(k%3)*.003)
   }
   motion.push(t=>{
    const a=ramp(t,start,start+.052)
    pivot.rotation.x=side*PI*.5*(1-a)
    const reach=.487*ramp(a,.45,1)
    for(let j=0;j<2;j++){
     windings[j].w.position.y=(j*2-1)*reach
     windings[j].guide.position.y=(j*2-1)*reach*.5
    }
   })
  }
 }

 function liner(p,release,k){
  // Continuous back and returns. Feet are recessed at the two support
  // heads. The lower shoulder only flares above their swept height.
  skin(p,'gun',0,52,11.182,11.182,arc+.0003,.151)
  // Inside face of the hoist. Stagger the two sets of transverse locking
  // lands so the polished tracks meet back to back as the hinges fold.
  const guide=group(p,'Hoist track',0,0,0,.208)
  skin(guide,'black',7,47,11.058,11.058,.064,.168)
  skin(guide,'nickel',8.291,45.612,10.911,10.911,.035,.068)
  for(const y of [8.15,21.53,33.926]){
   const row=y+(k%2)*3.118
   skin(p,'iron',row,row+2.267,11.064,11.064,arc-.017,.216)
   skin(p,'black',row+.481,row+1.827,10.888,10.888,arc-.041,.091)
   skin(p,k%3?'trim':'orange',row+.858,row+1.412,10.812,10.812,arc-.134,.093)
  }
  focus(p,k)
  skin(p,'iron',.054,2.674,11.197,11.197,arc-.0008,.243)
  skin(p,'iron',2.674,5.867,11.203,12.841,arc-.001,.824)
  skin(p,'gun',5.866,7.048,12.84,12.84,arc-.001,1.645)
  skin(p,'copper',6.237,6.668,12.924,12.924,arc-.0008,.283)
  skin(p,'black',7.046,47.26,11.465,11.465,arc-.001,.314)
  skin(p,'gun',47.26,49.041,13.336,13.852,arc-.001,2.319)
  skin(p,'iron',49.039,52,14,14,arc-.0008,2.931)
  skin(p,k%3?'trim':'orange',49.498,51.618,14.069,14.069,arc-.011,.124)
  skin(p,'black',50.048,51.061,14.112,14.112,arc-.059,.119)
  skin(p,k%4?'nickel':'ice',50.244,50.761,14.168,14.168,arc-.175,.12)
  // Two nested radial shoes take the deck load. In the loader these
  // ride immediately behind the end mouldings. The inner heel sets a
  // true open bore to carry the next lift.
  for(const [y0,y1] of [[.001,1.438],[50.621,51.998]]){
   const a=group(p,'Socket slide'),b=group(p,'Throat slide')
   skin(a,'iron',y0,y1,11.077,11.077,arc-.0004,3.685)
   skin(b,'black',y0+.001,y1-.001,7.481,7.481,arc-.0004,2.532)
   skin(b,'nickel',y0+.188,y1-.17,7.58,7.58,arc-.017,.214)
   release.push((f,load)=>{
    a.position.z=lerp(2.74,.108,load)*(1-f)
    b.position.z=lerp(5.438,3.563,load)*(1-f)
   })
  }
 }

 // Each crossed pair uses fixed-length links. The rear rollers run along
 // vertical channels while the opposite pins bear on the translating bed.
 function scissors(p,y,x,z,stroke,release,progress){
  const L=stroke+.369
  for(const side of [-1,1]){
   const runner=group(p,'Scissor drive',x*side,y,z)
   box(runner,'gun',0,0,0,.351,L+.487,.326)
   for(const sign of [-1,1]){
    const bar=group(runner,'Pressure link',sign*.107)
    box(bar,sign>0?'orange':'iron',0,L/2,0,.191,L,.301,.061)
    for(const end of [0,.5,1])
     cyl(bar,end===.5?'gun':'nickel',0,L*end,0,.201,.211,10).rotation.z=PI/2
    release.push((f,u,v)=>{
     const d=stroke*progress(f,u,v)
     bar.position.y=-sign*.5*Math.sqrt(L*L-d*d)
     const a=Math.asin(d/L)
     bar.rotation.x=sign>0?a:PI-a
    })
   }
  }
 }
 function pressure(p,index,release,lo,hi,paint,r,port=0){
  const h=hi-lo,mid=(lo+hi)*.5
  // Swing from the end furthest from the shared instrument manifold.
  // The other saddle is carried by a folding knee, pinned at both ends.
  const sign=index%2?-1:1,direction=port||sign
  const span=h-2*r,anchor=mid-direction*span/2
  const ram=group(p,'Pivot carriage',0,anchor,11.362)
  const cradle=group(ram,'Tank hinge')
  const frame=group(cradle,'Pressure cradle',0,-anchor,.546)
  const shell=group(frame,'Accumulator',0,mid)
  const reach=index===2?2.745:index===0?2.46:2.291
  const travel=Math.min(1.33,(h-2*r-2.619)*.204)
  const lift=f=>ramp(f,lo<20?0:.06,lo<20?.926:1)
  const angle=Math.min(.586,2*Math.asin(Math.min(.45,2.817/span)))
  const arm=span*Math.sin(angle*.5)+.218
  const knee=group(ram,'Toggle pivot',0,direction*span)
  const follower=group(knee,'Moving elbow')
  for(const x of [-1,1]){
   cyl(cradle,'orange',2.233*x,0,0,.393,.916,16).rotation.z=PI/2
   for(const [i,link] of [knee,follower].entries()){
    const a=x*(1.847+i*.342)
    box(link,i?'orange':'iron',a,arm/2,0,.298,arm,.352,.048)
    for(const y of [0,arm])cyl(link,'nickel',a,y,0,.249,.393,12).rotation.z=PI/2
   }
  }
  release.push((f,u,v)=>{
   const theta=angle*ramp(f,.136,.917)*(1-ramp(v,.153,.927))
   ram.position.z=11.362+reach*lift(f)
   cradle.rotation.x=direction*theta
   const a=theta/2,b=Math.asin(span*Math.sin(a)/arm)
   knee.rotation.x=(direction===1?PI:0)+direction*(a-b)
   follower.position.set(0,arm,0)
   follower.rotation.x=direction*(2*b-PI)
  })
  cyl(shell,paint,0,0,0,r-.036,h-2*r+.414,28)
  for(const s of [-1,1]){
   const y=s*(h*.5-r),cap=group(shell,'Dished head')
   const line=[]
   for(let k=0;k<=7;k++){
    const a=(s<0?k-7:k)*PI/14
    line.push(new T.Vector2(r*Math.cos(a),y+r*Math.sin(a)))
   }
   part(cap,new T.LatheGeometry(line,28),paint,0,0,0)
   release.push((f,u,v)=>cap.position.y=-s*travel*(1-ramp(v,s<0?.015:.136,s<0?.513:.638)))
   scissors(p,mid+y,1.832,11.362,reach,release,lift)
   box(shell,'iron',0,y,-1.824,5.079,2.135,2.048,.338)
   for(const [c,dy,w,d] of [['gun',0,1.658,.149],['nickel',.456,.312,.214],
    ['copper',-.483,.241,.221],[paint==='orange'?'white':'orange',-1.472,1.023,.034]]){
    cyl(cap,c,0,y+s*dy,0,r+d,w,24)
   }
   cyl(cap,'iron',0,s*(h*.5-.104),0,1.112,1.198,20)
   // The two necks facing the instrument ram terminate in flush flanges.
   cyl(cap,'copper',0,s*(h*.5+(s===port?.295:.444)),0,1.203,.391,20)
   if(s!==port)cyl(cap,'gun',0,s*(h*.5+1.162),0,.786,1.132,16)
   const z=r+.15,sy=y-s*.828
   // One short chord on the exposed tangent of each flange.
   weld(cap,[-.43,sy,z-.011],[.43,sy,z-.011],delivery+(s<0?.252:.261),delivery+(s<0?.283:.293))
  }
  const gauge=group(shell,'Sight tube',0,0,0,sign*.379)
  const gl=Math.min(h*.44,17.49)
  box(gauge,'gun',0,.5,r-.036,.914,gl,.342,.123)
  box(gauge,'black',0,.5,r+.147,.576,gl-.397,.134)
  box(gauge,'ice',0,.5-gl*.092,r+.217,.21,gl*.663,.068)
  for(const x of [-.337,.337])cyl(gauge,'nickel',x,.5,r+.167,.075,gl-.181,8)
  if(h>24){
   const y=-h*.261
   cyl(shell,'gun',0,y,0,r+.141,2.314,24)
   cyl(shell,'orange',0,y,0,r+.181,1.331,24)
   const dial=group(shell,'Bleed valve')
   wheel(dial,0,y,r+.113,.931,'iron')
   release.push((f,u,v)=>dial.position.z=-.423*(1-ramp(v,.764,1)))
  }
  const x=-sign*2.46
  pipe(shell,'copper',[[0,-h/2-.413,0],[x*.623,-h/2-.24,.701],[x,-h/2+1.16,1.266],
   [x,-h/2+3.1,1.32],[x,h/2-3.1,1.32],[x,h/2-1.16,1.266],
   [x*.623,h/2+.24,.701],[0,h/2+.413,0]],.197)
  for(const y of [-.271*h,0,.271*h])cyl(shell,'gun',x,y,1.32,.269,.692,12)
  // The armour rides in two races around each vessel. It covers the glass
  // during the lift, then runs round the barrel to become two side guards.
  const guardRadius=3.271
  const half=h/2-r*.74
  for(const side of [-1,1]){
   const guard=group(shell,'Sliding thermal screen')
   const track=group(shell,'Screen rollers',0,0,0,side*1.019)
   skin(guard,side===sign?'iron':'trim',-half,half,guardRadius,guardRadius,1.17,.162)
   for(const e of [-1,1]){
    const y=e*(half-.337)
    box(track,'iron',0,y,(3.04+r-.32)/2,.307,.487,3.04-r+.32)
    cyl(track,'nickel',0,y,2.989,.134,.392,12)
    skin(guard,'gun',y-.201,y+.201,guardRadius+.066,guardRadius+.066,1.184,.218)
   }
   const lip=group(guard,'Folded border',0,0,0,-side*.521)
   skin(lip,side===sign?'orange':'gun',-half+.388,half-.388,guardRadius+.057,guardRadius+.057,.096,.109)
   release.push((f,u,v)=>guard.rotation.y=side*lerp(.598,1.454,ramp(v,side===sign?.183:.292,side===sign?.916:1)))
  }
 }

 // Shoulder covers have different cut lines over each pair of end bells.
 function hood(p,lo,hi,top,paint,type,release){
  const dir=top?1:-1,h=hi-lo,mid=(lo+hi)/2
  const frame=group(p,'Welded manifold cover')
  for(const x of [-1.619,1.619])box(p,'gun',x,mid,11.695,.401,h*.639,1.337,.123)
  cast(frame,paint,11.221,[
   [lo,-.347,.411,top?12.714:13.071],[lo+Math.min(.84,h*.22),-.474,.477,13.649],
   [mid+dir*h*.207,-.488,.481,13.84],[hi-Math.min(.787,h*.22),-.46,.469,13.818],
   [hi,-.417,.343,top?13.261:12.617]
  ])
  if(h>5&&type%2){
   vents(frame,.17,mid,13.834,3.661,h*.643,Math.min(12,Math.floor(h*.827)),'iron')
   box(frame,'gun',-2.316,mid,13.577,.512,h*.884,.786,.087)
   box(frame,'orange',-2.316,mid+.128,13.982,.237,h*.551,.087)
  }else if(h>4.45)wheel(frame,-.186,mid,13.752,1.696,paint==='orange'?'white':'orange')
  else box(frame,'gun',0,mid,13.803,3.866,.642,.265)
  release.push((f,uncover)=>frame.position.z=uncover*(top?.894:.463))
 }

 function bottles(p,index,release){
  const bottom=station([12.91,0,23.18,16.116,0,14.684][index])
  const top=station([66.204,0,66.935,58.371,0,61.916][index])
  for(const side of [-1,1]){
   const rail=group(p,'Retaining lip',0,0,0,side*.223)
   box(rail,'iron',0,26.775,11.762,.664,39.758,1.324,.171)
   cyl(rail,'copper',0,26.75,12.44,.19,39.643,12)
   for(const y of [bottom+1.71,top-1.743])box(rail,'gun',0,y,12.352,.797,2.722,1.088,.169)
  }
  hood(p,7.149,bottom-1.069,false,index===2?'orange':'white',index+1,release)
  hood(p,top+1.083,47.163,true,index===3?'orange':'trim',index,release)
  if(index===0||index===5){
   const y=station(index===0?43.618:34.282)
   pressure(p,index,release,bottom,y-1.693,index?'orange':'white',2.579,index?0:1)
   pressure(p,index+1,release,y+1.694,top,index?'white':'iron',2.405,index?0:-1)
   box(p,'gun',0,y,11.831,4.614,2.392,1.659,.166)
   box(p,'orange',0,y,12.596,4.092,.562,.497)
   if(index===0){
    // The offset manifold puts the seventh focus on the common spiral.
    const foot=group(p,'Instrument manifold',0,0,0,169.5*PI/180-.173-5*arc)
    const socket=group(foot,'Instrument ram',0,y,12.939)
    const rings=[]
    for(let j=0;j<5;j++){
     const ring=cyl(foot,j%2?'nickel':'gun',0,y,12.607,1.04-j*.062,.832,20)
     ring.rotation.x=PI/2
     rings.push(ring)
    }
    for(const [c,r,d] of [['gun',1.138,.24],['orange',1.053,.13],['iron',.945,.051]])
     cyl(socket,c,0,0,-d,r,.096,24).rotation.x=PI/2
    group(socket,'Jacket sphere seat')
    release.push((f,u,v)=>{
     const dz=2.929*ramp(v,.29,.978)
     for(let j=1;j<5;j++)rings[j].position.z=12.607+dz*j*.25
     socket.position.z=12.939+dz
    })
   }
  }else pressure(p,index,release,bottom,top,index===3?'white':'orange',2.739)
 }

 // The double doors fold back on themselves. An intermediate shaft
 // carries the second skin, so no edge travels through the plenum.
 function shutters(p,y,z,half,h,tint,release,reverse){
  for(const s of [-1,1]){
   const pin=group(p,'Casing hinge',s*half,y,z)
   const w=half*.494
   const hinge=group(pin,'Return hinge',-s*w)
   for(const [j,panel] of [pin,hinge].entries()){
    cyl(panel,'iron',0,0,0,.088,h+.068,10)
    box(panel,j?'trim':tint,-s*w*.5,0,0,w-.051,h,.16,.061)
    box(panel,'gun',-s*w*.541,0,.093,.141,h*.836,.077)
    for(const d of [-1,1]){
     cyl(panel,d<0?'orange':'nickel',0,d*h*.395,0,.119,.327,10)
     box(panel,'iron',-s*w*.51,d*h*.412,.097,w*.744,.168,.092)
    }
   }
   release.push((f,u,v)=>{
    const delay=(s>0)===reverse?.048:.142
    const a=ramp(v,delay,.79+delay)
    pin.rotation.y=s*1.424*a
    hinge.rotation.y=-s*2.49*a
   })
  }
 }

 // The fin bank rides on parallel ways. Blades stay canted shut in the
 // loading passage and pitch down in groups as the plenums slide out.
 function exchanger(p,index,release){
  const big=index===1
  const lo=station(big?16.39:10.814),hi=station(big?61.27:52.483)
  const carrier=group(p,'Heat exchanger')
  const advance=(f,u)=>ramp(u,big?.08:0,1)
  for(const y of [lo+2.81,hi-2.81])scissors(p,y,1.786,11.384,2.85,release,advance)
  box(p,'gun',0,(hi+lo)/2,11.942,5.325,hi-lo,1.529,.201)
  box(carrier,'black',0,(hi+lo)/2,12.334,5.631,hi-lo,1.612,.298)
  for(const side of [-1,1]){
   box(carrier,'iron',side*2.671,(hi+lo)/2,12.916,.815,hi-lo+.651,2.69,.189)
   box(carrier,big?'orange':'white',side*2.654,(hi+lo)/2,14.162,.704,hi-lo-.104,.551,.164)
   for(const y of [lo+1.363,hi-1.363,(lo+hi)/2])
    box(carrier,'gun',side*2.647,y,13.703,.941,1.173,1.76,.197)
  }
  const n=big?11:10
  shutters(carrier,(hi+lo)/2,14.44,2.421,hi-lo-.861,big?'orange':'iron',release,big)
  for(let k=0;k<n;k++){
   const pitch=(hi-lo)/n
   const fin=group(carrier,'Pivoting vane',0,lo+(k+.5)*pitch,13.209)
   box(fin,'iron',0,0,0,4.732,.472,2.04,.115)
   box(fin,k%5===0?'copper':'nickel',0,.061,.953,4.669,.364,.266,.076)
   box(fin,'gun',0,-.232,.327,4.179,.203,.662)
   release.push((f,u,v)=>{
    const a=(big?n-k-1:k)/n*.509
    const pitchOut=ramp(v,.167+a,.484+a)
    fin.rotation.x=lerp(1.417,.301,pitchOut)
    fin.position.y=(hi+lo)*.5+(k-(n-1)*.5)*lerp(2.191,pitch,ramp(u,.318,.989))
   })
  }
  release.push((f,uncover)=>carrier.position.z=lerp(-.212,2.638,advance(f,uncover)))
  hood(p,7.155,lo-.58,false,big?'white':'orange',1,release)
  hood(p,hi+.63,47.161,true,big?'white':'trim',0,release)
 }

 function shell(p,index,release){
  const facing=index===0||index===3||index===5
  const mid=station([35.771,49.154,29.675,52.926,41.67,28.992][index])
  const gap=1.1+.552*[12.621,15.11,11.862,17.24,21.131,16.981][index]
  const flip=index%2===0?1:-1
  for(const [bottom,top,paint,j] of [[7.158,mid-gap*.5,facing?'white':'orange',0],
   [mid+gap*.5,47.138,index===3?'orange':index===0?'white':'trim',1]]){
   const h=top-bottom,dir=j?1:-1
   const leaf=group(p,'Return water jacket')
   const seam=j?bottom+.876:top-.876
   cast(leaf,paint,11.289,[
    [bottom,-.397,.424,j?12.502:12.884],
    [bottom+1.229,-.481,.479,13.729],
    [bottom+h*.36,-.482,.472,14.031],
    [top-Math.min(3.237,h*.38),-.477,.471,13.984],
    [top-1.164,-.431,.389,13.792],
    [top,-.321,.203,j?13.349:12.514]
   ])
   const u=group(leaf,'Inspection gutter',0,0,0,flip*.157)
   const m=(bottom+top)*.5
   for(const x of [-1.811,1.811])box(p,'iron',x,m,11.539,.482,h*.671,1.126,.118)
   box(u,'gun',0,m,13.898,.784,Math.max(.98,h-4.283),.312,.088)
   box(u,index===0?'orange':'nickel',0,m,14.073,.372,Math.max(.53,h-5.433),.127)
   if(h>11&&((index+j)%3!==0)){
    const inset=group(leaf,'Surface cooler',0,m,0,-flip*.056)
    const height=Math.min(13,h*.458)
    vents(inset,0,0,14.013,2.809,height,Math.round(height*.894),'iron')
    box(inset,'gun',0,dir*(height*.5+.738),14.083,3.013,.576,.327,.067)
    box(inset,'signal',0,dir*(height*.5+.738),14.256,1.787,.24,.072)
   }
   skin(leaf,'gun',seam-.394,seam+.394,13.796,13.796,arc*.77,.473)
   skin(leaf,'copper',seam-.145,seam+.145,13.838,13.838,arc*.642,.182)
   release.push((f,uncover)=>leaf.position.z=(j?.666:.429)*uncover)
  }
  const bay=group(p,'Inspection pod')
  const travel=facing?2.429:1.281
  scissors(p,mid,2.004,11.244,travel,release,f=>f)
  box(p,'black',0,mid,12.029,5.367,gap-.266,1.962,.321)
  box(bay,'iron',0,mid,12.117,5.656,gap-.677,2.737,.223)
  if(facing){
   const cowling=group(bay,'Auxiliary compressor')
   box(cowling,index===3?'white':'orange',0,mid,12.938,5.01,gap-1.507,2.212,.297)
   wheel(cowling,0,mid+flip*gap*.154,13.96,2.122,index===3?'orange':'trim')
   vents(cowling,0,mid-flip*gap*.264,14.067,3.839,gap*.276,5,'gun')
   for(const a of [-1,1])box(cowling,'gun',a*2.439,mid,13.422,.252,gap-1.217,1.243,.089)
   release.push((f,u,v)=>cowling.position.z=1.462*ramp(v,.127,.985))
  }else{
   for(const a of [-1,0,1]){
    cyl(bay,a?'copper':'nickel',a*1.342,mid,13.642,.489,gap-1,16)
    for(const s of [-1,1])cyl(bay,'gun',a*1.342,mid+s*(gap*.5-1.773),13.642,.599,.738,16)
   }
   box(bay,'orange',0,mid,14.056,4.521,1.319,.772,.157)
   shutters(bay,mid,14.669,2.159,gap-1.41,index===2?'white':'orange',release,flip>0)
   box(bay,'black',0,mid,14.436,3.163,.555,.211)
  }
  release.push(f=>bay.position.z=travel*f)
 }

 // Two pressed half-shells per lift. Their shared pin remains fixed
 // through the 150-degree sweep. The parked loads sit on a slightly
 // enlarged circle until the last opening is filled. The shoes close last.
 const order=[3,2,1,0,5,4]
 for(const [slot,index] of order.entries()){
  const carriage=group(bank,'Rotary transfer')
  const ram=group(carriage,'Outer carriage '+index)
  const door=group(ram,'Pintle',pinX,0,pinZ)
  const wing=group(door,'Trailing shutter',-pinX,0,-pinZ,arc)
  const plates=[],equipment=[]
  const start=delivery=6.035+slot*.131
  liner(ram,plates,index*2)
  liner(wing,plates,index*2+1)
  for(const y of [4.643,14.56,27.224,38.23,49.011])hinge(door,y)
  if(index===0)shell(ram,2,equipment)
  else if(index===1||index===4)exchanger(ram,index,equipment)
  else bottles(ram,index,equipment)
  if(index===2)bottles(wing,0,equipment)
  else shell(wing,index,equipment)
  const az=.173+tau*index/6
  const delay=[.006,.002,.009,0,.004,.007][index]
  const bias=[.82,.93,.74,.88,.79,.96][index]
  const close=u=>u+bias*u*(1-u)
  motion.push(t=>{
   const f=t-start
   const lift=ramp(f,0,.129)
   const turn=ramp(f,.146,.204)
   const slide=ramp(f,.129,.171)
   const latch=ramp(t,6.94,6.986)
   const spread=ramp(f,.176,.207)*(1-ramp(t,6.921,6.96))
   const park=(slot-2)*.068
   const entry=slot===5?-.032:park-.289
   // Lift on a keyed guide: the loaded pintle enters at its docking
   // azimuth. The only yaw is the short indexing stroke after the fold.
   const uncover=close(ramp(f,.196+delay,.247+delay*.4))
   const out=close(ramp(f,.209+delay,.266+delay*.35))
   const expose=close(ramp(f,.233+delay,.294))
   // Queue the six loads in separate cradles beneath the deck. The next
   // cradle takes the vacated position during the previous delivery.
   let waiting=0
   for(let n=0;n<slot;n++)waiting+=1-ramp(t,6.035+n*.131,6.164+n*.131)
   carriage.position.y=lerp(-52.147,96,lift)-52.84*waiting
   carriage.rotation.y=az+lerp(entry,slot===5?0:park,ramp(f,.194,.238))*(1-ramp(t,6.921,6.96))
   ram.position.z=-pinZ*(1-slide)+1.139*spread
   ram.position.x=.306*spread
   door.rotation.y=(PI-arc)*(1-turn)
   for(const move of plates)move(latch,ramp(f,.129,.196))
   for(const move of equipment)move(out,uncover,expose)
  })
 }
 return phase=>{for(const m of motion)m(phase)}
}
