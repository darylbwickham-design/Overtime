// Four cast-in thrust arms. Coordinates are metres, +Z points away from the shaft.
// These are part of the landing deck in the hologram and in every built state.
// Nothing slides over the ground when a new cylinder comes into service.
const lanes=[40,-40,80,-80],radius=39
module.exports=({T,part,deck,jack,post,rails,rig,group,box,beam,band,cyl,pipe,PI})=>{
 function nut(p,x,y,z,r){
  cyl(p,'black',x,y+.04*r,z,.27*r,.083*r,12)
  cyl(p,'nickel',x,y+.12*r,z,.173*r,.108*r,6)
  cyl(p,'iron',x,y+.192*r,z,.093*r,.051*r,12)
 }
 function slab(p,c,points,bottom,top,b=.03){
  const shape=new T.Shape()
  points.forEach(([x,z],i)=>shape[i?'lineTo':'moveTo'](x,-z))
  shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:top-bottom-2*b,bevelSegments:1,bevelThickness:b,bevelSize:b})
  g.rotateX(-PI/2).translate(0,bottom+b,0)
  part(p,g,c,0,0,0)
 }
 // Poured beam with a flared connection to the rim. Each pair of tie
 // brackets bears on separate, independently ground-traced levellers.
 for(const [lane,deg] of lanes.entries()){
  const yaw=deg*PI/180, wing=group(deck,'Thrust foundation',0,0,0,yaw)
  const contour=d=>[[-1.183+d,15.65],[1.183-d,15.65],[3.43-d,21.9],[3.43-d,32.89],
    [4.243-d,35.3],[4.243-d,40.25],[-4.243+d,40.25],[-4.243+d,35.3],[-3.43+d,32.89],[-3.43+d,21.9]]
  slab(wing,'gun',contour(.08),-1.288,-.898,.061)
  slab(wing,'concrete',contour(0),-.938,-.176,.059)
  slab(wing,'gun',contour(.05),-.192,-.046)
  slab(wing,'iron',contour(.114),-.061,.009,.013)
  for(const k of [-1,1]){
   for(const z of [22.58,28.26,33.94])jack(wing,k*2.514,z)
   // A continuous paired guard course returns to the actual rim post.
   const a0=(Math.round(deg/7.5-.5)+(k>0?1:0))*PI/24-yaw
   const route=[[Math.sin(a0)*15.88,Math.cos(a0)*15.88],[1.726*k,17.88],[2.43*k,19.853],
     [3.156*k,21.948],[3.156*k,24],[3.156*k,26.052],[3.156*k,28.104],[3.156*k,30.156],
     [3.156*k,32.208],[2.79*k,34.262],[.932*k,34.262]]
   for(let j=1;j<route.length;j++){
    post(wing,...route[j])
    rails(wing,...route[j-1],...route[j])
   }
   for(const [a,b] of [[[1.123,16.042],[3.324,22.045]],[[3.324,22.045],[3.324,32.89]],[[3.324,32.89],[4.112,35.32]]]){
    beam(wing,'gun',[k*a[0],-.124,a[1]],[k*b[0],-.124,b[1]],.214,.218)
    beam(wing,'orange',[k*(a[0]+.082),-.125,a[1]],[k*(b[0]+.082),-.125,b[1]],.095,.086)
   }
   box(wing,'gold',k*.961,.014,25.03,.067,.015,18.185)
   for(let i=0;i<5;i++){
    const z=22.941+i*2.218
    box(wing,'gun',k*2.058,.032,z,1.749,.056,2.104,.146)
    box(wing,'iron',k*2.043,.066,z,1.514,.022,1.92,.115)
    box(wing,'black',k*2.055,.083,z,1.121,.028,.221,.039)
    box(wing,i%2?'trim':'signal',k*2.055,.099,z,.843,.009,.087)
    for(const end of [-1,1]){
     cyl(wing,'gun',k*2.51,.084,z+.664*end,.071,.031,6)
     cyl(wing,'iron',k*3.488,-.624,z+.399*end,.114,.03,12).rotation.z=PI/2
     cyl(wing,'black',k*3.51,-.624,z+.399*end,.064,.022,8).rotation.z=PI/2
    }
    box(wing,'gun',k*3.46,-.59,z+.993,.184,.991,.311,.054)
    box(wing,'trim',k*3.556,-.538,z+.993,.038,.403,.09)
   }
   for(let j=0;j<10;j++)box(wing,'black',k*.484,.012,16.92+j*1.794,.805,.009,.041)
   // Two protected umbilicals rise through the cable grate at the plinth.
   for(const x of [2.14,2.474])pipe(wing,'gun',[[k*x,.039,33.152],[k*x,.284,33.887],
    [k*x,1.634,34.882],[k*x,1.744,35.521]],.121)
   box(wing,'iron',k*2.31,.104,33.191,.946,.183,.619,.082)
  }
  rails(wing,-.932,34.262,.932,34.262)
  // The thrust block covers the *whole* saddle, with a chamfered poured lip,
  // bolted corner wraps, keyed arrises and bands at each formwork joint.
  const casting=group(wing,'Thrust block',0,0,radius)
  box(casting,'gun',0,-.17,0,8.794,.434,8.793,1.024)
  box(casting,'concrete',0,.986,0,8.648,2.154,8.632,.99)
  box(casting,'gun',0,2.064,0,8.503,.118,8.487,.925)
  box(casting,'concrete',0,2.157,0,8.388,.119,8.372,.862)
  for(let i=0;i<4;i++){
   const face=group(casting,'Shutter joint',0,0,0,i*PI/2)
   for(let j=-2;j<=2;j++){
    for(const y of [.48,1.57]){
     cyl(face,'iron',j*1.345,y,4.373,.093,.026,12).rotation.x=PI/2
     cyl(face,'gun',j*1.345,y,4.389,.044,.021,6).rotation.x=PI/2
    }
   }
   box(face,'iron',0,1.009,4.366,6.682,.051,.047)
   box(face,'gun',0,1.004,4.407,1.631,.443,.117,.081)
   box(face,'orange',0,1.039,4.476,1.344,.129,.029)
   box(face,'black',0,1.872,4.373,6.728,.187,.116)
   box(face,'orange',0,1.881,4.438,6.458,.079,.034)
   const edge=group(face,'Corner key',2.918,2.22,2.918,PI/4)
   box(edge,'gun',0,.023,0,1.73,.107,1.25,.192)
   box(edge,'iron',0,.093,0,1.596,.106,1.144,.161)
   for(const k of [-1,1])nut(edge,k*.412,.138,0,.87)
   box(edge,'gun',0,.223,0,.242,.233,1.413,.038)
   box(edge,'signal',0,.344,0,.146,.044,.941)
  }
  for(const [c,y,r,h] of [['gun',2.239,3.48,.087],['orange',2.312,3.359,.074],
    ['iron',2.389,3.232,.137],['gun',2.515,2.41,.19]])cyl(casting,c,0,y,0,r,h,48)
  for(let i=0;i<16;i++){
   const lug=group(casting,'Bearing cage',0,0,0,i*PI/8)
   nut(lug,0,2.449,2.967,.873)
   beam(lug,'gun',[0,2.456,2.775],[0,2.766,1.72],.172,.226)
  }
  // A blind socket conceals variable ground clearance below the saddle.
  const pad=rig(group(wing,'Sole plate',0,0,radius),'Toe',lane)
  box(pad,'gun',0,.078,0,8.736,.168,8.736,.92)
  box(pad,'concrete',0,.211,0,8.563,.152,8.557,.92)
  const pile=rig(group(wing,'Cast pier',0,1.57,radius),'Pile',lane)
  box(pile,'concrete',0,-.5,0,8.377,1,8.36,.92)
  for(let i=0;i<4;i++){
   const corner=group(pile,'Corner protection',0,0,0,i*PI/2)
   for(const k of [-1,1])box(corner,'iron',k*3.112,-.5,4.198,.176,1,.09)
  }
  const saddle=rig(group(wing,'Thrust saddle',0,3.15,radius),'Saddle',lane)
  cyl(saddle,'gun',0,-.399,0,2.183,.776,32)
  cyl(saddle,'iron',0,-.199,0,2.276,.196,32)
  cyl(saddle,'orange',0,-.088,0,2.272,.062,32)
  // Both trunnions share an axle. The throat is open around the swinging
  // barrel, with room for the gland covers through the entire 59? rotation.
  cyl(saddle,'nickel',0,1.7,0,.488,4.818,32).rotation.z=PI/2
  for(const k of [-1,1]){
   box(saddle,'iron',k*1.918,.769,0,.65,2.976,3.625,.271)
   box(saddle,'gun',k*2.265,.444,0,.135,1.665,3.072,.045)
   for(const m of [-1,1])beam(saddle,'gun',[k*1.88,1.638,m*.788],[k*1.88,-.317,m*2.203],.416,.31)
   for(const [x,r,w,c] of [[1.905,1.141,.771,'gun'],[2.32,.999,.168,'orange'],
     [2.427,.847,.103,'iron'],[2.515,.488,.154,'gun'],[2.61,.263,.07,'nickel']]){
    cyl(saddle,c,k*x,1.7,0,r,w,32).rotation.z=PI/2
   }
   for(let n=0;n<10;n++)cyl(saddle,'nickel',k*2.508,1.7+.687*Math.sin(n*PI/5),.687*Math.cos(n*PI/5),.082,.098,6).rotation.z=PI/2
  }
  for(let i=0;i<10;i++){
   const a=rig(group(wing,'Hydraulic stay',0,4.85,radius),'Stay',lane*10+i)
   const r=1.308-.097*i,end=7.96+.091*i
   // Hollow drawn tubes. The nested sleeve has 32 mm clear inside its
   // parent bore. Each exposed end has a gland, wiper and stroke index.
   const first=i?1.167:.282
   band(a,i?'nickel':'gun',(first+end)/2,r,r-.035,end-first,32)
   band(a,'iron',end-.215,r+.019,r-.032,.413,32)
   band(a,'orange',end-.105,r+.031,r-.032,.077,32)
   band(a,'black',end-.019,r+.018,r-.033,.062,32)
   if(!i){
    cyl(a,'gun',0,0,0,1.169,3.137,40).rotation.z=PI/2
    for(const k of [-1,1]){
     cyl(a,'iron',k*1.398,0,0,1.214,.161,32).rotation.z=PI/2
     const trim=group(a,'Ram fairing',0,0,0,k*PI/2)
     box(trim,'gun',0,4.285,1.276,.964,6.223,.157,.079)
     box(trim,'trim',0,4.285,1.371,.864,5.991,.079,.053)
     box(trim,'orange',0,2.319,1.416,.624,1.812,.026)
     for(let n=0;n<8;n++)box(trim,'black',0,6.87-n*.153,1.418,.553,.082,.031)
    }
    for(const y of [1.156,3.671,7.492])band(a,'iron',y,1.445,1.302,.144,32)
   }else{
    for(const k of [-1,1])box(a,'gun',k*r,(first+end)*.5,0,.019,end-first,.053)
   }
   if(i===9){
    cyl(a,'iron',0,8.918,0,.416,.682,24)
    const eye=group(a,'Bored rod end',0,9.5,0)
    eye.rotation.z=PI/2
    band(eye,'gun',0,.498,.226,1.044,32)
    for(const k of [-1,1]){
     band(eye,'orange',k*.506,.409,.215,.053,32)
     band(eye,'nickel',k*.541,.286,.204,.058,24)
    }
   }
  }
 }
}

// The upper clevis folds against the first field jacket. Two opposed pins
// pass through the machined eye only after all nine strokes have finished.
module.exports.hangers=({mast,rig,group,box,cyl,beam,band,PI})=>{
 for(const [lane,deg] of lanes.entries()){
  const frame=group(mast,'Anchor station',0,61.188,0,deg*PI/180)
  const heel=rig(group(frame,'Bearing pedestal',0,0,12.35),'Hanger',4+lane)
  box(heel,'gun',0,0,-.951,1.61,1.101,1.376,.189)
  box(heel,'iron',0,.211,-1.377,1.75,1.205,.604,.112)
  cyl(heel,'nickel',0,0,0,.167,1.861,24).rotation.z=PI/2
  box(heel,'orange',0,.423,-.442,.639,.201,.643,.059)
  box(heel,'iron',0,0,-.183,.937,.679,.66,.113)
  const jaw=rig(group(frame,'Stay clevis',0,0,14.2),'Hanger',lane)
  for(const k of [-1,1]){
   box(jaw,'gun',k*.741,0,-.935,.278,.735,1.922,.074)
   box(jaw,'trim',k*.863,0,-.939,.095,.493,1.521,.046)
   box(jaw,'orange',k*.911,.071,-1.039,.033,.102,.956)
   cyl(jaw,'iron',k*.742,0,-1.85,.475,.402,24).rotation.z=PI/2
   cyl(jaw,'orange',k*.954,0,-1.85,.31,.087,20).rotation.z=PI/2
   const race=group(jaw,'Eye bearing',k*.759,0,0)
   race.rotation.z=PI/2
   band(race,'iron',0,.558,.207,.306,32)
   band(race,'orange',-k*.174,.49,.204,.087,32)
   for(let n=0;n<8;n++)cyl(jaw,'gun',k*.984,.371*Math.sin(n*PI/4),.371*Math.cos(n*PI/4),.047,.059,6).rotation.z=PI/2
   const lock=rig(group(frame,'Lock pin',0,0,14.2),'Hanger',(k>0?12:8)+lane)
   cyl(lock,'nickel',k*.468,0,0,.181,.926,24).rotation.z=PI/2
   cyl(lock,'gun',k*.963,0,0,.306,.15,24).rotation.z=PI/2
   cyl(lock,'orange',k*1.059,0,0,.216,.052,16).rotation.z=PI/2
  }
 }
}

