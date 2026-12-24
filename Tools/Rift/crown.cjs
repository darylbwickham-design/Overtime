// Induction crown. Every carriage is exported in its own pin frame.
// The receiver carries all 16 travelling slides from V through VIII.
module.exports=({s,root,rig,group,box,cyl,beam,band,round,pipe,skin,vents,PI,tau})=>{
 const top=[34,96,159,256][s-5]
 round(root,16,(q,i)=>{
  for(let slide=0;slide<6;slide++){
   const r=rig(group(q,'Head dovetail',0,top,0),'Seat',10*i+slide)
   const width=.641+.043*slide
   box(r,slide===5?'iron':'gun',0,0,1.352,width,.199,2.704,.048)
   for(const k of [-1,1]){
    box(r,'nickel',k*width*.421,.094,1.352,.056,.063,2.67)
    box(r,'black',k*width*.43,.033,2.604,.108,.203,.113,.026)
   }
   box(r,slide===5?'orange':'trim',0,.111,1.332,.166,.034,2.5)
   if(!slide){
    box(r,'gun',0,.14,.94,.803,.14,1.669)
    box(r,'iron',0,.641,.014,.747,1.625,.718,.111)
    box(r,'gun',0,1.433,.019,.81,.299,.867,.088)
    for(const k of [-1,1])cyl(r,'nickel',k*.273,.75,.36,.058,1.204,12)
    box(r,'orange',0,1.41,.452,.674,.088,.054)

    cyl(r,'iron',0,0,.041,.174,.764,24).rotation.z=PI/2
    for(const k of [-1,1])cyl(r,'orange',k*.398,0,.041,.11,.066,12).rotation.z=PI/2
   }
   if(slide===5){
    box(r,'iron',0,-.448,2.66,.921,1.286,.564,.111)
    box(r,'orange',0,-.193,2.956,.885,.153,.093,.032)
    box(r,i%4?'trim':'ice',0,-.676,2.96,.19,.628,.114,.04)
   }
  }
  for(const side of [-1,1]){
   const panel=rig(group(q,'Folding collar',0,top,0),'Seat',10*i+(side<0?6:7))
   box(panel,'gun',0,-.55,0,2.644,1.217,.312,.074)
   box(panel,'iron',0,-.674,.148,2.519,.669,.119,.037)
   box(panel,'orange',0,-.187,.169,2.638,.151,.091)
   for(let x of [-.93,.93])cyl(panel,'nickel',x,-.691,.249,.091,.116,6).rotation.x=PI/2
   for(let n=-3;n<=3;n++)box(panel,'black',n*.194,-.698,.221,.098,.49,.029)
  }
 })
 if(s<7)return
 // Each jaw is raised from the central magazine as a straight pinned
 // cartridge. No change in part count or mesh size between VII and VIII.
 round(root,4,(q,i)=>{
  for(let j=0;j<3;j++){
   const index=i*3+j
   const L=[8.03,9.37,7.93][j]
   const pin=rig(group(q,'Focus pivot',0,top,0),'Knuckle',index)
   for(const [mat,r,w] of [['iron',1.57,3.68],['gun',1.326,3.87],['orange',1.135,4.01],['black',.919,4.144],['nickel',.577,4.188]])
    cyl(pin,mat,0,0,0,r,w,36).rotation.z=PI/2
   for(const k of [-1,1])for(let f=0;f<10;f++){
    const a=f*tau/10
    cyl(pin,'nickel',k*2.087,.766*Math.sin(a),.766*Math.cos(a),.076,.109,6).rotation.z=PI/2
   }
   if(j===0){
    const foot=rig(group(q,'Heel rail',0,top,0),'Gimbal',10*index+9)
    box(foot,'gun',0,-1.346,0,3.4,1.112,2.6,.298)
    box(foot,'orange',0,-1.838,0,3.638,.232,2.69,.081)
    for(const k of [-1,1]){
     box(foot,'iron',k*1.713,-.8,0,.296,1.8,2.11,.182)
     box(foot,'black',k*1.298,-1.945,0,.508,.215,2.605,.052)
    }
   }
   for(let m=0;m<3;m++){
    const unit=m?rig(group(q,'Telescopic cheek',0,top,0),'Gimbal',10*index+m):pin
    const w=3.43-m*.76,z=1.33-m*.295
    // Open channels surround the polished rails on the next carriage.
    for(const side of [-1,1]){
     box(unit,'iron',side*w*.47,L*.5,0,.247,L-.27,z*1.96,.094)
     box(unit,'black',0,L*.5,side*z,w,.168,L-.19,.035).rotation.x=PI/2
     cyl(unit,'nickel',side*w*.47,L*.5,-z*.89,.137,L-.63,16)
     box(unit,'white',side*w*.223,L*.5,z+.15,w*.38,L-1.42,.163,.062)
     box(unit,'gun',side*w*.238,L*.5,z+.247,.176,L*.48,.068,.02)
     box(unit,'ice',side*w*.238,L*.5,z+.281,.066,L*.376,.04)
     if(!m){
      cyl(unit,'copper',side*.765,L*.5,-1.456,.312,L-2.011,24)
      for(let l=0;l<14;l++)cyl(unit,'gun',side*.765,1.201+(L-2.402)*l/13,-1.456,.343,.073,16)
     }
    }
    // Pin the side plates to two saddles across each rail.
    for(const k of [-1,1]){
     const a=L*.5+k*(L*.5-1.429),offset=1.94+.381*m
     const z1=1.36-.144*m
     box(unit,'iron',0,a,z1,offset*2,.27,.27,.054)
     for(const side of [-1,1]){
      box(unit,'gun',side*offset,a,z1,.405,.362,.431,.054)
      box(unit,'gun',side*.624,a,(z1+z)*.5,.31,.279,z1-z+.24,.044)
      if(m)beam(unit,'iron',[side*w*.4,a+.65*k,z*.89],[side*offset,a,z1],.125)
     }
    }
    if(m===2&&j===2){
     box(unit,'gun',0,L-.591,0,1.804,1.083,1.369,.189)
     box(unit,'ice',0,L-.332,-.728,1.401,.422,.126,.04)
    }
   }
   // Two independent armour leaves on each side. Offsets and rotations
   // are inherited from the parent knuckle, including the firing recoil.
   for(const side of [-1,1])for(let n=0;n<3;n++){
    const flap=rig(group(q,'Trailing vane',0,top,0),'Gimbal',10*index+(n===2?(side>0?8:7):3+n+(side>0?2:0)))
    // Hinge carried on the slide itself. Ties span the narrowing rails.
    for(const y of [-1,1]){
     const a=y*(L*.5-1.429)
     cyl(flap,'nickel',0,a,0,.258,.115,16)
    }
    const width=n===2?2.275:2.612
    box(flap,'gun',side*width*.5,0,0,width,L-1.421,.227,.082)
    box(flap,'white',side*width*.493,0,.156,width*.916,L-1.752,.17,.082)
    box(flap,'iron',side*width*.78,0,.251,.409,L*.61,.103,.033)
    box(flap,n?'orange':'ice',side*width*.78,0,.308,.132,L*.498,.039)
    cyl(flap,'iron',0,0,0,.153,L-1.119,16)
    for(const k of [-1,1]){
     cyl(flap,'orange',0,k*(L*.5-.946),0,.181,.273,12)
     for(const x of [.316,2.176])cyl(flap,'gun',x*side,k*(L*.5-1.222),.263,.092,.072,6).rotation.x=PI/2
    }
   }
  }
 },PI/4)
}
