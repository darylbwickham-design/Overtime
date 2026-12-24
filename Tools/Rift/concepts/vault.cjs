// VAULT • Armoured bus ducts, accumulator banks, then the induction stack.
// Dimensions are local to a seated cartridge. The centre carries the pressure
// vessel and both doors have a low rebate behind the vessel's outer cheeks.
module.exports = function vault({T,part,i,j,h,r,body,left,right,box,cyl,pipe}){
 const w=r*.197, slot=.44, sideWidth=w-slot, phase=(j+3*i)%8
 const hand=[1,1,-1,1,-1,-1,1,-1][phase], service=i<3&&(j===5||j===11)
 const leaves=[[hand,hand>0?right:left],[-hand,hand>0?left:right]]
 const sections=[[body,0,.88],...leaves.map(([s,p])=>[p,s*(w+slot)/2,sideWidth])]

 // A cast plate with clipped corners. The two long ends can be raked
 // independently so the upper laminations meet at a scarf joint.
 function cast(p,c,x,y,width,height,back,front,clip=.13,low=0,high=0,draft=0){
  const a=width/2,b=height/2,t=Math.min(a*.65,b*.44,clip)
  const shape=new T.Shape()
  const bevel=Math.min(.045,t*.24,(front-back)*.23)
  const points=[[-a+t,-b],[a-t,-b],[a,-b+t],[a,b-t],[a-t,b],[-a+t,b],[-a,b-t],[-a,-b+t]]
  for(const [k,[u,v]] of points.entries()){
   const lift=(low*(.5-v/height)+high*(.5+v/height))*u/width
   if(k)shape.lineTo(u,v+lift)
   else shape.moveTo(u,v+lift)
  }
  shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:front-back-2*bevel,
   bevelSegments:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:1})
  if(draft){
   const v=g.attributes.position
   for(let k=0;k<v.count;k++){
    const scale=1-draft*(v.getZ(k)+bevel)/(front-back)
    v.setX(k,v.getX(k)*scale)
   }
   g.computeVertexNormals()
  }
  return part(p,g,c,x,y,back+bevel)
 }
 function cap(p,c,x,y,z,radius,length,n=16){
  const piece=cyl(p,c,x,y,z,radius,length,n)
  piece.rotation.x=Math.PI/2
  return piece
 }
 // Recessed fin cassette with canted blades and a solid inlet plenum.
 function sink(p,x,y,span,size,depth,n,back=-.32){
  box(p,'gun',x,y,(depth+back)/2,span,size,depth-back,.09)
  box(p,'black',x,y,depth,span*.85,size-.26,.12)
  for(let k=0;k<n;k++){
   const pitch=(size-.42)/n
   box(p,k===0?'copper':'iron',x,y+pitch*(k-(n-1)/2),depth+.09,span*.78,pitch*.56,.22).rotation.x=-.32
  }
 }
 // Backing extends beneath the joint between doors. A separate heel and
 // header form a continuous retaining ring around the sixteen cartridges.
 for(const [p,x,a] of sections){
  box(p,'black',x,h/2,-.33,a,h-.14,.22)
  for(const top of [false,true]){
   const z=!top&&service?-.14:top?.78:.63, y=top?h-.64:.64
   box(p,'gun',x,y,(z-.29)/2,a,1.14,z+.29)
   box(p,top?'iron':'trim',x,y+(top?.228:-.2),z+.044,a-.022,.446,.14)
   if(!service||top)box(p,top?'copper':'iron',x,y+(top?-.284:.262),z+.043,a-.012,.18,.166)
  }
 }
 if(i<2){
  // Each duct has a supply and a return. The heavy fuse hood sits opposite
  // the exposed cable run. Terminal offsets differ at the two ends.
  const a=service?3.24:1.34, b=h-1.36, y=(a+b)/2, len=b-a
  const boot=[3,6.6,3.4,4.1,6.6,3,4.1,3.4][phase], head=i?3.65:5.7
  const lower=a+boot, upper=b-head, flip=phase===1||phase===5
  const rail=hand, bend=lower+(upper-lower)*(i?.61:.36)
  box(body,'glass',0,y,.018,.875,len,.51)
  for(const s of [-1,1]){
   cyl(body,'copper',s*.229,y,.373,.19,len,12)
   box(body,s===rail?'signal':'gold',s*.229,y,.55,.156,len-.2,.086)
  }
  for(const level of [lower-.25,bend,bend+.83,upper+.25]){
   box(body,'gun',0,level,.38,.87,.466,.79,.08)
   box(body,'nickel',0,level,.76,.835,.185,.09)
  }
  for(const [level,height] of [[a+boot/2,boot-.07],[b-head/2,head-.07]]){
   cast(body,'iron',0,level,.795,height,.32,.91,.14)
   box(body,'black',0,level,.921,.48,height*.67,.098)
   box(body,'signal',0,level,.979,.23,height*.5,.075)
  }
  for(const [s,p] of leaves){
   const m=sideWidth, x=s*(slot+m/2), exposed=s===rail
   box(p,'gun',x,y,-.015,m-.02,len,.49)
   // A shadowed inner wall and a raised chamfered outer lip give the
   // cable well actual depth even in profile.
   box(p,'iron',s*(w-.168),y,.448,.265,len-.12,1.18,.097)
   box(p,'black',x,y,.229,m-.42,len-.7,.13)
   if(exposed){
    for(const k of [0,1,2]){
     const offset=.657+k*.31, dx=flip?.32:.23
     const at=(u,v,z)=>[s*(offset+u),v,z]
     pipe(p,k===0?'nickel':k===1?'copper':'gold',
      [at(.03,lower,.42),at(.03,lower+.55,.71),at(.03,lower+1.42,.74),
       at(.03,bend-1.11,.74),at(.03,bend-.6,.735),at(dx,bend+.6,.72),
       at(dx,bend+1.11,.722),at(dx,upper-1.12,.72),at(dx,upper-.55,.68),at(dx,upper,.39)],.116)
    }
    for(const level of [lower+1.43,bend+1.38,upper-1.57]){
     box(p,'gun',x,level,.854,m-.25,.414,.3,.057)
     box(p,'trim',x,level,1.012,m-.52,.147,.056)
    }
    sink(p,x,(a+lower)/2,m-.12,boot-.18,.83,6)
    cast(p,'trim',x,(upper+b)/2,m-.126,head-.23,.21,1.15,.34)
    cap(p,'gun',x,b-head*.46,1.158,m*.292,.187)
    cap(p,'copper',x,b-head*.46,1.258,m*.198,.072,8)
    cap(p,'black',x,b-head*.46,1.303,m*.092,.054,6)
   }else if(i===1){
    // At the step down in diameter the return passes through a second
    // insulated winding. Its metal fins stay deep inside the two hoods.
    const neck=phase%3===1?y+4.35:y-2.73, span=flip?6.2:9.2
    const u=neck-span/2,v=neck+span/2
    for(const [lo,hi,col] of [[a+.12,u,'iron'],[v,b-.12,'white']]){
     cast(p,col,x,(lo+hi)/2,m-.136,hi-lo,.162,1.342,.32,0,0,.252)
     cast(p,'gun',x,hi-1.43,m*.547,1.79,1.258,1.406,.143)
     box(p,'orange',x,hi-1.43,1.418,m*.292,.312,.059)
    }
    for(let k=0;k<7;k++){
     const pitch=(span-.36)/7
     cast(p,k===3?'signal':'copper',x,u+.18+pitch*(k+.5),m-.268,pitch*.723,.223,.92,.12,s*.266,s*.266)
    }
   }else{
    const mid=flip?bend+1.93:bend-1.89
    for(const [lo,hi,col] of [[a+.09,mid-1.99,flip?'iron':'white'],[mid+1.99,b-.09,'trim']]){
     cast(p,col,x,(lo+hi)/2,m-.138,hi-lo,.146,1.29,.48,0,0,.221)
     box(p,'gun',x,lo+.961,1.301,m*.624,.433,.069)
     box(p,'orange',x,lo+.961,1.341,m*.371,.228,.069)
    }
    sink(p,x,mid,m-.157,3.69,.637,5)
   }
  }
  return
 }
 if(i<5){
  // Lathed dished heads, weld lands, flange packs and valve stems. An
  // eccentric relief line runs on a door, clear of the entire flange.
  const split=i===2?phase%4!==2:i===4&&phase%4===1
  const cooler=phase===0||phase===4
  const heel=service?3.2:1.43
  const start=heel+[2.1,4.9,2.5,2.1,2.5,4.9,2.1,2.5][phase], end=h-(i===4?6.07:3.83)
  const rad=i===2?.928:.99, axis=.934
  function bottle(lo,hi,colour){
   const mid=(lo+hi)/2, size=hi-lo, seat=size/2-.91
   const head=[[1,0],[.983,.18],[.896,.384],[.721,.58],[.471,.731],[.238,.793],[0,.812]]
   const profile=[...head.slice().reverse().map(([a,b])=>new T.Vector2(rad*a,-seat-b)),
    ...head.map(([a,b])=>new T.Vector2(rad*a,seat+b))]
   part(body,new T.LatheGeometry(profile,22),colour,0,mid,axis)
   for(const sign of [-1,1]){
    const y=mid+sign*(seat-.365)
    box(body,'gun',0,y,.008,.865,1.164,.51)
    cyl(body,'gun',0,y,axis,rad+.114,.73,20)
    cyl(body,'nickel',0,y+sign*.262,axis,rad+.149,.14,20)
    cyl(body,'copper',0,y-sign*.103,axis,rad+.134,.192,20)
    cyl(body,'iron',0,mid+sign*(seat+.84),axis,.313,.432,16)
   }
   const y=mid-.19*seat
   const belt=Math.min(1.733,seat*.34)
   cyl(body,'gun',0,y,axis,rad+.071,belt,24)
   cyl(body,'orange',0,y,axis,rad+.087,belt*.427,24)
   for(const sign of [-1,1])cyl(body,'nickel',0,y+sign*belt*.457,axis,rad+.109,.103,24)
   box(body,'iron',0,y,axis+rad,.694,belt*.921,.329,.049)
   cap(body,'black',0,y,axis+rad+.136,.181,.066,8)
   box(body,'gun',0,mid+.41*seat,axis+rad-.024,.586,seat*.634,.223,.078)
   box(body,'signal',0,mid+.41*seat,axis+rad+.096,.193,seat*.435,.064)
  }
  if(!cooler){
   if(split){
    const cut=start+(end-start)*(phase%2?.375:.627)
    bottle(start,cut-.34,phase%2?'iron':'white')
    bottle(cut+.34,end,phase%2?'white':'trim')
    cyl(body,'gun',0,cut,axis,.482,.58,14)
    cyl(body,'gold',0,cut,axis,.5,.164,14)
   }else bottle(start,end,phase%3?'white':'trim')
   for(const [lo,hi] of [[heel,start],[end,h-1.39]]){
    cyl(body,'iron',0,(lo+hi)/2,axis,.242,hi-lo,14)
    box(body,'gun',0,(lo+hi)/2,.412,.831,hi-lo-.38,1.29,.097)
    cyl(body,'copper',0,(lo+hi)/2,axis,.399,.641,12)
   }
  }else{
   // Every fourth bay substitutes a double-flow heat exchanger for the
   // accumulator. The fin array and its two coolant headers travel together.
   box(body,'gun',0,h/2,.323,.852,h-2.5,1.136)
   for(const s of [-1,1])cyl(body,'copper',s*.642,h/2,.818,.322,h-3.373,14)
   for(const y of [h*.27,h*.73])sink(body,0,y,2.119,h*.406,1.193,11,-.146)
   cast(body,'white',0,h/2,2.01,1.96,.779,1.53,.36)
   box(body,'signal',0,h/2,1.542,1.278,.164,.078)
  }
  for(const [s,p] of leaves){
   const inner=1.163, span=w-inner, x=s*(inner+span/2), top=h-1.39, length=top-heel
   box(p,'gun',x,(heel+top)/2,.025,span-.032,length,.551)
   if(s===hand){
    const d=Math.min(.304,span*.278), x0=x-s*.095
    const points=[[.16,.19],[.49,.664],[1.23,.867],[length-1.28,.867],[length-.52,.665],[length-.16,.21]]
    pipe(p,'nickel',points.map(([y,z])=>[x0,y+heel,z]),d)
    cyl(p,'copper',x+s*span*.353,(top+heel)/2,.536,.106,length,10)
    for(const y of [heel+1.41,heel+length*.39,heel+length*.775,top-1.43]){
     box(p,'iron',x,y,.512,span-.046,.756,.786)
     cyl(p,'gun',x0,y,.867,d+.099,.609,12)
     cyl(p,'orange',x0,y,.867,d+.114,.17,12)
    }
   }else{
    const shift=phase%3===1?.69:.31, cy=heel+length*shift, size=i===4?8:6.2
    sink(p,x,cy,span-.12,size,.69,8)
    for(const [a,b] of [[heel,cy-size/2],[cy+size/2,top]]){
     cast(p,cooler?'white':'iron',x,(a+b)/2,span-.124,b-a-.207,.17,1.268,.31)
     box(p,'black',x,b-.812,1.282,span*.66,.438,.088)
     box(p,'signal',x,b-.812,1.342,span*.412,.173,.043)
    }
   }
  }
  return
 }
 // Accelerating laminations. The exposed waist walks in four-sector steps,
 // reading as a diagonal band across the muzzle rather than vertical ribs.
 const rise=i===5?1:-1, y=h*(i===5?.413:.611)+rise*[-3,-1,1,3,3,1,-1,-3][phase]
 const angle=rise*(phase<4?1:-1), gap=i===5?9.45:6.76
 const low=y-gap/2, high=y+gap/2
 box(body,'gun',0,h/2,.194,.848,h-2.41,.856)
 for(const [lo,hi] of [[1.33,low],[high,h-1.33]]){
  cast(body,'iron',0,(lo+hi)/2,.779,hi-lo-.173,.528,1.113,.151)
  box(body,'black',0,(lo+hi)/2,1.128,.409,hi-lo-.72,.063)
  box(body,'signal',0,(lo+hi)/2,1.166,.16,(hi-lo)*.674,.074)
 }
 for(const [p,x,span] of sections){
  const offset=angle*x/w, rake=angle*span/w, count=i===5?7:5
  for(let k=0;k<count;k++){
   const pitch=(gap-.3)/count
   cast(p,k===1?'gold':'copper',x,low+offset+.15+(k+.5)*pitch,span-.072,pitch*.638,.075,1.055,.082,rake,rake)
  }
  if(p===body)continue
  const s=Math.sign(x), m=span-.165, shutter=(phase%4===0&&s===hand)
  box(p,'gun',x,h/2,.026,span-.02,h-2.54,.51)
  for(const [lo,hi,first] of [[1.43,low+offset,true],[high+offset,h-1.43,false]]){
   const a=(lo+hi)/2,b=hi-lo, colour=first===(i===5)?'white':phase%3?'trim':'iron'
   cast(p,colour,x,a,m,b-.232,.193,1.311,.494,first?0:rake,first?rake:0,.185)
   const edge=first?lo+1.38:hi-1.38
   cast(p,'gun',x,edge,m*.696,1.293,1.272,1.388,.187)
   for(const sign of [-1,1])cap(p,'nickel',x+sign*m*.23,edge,1.409,.129,.073,6)
   box(p,'orange',x,edge,1.421,m*.246,.273,.052)
   if(b>9&&s===(first?hand:-hand)){
    const sign=first?-1:1, h2=Math.min(8,b*.44), y2=a+sign*b*.066
    cast(p,'gun',x,y2,m*.698,h2,1.19,1.398,.251,s*.61,s*.61)
    for(let k=0;k<5;k++){
     const pitch=(h2-1.05)/5
     cast(p,k?'iron':'copper',x,y2+pitch*(k-2),m*.552,pitch*.57,1.37,1.446,.076,s*.48,s*.48)
    }
   }
  }
  if(shutter){
   cast(p,'gun',x,y+offset,m*.748,gap-.23,.92,1.287,.36,rake*.748,rake*.748)
   box(p,'signal',x,y+offset,1.321,.314,gap*.68,.097)
  }else{
   const dx=s*(w-.237)
   box(p,'iron',dx,y+angle*dx/w,1.129,.371,gap-.386,.472,.084)
   for(const k of [-1,1])box(p,'orange',dx,y+angle*dx/w+k*(gap/2-.761),1.364,.332,.341,.074)
  }
 }
}
