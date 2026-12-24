// Alternative receiver hardware. Keep the original runners, arms and iris.
// The main silhouette comes from the fixed gaps between the shield tracks.
module.exports=function receiver({variant,kind,id,body,T,part,box,cyl,beam,pipe,group,PI}) {
 const vault=variant===0, tidal=variant===1
 const enamel=['white','teal','red'][variant]
 const live=vault?'signal':'ice'
 const hand=[1,-1,-1,1,-1,1,1,-1]

 function facet(p,c,points,back,front){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  const g=new T.ExtrudeGeometry(shape,{depth:front-back,bevelEnabled:false,curveSegments:1})
  return part(p,g,c,0,0,back)
 }
 function radial(p,c,x,y,z,r,d,n=12){
  const m=cyl(p,c,x,y,z,r,d,n)
  m.rotation.x=PI*.5
  return m
 }
 function coupling(p,x,y,z,r){
  radial(p,'gun',x,y,z,r,.109)
  radial(p,'nickel',x,y,z+.069,r*.84,.058)
  radial(p,enamel,x,y,z+.113,r*.66,.054)
  radial(p,'black',x,y,z+.14,r*.43,.036)
  radial(p,live,x,y,z+.161,r*.24,.022)
 }

 if(kind==='Breech'){
  // Leave the first bay open for the reflector and both of its jaws.
  // Alternate handedness to fit each of the narrow and wide drum curtains.
  for(let j=1;j<8;j++){
   const s=j%2?1:-1
   const q=group(body,'Receiver bank',0,0,0,j*PI/4)
   const short=(j+variant)%3===0
   const a=short?1.26:.94, b=short?3.14:3.06, H=b-a, y=(a+b)*.5
   box(q,'gun',s*.051,y,1.956,.516,H,.37,.068)
   for(const t of [a+.055,b-.055]){
    box(q,'iron',s*.058,t,2.14,.541,.189,.601,.06)
    box(q,enamel,s*.055,t,2.43,.46,.098,.082)
   }
   if(vault){
    // The copper winding is exposed below a heavy clipped fuse cover.
    const lid=short?.54:.83
    box(q,'black',s*.049,y,2.331,.47,H-.21,.49,.083)
    for(let k=0;k<6;k++){
     const y0=a+.23+(H-lid-.52)*k/5
     box(q,k===4?'gold':'copper',s*.053,y0,2.425,.56,.109,.492,.083)
    }
    box(q,'white',s*.055,b-lid*.5-.1,2.416,.577,lid,.672,.091)
    box(q,'iron',s*.055,b-lid*.5-.1,2.761,.423,lid-.091,.072,.03)
    coupling(q,s*.055,b-lid*.5-.062,2.79,.168)
    box(q,'gun',s*.315,a+(H-lid)*.5,2.655,.11,H-lid-.105,.162,.023)
    box(q,'signal',s*.315,a+(H-lid)*.5,2.742,.051,H-lid-.243,.029)
   }else if(tidal){
    // Spun aluminium accumulator and bent suction line on one side.
    const R=short?.221:.254, x=-.017*s
    const section=[[.073,a+.109],[.143,a+.16],[R*.89,a+.26],[R,a+.414],
     [R,b-.45],[R*.92,b-.32],[.156,b-.205],[.076,b-.137]]
    const g=new T.LatheGeometry(section.map(v=>new T.Vector2(...v)),20)
    part(q,g,short?'nickel':'teal',x,0,2.365)
    for(const k of [-1,1]){
     const t=y+k*(H*.5-.489)
     cyl(q,'gun',x,t,2.365,R+.029,.124,20)
     cyl(q,'white',x,t,2.365,R+.038,.055,20)
    }
    pipe(q,'copper',[[s*.061,a+.069,2.224],[s*.288,a+.149,2.413],
     [s*.32,a+.511,2.53],[s*.32,b-.451,2.533],[s*.291,b-.206,2.394],
     [s*.063,b-.119,2.281]],.056)
    coupling(q,x,y+.07,2.365+R,.155)
   }else{
    // Raked red bus guards taper to a common light channel. The darker
    // upper edge is a machined return with a recessed diagonal conductor.
    const blade=(color,xy,z,t)=>facet(q,color,xy.map(([x,f])=>[x*s,a+H*f]),z,t)
    blade('iron',[[-.2,.09],[.25,.04],[.32,.12],[.319,.76],
     [.035,.962],[-.18,.79]],2.067,2.475)
    blade('gun',[[-.144,.088],[.193,.081],[.267,.187],[.264,.732],
     [.059,.897],[-.118,.737]],2.463,2.571)
    blade('red',[[-.192,.078],[.114,.078],[.114,.32],[-.011,.441],
     [-.011,.708],[.094,.883],[.037,.956],[-.193,.757]],2.469,2.757)
    blade('ice',[[.191,.168],[.251,.217],[.251,.327],[.112,.477],
     [.112,.698],[.049,.759],[.049,.461],[.191,.294]],2.552,2.608)
    for(let k=0;k<3;k++)
     beam(q,'white',[-s*.153,a+.24+.126*k,2.758],[s*.066,a+.324+.126*k,2.758],.051,.034)
   }
  }
  return
 }

 if(kind==='Shield'){
  // The three shingled runners slide over one another. Keep the two inner
  // skins within their radial tracks. The last runner carries the hardware.
  const lane=id<8?id:Math.floor((id-8)/3)
  const w=lane%2?.282:.48
  const side=hand[lane]
  function arc(c,r0,r1,lo,hi,start,end){
   const g=new T.LatheGeometry([[r0,lo],[r1,lo],[r1,hi],[r0,hi],[r0,lo]]
    .map(v=>new T.Vector2(...v)),10,w*start,w*(end-start))
   part(body,g,c,0,0,0)
  }
  if(id<8){
   // Short dividing lip below the telescoping stack.
   arc('gun',1.854,2.048,.83,1.375,-.431,.431)
   arc(enamel,2.035,2.098,.886,1.318,-.395,.395)
   if(vault){
    for(let k=0;k<3;k++)
     arc(k===1?'copper':'iron',2.094,2.138,.955+.105*k,1.014+.105*k,-.331,.33)
   }else if(tidal){
    if(lane!==3&&lane!==4)coupling(body,side*.073,1.093,2.111,.169)
   }else{
    for(let k=-1;k<=1;k++)beam(body,'black',
     [k*.112-.051*side,.929,2.095],[k*.112+.051*side,1.257,2.095],.057,.048)
   }
   return
  }
  const row=(id-8)%3, r=1.918+row*.081
  arc(tidal?'teal':'gun',r-.009,r+.008,.053,.651,-.35,.35)
  if(vault){
   for(let k=0;k<4;k++)
    arc(k===0?'gold':'copper',r+.006,r+.013,.102+.135*k,.182+.135*k,-.34,.34)
  }else{
   const x=.144*side
   arc(tidal?'white':'red',r+.006,r+.013,.074,.624,x-.167,x+.167)
   arc('ice',r+.006,r+.013,.082,.624,-x-.033,-x+.033)
  }
  if(row!==2 || lane===0 || lane===7 || lane===3 || lane===4)return
  if(vault){
   box(body,'white',0,.363,2.204,w*1.37,.527,.264,.069)
   coupling(body,side*.052,.375,2.35,.173)
  }else if(tidal){
   radial(body,'teal',0,.358,2.192,w*.81,.231,24)
   coupling(body,0,.358,2.305,w*.645)
  }else{
   const u=w*.71
   facet(body,'red',[[-u,.078],[.36*u,.078],[u,.263],[u,.631],[-.17*u,.631],
    [-u,.446]],2.082,2.363)
   beam(body,'gun',[-u*.59,.171,2.354],[u*.59,.537,2.354],.117,.096)
   beam(body,'ice',[-u*.59,.171,2.406],[u*.59,.537,2.406],.047,.021)
  }
  return
 }

 if(kind!=='Spine'||id<1200||id>=2000)return
 const n=id%10, track=Math.floor(id/10)-120, row=Math.floor(track/8), lane=track%8
 const rows=[0,0,3,4,6,10][n], pitch=[0,0,.5,.625,5.5/6,1.75][n]
 const w=[0,0,.543,.71,.948,1.26][n]-.023*row, H=pitch-.13
 const s=hand[(lane+n)%8]
 // Only 72 mm between adjacent runner planes when folded. The original
 // fasteners stand 53 mm proud. Inlays stay within that same envelope.
 const tile=(color,xy,a,b)=>facet(body,color,xy.map(([x,y])=>[x*w*s,y*H]),a,b)
 const style=(lane+2*n)%5
 tile(vault?'iron':tidal?'teal':'gun',[[-.333,-.393],[-.228,-.491],[.332,-.491],
  [.332,.384],[.211,.491],[-.333,.491]],.038,.043)
 if(vault){
  const cut=(row+lane)%3===0
  tile('white',[[-.31,-.376],[-.226,-.471],[cut?.053:.164,-.471],
   [.172,-.236],[.172,.462],[-.31,.462]],.042,.046)
  for(let k=0;k<3;k++){
   box(body,k===1?'gold':'copper',s*w*.241,H*(k-1)*.26,.046,w*.124,H*.216,.007)
  }
  if(cut){
   box(body,'gun',-s*w*.087,H*.014,.047,w*.305,H*.657,.007)
   for(let k=-2;k<=2;k++)
    box(body,k===-2?'signal':'nickel',-s*w*.087,H*k*.117,.051,w*.248,H*.06,.004)
  }
 }else if(tidal){
  // Continuous coolant line winds across the full stack of runners.
  const ribbon=(c,offset,half,a,b)=>{
   const curve=[]
   for(let k=0;k<7;k++){
    const x=.128*Math.sin((row+k/6)*2*PI/rows+style*PI*.5)+offset
    curve.push([x,k*.155-.465])
   }
   tile(c,[...curve.map(([x,y])=>[x-half,y]),...curve.reverse().map(([x,y])=>[x+half,y])],a,b)
  }
  ribbon('gun',0,.151,.042,.046)
  ribbon('copper',-.083,.035,.045,.049)
  ribbon('ice',.036,.04,.045,.05)
 }else{
  const f=(row+style)%4<2?1:-1
  tile('red',[[-.308,-.38],[-.222,-.465],[.24,-.465],[.24,-.283],
   [-.019,-.055],[-.019,.392],[-.162,.46],[-.307,.46]].map(([x,y])=>[x,y*f]),.042,.047)
  tile('ice',[[.049,.45],[.049,-.014],[.296,-.248],[.296,-.143],
   [.12,.024],[.12,.45]].map(([x,y])=>[x,y*f]),.042,.05)
  if(row%3===1)for(let k=0;k<3;k++)
   box(body,'white',-s*w*.163,f*H*(k*.101+.078),.049,w*.205,H*.05,.004)
 }
}
