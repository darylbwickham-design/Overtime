// Counterforts rise from the two sealed pits. The rear workshop yard stays usable.
module.exports=({T,s,root,rig,part,box,cyl,group,beam,pipe,band,vents,PI,tau})=>{
 const heights=[0,6.4,17,28.2,54,85], centres=[20.38,20.38,21.68,25.25,29.37,31.28]
 const level=Math.max(0,s-3)
 // A mitred, folded sheet with a genuinely open centre when used as a reveal.
 // The same contour makes the inset hatch, perimeter gasket and metal flange.
 function sheet(q,c,x,y,z,w,h,d,r=.23,rim=0,lean=0){
  const contour=(path,e)=>{
   const a=w/2-e,b=h/2-e,k=Math.min(r,a*.45,b*.45)
   const pts=[[-a+k,-b],[a-.57*k,-b],[a,-b+k*.57],[a,b-1.6*k],[a-1.6*k,b],[-a+.7*k,b],[-a,b-.7*k],[-a,-b+k]]
   pts.forEach(([u,v],i)=>path[i?'lineTo':'moveTo'](u+v*lean,v))
   path.closePath()
  }
  const outline=new T.Shape();contour(outline,0)
  if(rim){const hole=new T.Path();contour(hole,rim);outline.holes.push(hole)}
  const b=Math.min(.042,d*.24,rim?rim*.26:.05)
  const geom=new T.ExtrudeGeometry(outline,{depth:d-2*b,bevelSegments:2,bevelThickness:b,bevelSize:b,curveSegments:3})
  geom.translate(0,0,-.5*d+b)
  part(q,geom,c,x,y,z)
 }
 function stud(q,x,y,z,r){
  cyl(q,'black',x,y,z,r*1.3,.033,12).rotation.x=PI/2
  cyl(q,'nickel',x,y,z+.026,r,.061,6).rotation.x=PI/2
 }
 function studTop(q,x,y,z,r){
  cyl(q,'black',x,y,z,r*1.25,.018,12)
  cyl(q,'nickel',x,y+.016,z,r,.033,6)
 }
 function pin(p,y,r,span){
  const axle=(c,x,d,w,n)=>{cyl(p,c,x,y,0,d,w,n).rotation.z=PI/2}
  axle('iron',0,r,span,32)
  for(const k of [-1,1]){
   axle('black',k*span*.5,r*.81,.13,24)
   axle('orange',k*(span*.5+.081),r*.65,.06,24)
   axle('gun',k*(span*.5+.137),r*.42,.071,12)
   axle('nickel',k*(span*.5+.189),r*.216,.054,8)
  }
 }
 for(const side of [-1,1]){
  const wing=group(root,'Wing lift',0,0,0,side*tau/3)
  const bank=side===1?1:0
  // The trunnion stays on its plinth. The remaining fifteen metres of
  // the thrust bed sit under nested steel way covers. The outer leaf
  // runs on a fixed tail cassette clear of the casting and handrail.
  const tail=rig(group(wing,'Way cover cassette',0,0,41.654),'PitDoor',40+bank)
  box(tail,'gun',0,.317,0,15.15,.341,1.487,.188)
  box(tail,'iron',0,.495,0,14.86,.019,1.429,.124)
  for(const k of [-1,1]){
   box(tail,'gun',k*7.749,.761,0,.38,1.221,1.536,.087)
   box(tail,'orange',k*7.749,1.382,0,.224,.051,1.214,.049)
   for(let j=0;j<12;j++)box(tail,'nickel',k*7.558,.564+j*.068,0,.143,.039,1.409)
  }
  for(let j=0;j<12;j++){
   const q=rig(group(wing,'Steel way cover',0,.564+j*.068,41.654),'PitDoor',16+bank*12+j)
   box(q,'iron',0,0,0,15.047,.048,1.447,.081)
   box(q,'gun',0,.027,-.631,14.828,.012,.114)
   for(const k of [-1,1]){
    box(q,'gun',k*6.835,j?-.034:-.041,j?-.673:.658,.364,j?.022:.036,.081)
    box(q,j?'trim':'orange',k*6.605,.026,0,.397,.008,1.087,.042)
    for(let l=0;l<3;l++){
     box(q,'gun',k*(1.032+l*2.073),.026,.028,1.961,.01,.894,.074)
     box(q,'iron',k*(1.032+l*2.073),.032,.028,1.886,.006,.807,.061)
    }
   }
  }
  // The first bearing plate is the closed pit lid. Four clamps per edge
  // withdraw sideways into the deck guides before the concrete lifts.
  for(const k of [-1,1])for(let n=0;n<4;n++){
   const q=rig(group(wing,'Thrust key',k*8.495,0,18.46+n*6.32),'PitDoor',8*bank+(k>0?4:0)+n)
   box(q,'gun',0,.421,0,.512,.452,2.254,.098)
   box(q,'iron',-k*.232,.628,0,.895,.216,2.051,.09)
   box(q,'orange',-k*.325,.75,0,.217,.046,1.822,.04)
   for(const e of [-1,1])studTop(q,.037*k,.743,e*.773,.089)
  }
  if(!level)continue
  for(let n=0;n<level;n++){
   const length=heights[n+1]-heights[n], drift=centres[n+1]-centres[n]
   const q=rig(group(wing,'Lift stage',0,heights[n],centres[n]),'Footing',n*2+bank)
   q.userData.stroke=length
   // Locate the inner bearing exactly on its original rail. Carry the back
   // of the pier out to the far edge of the wing, with a slight inward
   // batter on that face. Each casting clears the one it rises through.
   const width=16.06-.49*n
   const inner=-5.01+.085*n,back=40.52-.51*n-centres[n]
   const depth=back-inner,mid=(inner+back)*.5
   const body=group(q,'Load frame',0,0,mid)
   // Cast, chamfered concrete piers. The arrises, course joints and
   // shutter tie plugs follow the same rake as the load-bearing section.
   // Keep the crown lands and the arm pivot axes unchanged.
   box(body,'concrete',0,length*.5,0,width-.09,length-.052,depth-.09,.46)
   function pour(p,w){
    const lifts=Math.ceil(length/6.75), pitch=(length-.54)/lifts
    for(let j=0;j<lifts;j++){
     const y=.078+(j+.5)*pitch
     sheet(p,'concrete',0,y,-.017,w-.91,pitch-.033,.181,.17)
     if(j)box(p,'iron',0,y-pitch*.5,.026,w-1.15,.027,.056)
     // Recessed circular form ties. The centre plug sits inside its rim.
     for(const k of [-1,1])for(const s of [-1,1]){
      const x=k*(w*.5-1.245),h=y+s*(pitch*.5-.595)
      cyl(p,'iron',x,h,.077,.089,.016,12).rotation.x=PI/2
      cyl(p,'concrete',x,h,.089,.062,.015,12).rotation.x=PI/2
     }
    }
    // Only the upper lands take steel protection. The broad concrete
    // web between them remains uninterrupted, including on the returns.
    for(const k of [-1,1]){
     const x=k*(w*.5-.928)
     box(p,'gun',x,length-.504,.095,.789,.346,.134,.051)
     box(p,'orange',x,length-.492,.171,.413,.096,.034)
     for(const side of [-1,1])stud(p,x+side*.291,length-.5,.168,.046)
    }
   }
   for(const k of [-1,1]){
    pour(group(body,'Pier face',0,0,k*depth*.5,k>0?0:PI),width)
    pour(group(body,'Pier return',k*width*.5,0,0,k*PI/2),depth)
   }
   // Cast two uninterrupted corner buttresses on each return. Keep the
   // middle solid and use inset bands to show the scale of the pours.
   for(const k of [-1,1]){
    const side=group(body,'Concrete ribs',k*width/2,0,0,k*PI/2)
    for(const f of [-1,1]){
     const x=f*(depth/2-1.98)
     box(side,'concrete',x,(length-.36)*.5,.115,1.187,length-.52,.369,.114)
     box(side,'iron',x,length-.73,.241,1.314,.384,.194,.051)
     box(side,'orange',x,length-.685,.348,.788,.091,.043)
     for(const sign of [-1,1])stud(side,x+.545*sign,length-.728,.341,.055)
    }
   }
   // Bake the inclined faces into each rigid mesh once. A simple shear
   // would move the rear edge out over empty air at the high stages.
   // z' = z + y * slope(z). Normals follow the inverse transpose.
   const slope=(-.16-drift)/depth
   body.updateWorldMatrix(true,true)
   const inverse=body.matrixWorld.clone().invert()
   body.traverse(o=>{
    if(!o.isMesh)return
    const m=inverse.clone().multiply(o.matrixWorld)
    const g=o.geometry.clone().applyMatrix4(m)
    const v=g.attributes.position,N=g.attributes.normal,normal=new T.Vector3()
    for(let i=0;i<v.count;i++){
     const z=v.getZ(i), u=v.getY(i)/length
     const dz=drift+slope*(z+depth*.5)
     v.setZ(i,z+dz*u)
     normal.fromBufferAttribute(N,i)
     normal.z/=1.+slope*u
     normal.y-=normal.z*dz/length
     normal.normalize()
     N.setXYZ(i,normal.x,normal.y,normal.z)
    }
    o.geometry=g.applyMatrix4(m.invert())
   })
   const head=(inner+drift+back-.16)*.5, span=depth-drift-.16
   for(const [c,y,d] of [['gun',-.24,.411],['iron',-.087,.104],['gun',-.021,.042]])
    box(q,c,0,length+y,head,width+.32,d,span+.04,.497)
   // Flush segmented bearing surface behind the trunnions. The two
   // tracks are on the same gauge as the paired actuators above them.
   const start=drift+4.36,stop=back-.16-.37,run=stop-start
   const bays=Math.max(1,Math.round(run/3.15)),pitch=run/bays
   const table=group(q,'Bearing table',0,length,0)
   for(const k of [-1,1]){
    const r=k*3.219
    box(table,'black',r,.006,start+run/2,.822,.012,run,.071)
    for(const side of [-1,1])box(table,'nickel',r+.332*side,.014,start+run/2,.081,.011,run-.128)
    const lip=width/2-.55
    for(let j=0;j<bays;j++){
     const z=start+(j+.5)*pitch
     box(table,'iron',k*1.399,.006,z,2.671,.014,pitch-.062,.155)
     box(table,'iron',k*(3.727+lip)/2,.006,z,lip-3.727,.014,pitch-.062,.221)
     box(table,'black',k*(lip-.312),.016,z,.283,.008,pitch-.334,.052)
     box(table,j%2?'orange':'trim',k*(lip-.312),.021,z,.114,.004,pitch-.514)
     box(table,'trim',r,.016,z,.461,.009,pitch-.211,.079)
     for(const t of [-1,1]){
      box(table,'black',k*2.291,.016,z+t*(pitch/2-.372),.46,.01,.14,.038)
      cyl(table,'gun',k*4.133,.016,z+t*(pitch/2-.389),.085,.01,8)
     }
     box(table,'gun',k*1.138,.016,z,.39,.009,.891,.117)
     box(table,j===0?'ice':'nickel',k*1.138,.021,z,.111,.004,.577)
    }
   }
   // The rear ledge is the structural seat for the next section.
   for(const k of [-1,1]){
    const x=k*(width*.5-.294)
    box(q,'gun',x,length+.012,head,.298,.046,span-1.111,.043)
    const count=Math.ceil((span-1.2)/2.21)
    for(let i=0;i<count;i++)studTop(q,x,length+.039,head+((i+.5)/count-.5)*(span-1.2),.079)
   }
  }
  const h=heights[level],r=centres[level]
  const cap=rig(group(wing,'Swivel bed',0,h,r),'Crown',bank)
  // A continuous bearing plinth transfers the load of both pivot blocks
  // onto the moving carriage. Keep its underside above the closed shutters.
  box(cap,'gun',0,.045,0,14.177,.088,8.56,.682)
  box(cap,'concrete',0,.159,0,14.093,.164,8.451,.634)
  box(cap,'iron',0,.245,0,13.857,.051,8.26,.61)
  for(const k of [-1,1]){
   const curb=group(cap,'Cast edge beam',0,0,k*3.894,k>0?0:PI)
   box(curb,'concrete',0,.42,0,13.09,.341,.658,.196)
   box(curb,'iron',0,.612,0,12.727,.073,.486,.101)
   for(let i=-4;i<=4;i++){
    const x=i*1.418
    cyl(curb,'gun',x,.658,0,.161,.054,16)
    cyl(curb,'nickel',x,.731,0,.116,.102,6)
    cyl(curb,'gun',x,.443,.327,.081,.029,12).rotation.x=PI/2
    if(i<4){
     box(curb,'gun',x+.709,.411,.327,.033,.257,.025)
     box(curb,'black',x+.709,.145,.328,.033,.108,.031)
    }
   }
   const end=group(cap,'End bolster',k*6.766,0,0,k*PI/2)
   box(end,'concrete',0,.491,0,6.863,.471,.531,.123)
   box(end,'gun',0,.742,0,6.593,.077,.455,.075)
   for(const sign of [-1,1]){
    box(end,'iron',sign*2.197,.531,.26,.855,.302,.092,.068)
    box(end,'orange',sign*2.197,.532,.318,.632,.121,.044)
    for(let j=0;j<3;j++)cyl(end,'nickel',sign*(.633+j*1.116),.821,0,.102,.115,6)
   }
  }
  // The fixed steel bearing cartridges sit astride the sliding rams.
  for(const k of [-1,1]){
   box(cap,'iron',0,.349,k*2.958,13.42,.716,1.496,.443)
   box(cap,'gun',0,.846,k*2.878,12.853,.566,1.351,.284)
   box(cap,'gun',k*5.947,.546,0,1.272,1.14,4.676,.204)
   box(cap,'black',k*3.219,.307,0,4.508,.079,4.702,.228)
   for(let j=-3;j<=3;j++)box(cap,'trim',k*5.975,1.123,j*.433,.701,.083,.133,.045)
  }
  box(cap,'gun',0,.548,0,1.919,1.136,5.44,.246)
  for(const k of [-1,1]){
   const bed=group(cap,'Pivot bed',k*3.219,1.853,0,k*.046)
   for(const t of [-1,1]){
    const bush=group(bed,'Bearing cartridge',t*2.131,0,0,t*PI/2)
    sheet(bush,'gun',0,-.587,0,3.484,1.866,.619,.284)
    sheet(bush,'white',0,-.423,.104,3.132,1.543,.592,.419)
    box(bush,'iron',0,-.641,0,3.798,.19,1.073,.19)
    // Machined races, retaining bolts and an index stripe.
    for(const [c,d,R,W] of [['gun',0,1.164,.744],['iron',.414,1.039,.147],['black',.506,.927,.059],
        ['orange',.552,.762,.061],['iron',.624,.541,.184],['nickel',.76,.284,.127]]){
     cyl(bush,c,0,0,d,R,W,c==='nickel'?8:40).rotation.x=PI/2
    }
    for(let j=0;j<12;j++)stud(bush,Math.sin(tau*j/12)*.855,Math.cos(tau*j/12)*.855,.553,.046)
    for(const m of [-1,1]){
     box(bush,'orange',m*1.379,-.234,.422,.235,.247,.076,.037)
     cyl(bush,'black',m*1.49,-.51,0,.127,.188,8)
    }
    pipe(bush,'black',[[.44,.152,.652],[.733,.586,.678],[1.187,.445,.664],[1.566,-.154,.579],[1.586,-.814,.221]],.066)
    for(const [x,y] of [[.734,.59],[1.186,.445]])cyl(bush,'trim',x,y,.67,.092,.11,10).rotation.z=PI*.37
   }
   for(let t of [-1,1]){
    cyl(bed,'iron',t*1.522,0,0,.743,.629,32).rotation.z=PI/2
    cyl(bed,'black',t*1.695,0,0,.966,.142,36).rotation.z=PI/2
   }
   box(cap,'orange',k*3.219,1.172,3.061,5.91,.242,.429,.083)
   for(const j of [-1,1])box(cap,'signal',k*3.219+j*2.11,1.341,3.061,.701,.122,.306,.044)
  }
  // Each trunnion is mounted on the rising carriage. Distal sections
  // telescope along its own axis, then wedge against the transfer ring.
  for(let edge of [-1,1]){
   const lane=bank*2+(edge>0?1:0), x=edge*3.219
   // All five stations re-use identical stock. The innermost eye is
   // 9.045m from the tail. Each outer slide must retain >=1.39m overlap.
   const pitch=[.300,.449734,.41555225,.52886973,.49542361][level-1]
   const distance=[16.06,16.44,12.9727,19.9125,20.6077][level-1]
   const stroke=(distance-9.045)/2
   const hinge=group(wing,'Trunnion',x,h+1.853,r,edge*.046)
   hinge.rotation.order='YXZ'
   hinge.rotation.x=pitch-PI/2
   for(let j=0;j<3;j++){
    const u=[1.41,.835,.494][j], H=[7.48,8.22,9.045][j]
    const q=rig(group(hinge,'Slide',0,j*stroke,0),'Brace',lane*3+j)
    q.userData.stroke=stroke
    if(j===0){
     // This crosshead travels with the arm. Its two ears are coaxial
     // with the fixed bearing shoes only after the lift stroke completes.
     cyl(q,'iron',0,0,0,.931,2.76,40).rotation.z=PI/2
     for(const t of [-1,1]){
      cyl(q,'gun',t*1.316,0,0,1.028,.164,40).rotation.z=PI/2
      cyl(q,'orange',t*1.137,0,0,.982,.081,40).rotation.z=PI/2
      box(q,'gun',t*.902,.568,0,.379,1.572,1.689,.194)
      box(q,'trim',t*.807,1.138,-.917,.42,.99,.148,.073)
     }
     for(let a=0;a<16;a++){
      const rib=group(q,'Index spline')
      rib.rotation.x=a*tau/16
      box(rib,a%4?'gun':'orange',0,0,.934,1.328,.118,.06)
     }
    }
    // Side channels guide the smaller carriage. Open bays expose the
    // diagonal webs and polished hydraulic rod underneath the armour.
    const count=Math.max(2,Math.round(H/(2.7*u)))
    for(let k of [-1,1]){
     for(let m of [-1,1])box(q,'gun',k*.81*u,H/2,m*.626*u,.235*u,H,.284*u,.043*u)
     cyl(q,'nickel',k*.992*u,H*.49,0,.113*u,H*.948,12)
     cyl(q,'iron',k*.992*u,H*.226,0,.166*u,H*.412,12)
     for(let a=0;a<count;a++){
      const y0=H*a/count,y1=H*(a+1)/count,d=(a%2?1:-1)*.618*u
      beam(q,'trim',[k*.804*u,y0,d],[k*.804*u,y1,-d],.127*u,.158*u)
      const cap=group(q,'Split fairing',0,(y0+y1)/2,0,k<0?PI:0)
      box(cap,'iron',0,0,.83*u,1.529*u,(y1-y0)*.968,.142*u,.052*u)
      box(cap,j===1?'trim':'white',-.106*u,0,.925*u,1.261*u,(y1-y0)*.862,.116*u,.046*u)
      box(cap,'black',.594*u,0,.825*u,.142*u,.73*(y1-y0),.113*u)
      if(a%2===0)box(cap,'orange',-.106*u,.281*(y1-y0),.992*u,1.06*u,.116*u,.023*u)
      else vents(cap,0,0,.995*u,.869*u,4,.094*u)
     }
    }
    for(let d of [0,.31,.57]){
     let collar=group(q,'Lock',0,H-d*u,0)
     // Open glands leave a real tunnel for the inner box slide.
     for(const sign of [-1,1]){
      box(collar,d===.31?'orange':'gun',0,0,sign*.9*u,2.19*u,.261*u,.211*u,.059*u)
      box(collar,d===.31?'orange':'gun',sign*.954*u,0,0,.282*u,.261*u,1.656*u,.059*u)
     }
     for(let k of [-1,1])cyl(collar,'nickel',k*.852*u,0,1.006*u,.065*u,.065*u,6).rotation.x=PI/2
    }
    for(let k of [-1,1]){
     pipe(q,'black',[[k*.51*u,.21*u,-.96*u],[k*.49*u,.56*u,-1.16*u],[k*.484*u,H*.6,-1.16*u],[k*.467*u,H-.65*u,-.93*u]],.062*u)
     box(q,'gun',k*.72*u,H-.744*u,.914*u,.369*u,.167*u,.157*u)
     box(q,'ice',k*.72*u,H-.768*u,1.002*u,.306*u,.092*u,.052*u)
    }
    if(j===2){
     box(q,'iron',0,H+.302*u,0,2.68*u,1.11*u,2.1*u,.148*u)
     pin(q,H,.962*u,2.53)
    }
   }
  }
 }
}
