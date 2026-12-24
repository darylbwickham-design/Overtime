// A self-erecting reflector cradle. Eight knuckle chains share two carriages.
// The heads and the folded strip armour ride radial dovetails in those carriages.
module.exports=({s,root,rig,group,box,cyl,beam,band,round,pipe,skin,vents,PI,tau})=>{
 const heights=[0,5,7,10,16,34],radii=[0,1.86,2.22,2.95,3.52,5.19]
 for(let n=2;n<=Math.min(s,5);n++){
  const y=heights[n-1],h=heights[n]-y,r=radii[n],R=r*.936
  const count=n===5?8:n===4?4:2,L=(h-.50)*1.004/count
  const rows=[0,0,3,4,6,10][n],pitch=(h-.5)/rows
  const head=rig(group(root,'Thrust ring',0,y+h,0),'Race',n)
  // export.cjs places the same ring on the return carriage
  for(const [c,d,a,t] of [['gun',-.19,.482,.112],['nickel',-.115,.47,.023],['orange',-.074,.466,.038]])
   band(head,c,d,a,.326,t)
  round(head,16,(a,i)=>{
   cyl(a,'black',0,-.061,.389,.041,.027,12)
   cyl(a,'nickel',0,-.037,.389,.028,.03,6)
  })
  for(let j=0;j<rows;j++){
   const foot=rig(group(root,'Nested guide sleeve',0,y+.25+pitch*j,0),'JackBody',10*j+n)
   const outer=.341-.018*j
   band(foot,'iron',pitch*.5,outer,outer-.014,pitch+.065,32)
   band(foot,'orange',pitch,outer+.008,outer-.011,.036,32)
  }
  // Two interleaving circumferential banks, each with three overlapping
  // steel jacket courses. Rolled rebates carry the winding covers.
  round(root,16,(sector,i)=>{
   const H=(h-.50)/3
   for(let j=0;j<3;j++){
    const a=rig(group(sector,'Wound jacket',0,y+.25+H*j,0),'JackBody',n+10*(20+i+16*j))
    const radius=r*.746-j*.051-(i%2)*.024
    const theta=PI/8-.002
    skin(a,'black',-.044,H+.044,radius,radius,theta,.034)
    const rings=n===5?10:n===4?5:3
    for(let k=0;k<rings;k++){
     const Y=H*k/rings, step=H/rings
     skin(a,k%3?'iron':'gun',Y+.012,Y+step-.011,radius+.031,radius+.031,PI/8-.003,.041)
     box(a,k===0?'orange':k%2?'black':'nickel',0,Y+step*.79,radius+.033,.188*r,.022,.023)
    }
    for(const k of [-1,1]){
     const f=group(a,'Joint return',0,0,0,k*.16)
     box(f,'gun',0,H*.5,radius+.03,.056,H-.04,.037)
     for(const z of [.09,H-.09])cyl(f,'nickel',0,z,radius+.049,.021,.012,6).rotation.x=PI/2
    }
   }
  },PI/16)
  // Double-shear hinges. Each link's end is an open fork for the next eye.
  round(root,8,(sector,i)=>{
   for(let k=0;k<count;k++){
    const p=rig(group(sector,'Knuckle link',0,y+.25+k*(h-.50)/count,R),'Knee',n*100+i*10+k)
    const w=.302
    box(p,'gun',0,L*.5,0,w,L-.184,.127,.033)
    for(const side of [-1,1]){
     box(p,'iron',side*.111,L-.088,0,.067,.198,.111,.023)
     cyl(p,'nickel',side*.151,L*.47,0,.018,L*.632,12)
     cyl(p,'iron',side*.151,L*.264,0,.024,L*.252,12)
     for(const d of [.159,L-.159])
      cyl(p,'gun',side*.095,d,.114,.022,.019,6).rotation.x=PI/2
    }
    box(p,'gun',0,.071,0,.134,.152,.095,.022)
    box(p,k%2?'trim':'white',0,L*.5,.083,w*.91,L-.239,.053,.024)
    box(p,'black',0,L*.5,.112,w*.36,(L-.25)*.695,.012)
    box(p,i%2?'orange':'ice',0,L*.5,.12,w*.105,(L-.25)*.441,.009)
    for(const d of k===count-1?[0,L]:[0]){
     cyl(p,'iron',0,d,0,.082,.324,24).rotation.z=PI/2
     for(const side of [-1,1]){
      cyl(p,'orange',side*.166,d,0,.063,.026,20).rotation.z=PI/2
      cyl(p,'black',side*.186,d,0,.039,.019,6).rotation.z=PI/2
     }
    }
   }
   // Captive bearing shoes and overlapping radial rails at the head and heel.
   for(const up of [0,1]){
    const v=up?-1:1,seat=.25+up*(h-.50)
    const pad=rig(group(sector,'Bearing saddle',0,y+seat,R),'Spine',n+10*(i+8*up))
    for(const sign of [-1,1]){
     box(pad,'iron',sign*.208,-v*.051,0,.053,.242,.179,.022)
     cyl(pad,'nickel',sign*.225,0,0,.056,.082,16).rotation.z=PI/2
    }
    box(pad,'gun',0,-v*.165,0,.468,.085,.292,.031)
    box(pad,'orange',0,-v*.157,.15,.314,.055,.016)
    const rails=n===5?5:n===4?4:3
    for(let t=0;t<rails;t++){
     const len=(R-.36)/rails+.046
     const a=rig(group(sector,'Dovetail',0,y+seat-v*(.118+.032*t),.36+len/2+t*(len-.046)),'Spine',n+10*(20+i+8*(up+2*t)))
     const overlap=t===rails-1?0:[0,0,.236,.151,.228,0][n]
     box(a,t%2?'iron':'gun',0,0,overlap*.5,.205,.034,len+overlap)
     box(a,'nickel',0,0,.25*len,.102,.039,.113)
    }
   }
  })
  // Eight cassettes of inset, ribbed coat plates. The polished smaller plates
  // run inside the next larger one, in the gaps between the knee chains.
  round(root,8,(sector,i)=>{
   for(let j=0;j<rows;j++){
    const d=r*.905-j*.072, w=[0,0,.543,.71,.948,1.26][n]-.023*j
    const id=n+10*(120+i+8*j)
    const p=rig(group(sector,'Armour slide',0,y+.25+pitch*(j+.5),d),'Spine',id)
    // Two real, captive returns folded over the face of each runner.
    // The hinge barrel is part of the runner. Each cheek has its own pin.
    const height=pitch-.069
    for(const sign of [-1,1]){
     const x=w*.428*sign
     const wing=rig(group(sector,'Folding cheek',0,y+.25+pitch*(j+.5),d),'Scute',id+(sign>0?10000:0))
     const width=w*.387
     for(const u of [-1,1]){
      const z=u*(height*.35)
      box(p,'gun',x,z,.061,.066,.053,.084,.011)
      cyl(p,'orange',x,z,.103,.033,.048,12)
     }
     cyl(wing,'nickel',0,0,0,.019,height,12)
     box(wing,'gun',sign*width*.5,0,0,width,height,.036,.014)
     box(wing,i%2?'iron':'trim',sign*width*.508,0,.023,width*.864,height-.047,.021,.009)
     box(wing,'black',sign*width*.817,0,.039,.027,height*.795,.013)
     box(wing,j%3===0?'orange':'nickel',sign*width*.815,-height*.107,.049,.02,height*.442,.009)
     for(const u of [-1,1]){
      box(wing,'iron',sign*width*.51,u*height*.29,-.022,width*.91,.027,.018)
      cyl(wing,'gun',sign*width*.258,u*height*.32,.039,.017,.014,6).rotation.x=PI/2
     }
    }
    box(p,'gun',0,0,0,w,pitch+.081,.032,.009)
    box(p,'iron',0,0,.019,w*.947,pitch-.025,.014,.005)
    const vent=j===Math.floor(rows*.5),white=i%2===0||n===5
    const c=white?'white':j%3===0?'trim':'iron'
    box(p,c,0,.018,.031,w*.79,pitch-.112,.017,.005)
    if(vent){
     box(p,'black',0,0,.042,w*.47,(pitch-.128)*.544,.01)
     for(let k=0;k<4;k++)box(p,k||i%2?'iron':'ice',0,(k-1.5)*(pitch-.128)*.121,.049,w*.409,(pitch-.128)*.062,.007)
    }else if(j>0&&j<rows-1){
     box(p,'black',0,.017,.042,w*.178,pitch-.118,.01)
     box(p,i%2?'ice':'nickel',0,.017,.049,w*.073,pitch-.142,.007)
    }else{
     box(p,'gun',0,0,.042,w*.33,.084,.01)
     box(p,'orange',0,0,.049,w*.234,.052,.008)
    }
    for(const sign of [-1,1]){
     box(p,'nickel',sign*w*.435,0,.031,.024,pitch-.051,.017)
     for(const u of [-1,1])cyl(p,'gun',sign*w*.328,u*(pitch-.19)*.5,.046,.022,.009,6).rotation.x=PI/2
    }
    box(p,j%2?'gun':'iron',0,-.5*pitch+.039,.031,w*.755,.022,.011)
    // Turned-in end shoes tie the first and last shutters into the jacket.
    if(j===0||j===rows-1){
     const side=j===0?-1:1,bite=d-r*.746+(j?.103:0)
     const edge=side*(pitch*.5+.044)
     box(p,'iron',0,edge,-bite*.5,w*.703,.092,bite+.056,.035)
     box(p,'gun',0,edge,.037,w*.975,.117,.101,.024)
     box(p,'orange',0,edge,.09,w*.792,.063,.015)
     for(const sign of [-1,1])cyl(p,'nickel',w*.436*sign,edge,.096,.029,.027,6).rotation.x=PI/2
    }
   }
  },PI/8)
 }
 require('./socket.cjs')({s,root,rig,group,box,cyl,beam,band,round,pipe,skin,vents,PI,tau})
}



