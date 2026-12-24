'use strict'
const fs=require('fs'),path=require('path'),M=require('./mesh.cjs'),{raw,png,make:atlas}=require('./finish.cjs'),{render}=require('./studio.cjs')
const {box:B,beam,cyl:C,rod,pipe,ring,turn,place,X,Y,Z,O,around,xy,face,add,mul,sub,unit,cross,PI}=M,pair=[-1,1]
function make(key,fn,body=false){
 const m=M.stockFinish(()=>M.extract(fn))
 M.save(key,m,body?[]:null)
 return m
}
// Tangent quarter rounds on layered, tapering ceramic shells.
function shell(rows,col){
 let prev
 for(let [z,x,y,w,d,r,paint=col] of rows){
  let row=[]
  const steps=14
  for(let j=0;j<4;j++)for(let i=0;i<=steps;i++){
   let a=(j+i/steps)*PI/2
   row.push([x+(j===0||j===3?1:-1)*(w/2-r)+r*Math.cos(a),y+(j<=1?1:-1)*(d/2-r)+r*Math.sin(a),z])
  }
  if(!prev)face(row,col,[0,0,-1])
  else row.forEach((p,i)=>{
   let k=(i+1)%row.length
   const q=[prev[i],prev[k],row[k],p]
   const normal=j=>{
    const a=(Math.floor(j/(steps+1))+j%(steps+1)/steps)*PI/2
    const radial=xy(a,1),rise=sub(row[j],prev[j])
    return unit(add(mul(radial,rise[2]),[0,0,-M.dot(radial,rise)]))
   }
   const na=normal(i),nb=normal(k)
   face(q,paint,[na,nb,nb,na])
  })
  prev=row
 }
 face(prev,col,Z)
}
function pod(x,y,z,w,d,h,r,c){
 const l=Math.min(1.25,h*.18,r*.37)
 shell([[z-h/2,x,y,w-2*l,d-2*l,r-l],[z-h/2+l,x,y,w,d,r],[z+h/2-l,x,y,w,d,r],[z+h/2,x,y,w-2*l,d-2*l,r-l]],c)
}
function bolt(p,ax=Y,r=1){
 C(p,r*1.42,.44*r,0,ax,12)
 C(p,r,.85*r,3,ax,6)
}
function arc(p,r,w,h,start,end,c){
 let n=Math.ceil((end-start)*20)
 for(let j=0;j<n;j++){
  let a=start+(end-start)*j/n,b=start+(end-start)*(j+1)/n
  let v=[a,b].map(t=>[[r-w,-h/2],[r,-h/2],[r,h/2],[r-w,h/2]].map(([q,z])=>add(p,xy(t,q,z))))
  for(let i=0;i<4;i++)face([v[0][i],v[1][i],v[1][(i+1)%4],v[0][(i+1)%4]],c)
  if(!j)face(v[0],c,xy(a-PI/2))
  if(j===n-1)face(v[1],c,xy(b+PI/2))
 }
}
function bolts(p,r,n,ax=Z){
 around(n,t=>bolt(add(p,xy(t,r)),ax,.88))
}
function panel(x,y,z,number){
 place([x,y,z],X,-.22,()=>{
  B(0,0,0,34,6,17,1,2)
  B(0,-3.1,0,30,1,13,3,.4)
  B(0,-3.8,0,28,.7,11,0,.3)
  for(let j=0;j<11;j++)B(-11+j*1.3,-4.21,-2,.8,.18,j<7?3:1,j<7?13:3)
  B(-5,-4.22,2.4,13,.21,.45,9)
  for(let k=0;k<number;k++)B(6+k*2.5,-4.2,0,1.55,.23,6,6,.07)
  for(let s of pair)bolt([s*15.8,-3,0],Y,.6)
 })
}
function dock(x,y,z){
 B(x,y+15,z-15,16,20,13,1,1.5)
 C([x,y,z-25],18,8,1,Z,48,0,1.4)
 C([x,y,z-20],16,3,3,Z,48,10,.4)
 C([x,y,z-19],9,3,0)
 for(let s of pair)C([x+s*5,y,z-17],1.4,4,11)
 B(x,y+15,z,18,8,53,2,2)
 for(let s of pair)C([x+s*7,y+11,z],1.8,48,3)
}
const pack=make('FieldMotor',()=>{
 turn(O,Z,[[-19,0],[-19,11],[-17,13,4],[-14,13],[-13,11],[-12,11,13],[-11,13],[-8,13,3],[-7,11], [10,11],[11,14,3],[16,14,5],[18,12,4],[18,0,1]],1,80)
 for(let z=-5;z<=9;z+=2.3)C([0,0,z],11.6,1,10,Z,36,10.8)
 around(6,(a,i)=>{
  arc([0,0,1],13.7,2.1,17,a+.1,a+.86,5)
  arc([0,0,1],12.6,.85,14,a+.89,a+1,13)
 })
 C([0,0,18.5],8,1.5,0,Z,32)
 ring([0,0,19.4],Z,6.2,.52,13)
 bolts([0,0,18],10,6)
 pipe([[-11,0,16],[-11,0,24],[11,0,24],[11,0,16]],1.6,2,3)
 rod([-7,0,24],[7,0,24],2,0)
})
if(require.main!==module)module.exports={make,shell,pod,bolt,bolts,arc,panel,dock,pack,skid,tray,hose}
else buildBenches()
function buildBenches(){
const prefix=path.basename(path.dirname(raw))==='OTDrill'?'Bench':'Field'
const roll=make('FieldRoll',()=>{
 C(O,12,59,2,Y,40);C(O,5,75,3,Y)
 for(let j=-3;j<=3;j++)place([0,8*j,0],Y,j*.24,()=>{
  C(O,13,6.8,3,Y,24,11.5,.4)
  around(8,a=>place(O,Y,a,()=>B(13.6,0,0,3.7,6.1,4.2,4,.6)))
 })
})
const pot=make('FieldPot',()=>{
 turn(O,Z,[[-22,0],[-22,17],[-19,21],[-11,24],[14,24],[16,26,3],[20,26],[22,24,4],[22,20,17],[20,19,14],[-14,16,17],[-16,0]],1,56)
 for(let z=-11;z<15;z+=4)ring([0,0,z],Z,24,1.63,10,48,8)
 C([0,0,6],18.6,2,14,Z,40)
 for(let s of pair)C([s*31,0,0],6,17,2,X,24)
 B(0,-27,19,12,8,4,17,1)
 around(6,a=>arc([0,0,1],26.3,1.2,27,a+.2,a+.7,2))
})
const ram=make('FieldRam',()=>{
 C([0,0,27],9,44,3,Z,36);C([0,0,8],14,6,1,Z,36,0,1)
 C([0,0,5],15,.9,13,Z,40)
 pod(0,0,1.8,40,29,5,5,3)
 for(let s of pair)C([s*17,0,15],2.2,25,4)
})
const drum=make('FieldWinder',()=>{
 C([0,0,11],11,18,10,Z,32)
 for(let i=0;i<8;i++)ring([0,0,4+i*2],Z,11.4,.9,10)
 for(let z of [2,21])C([0,0,z],15,2,2,Z,32,4)
 C([0,0,12],4,24,3);B(7,0,23,11,3,2,6,.4)
})
make('FieldMixer',()=>{
 C([0,0,9],19,18,3,Z,32,17)
 C([0,0,11],17,1,30,Z,32)
 C([0,0,19],2,23,1);B(0,0,13,29,4,3,6,.4)
})
make('FieldPour',()=>C([0,0,-.5],1.3,1,14,Z,12))
make('FieldBlank',()=>pod(0,0,1.5,26,16,3,4,4))
make('FieldStock',()=>{for(let i=0;i<4;i++)place([i%2*9-4.5,i<2?-7:7,0],X,i*.7,()=>C(O,6,8,i%2?17:2,Y,5,0,1))})
const W=1620,H=560,plate=Buffer.alloc(W*H*4,255)
let col=0
for(let kind of ['Crusher','Furnace','Press']){
 const furnace=kind==='Furnace',crusher=kind==='Crusher'
 const core=furnace?[44,-35,60]:crusher?[57,-35,65]:[55,-28,60]
 let m=make(prefix+kind,()=>{
  if(crusher){
   for(let s of pair){
    skid(s*59,0,112)
    shell([[13,s*59,0,19,78,8],[24,s*55,0,31,93,10],[59,s*54,10,37,79,12],[95,s*51,12,32,74,10],[108,s*50,16,23,58,9]],1)
    // Secondary boot ends above the louvres. A recessed gasket joins the primary cheek.
    shell([[21,s*62,0,21,77,8],[28,s*63,0,26,82,10],[51,s*63,9.5,26,67,8],
     [51.6,s*63,9.8,25,66,8,1],[52.4,s*63,10,25,66,8,1],
     [53,s*63,10.3,26,66,8,6],[57,s*63,12,26,63,8,6],
     [93,s*58,13,26,67,8,6],[101,s*56,16,19,55,8,6]],5)
    // Flush vent cassette, with a contiguous dark recess under the louvres.
    B(s*76.3,8,39,3,43,19,2,1.25)
    B(s*77.9,8,39,1,39,15,0,.35)
    for(let i=-4;i<=4;i++)B(s*78.7,8+i*4,39,1.1,1.6,12,3,.35)
    for(let v of pair)bolt([s*78,8+v*18,39],X,1)
    B(s*76.2,8,55,1.75,39,3,5,.6)
    for(let i=0;i<3;i++)C([s*71,8,78],18-i*4,6+i*1.6,[2,3,1][i],X,40,0,1)
    ring([s*76,8,78],X,7,.7,13)
    C([s*76,8,78],5,2,3,X,8)
    hose([[s*52,31,22],[s*51,49,28],[s*45,50,91],[s*44,34,92]],2)
    for(let i=0;i<2;i++){
     let x=s*(39+i*4)
     rod([x,-25,58],[x,-20,103],1.5,i?10:3)
    }
    B(s*34,0,86,5,70,44,2,1)
    place([s*39,0,115],Y,s*.46,()=>B(0,0,0,4,70,38,3,.8))
    B(s*47,0,132,6,78,5,6,1)
   }
   pod(0,0,37,136,84,17,13,6)
   tray(0,-41,50)
   pod(0,1,66,99,81,10,11,1)
   for(let s of pair){
    B(0,s*32,88,74,5,46,2,1)
    B(0,s*35,86,73,3,36,1,1)
    for(let t of pair){
     let x=16*t
     C([x,s*37,87],14,4,3,Y,32,0,1)
     C([x,s*39,87],11,3,0,Y,32,0,.4)
     C([x,s*41,87],7,3,2,Y,8)
     ring([x,s*42,87],Y,8.9,.55,9)
     for(let a of pair)for(let b of pair)bolt([x+a*11,s*37,87+b*11])
    }
    place([0,s*36,117],X,-s*.21,()=>{
     B(0,0,0,94,4,30,2,1)
     B(0,s*3,0,90,3.3,25,6,1.3)
     B(0,s*5,0,44,1.5,14,1,.7)
     for(let j=-5;j<=5;j++)B(j*3.3,s*5.9,0,1.1,.6,8,j===0?6:3)
     for(let t of pair)for(let k of pair)bolt([t*40,s*5,k*8])
     B(0,0,15,99,8,5,1,.9)
     B(0,s*4,15,75,1,1.2,13)
    })
   }
   B(-54,-29,65,24,17,16,2,2)
   panel(-54,-38,66,1)
  }else if(furnace){
   around(3,a=>place(O,Z,a+PI/2,()=>{
    skid(0,50,43)
    beam([0,56,12],[0,28,50],19,16,2,3)
    for(let s of pair)rod([s*10,58,14],[s*10,34,47],2,3)
    B(0,56,20,18,11,9,6,1.7)
   }))
   turn(O,Z,[[21,0],[21,25],[24,33,3],[29,35],[34,35],[37,46,3],[46,48,1],[49,47,4],[50,45,1],[51,45,13],[54,46,1],[57,46],[61,40,5],[61,0]],2,64)
   around(12,a=>arc([0,0,42],48.8,2.5,7,a+.02,a+.49,6))
   for(let z of [63,67,71,75])ring([0,0,z],Z,32,1.7,10,48)
   C([0,0,70],31,22,2,Z,48)
   C([0,0,81],34,3,14,Z,48,23)
   C([0,0,82],24,4,1,Z,48)
   for(let s of pair){
    shell([[46,s*39,0,19,38,7],[57,s*43,0,22,49,9],[117,s*42,0,21,39,8],[147,s*35,5,16,37,6]],2)
    shell([[60,s*47,0,15,40,6],[69,s*49,0,18,44,7],[123,s*48,0,17,43,7],[142,s*41,4,13,34,5]],5)
    place([s*57.8,0,82],Y,-s*.028,()=>{
     B(0,0,0,3,30,24,2,1)
     B(s*1.4,0,0,1,26,20,0,.35)
     for(let i=-3;i<=3;i++)B(s*2.05,0,i*2.6,.95,23,1.1,3,.26)
     B(s*1.4,0,-14,1.1,27,2.7,6,.4)
    })
    pod(s*39,3,149,14,24,17,5,1)
    for(let z of [146,150,154])B(s*39,-9,z,9,1,1.2,3)
    C([s*44,0,118],16,32,1,X,48,0,2)
    C([s*61,0,118],13,3,3,X,40,0,1)
    C([s*63,0,118],10,2,0,X,32)
    C([s*64,0,118],6,2,6,X,10)
    for(let j of pair)hose([[s*40,j*15,59],[s*40,j*28,74],[s*37,j*30,108],[s*37,j*17,116]])
    for(let i=0;i<3;i++)arc([0,0,85+i*14],40,6,10,(s>0?.5:2.04),(s>0?1.09:2.62),3)
   }
   for(let i=0;i<3;i++)arc([0,0,162],42,11,8,i*2.094+.025,(i+1)*2.094-.025,6)
   C([0,0,157],41,4,1,Z,64,30);C([0,0,166],40,2,3,Z,64,31)
   ring([0,0,167],Z,32,.75,14,64)
   bolts([0,0,167],36,15)
   tray(0,-44,57)
   pod(0,-35,69,28,16,5,4,3);pod(0,-35,72,24,12,2,3,0)
   for(let s of pair)B(s*12,-35,73,1,10,2,6)
   for(const x of [-31,-9]){
    B(x,-31,34,5,27,8,2,.8)
    B(x,-42,34,7,4,13,3,.7)
   }
   panel(-20,-46,34,2)
  }else{
   for(let s of pair)skid(s*53,0,104)
   pod(0,0,27,140,89,28,16,6)
   pod(0,3,42,138,81,6,12,3)
   tray(-8,-43,30)
   shell([[43,0,31,106,30,11],[56,0,33,95,37,14],[108,0,35,66,34,13],[141,0,20,74,58,15],[150,0,11,76,73,18]],1)
   for(let s of pair){
    shell([[43,s*44,25,23,33,9],[54,s*44,27,27,42,10],[111,s*30,32,21,38,8],[139,s*33,16,23,61,9],[148,s*32,10,19,68,8]],5)
    place([s*48,30,78],Y,-s*.29,()=>{
     B(0,0,0,4.6,28,34,2,1.5)
     B(s*2.3,0,0,1,23,28,0,.4)
     for(let j=-3;j<=3;j++)B(s*2.9,0,j*3.65,1.3,20,1.6,3,.4)
     B(s*2.1,0,20,1.6,24,3,6,.65)
    })
    rod([s*28,7,46],[s*28,7,134],3.1,3)
    for(let z of [54,124])C([s*28,7,z],5,15,2)
    hose([[s*46,19,49],[s*51,10,73],[s*45,10,124],[s*29,6,137]],2)
   }
   pod(0,-7,51,83,65,13,10,2)
   C([0,-12,59],29,6,3,Z,48,0,1)
   C([0,-12,63],25,4,1,Z,48);bolts([0,-12,65],22,12)
   C([0,-12,65],19,3,3,Z,40)
   turn([0,-12,0],Z,[[104,0],[104,13],[108,17,4],[112,17,0],[115,24,3],[123,25,1],[125,25,13],[128,29,1],[142,32,6],[151,32,6],[154,30,4],[155,0,2]],2,56)
   C([0,-12,156],25,4,1,Z,48);ring([0,-12,158],Z,21,.9,13,48)
   bolts([0,-12,158],16,10)
   for(let j=0;j<10;j++)B(0,-23+j*2.4,159,20,1.1,2,3,.4)
   panel(0,-44,139,3)
  }
  dock(...core)
  B(core[0],core[1]+14,core[2]-24,20,29,12,1,2)
 },true)
 M.merge(m,pack,core)
 if(crusher)for(let s of pair)M.merge(m,roll,[16*s,0,87])
 if(furnace)M.merge(m,pot,[0,0,118])
 if(kind==='Press'){M.merge(m,ram,[0,-12,95]);M.merge(m,drum,[0,-12,66.5])}
 m.atlas=atlas(false)
 const eye=[1.13,-2,1.06]
 for(let w of [256,600])fs.writeFileSync(path.join(w===256?raw:path.dirname(raw),(w===256?'I_'+prefix:'Preview')+kind+'.png'),png(w,w,render(m,w,eye,2,.9)))
 m.refined=true
 const img=render(m,540,[.98,-2,1.01],2,.886)
 for(let j=0;j<H;j++)for(let i=0;i<540;i++){
  const u=(i-270)/270,v=(j-280)/280
  const shade=212+11*v-6*u*u-80*Math.exp(-2.9*u*u-85*(v-.708)**2)
  const a=4*((j-9)*540+i),b=4*(j*W+540*col+i),alpha=(img[a+3]||0)/255
  for(let k=0;k<3;k++)plate[b+k]=Math.round((img[a+k]||0)*alpha+(shade+k*3)*(1-alpha))
 }
 ++col
 console.log(kind,m.tri.length,M.bounds(m).size)
}

fs.writeFileSync(path.join(path.dirname(raw),'Workshop.png'),png(W,H,plate))

}
function skid(x,y,len){
 pod(x,y,4,24,len,8,9,0);pod(x,y,9,25,len-3,6,9,3)
 pod(x,y,14,23,len-8,7,8,1)
 for(let s of pair){
  B(x,y+s*(len/2-1.6),8.7,10,.85,1.5,13)
  for(let t of pair)bolt([x+t*6,y+s*(len/2-12),17.5],Z,1.4)
 }
}
function tray(x,y,z){
 pod(x,y+14,z,65,30,24,6,0)
 B(x,y-2,z,61,5,20,2,1.8)
 B(x,y-5,z,56,2,15,5,.8)
 B(x,y-6,z+1,37,1.7,7,1,.8)
 B(x,y-7,z+1,29,1.4,3,0,.6)
 B(x,y-8,z+2,26,1,1,13)
 for(let s of pair){
  bolt([x+24*s,y-6,z-4]);bolt([x+24*s,y-6,z+4])
  B(x+20*s,y-6.4,z,2,.9,11,6)
 }
}
function hose(nodes,r=1.5){
 pipe(nodes,r,0,5,12)
 for(let i of [0,nodes.length-1]){
  const p=nodes[i],v=unit(sub(nodes[i?i-1:1],p))
  C(add(p,mul(v,2)),r*1.6,5,3,v,12)
  C(add(p,mul(v,4)),r*1.7,1,6,v,12)
 }
}
