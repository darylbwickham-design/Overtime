// Service runs, fasteners, split armour and moving latch assemblies. Metres.
module.exports=({T,s,root,rig,part,box,cyl,ball,group,beam,band,skin,round,pipe,hoop,vents,height,PI,tau})=>{
 function bolt(q,x,y,z,r=.04){
  cyl(q,'black',x,y,z,r*1.46,.024,12).rotation.x=PI/2
  cyl(q,'nickel',x,y,z+.021,r,.039,6).rotation.x=PI/2
 }
 function loop(q,x,y,z,w,h,t,c='nickel'){
  pipe(q,c,[[x-w/2,y,z],[x-w/2,y,z+h*.8],[x-w*.36,y,z+h],[x+w*.36,y,z+h],[x+w/2,y,z+h*.8],[x+w/2,y,z]],t)
 }
 // A continuous caisson beneath the launch court. No physical collision.
 const well=rig(group(root,'Bored foundation'),'Well')
 // The landing datum remains unchanged. Cast a continuous diaphragm down
 // to the buried launch tube and carry both thrust beds into the ground.
 // Everything here belongs to Well, which has no placement collision.
 band(well,'concrete',-9.58,15.66,14.88,17.18,112)
 band(well,'gun',-18.14,15.82,8.79,.54,112)
 for(const y of [-1.41,-4.7,-9.25,-13.8,-17.94]){
  band(well,'iron',y,15.89,15.48,.26,112)
  band(well,'black',y-.185,15.79,15.47,.13,112)
 }
 round(well,24,a=>{
  box(a,'concrete',0,-9.47,15.652,1.037,16.95,.604,.147)
  box(a,'gun',0,-1.498,15.716,1.278,.77,.633,.114)
 })
 for(const side of [-1,1]){
  const caisson=group(well,'Wing diaphragm',0,0,0,side*tau/3)
  for(const k of [-1,1]){
   box(caisson,'concrete',k*8.697,-9.68,28.3,.667,16.4,27.4,.125)
   box(caisson,'concrete',0,-9.68,28.3+k*13.42,17.88,16.4,.64,.161)
   for(let j=0;j<5;j++){
    const r=17.86+j*5.66
    box(caisson,'concrete',k*9.032,-9.65,r,1.18,16.52,1.63,.212)
    box(caisson,'iron',k*9.125,-1.89,r,1.21,.81,1.83,.148)
    box(caisson,'orange',k*9.735,-1.79,r,.035,.134,1.118)
   }
   for(const y of [-2.61,-6.12,-10.4,-14.67]){
    box(caisson,'gun',k*9.015,y,28.3,.41,.334,27.778,.093)
    box(caisson,'gun',0,y,28.3+k*13.73,18.214,.334,.4,.093)
   }
  }
  box(caisson,'gun',0,-17.94,28.3,19.15,.88,28.5,.731)
  box(caisson,'black',0,-17.451,28.3,16.69,.11,26.334,.342)
 }
 // Return walls tie the operations wing and workshop yard into the collar.
 for(const [w,d,z] of [[17.26,11.83,19.96],[7.49,9.82,-19.74],[35.26,11.22,-29.23]]){
  box(well,'concrete',0,-4.39,z,w,6.73,d,.79)
  for(const y of [-1.48,-3.91,-7.47])box(well,'gun',0,y,z,w+.27,.364,d+.21,.787)
 }
 band(well,'gun',-9.7,9.35,8.74,18.1,72)
 for(let y of [-1.32,-2.52,-5.89,-9.74,-13.6,-17.58]){
  band(well,'iron',y,9.76,9.19,.554)
  band(well,'orange',y+.167,9.8,9.51,.086)
 }
 round(well,24,(p,i)=>{
  box(p,'iron',0,-9.815,9.366,.406,16.93,.28,.062)
  for(let y of [-1.51,-3.03,-6.47,-10.3,-14.18]){
   box(p,'black',0,y,9.435,.743,.274,.368,.048)
   bolt(p,0,y,9.627,.079)
  }
  if(i%3===0)cyl(p,'nickel',.605,-9.644,9.511,.118,17.404)
 })
 // Two concentric shutter banks retract to different stops. Keep their
 // bearings inside the pedestrian ring even on the widest launch stage.
 band(well,'black',.135,9.28,5.89,.226,80)
 band(well,'gun',.126,10.344,10.204,.245,80)
 for(const R of [6.19,7.88,9.16,10.31])band(well,'trim',.265,R,R-.08,.061,80)
 round(root,16,(p,i)=>{
  for(let n=0;n<2;n++){
   const q=rig(group(p,'Apron slide'),'Apron',i+16*n)
   const r=6.26+1.55*n,y=.282+n*.159
   for(const k of [-1,1])box(q,'black',k*.572,y*.5,r+.77,.245,y+.025,1.192,.053)
   skin(q,'gun',y,y+.132,r+1.51,r+1.51,.383,1.515)
   skin(q,i%4===0?'trim':'iron',y+.131,y+.159,r+1.422,r+1.422,.359,1.336)
   box(q,'black',0,y+.176,r+.815,1.376,.042,.593,.031)
   for(const k of [-1,1]){
    box(q,'orange',k*.891,y+.181,r+.716,.109,.061,1.16)
    cyl(q,'nickel',k*.563,y+.208,r+.825,.083,.075,6)
   }
   box(q,'ice',0,y+.207,r+.816,.412,.038,.088)
   for(let j of [-1,1])box(q,'trim',j*1.121,y+.189,r+.75,.081,.038,.937)
  }
 },PI/16)
 // Every stage has an indexing turret and eight separate tension shoes.
 const r=1.86
 const h=5
 round(root,8,(a,i)=>{
  const q=rig(group(a,'Dog',0,.665,5.165),'Dog',i)
  cyl(q,'black',0,-.338,0,.303,.274,12)
  cyl(q,'nickel',0,-.253,0,.326,.073,12)
  box(q,'gun',0,-.106,0,.778,.263,.919,.116)
  cyl(q,'iron',0,-.014,0,.185,1.183,16).rotation.z=PI/2
  for(const k of [-1,1])cyl(q,'orange',k*.608,-.014,0,.123,.063,8).rotation.z=PI/2
  box(q,'black',0,.162,.031,1.069,.33,1.272,.166)
  box(q,'iron',0,.327,0,.93,.27,1.17,.156)
  box(q,'trim',0,.513,.22,.836,.169,.58,.086)
  for(let j of [-1,1]){
   cyl(q,'gun',j*.322,.512,-.09,.104,.88,12).rotation.x=PI/2
   cyl(q,'orange',j*.322,.512,-.527,.093,.32,12).rotation.x=PI/2
   bolt(q,j*.255,.266,.62)
  }
  loop(q,0,.421,.584,.36,.099,.029,'orange')
 },PI/8)
 if(!s)return
 {
  // Concave flanks of the outer crown and the servo tracks. Hinged from the rim.
  round(root,12,(a,i)=>{
   const p=rig(group(a,'Collar',0,h-.911,r*.932),'Clasp',i)
   for(let j of [-1,1]){
    box(p,'iron',j*.153,.021,.13,.106,.51,.151,.028)
    bolt(p,j*.154,.146,.228,.034)
    bolt(p,j*.154,-.129,.228,.034)
   }
   box(p,'orange',0,.011,.218,.232,.341,.109,.023)
   box(p,'gun',0,.035,.275,.131,.071,.029)
   cyl(p,'nickel',0,.229,.157,.071,.47,14).rotation.z=PI/2
   const r1=r*.928
   let cap=rig(group(a,'Scales',0,h-.768,0),'Petal',i)
   skin(cap,'white',0,.47,r1,r*.777,.499,.147)
   skin(cap,'iron',.47,.524,r*.781,r*.754,.51,.125)
   for(let x of [-1,1]){
    cyl(cap,'iron',x*r*.122,.542,r*.71,.044,.041,8)
    box(cap,'gun',x*r*.132,.28,r*.863,.036,.37,.031).rotation.x=-Math.atan(.31*r)
   }
   box(cap,'gun',0,.107,r1-.008,.34,.119,.112,.041)
   box(cap,i%3?'nickel':'ice',0,.109,r1+.061,.243,.047,.019)
  },PI/12)
  // Flex lines return down the back. Their saddles face the access stairs.
  for(let k of [-1,1]){
   let loom=rig(group(root,'Umbilical',0,0,0,k*2.76),'Feed',k+1)
   for(let j=-1;j<=1;j++){
    let x=j*.164
    pipe(loom,j===0?'nickel':'black',[[x,1.14,r*.9],[x,1.14,r+.53],[x,1.43,r+.82],[x,2.01,r+.88],[x,h*.64,r+.766],[x,h-1.02,r+.51],[x,h-.935,r*.919]],.078)
   }
   for(let y of [1.69,h*.64]){
    box(loom,'iron',0,y,r+.782,.611,.156,.29,.042)
    bolt(loom,0,y,r+.933)
   }
  }
  round(root,8,(q,i)=>{
   const plate=rig(group(q,'Heel',0,.69,r+.049),'Heel',i)
   box(plate,'gun',0,.4,.04,.76,.82,.412,.115)
   box(plate,'trim',0,.391,.206,.65,.61,.251,.076)
   for(let k of [-1,1])bolt(plate,k*.222,.312,.34)
   box(plate,'orange',0,.639,.355,.341,.069,.064)
   {
    pipe(plate,'black',[[0,.43,.3],[0,.58,.681],[0,.441,1.13],[0,.088,1.41],[0,-.25,1.54]],.077)
   }
  },PI/8)
 }
 if(s>=5){
  // Radial tread plates stay on the six sliding rails. The inner sixteen
  // are travelling shutter shoes, carrying the optical lid across the loader.
  const top=[34,96,159,256][s-5]
  round(root,16,(a,i)=>{
   const plate=rig(group(a,'Optical carrier',0,top,0),'Seat',200+10*i+8)
   skin(plate,'gun',-.134,0,3.434,3.434,.387,1.964)
   skin(plate,'iron',-.009,.026,3.296,3.296,.373,1.666)
   skin(plate,'orange',.024,.048,1.795,1.795,.389,.142)
   box(plate,'black',0,.045,2.56,.465,.046,1.116,.057)
   box(plate,i%4?'trim':'ice',0,.076,2.577,.119,.029,.718)
   for(const k of [-1,1]){
    box(plate,'nickel',k*.365,.032,2.681,.061,.052,1.194)
    cyl(plate,'black',k*.366,.062,3.09,.07,.04,8)
   }
   box(plate,'iron',0,-.193,3.273,.698,.172,.301,.044)
   for(let j=0;j<6;j++){
    const panel=rig(group(a,'Rail armour',0,top,0),'Seat',200+10*i+j)
    for(const k of [-1,1])box(panel,'iron',k*.455,0,1.304,.214,.138,2.611,.047)
    box(panel,'gun',0,.081,1.304,1.135,.101,2.64,.075)
    box(panel,(i+j)%3?'iron':'trim',0,.137,1.255,.911,.034,2.18,.042)
    box(panel,'black',0,.156,1.228,.314,.026,1.848,.029)
    box(panel,j===5?'orange':'ice',0,.175,1.734,.113,.029,.627)
    for(const k of [-1,1])cyl(panel,'black',k*.369,.161,.346,.064,.031,6)
    if(j>=2)for(const k of [-1,1]){
     const tab=rig(group(a,'Slide return',0,top,0),'Seat',(k<0?400:600)+i*10+j)
     box(tab,'iron',0,0,1.36,1.052,.064,2.655,.041)
     box(tab,'black',0,.037,1.36,.829,.031,2.347,.035)
     for(let n=0;n<6;n++)box(tab,'gun',0,.064,.638+n*.27,.658,.029,.142)
     box(tab,'orange',0,.063,2.266,.668,.04,.076)
    }
   }
  })
 }
 if(s>=6){
  require('./barrel.cjs')({mast:root,rig,group,box,cyl,beam,round,count:[2,4,7][s-6],PI,service:true})
  require('./abutment.cjs')({root,rig,group,box,cyl,beam,round,skin,vents,PI})
 }
}
