// Overtime • Rift study. Metres, +Y up, entry faces +Z. All parts are original geometry.
module.exports=function fabricate(T,s,order,detail=false){
 const family='B', spec={mount:12,stages:[0,5,7,10,16,34,96,184,320].map((h,i)=>[i,i,h])}
 const {Group,Vector3:V,Mesh,MeshStandardMaterial:Paint,BoxGeometry,ExtrudeGeometry,Shape,CylinderGeometry,SphereGeometry,TorusGeometry,TubeGeometry,CatmullRomCurve3,Quaternion,Matrix4}=T
 const PI=Math.PI, tau=PI*2, root=new Group, cache=new Map
 root.name='OT_'+family+'_'+s
 const swatches={gun:[0x23313c,.64,.38],iron:[0x536272,.64,.36],black:[0x101a22,.36,.48],white:[0xe1e0cf,.22,.32],trim:[0xbcbdaf,.27,.49],orange:[0xf07520,.23,.32],gold:[0xefad38,.35,.34],copper:[0xbb6439,.7,.27],nickel:[0x9eafba,.83,.21],glass:[0x153847,.5,.14],lens:[0x113448,.8,.1,0x0b3547],silver:[0xb7c1c9,.95,.18],ice:[0x91fffc,.15,.2,0x39f8ff],signal:[0xffbc57,.1,.26,0xff650f],abyss:[0x000000,0,1],concrete:[0x979794,.015,.89]}
 const mats={}
 for(const [key,[color,metalness,roughness,emissive=0]] of Object.entries(swatches))mats[key]=new Paint({color,metalness,roughness,emissive,emissiveIntensity:key=='ice'?2.2:1,name:key})
 const get=(key,make)=>{if(!cache.has(key))cache.set(key,make());return cache.get(key)}
 function group(parent,name,x=0,y=0,z=0,ry=0){let o=new Group;o.position.set(x,y,z);o.rotation.y=ry;o.name=name;parent.add(o);return o}
 function part(p,g,c,x,y,z){let o=new Mesh(g,mats[c]);p.add(o);o.position.set(x,y,z);o.name=c;return o}
 function box(p,c,x,y,z,w,h,d,b=0){
  let g=get(b?[w,h,d,b].join('b'):'unit',()=>{
   if(!b)return new BoxGeometry()
   let a=w/2,e=d/2,t=Math.min(b,a*.9,e*.9),shape=new Shape()
   ;[[-a+t,-e],[a-t,-e],[a,-e+t],[a,e-t],[a-t,e],[-a+t,e],[-a,e-t],[-a,-e+t]].forEach(([i,j],n)=>n?shape.lineTo(i,j):shape.moveTo(i,j))
   shape.closePath()
   let v=Math.min(t*.18,h*.19,.075)
   return new ExtrudeGeometry(shape,{depth:h-2*v,bevelSegments:1,bevelSize:v,bevelThickness:v,curveSegments:1}).rotateX(-PI/2).translate(0,-h/2+v,0)
  })
  let o=part(p,g,c,x,y,z);if(!b)o.scale.set(w,h,d);return o
 }
 function cyl(p,c,x,y,z,r,h,n=32,top=1){
  let o=part(p,get('c'+n+'_'+top,()=>new CylinderGeometry(top,1,1,n)),c,x,y,z);o.scale.set(r,h,r);return o
 }
 function ball(p,c,x,y,z,r){let o=part(p,get('ball',()=>new SphereGeometry(1,48,28)),c,x,y,z);o.scale.setScalar(r);return o}
 function hoop(p,c,x,y,z,r,t,n=64){let o=part(p,get(['t',r,t,n].join(),()=>new TorusGeometry(r,t,8,n)),c,x,y,z);o.rotation.x=PI/2;return o}
 function beam(p,c,a,b,w,d=0){
  let A=new V(...a),B=new V(...b),mid=A.clone().lerp(B,.5),h=A.distanceTo(B)
  let q=d?box(p,c,...mid,w,h,d):cyl(p,c,...mid,w,h,12)
  q.quaternion.setFromUnitVectors(new V(0,1,0),B.sub(A).normalize());return q
 }
 function pipe(p,c,points,r,closed=false){
  let path=new CatmullRomCurve3(points.map(q=>new V(...q)),closed)
  return part(p,new TubeGeometry(path,points.length*4,r,8,closed),c,0,0,0)
 }
 function round(p,n,fn,offset=0){for(let i=0;i<n;i++)fn(group(p,'Sector',0,0,0,offset+tau*i/n),i)}

 const tracks=[]
 function rig(obj,name,index=0){obj.userData.rig=name;obj.userData.index=index;return obj}
 function motion(g,k,v){if(g.name==='Hoist_slew')rig(g,'Derrick')}
 // A true annular section keeps the bore open. Alternating panels reveal the joint lines.
 function band(p,c,y,R,r,h,N=64){
  let g=get(['ann',R,r,h,N].join(),()=>{
   const a=h/2,t=Math.min(h*.13,(R-r)*.14,.15)
   return new T.LatheGeometry([[r,-a+t],[r+t,-a],[R-t,-a],[R,-a+t],[R,a-t],[R-t,a],[r+t,a],[r,a-t],[r,-a+t]].map(([x,y])=>new T.Vector2(x,y)),N)
  });return part(p,g,c,0,y,0)
 }
 function vents(p,x,y,z,w,count,dy,dir=0){
  let v=group(p,'Vent',x,y,z,dir);box(v,'black',0,0,0,w,count*dy,.045)
  for(let j=0;j<count;j++)box(v,'iron',0,(j-(count-1)/2)*dy,.04,w*.94,dy*.34,.083).rotation.x=-.22
 }
 const deck=group(root,'Landing_deck')
 require('./platform.cjs')({T,s,root,deck,rig,part,box,cyl,group,beam,band,skin,round,pipe,hoop,vents,PI,tau})
 let base=spec.mount/2
 // A dark recessed throat beneath both banks, shaded radially in the deck material.
 // Recess the collision floor below the court. A double return lip and
 // flared dark throat leave no bright horizon under the moving leaves.
 cyl(deck,'abyss',0,-.491,0,6.36,.106,128)
 skin(deck,'abyss',-.49,.054,5.46,6.245,tau,.129)
 band(deck,'black',-.028,6.333,6.141,.091,96)
 band(deck,'gun',.042,6.338,6.17,.072,96)
 // Sixteen telescoping sectors in three levels close UNDER the top slats.
 // Their underside cannot hang out past the outer floor, even at full stroke.
 round(deck,16,(a,i)=>{
  for(let k=0;k<3;k++){
   const g=rig(group(a,'Well iris cassette'),'Seal',i+16*k)
   let r=3.26+1.49*k
   const y=.003+.065*k
   skin(g,k%2?'iron':'gun',y-.036,y+.032,r,r,.394,1.503)
   skin(g,'trim',y+.032,y+.047,r-.02,r-.02,.364,.089)
   for(const side of [-1,1]){
    box(g,'black',side*(r-1)*.14,y+.04,r-.79,.045,.022,1.09)
    cyl(g,'nickel',side*(r-1)*.097,y+.042,r-.314,.048,.024,8)
   }
   box(g,i%4?'trim':'orange',0,y+.043,r-.464,.165,.027,.329)
  }
 },PI/16)
 // A blind collar under the lid prevents sky holes around the smallest ram.
 band(deck,'black',-.126,1.93,1.375,.086,80)
 round(deck,16,(a,j)=>{
  const q=rig(group(a,'Inner shoe'),'Slat',j)
  skin(q,'iron',.274,.462,6.16,6.16,.387,1.94)
  skin(q,'orange',.448,.561,4.411,4.411,.388,.12)
  box(q,'iron',0,.49,5.21,1.93,.34,1.23,.15)
  box(q,j%4===0?'orange':'trim',0,.698,5.32,1.52,.08,.49,.07)
  for(let k of [-1,1])cyl(q,'gun',.74*k,.685,4.92,.093,.091,6)
  box(q,'gun',0,.48,4.325,.88,.08,.261,.05)
 },PI/16)
 {
  round(deck,12,(q,i)=>{
   const leaf=rig(group(q,'Launch_cover'),'Cover',i)
   skin(leaf,i%2?'iron':'gun',.178,.214,2.22,2.22,.519,2.214)
   beam(leaf,'nickel',[0,.219,.19],[.46,.219,1.99],.009)
   box(leaf,'orange',0,.225,1.921,.53,.018,.165,.012)
  })
 }
 const height=spec.stages[s][2]
// Rear servicing arm. The optical head parks clear of the opening.
 function crane(x,z,h,l){
  const q=rig(group(root,'Hoist',x,.1,z),'MastFoot')
  // Bolted slewing pedestal, access door and sealed race.
  box(q,'black',0,-.035,0,1.73,.115,1.75,.23)
  box(q,'gun',0,.177,0,1.82,.326,1.84,.26)
  box(q,'iron',0,.76,0,1.29,1.09,1.27,.21)
  box(q,'black',0,.762,.646,.824,.714,.07,.07)
  box(q,'trim',0,.762,.694,.758,.638,.073,.06)
  vents(q,0,.804,.746,.51,5,.067)
  for(const k of [-1,1])for(const m of [-1,1]){
   cyl(q,'nickel',.698*k,.37,.676*m,.079,.084,6)
   cyl(q,'black',.313*k,.763+m*.241,.739,.029,.035,6).rotation.x=PI/2
   beam(q,'gun',[k*.781,.307,m*.389],[k*.556,.91,m*.389],.123,.194)
  }
  for(const [y,r,t,c] of [[1.208,.88,.154,'gun'],[1.32,.834,.074,'orange'],[1.417,.76,.13,'black'],[1.492,.783,.036,'nickel']])
   cyl(q,c,0,y,0,r,t,40)
  round(q,16,p=>cyl(p,'nickel',0,1.312,.852,.037,.071,6))
  let swivel=group(q,'Hoist_slew',0,h,0)
  const a=.21
  swivel.rotation.y=a
  motion(swivel,'y',[a,a,a+.22,a+.22,a])
  const H=.31*l,L=Math.hypot(H,l),boom=group(swivel,'Fabricated arm')
  boom.rotation.x=-Math.atan2(H,l)
  cyl(swivel,'iron',0,-.515,0,.815,.185,40)
  box(swivel,'black',0,-.149,-.438,1.26,.78,.762,.15)
  box(swivel,'orange',0,-.102,-.789,1.174,.516,.122,.056)
  box(boom,'gun',0,0,L/2,.69,.664,L,.112)
  box(boom,'orange',0,.331,L/2,.813,.143,L-.539,.07)
  box(boom,'iron',0,-.315,L/2,.779,.094,L-.55,.043)
  function pin(p,y,z,w,r){
   cyl(p,'gun',0,y,z,r,w,32).rotation.z=PI/2
   for(const k of [-1,1]){
    const flange=group(p,'Retainer',k*w/2,y,z)
    flange.rotation.z=-k*PI/2
    cyl(flange,'iron',0,.021,0,r*.887,.066,32)
    cyl(flange,'black',0,.061,0,r*.587,.044,24)
    cyl(flange,'nickel',0,.095,0,r*.419,.071,24)
    cyl(flange,'gun',0,.137,0,r*.209,.041,6)
    if(r>.3)round(flange,8,b=>cyl(b,'nickel',0,.072,r*.723,.036,.052,6))
   }
  }
  pin(swivel,0,0,1.22,.517)
  pin(swivel,H,l,1.012,.438)
  for(const k of [-1,1]){
   box(boom,'orange',k*.365,0,L*.5,.089,.578,L-.712,.041)
   box(boom,'gun',k*.415,.031,L*.49,.047,.27,L*.562,.023)
   box(boom,'iron',k*.444,.031,L*.49,.024,.17,L*.529,.012)
   for(let j=0;j<6;j++)for(const m of [-1,1])
    cyl(boom,'black',k*.417,m*.227,.61+(L-1.22)*j/5,.032,.046,6).rotation.z=PI/2
   for(const z of [1.1,L/2,L-1.1])box(boom,'black',k*.244,.477,z,.203,.158,.105,.037)
   for(const t of [.207,.28]){
    beam(boom,'nickel',[k*t,.484,.62],[k*t,.484,L-.556],.029)
    for(const z of [.653,L-.597])beam(boom,'iron',[k*t,.484,z-.098],[k*t,.484,z+.098],.052)
    pipe(boom,'black',[[k*t,.484,L-.565],[k*t,.447,L-.187],[k*t,.236,L+.253],[k*t,0,L+.297]],.037)
    pipe(boom,'black',[[k*t,.484,.62],[k*t,.527,.1],[k*t,.262,-.524],[k*t,.15,-.559]],.04)
   }
   // Trunnion and pinned piston rod, offset outboard of the slew race.
   const basePin=[k*.665,-.412,.574],tipPin=[k*.665,.31*l*.696-.385,l*.696]
   const along=t=>basePin.map((v,j)=>v+(tipPin[j]-v)*t)
   beam(swivel,'iron',basePin,along(.604),.128)
   beam(swivel,'nickel',along(.599),tipPin,.072)
   for(const t of [.099,.54,.612])beam(swivel,t===.54?'orange':'gun',along(t-.022),along(t+.022),.146)
   for(const [n,[x,y,z]] of [basePin,tipPin].entries()){
    box(swivel,'gun',k*.423,y+.061,z,.32,.354,.289,.071)
    pin(group(swivel,'Rod eye',k*.603,y,z),0,0,.38,.166)
   }
  }
  box(swivel,'iron',0,H-.67,l,.692,.951,.698,.126)
  for(const k of [-1,1]){
   box(swivel,'trim',k*.341,H-.731,l,.085,.497,.519,.031)
   box(swivel,'black',k*.389,H-.731,l,.026,.267,.352,.011)
   box(swivel,'ice',k*.405,H-.731,l,.015,.053,.254)
  }
  for(const [y,r,t,c] of [[1.11,.339,.16,'gun'],[1.219,.273,.077,'orange'],[1.495,.144,.51,'nickel'],[1.747,.212,.109,'black'],[1.846,.369,.106,'iron'],[1.939,.458,.117,'gold'],[2.025,.433,.057,'black'],[2.06,.301,.039,'ice']])
   cyl(swivel,c,0,H-y,l,r,t,32)
 }

 crane(10.82,-6.18,2.12,4.3)
 function catwalk(p,y,r){
  band(p,'iron',y,r,r-1.78,.24)
  for(let j of [.62,1.28])hoop(p,'orange',0,y+j,0,r-.16,.061,48)
  round(p,24,a=>{cyl(a,'gun',0,y+.62,r-.16,.066,1.35,8);if(r>6)beam(a,'gun',[0,y-1.14,r-1.87],[0,y-.1,r-.3],.115)})
 }


 if(s>=6&&family==='B'){
  const mast=group(root,'Launch_column')
  const top=height, last=s===8
  const radius=s===6?9.2:s===7?11.6:14.5
  const neck=last?256:s===7?159:96,span=neck-34, count=s===6?2:s===7?4:7
  const h=span/count
  round(mast,4,(q,i)=>{
   rig(q,'Strut',i)
   let line=[[0,.22,7.2],[0,9,7.26],[0,22,7.1],[0,34,6.164]]
   for(const y of [.41,.72])box(q,y<.5?'gun':'iron',0,y,7.2,5.12,.43,4.96,.172)
   for(let j=0;j<3;j++){
    let A=line[j],B=line[j+1]
    beam(q,'gun',A,B,4.19,3.26)
    beam(q,'white',[0,A[1],A[2]+1.48],[0,B[1],B[2]+1.48],3.72,1.21)
    box(q,'iron',0,A[1]+.36,A[2],4.63,1.31,4.6,.3)
    for(let k of [-1,1])beam(q,'nickel',[k*2.1,A[1],A[2]],[k*2.1,B[1],B[2]],.215)
   }
   box(q,'orange',0,9.39,9.55,3.5,.59,.24)
  })
  require('./stabilisers.cjs').hangers({mast,rig,group,box,cyl,beam,band,PI})
  require('./barrel.cjs')({mast,rig,group,box,cyl,beam,round,count,PI})
  // Stand-off mast and retractable umbilicals.
  // Same tower footing for all courses so the lift never skates across the deck.
  let gantry=group(mast,'Service_mast',21.8,0,-7),towerH=neck-4
  rig(gantry,'Gantry')
  // The auxiliary elevator stands beyond the circular deck. Its threaded
  // ground anchor is driven down to the local terrain before loading the mast.
  const plate=rig(group(gantry,'Mast footing'),'TowerPad')
  const stem=rig(group(gantry,'Mast leveller',0,.45,0),'TowerJack')
  box(plate,'gun',0,.156,0,5.48,.461,5.48,.286)
  box(plate,'iron',0,.424,0,5.195,.162,5.195,.173)
  cyl(plate,'black',0,.642,0,2.301,.454,16)
  cyl(plate,'orange',0,.816,0,2.362,.125,16)
  cyl(stem,'iron',0,-.5,0,2.11,1,16)
  box(gantry,'gun',0,.379,0,4.682,.748,4.682,.248)
  box(gantry,'orange',0,.661,0,4.721,.115,4.721,.093)
  for(const i of [-1,1])for(const j of [-1,1]){
   cyl(plate,'black',i*2.13,.563,j*2.13,.248,.217,12)
   cyl(plate,'nickel',i*2.13,.692,j*2.13,.152,.138,6)
   cyl(stem,'nickel',i*1.634,-.5,j*1.634,.223,1,16)
   box(gantry,'iron',i*1.566,1.527,j*1.566,.747,2.729,.747,.092)
  }
  // Identical keyed sections feed through the deck from the base magazine.
  // Short final cap samples the exact top rather than cutting a diagonal.
  for(let i=0;i<towerH;i+=6){
   const m=rig(group(gantry,'Truss cell',0,towerH-i-6,0),'Gantry',1+i/6)
   const step=6
   for(let j of [-1,1])for(let k of [-1,1]){
    box(m,'iron',j*1.56,step/2,k*1.56,.43,step,.43)
    box(m,'black',j*1.56,.34,k*1.56,.51,.32,.51)
   }
   box(m,'gun',0,.4,0,3.91,.51,3.91)
   round(m,4,(q,k)=>{
    beam(q,'iron',[-1.57,.43,1.54],[1.57,step,1.54],.2,.31)
    box(q,'orange',0,.42,1.96,2.77,.127,.057)
   })
  }
  let lift=group(gantry,'Lift',0,9,2.74)
  box(lift,'orange',0,0,0,4.15,3.32,2.41,.33)
  box(lift,'glass',0,.32,1.22,3.8,1.59,.16)
  rig(lift,'Lift');
  require('./barrel.cjs').arms({gantry,rig,group,box,cyl,beam,count,PI})
 }
 if(!detail&&s>=5)require('./crown.cjs')({s,root,rig,group,box,cyl,beam,band,round,pipe,skin,vents,PI,tau})

 // Terminal and its mechanical recorder. Stage zero reads shipboard storage.
 const consolePod=group(deck,'Records',-3.56,.138,21.81,PI)
 box(consolePod,'black',0,.65,0,1.85,1.32,1.12,.17)
 box(consolePod,'white',0,.71,0,1.81,1.18,1.14,.14)
 box(consolePod,'gun',0,1.25,.21,1.74,.17,1.13,.12)
 const panel=group(consolePod,'Display',0,1.76,-.14)
 panel.rotation.x=-.25
 box(panel,'trim',0,0,0,1.84,1.14,.39,.13)
 box(panel,'black',0,0,.21,1.67,1,.075,.09)
 box(panel,'glass',0,0,.255,1.53,.86,.03)
 for(let j=0;j<8;j++){
  box(panel,j===0?'signal':'ice',-.34+.054*(j%3),.31-.087*j,.278,.59-.09*(j%3),.021,.015)
  for(let k=0;k<3;k++)box(consolePod,'black',-.6+.155*j,1.36,.26+k*.124,.127,.045,.081)
 }
 for(let r of [.116,.249])hoop(panel,'ice',.4,0,.274,r,.012,36).rotation.x=0
 for(let k=0;k<10;k++){let a=k*tau/10;box(panel,'ice',.4+Math.sin(a)*.29,Math.cos(a)*.29,.28,.091,.075,.02).rotation.z=-a}
 for(let j of [-1,1]){vents(consolePod,.58*j,.67,.579,.454,7,.083);box(consolePod,'orange',.835*j,.63,.48,.09,.99,.13)}
 box(consolePod,'black',0,1,.587,.775,.202,.07,.04)
 require('./platform.cjs').dress({consolePod,panel,group,box,cyl,pipe,vents,PI})
 const freight=consolePod.clone(true)
 freight.position.set(-5.92,.081,-33.79)
 freight.rotation.y=0 // keyboard faces the walkable centre aisle, away from the railing
 rig(freight,'Console')
 deck.add(freight)
 // Lift track for the remote freight desk. The flush hatch stays when retracted.
 for(const k of [-1,1]){
  box(deck,'black',-5.92+k*1.39,.112,-33.79,.185,.097,1.74,.033)
  for(const u of [-.64,.64])cyl(deck,'nickel',-5.92+k*1.39,.168,-33.79+u,.056,.05,6)
  box(deck,'orange',-5.92+k*1.39,.167,-33.79,.121,.018,.74)
 }
 for(let k of [-1,1]){
  box(freight,'gun',k*1.19,1.23,0,.318,2.46,.994,.14)
  box(freight,'orange',k*1.19,1.184,.484,.264,2.032,.114,.051)
  box(freight,'signal',k*1.19,2.528,0,.223,.155,.193,.054)
 }
 const cartridge=rig(group(consolePod,'Data_cartridge',0,1,.3),'Cassette')
 box(cartridge,'orange',0,0,0,.653,.125,.65,.053)
 box(cartridge,'gun',0,.068,-.058,.51,.021,.356,.052)
 for(let j=0;j<6;j++)box(cartridge,'gold',-.2+j*.08,.069,.184,.039,.029,.1)
 box(cartridge,'ice',0,0,.33,.415,.044,.014)
 // Segment shells with a bent profile and cut seams. Independent armour pieces lock over the windings.
 function skin(p,c,y0,y1,r0,r1,angle,thick=.12){
  let pts=[[r0-thick,y0],[r0-.042,y0],[r0,y0+.043],[r1,y1-.044],[r1-.043,y1],[r1-thick,y1],[r0-thick,y0]]
  let mesh=get([y0,y1,r0,r1,angle,thick].join('s'),()=>new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(r,h)),12,-angle/2,angle))
  part(p,mesh,c,0,0,0)
 }
 function iris(p,y,r){
  cyl(p,'black',0,y,0,r,.19,64)
  const leaf=rig(group(p,'Iris',0,y+.09,0),'Iris')
  round(leaf,16,(a,i)=>{
   rig(a,'Leaf',i)
   skin(a,i%2?'iron':'gun',.01,.055,r*.97,r*.97,tau/16-.012,r*.79)
   beam(a,'nickel',[0,.062,.18*r],[.348*r,.062,.88*r],r*.006)
   cyl(a,'trim',.06*r,.07,.86*r,r*.024,.05,6)
  })
  cyl(leaf,'black',0,.031,0,r*.2,.1,24)
  band(leaf,'orange',.05,r*.19,r*.16,.08)
  band(p,'nickel',y+.087,r+.14,r-.052,.17)
 }
 if(s>=1){
  const r=1.86,h=5
  const body=rig(group(root,'Containment',0,.63,0),'Breech')
  // The drum rises on an annular ram. Its head seats inside the bottom
  // flange while the lower barrel disappears through the dark throat.
  band(body,'black',-.664,r*.824,r*.66,1.02)
  band(body,'nickel',-.224,r*.86,r*.753,.318)
  band(body,'gun',-.068,r*.994,r*.73,.19)
  band(body,'orange',-.104,r*1.004,r*.965,.043)
  round(body,12,a=>box(a,'iron',0,-.163,r*.881,.179,.347,r*.156,.032))
  band(body,'gun',(h-.88)/2,r*.876,1.552,h-.88)
  for(let [y,k,dy,c] of [[.21,1.1,.4,'iron'],[.46,1.05,.16,'black'],[.63,1.02,.21,'trim'],[h-1.47,.974,.41,'iron'],[h-1.19,.95,.11,'black'],[h-.994,.916,.25,'white']])band(body,c,y,k*r,1.544,dy)
  const cap=rig(group(root,'Sliding optical shutter',0,5,0),'TopPlate')
  iris(cap,.096,1.548)
  band(cap,'orange',.092,1.73,1.56,.071)
  round(cap,16,g=>{
   box(g,'iron',0,.072,1.618,.246,.13,.139,.024)
   cyl(g,'nickel',0,.152,1.617,.058,.044,6)
  })
  for(let k=0;k<10;k++){
   let y=.84+k*(h-2.65)/10
   band(body,'iron',y,r*.95,r*.862,(h-2.65)*.084)
   if(k%3===1)band(body,'black',y+.075,r*.967,r*.842,.065)
  }
  for(let y of [1.13,h-1.99]){band(body,'gun',y,r*1.035,.86*r,.21);band(body,'nickel',y+.111,r*1.037,r,.03)}
  round(body,12,(a,i)=>{
   box(a,'black',0,h-1.115,.927*r,.34,.566,.26,.052)
   box(a,i%3?'trim':'orange',0,h-1.105,.927*r+.135,.198,.39,.038)
   cyl(a,'iron',0,h-.842,.833*r,.077,.098,6)
   box(a,'black',0,.447,r*1.06,.3,.43,.22,.049)
   for(let k of [-1,1])cyl(a,'nickel',k*.233,.28,r*1.108,.061,.074,6).rotation.x=PI/2
  })
  round(root,8,(a,i)=>{
   const q=rig(group(a,'Curtain',0,.61,0),'Shield',i)
   let w=i%2===0?.48:.282
   for(let k of [-1,1]){
    let edge=group(q,'Panel return',0,0,0,k*w*.43)
    box(edge,'trim',0,(h-1.2)*.5,r*1.019,.046,h-2.94,.046)
    for(let t of [1.003,(h-1.2)*.5,h-2.235])cyl(edge,'gun',0,t,r*1.025,.043,.078,6).rotation.x=PI/2
   }
   // Three shingled runners per sector. Their matching bearing steps
   // let the upper course slide over the lower without stretching it.
   for(let j=0;j<3;j++){
    const leaf=rig(group(a,'Drum louvre',0,1.445+j*.704,0),'Shield',8+3*i+j)
    const R=1.918+j*.081
    skin(leaf,'white',0,.728,R,R,w,.065)
    skin(leaf,'iron',.675,.721,R+.01,R+.01,w*.94,.022)
    for(const k of [-1,1]){
     const rail=group(leaf,'Runner',0,0,0,w*.395*k)
     cyl(rail,'iron',0,.344,R+.016,.022,.619,10)
     for(const y of [.082,.614])cyl(rail,'nickel',0,y,R+.04,.031,.041,6).rotation.x=PI/2
    }
    if(i%2===0){
     box(leaf,'gun',0,.35,R+.021,.184,.617,.052,.02)
     box(leaf,j===2?'orange':'ice',0,.35,R+.054,.057,.489,.014)
    }
   }
   skin(q,'trim',h-2.01,h-1.38,2.08,r*.944,w)
  },PI/8)
  if(!detail)require('./receiver.cjs')({s,root,rig,group,box,cyl,beam,band,round,pipe,skin,vents,PI,tau})
 }

 // Fixture coordinates use a 78 cm gauge. A 39 cm radius gauge ball must
 // pass between the jaws and sit clear of the annular bearing.
 for(let i=0;i<(s>=5?8:s);i++){
  const angle=[0,PI/8,PI*5/8,PI*9/8,PI*13/8,PI*3/8,PI*7/8,PI*11/8][i]
  const y=[3.27,6,8.55,11.53,22,30.7,30.7,30.7][i]
  const z=[2.22,3.26,3.91,4.41,5.91,5.91,5.91,5.91][i]
  const a=group(root,'Reflector',0,0,0,angle)
  // In V the three later ports are already physically present and capped.
  // The travelling carriage runs on these ways, behind two hinged leaves.
  if(i>0){
   const seat=rig(group(a,'Recessed cell well',0,y,z),'Hatch',i)
   for(const k of [-1,1]){
    box(seat,'iron',k*.97,0,-.414,.18,1.746,1.121,.062)
    box(seat,'gun',0,k*.804,-.407,1.964,.129,1.095,.048)
    box(seat,'orange',0,k*.804,.156,1.55,.045,.065)
    cyl(seat,'nickel',k*.984,0,.244,.06,1.73,14)
    // Twin bearing rails run under the carriage flange. No hose or
    // tailstock projects through the back when the cartridge retracts.
    for(const y of [-.122,.122]){
     box(seat,'iron',k*.806,y,-.42,.165,.084,.994,.022)
     box(seat,'nickel',k*.724,y,-.42,.024,.066,.994,.01)
    }
    for(const end of [-1,1]){
     cyl(seat,'gun',k*.984,end*.764,.244,.09,.206,16)
     cyl(seat,'orange',k*.984,end*.804,.244,.095,.052,16)
    }
    const door=rig(group(a,'Cell armour door',0,y,z),'Hatch',i+(k===1?20:10))
    box(door,'gun',-k*.486,0,0,.974,1.706,.094,.042)
    box(door,'trim',-k*.487,0,.048,.861,1.555,.062,.046)
    box(door,'iron',-k*.472,0,-.054,.878,1.555,.039,.018)
    for(const side of [-1,1]){
     box(door,'black',-k*.464,0,.094*side,.438,1.396,.042,.02)
     for(let j=-3;j<=3;j++)box(door,'iron',-k*.464,j*.168,.118*side,.321,.088,.036,.011)
     box(door,'orange',-k*.837,0,.091*side,.075,1.437,.045)
    }
   }
   box(seat,'black',0,0,-.951,1.981,1.705,.108,.042)
   const bite=[0,.44,.50,.49,.92,.92,.92,.92][i]
   for(const k of [-1,1])box(seat,'gun',0,.398*k,-.97-bite*.5,.294,.237,bite,.04)
  }
  if(i>=s)continue
  const g=rig(group(a,'Cell',0,y,z),'Mirror',i)
  cyl(g,'black',0,0,.011,.697,.123,48).rotation.x=PI/2
  if(!i)cyl(g,'iron',0,0,-.152,.567,.295,48).rotation.x=PI/2
  for(const [r,d,t,c] of [[.683,.138,.11,'iron'],[.652,.113,.18,'trim'],[.631,.157,.294,'gun']]){
   const bearing=band(g,c,0,r,.439,d)
   bearing.rotation.x=PI/2
   bearing.position.z=t
  }
  hoop(g,'nickel',0,0,.361,.611,.048).rotation.x=0
  hoop(g,'ice',0,0,.396,.498,.018).rotation.x=0
  for(let j=0;j<12;j++){let ang=tau*j/12;cyl(g,'black',.544*Math.sin(ang),.544*Math.cos(ang),.364,.029,.058,6).rotation.x=PI/2}
  // The game mounts the native Early Access artifact at (0,0,.506).
  for(let k of [-1,1]){
   box(g,'iron',k*.563,0,.389,.198,.318,.654,.064)
   box(g,'orange',k*.493,0,.622,.143,.211,.292,.035)
   for(let f of [-1,1])cyl(g,'gun',k*.493,f*.064,.775,.026,.029,6).rotation.x=PI/2
  }
 }
 if(detail){
  root.clear()
  require('./detail.cjs')({T,s,root,rig,part,box,cyl,ball,group,beam,band,skin,round,pipe,hoop,vents,height,PI,tau})
  require('./outriggers.cjs')({T,s,root,rig,part,box,cyl,group,beam,pipe,band,vents,PI,tau})
 }
 return {root,mats}
}
