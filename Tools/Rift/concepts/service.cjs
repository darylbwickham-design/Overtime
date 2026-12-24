// Independent side packs on the moving reflector saddles. Maintain a clear
// sweep in front of both door pins and a free line of sight to the reflector.
module.exports=function({T,variant,id,body,box,beam,cyl,pipe,part,group,PI}){
 const offset=[0,1,-1,1,1,-1,1,-1][id]
 const unit=group(body,'Instrument pack',0,0,0)
 unit.scale.x=offset
 const height=id<3?1.72:2.04
 const H=height/2
 const x=1.51
 function lathe(p,c,r,t,y,z,axis='x'){
  const obj=cyl(unit,c,p,y,z,r,t,16)
  obj.rotation[axis]=PI*.5
  return obj
 }
 function cast(points,back,front,m){
  const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  part(unit,new T.ExtrudeGeometry(s,{depth:front-back-.04,bevelThickness:.02,bevelSize:.015,bevelSegments:2}),m,0,0,back+.02)
 }
 for(const side of [-1,1]){
  const xl=side*1.115
  box(unit,'gun',xl,0,-.274,.256,1.596,.56,.073)
  for(const y of [-.63,.63]){
   box(unit,'iron',xl,y,-.233,.348,.214,.768,.066)
   lathe(xl,'nickel',.067,.065,y,.149)
  }
 }
 const accent=['orange','teal','red'][variant]
 box(unit,'gun',x,0,-.284,.67,height*.86,.522,.07)
 for(const y of [-H+.115,H-.115]){
  box(unit,'iron',x,y,-.08,.682,.203,.947,.048)
  box(unit,accent,x,y,.404,.596,.094,.05)
 }
 if(variant===0){
  // Ceramic amplifier and exposed copper bus.
  cast([[1.243,-H+.275],[1.821,-H+.275],[1.844,H-.625],[1.68,H-.255],[1.243,H-.255]],-.126,.372,'white')
  box(unit,'iron',1.46,-.04,.393,.313,height*.46,.056,.023)
  box(unit,'black',1.46,-.04,.419,.269,height*.405,.056,.012)
  for(let k=0;k<6;k++)box(unit,k===4?'signal':'copper',1.46,-.04+height*(k-2.5)*.061,.463,.252,.061,.069)
  for(let k of [-1,1]){
   pipe(unit,'orange',[[1.8,k*.38,.005],[1.98,k*.39,.041],[2.045,k*.298,.247],[2.045,k*.049,.25]],.06)
   if(k===1)cyl(unit,'iron',2.045,0,.25,.083,.139,16)
  }
  lathe(1.736,'gun',.068,.049,-.25,.377)
  lathe(1.736,'signal',.04,.023,-.25,.418)
 }else if(variant===1){
  // Cryostat for the individual cell, with an isolated suction and return.
  const y0=H-.235
  const curve=[[.068,-y0],[.152,-y0+.042],[.218,-y0+.106],[.24,-y0+.195],[.24,y0-.195],[.218,y0-.106],[.152,y0-.042],[.068,y0]]
  part(unit,new T.LatheGeometry(curve.map(p=>new T.Vector2(...p)),24),'teal',x,0,.189)
  for(const y of [-y0+.202,y0-.202]){
   cyl(unit,'gun',x,y,.189,.263,.124,24)
   cyl(unit,'white',x,y,.189,.272,.063,24)
  }
  box(unit,'ice',x,0,.429,.052,height*.23,.012)
  pipe(unit,'copper',[[1.77,.576,.112],[1.946,.453,.137],[1.963,.08,.139],[1.911,-.071,.251],[1.883,-.383,.263],[1.717,-.636,.081]],.067)
  lathe(1.895,'gun',.137,.159,-.18,.253)
  lathe(1.895,'trim',.113,.022,-.18,.337)
  beam(unit,'black',[1.895,-.18,.352],[1.937,-.098,.352],.009)
 }else{
  // A raked field guide and separated red guard fins at the high side.
  cast([[1.22,-H+.251],[1.63,-H+.251],[1.985,.05],[1.79,H-.234],[1.229,H-.234]],-.163,.24,'gun')
  cast([[1.27,-H+.277],[1.496,-H+.29],[1.825,.03],[1.7,H-.262],[1.276,H-.262]],.205,.419,'red')
  for(let k=-1;k<=1;k++){
   const y=k*.22
   beam(unit,k===0?'ice':'black',[1.332,y-.104,.435],[1.593,y+.095,.435],.055,.044)
  }
  for(let k=0;k<4;k++){
   box(unit,'iron',1.831,k*.158-.24,.211,.262,.075,.299,.02).rotation.z=.384
  }
 }
 const readout=group(body,'Witness gauge',-offset*1.112,0,.064)
 box(readout,'gun',0,0,0,.17,1.001,.129,.018)
 for(let k=0;k<7;k++)box(readout,k>4?'iron':variant===0?'signal':'ice',0,k*.122-.366,.067,.117,.066,.025)
}
