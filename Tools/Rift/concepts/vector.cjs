// Vector • independent armoured busways, pressure bottles and accelerator shoes.
// All stations are in metres on a deployed carrier. The negative-X leaf uses
// the same shop drawings as the right leaf, with a reversed station profile.
module.exports = function vector({T, i, j, h, r, body, left, right, box, cyl, beam, pipe, part, PI}) {
 const w = .197*r
 const order = [0,1,3,1,2,0,2,3,0,3,2,1,3,1,0,2]
 const type = order[(j+3*i)%16]
 const offset = [.06,-.1,.11,-.01][type]
 const primary = (j+2*i)%7 < 4 ? left : right
 const secondary = primary===left ? right : left
 const sign = p => p===left ? -1 : 1

 // A station is [height, left edge, right edge, face depth]. Each casting
 // has sloping cheeks, two flat chamfers and a solid back, even at the tips.
 function cast(p, c, floor, stations, bevel=.105) {
  const pos = [], n=6
  const rings = stations.map(([y,a,b,z])=>{
   const [l,u] = p===left ? [-b,-a] : [a,b]
   const d = Math.min(bevel,(u-l)*.31,(z-floor)*.68)
   return [[l,y,floor],[u,y,floor],[u,y,z-d],[u-d,y,z],[l+d,y,z],[l,y,z-d]]
  })
  for(let k=1; k<rings.length; k++){
   const a=rings[k-1], b=rings[k]
   for(let m=0;m<n;m++){
    const t=(m+1)%n
    pos.push(...a[m],...b[m],...a[t],...a[t],...b[m],...b[t])
   }
  }
  const bottom=rings[0], top=rings[rings.length-1]
  for(let k=1;k<n-1;k++){
   pos.push(...bottom[0],...bottom[k],...bottom[k+1],...top[0],...top[k+1],...top[k])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
  g.computeVertexNormals()
  return part(p,g,c,0,0,0)
 }
 function grille(p,x,y,z,width,length,count,finish='iron') {
  const pitch=length/count, dx=sign(p)*x
  box(p,'black',dx,y,z,width,length+.26,.28)
  for(let k=0;k<count;k++){
   const f=box(p,k===0?'nickel':finish,dx,y+(k-(count-1)/2)*pitch,
    z+.18,width*.96,pitch*.46,.45)
   f.rotation.x=-.48
  }
 }
 function port(p,x,y,z,d,c='red'){
  for(const [color,rad,a,b] of [['black',1,0,.2],['nickel',.87,.2,.27],
     [c,.72,.27,.36],['gun',.54,.36,.42],['ice',.26,.42,.45]]){
   const m=cyl(p,color,x*sign(p),y,z+(a+b)*.5,rad*d,b-a,12)
   m.rotation.x=PI*.5
  }
 }
 // Continuous opaque rear seal. The center tooling can project over a
 // recessed shoulder on a leaf, clear of the two moving outer mechanisms.
 box(body,'black',0,h*.5,-.275,.88,h-.122,.33)
 for(const p of [left,right]){
  box(p,'black',sign(p)*(w+.44)*.5,h*.5,-.31,w-.44,h-.122,.26)
 }

 if(i<=1){
  const st=3.9, end=h-.56, mid=h*(.47+offset)
  // The first four metres seat the radial piston bracket and bridge shoe.
  for(const p of [left,right]){
   const s=sign(p)
   cast(p,'gun',-.19,[[.11,.45,w-.03,.08],[2.7,.45,w-.03,.08],
    [3.7,.45,w-.03,.47],[h-.1,.45,w-.03,.47]])
   box(p,'iron',s*(w+.44)*.5,h-.34,.55,w-.54,.46,.3)
   box(p,'black',s*(w+.44)*.5,h-.32,.71,w-.67,.16,.055)
   box(p,'nickel',s*(w-.17),1.82,.114,.17,2.97,.12)
   if(![5,6,10,11].includes(j)){
    const c=p===primary?'iron':'gun'
    cast(p,c,.064,[[.14,.521,w-.304,.317],[.53,.521,w-.304,.81],
     [1.98,.521,w-.304,.81],[3.55,.521,1.03,.556]])
    for(const [color,y] of [[type===2?'white':'red',.877],['nickel',1.216]]){
     beam(p,color,[s*.548,y,.809],[s*(w-.367),y+.483,.809],.189,.074)
    }
   }
  }
  // A slanting, hollow power gallery. Its ceramic cheeks vary in thickness
  // around a recessed trunk. Bright face and paired copper return conductors
  // follow the same bends as the cast gallery instead of piercing its walls.
  function gallery(p,high,low,flip,color){
   const pitch=(w-.44), d=flip?-1:1
   const path = [[st,0,.26,.66],[st+1.4,-.06,.34,1.28],
    [low,-.105,.30,1.35],[low+1.81,.12,.28,1.17],
    [high,.12,.34,1.2],[high+2.38,-.085,.31,1.39],
    [end-1.55,-.085,.27,1.35],[end-.15,.025,.20,.81]]
   const track = (k,t=0)=>.44+pitch*(.5+d*k[1]+t*k[2])
   for(const side of [-1,1]){
    const cheek=path.map(k=>[k[0],side<0?.464:track(k,.73),
     side<0?track(k,-.73):w-.046,k[3]-(side===d?.16:0)])
    cast(p,side===d?'iron':color,.435,cheek,.114)
    cast(p,'copper',.435,path.map(k=>[k[0],track(k,side*.57)-.052,
     track(k,side*.57)+.052,.78]),.037)
   }
   cast(p,'black',.45,path.map(k=>[k[0],track(k,-.46),track(k,.46),.66]))
   cast(p,'ice',.64,path.map(k=>[k[0],track(k,-.23),track(k,.23),.703]),.024)
   for(const [a,b] of [[0,1],[1,2],[3,4],[5,6],[6,7]]){
    const y=(path[a][0]+path[b][0])*.5, x=(track(path[a])+track(path[b]))*.5
    const len = a===0 || a===6 ? .74:.315
    box(p,'gun',x*sign(p),y,.805,pitch*.57,len,.53,.08)
    box(p,a===3?'red':'nickel',x*sign(p),y,1.092,pitch*.51,len*.52,.06)
   }
  }
  gallery(primary,mid+3.25,mid-4.65,i===1,type===2?'white':'red')
  if((i===1 && type!==1) || (!i && type===1)){
   gallery(secondary,mid+1.25,mid-5.8,i===0,type===0?'red':'iron')
  } else {
   // Inclined take-off bus bars feed the terminals of the induction jacket.
   const p=secondary, s=sign(p), x=(w+.44)/2
   cast(p,'iron',.43,[[st,.51,w-.44,.55],[st+2,.51,w-.09,1.06],
    [mid-2,.51,w-.09,1.05],[mid,.5,1.11,.79]])
   grille(p,x,(st+mid)*.5-.12,.96,w-.88,Math.min(5.95,mid-st-4.32),8,'gun')
   cast(p,type===3?'red':'iron',.45,[[mid+5,w-.64,w-.07,.67],
    [mid+7,.5,w-.07,1.13],[end-1.7,.5,w-.07,1.28],[end-.11,.74,w-.36,.65]])
   for(const [n,c] of ['copper','copper','ice'].entries()){
    const y=mid+1.47*n
    const points=[[.72,y-1.72],[.72,y],[w-.34,y+2],[w-.34,y+3.84]]
    pipe(p,c,points.map(([a,b])=>[s*a,b,.64+n*.228]),n===2?.083:.134)
   }
   for(let n=0;n<3;n++)box(p,n===1?'red':'gun',s*(w-.34),mid+3.4+n*1.45,.87,.53,.49,1.01,.072)
   port(p,x,end-3.09,.96,.53)
   for(let k=0;k<3;k++)beam(p,'white',[s*.61,end-5.1-.51*k,1.265],
    [s*(w-.16),end-4.36-.51*k,1.265],.206,.091)
  }
  // The keel retains the offset high-current feed and its load clamps.
  cast(body,'gun',-.12,[[.11,-.43,.43,.06],[2.71,-.43,.43,.06],
   [4.8,-.43,.43,.78],[h-.095,-.43,.43,.78]])
  if(![5,6,10,11].includes(j)){
   cast(body,'iron',.048,[[.14,-.4,.401,.314],[.532,-.4,.401,.81],
    [2.85,-.4,.401,.816],[3.55,-.37,.37,.551]])
   port(body,0,1.98,.805,.374)
  }
  for(const k of [-1,1])cyl(body,k>0?'copper':'nickel',k*.212,(h+4.32)*.5,.86,.155,h-5.26,12)
  for(const y of [5.19,mid-3,mid+1.2,end-5,end-.58]){
   box(body,'iron',0,y,.843,.852,.63,.67,.087)
   box(body,'black',0,y,1.17,.632,.245,.085)
  }
  const y=mid+1.24
  box(body,'red',0,y,1.14,.822,2.583,.34,.092)
  box(body,'black',0,y,1.315,.501,2.16,.086)
  box(body,'ice',0,y,1.367,.219,1.792,.047)
  return
 }

 if(i<5){
  // Hydrogen vessels have spun elliptical ends and forged necks. A narrow
  // service bay can replace the central vessel with twin outer accumulators.
  const twins= i===3 ? type!==0 : type===1
  const y0= i===2 ? 5.2+offset*7 : i===3 ? 3.15 : 8.2+offset*14
  const y1= i===2 ? h-6.5 : i===3 ? h-6.05+offset*12 : h-3.19
  function bottle(p,x,z,a,b,radius,color) {
   const profile=[[.19,a-.38],[.29,a-.38],[.29,a-.14],[.60,a],[.86,a+.36],
    [.98,a+.79],[1,a+1.17],[1,b-1.17],[.98,b-.79],[.86,b-.36],
    [.6,b],[.29,b+.14],[.29,b+.38],[.19,b+.38]]
   const g = new T.LatheGeometry(profile.map(([u,y])=>new T.Vector2(u*radius,y)),20)
   part(p,g,color,x,0,z)
   for(const d of [-1,1]){
    const y=d<0?b:a
    cyl(p,'gun',x,y-d*.42,z,radius*.423,.49,16)
    cyl(p,'nickel',x,y-d*.725,z,radius*.293,.332,16)
    cyl(p,'red',x,y+d*1.58,z,radius*1.039,.77,20)
    cyl(p,'gun',x,y+d*2.15,z,radius*1.087,.43,20)
    cyl(p,'nickel',x,y+d*2.16,z,radius*1.11,.127,20)
   }
   const y=a+(b-a)*(.54+offset)
   cyl(p,'gun',x,y,z,radius*1.041,.85,20)
   cyl(p,'ice',x,y,z,radius*1.057,.16,20)
   box(p,'black',x,y+2.13,z+radius,.42,2.24,.106,.04)
   for(let k=0;k<4;k++)box(p,k===3?'white':'ice',x,y+1.48+.421*k,z+radius+.065,.234,.214,.056)
  }
  cast(body,'gun',-.135,[[.09,-.439,.439,.54],[y0-.56,-.439,.439,.54],
   [y0+.91,-.439,.439,.013],[y1-.91,-.439,.439,.013],
   [y1+.56,-.439,.439,.54],[h-.09,-.439,.439,.54]])
  if(twins){
   for(const k of [-1,1]){
    cyl(body,k===1?'copper':'nickel',k*.213,h*.5,.64,.185,h-1.14,12)
   }
   for(const y of [1.18,y0+.6,(y0+y1)/2,y1-.6,h-1.54])
    box(body,'red',0,y,.51,.857,.56,.871,.094)
   grille(body,0,i===4?4:h-3, .932,.79,3.18,7)
  } else {
   bottle(body,0,.953,y0,y1,1.006,type===3?'red':i===4?'white':'nickel')
   for(const y of [y0-1.28,y1+1.28]){
    box(body,'iron',0,y,.73,.856,.935,1.14,.122)
    port(body,0,y,1.227,.394)
   }
   for(const [a,b] of [[.26,y0-1.78],[y1+1.78,h-.26]]){
    cyl(body,'copper',0,(a+b)*.5,.847,.253,b-a,16)
    cyl(body,'nickel',0,(a+b)*.5,.847,.297,.337,16)
   }
  }
  for(const p of [primary,secondary]){
   const s=sign(p), x=(w+.44)*.5, main=p===primary
   // Recessed armour at the mating edge clears the large centre bottle.
   const edge=twins?.47:1.145, span=w-edge, u=edge+span*.5
   cast(p,'gun',-.185,[[.102,edge,w-.054,.369],[h-.102,edge,w-.054,.369]])
   if(twins){
    const a=y0+(main?0:3.45), b=y1-(main?2.11:0)
    bottle(p,s*x,.659,a,b,Math.min(.683,(w-.52)*.41),main?'nickel':type===1?'red':'iron')
    for(const [lo,hi] of [[.18,a-.85],[b+.85,h-.18]]){
     cast(p,lo<1?'iron':'gun',.347,[[lo,.48,w-.067,.64],
      [lo+.51,.48,w-.067,.96],[hi-.5,.48,w-.067,.96],[hi,.48,w-.067,.64]])
     if(hi-lo>3.4)grille(p,x,(lo+hi)/2,.89,w-.79,hi-lo-1.6,6)
    }
    continue
   }
   const f=main?i===4?.39:.64:.442, y=h*(f+offset*.63)
   // Split heat sinks flank the necks, with a bent return riser and a
   // recessed bypass line on the other half of each service door.
   const lo=main?2.25:y+1.42, hi=main?y-.97:h-2.91
   cast(p,main?'iron':'red',.32,[[lo-.69,u-.21,u+.21,.69],
    [lo+.07,edge,w-.056,.936],[hi-.07,edge,w-.056,.936],[hi+.7,u-.21,u+.21,.65]])
   grille(p,u,(lo+hi)*.5,.832,span-.176,hi-lo-.63,main?12:9,main?'nickel':'gun')
   const a=main?hi+.96:1.12, b=main?h-1.26:lo-.86
   for(const d of [-1,1]){
    const x0=s*(u+d*span*.21)
    pipe(p,d===1?'nickel':'copper',[[x0,a,.307],[x0,a+.51,.84],
     [x0,a+2,.91],[x0,b-2,.91],[x0,b-.51,.84],[x0,b,.307]],.152)
   }
   for(const yy of [a+.71,b-.71,(a+b)*.5]){
    box(p,'iron',s*u,yy,.764,span-.11,.54,.84,.086)
    box(p,'black',s*u,yy,1.196,span*.62,.317,.084)
   }
   for(const [lo,hi] of [[.115,y0-1.12],[y1+1.12,h-.115]]){
    cast(p,main?'gun':'iron',-.162,[[lo,.464,1.172,.49],[hi,.464,1.172,.49]])
    box(p,'red',s*.791,(lo+hi)/2,.532,.415,(hi-lo)*.76,.16)
   }
  }
  return
 }

 // Swept accelerator shoes. Upper vanes taper towards the crown, while the
 // lower stators flare toward the emitter mouth. The bright throat remains
 // visible in the gaps between the solid conductive cheeks.
 const upper=i===6, tip=h-(upper?1.26:2.32), elbow=h*((upper?.56:.35)+offset)
 cast(body,'iron',-.134,[[.142,-.426,.426,.66],[elbow,-.426,.426,1.11],
  [h-.145,-.426,.426,.61]])
 for(const k of [-1,1]){
  cast(body,'nickel',.49,[[.36,k*.31-.082,k*.31+.082,.81],
   [elbow,k*.31-.082,k*.31+.082,1.25],[h-.34,k*.31-.082,k*.31+.082,.81]],.061)
 }
 cast(body,type===2?'red':'ice',.56,[[.55,-.164,.164,.711],
  [elbow,-.164,.164,1.18],[h-.55,-.164,.164,.72]],.045)
 for(const y of [.761,elbow,tip-.4]){
  box(body,'gun',0,y,.93,.878,.718,.787,.13)
  box(body,'white',0,y,1.301,.612,.247,.098)
 }
 for(const p of [primary,secondary]){
  const s=sign(p), main=p===primary, span=w-.44, centre=.44+span*.5
  const shift=main?0:2.6+offset*12
  const shape=upper?
   [[.37,.07,.98,.76],[2.55,.045,.98,1.35],[elbow-shift,.04,.86,1.42],
    [elbow+2.7-shift,.09,.66,1.19],[tip-2.2-shift,.38,.655,1.04],[tip-shift,.54,.61,.55]]:
   [[.37+shift,.09,.285,.51],[elbow-2.86+shift,.08,.58,1.198],
    [elbow+.46+shift,.065,.945,1.41],[tip-3.44,.065,.963,1.29],[tip,.34,.965,.84]]
  const point=(n,f)=>.44+span*(n[1]+f*(n[2]-n[1]))
  const shoe=(c,a,b,z,low,bv)=>cast(p,c,low,
   shape.map(n=>[n[0],point(n,a),point(n,b),n[3]+z]),bv)
  cast(p,'gun',-.196,[[.103,.449,w-.036,.304],[h-.103,.449,w-.036,.304]])
  shoe('black',0,1,-.107,.278,.131)
  shoe(main?type===3?'white':'red':'iron',.015,.53,0,.32,.155)
  shoe(main?'nickel':type===1?'red':'iron',.745,.995,-.052,.31,.126)
  shoe(main?'ice':'copper',.581,.695,-.064,.313,.032)
  shoe(main?'white':'gun',.138,.198,.025,.38,.022)
  const y=upper?elbow-3.05-shift:elbow+4.67+shift
  if(main) {
   const x=.44+span*(upper?.285:.302)
   for(let k=0;k<3;k++)beam(p,'gun',[s*(x-.267),y-k*.577,1.404],
    [s*(x+.267),y+.271-k*.577,1.404],.195,.087)
  }else{
   const y0=upper?tip-6.4-shift:elbow-4.1+shift
   grille(p,.44+span*.819,y0,.68,span*.264,4.58,8,'iron')
   cast(p,'gun',.236,[[y0-2.66,.44+span*.671,w-.06,.68],
    [y0+2.66,.44+span*.671,w-.06,.68]])
  }
  const x=.44+span*(upper?.832:.187)
  cyl(p,'copper',s*x,(h+1)*.5,.43,.143,h-1.69,12)
  for(const y of [1.24,h-1.07]){
   box(p,'iron',s*centre,y,.482,span-.15,.849,.7,.112)
   box(p,'black',s*centre,y,.84,span*.81,.471,.057)
   box(p,'nickel',s*centre,y,.89,span*.67,.193,.157)
  }
 }
}
