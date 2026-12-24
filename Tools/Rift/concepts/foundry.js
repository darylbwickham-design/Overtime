// Foundry — a rectilinear press, accumulator shop and traversing induction gun.
// All stock is loaded nose first. The queue follows the lift under the apron.
function foundry({T,root,group,part,box,cyl,ball,hoop,beam,pipe,PI,ramp,lerp}){
 const zones=['Casting bed','Feed galleries','Accumulator hall','Travelling head'].map((name,zone)=>{
  const node=group(root,name)
  node.userData.zone=zone
  return node
 })
 const lifts=[],moves=[],sides=[-1,1]
 const zoneAt=n=>Math.max(0,n-5)
 function lift(n,name,y,h,a,b){
  const g=group(zones[zoneAt(n)],name)
  lifts.push({g,y,h,a,b})
  return g
 }
 function run(a,b,fn){moves.push({a,b,fn})}
 // Front-oriented castings. The die is clipped on its four corners.
 function tile(p,c,x,y,z,w,h,d,t=.16){
  const m=box(p,c,x,y,z,w,d,h,t)
  m.rotation.x=PI*.5
  return m
 }
 function roundel(p,c,x,y,z,r,d,n=12){
  const m=cyl(p,c,x,y,z,r,d,n)
  m.rotation.x=PI*.5
  return m
 }
 function stripe(p,x,y,z,w,h,c='orange'){
  box(p,'black',x,y,z,w,h,.041)
  box(p,c,x,y,z+.034,w*.83,h*.61,.04)
 }
 function bolts(p,x,y,z,w,h,r=.075){
  for(const a of sides)for(const b of sides)roundel(p,'nickel',x+a*w*.5,y+b*h*.5,z,r,r*.86,6)
 }
 function vent(p,x,y,z,w,h,n,paint='iron'){
  box(p,'black',x,y,z,w,h,.086)
  const pitch=h/(n+.42)
  for(let k=0;k<n;k++)
   box(p,k===0?'copper':paint,x,y+(k-(n-1)/2)*pitch,z+.076,w*.9,pitch*.51,.124).rotation.x=-.25
 }
 function bearing(p,x,y,z,r){
  for(const [c,d,a,o,n] of [['gun',1,.22,.05,16],['nickel',.9,.085,.19,20],['black',.8,.105,.24,24],['orange',.62,.146,.314,20],['iron',.51,.148,.38,12],['gun',.292,.153,.46,8]]){
   roundel(p,c,x,y,z+o*r,d*r,a*r,n)
  }
  for(let i=0;i<10;i++)roundel(p,'trim',x+.717*r*Math.cos(i*.2*PI),y+.717*r*Math.sin(i*.2*PI),z+.31*r,.052*r,.055*r,6)
 }
 // A cast web with an inclined face. This makes the diagonal load paths
 // part of the silhouette instead of linework painted on a flat wall.
 function web(p,c,pts,z,d){
  const sh=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)))
  return part(p,new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:1}),c,0,0,z)
 }
 function conduit(p,c,x,y,z,h,r,k=0){
  cyl(p,c,x,y,z,r,h,12)
  for(const f of [-.451,-.143+.08*k,.373]){
   cyl(p,'gun',x,y+f*h,z,r*1.29,r*1.82,12)
   cyl(p,'nickel',x,y+f*h+.38*r,z,r*1.31,r*.38,12)
  }
 }
 function access(p,x,y,z,w,h,c){
  tile(p,c,x,y,z,w,h,.202,Math.min(w,h)*.136)
  tile(p,'gun',x,y+.092*h,z+.104,w*.68,h*.49,.113,.18)
  vent(p,x,y+.092*h,z+.177,w*.54,h*.364,5)
  stripe(p,x-.094*w,y-.297*h,z+.112,.49*w,.083*h)
  bolts(p,x,y,z+.12,w*.807,h*.786,Math.min(w,h)*.028)
 }
 function jack(p,x,y,z,w,h){
  box(p,'black',x,y,z,w,h,.119)
  for(const s of sides){
   cyl(p,'nickel',x+s*w*.289,y,z+.12,w*.066,h*.967,12)
   cyl(p,'iron',x+s*w*.289,y-h*.218,z+.12,w*.122,h*.471,12)
   cyl(p,'orange',x+s*w*.289,y+h*.011,z+.12,w*.131,h*.042,12)
  }
  for(const s of sides)box(p,'trim',x,y+s*h*.441,z+.132,w*.957,.162,.23)
 }
 // The travelling box ways nest behind the front and back mechanisms.
 // Every rail is longer than the gap to the one before it at full throw.
 function leaves(g,s,h,length,back,t0,t1,n,head=false){
  const reach=length-2.635, count=Math.max(1,Math.ceil(reach/2.43))
  for(let k=0;k<count;k++){
   const u=(k+1)/count, thick=.47/count
   const wing=group(g,'Interlocking plate',s*1.36,0,-.043-(k+.5)*thick)
   const width=2.716, c=back?'gun':n===2?'copper':n===6?(s>0?'iron':'gun'):
    n===8?(s<0?k%3===0?'trim':'white':'iron'):s===1?k%2?'white':'trim':k%2?'gun':'iron'
   box(wing,c,0,h*.5,0,width,h-.161,thick*.72)
   const z=thick*.39
   box(wing,'gun',0,.093,0,width,.184,thick*.829)
   box(wing,'gun',0,h-.094,0,width,.184,thick*.824)
   for(const y of [.208,h-.218])box(wing,'iron',0,y,z,width,.182,.032)
   if(h<4.1){
    box(wing,'gun',0,h*.524,z,2.53,h*.37,.032)
    box(wing,k?'nickel':'signal',0,h*.524,z+.018,2.253,h*.103,.028)
   }else{
    const t=h*.5
    box(wing,'black',s*.975,t,z,.233,h-.614,.03)
    box(wing,k%3?'nickel':'orange',s*.971,t,z+.024,.083,h*.813,.027)
    const intervals=h>45?4:h>17?3:h>9?2:1
    for(let m=0;m<intervals;m++){
     const y=(m+.5)*h/intervals,H=h/intervals-.84
     box(wing,'gun',-s*.209,y,z,1.952,H,.043)
     box(wing,c,-s*.227,y,z+.023,1.751,H-.225,.041)
     if((m+2*k+(s>0?1:0))%3===1||back){
      const rows=h>10?7:4,dy=Math.min(H*.6/rows,.596)
      box(wing,'black',-s*.232,y,z+.046,1.332,dy*(rows+.57),.023)
      for(let a=0;a<rows;a++)box(wing,'iron',-s*.23,y+dy*(a-(rows-1)/2),z+.063,1.193,.54*dy,.014)
     }else{
      box(wing,k%2?'orange':'copper',-s*.227,y-H*.342,z+.052,1.51,.239,.032)
      box(wing,'gun',-s*.276,y+H*.197,z+.048,1.05,.33*H,.021)
      box(wing,'nickel',-s*.572,y+H*.203,z+.066,.138,.304*H,.018)
     }
    }
   }
   if(head&&s<0)box(wing,'orange',0,h*.816,z+.062,2.686,1.34,.032)
   run(t0,t1,f=>{wing.position.x=s*(1.36+f*u*reach)})
  }
 }
 // An outboard landing folds out of the side of the column, followed by
 // the safety gate. Both hinge axes lie on their respective deck edges.
 function landing(p,y,w,L,t0,t1){
  const floor=group(p,'Inspection landing',0,y,.397)
  box(floor,'gun',0,0,L*.5,w,.177,L)
  for(let i=0;i<6;i++)box(floor,'iron',0,.098,(i+.5)*L/6,w-.12,.057,L*.126)
  box(floor,'orange',0,0,L-.074,w,.224,.148)
  const guard=group(floor,'Safety barrier',0,.133,L-.094)
  const H=Math.min(1.12,L*.81)
  for(let i=-1;i<=1;i++)cyl(guard,'orange',i*(w*.483),H*.5,0,.047,H,8)
  for(const y of [H,H*.481])box(guard,'gold',0,y,0,w,.068,.068)
  run(t0,t1,f=>{
   floor.rotation.x=-1.57*(1-ramp(f,0,.716))
   guard.rotation.x=-1.57*(1-ramp(f,.481,1))
  })
 }
 // Side members are handed. The left column contains the return manifold.
 // The right side carries the service lift, ladders and roll-out balconies.
 function upright(g,h,s,n,depth,t0,t1,index){
  box(g,'gun',0,h*.5,-.421,3.134,h-.137,1.039,.173)
  for(const y of [.096,h-.096])box(g,'iron',0,y,-.429,3.149,.19,1.041)
  for(const x of [-1.273,1.273]){
   box(g,'iron',x,h*.5,.08,.38,h-.32,.298,.043)
   box(g,'nickel',x,h*.499,.233,.094,h-.52,.064)
  }
  for(const side of sides){
   const layers=Math.ceil((depth-1.51)/1.324)
   for(let k=0;k<layers;k++){
    const tr=group(g,'Sliding corner',side*.736,0,-.742+.225*k)
    box(tr,s<0?'iron':'trim',0,h*.5,0,1.616,h-.203,.19)
    for(const y of [.096,h-.096])box(tr,'gun',0,y,0,1.616,.19,.159)
    for(const y of [.24,h-.24])box(tr,'gun',0,y,.094,1.61,.214,.044)
    if(h>8)for(let j=0;j<3;j++){
     const Y=(j+.5)*h/3
     box(tr,'black',0,Y,.093,1.208,h*.24,.065)
     box(tr,'iron',0,Y,.123,.812,h*.22,.026)
     box(tr,k?'orange':'nickel',0,Y+h*.083,.141,.736,.193,.025)
    }
    run(t0,t1,f=>{tr.position.x=side*(.736+(depth-1.45)*(k+1)/layers*f)})
   }
  }
  if(n<5){
   if(s<0||n===2)vent(g,0,h*.5,.16,1.952,h*.631,6)
   else access(g,0,h*.5,.206,1.944,h*.77,n===1?'white':'trim')
   return
  }
  if(s<0){
   for(const [x,d,c] of [[-.611,.292,'copper'],[.122,.217,'nickel'],[.633,.144,'gold']])
    conduit(g,c,x,h*.5,.269,h-.84,d)
   for(let j=0;j<6;j++)box(g,'iron',0,(j+.513)*h/6,.525,2.742,.363,.227)
   for(let j=0;j<3;j++)access(g,0,(j+.191)*h/3+.51,.548,2.047,Math.min(h*.123,4.268),'trim')
  }else{
   box(g,'black',-.211,h*.5,.149,1.691,h-.825,.097)
   for(const x of [-.932,.531])box(g,'nickel',x,h*.5,.261,.105,h-.573,.098)
   for(let k=.62;k<h-.5;k+=1.561)box(g,'iron',-.175,k,.212,1.128,.171,.068)
   box(g,'orange',.91,h*.5,.233,.194,h-.92,.138)
   const car=group(g,'Maintenance cage',-.209,1.73,.277)
   tile(car,'orange',0,0,0,1.819,3,.416,.188)
   tile(car,'glass',0,.314,.237,1.662,1.703,.197,.176)
   box(car,'iron',0,.264,.355,.14,1.74,.166)
   for(const y of [-.767,1.27])box(car,'gun',0,y,.269,1.73,.177,.287)
   stripe(car,0,-1.127,.221,1.184,.214,'signal')
   run(t0+.032,t1+.126,f=>{car.position.y=lerp(1.73,h*(index%2?.426:.684),f)})
   for(const frac of h>32?[.165,.541,.842]:[.181,.733])landing(g,h*frac,2.86,n===8?3.8:1.754,t1-.046,t1+.071)
  }
 }
 function frontBase(p,n,h){
  if(n===1){
   tile(p,'white',-.896,2.472,.118,3.384,4.456,.304,.396)
   tile(p,'gun',-.979,2.434,.295,2.782,3.682,.227,.443)
   tile(p,'black',-.979,2.48,.418,2.167,2.89,.147,.395)
   for(let k=-1;k<=1;k++)box(p,'copper',-.973,2.518+k*.712,.512,1.871,.456,.122)
   for(let k=-1;k<=1;k++)box(p,'signal',-.973,2.518+k*.712,.586,1.64,.083,.063)
   for(const x of [-2.034,.093])box(p,'iron',x,2.487,.558,.213,2.833,.152)
   bolts(p,-.959,2.418,.418,2.396,2.889,.093)
   access(p,1.776,1.413,.164,1.636,2.021,'trim')
   bearing(p,1.782,3.448,.116,.803)
   for(const x of [.981,1.281])conduit(p,'nickel',x,3.948,.115,1.459,.091)
  }else if(n===2){
   for(let k=0;k<4;k++)box(p,k===1?'signal':'copper',0,.393+.398*k,.192,5.374,.223,.512)
   for(const x of [-2.229,.448,1.13])tile(p,'iron',x,h/2,.416,.311,1.791,.222,.062)
  }else if(n===3){
   access(p,1.451,1.555,.16,2.219,2.457,'white')
   tile(p,'gun',-1.098,1.506,.159,2.867,2.441,.29,.266)
   bearing(p,-1.123,1.488,.261,1.053)
   bolts(p,-1.117,1.502,.318,2.37,1.914)
  }else if(n===4){
   tile(p,'trim',0,3,.109,5.191,5.398,.266,.616)
   for(let k=0;k<4;k++)conduit(p,k<2?'copper':'nickel',-2.088+.555*k,2.956,.297,4.786,.201,k)
   tile(p,'gun',1.265,3,.247,2.312,4.841,.234,.263)
   jack(p,1.251,3,.37,1.856,4.41)
   for(const y of [1.133,4.201])box(p,'orange',-1.207,y,.486,2.242,.318,.219)
  }else{
   tile(p,'iron',0,9,.13,5.326,17.309,.253,.63)
   tile(p,'white',-.808,10.487,.258,3.439,13.328,.194,.61)
   tile(p,'black',-.832,11.475,.362,2.514,9.103,.183,.243)
   for(let k=0;k<12;k++){
    box(p,k===6?'signal':'copper',-.82,7.69+.683*k,.489,2.206,.46,.157)
   }
   vent(p,-.821,5.512,.362,2.26,2.082,6)
   for(const x of [1.314,2.106])conduit(p,x>2?'copper':'nickel',x,9,.284,16.06,.272)
   tile(p,'gun',-.832,2.21,.237,3.049,2.93,.214,.302)
   bearing(p,-.839,2.201,.324,1.147)
   for(const y of [2.16,8.408,14.06])box(p,'orange',1.752,y,.562,1.687,.247,.197)
  }
 }
 function tunnel(p,h,index){
  const hand=index?1:-1
  tile(p,'iron',0,h*.5,.111,5.333,h-.684,.233,.568)
  tile(p,'black',0,h*.5,.214,4.8,h-1.273,.157,.661)
  for(let k=0;k<4;k++){
   const x=hand*(-1.947+.711*k),z=.388
   box(p,k===2?'gold':'copper',x,h*.5,z,.626,h-2.122,.222,.075)
   box(p,k===2?'signal':'black',x,h*.5,.51,.235,h-2.56,.059)
  }
  for(let k=0;k<2;k++){
   const x=hand*(1.11+k*.569)
   pipe(p,k?'copper':'nickel',[[x,.81,.261],[x,1.432,.446],[x,h*.324,.46],[x,h*.373,.46],[x+hand*.23,h*.437,.454],[x+hand*.23,h*.521,.449],[x+hand*.23,h-1.417,.449],[x,h-.824,.176]],.171)
  }
  for(const f of [.069,.287,.475,.801,.929]){
   tile(p,'gun',0,h*f,.566,4.746,.577,.16,.106)
   box(p,'trim',hand*-.722,h*f,.659,2.827,.186,.061)
   bolts(p,0,h*f,.652,4.113,.166,.064)
  }
  for(const x of [-2.437,2.437])box(p,'white',x,h*.5,.404,.32,h-1.171,.421,.093)
  const y=h*(index?.21:.641)
  web(p,'white',[[-2.623,y-3.41],[2.631,y-.632],[2.631,y+2.13],[-2.623,y-.651]],.573,.136)
  beam(p,'orange',[-2.341,y-2.624,.716],[2.302,y-.177,.716],.426,.068)
 }
 function radiator(p,h,side){
  tile(p,'iron',0,h*.5,.162,2.613,h-.552,.243,.299)
  for(let k=0;k<4;k++){
   const y=(k+.5)*h/4
   if(k===side)jack(p,0,y,.29,2.136,h*.204)
   else vent(p,0,y,.296,2.167,h*.212,14,'nickel')
   stripe(p,0,y-h*.115,.315,1.857,.293)
  }
 }
 // Twin return doors close over the elevator at a stop. The shoes retreat
 // before the next lift. Nothing is exchanged when crossing a phase boundary.
 function roof(p,n,h){
  for(const s of sides){
   const door=group(p,'Well shutter',s*1.454,h-.118,0)
   box(door,'gun',0,0,0,2.902,.184,5.772)
   box(door,'iron',0,.085,0,2.688,.045,5.542)
   for(const k of [-2,-1,0,1,2])box(door,'black',0,.105,k*.99,2.494,.024,.079)
   box(door,'orange',-.968*s,.097,0,.242,.024,5.283)
   run(n,n+.081,f=>{door.position.x=s*(1.454+f*2.98)})
  }
 }
 // Stepped cap plates span the expanding shell, leaving only the 5.8 m
 // transfer throat under the sliding cover. The roof follows its own rails.
 function capstock(p,height,L,R,depth,a,b,head){
  for(const s of sides){
   const width=s<0?L:R, H=head&&s>0?27.1:height
   const count=Math.ceil((width-3.018)/2.462)
   const runout=(width-3.018)/count
   for(let k=0;k<count;k++){
    const deck=group(p,'Cap slide',s*1.326,H-.056-k*.025,0)
    const edge=3.018+runout*(k+.5)
    box(deck,k%2?'iron':'gun',0,0,0,runout+.012,.043,5.667)
    box(deck,'black',0,.013,0,runout*.742,.043,4.953)
    for(const sign of sides){
     const flange=box(deck,'iron',0,-.058,sign*1.375,runout+.014,.042,2.957)
     run(a,b,f=>{flange.position.z=sign*lerp(1.375,depth-1.38,f)})
    }
    run(a,b,f=>{deck.position.x=s*lerp(1.326,edge,f)})
   }
  }
  const H=head?47.63:height
  for(const s of sides){
   const lip=box(p,'iron',0,H-.203,s*1.392,5.885,.073,depth-3.018)
   run(a,b,f=>{lip.position.z=s*lerp(1.392,(depth+3.018)/2,f)})
  }
  if(head){
   const hatch=box(p,'gun',0,H-.07,0,5.677,.119,5.789)
   run(7.643,7.884,(_,phase)=>{
    hatch.position.x=-6.03*(ramp(phase,7.643,7.711)-ramp(phase,7.854,7.884))
   })
   const stop=group(p,'Gun stop',-2.653,H,0)
   run(a,b,f=>{stop.position.x=-2.653-.463*f})
   for(const s of sides){
    const plate=box(stop,'iron',0,(height-H)*.5,s*1.32,.172,height-H,2.813)
    run(a,b,f=>{plate.position.z=s*lerp(1.32,depth-1.339,f)})
   }
   box(stop,'gun',0,(height-H)*.5,0,.183,height-H,5.162)
  }
 }
 function bay(n,base,h,L,R,depth,start,up,spread,index=0){
  const b=lift(n,'Press module '+n+'.'+index,base,h,start,up)
  const top=n===8&&index===2,drive=lerp(start,up,.953)
  for(const sign of sides){
   const extent=sign<0?L:R
   const H=top&&sign>0?27.1:h
   const mast=group(b,sign<0?'Return column':'Cage track',1.998*sign,0,0,sign*PI/2)
   upright(mast,H,sign,n,depth,drive,spread,index)
   run(drive,spread,f=>{mast.position.x=sign*lerp(1.998,extent-.074,f)})
   // A front/back pair with a clear rectangular throat through the middle.
   const back=sign<0,face=group(b,back?'Rear header':'Switchgear',0,0,sign*2.03,back?PI:0)
   run(drive,spread,f=>{face.position.z=sign*lerp(2.03,depth,f)})
   for(const side of sides){
    const s=back?-side:side
    leaves(face,side,top&&s>0?27.1:h,s>0?R:L,back,drive,spread,n,top)
   }
   const m=top?47.63:h
   if(n!==7)for(const y of [.099,m-.099])box(face,'iron',0,y,0,5.46,.196,.226)
   if(n===7){
    for(const side of sides){
     const door=group(face,'Transfer gate',side*1.366,0,0)
     box(door,'gun',0,m/2,0,2.734,m-.184,.136)
     for(const y of [.127,m-.127])box(door,'iron',0,y,0,2.736,.25,.226)
     radiator(door,m,side>0?2:1)
     if(!back)run(drive,spread,f=>{door.position.x=side*lerp(1.366,4.272,f)})
     if(!back)run(6.908,6.981,(f,phase)=>{
      if(phase>6.908)door.position.x=side*lerp(4.272,1.366,f)
     })
    }
   }else{
    box(face,'gun',0,m/2,0,5.457,m-.152,.139)
    if(back){
     for(const x of [-1.817,-.802,.142])conduit(face,x>0?'nickel':'iron',x,m/2,.261,m-.587,.18)
     const sections=Math.ceil(m/13.4)
     for(let k=0;k<sections;k++)vent(face,1.514,(k+.5)*m/sections,.106,1.707,m/sections*.738,7)
    }else if(n<=5)frontBase(face,n,m)
    else if(n===6)tunnel(face,m,index)
    else{
     // An offset composite ram supports the gun, with a long blank ceramic
     // cheek at the back and two polished hydraulic rods on the load side.
     const nr=top?2:3
     for(let k=0;k<nr;k++){
      const H=(m-(top?11.61:0))/nr, y=(k+.5)*H
      tile(face,k===1?'trim':'white',-1.249,y,.19,2.777,H-.43,.312,.491)
      if(k!==0)vent(face,-1.261,y+.163*H,.372,1.998,H*.433,9)
      else{
       tile(face,'gun',-1.216,y,.356,1.659,H*.797,.121,.262)
       stripe(face,-1.216,y,.425,.78,H*.718,'signal')
      }
      jack(face,1.401,y,.145,2.326,H-.631)
      box(face,'orange',-1.243,y-.364*H,.354,2.618,.447,.102)
     }
    }
   }
   if(top){
    // Nested journals move into the fixed fork once its cheeks are spread.
    const cap=group(face,'Trunnion hub',0,40.5,.138)
    for(let k=0;k<5;k++){
     const disk=roundel(cap,k===4?'orange':k%2?'iron':'gun',0,0,k*.086,2.699-.308*k,.102,24)
     run(drive,spread,f=>{disk.position.z=k*lerp(.086,.414,f)})
    }
    const knob=group(cap,'Pin lock',0,0,.337)
    bearing(knob,0,0,0,.909)
    run(drive,spread,f=>{knob.position.z=lerp(.337,1.746,f)})
    for(const s of sides){
     const link=group(face,'Fork ram',s*1.422,40.5,-.198)
     for(let k=0;k<4;k++){
      const v=roundel(link,k%2?'nickel':'gun',0,0,0,.957-.082*k,.831,16)
      run(7.759,7.779,f=>{v.position.z=-k*f*.73})
     }
    }
   }
  }
  capstock(b,h,L,R,depth,drive,spread,top)
  if(n<8&&(n!==6||index===1))roof(b,n,h)
  return b
 }
 // First five deliveries. The control block arrives before the high current
 // return. One side of the casting bed projects farther than the other.
 const first=bay(1,0,5,4.891,4.759,3.52,.012,.604,.865)
 bay(2,5,2,5.269,4.721,3.738,1.052,1.619,1.852)
 bay(3,7,3,5.016,5.58,3.78,2.054,2.637,2.877)
 bay(4,10,6,5.991,5.257,4.226,3.053,3.631,3.862)
 const bed=bay(5,16,18,7.779,6.274,4.702,4.042,4.615,4.858)
 const lower=bay(6,34,35.4,7.81,7.137,4.85,5.034,5.317,5.482)
 const upper=bay(6,69.4,26.6,6.543,8.187,4.36,5.473,5.742,5.888,1)
 // Recessed draw bars and the overhead transfer crane fit between the side
 // packs. During the hand-off their outer jaws slide along the front apron.
 function drawbar(p,h,x,y,a,b,hand,w){
  const unit=group(p,'Sliding dog',.549*hand,y,.912)
  const H=Math.min(h-.27,7.817)
  tile(unit,'gun',0,0,.076,.971,H,.781,.124)
  tile(unit,'white',0,.062*H,.456,.878,H*.831,.174,.14)
  stripe(unit,0,.103*H,.548,.314,H*.55,'orange')
  for(const s of sides){
   box(unit,'iron',0,s*.427*H,.504,.883,.24,.258)
   roundel(unit,'nickel',0,s*.427*H,.635,.127,.097,8)
  }
  run(a,b,f=>{
   unit.position.x=hand*lerp(.549,x,ramp(f,.36,1))
   unit.position.z=lerp(.912,w+.21,ramp(f,0,.62))
  })
 }
 drawbar(first,5,3.781,2.459,.608,.897,-1,3.52)
 drawbar(bed,18,5.308,11.168,4.592,4.911,-1,4.702)
 drawbar(lower,35.4,4.912,9.615,5.343,5.495,1,4.85)
 drawbar(upper,26.6,5.855,19.274,5.772,5.967,1,4.36)
 const cool=bay(7,96,79,9.864,8.173,4.628,6.021,6.248,6.393)
 // Pressure vessels are independent deliveries from the magazine. The
 // carriers transfer outward, then turn onto the transverse saddle rails.
 function accumulator(side,base,h,X,a,b,c,light){
  const carriage=lift(7,side<0?'Steam separator':'Recirculation drum',base,h,a,b)
  const p=group(carriage,'Pressure jacket')
  const r=light?1.994:2.328,mid=h*.5,S=mid-3.774
  const section=[[1,0],[.992,.19],[.948,.352],[.856,.536],[.68,.709],[.413,.868],[.237,.904],[0,.929]]
  const contour=[...section.slice().reverse().map(([u,v])=>new T.Vector2(r*u,-S-r*v)),...section.map(([u,v])=>new T.Vector2(r*u,S+r*v))]
  part(p,new T.LatheGeometry(contour,28),light?'trim':'white',0,mid,0)
  for(const sign of sides){
   const y=mid+sign*(S-.677)
   cyl(p,'iron',0,y,0,r+.215,1.556,24)
   cyl(p,'copper',0,y+.077,0,r+.268,.421,24)
   for(const k of sides)cyl(p,'nickel',0,y+.642*k,0,r+.263,.132,24)
   cyl(p,'gun',0,mid+sign*(mid-1.562),0,.79,2.361,16)
   cyl(p,'orange',0,mid+sign*(mid-1.037),0,.982,.332,16)
   const shoe=mid+sign*(mid-.482)
   box(p,'gun',0,shoe,0,4.361,.777,3.556,.264)
   box(p,'orange',0,shoe,1.763,3.982,.321,.193)
   // Short captured rails span the side transfer, with telescoping
   // runners beneath the two end shoes.
   for(let k=0;k<3;k++){
    const bar=box(carriage,k===1?'iron':'gun',0,shoe,0,1.221-.047*k,.779-.083*k,4.08,.123)
    run(b,c,f=>{
     bar.position.z=(1+k)*2.882*ramp(f,0,.549)
     bar.position.x=X*ramp(f,.486,1)
    })
   }
   for(let k=0;k<2;k++){
    const bar=box(carriage,k?'nickel':'iron',0,shoe,0,3.18,.665,1.471)
    run(b,c,f=>{
     bar.position.z=8.646*ramp(f,0,.549)
     bar.position.x=X*(k+.41)*.5*ramp(f,.486,1)
    })
   }
  }
  for(const f of light?[.369,.753]:[.222,.46,.705]){
   const y=h*f
   cyl(p,'gun',0,y,0,r+.106,1.456,24)
   cyl(p,'orange',0,y,0,r+.153,.671,24)
   for(const s of sides)cyl(p,'nickel',0,y+s*.65,0,r+.137,.123,24)
   tile(p,'iron',0,y,r,.973,1.427,.327,.147)
   roundel(p,'black',0,y,r+.196,.287,.143,6)
  }
  const offset=(light?.571:.576)*h
  tile(p,'gun',0,offset,r-.022,1.463,h*.16,.332,.264)
  stripe(p,0,offset,r+.154,.444,h*.133,'signal')
  for(let k=0;k<6;k++)box(p,'trim',.498,offset+(k-2.5)*h*.021,r+.143,.237,.111,.043)
  // A slim independent stainless downcomer and its strapped elbows.
  const x=side*(r-.45),z=r*.74
  pipe(p,'nickel',[[0,.681,1.374],[x*.88,1.344,z],[x,3.5,z],[x,5,z],[x,h-5,z],[x,h-2.836,z],[x*.665,h-1.258,z],[0,h-.67,1.36]],.161)
  for(const s of [.176,.44,.712,.856])box(p,'iron',x*.921,h*s,z,.756,.415,.512,.072)
  run(b,c,f=>{
   p.position.z=8.646*ramp(f,0,.549)
   p.position.x=X*ramp(f,.486,1)
  })
 }
 accumulator(-1,100.24,69.65,-5.16,6.321,6.524,6.628,false)
 accumulator(1,113.75,52.06,4.056,6.623,6.81,6.916,true)
 // The upper machine is built on three different rectangular box ways.
 // The tall left casting is both a counterweight and the recoil stop.
 const trunk=bay(8,175,36,9.255,9.894,5.492,7.015,7.173,7.252)
 const shoulder=bay(8,211,50,12.426,10.613,5.735,7.212,7.361,7.443,1)
 const head=bay(8,261,59,19.684,12.017,5.248,7.408,7.571,7.66,2)
 drawbar(shoulder,50,7.856,31.3,7.352,7.468,-1,5.735)
 drawbar(head,59,15.66,47.455,7.569,7.691,-1,5.248)
 // Counterweight yoke. One pivot goes over centre, the opposite pin
 // remains in its slot in the forward cheek.
 function brace(p,x,y,z,L,tilt,a,b,c){
  const anchor=group(p,'Locking beam',0,y,2.081)
  const link=group(anchor,'Connecting rod')
  tile(link,'gun',0,L*.5,.142,1.717,L+.913,.276,.4)
  box(link,c,0,L*.5,.288,1.136,L-.579,.176)
  box(link,'black',0,L*.5,.386,.339,L-2.25,.055)
  for(const y of [0,L])bearing(link,0,y,.337,.937)
  run(a,b,f=>{
   anchor.position.x=x*ramp(f,.13,.834)
   anchor.position.z=lerp(2.081,z,ramp(f,0,.667))
   link.rotation.z=tilt*ramp(f,.457,1)
  })
 }
 brace(head,-16.5,30,5.516,16.201,-1.018,7.566,7.732,'orange')
 brace(head,-16.5,29.9,5.562,19.111,-2.37,7.567,7.817,'iron')
 brace(shoulder,-9.27,22.53,5.841,12.312,-.623,7.361,7.544,'orange')
 // Rear ballast hangs from a two-pin linkage. Its long lift shoe remains
 // vertical while the knee turns down, moving the weight away from the bore.
 const hanger=group(head,'Trailing frame',0,0,-.823)
 const mass=group(hanger,'Recoil ballast',0,0,0)
 for(const y of [16,29]){
  const bar=group(hanger,'Ballast crank',0,y,0)
  box(bar,'gun',0,5.543,0,1.474,11.4,.761,.174)
  box(bar,'orange',0,5.566,.376,.786,10.446,.169)
  for(const v of [0,11.086])bearing(bar,0,v,.431,.97)
  run(7.665,7.823,f=>{bar.rotation.z=f*1.933})
 }
 run(7.564,7.665,f=>{
  hanger.position.x=lerp(0,-16.56,f)
  hanger.position.z=lerp(-.823,4.296,f)
 })
 run(7.665,7.823,f=>{
  mass.position.x=-11.086*Math.sin(f*1.933)
  mass.position.y=11.086*Math.cos(f*1.933)
 })
 for(let i=0;i<3;i++){
  const pack=group(mass,'Sliding ballast cheek',0,0,.482*i)
  tile(pack,i===1?'iron':'trim',0,20,0,4.48,22.56,.428,.797)
  for(const y of [10.61,17.73,28.245])box(pack,'gun',0,y,.229,4.321,.817,.094)
  stripe(pack,0,23.41,.237,.921,5.641)
  run(7.66,7.789,f=>{pack.position.x=(i-1)*3.221*f})
 }
 // Lift the collimator vertically between the cheeks. The entire closed
 // breech pivots as one 27.2 metre cartridge, then the square slides run.
 const gunLift=lift(8,'Gun elevator',291.9,27.24,7.636,7.771)
 const gun=group(gunLift,'Trunnion',0,9.6,0)
 run(7.778,7.878,f=>{gun.rotation.z=-PI*.5*f})
 box(gun,'gun',0,-3.689,0,5.096,11.543,5.206,.529)
 for(const sign of sides){
  const side=group(gun,'Breech plate',0,0,sign*2.546,sign<0?PI:0)
  tile(side,'white',0,-5.385,.071,4.711,7.47,.264,.551)
  vent(side,0,-5.972,.23,3.927,3.924,7)
  stripe(side,0,-3.075,.238,3.929,.529)
  roundel(side,'iron',0,0,.032,2.347,.298,24)
  roundel(side,'gun',0,0,.195,1.673,.131,20)
 }
 for(const y of [-9.28,-1.771,1.51]){
  box(gun,y<0?'iron':'orange',0,y,0,5.536,.485,5.603,.473)
 }
 // Separate nested sleeves. The first moving part is the pilot rail which
 // runs along the open seam. Pairs of links then roll the L-shaped cheeks
 // past its tip. A later, shorter motion seats their nickel return hooks.
 function sleeve(k){
  const tube=group(gun,'Bore slide '+k)
  const a=7.846+.019*k,b=a+.052
  if(k)run(a,b,f=>{tube.position.y=11.68*f})
  // Each slide rides the one before it. Summing the individual strokes
  // keeps the aperture exactly at x=76 when the rack is locked.
  const r=2.472-.339*k,t=.119,wide=r*2
  const H=15.61
  for(const sign of sides){
   box(tube,k%2?'iron':'gun',sign*(r-t*.5),9.683,0,t,H,wide)
   box(tube,'black',0,9.683,sign*(r-t*.5),wide-2*t,H,t)
   for(const edge of sides){
    box(tube,'nickel',sign*(r+.04),9.691,edge*r*.751,.098,H-.233,.136)
    box(tube,'copper',edge*r*.762,9.711,sign*(r+.039),.137,H-.302,.068)
   }
   box(tube,'signal',0,9.746,sign*(r+.032),.232,H-.267,.114)
   for(const y of [6.913,11.449,16.562]){
    box(tube,k%2?'orange':'trim',sign*(r+.083),y,0,.105,.466,wide+.067)
   }
   const bank=group(tube,'Cam rail',0,0,sign*(r+.082),sign<0?PI:0)
   for(const hand of sides){
    const length=k===0?3.61:3.25-.227*k
    const broad=.76*r
    const from=7.852+k*.019+(hand<0?.004:0)+(sign<0?.003:0)
    const runner=group(bank,'Pilot shoe',hand*r*.47,0,0)
    box(runner,'nickel',0,9.45,.009,.165,9.57,.057)
    box(runner,'orange',0,14.122,.012,.308,.536,.097)
    run(from,from+.042,f=>{runner.position.y=2.743*f})
    const pad=group(bank,'Return hook')
    const links=[]
    for(const y of [6.621,12.441]){
     const arm=group(bank,'Four bar',hand*.14,y,.061)
     box(arm,'iron',0,.5*length,0,.253,length,.081)
     box(arm,'nickel',0,.5*length,.037,.113,length*.776,.033)
     for(const p of [0,length])roundel(arm,'orange',0,p,.051,.173,.075,10)
     links.push(arm)
    }
    const skirt=[]
    for(let blade=0;blade<3;blade++){
     const stock=group(bank,'Flux return plate',0,10.881,-.024+blade*.046)
     const H=blade===0?10.532:blade===1?9.846:8.862
     const W=length*.427
     tile(stock,blade===2||k%3===1?'iron':'trim',0,0,0,W,H,.04,.104)
     box(stock,blade===0?'gun':blade===2?'copper':'white',0,-.038*H,.023,W*.727,H*.806,.018)
     for(let n=0;n<4;n++)box(stock,n===3?'orange':'gun',0,-H*.291+n*.321,.04,W*.741,.204,.021)
     skirt.push(stock)
    }
    tile(pad,k%3===1?'iron':'white',0,0,.027,broad,7.94,.093,.184)
    tile(pad,'gun',0,.225,.081,broad*.729,6.608,.055,.156)
    box(pad,'copper',0,.64,.125,broad*.544,5.152,.04)
    box(pad,'signal',0,.64,.148,broad*.144,4.827,.019)
    const hook=group(pad,'Latch',hand*broad*.439,0,.148)
    box(hook,'iron',-hand*broad*.403,0,0,broad*.827,7.31,.077)
    for(const y of [-3.329,3.329]){
     box(hook,'orange',-hand*broad*.398,y,.05,broad*.83,.523,.077)
     box(hook,'nickel',-hand*broad*.79,y,.064,.124,.626,.138)
    }
    run(from+.021,Math.min(7.999,from+.081),f=>{
     const rot=lerp(.026,1.43,ramp(f,0,.822))
     links[0].rotation.z=links[1].rotation.z=-hand*rot
     pad.position.set(hand*(.14+length*Math.sin(rot)+.29*broad),9.531+length*Math.cos(rot),.128)
     for(let k=0;k<3;k++)skirt[k].position.x=hand*(.271+length*.16+length*.31*k*Math.sin(rot))
     hook.rotation.y=hand*1.62*ramp(f,.513,1)
    })
   }
  }
  if(k<5){
   // The upper recoil hood is high at the breech, drops down at the
   // inspection port, then flares into the copper neck at the muzzle.
   // Its three fingers fan out on separate ways under the upper cheek.
   const reach=[9.93,8.822,6.881,5.418,6.159][k]
   const start=7.868+k*.018
   for(const sign of sides){
    const way=group(tube,'Firing hood',0,0,0,sign<0?PI:0)
    for(let i=0;i<3;i++){
     const hood=group(way,'Armour slide')
     const W=reach/3+.123
     const H=(k===4?13.1:11.963)-i*(k===2?.931:.118)
     const c=k===4?'copper':k===3?'gun':i===0?'iron':'white'
     const gap=sign<0?2.848:3.989
     const offset=k===4?10.431:11.211
     tile(hood,c,0,0,0,W,H,.263,.243)
     if(k===4){
      // An insulated, ribbed neck with a machined shoulder at both ends.
      for(let h=0;h<7;h++)box(hood,h===0||h===6?'gun':'iron',0,(h-3)*1.875,.182,W*.989,.691,.218)
      box(hood,'orange',0,4.987,.202,W*.95,.394,.143)
     }else if(i===2){
      box(hood,'gun',0,-.39,.147,W*.716,H*.814,.173)
      if(k===0||k===3)for(let n=0;n<7;n++)box(hood,n?'nickel':'orange',0,-4.176+1.271*n,.249,W*.56,.524,.153)
      else{
       box(hood,'iron',0,-.614,.245,W*.517,H*.751,.143)
       stripe(hood,0,-.418,.329,W*.162,H*.696,'orange')
      }
     }else if(i===0){
      box(hood,'black',0,0,.157,W*.748,H*.934,.06)
      box(hood,'signal',0,0,.212,.352,H*.892,.06)
     }else{
      for(const y of [-4.343,-3.762,3.81,4.389])box(hood,'gun',0,y,.159,W*.723,.296,.089)
      box(hood,'orange',0,2.75,.149,W,.863,.09)
     }
     run(start+.003*i,start+.059,f=>{
      hood.position.set(-sign*reach*(i+.5)/3*ramp(f,.299,.944),offset,lerp(1.17+.58*i,gap+.199*i,ramp(f,0,.508)))
     })
     for(let j=0;j<3;j++){
      const slide=box(way,j===2?c:'gun',0,offset,0,W-.155,H-.386,1.581,.136)
      run(start+.003*i,start+.059,f=>{
       slide.position.x=hood.position.x
       slide.position.z=lerp(.656+j*.439,(gap+.199*i-.314)*(j+.39)/2.746,ramp(f,0,.518))
      })
     }
    }
    if(k===4){
     for(let i=0;i<2;i++){
      const stock=group(way,'Muzzle lower lock')
      tile(stock,'iron',0,0,0,3.344,12.987,.332,.323)
      for(let j=0;j<7;j++)box(stock,j===0||j===6?'gun':'copper',0,(j-3)*1.875,.211,3.213,.776,.262)
      run(7.952,7.994,f=>{
       stock.position.set(sign*(1.627+3.079*i)*ramp(f,.14,.925),10.702,lerp(1.384+i*.536,3.325+i*.217,ramp(f,0,.461)))
      })
      for(let j=0;j<2;j++){
       const strut=box(way,j?'iron':'gun',0,10.702,0,3.179,12.365,1.865,.161)
       run(7.952,7.994,f=>{
        strut.position.x=stock.position.x
        strut.position.z=lerp(.667+j*.697,.884+j*1.566,f)
       })
      }
     }
    }
   }
  }
  if(k===5){
   for(const s of sides){
    box(tube,'nickel',s*(r-.053),17.372,0,.113,.456,wide)
    box(tube,'orange',0,17.372,s*(r-.053),wide-.22,.456,.113)
    for(const d of sides)box(tube,'signal',.416*d,17.567,s*(r-.077),.244,.058,.105)
    const end=group(tube,'Pole-piece',s*.925,16.684,0)
    tile(end,'white',0,-.012,0,.883,1.764,1.85,.253)
    box(end,'gun',0,0,.943,.783,1.431,.157)
    box(end,'signal',0,0,1.029,.374,1.064,.054)
    run(7.973,7.997,f=>{end.position.x=s*lerp(.925,2.284,f)})
    for(let m=0;m<3;m++){
     const v=box(tube,m===1?'orange':'iron',s*.763,16.827,0,.864,1.337,.879+.232*m)
     run(7.969,7.996,f=>{v.position.x=s*(.763+f*(m+1)*.407)})
    }
   }
  }
  return tube
 }
 let lastTube=gun
 for(let k=0;k<6;k++){
  const next=sleeve(k)
  if(k)lastTube.add(next)
  lastTube=next
 }
 // The muzzle shoes sit on paired cross slides carried by the last sleeve.
 // Four interlocking castings make a flared, rectangular induction collar.
 // The lower magnet is longer and carries the service port.
 for(const sign of sides){
  const track=group(lastTube,'Muzzle cross slide',0,0,0,sign<0?PI:0)
  for(const hand of sides){
   const lower=sign*hand>0
   const width=lower?3.317:3.041
   const top=lower?9.46:8.482
   for(let i=0;i<4;i++){
    const end=i===3
    const bell=group(track,'Field shoe',0,0,0)
    const length=(lower?13.84:13.31)-[0,1.108,2.869,5.019][i]
    const a=7.937+.006*i+(lower?0:.006)
    // The square profile opens after the nose clears the previous rail.
    const z=.873+.438*i
    run(a,7.999,f=>{
     bell.position.set(hand*lerp(1.231,1.396+(top-1.396)*i/3,ramp(f,.285,1)),
      17.44-length*.5,lerp(z,4.36+.162*i,ramp(f,0,.542)))
    })
    const c=i===0?'iron':i===3?'gun':i===1?'white':'trim'
    tile(bell,c,0,0,0,width,length,.313,.572)
    box(bell,i===1?'orange':'copper',0,length*.328,.17,width*.947,.742,.153)
    box(bell,'black',0,length*.212,.154,width*.952,.289,.112)
    if(end){
     tile(bell,'orange',0,-length*.046,.211,width*.73,length*.501,.167,.352)
     box(bell,'iron',0,-length*.056,.308,width*.544,length*.359,.132)
     box(bell,'signal',0,-length*.056,.384,width*.222,length*.324,.072)
    }else if(i===1){
     bearing(bell,0,-1.345,.142,.973)
    }else{
     for(let k=0;k<4;k++)box(bell,'gun',0,-3.331+.818*k,.172,width*.726,.437,.201)
    }
    // Transverse plug sections remain captured between the two side
    // castings. The mouth itself is kept clear along the beam axis.
    if(i>0){
     for(let k=0;k<3;k++){
      const rib=box(track,k===0?'gun':k===2?c:'iron',0,0,0,width-.234,length-.451,1.96-.14*k,.19)
      run(a,7.999,f=>{
       rib.position.set(bell.position.x,bell.position.y,
        lerp(.761+k*.435,(bell.position.z-.345)*(k+.31)/2.62,ramp(f,0,.54)))
      })
     }
    }
    const tip=group(track,'Aperture contact')
    box(tip,i===3?'orange':'gun',0,0,0,width-.149,.132,2.64,.162)
    box(tip,'nickel',0,.058,0,width*.73,.07,1.91)
    box(tip,i===1?'signal':'black',0,.094,0,width*.593,.033,.793)
    run(a,7.999,f=>{
     tip.position.set(bell.position.x,17.477,lerp(1.45,3.544+.151*i,ramp(f,0,.543)))
    })
   }
  }
 }
 // A second load from the well tips into the underside of the trunnion.
 // Its ram guides the recoil block as a broad three-stage yoke overtakes
 // the first barrel joints. The pair finish on a common capture shoe.
 const bedLift=lift(8,'Recoil bed elevator',280.89,14.74,7.746,7.844)
 const sill=group(bedLift,'Recoil trunnion',0,.214,0)
 run(7.844,7.91,f=>{
  sill.position.y=.214+10.313*f
  sill.rotation.z=-PI*.5*f
 })
 for(const sign of sides){
  const pivot=group(sill,'Lower trunnion',0,1.729,0,sign<0?PI:0)
  for(let j=0;j<5;j++){
   const pin=roundel(pivot,j===3?'orange':j%2?'nickel':'gun',0,0,0,1.489-.089*j,1.226,16)
   run(7.864,7.92,f=>{pin.position.z=lerp(.35+.374*j,1.71+1.099*j,f)})
  }
  const shoe=group(pivot,'Lower journal')
  bearing(shoe,0,0,0,1.868)
  run(7.864,7.92,f=>{shoe.position.z=lerp(1.788,6.227,f)})
 }
 const rails=[]
 for(let k=0;k<4;k++){
  const q=group(k?rails[k-1]:sill,'Recoil slide')
  const a=7.877+k*.016
  rails.push(q)
  if(k)run(a,a+.056,f=>{q.position.y=11.38*f})
  const r=2.592-.358*k
  for(const d of sides){
   box(q,k%2?'gun':'iron',d*(r-.118),7.214,0,.236,14.364,r*2)
   box(q,'gun',0,7.214,d*(r-.111),2*r-.469,14.364,.222)
   box(q,'nickel',0,7.214,d*(r+.021),.427,14.184,.096)
   for(const s of sides)box(q,'copper',s*r*.739,7.214,d*(r+.068),.217,14.164,.15)
  }
  if(!k){
   for(const s of sides){
    const casing=group(q,'Ram clevis',0,0,2.483*s,s<0?PI:0)
    for(const y of [2.444,10.62]){
     tile(casing,'trim',0,y,.069,4.88,4.202,.157,.45)
     tile(casing,'black',0,y,.155,3.687,2.827,.163,.462)
     stripe(casing,0,y,.254,1.561,2.293,'orange')
    }
   }
   continue
  }
  // The left bank of springs remains bare. On the inspection side a deep
  // ceramic fairing rolls down and interlocks with the front return rail.
  const high=k===1?9.879:k===2?8.189:6.737
  const low=k===1?8.296:k===2?5.62:2.737
  const start=a+.012
  for(const face of sides){
   const bank=group(q,'Return cheek',0,0,0,face<0?PI:0)
   const depth=face===1?5.126:4.384
   // Ram axes, bearing pads and stack locks.
   for(const side of sides){
    for(let j=0;j<3;j++){
     const shoe=box(bank,j===0?'gun':j===1?'iron':'nickel',0,0,0,3.932-.37*j,8.824-.338*j,1.46-.16*j,.15)
     run(start,start+.047,f=>{
      shoe.position.set(-face*side*lerp(.183,1.468,f),8.261,
       lerp(.857,1.893+j*1.113,f))
     })
    }
   }
   for(let i=0;i<5;i++){
    const next=group(bank,'Captured fairing')
    const step=(high+low)/5, W=step+.121
    const x=face*(-high+step*(i+.5))
    const c=face<0?'gun':k===3?i===0?'orange':'iron':i===0?'gun':i===4?'iron':'white'
    const H=(k===3?11.12:11.43)-(i>2&&k===3?(i-2)*1.08:0)
    const y=8.51+(H-11.43)/2
    tile(next,c,0,0,0,W,H,.317,.347)
    const dz=.127*i
    run(start,start+.052,f=>{
     const slide=ramp(f,.186,.88)
     next.position.set(x*slide,y,lerp(.551+.398*i,depth+dz,ramp(f,0,.573)))
    })
    if(i===0){
     // The upper firing shoe engages the first, exposed accelerator winding.
     tile(next,'orange',0,.11,.166,W*.716,H*.873,.142,.239)
     box(next,'black',0,0,.258,W*.343,H*.78,.216)
     box(next,'signal',0,0,.383,W*.154,H*.715,.092)
    }else if(i===4){
     box(next,'gun',0,0,.188,W*.641,H*.931,.179)
     for(const y of [-2.624,0,2.624])roundel(next,'nickel',0,y,.287,.346,.174,8)
    }else if(face<0||k===3){
     tile(next,'black',0,0,.174,W*.823,H*.84,.163,.28)
     for(let j=0;j<6;j++){
      const v=-H*.341+j*H*.133
      box(next,j===2?'copper':'iron',0,v,.29,W*.646,H*.072,.198)
     }
    }else{
     box(next,'trim',0,4.677,.164,W*.918,.571,.153)
     box(next,'black',0,3.79,.176,W*.649,.441,.184)
     box(next,'orange',0,3.79,.264,W*.442,.196,.082)
     if(k===1){
      tile(next,'gun',0,-2.447,.164,W*.762,4.114,.187,.322)
      box(next,'iron',0,-2.551,.262,W*.522,3.429,.207)
      stripe(next,0,-2.619,.386,.693,2.671,'copper')
     }else bolts(next,0,-1.317,.207,W*.645,6.126,.156)
    }
    // Stepped infills span the depth of the saddle; they close the upper
    // and lower edges without a stretched mesh or a detached panel.
    for(let j=0;j<3;j++){
     const shoe=box(bank,j===0?'gun':j===1?'iron':c,0,y,0,W-.158,H-.452,1.794,.234)
     run(start,start+.052,f=>{
      shoe.position.x=next.position.x
      shoe.position.z=lerp(.697+.457*j,(depth+dz-.535)*(j+.38)/2.655,ramp(f,0,.575))
     })
    }
   }
  }
 }
 // The untouched magazine follows the one being raised, still below the
 // floor. Reverse scrubbing evaluates exactly the same rigid transforms.
 return phase=>{
  let stack=0
  for(let k=0;k<lifts.length;k++){
   const s=lifts[k],f=ramp(phase,s.a,s.b)
   s.g.position.y=lerp(-s.h-stack-.052,s.y,f)
   stack+=(s.h+.087)*(1-f)
  }
  for(let k=0;k<moves.length;k++){
   const m=moves[k]
   m.fn(ramp(phase,m.a,m.b),phase)
  }
 }
}
