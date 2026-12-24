// Tidal. Metres. x is tangential, y is height and +z faces the service side.
module.exports = function tidal({T, i, j, h, r, body, left, right, part, box, cyl, pipe, PI}) {
 const w = r * .197, lip = .44, width = w - lip
 const phase = (j + [0,3,1,5,2,0,4][i]) % 8
 const service = i<3 && (j===5 || j===11)
 const hands = [[left,-1],[right,1]]
 const plates = [[body,0,2*lip], ...hands.map(([p,s]) => [p,s*(lip+w)/2,width])]

 // A single continuous pressure wall, with the two hinge joints at +/-440 mm.
 for (const [p,x,b] of plates) {
  box(p,'gun',x,h/2,-.216,b,h-.12,.436)
  for (const y of [.42,h-.42]) {
   if(service && y<1)continue
   box(p,'iron',x,y,.146,b,.67,.32)
   box(p,'black',x,y,.313,b,.32,.05)
   box(p,i<2?'copper':'teal',x,y,.361,b,.15,.062)
  }
 }

 // Sweep a chamfered solid through control sections. Duplicate corners for
 // hard cross-section normals but share longitudinal vertices along the turns.
 function sweep(p,c,steps,profile) {
  const pos=[], idx=[], uv=[]
  for (let n=0; n<=steps; n++) {
   const ring=profile(n/steps)
   for(let k=0;k<8;k++) {
    const a=pos.length/3
    pos.push(...ring[k],...ring[(k+1)%8])
    uv.push(k/8,n/steps,(k+1)/8,n/steps)
    if(n<steps)idx.push(a,a+16,a+1, a+1,a+16,a+17)
   }
  }
  const end=steps*16
  for(let k=2;k<14;k+=2)idx.push(0,k,k+2, end,end+k+2,end+k)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  part(p,g,c,0,0,0)
 }
 function section(b,d) {
  const t=Math.min(b*.26,d*.29)
  return [[-b+t,-d],[b-t,-d],[b,-d+t],[b,d-t],[b-t,d],[-b+t,d],[-b,d-t],[-b,-d+t]]
 }
 // End-on, stepped rotary couplings against the face of a manifold.
 function port(p,x,y,z,a,colour) {
  for (const [c,rad,d] of [['black',1,.19],['nickel',.84,.12],[colour,.69,.086],['gun',.4,.07],['signal',.19,.04]]) {
   cyl(p,c,x,y,z+d/2,a*rad,d,20).rotation.x=PI/2
   z+=d
  }
 }
 function exchanger(p,x,y,z,b,H,n) {
  box(p,'black',x,y,z,b,H,.47,.12)
  for(let k=0;k<n;k++) {
   box(p,k===0 || k===n-1?'copper':'iron',x,y+H*((k+.5)/n-.5),z+.29,b*.93,H*.52/n,.41).rotation.x=-.25
  }
 }

 if(i<2) {
  // Deep waveguide. Both halves of its ceramic lining follow the same
  // S-bend, leaving the live cable down inside the shadow of the two walls.
  const sign = [1,1,-1,1,-1,-1,1,-1][phase]
  const base = service?3.96:3.33, end=h-1.1, span=end-base
  const transfer = [2,5,7].includes(phase)
  const shift = t => sign * (transfer?.236:.47) * Math.sin(2*PI*t) * Math.sin(PI*t)
  const trench = transfer?.79:.97
  function duct(p,c,begin,finish,offset,b,z,d) {
   const edge=section(b/2,d/2)
   sweep(p,c,16,t=>{
    const f=begin+(finish-begin)*t
    return edge.map(([u,v])=>[shift(f)+offset+u, base+f*span, z+v])
   })
  }
  duct(body,'black',0,1,0,2*trench-.302,.075,.146)
  duct(body,'copper',0,1,0,.72,.268,.29)
  duct(body,'lens',0,1,0,.5,.435,.154)
  duct(body,'ice',.012,.988,0,transfer?.118:.238,.528,.066)
  for(const [p,s] of hands) {
   const main=s===sign, outside=s*(w-.431)
   duct(p,'iron',0,1,s*(trench+.08),.45,.528,1.04)
   duct(p,main?'white':'teal',.018,.982,s*(trench+.13),.486,1.062,.54)
   duct(p,'nickel',.05,.95,s*(trench-.061),.081,1.326,.088)
   // Side channels occupy the wider side of the bend. The intake bank
   // flips to the opposite end as the direction of current changes.
   const y=base+span*(main?.72:.28)
   box(p,main?'teal':'iron',outside,y,.41,.755,span*.428,.86,.23)
   if(main!==transfer) {
    exchanger(p,outside,y+.9,.612,.73,span*.29,11)
    port(p,outside,y-4.03,.82,.36,'copper')
   } else {
    const x=s*(w-.235)
    const points=[[outside,y-5.28,.51],[outside,y-4.89,1.08],[x,y-3.84,1.12],
     [x,y+2.34,1.12],[outside,y+3.92,1.08],[outside,y+4.37,.54]]
    pipe(p,'copper',points,.18)
    for(const dy of [-3.6,-1.06,2.1])cyl(p,'nickel',x,y+dy,1.12,.219,.43,16)
   }
   const x=s*(w-.19)
   cyl(p,'gun',x,(base+end)/2,.278,.174,span,12)
   for(const a of [base+.28,end-.28])box(p,'iron',s*(w+lip)/2,a,.51,width-.061,.61,1.05,.132)
   // Low sockets deliberately stay flush behind the deck pistons.
   if(service)continue
   box(p,'iron',s*(w+lip)/2,2.01,.107,width-.07,2.28,.221,.084)
   box(p,'black',s*(w+lip)/2,2.28,.22,width*.74,1.22,.036)
   box(p,'teal',s*(w+lip)/2,2.46,.25,width*.64,.54,.038)
  }
  for(const f of transfer?[.105,.22,.53,.81,.895]:[.113,.53,.87]) {
   const y=base+span*f, x=shift(f)
   box(body,'gun',x,y,.89,2*trench-.29,transfer?1.31:.78,.712,.17)
   box(body,f>.5?'teal':'trim',x,y,1.244,2*trench-.314,transfer?1.09:.52,.186,.079)
   box(body,'black',x,y,1.347,.706,.27,.057)
   box(body,'ice',x,y,1.381,.386,.092,.019)
  }
  for(const y of [base+.18,end-.18])box(body,'teal',0,y,.652,1.28,.83,1.26,.19)
  return
 }

 if(i<5) {
  // Cryogenic vessels have spun heads, saddle bands and an insulated
  // outlet. The vertical and tangential radii match. The radial dimension
  // is a little shallower to stay clear of the rising door cassettes.
  const twin = phase===1 || phase===6
  const tank = twin || [0,3,4,7].includes(phase)
  const R = twin?1.17:Math.min(1.51,w*.61), z=1.036, depth=.94/R
  const base=service?3.5:1.2
  const finish=h-1.14
  function vessel(y,H,paint) {
   const line=[]
   for(const a of [-1,1])for(let k=0;k<=7;k++) {
    const theta=(a<0?k-7:k)*PI/14
    line.push(new T.Vector2(R*Math.cos(theta),a*(H/2-R)+R*Math.sin(theta)))
   }
   const shell=part(body,new T.LatheGeometry(line,24),paint,0,y,z)
   shell.scale.z=depth
   function belt(d,c,b,v) {
    cyl(body,c,0,y+d,z,R+b,v,24).scale.z=(R+b)*depth
   }
   for(const a of [-1,1]) {
    const u=a*(H/2-R)
    belt(u,'gun',.084,.81)
    belt(u,'nickel',.109,.36)
    belt(u-a*.693,paint==='white'?'teal':'white',.022,.593)
    belt(u-a*1.11,'copper',.019,.12)
    belt(a*(H/2-.04),'iron',.51-R,.38)
    belt(a*(H/2+.2),'copper',.441-R,.16)
    box(body,'gun',0,y+u,.102,.855,.687,.278,.061)
   }
   // A recessed level gauge with a single luminous meniscus.
   const gauge=H*(twin?.46:.28)
   box(body,'gun',0,y,1.967,.338,gauge,.109,.048)
   box(body,'glass',0,y,2.032,.222,gauge-.18,.038)
   box(body,'ice',0,y+gauge*(phase%4-1.5)*.132,2.064,.196,.34,.035)
   if(!twin) {
    belt(H*.204,'gun',.059,.78)
    belt(H*.204,'teal',.091,.509)
    belt(-H*.173,'gun',.059,.84)
    belt(-H*.173,'nickel',.09,.482)
   }
  }
  if(tank) {
   const lo=base+(twin?.98:[1.7,0,0,4.66,1.14,0,0,3.46][phase])
   const hi=finish-(twin?1.04:[5.32,0,0,1.47,3.73,0,0,2.17][phase])
   const mid=(lo+hi)/2
   cyl(body,'nickel',0,(base+finish)/2,z,.343,finish-base,20)
   if(twin) {
    const v=mid+(phase===1?-1.46:1.2)
    vessel((lo+v-.71)/2,v-lo-.71,'teal')
    vessel((hi+v+.71)/2,hi-v-.71,'white')
   } else vessel(mid,hi-lo,phase===3||phase===7?'teal':'white')
   for(const y of [base+.23,finish-.23]) {
    box(body,'iron',0,y,.64,.876,.54,1.28,.11)
    cyl(body,'copper',0,y,z,.424,.263,16)
   }
   for(const [p,s] of hands) {
    const x=s*(R+w+.067)/2, b=w-R-.166
    const primary=(phase%3===0)===(s===1)
    const a=primary?lo+1.74:base+1.88, e=primary?finish-1.1:hi-1.53
    box(p,'black',x,(base+finish)/2,.289,b+.084,finish-base,.577,.136)
    pipe(p,primary?'copper':'trim',[[x,a-.49,.25],[x,a,.82],[x,a+.78,.99],
     [x,a+1.4,.99],[x,e-1.4,.99],[x,e-.78,.99],[x,e,.82],[x,e+.49,.25]],Math.min(.291,b*.326))
    for(const y of [a+1.22,(a+e)/2,e-1.22])cyl(p,'iron',x,y,.99,Math.min(.335,b*.414),.486,16)
    if(!twin) {
     const top=(finish-hi)>(lo-base), y=top?(hi+finish)/2:(lo+base)/2
     const u=s*(w+lip)/2
     const length=(top?finish-hi:lo-base)-.48
     if(primary)exchanger(p,u,y,.485,width*.91,length,7)
     else {
      box(p,'teal',u,y,.344,width*.92,length,.73,.21)
      port(p,u,y,.703,width*.376,'copper')
     }
    }
   }
  } else {
   // Recovery banks break up the ranks of vessels. The hot side goes
   // through two fin stacks, the return side through one long bypass.
   const mid=(base+finish)/2
   cyl(body,'teal',0,mid,.576,.431,finish-base,24)
   for(const y of [base+.48,mid-1.9,mid+1.9,finish-.48])cyl(body,'nickel',0,y,.576,.436,.458,20)
   port(body,0,mid,.909,.427,'copper')
   for(const [p,s] of hands) {
    const x=s*(w+lip)/2, hot=(phase===2)===(s>0)
    box(p,hot?'iron':'teal',x,mid,.236,width-.072,finish-base,.556,.16)
    if(hot) {
     for(const a of [-1,1])exchanger(p,x,mid+a*6.01,.664,width*.89,10.49,14)
     port(p,x,mid,.664,width*.412,'teal')
    } else {
     for(const a of [-1,1]) {
      const X=x+width*a*.214
      pipe(p,a===1?'copper':'white',[[x,base+.69,.45],[X,base+1.5,.904],
       [X,base+2.4,.989],[X,finish-2.4,.989],[X,finish-1.5,.904],[x,finish-.69,.45]],.296)
      for(const y of [base+2.4,mid+2*a,finish-2.4])cyl(p,'gun',X,y,.989,.361,.65,16)
     }
     exchanger(p,x,mid-5,.91,width*.893,4.24,7)
    }
   }
  }
  return
 }

 // Superconducting saddle coils. The guide follows the circumference as
 // it climbs and falls, including across the opening edges of all 48 parts.
 const apothem=r/Math.cos(PI/16)
 const feeds=i===5?[6.38,16.01,25.67]:[8.23,24.48]
 for(const [p,x,b] of plates) {
  const s=Math.sign(x)
  if(s) {
   const high=(s===1)===(phase%3!==1)
   const offset=high?.218:-.218
   sweep(p,high?'white':'teal',14,t=>{
    const f=Math.sin(t*PI), cx=x+s*offset*Math.cos(2*t*PI)
    return section((b*.49-.234)*(.57+.43*f),.123+.191*f)
     .map(([u,v])=>[cx+u,.97+t*(h-1.94),v+.161+.147*f])
   })
   const a=s*(lip+.215)
   cyl(p,'copper',a,h/2,.431,.144,h-2,16)
   if(high)exchanger(p,x,h*(phase%2?.64:.36),.592,b*.642,4.63,8)
   else port(p,x,h*.474,.575,.712,'copper')
  } else {
   cyl(p,'nickel',0,h/2,.333,.412,h-1.51,20)
   box(p,'teal',0,h/2,.697,.403,h-2,.13,.051)
  }
  function guide(k,c,offset,band,altitude,d) {
   const edge=section(band*.5,d*.5)
   sweep(p,c,s?7:2,t=>edge.map(([u,v])=>{
    const radius=apothem+altitude+v
    const split=Math.asin(lip/radius)
    const a=s?s*split+s*(PI/16-split)*(s>0?t:1-t):(2*t-1)*split
    const az=j*PI/8+a
    const bank=feeds[k]+(i===5?3.68:5.31)*Math.sin(az*2+.42*k+i)
    return [radius*Math.sin(a),bank+offset-u,radius*Math.cos(a)-r]
   }))
  }
  for(let k=0;k<feeds.length;k++) {
   guide(k,'gun',0,3.06,.52,.762)
   guide(k,'copper',0,1.72,.868,.161)
   guide(k,'lens',0,1.16,.97,.138)
   guide(k,'ice',0,.342,1.043,.071)
   for(const a of [-1,1])guide(k,a>0?'white':'teal',1.16*a,.743,.899,.353)
  }
 }
}
