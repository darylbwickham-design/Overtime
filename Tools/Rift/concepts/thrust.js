// First five strokes of the Lance. +Y is height, dimensions are in metres.
// The receiver is borne by twelve knee joints. Targets follow the link
// lengths and pitch, independent of the camera, speed and play direction.
function thrust({T,root,group,part,box,cyl,hoop,beam,pipe,PI,ramp,lerp,skin,band}){
 const thrust=group(root,'Pressure trunk'),moves=[],tau=2*PI
 // A 7% take-up for the latch, then a quick stroke and a long hydraulic brake.
 // Sample in phase time so a single step is identical to continuous playback.
 const settle=(t,a,b)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a))),v=u<.07?u*u/.14:u-.035
  return 1-(1-v/.965)**2.62
 }
 const caps=[5,7,10,16,34], coat=['orange','iron','white','trim','orange']
 const at=(p,n,fn,a=0)=>{for(let i=0;i<n;i++)fn(group(p,'Panel',0,0,0,a+tau*i/n),i)}
 const face=(p,c,x,y,z,r,h,n=16)=>{const o=cyl(p,c,x,y,z,r,h,n);o.rotation.x=PI/2;return o}
 const cuff=(p,c,y,R,h)=>band(p,c,y,R,5.155,h,64)
 const deck=group(thrust,'Crown carriage'),base=group(thrust,'Bearing course 0')
 const lift=group(thrust,'Lower spine')
 const span=2.053,datum=.432,margin=.462
 const closed=1.051
 const yoke=(p,c,x,y,z,r,h)=>{const o=cyl(p,c,x,y,z,r,h,16);o.rotation.z=PI/2;return o}
 const travel=t=>closed*(1-settle(t,.196,.878))
 const head=t=>datum+margin+2*span*Math.cos(travel(t))
 // Read the helix by height. New lower collars are inserted below the
 // existing receiver, so their station angles advance in reverse order.
 const bearing=.194
 const azimuth=[bearing,-66*PI/180,-142*PI/180,142*PI/180,bearing]
 const gang=[.128,0,.047,.142,.086,.017,.162,.071,.126,.029,.096,.035]
 function rim(p,y,R,r,c='iron'){
  band(p,'gun',y,R,r,.214,72)
  band(p,c,y+.133,R-.024,r,.053,72)
  band(p,'black',y-.129,R-.137,r,.068,72)
 }
 rim(base,.203,5.544,5.14,'orange')
 rim(deck,-.199,5.58,5.124)
 at(deck,32,(s,i)=>{
  skin(s,i%5?'iron':'orange',-.413,-.187,5.619,5.619,.184,.146)
  face(s,'black',0,-.301,5.622,.095,.04)
  face(s,i%3?'silver':'ice',0,-.301,5.66,.049,.038,8)
 })
 // Encased reflector with a captive two-stage plunger. The front
 // compartment stays clear while the socket is travelling up the well.
 function socket(s,k,y,last){
  const frame=group(s,'Optical track',0,y,0)
  const seat=group(frame,'Focus '+(k+1)+' sphere seat')
  const runners=[]
  for(let n=0;n<4;n++){
   const ram=group(frame,'Receiver saddle')
   runners.push(ram)
   face(ram,n%2?'trim':'iron',0,0,0,.744-n*.053,.28,32)
   face(ram,'black',0,0,.119,.756-n*.053,.052,32)
  }
  for(const f of [-1,1]){
   box(frame,'iron',f*.915,0,5.208,.245,1.57,.484,.06)
   box(frame,'orange',f*.914,0,5.458,.159,1.24,.098,.026)
   for(const h of [-1,1])face(frame,'nickel',f*.91,h*.56,5.528,.054,.063,8)
  }
  moves.push(t=>{
   const run=settle(t-k,[.685,.47,.38,.421,.684][k],[.935,.789,.653,.715,.909][k])
   seat.position.z=lerp(4.559,last,run)
   for(let j=0;j<4;j++)runners[j].position.z=seat.position.z-.042-j*Math.max(0,seat.position.z-5.053)*.30
  })
 }
 // Every cheek is folded over the outside of its spine during transport.
 // Opposing pivots carry the shells back to back. The cheek plates turn
 // away from one another before the locks bridge the remaining seam.
 function cheeks(parent,i,H,W,w,gap,wait,duration,k,bevel){
  for(const side of [-1,1]){
   const pin=group(parent,'Cheek hinge',side*W,0,.204)
   const wing=group(pin,'Cheek',side*w*.5,0,-.096)
   const right=side>0,span=H-2*gap
   box(wing,(i%4===1?'orange':k===4?'iron':'trim'),0,0,0,w-.022,span,.16,.04)
   box(wing,'gun',side*.017,0,.091,w*.63,span*.813,.047,.019)
   box(wing,i%3?'white':'orange',side*.017,0,.126,w*.42,span*.655,.039,.014)
   if(k===4)for(const h of [-1,1]){
    box(wing,'black',0,h*span*.414,.11,w*.702,.25,.044,.018)
    for(const u of [-1,1])face(wing,'nickel',u*w*.232,h*span*.414,.141,.05,.049,8)
   }
   cyl(pin,'iron',0,0,0,.071,span,12)
   for(const f of [-1,1]){
    cyl(pin,'nickel',0,f*span*.393,0,.082,.13,12)
    cyl(pin,'orange',0,f*span*.33,0,.085,.055,12)
   }
   const start=wait+((i%2===0)===right?0:duration*.26)
   const stop=k+start+duration
   wing.userData.weld={a:[side*(w*.5-.018),-span*.46,.088],b:[side*(w*.5-.018),span*.46,.088],start:stop-.025,end:Math.min(k+1,stop+.041)}
   moves.push(t=>pin.rotation.y=side*lerp(-PI,bevel,settle(t-k,start,start+duration)))
  }
 }
 const table=group(base,'Index table')
 at(table,12,(s,i)=>{
  const mid=group(s,'Knee pin',0,datum,5.293)
  const elbow=group(mid,'Upper hinge',0,span,0)
  for(const [row,joint] of [mid,elbow].entries()){
   if(i===0&&row===1)continue
   const leaf=group(joint,'Shield',0,span/2,0)
   const c=(i+row*2)%5===1?'orange':row?'white':'trim'
   // The lower and upper arms bear against the pin at their inside edges.
   box(leaf,'gun',0,0,0,1.542,span-.22,.189,.071)
   box(leaf,c,0,0,.091,1.423,span-.382,.145,.059)
   box(leaf,'black',0,0,.167,.929,1.324,.074,.062)
   if((i+row)%3===0){
    box(leaf,'iron',0,0,.209,.748,1.169,.043,.04)
    box(leaf,'ice',0,0,.244,.115,.899,.039)
   }else for(let j=0;j<6;j++)box(leaf,j===0?'orange':'iron',0,j*.172-.43,.225,.754,.086,.1,.02).rotation.x=.265
   for(const f of [-1,1]){
    yoke(joint,'iron',f*.549,0,0,.155,.407)
    yoke(joint,'orange',f*.69,0,0,.166,.055)
    box(leaf,'gun',f*.582,0,.165,.08,1.096,.062,.025)
    for(const h of [-1,1])face(leaf,'nickel',f*.579,h*.592,.196,.054,.072,8)
   }
   cheeks(leaf,i,span,.783,.551,row?.191:.365,(row?.452:.592)+gang[i],.17,0,.361)
  }
  if(i===0){
   const optical=group(s,'Collector')
   socket(optical,0,0,5.361)
   moves.push(t=>optical.position.y=head(t)-1.464)
  }
  moves.push(t=>{
   const a=travel(t)
   mid.rotation.x=-a
   elbow.rotation.x=a*2
  })
 },bearing)
 // Nested bore sleeves close the gaps behind the folding outer shield.
 for(let n=0;n<4;n++){
  const sleeve=group(base,'Sleeve')
  const r=5.045+n*.025
  at(sleeve,12,(v,j)=>{if(j)skin(v,'black',-.577,.577,r,r,PI/6-.003,.021)},bearing)
  // All four lengths start below the deck. Each nested sleeve is
  // carried by the preceding one once the last outer cheek has seated.
  const bottom=-.613-.025*n
  moves.push(t=>{
   const socket=datum+.53+n*(2*span-1.06)/3
   const takeup=settle(t,.968,.986)
   const extension=settle(t,.973+.002*n,.994+.002*n)
   sleeve.position.y=bottom+(datum+.53-bottom)*takeup+(socket-datum-.53)*extension
  })
 }
 for(let k=1;k<5;k++){
  const start=caps[k-1],end=caps[k],H=end-start
  const g=group(lift,'Bearing course '+k,0,-end)
  cuff(g,'black',H-.159,5.532,.312)
  cuff(g,'nickel',H-.19,5.55,.065)
  cuff(g,'black',.164,5.44,.317)
  cuff(g,'iron',.12,5.51,.124)
  cuff(g,k===4?'ice':'orange',.245,5.448,.05)
  const count=[0,12,12,9,12][k],J=tau/count
  const table=group(g,'Index table')
  at(table,count,(s,i)=>{
   const low=k===2&&i%3!==1?1.401:.323
   const Hm=H-.368,h=Hm-low-.061,y=low+h/2
   const bank=(i+2*k)%count,lead=bank%4===0||bank===7
   const window=[0,1.14,1.81,3.174,9.106][k]
   const hasOptic=i===(k===4?2:0)
   if(hasOptic){
    socket(s,k,window,[0,5.025,5.24,5.352,5.53][k])
    for(const [lo,hi] of [[.304,window-.8],[window+.8,Hm]]){
     if(hi-lo<.12)continue
     skin(s,'iron',lo,hi,5.414,5.414,J-.013,.23)
     box(s,'gun',0,(hi+lo)/2,5.418,1.625,(hi-lo)*.866,.246,.056)
     for(const f of [-1,1])box(s,'ice',.573*f,(hi+lo)/2,5.558,.088,(hi-lo)*.712,.059)
    }
    if(k!==4)return
   }else if(k===1){
    skin(s,'black',.323,Hm,5.055,5.055,J-.011,.096)
    skin(s,'iron',.305,.359,5.339,5.339,J-.011,.367)
    skin(s,'iron',Hm-.012,H-.299,5.339,5.339,J-.011,.367)
   }
   else if(k===2&&i%3!==1){
    skin(s,'black',.306,1.19,5.337,5.337,J-.011,.262)
    skin(s,'black',1.18,Hm,5.116,5.116,J-.011,.113)
    skin(s,'iron',Hm-.009,H-.299,5.339,5.339,J-.011,.315)
   }else skin(s,'black',.323,Hm,5.324,5.324,J-.011,.202)
   if(k===1){
    // Two dogs arrive parked along the flanges. Each rotates across the
    // bearing joint into a receiver on the opposite flange. The transverse
    // bolt cannot run home until both dogs are standing in their sockets.
    const w=gang[i]*.81
    skin(s,'iron',.337,Hm-.007,5.086,5.086,J-.014,.052)
    // Retract the lock body under the swept arcs. Bring it out on its
    // guide posts after the dog tips pass the housing corners.
    const bridge=group(s,'Bolt housing')
    moves.push(t=>bridge.position.z=lerp(-.443,-.12,settle(t,1.587+w,1.674+w)))
    for(const f of [-1,1]){
     face(s,'gun',f*.397,1,5.218,.152,.427)
     box(s,'iron',-.929*f,1,5.177,.412,1.297,.401,.069)
     face(s,'gun',-.929*f,1+.516*f,5.443,.16,.24)
     const p=group(s,'Coupling tooth',-.929*f,1+.516*f,5.559)
     // A shallow web behind the bolt, with two shoulders forming its slot.
     box(p,'gun',0,-.485*f,-.035,.307,1.072,.077,.031)
     for(const v of [.239,.793]){
      box(p,i%3?'trim':'orange',0,-v*f,.055,.261,.29,.119,.021)
     }
     box(p,'black',0,-.26*f,.119,.167,.204,.026)
     box(p,'ice',0,-.26*f,.136,.044,.148,.022)
     face(p,'black',0,0,.064,.192,.152,24)
     face(p,'nickel',0,0,.141,.121,.058,8)
     face(p,'gun',0,-.886*f,.089,.104,.082,12)
     face(p,'orange',0,-.886*f,.14,.055,.043,6)
     for(const d of [-1,1]){
      const z=d===f?5.43:5.58
      box(s,'orange',-.929*f+.204*d,1-.426*f,(5.34+z)/2,.078,.414,z-5.34,.02)
      box(s,'nickel',-.929*f+.204*d,1-.427*f,z+.008,.046,.221,.027)
     }
     const t0=1+.259+w+(f>0?.063:0),end=t0+.326
     moves.push(t=>p.rotation.z=PI*.495*(1-settle(t,t0,end)))
     p.userData.weld={a:[-.13,-.678*f,.115],b:[-.13,-.919*f,.115],start:end-.025,end:end+.034}
     // The two halves telescope from the black centre housing into the eyes.
     const lock=group(bridge,'Locking collar',0,1,5.721)
     box(lock,'gun',.361*f,0,0,.617,.238,.065,.029)
     box(lock,'orange',.372*f,0,.032,.529,.124,.018)
     box(lock,'ice',.568*f,0,.042,.05,.077,.014)
     box(bridge,'black',0,1+.222*f,5.719,1.407,.184,.171,.046)
     moves.push(t=>lock.position.x=f*.364*settle(t,1.674+w,1.855+w))
    }
    box(bridge,'black',0,1,5.583,1.407,.628,.195,.049)
    box(bridge,'iron',0,1,5.804,1.379,.434,.054,.02)
    box(bridge,'trim',0,1,5.831,1.066,.346,.072,.039)
    for(const f of [-1,1])face(bridge,'nickel',f*.397,1,5.884,.084,.052,8)
    box(bridge,'ice',0,1,5.89,.358,.062,.031)
    return
   }
   if(k===4){
    // Each load arrives as a folded spine, a pair of thick return cheeks
    // and its own pair of jacks. An exposed spine steps out only once.
    // Each adjacent course keys onto the one above before it opens.
    // The lower course keys into a recessed sill above the deck dogs.
    skin(s,'iron',.332,1.412,5.557,5.557,J-.016,.243)
    skin(s,'black',.52,1.19,5.609,5.609,J-.065,.085)
    skin(s,i%3?'trim':'orange',.61,.734,5.637,5.637,J-.093,.06)
    for(let row=0;row<3;row++){
     if(hasOptic&&row===1)continue
     const yy=3.199+row*5.79+(row?0:.56), jack=row?1.771:1.39, lock=row?2.593:2.051
     const rear=[3,4,5,7,8,9].includes(i)
     const finalR=(rear?6.057:6.557)+(row===1?.17:0)
     const offset=gang[i]*.343
     const start=[.735,.505,.275][row]+offset
     const truck=group(s,'Induction carriage',0,yy,0)
     const guide=[]
     for(let j=0;j<5;j++){
      const rail=group(s,'Jack stage',0,yy,0)
      guide.push(rail)
      for(const h of [-1,1])for(const f of [-1,1]){
       face(rail,j%2?'silver':'iron',f*.55,h*jack,.0,.202-.023*j,.396)
       face(rail,'gun',f*.55,h*jack,.161,.218-.023*j,.046)
      }
     }
     const wide=row!==1?.808:.834
     box(truck,'iron',0,0,0,wide*2,row?5.654:4.56,.318,.127)
     box(truck,'gun',0,0,.139,1.466,row?5.486:4.42,.127,.118)
     const panel=group(truck,'Sliding panel')
     box(panel,row===1&&(i%4===1||i%4===2)?'orange':i%3===1?'white':'trim',0,0,.235,1.342,row?4.845:3.846,.147,.114)
     box(panel,'black',0,0,.313,.985,row?4.174:3.3,.088,.087)
     if((i+row)%3===0||row===2){
      box(panel,'gun',0,0,.353,.841,row?3.988:3.16,.066,.078)
      for(const f of [-1,1]){
       box(panel,'nickel',f*.289,0,.401,.08,row?3.561:2.83,.078)
       box(panel,'ice',f*.134,.048,.399,.062,row?3.005:2.39,.05)
      }
     }else{
      for(let j=0;j<10;j++){
       const blade=group(panel,'Induction vane',0,(j-4.5)*(row?.377:.292),.361)
       box(blade,j===9?'orange':'iron',0,-.076,.033,.911,.311,.089,.025)
       moves.push(t=>blade.rotation.x=-1.018*settle(t-4,start+.111+j*.003,start+.167+j*.004))
      }
     }
     for(const f of [-1,1])for(const h of [-1,1]){
      box(truck,'gun',f*.463,h*lock,.174,.618,.315,.22,.049)
      face(truck,'silver',f*.476,h*lock,.314,.094,.085,8)
     }
     // Store the flanges face-in against the central blade. The blade
     // advances between them after they clear its projected width.
     const cradle=group(truck,'Wing carrier',0,0,.229)
     cheeks(cradle,i+row,row?5.646:4.55,wide,.682,.086,start+.063,.108,4,.318)
     moves.push(t=>{
      const u=t-4
      const out=settle(u,start,start+.12)
      const z=lerp(5.052,finalR,out)
      truck.position.z=z
      for(let j=0;j<5;j++)guide[j].position.z=5.127+(z-5.274)*j/4
      panel.position.z=-.237*(1-settle(u,start+.119,start+.18))
     })
    }
    return
   }
   if(k===2&&i%3!==1){
    // A return leaf is parked face-to-face against each elbow. The second
    // hinge counter-rotates to guide the inboard end along the bus rail.
    const wait=[.01,0,.204,.118,0,.004,.256,0,.169,.233,0,.073][i]
    const hand=i%3===0?1:-1
    skin(s,i%2?'trim':'iron',.381,1.178,5.437,5.437,J-.031,.108)
    box(s,'gun',0,.802,5.451,1.909,.603,.116,.052)
    for(const e of [-1,1]){
     box(s,'orange',e*.494,.802,5.538,.756,.15,.073)
     face(s,'nickel',e*.736,.802,5.586,.048,.036,8)
    }
    const axisY=1.907
    box(s,'iron',0,axisY,5.121,2.18,1.341,.098,.08)
    for(let j=-4;j<=4;j++)box(s,'gun',0,axisY+j*.131,5.178,1.857,.057,.059)
    box(s,'iron',0,axisY,5.268,.271,1.28,.257)
    for(const sign of [-1,1]){
     const d=sign,lag=wait+(sign===hand?0:.062)
     const pickup=group(s,'Relay slides',0,axisY,5.403)
     cyl(pickup,'copper',d*.326,0,0,.058,1.228,16)
     for(const v of [-.46,0,.46])box(pickup,'black',d*.326,v,0,.198,.091,.126)
     for(const v of [-.46,0,.46])box(s,'iron',d*.294,axisY+v,5.267,.211,.068,.181)
     moves.push(t=>pickup.position.x=-d*.062*(1-settle(t,2.193+lag,2.388+lag)))
     const L=.474,x=1.091
     const lift=group(s,'Bus carrier',d*x,axisY,5.399)
     for(const h of [-1,1]){
      face(s,'gun',d*x,axisY+h*.527,5.126,.089,.185)
      face(lift,'silver',0,h*.527,-.173,.043,.35)
     }
     const elbow=group(lift,'Relay hinge')
     const flap=group(elbow,'Relay return',-d*L,0,0)
     for(const [j,part] of [elbow,flap].entries()){
      cyl(part,'black',0,0,0,.062,1.366,16)
      for(const h of [-1,1]){
       cyl(part,j?'nickel':'orange',0,h*.527,0,.073,.194,16)
       cyl(part,'gun',0,h*.389,0,.07,.065,12)
      }
      box(part,'gun',-d*L*.5,0,0,L-.116,1.293,.064,.022)
      box(part,j?'trim':i%3?'white':'iron',-d*L*.5,0,.048,L-.149,1.154,.044,.024)
      if(j===0)for(const q of [-1,1])face(part,'nickel',-d*L*.5,q*.412,.083,.058,.031,6)
      else{
       box(part,'black',-d*L*.5,0,.071,.231,.813,.035,.02)
       for(let q=-3;q<=3;q++)box(part,q===3?'orange':'iron',-d*L*.5,q*.099,.096,.163,.044,.028)
      }
     }
     const start=2.262+lag,stop=start+.391
     moves.push(t=>{
      lift.position.z=5.272+.285*settle(t,start-.098,start+.057)
      const a=d*1.006*(1-settle(t,start,stop))
      elbow.rotation.y=a
      flap.rotation.y=-2*a
     })
     flap.userData.weld={a:[-d*(L-.054),-.601,.061],b:[-d*(L-.054),.601,.061],start:stop-.031,end:stop+.051}
    }
    box(s,'black',0,axisY,5.437,.286,1.37,.133,.034)
    box(s,'ice',0,axisY,5.512,.139,1.165,.028)
    return
   }
   const plate=group(s,'Interlock shield')
   const open=t=>settle(t,k+.33+(i*5%9)*.039,k+.635+(i*5%9)*.039)
   const tint=lead?'orange':(i+k)%3===0?'gun':coat[k]
   skin(plate,tint,low+.06,Hm-.061,5.495,5.495,J-.025,.155)
   const span=J*4.6
   box(plate,'gun',0,y,5.469,span*.62,h*.826,.126,.135)
   if(k===3&&i%3!==1){
    for(let m=0;m<5;m++){
     const pivot=group(plate,'Vane hinge',0,y+(m-2)*.762+.584,5.551)
     for(const side of [-1,1])cyl(pivot,'nickel',side*.937,0,0,.092,.21,12).rotation.z=PI/2
     box(pivot,m===0?'orange':i%3?'white':'iron',0,-.322,.075,1.82,.662,.116,.046)
     box(pivot,'black',0,-.53,.15,1.486,.082,.046)
     for(const side of [-1,1])box(pivot,'trim',side*.763,-.28,.148,.065,.447,.036)
     // Vent the pressure manifold and leave it open for the side arms.
     box(plate,'black',0,y+(m-2)*.762+.251,5.542,1.663,.591,.072)
     box(plate,'ice',0,y+(m-2)*.762+.122,5.585,1.168,.073,.017)
     const beat=.319+.066*(4-m)+gang[i]
     pivot.userData.weld={a:[-.889,0,.091],b:[.889,0,.091],start:3+beat+.158,end:3+beat+.195}
     moves.push(t=>pivot.rotation.x=-1.09*settle(t,3+beat,3+beat+.173))
    }
   }else if((bank%3===1)&&!lead){
    box(plate,'trim',0,y,5.544,span*.556,h*.73,.062,.087)
    box(plate,'black',0,y,5.598,.291,h*.553,.069,.021)
    box(plate,'ice',0,y+.058,5.641,.098,h*.387,.045)
   }else{
    const num=Math.floor(h/.31)
    for(let a=0;a<num;a++)box(plate,'iron',0,y+h*.716*((a+.5)/num-.5),5.581,span*.51,.101,.158).rotation.x=.42
   }
   for(let f of [-1,1]){
    const catchArm=group(plate,'Brake shoe',f*span*.38,y-h*.317,5.45)
    box(catchArm,'iron',0,.156,0,.188,.572,.102,.038)
    face(catchArm,'gun',0,0,.084,.125,.11,16)
    face(catchArm,'nickel',0,0,.168,.073,.058,6)
    moves.push(t=>catchArm.rotation.z=-f*.957*open(t))
    face(plate,'nickel',f*span*.385,y+h*.322,5.427,.069,.12,6)
   }
  },azimuth[k])
 }
 // Fresnel reflector. Segments stay interlocked, with a shallow glowing
 // saucer between them. They fold DOWN into the bore exactly once to pass VI.
 const floor=group(root,'Light trap')
 cyl(floor,'abyss',0,.019,0,5.09,.02,72)
 const iris=group(deck,'Transfer iris',0,-.042)
 const blades=[]
 at(iris,16,(sector,i)=>{
  const pivot=4.948,J=tau/16
  const hinge=group(sector,'Iris blade',0,0,pivot)
  const q=group(hinge,'Lens shutter',0,0,-pivot)
  blades.push(hinge)
  skin(q,'gun',-.038,.001,4.931,4.931,J-.003,4.875)
  const lens=group(q,'Focus lens')
  skin(lens,'ice',.001,.048,1.361,1.361,J-.009,1.302)
  skin(lens,'lens',.048,.064,1.193,1.193,J-.015,.533)
  skin(lens,'ice',.048,.073,.633,.633,J-.017,.561)
  // The lens and its concentric Fresnel steps rise from flush. Before
  // opening the passage, nest them to clear the cooling train's bore.
  for(const [n,[r,w]] of [[1.657,.215],[2.612,.701],[3.743,.908],[4.534,.57]].entries()){
   const rim=group(q,'Optical step')
   const arc=(mat,R,th,y,z,W=J-.012)=>skin(rim,mat,y,z,R,R,W,th)
   arc('black',r+.079,w+.154,0,.028)
   arc(n===0?'orange':n>2?'iron':'trim',r,w,.024,.04)
   arc(n===1?'silver':'ice',r+.081,.067,.029,.049)
   arc('gun',r-.037,w*.643,.039,.049,J-.067)
   if(n>1){
    arc(i%4===0?'orange':'white',r-.076,w*.492,.048,.06,J-.109)
    arc('black',r-.063,w*.601,.059,.067,.074)
    arc('ice',r-.087,w*.495,.067,.072,.035)
   }
   moves.push(t=>{
    const lock=t>5?1:t===5?release:0
    rim.position.y=(.049+.047*n)*settle(t,.42+.072*n,.91+.029*n)*(1-settle(lock,0,.257))
   })
  }
  yoke(sector,'iron',0,-.007,pivot,.093,1.588)
 })
 band(iris,'gun',-.054,5.19,5.103,.177,64)
 return phase=>{
  // Geometry drives the lift. In stage I there is no prebuilt outer
  // cylinder. Stage V advances one collar per load, with a dwell to lock.
  let y=-(head(0)+.15)*(1-settle(phase,.012,.308))
  for(let k=1;k<4;k++)y+=(caps[k]-caps[k-1])*settle(phase,k+.032,k+[0,.435,.31,.467][k])
  for(const b of [.014,.246,.476])y+=6*settle(phase,4+b,4+b+.256)
  base.position.y=y
  lift.position.y=y+5
  deck.position.y=y+head(phase)
  for(const fn of moves)fn(phase)
  const u=phase>5?1:phase===5?release:0
  for(const [i,blade] of blades.entries())blade.rotation.x=-PI/2*settle(u,.263+(i%4)*.033,.876+(i%4)*.038)
 }
}
