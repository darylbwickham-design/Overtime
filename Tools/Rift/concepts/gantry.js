// Service crane. Local +X points along the boom, the clevis axes are +Z.
// The plinth and nested columns stay on deck throughout the entire build.
function gantry({T,root,group,part,box,cyl,hoop,beam,pipe,PI,ramp,lerp}){
 const base=group(root,'Crane foundation',-12,.05,6,.46)
 const L=5.7,K=3.85,tau=PI*2
 function axle(p,c,x,y,z,r,w,n=16){
  const q=cyl(p,c,x,y,z,r,w,n)
  q.rotation.x=PI*.5
  return q
 }
 function pivot(p,x,y,r,d,c='orange'){
  axle(p,'gun',x,y,0,r,d)
  for(const s of [-1,1]){
   axle(p,'nickel',x,y,s*(d/2+.035*r),r*.873,r*.166)
   axle(p,c,x,y,s*(d/2+.156*r),r*.706,r*.14)
   axle(p,'black',x,y,s*(d/2+.225*r),r*.421,r*.11)
   axle(p,'silver',x,y,s*(d/2+.309*r),r*.274,r*.129,6)
  }
 }
 function plate(p,c,z,d,points){
  const shape=new T.Shape(points.map(v=>new T.Vector2(...v)))
  const edge=Math.min(.026,d*.16)
  const g=new T.ExtrudeGeometry(shape,{depth:d-edge*2,bevelSize:edge,
   bevelThickness:edge,bevelSegments:1,curveSegments:1})
  part(p,g,c,0,0,z+edge-d*.5)
 }
 function race(p,n,r,y,a){
  for(let k=0;k<n;k++){
   const x=r*Math.cos(tau*k/n),z=r*Math.sin(tau*k/n)
   cyl(p,'black',x,y,z,a*1.47,.041,12)
   cyl(p,'nickel',x,y+.034,z,a,.066,6)
  }
 }
 function grille(p,x,y,z,w,h,count){
  box(p,'black',x,y,z,w,h,.082)
  for(let k=0;k<count;k++)
   box(p,'iron',x,y+h*((k+.5)/count-.5),z+.061,w*.935,.47*h/count,.105).rotation.x=-.36
 }
 box(base,'black',0,.099,0,3.29,.223,3.29,.341)
 box(base,'iron',0,.242,0,3.19,.209,3.19,.366)
 for(const s of [-1,1])for(const d of [-1,1]){
  cyl(base,'gun',s*1.159,.379,d*1.159,.234,.121,12)
  cyl(base,'nickel',s*1.159,.469,d*1.159,.16,.127,6)
  beam(base,'gun',[s*1.084,.374,d*1.084],[s*.661,1.12,d*.661],.232,.231)
 }
 cyl(base,'gun',0,.538,0,1.384,.42,24,.861)
 cyl(base,'orange',0,.791,0,1.231,.124,24)
 race(base,18,1.113,.871,.068)
 const posts=[base]
 for(let k=0;k<4;k++){
  const R=1.009-.159*k, d=R*2, h=4.073
  const p=k?group(posts[k-1],'Telescopic mast '+k):base
  if(k)posts.push(p)
  box(p,k%2?'iron':'gun',0,.814+h/2,0,d,h,d,.187)
  for(const s of [-1,1]){
   for(const t of [-1,1]){
    box(p,'nickel',s*(R-.136),2.917,t*(R-.025),.113,3.465,.139,.034)
   }
   box(p,'black',0,2.831,s*(R+.012),R*.877,3.389,.061)
   box(p,k===0?'orange':'trim',0,2.83,s*(R+.056),R*.42,3.136,.054)
   box(p,'black',s*(R+.017),2.847,0,.076,3.439,R*.81)
   cyl(p,'nickel',s*(R+.058),2.871,0,.064,3.448,10)
  }
  box(p,'black',0,4.702,0,d+.184,.333,d+.184,.139)
  box(p,'iron',0,4.823,0,d+.151,.197,d+.151,.113)
  box(p,'orange',0,4.663,0,d+.213,.081,d+.213,.109)
 }
 // A fixed access ladder, back rail and power cabinet live on the plinth.
 for(const s of [-1,1]){
  cyl(base,'orange',s*.377,2.831,1.273,.049,3.579,12)
  for(const t of [1.267,2.902,4.334])
   box(base,'iron',s*.377,t,1.116,.104,.117,.338)
 }
 for(let i=0;i<10;i++)beam(base,'nickel',[-.376,1.262+i*.344,1.273],[.376,1.262+i*.344,1.273],.043)
 box(base,'trim',-.987,1.818,0,.732,1.961,1.241,.139)
 grille(base,-.997,1.823,.629,.494,1.473,9)

 const head=group(posts[3],'Slewing bearing',0,5.23,0)
 const deck=group(head,'Turret')
 for(const [p,c,y,r,d] of [[head,'black',-.245,.861,.197],[head,'nickel',-.095,.928,.118],
   [deck,'orange',.037,.986,.139],[deck,'gun',.189,1.172,.227]]){
  cyl(p,c,0,y,0,r,d,28)
 }
 race(deck,16,1.027,.301,.063)
 const body=group(deck,'Shoulder pin frame',0,1.946,0)
 box(body,'gun',-.542,-1.477,.159,3.858,.336,2.899,.167)
 box(body,'iron',-.529,-1.264,.121,3.744,.169,2.769,.103)
 // Counterweight slabs and the engine coolant grille.
 for(let k=0;k<4;k++){
  box(body,k===3?'orange':'iron',-1.816,-1.022+k*.297,-.205,1.298,.264,2.031,.167)
 }
 for(const s of [-1,1])box(body,'black',-1.808+s*.403,-.564,.852,.123,1.174,.122)
 grille(body,-1.814,-.577,.857,.572,.937,6)
 for(const s of [-1,1]){
  plate(body,'orange',s*.464,.223,[[-1.154,-1.19],[.964,-1.19],[.468,.178],
   [.211,.362],[-.317,.361],[-.792,-.031]])
  plate(body,'gun',s*.594,.089,[[-.809,-1.096],[.68,-1.096],[.31,-.436],[-.454,-.285]])
  box(body,'iron',.894,-1.169,s*.754,.513,.416,.355,.063)
  box(body,'trim',-.553,-.415,s*.713,.437,.783,.344,.077)
 }
 // Operator's cabin shares the slew table but is clear of the luffing ram.
 const cab=group(body,'Glazed control cab',.127,-1.258,1.327)
 box(cab,'trim',0,.188,0,1.694,.511,1.154,.107)
 box(cab,'black',0,.862,0,1.618,1.121,1.083,.094)
 box(cab,'glass',.036,.913,0,1.551,1.037,1.119,.065)
 for(const s of [-1,1]){
  box(cab,'iron',s*.747,.912,.537,.073,1.023,.104)
  box(cab,'gun',.8,.945,.506*s,.085,.994,.068)
  box(cab,'nickel',s*.253,.256,.597,.197,.063,.061)
 }
 box(cab,'gun',-.241,.862,.558,.071,1.063,.072)
 box(cab,'orange',0,1.511,0,1.814,.192,1.362,.091)
 box(cab,'black',0,1.654,0,1.273,.134,.871,.053)
 cyl(cab,'gun',-.618,1.717,.419,.138,.185,10)
 cyl(cab,'signal',-.618,1.874,.419,.107,.155,12)
 for(const s of [-1,1])box(cab,'ice',.911,1.476,s*.426,.043,.091,.271)
 box(cab,'iron',0,-.139,.085,1.846,.154,1.463,.104)
 for(const y of [.19,.432])beam(cab,'nickel',[-.862,y,.734],[-.862,y,-.621],.034)
 pivot(body,0,0,.437,1.335)

 const upper=group(body,'Luffing arm')
 const fore=group(upper,'Fold-back jib',L,0,0)
 plate(upper,'gun',0,.648,[[0,-.36],[1.974,-.387],[L-.254,-.245],[L,.108],
  [L-.217,.402],[1.312,.58],[.36,.484],[0,.33]])
 for(const s of [-1,1]){
  const z=.337*s
  plate(upper,'orange',z,.134,[[.348,-.301],[1.647,-.34],[4.522,-.229],[5.359,.041],
   [5.246,.329],[1.036,.506],[.46,.391]])
  plate(upper,'gun',s*.421,.061,[[.79,-.143],[3.986,-.113],[4.781,.147],[1.224,.327]])
  beam(upper,'nickel',[1.222,.199,s*.458],[4.214,.089,s*.458],.057,.049)
  for(let j=0;j<3;j++)
   beam(upper,'white',[1.426+j*.233,-.108,s*.46],[1.555+j*.233,.182,s*.46],.091,.034)
  plate(upper,'iron',s*.381,.205,[[L-.893,-.155],[L-.431,-.342],[L+.194,-.316],
   [L+.297,.183],[L-.077,.433],[L-.813,.339]])
  pipe(upper,'black',[[.238,.297,s*.219],[.617,.646,s*.239],[2.564,.692,s*.237],
   [5.137,.515,s*.231],[L,.123,s*.236]],.059)
 }
 pivot(upper,L,0,.357,1.148)
 plate(fore,'iron',0,.514,[[0,-.219],[K-.17,-.146],[K+.062,.121],
  [K-.249,.254],[1.332,.374],[.329,.287],[0,.207]])
 for(const s of [-1,1]){
  plate(fore,'orange',s*.272,.083,[[.472,-.189],[K-.253,-.093],[K-.246,.157],
   [1.327,.303],[.438,.203]])
  box(fore,'gun',2.586,.057,s*.321,1.602,.193,.062,.021)
  box(fore,'trim',2.775,.055,s*.357,.946,.069,.026)
 }

 // Fixed barrel and fixed rod lengths. Moving rod eyes follow the real
 // crank pins, with the overlap absorbed inside each hydraulic sleeve.
 const rams=[]
 function hydraulic(parent,pivotX,atX,atY,toX,toY,width,barrel,rod,r){
  pivot(parent,atX,atY,r*1.145,2*width+.214,'iron')
  const frame=group(parent,'Cylinder centre line',atX,atY,0)
  const eye=group(frame,'Piston head')
  for(const s of [-1,1]){
   const z=s*width
   beam(frame,'black',[.021,0,z],[barrel,0,z],r)
   beam(frame,'orange',[.148,0,z],[barrel-.158,0,z],r*1.027)
   for(const x of [.207,barrel-.119])
    beam(frame,'iron',[x-.066,0,z],[x+.066,0,z],r*1.16)
   beam(eye,'silver',[-rod,0,z],[-.024,0,z],r*.608)
   axle(eye,'gun',0,0,z,r*1.279,.243)
   axle(eye,'nickel',0,0,z+s*.135,r*.68,.078,8)
  }
  pivot(eye,0,0,r*.907,2*width+.025,'iron')
  rams.push(theta=>{
   const dx=pivotX+toX*Math.cos(theta)-toY*Math.sin(theta)-atX
   const dy=toX*Math.sin(theta)+toY*Math.cos(theta)-atY
   frame.rotation.z=Math.atan2(dy,dx)
   eye.position.x=Math.hypot(dx,dy)
  })
 }
 hydraulic(body,0,.878,-1.122,2.712,-.283,.771,2.115,1.937,.144)
 hydraulic(upper,L,L-2.473,.265,.682,.139,.564,1.671,1.613,.111)

 // Twin falls are reeled from the jib drum through the twin end sheaves.
 const winch=group(fore,'Cable drum',1.319,.568,0)
 axle(winch,'gun',0,0,0,.234,.794)
 for(let k=-4;k<=4;k++)axle(winch,'nickel',0,0,k*.069,.251,.047)
 for(const s of [-1,1]){
  axle(winch,'orange',0,0,s*.371,.318,.072)
  axle(winch,'black',0,0,s*.429,.187,.079)
  box(fore,'iron',1.317,.395,s*.428,.323,.528,.126,.041)
  beam(fore,'nickel',[1.344,.815,s*.183],[K+.056,.264,s*.183],.023)
 }
 box(winch,'trim',0,0,.478,.066,.296,.046)
 const level=group(fore,'Gravity head',K,0,0)
 const tackle=group(level,'Suspended tackle')
 const falls=[]
 for(const s of [-1,1]){
  axle(level,'black',0,0,s*.186,.267,.138)
  axle(level,'nickel',0,0,s*.277,.247,.049)
  axle(level,'orange',0,0,s*.311,.167,.059)
  axle(level,'silver',0,0,s*.352,.079,.042,6)
  falls.push(cyl(level,'nickel',.251,-.5,s*.18,.024,1,8))
  axle(tackle,'gun',0,0,s*.18,.164,.101)
  axle(tackle,'orange',0,0,s*.241,.121,.062)
  axle(tackle,'nickel',0,0,s*.281,.056,.049,6)
 }
 box(tackle,'black',0,-.13,0,.434,.249,.536,.047)
 cyl(tackle,'iron',0,-.324,0,.167,.243,12)
 cyl(tackle,'orange',0,-.48,0,.264,.124,12)
 pipe(tackle,'nickel',[[0,-.521,0],[0,-.72,0],[-.17,-.946,0],[-.047,-1.099,0],
  [.197,-1.078,0],[.269,-.917,0],[.263,-.827,0]],.065)
 beam(tackle,'black',[.064,-.726,0],[.242,-.902,0],.028)

 // A single deterministic sequence drives extension, slew, both luffs
 // and the reeved line. The final manoeuvre nests the crane for launch.
 // Columns: phase, lift, heading, boom angle, knuckle angle, hook drop.
 const keys=[
  [0,0,2.01,.385,-2.774,1.311],
  [.147,0,1.719,.572,-2.633,1.216],
  [.433,0,.909,.794,-1.883,1.56],
  [.72,0,.472,.616,-.903,2.221],
  [.911,0,.531,.502,-.857,2.738],
  [1,0,.531,.502,-.857,2.738],
  [1.338,.394,.877,.853,-1.216,1.624],
  [1.714,.793,.302,.717,-.888,2.546],
  [2,.793,.339,.658,-.85,2.782],
  [2.319,1.738,.549,.941,-1.196,1.728],
  [2.671,2.493,.731,.817,-.851,2.09],
  [3,2.493,.797,.853,-.861,2.552],
  [3.319,4.887,.625,1.089,-1.161,1.528],
  [3.761,6.462,.923,1.091,-.822,1.805],
  [4,6.462,1.012,1.128,-.874,2.218],
  [4.291,7.561,1.448,1.169,-1.124,1.723],
  [4.673,9.836,1.197,1.259,-.676,1.846],
  [5,9.836,1.425,1.133,-.763,2.276],
  [5.209,9.371,1.735,1.207,-1.176,1.165],
  [5.466,6.36,1.975,.984,-2.346,1.15],
  [5.833,1.402,2.01,.468,-2.774,1.26],
  [6,0,2.01,.385,-2.774,1.311]
 ]
 function update(phase){
  let i=1
  while(i<keys.length-1&&keys[i][0]<phase)i++
  const a=keys[i-1],b=keys[i],f=ramp(phase,a[0],b[0])
  const lift=lerp(a[1],b[1],f),A=lerp(a[3],b[3],f),B=lerp(a[4],b[4],f)
  const length=lerp(a[5],b[5],f)
  for(let j=1;j<=3;j++)posts[j].position.y=.223+Math.min(3.279,Math.max(0,lift-(3-j)*3.279))
  deck.rotation.y=lerp(a[2],b[2],f)-.46
  upper.rotation.z=A
  fore.rotation.z=B
  rams[0](A)
  rams[1](B)
  level.rotation.z=-A-B
  winch.rotation.z=-length/.251
  for(const fall of falls){
   fall.scale.y=length
   fall.position.y=-length*.5
  }
  tackle.position.set(.251,-length,0)
 }
 update(0)
 return update
}
