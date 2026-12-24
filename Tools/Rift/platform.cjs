// Circular machine court and three low cantilevered wings. +Z in the source is +X in Unreal.
module.exports=({T,s,root,deck,rig,part,box,cyl,group,beam,band,skin,round,pipe,hoop,vents,PI,tau})=>{
 let serial=0
 function jack(parent,x,z){
  const bracket=group(parent,'Jack socket',x,0,z)
  const id=serial++
  const piston=rig(group(bracket,'Slide',0,-.58,0),'Jack',id)
  const shoe=rig(group(bracket,'Shoe',0,0,0),'Shoe',id)
  box(bracket,'gun',0,-.658,0,1.41,.568,1.51,.213)
  box(bracket,'orange',0,-.901,0,1.231,.223,1.32,.156)
  cyl(bracket,'iron',0,-1.024,0,.566,.331,12)
  cyl(bracket,'black',0,-1.186,0,.478,.123,16)
  cyl(piston,'nickel',0,-.5,0,.331,1,24)
  for(let m of [-1,1]){
   cyl(piston,'gun',0,-.5,m*.368,.071,1,12)
   box(bracket,'iron',0,-.879,m*.618,.632,.335,.206,.071)
   for(let k of [-1,1])cyl(bracket,'black',k*.202,-.886,m*.733,.068,.065,6).rotation.x=PI*.5
  }
  for(let k of [-1,1])box(piston,'iron',.398*k,-.5,0,.164,1,.55,.064)
  box(shoe,'black',0,.047,0,1.82,.246,1.93,.269)
  box(shoe,'iron',0,.213,0,1.744,.208,1.83,.215)
  cyl(shoe,'gun',0,.416,0,.651,.376,12,.773)
  cyl(shoe,'orange',0,.526,0,.562,.102,12)
  cyl(shoe,'black',0,.603,0,.524,.081,24)
  cyl(shoe,'nickel',0,.664,0,.48,.071,24)
  for(let k of [-1,1]){
   box(shoe,'gun',k*.689,.375,0,.21,.26,.872,.059)
   box(shoe,'gold',k*.798,.38,0,.031,.098,.513)
   for(let m of [-1,1])beam(shoe,'iron',[k*.66,.285,m*.348],[k*.403,.558,m*.252],.112,.127)
  }
  for(let i of [-1,1])for(let k of [-1,1])cyl(shoe,'nickel',i*.579,.364,k*.625,.089,.109,6)
 }
 // Both tube courses terminate inside the same capped posts. The corner
 // spans share the first and last post with the adjacent straight run.
 const railR=15.88,step=tau/48
 function post(p,x,z,base=0){
  cyl(p,'iron',x,base+.617,z,.065,1.25,10)
  box(p,'black',x,base+.139,z,.219,.32,.219,.032)
  cyl(p,'orange',x,base+1.221,z,.082,.146,12)
 }
 function rails(p,x,z,X,Z,base=0,end=base){
  for(const y of [.65,1.22])beam(p,y>1?'orange':'nickel',[x,base+y,z],[X,end+y,Z],.058)
 }
 function stairs(p,k,x,z,length,drop){
  const first=z+.128,mid=first+length*.5,last=first+length
  post(p,k*x,first)
  post(p,k*x,mid,-drop*.5)
  post(p,k*x,last,-drop)
  rails(p,k*x,first,k*x,last,0,-drop)
 }
 const ring=group(deck,'Court')
 band(ring,'gun',-.58,16,6.22,1.16,112)
 band(ring,'iron',-.21,16.12,15.65,.394,112)
 band(ring,'orange',-.431,16.1,15.93,.074,112)
 band(ring,'black',-.89,16.068,15.76,.177,112)
 band(ring,'nickel',.022,15.81,15.57,.035,112)
 band(ring,'gold',.048,10.98,10.85,.043,112)
 band(ring,'trim',.051,6.44,6.29,.043,96)
 round(ring,48,(a,i)=>{
  for(let j of [0,1])skin(a,j?'iron':i%3?'iron':'gun',.001,.051,j?15.54:10.78,j?15.54:10.78,.128,j?4.451:4.24)
  for(let j of [6.87,10.34,11.59,15.14])cyl(a,'black',0,.055,j,.053,.032,6)
  box(a,i%4?'trim':'orange',0,.065,7.22,.49,.017,.112)
  if(i%16<=4||i%16>=12||i>=23&&i<=25)return
  jack(a,0,15.28)
  post(a,0,railR)
  // Four openings return via the concrete stay platforms, sharing these posts.
  if(i%16<11&&i!==22&&![5,10,37,42].includes(i))rails(a,0,railR,railR*Math.sin(step),railR*Math.cos(step))
  if(i%16===8){
   box(a,'gun',0,.79,15.37,2.61,1.58,1.012,.19)
   box(a,'trim',0,1.59,15.37,2.74,.22,1.21,.19)
   vents(a,0,.84,14.84,2.13,6,.154,PI)
   for(let k of [-1,1])cyl(a,'nickel',k*.944,2.06,15.37,.054,.779,10)
   box(a,'gun',0,2.54,15.37,2.32,.196,.202,.05)
   box(a,'ice',0,2.53,15.242,2.118,.108,.086)
  }
 })
 require('./stabilisers.cjs')({T,part,deck,jack,post,rails,rig,group,box,beam,band,cyl,pipe,PI})
 // Only the two lifting wings use the extended thrust deck.
 round(deck,3,(a,i)=>{
  if(i){
   require('./lift-wing.cjs')({T,a,part,group,box,cyl,jack,post,rails,railR,step,PI})
   return
  }
  box(a,'gun',0,-.617,19.47,18.6,1.103,13.99,1.25)
  box(a,'iron',0,-.137,19.47,18.65,.263,14.06,1.24)
  box(a,'black',0,-.044,20.94,18.29,.107,10.7,1.13)
  for(let k of [-1,1]){
   for(let z of [15.5,19.61,24.46]){
    let u=group(a,'Pad',k*8.85,0,z)
    box(u,'black',0,-.66,0,1.318,.946,2.339,.211)
    jack(u,0,0)
    box(u,'trim',k*.655,-.616,0,.128,.723,1.91,.053)
    for(let t of [-1,1])cyl(u,'black',k*.733,-.607,t*.736,.087,.077,6).rotation.z=PI/2
   }
   const side=k*9.101
   for(let n=0;n<7;n++)post(a,side,13.575+n*1.94)
   rails(a,k*railR*Math.sin(5*step),railR*Math.cos(5*step),side,13.575)
   rails(a,side,13.575,side,25.215)
   rails(a,side,25.215,k*7.961,26.27)
   post(a,k*7.961,26.27)
   stairs(a,k,2.19,26.51,9*.319,9*.186)
  }
  for(let j=0;j<10;j++){
   box(a,'gun',0,-.087-j*.186,26.638+j*.319,4.561,.179,.345)
   box(a,'gold',0,.008-j*.186,26.798+j*.319,4.51,.017,.036)
  }
 })
 require('./generator-bays.cjs')({deck,jack,box,beam,cyl,group,rails,post})
 // Common workshop yard across the ring from the operations cabin.
 const yard=group(deck,'Workshop yard',0,0,0,PI)
 box(yard,'gun',0,-.694,19.3,8.22,1.19,8.46,.75)
 box(yard,'iron',0,-.027,19.72,8.22,.154,7.48,.322)
 box(yard,'gun',0,-.709,29.19,36.97,1.386,12.36,1.07)
 box(yard,'iron',0,-.116,29.19,36.7,.244,12.18,.98)
 for(let z of [17.38,19.52,21.66])box(yard,'black',0,.067,z,7.677,.051,.128)
 for(let k of [-1,1]){
  for(let j=0;j<6;j++){
   const x=(j-2.5)*5.92,z=29.19+k*5.71
   box(yard,'iron',x,-.646,z,4.256,1.34,1.53,.242)
   for(let f of [-1,1]){
    jack(yard,x+f*1.351,z)
   }
  }
  // One continuous run from the 22/26 ring posts to the stair returns.
  const wrap=k===1?[[10.74,34.825],[10.318,35.246],[10.318,37.349],[9.862,37.805],
   [3.557,37.805],[3.101,37.349],[3.101,35.246],[2.68,34.825]]:[]
  const run=[[railR*Math.sin(2*step),railR*Math.cos(2*step)],[3.97,16.085],
   [3.97,23.507],[17.55,23.507],[18.06,24.017],[18.06,34.315],
   [17.55,34.825],...wrap,[2.456,34.825],[2.456,35.52]]
  for(let i=1;i<run.length;i++){
   const [x,z]=run[i-1],[X,Z]=run[i],n=Math.ceil(Math.hypot(X-x,Z-z)/2.27)
   for(let j=1;j<=n;j++)if(i<run.length-1||j<n)post(yard,k*(x+(X-x)*j/n),z+(Z-z)*j/n)
   rails(yard,k*x,z,k*X,Z)
  }
  stairs(yard,k,2.456,35.392,11*.337,11*.172)
  box(yard,'gold',3.57*k,.066,19.66,.146,.048,7.456)
 }
 for(let j=0;j<12;j++)box(yard,'iron',0,-.079-j*.172,35.52+j*.337,5.124,.176,.342)
 const balcony=group(yard,'Service balcony',6.709,0,36.51)
 box(balcony,'gun',0,-.489,0,7.68,.879,3.046,.546)
 box(balcony,'iron',0,-.066,.146,7.62,.157,2.751,.535)
 for(let j=-3;j<=3;j++){
  box(balcony,'gun',j*.944,.026,.084,.931,.042,2.379,.074)
  box(balcony,'trim',j*.944,.049,1.129,.676,.018,.057)
  beam(balcony,'iron',[j*.944,-1.174,-1.37],[j*.944,-.141,1.226],.192,.21)
  box(balcony,'orange',j*.944,-.379,1.512,.812,.094,.056)
 }
 for(const k of [-1,1])jack(balcony,k*2.734,.533)
 // Stair to court, with a shared service aisle facing all twelve stands.
 const walk=group(yard,'Workshop walk')
 const strip=(x,z,w,d,c='gold')=>box(walk,c,x,.071,z,w,.012,d)
 const slab=(x,z,w,d)=>box(walk,'gun',x,.035,z,w,.067,d)
 slab(0,29.385,3.4,11.85)
 for(const k of [-1,1]){
  slab(k*9.36,29.151,15.32,2.4)
  for(const t of [-1,1]){
   strip(k*1.626,29.151+t*3.414,.078,4.43)
   for(let j=0;j<3;j++){
    const x=k*(j+.5)*5.92
    strip(x,29.151+t*1.13,1.19,.083,'trim')
    for(const h of [-1,1])strip(x+h*.887,29.151+t*1.13,.21,.083)
   }
  }
  for(const z of [24.2,26.74,31.65,34.11])strip(1.43*k,z,.09,.34,'trim')
  // Cross-aisle end stops and return to the deck edges.
  strip(k*16.92,29.151,.083,2.27)
  for(const t of [-1,1]){
   strip(k*16.51,29.151+t*1.13,.77,.078)
   strip(k*11.84,29.151+t*1.13,3.83,.078)
   if(k<0||t<0)strip(k*5.92,29.151+t*1.13,3.83,.078)
  }
 }
 // The only directional markings identify the illuminated console spur.
 slab(5.92,31.626,2.4,2.55)
 for(const k of [-1,1]){
  strip(5.92+k*1.13,31.62,.078,2.52)
  for(const z of [30.657,31.759,32.651])strip(5.92+k*.93,z,.086,.29,'ice')
 }
 for(const [x,z,yaw] of [[4.15,29.151,PI/2],[5.92,31.12,0]]){
  const a=group(walk,'Direction',x,0,z,yaw)
  for(const k of [-1,1])for(let j=0;j<2;j++)box(a,'trim',k*.184,.072,j*.254,.439,.014,.073).rotation.y=k*.563
 }
 // The fixed elevator threshold and its guide shoes lie below the keys.
 const landing=group(yard,'Transfer sill',5.92,0,33.79)
 box(landing,'black',0,.035,0,2.622,.083,1.753,.119)
 box(landing,'gun',0,.069,0,2.519,.026,1.689,.098)
 for(const k of [-1,1]){
  box(landing,'iron',k*1.238,.092,-.804,.391,.094,.297,.059)
  for(let j=0;j<4;j++)box(landing,'orange',k*(.199+j*.244),.084,-.821,.116,.016,.059)
  for(const z of [-.55,.55]){
   const shoe=group(landing,'Guide shoe',k*1.589,0,z)
   box(shoe,'gun',0,.089,0,.317,.166,.669,.065)
   box(shoe,'trim',0,.188,0,.286,.063,.543,.049)
   for(const end of [-1,1])cyl(shoe,'black',0,.228,end*.189,.051,.044,6)
   box(shoe,'ice',0,.224,0,.079,.022,.167)
  }
 }
 for(let l=0;l<2;l++)for(let j=0;j<6;j++){
    const q=group(yard,'Dock',(j-2.5)*5.92,0,26.427+5.448*l)
    const id=l*6+j
    // The 1.98 m clearance sits flat within a recessed 2.7 m locator.
    const front=l?-1:1
    box(q,'gun',0,.036,0,2.70,.066,2.70,.16)
    box(q,'iron',0,.056,0,2.08,.028,2.08,.087)
    for(const k of [-1,1]){
     box(q,'nickel',k*1.158,.078,0,.078,.029,1.87)
     for(const m of [-1,1]){
      box(q,'black',k*1.146,.088,m*1.146,.33,.06,.33,.057)
      box(q,'orange',k*1.146,.125,m*1.146,.246,.037,.246,.034)
      cyl(q,'iron',k*1.146,.151,m*1.146,.068,.024,6)
     }
     box(q,'gold',k*.766,.075,0,.061,.01,1.69)
    }
    for(let n=0;n<=id;n++)box(q,'white',-.795+n*.145,.078,-front*1.17,.083,.023,.154)
    box(q,'black',0,.088,front*1.17,1.611,.043,.198)
    const lamp=rig(group(q,'Lamp'),'Bay',id)
    box(lamp,'ice',0,.114,front*1.17,1.34,.022,.108)
 }
 // Through-access operations cabin. The inside desk is offset from the back entrance.
 const cab=group(deck,'HUB',0,0,20.917)
 box(cab,'iron',0,.031,0,17.991,.071,10.59,.709)
 box(cab,'gun',0,.083,0,13.761,.071,8.096,.677)
 for(let x=-6;x<=6;x++)box(cab,'iron',x,.123,0,.972,.032,7.927)
 for(let k of [-1,1]){
  box(cab,'gun',k*6.749,2.419,0,.442,4.774,7.97,.182)
  box(cab,'white',k*6.979,2.293,0,.306,4.34,6.515,.115)
  for(let j of [-1,1]){
   let wall=group(cab,'Wall',k*4.187,0,j*3.968,j>0?0:PI)
   box(wall,'gun',0,.81,0,5.381,1.521,.589,.163)
   box(wall,'white',0,.826,.198,5.273,1.079,.266,.116)
   box(wall,'orange',0,1.365,.268,5.304,.157,.213)
   box(wall,'glass',0,2.647,0,5.304,2.104,.268)
   for(let x of [-2.55,-1.21,.05,1.29,2.51])box(wall,'iron',x,2.621,0,.113,2.358,.482)
   box(wall,'trim',0,4.043,0,5.395,.811,.674,.129)
   for(let x of [-2.49,2.49]){
    box(wall,'gun',x,2.14,0,.286,4.336,.733,.123)
    box(wall,'orange',x,1.832,.354,.093,1.881,.071)
   }
   vents(wall,1.233,.84,.351,1.685,5,.116)
  }
  for(let n=0;n<5;n++){
   const x=k*(7.44+.291*n)
   box(cab,'black',x,.092,0,.218,.065,6.059)
   for(let z of [-2,0,2])box(cab,'trim',x,.139,z,.227,.055,.098)
  }
  for(let x of [-1,1]){
   const shelving=group(cab,'Rack',k*6.186,0,x*1.822,-k*PI/2)
   box(shelving,'black',0,1.911,0,3.28,3.652,.785,.162)
   for(let m of [-1,0,1]){
    box(shelving,'gun',m*1.04,2.065,.451,.952,2.892,.175,.061)
    for(let n=0;n<14;n++){
     box(shelving,'iron',m*1.04,.848+n*.18,.556,.82,.126,.06)
     box(shelving,n%4?'ice':'signal',m*1.04+.285,.848+n*.18,.594,.096,.04,.021)
    }
   }
  }
  box(cab,'black',0,3.926,k*3.935,3.714,1.307,.573,.116)
  box(cab,'orange',0,3.316,k*3.943,3.572,.127,.746)
  for(let p of [-1,1]){
   box(cab,'gun',p*1.523,1.83,k*3.89,.331,3.57,.717,.127)
   box(cab,'ice',p*1.338,2.365,k*3.89,.059,1.388,.383)
  }
  const sign=group(cab,'Sign',0,3.984,k*4.25,k>0?0:PI)
  // Looking toward the front of a +Z panel, screen-right maps to local -X in UE.
  for(let x of [-1.073,-.605,-.243,.23,.616])box(sign,'ice',-x,0,0,.102,.676,.051)
  for(let [x,y] of [[-.84,0],[0,-.283],[.816,0],[.816,-.283],[.816,.283]])box(sign,'ice',-x,y,0,.457,.103,.051)
  for(let y of [-.146,.146])box(sign,'ice',-1.033,y,0,.103,.215,.051)
  for(let x of [-1,1]){
   const panel=group(sign,'Fascia',x*4.19,.015,.061)
   box(panel,'gun',0,0,0,4.638,.543,.157,.075)
   box(panel,'iron',0,0,.076,4.51,.426,.06,.024)
   box(panel,'orange',0,0,.121,3.473,.078,.048)
   for(let t of [-1,1])cyl(panel,'nickel',t*2.078,0,.118,.071,.068,6).rotation.x=PI/2
   const blower=group(panel,'Extractor',x*1.261,-3.192,.054)
   box(blower,'iron',0,0,0,1.506,.826,.217,.129)
   vents(blower,0,0,.124,1.276,5,.106)
   for(let t of [-1,1])box(panel,'iron',t*1.456,-1.224,-.071,.046,2.046,.266)
   box(sign,'iron',x*1.745,-1.726,.096,.204,2.68,.267,.075)
   for(let y of [-.556,-2.883])box(sign,'orange',x*1.745,y,.14,.294,.178,.312,.06)
  }
  for(let x of [-6.62,6.62]){
   box(sign,'gun',x,.631,.076,.328,.331,.374,.067)
   box(sign,'ice',x,.658,.289,.246,.092,.059)
   pipe(sign,'iron',[[x,.721,-.074],[x,1.312,-.382],[x,1.422,-1.452],[x,1.117,-2.023]],.055)
  }
 }
 box(cab,'gun',0,4.489,0,14.64,.336,8.942,.747)
 box(cab,'white',0,4.862,0,14.44,.553,8.812,.755)
 for(let k of [-1,1]){
  box(cab,'ice',k*2.915,4.312,0,.202,.101,6.41)
  box(cab,'iron',k*4.427,5.281,0,4.511,.414,6.791,.451)
  for(let z of [-1.533,1.533]){
   cyl(cab,'gun',k*4.427,5.553,z,1.369,.199,48)
   cyl(cab,'iron',k*4.427,5.683,z,.237,.16,16)
   round(group(cab,'Fan',k*4.427,5.653,z),14,q=>box(q,'iron',0,0,.77,.158,.093,1.074).rotation.x=.021)
  }
  for(let z of [-3.824,3.824]){
   cyl(cab,'black',k*6.31,5.199,z,.24,.529,16)
   cyl(cab,'signal',k*6.31,5.546,z,.172,.179,16)
  }
 }
 const mast=group(cab,'Relay',-1.03,5.14,.76)
 for(let k=0;k<3;k++){
  const h=4.69-1.37*k
  cyl(mast,'iron',k*.754,h*.5,0,.097,h,12)
  cyl(mast,'gun',k*.754,h*.2,0,.182,h*.4,12)
  cyl(mast,'signal',k*.754,h,0,.081,.129,10)
 }
 // Rear wall of the HUB console has an illuminated recessed equipment bay.
 const b=group(cab,'Console bay',-3.56,0,1.993,PI)
 box(b,'gun',0,1.674,0,3.683,3.084,.537,.173)
 box(b,'black',0,1.776,.193,3.201,2.469,.32,.146)
 for(let k of [-1,1]){
  box(b,'trim',k*1.589,1.616,.321,.494,2.88,.681,.131)
  box(b,'orange',k*1.55,1.619,.691,.101,2.474,.081)
  box(b,'ice',k*1.289,1.823,.394,.069,1.729,.102)
 }
 box(b,'ice',0,2.906,.362,2.357,.091,.111)
}

// Shared recorder trim stays attached to each desk during the lift.
module.exports.dress=({consolePod:q,panel,group,box,cyl,pipe,vents,PI})=>{
 box(q,'gun',0,.108,0,1.96,.205,1.212,.126)
 box(q,'black',0,1.326,.407,1.49,.033,.437,.04)
 box(q,'trim',0,1.268,.777,1.549,.081,.058,.023)
 box(q,'gun',0,1.048,.611,.663,.044,.062)
 for(const k of [-1,1]){
  const end=group(q,'Service door',k*.923,.675,0,k*PI/2)
  box(end,'iron',0,0,0,.879,.887,.068,.033)
  box(end,'black',0,0,.036,.756,.75,.047,.021)
  box(end,'trim',0,.119,.067,.692,.437,.04,.018)
  vents(end,0,-.224,.063,.538,4,.047)
  for(const t of [-1,1])for(const j of [-1,1])cyl(end,'nickel',t*.39,j*.386,.047,.034,.041,6).rotation.x=PI/2
  box(panel,'gun',k*.878,.073,-.042,.103,.826,.407,.045)
  box(panel,'orange',k*.877,.123,.164,.071,.509,.042)
  for(const y of [-.261,.432])cyl(panel,'nickel',k*.876,y,.175,.033,.036,6).rotation.x=PI/2
  cyl(q,'black',k*.78,1.373,-.21,.123,.277,20).rotation.z=PI/2
  cyl(q,'iron',k*.926,1.373,-.21,.094,.047,16).rotation.z=PI/2
  cyl(q,'nickel',k*.954,1.373,-.21,.053,.023,6).rotation.z=PI/2
  pipe(q,'black',[[k*.514,1.76,-.282],[k*.514,1.668,-.582],[k*.514,1.462,-.646],[k*.514,1.156,-.627],[k*.514,1.091,-.531]],.041)
  box(q,'gun',k*.514,1.102,-.56,.184,.189,.144,.048)
  box(q,'black',k*.589,.322,.577,.371,.089,.056,.026)
  for(let i=0;i<4;i++)box(q,i===3?'signal':'ice',k*(.473+.079*i),.324,.604,.049,.039,.014)
 }
 box(panel,'gun',0,.502,.136,1.826,.076,.273,.035)
 box(panel,'iron',0,.011,-.196,1.396,.803,.115,.052)
 const rear=group(panel,'Heat sink',0,.011,-.266,PI)
 vents(rear,0,0,0,.906,8,.071)
}
