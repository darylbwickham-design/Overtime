// Fixed-size magazine parts in metres. An octet of pressure jackets alternates
// with the eight coolant risers. Each sector has a separate folding undercarriage.
const seats=[34,65,96,127.5,159,191,223,256]
const gauges=[10.304,9.2,10.092,11.484,11.745,13.05,16.24]
module.exports=({mast,rig,group,box,cyl,beam,round,count,PI,service=false})=>{
 for(let i=0;i<count;i++){
  const h=seats[i+1]-seats[i],R=gauges[i],L=(h-8)/4
  const block=group(mast,'Field section '+(i+1),0,seats[i],0)
  round(block,16,(q,j)=>{
   const jacket=j%2,bank=j>>1,r=R*1.09,ID=i+8*j
   const stage=(name,type,id,y,z)=>rig(group(q,name,0,y,z),type,id)
   if(service){
    if(jacket){
     // Split bulkheads enclose the otherwise exposed ends of the pressure
     // jacket. Their two shoulders run on a shared pair of guide flanges.
     // Leave the service pins and arm receivers clear on the lower face.
     for(let tier=0;tier<2;tier++)for(const side of [-1,1]){
      const plate=stage('Sleeve end shutter','Plenum',ID+128*(1+2*tier+(side>0)),.65,r)
      const z=.416+.071*(2*tier+(side>0))
      for(const y of [1.425,h-2.18]){
       if(y<2&&i<3&&(j===5||j===11))continue
       box(plate,'gun',0,y,z,.816,2.604,.033)
       box(plate,'iron',0,y,z+.022,.766,2.308,.019)
       box(plate,'black',0,y,z+.033,.609,1.588,.016)
       for(let k=-2;k<=2;k++)box(plate,tier?'iron':'trim',0,y+.301*k,z+.041,.54,.146,.018)
       box(plate,'orange',0,y+.938,z+.035,.747,.114,.014)
       for(const sign of [-1,1]){
        // The shoulder pair shares two keyed, stacked rail tracks. The
        // stop remains captured even at the outermost 74 cm stroke.
        const low=tier?z-.142:.299
        const cy=y+sign*(side>0?1.355:1.439)
        box(plate,'iron',0,cy,(z+low)*.5,.813,.069,z-low+.021)
        box(plate,'gun',0,y+sign*1.298,z,.814,.226,.044)
       }
      }
     }
     return
    }
    const a=stage('Coolant return','Plenum',ID,.65,r)
    box(a,'gun',0,(h-1.3)/2,0,.768,h-1.3,.328,.08)
    for(const y of [0,h-1.3]){
     const d=y?1:-1
     box(a,'iron',0,y+d*.23,.235,.735,.485,.244)
     box(a,'gun',0,y+d*.416,.381,.827,.103,.095)
    }
    box(a,'iron',0,2.01,.124,.854,3.8,.224,.08)
    box(a,'iron',0,h-2.818,.137,.854,2.981,.224,.08)
    for(const y of [1.14,h-2.61]){
     box(a,'gun',0,y,.277,.73,1.73,.232,.051)
     box(a,'trim',0,y,.391,.572,1.424,.048)
     box(a,'orange',0,y,.415,.219,1.111,.022)
    }
    for(const x of [-.259,.259]){
     cyl(a,'nickel',x,h/2,.189,.097,h-7,12)
     for(const y of [4.76,h*.36,h*.73,h-4.15])cyl(a,'black',x,y,.189,.128,.312,12)
    }
    cyl(a,'copper',0,h*.55,.15,.124,h*.62,16)
    for(const y of [3.98,5.03,h*.45,h-7.1,h-6.31,h-4.39]){
     box(a,'iron',0,y,.245,.793,.249,.22,.044)
     box(a,'orange',0,y,.361,.407,.072,.042)
    }
    box(a,'gun',0,7.79,.237,.754,2.79,.24,.066)
    for(let k=0;k<9;k++)box(a,'nickel',0,6.74+k*.25,.377,.63,.103,.078)
    // Four pairs of sprung leaves fit in the same feed throat. Their 39 mm
    // tracks retain 5 mm between skins even with the ribs on the back.
    for(const side of [-1,1]){
     for(let tier=0;tier<4;tier++){
      const b=stage('Exchanger drawer','Plenum',ID+128*(1+2*tier+(side>0)),.65,r)
      const z=.44+.039*(2*tier+(side>0))
      const mid=(h-1.3)*.5
      box(b,'gun',0,mid,z,.839,h-.54,.014)
      box(b,tier?'iron':'black',0,mid,z+.009,.785,h-.69,.008)
      box(b,'black',0,mid,z+.014,.598,h-7.5,.006)
      if(tier===2){
       for(let m=0;m<19;m++){
        const y=3.85+(h-9.05)*m/18
        box(b,m%6===0?'orange':'iron',0,y,z+.019,.625,.422,.007)
       }
      }else if(tier===3){
       // The outer closure is the exposed face while the packet rises.
       for(let m=0;m<4;m++){
        const y=mid+(m-1.5)*L
        box(b,'iron',0,y,z+.018,.542,L-.17,.006)
        box(b,'trim',0,y,z+.022,.427,L-.48,.005)
        box(b,'gun',0,y,z+.025,.186,L-.94,.004)
        box(b,m?'nickel':'orange',0,y,z+.027,.095,L-1.51,.003)
       }
      }else{
       for(const k of [-1,1])box(b,'nickel',k*.262,mid,z+.018,.05,h-7.85,.007)
       for(let m=0;m<4;m++){
        const y=mid+(m-1.5)*L
        box(b,tier?'gun':'iron',0,y,z+.018,.406,L-.49,.006)
        box(b,tier?'trim':'gun',0,y,z+.023,.214,L-1.18,.006)
       }
      }
      for(const y of [-.11,.89,2.56,h-3.86,h-2.17,h-1.19]){
       box(b,'gun',0,y,z+.017,.82,.377,.007)
       box(b,tier===1?'orange':'trim',0,y,z+.023,.643,.084,.006)
      }
      // Guides run above/below the travelling covers to avoid the
      // counter-sliding rack on the opposite side of each tray.
      for(const y of [0,h-1.3]){
       const d=y?1:-1
       const lane=side>0?.45:.408
       box(b,'iron',0,y+d*lane,z-.038,.829,.029,.078)
       box(b,'nickel',0,y+d*(lane+.377)/2,z,.829,lane-.369,.014)
      }
     }
    }
    return
   }
   const liner=stage('Pressure spine','Barrel',ID,0,3.56)
   box(liner,'gun',0,h/2,0,.453,h,.316,.034)
   for(const y of [.214,h-3.38,h-1.08]){
    box(liner,'iron',0,y,0,.469,.384,.402,.04)
    box(liner,'orange',0,y,.211,.4,.066,.04)
   }
   // Full-height interlocking aprons keep the NEXT magazine hidden inside
   // the installed section. Small slots below the first metre admit the links.
   for(const side of [-1,1]){
    const a=stage('Closing apron','Barrel',ID+(side<0?128:256),0,3.56)
    const x=.489*side,z=side<0?.211:.284
    box(a,'black',x,(h+1.23)/2,z-.056,.568,h-1.23,.048)
    for(const [y,v] of [[2.483,2.36],[h-1.862,3.68]]){
     box(a,'gun',x,y,z,.544,v,.061)
     box(a,'iron',x,y,z+.031,.436,v-.24,.043)
     box(a,'black',x,y,z+.061,.255,v-.53,.033)
     box(a,'orange',x,y+v*.303,z+.082,.369,.091,.021)
     for(const k of [-1,1])box(a,'nickel',side*.252,y+k*v*.388,z,.477,.086,.093)
    }
   }
   // The centre carry plate rides on the third knuckle. Fold a pair of
   // return leaves behind either edge to stow all 80 field shoes in the loader.
   const roll=(r+3.56)*.5,w=Math.min(.731,roll*.0793)
   for(let f=-2;f<=2;f++){
    const x0=f?Math.sign(f)*(Math.abs(f)-.5)*w:0
    const a=stage('Winding return','Bore',ID+128*(f+2),0,roll)
    a.position.x=x0
    const x=f?Math.sign(f)*w/2:0
    // Each winding has an integral insulated shoulder. Its lower scarf
    // clears the folded drive while the upper shiplap closes the previous
    // open waist. Neither band requires a second magazine or a scale track.
    const first=.83+(r-3.56)/6+.014
    box(a,'black',x,(h+first-.05)*.5,0,w-.009,h-first-.05,.051)
    for(const [bottom,top] of [[first,3.43],[h-3.44,h-.08]]){
     const y=(bottom+top)/2,v=top-bottom
     box(a,'gun',x,y,.031,w-.014,v,.041)
     box(a,'iron',x,y,.058,w-.046,v*.79,.022)
     box(a,'black',x,y,.077,w-.12,v*.562,.024)
     box(a,f?'trim':'orange',x,y+v*.027,.097,w-.162,v*.194,.021)
     for(const k of [-1,1])box(a,'nickel',x,y+k*v*.402,.083,w-.015,.055,.047)
    }
    for(let m=0;m<25;m++){
     const y=4.18+(h-8.1)*m/24
     box(a,m%8===0?'iron':m%4===0?'copper':'gun',x,y,.033,w-.022,(h-8.1)/27,.036)
    }
    for(const y of [3.654,3.93,4.22,h-4.25,h-3.98,h-3.65]){
     box(a,y===4.22?'orange':'iron',x,y,.045,w-.018,.156,.068)
    }
    if(!f){
     box(a,'iron',0,2.485,0,.115,3.71,.115)
     for(const y of [4.53,h*.55,h-4.62])box(a,'gun',0,y,.078,.109,1.07,.085)
    }else{
     for(const y of [4.63,h*.5,h-4.65])cyl(a,'nickel',0,y,0,.046,.531,8)
    }
   }
   // Six short dogbones fold into the space between casing and inner liner.
   // The outer carrier, even when fully retracted, never crosses the spine.
   const length=(r-3.56)/6+.014
   for(let k=0;k<6;k++){
    const arm=stage('Pantograph','Flange',ID*6+k,.65,3.56+(r-3.56)*k/6)
    box(arm,'iron',0,0,length*.5,.288,.111,length-.098,.021)
    box(arm,k%2?'gun':'orange',0,.055,length*.5,.198,.034,length-.31)
    cyl(arm,'gun',0,0,0,.097,.36,12).rotation.z=PI/2
    for(const side of [-1,1])cyl(arm,'nickel',side*.185,0,0,.055,.045,6).rotation.z=PI/2
   }
   const shoe=stage('Lifting table','Rotor',ID,.65,r)
   box(shoe,'gun',0,.016,0,.767,.688,.339,.097)
   for(const y of [-.187,.163])box(shoe,'orange',0,y,.173,.743,.056,.043)
   // Each end of the bay closes with a sixteen-sided retaining collar.
   // A pin at one end keeps the links folded lengthwise behind their risers.
   for(const end of [0,1]){
    const C=r-.636,D=2*C*Math.sin(PI/16)
    const a=stage('Folding collar','Rotor',ID+(end?256:128),end?h-3.812:4.106,C)
    const b=group(a,'Chord',0,0,0,PI/16)
    cyl(a,'gun',0,0,.179,.165,.952,16).rotation.x=PI/2
    cyl(a,'orange',0,0,-.254,.145,.147,12).rotation.x=PI/2
    box(b,'iron',D*.5,0,0,D-.167,.721,.182,.055)
    for(const side of [-1,1])box(b,'gun',D*.5,side*.314,.087,D-.367,.077,.061)
    for(let x=.73;x<D-.51;x+=.442)box(b,'trim',x,-.212,.104,.212,.056,.059)
    box(b,'black',D*.5,.018,.089,D-.405,.259,.091)
    box(b,'orange',D*.5,.038,.135,D-.846,.117,.024)
    for(const x of [.32,D-.32])cyl(b,'nickel',x,.029,.136,.084,.089,6).rotation.x=PI/2
   }
   if(!jacket)return
   box(shoe,'iron',0,1.991,0,.689,3.821,.346,.059)
   box(shoe,'white',0,1.981,.161,.571,2.783,.149,.05)
   box(shoe,'gun',0,2.089,.252,.38,1.972,.055)
   box(shoe,'orange',0,2.154,.291,.11,1.456,.046)
   for(const y of [1.425,h-2.18]){
    if(y<2&&i<3&&(j===5||j===11))continue
    box(shoe,'gun',0,y,.083,.729,2.633,.451,.087)
    box(shoe,'trim',0,y,.312,.627,2.31,.087,.023)
    box(shoe,'black',0,y,.354,.394,1.738,.041)
    box(shoe,'orange',0,y,.377,.125,1.496,.018)
    for(const k of [-1,1])box(shoe,'iron',0,y+k*1.326,.321,.842,.292,.076)
   }
   // The bleed rail and header never leave the shoe, including while
   // the four ceramic links bow away and move back into their latches.
   box(shoe,'gun',0,h*.493,-.701,.469,h-2.016,.095)
   for(const y of [1.425,h-2.18])box(shoe,'iron',0,y,-.346,.438,.357,.747,.033)
   for(let k=0;k<4;k++){
    const idx=32*i+4*bank+k
    const a=stage('Hinge','Shroud',idx,4.55+k*L,r)
    a.userData.stroke=L
    box(a,'gun',0,L/2,0,.855,L-.237,.211,.047)
    box(a,k===3?'trim':'white',0,L/2,.116,.766,L-.431,.136,.057)
    box(a,'iron',0,L/2,.178,.414,L-.852,.08,.04)
    box(a,'black',0,L/2,.223,.316,L-1.012,.044)
    box(a,k===0?'orange':'ice',0,L/2,.25,.122,L-1.342,.038)
    // Raised longitudinal fairings bound the centre tracer and give the
    // four articulated tiles a continuous convex shoulder when clamped.
    const depth=[.26,.452,.495,.402,.241]
    for(const side of [-1,1]){
     const x=side*.341
     beam(a,'white',[x,.324,.156],[x,L-.324,.156],.13,.15)
     const y0=.491,y1=L-.491,y2=L*.655
     const z0=depth[k],z1=depth[k+1],z2=.37*z0+.63*z1+.035
     for(const [u,v,z] of [[y0,y2,z0],[y1,y2,z1]]){
      beam(a,'iron',[x,u,z],[x,v,z2],.164,.166)
      beam(a,'white',[x,u,z+.086],[x,v,z2+.086],.131,.073)
     }
     for(const [y,z] of [[y0,z0],[y1,z1],[y2,z2]])box(a,'iron',x,y,(z+.137)/2,.187,.138,z-.086,.031)
    }
    cyl(a,'iron',0,0,0,.149,.847,16).rotation.z=PI/2
    for(const side of [-1,1]){
     cyl(a,'orange',side*.425,0,0,.118,.051,12).rotation.z=PI/2
     // Each pair of guides is pulled out from behind the preceding tile.
     // The second carriage has a real long hinge and a folded return flap.
     // Keep the six layers in separate slots inside the 3.2 m loader.
     for(let tier=0;tier<2;tier++){
      const slot=1+2*tier+(side>0),z=tier?-.393-(side>0?.15:0):-.158-(side>0?.089:0)
      const tile=stage('Ceramic slide','Shroud',idx+300*slot,4.55+k*L,r)
      box(tile,'gun',0,L/2,z,.696,L-.495,.039,.016)
      box(tile,'white',0,L/2,z+.027,.637,L-.749,.025,.011)
      box(tile,'trim',side*.239,L/2,z+.042,.068,L-1.274,.011)
      for(const y of [.513,L-.513]){
       box(tile,'iron',0,y,z+.039,.653,.159,.018)
       box(tile,k===3?'orange':'nickel',0,y,z+.052,.448,.076,.01)
      }
      const feed=tier?(side>0?-.247:-.158):-.102
      const lane=side>0?.217:.168
      for(const y of [lane,L-lane]){
       box(tile,'iron',0,y,(z+feed)/2,.692,.042,feed-z+.008)
       box(tile,'gun',0,y+(y<L/2?.045:-.045),z,.679,.121,.033)
      }
      if(!tier)continue
      const edge=stage('Folding edge','Shroud',idx+300*(slot+2),4.55+k*L,r)
      const w=Math.min(.516,.19*(r-.56)-1.517)
      box(edge,'gun',side*w/2,L/2,-.043,w,L-.694,.039,.018)
      box(edge,k===3?'trim':'white',side*w*.51,L/2,-.021,w*.85,L-.984,.019)
      box(edge,'iron',side*w*.73,L/2,-.009,.043,L-1.322,.011)
      for(const y of [.701,L-.701]){
       cyl(tile,'gun',side*.321,y,z+.041,.041,.407,10)
       cyl(edge,'orange',0,y,0,.047,.211,10)
       box(edge,'nickel',side*w*.314,y,-.025,w*.554,.13,.036)
      }
     }
    }
   }
  })
 }
}
module.exports.arms=({gantry,rig,group,box,cyl,beam,count,PI})=>{
 for(let i=0;i<count;i++){
  const dx=gauges[i]*1.09*Math.sin(PI*115.5/180)-21.8,dz=gauges[i]*1.09*Math.cos(PI*115.5/180)+7
  const a=group(gantry,'Umbilical',0,seats[i]+.65,0,Math.atan2(dx,dz))
  const span=Math.hypot(dx,dz)-.16
  for(let k=0;k<4;k++){
   const link=rig(group(a,'Nested track',0,0,k*(span-3.5)/3),'Bridge',4*i+k)
   const w=1.41-.247*k
   box(link,'gun',0,0,1.75,w,w*.78,3.5,.085)
   for(const side of [-1,1])box(link,'nickel',side*w*.49,0,1.75,.101,w*.37,3.38)
   box(link,'orange',0,0,3.26,w+.078,w*.88,.149,.035)
   if(!k){
    cyl(link,'black',0,0,0,1.02,1.79,24)
    cyl(link,'orange',0,.71,0,1.08,.198,24)
   }
  }
 }
}


