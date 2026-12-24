// Crown additions in the pin frames of crown.cjs. The four jaws use the
// original hinge, stroke and recoil transforms without extra animation tracks.
module.exports=function emitter({variant,kind,id,body,T,part,box,cyl,pipe,PI}) {
 const pin=kind==='Knuckle', tool=pin?0:id%10
 const link=(pin?id:Math.floor(id/10))%3
 const length=[8.03,9.37,7.93][link]
 const paint=['orange','teal','red'][variant]
 const light=variant===0?'signal':'ice'

 // The heel shoe stays level as the jaw opens.
 if(tool===9){
  box(body,paint,0,-1.301,1.327,3.193,.665,.195,.09)
  box(body,'black',0,-1.301,1.438,2.173,.371,.098)
  box(body,light,0,-1.301,1.504,1.532,.149,.061)
  return
 }

 if(pin){
  // Outboard seals over the two trunnions. Leave the fasteners visible
  // in the annular recess between the seal and the axle cap.
  for(const s of [-1,1]){
   for(const [c,x,rad,d] of [[paint,2.011,1.138,.027],['black',2.066,.934,.027],
    ['iron',2.107,.595,.054],[light,2.148,.414,.031],['gun',2.168,.235,.024]])
    cyl(body,c,s*x,0,0,rad,d,variant===1?24:8).rotation.z=PI/2
  }
 }

 // The cheeks telescope into the preceding slide. Bank 2 is outermost
 // when parked, so only it and the fixed knuckles get deep projecting hoods.
 // The other cheeks and vanes keep the stock height of the raised trim.
 const vane=tool>=3, side=(tool===5||tool===6||tool===8)?1:-1
 const bank=vane?(tool>=7?1:tool%2===0?2:0):tool
 const deep=pin||(vane&&bank===2)
 const span=vane?(bank===1?2.275:2.612):3.43-.76*tool
 const cx=vane?side*span*.431:0, cy=vane?0:length*.5
 const dx=vane?side*span*.319:span*.449
 const dy=length*.5-(vane?1.02:1.675)
 const base=vane?.222:1.33-.295*tool+.213
 const depth=pin?.681:deep?.419:vane?.098:.081
 const x=u=>cx+u*dx, y=v=>cy+v*dy, z=d=>base+d*depth

 function plate(c,outline,back,front){
  const shape=new T.Shape()
  for(const [k,[u,v]] of outline.entries()){
   if(k===0)shape.moveTo(x(u),y(v))
   else shape.lineTo(x(u),y(v))
  }
  shape.closePath()
  const bevel=deep&&front-back>.228?Math.min(.039,(front-back)*depth*.18):0
  const g=new T.ExtrudeGeometry(shape,{depth:(front-back)*depth-2*bevel,
   bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1})
  part(body,g,c,0,0,z(back)+bevel)
 }
 function port(u,v,diameter){
  const rad=Math.min(Math.abs(dx),dy)*diameter*.5
  for(const [c,a,b,k] of [['black',.55,.68,1],['nickel',.68,.77,.829],
   [paint,.77,.885,.68],[light,.885,1,.361]]){
   cyl(body,c,x(u),y(v),z((a+b)/2),k*rad,(b-a)*depth,variant===1?16:8).rotation.x=PI/2
  }
 }

 if(variant===0) {
  // Vault. Faceted plates and a stack of transverse copper bus bars held
  // between two wide orange castings. The centre link carries the breaker.
  const shoe=[[-1,-.77],[-.66,-.997],[.67,-.997],[1,-.77],[1,.73],[.59,.968],[-.61,.968],[-1,.73]]
  plate('gun',shoe,0,.32)
  const top=[[-.97,.32],[-.63,.142],[.97,.142],[.97,.684],[.55,.949],[-.54,.949],[-.97,.677]]
  plate(paint,top,.26,.706)
  plate(link===1?'iron':'trim',top.map(([u,v])=>[-u,-v]),.26,.706)
  const slat=[[-.87,-.051],[.843,-.051],[.843,.051],[-.87,.051]]
  for(let n=-1;n<=1;n++)plate(n?'copper':'signal',
   slat.map(([u,v])=>[u,v+n*.127+.083*u]),.32,.833)
  if(link===1&&!vane)port(0,-.554,.856)
  else {
   for(const a of [-1,1]){
    plate('gun',slat.map(([u,v])=>[.648*u,v*2.65+a*.598]),.7,.845)
    plate(a>0?'white':'signal',slat.map(([u,v])=>[.44*u,v+a*.598]),.845,.936)
   }
  }
  return
 }
 if(variant===1) {
  // Tidal. A teardrop manifold and a swept ceramic return. The internal
  // slides carry the same circuit in shallow relief to clear the next rail.
  function shell(scale) {
   const profile=[]
   for(let n=0;n<20;n++){
    const t=2*PI*n/20, v=Math.cos(t)
    profile.push([Math.sin(t)*scale*(.936-.212*v)+.123*v,v*.978])
   }
   return profile
  }
  plate('gun',shell(1.018),0,.251)
  plate('teal',shell(.921),.251,.608)
  const line=(u,v)=>u+.24*Math.sin(PI*v)
  function stream(c,offset,b,start,end,low,high){
   const points=[]
   for(const side of [-1,1])for(let k=0;k<=8;k++){
    const v=start+(end-start)*(side<0?k:8-k)/8
    points.push([line(offset+side*b,v),v])
   }
   plate(c,points,low,high)
  }
  stream('white',-.152,.317,-.801,.616,.599,.766)
  stream('lens',-.152,.155,-.776,.568,.766,.841)
  stream('ice',-.152,.074,-.747,.548,.841,.868)
  if(deep){
   const radius=pin?.151:.097
   const points=[]
   for(let k=0;k<9;k++){
    const v=-.67+.143*k
    points.push([x(line(.513,v)),y(v),z(k===0||k===8?.49:.751)])
   }
   pipe(body,'copper',points,radius)
  }else stream('copper',.494,.116,-.713,.47,.609,.797)
  port(.111,.576,.901)
  return
 }

 // Vector. Two scarlet swept fins rising around a narrow luminous throat.
 const outline=[[-.982,-.972],[0,-.628],[.982,-.972],[.827,.272],[.042,.997],[-.793,.347]]
 plate('gun',outline,0,.261)
 for(const a of [-1,1]){
  const wing=[[.13,-.584],[.94,-.925],[.782,.286],[.128,.863]]
  plate(a<0&&bank===1?'iron':'red',wing.map(([u,v])=>[a*u,v]),.26,.737)
  for(const v of [-.36,-.106]) {
   const slash=[[.287,v],[.71,v-.217],[.705,v-.095],[.287,v+.117]]
   plate(v<-.2?'black':'white',slash.map(([u,w])=>[a*u,w]),.738,.851)
  }
 }
 plate('ice',[[-.069,-.56],[.069,-.56],[.029,.818],[-.017,.818]],.25,.95)
 if(link===2 && tool===2){
  // The firing end of the third slide is visible from the open bore.
  box(body,'red',0,length-.339,-.698,1.794,.681,.231,.113)
  box(body,'gun',0,length-.339,-.811,1.563,.437,.089)
  box(body,'ice',0,length-.339,-.866,1.228,.282,.062)
 }
}
