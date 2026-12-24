'use strict'
const fs=require('fs'),path=require('path'),M=require('./mesh.cjs'),{raw,png}=require('./finish.cjs'),{render}=require('./studio.cjs')
const {box:B,cyl:C,ring,place,around,xy,X,Y,Z,O,PI,face,add,mul,unit,cross,sub}=M,ends=[-1,1]
const {ids,tile,sheet}=require('./Stockroom/catalogue.cjs')
const atlas=require('./Stockroom/alloys.cjs')(),models=[]
function stock(id,build,eye=[.84,-1.7,1.1]){
 const m=M.stockFinish(()=>M.extract(build)),{centre,lo,size}=M.bounds(m)
 m.v=m.v.map(v=>M.mul(M.sub(v,[centre[0],centre[1],lo[2]]),48/Math.max(...size)))
 M.save('P_V3_'+id,m)
 m.atlas=atlas;m.refined=true
 const index=ids.indexOf(id)
 fs.writeFileSync(path.join(raw,'I_P_V3_'+id+'.png'),png(256,256,tile(index,256)))
 models[index]=render(m,256,eye,2,.88)
}
// One closed metal band. The inner surface follows the exact convex support
// polygon of the packed pieces, including the chamfers at the four edges.
function wrap(points,axis,centre,width,c,thick){
 const orient=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
 function chain(pts){
  const edge=[]
  for(const p of pts){
   while(edge.length>1&&orient(edge.at(-2),edge.at(-1),p)<1e-6)edge.pop()
   edge.push(p)
  }
  return edge.slice(0,-1)
 }
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const poly=chain(points).concat(chain(points.reverse())),n=poly.length
 const normals=poly.map(([x,y],j)=>{let [u,v]=poly[(j+1)%n];return unit([v-y,x-u,0])})
 const row=poly.map(([x,y],j)=>{
  let a=normals[j],b=normals[(j+n-1)%n],v=mul(add(a,b),1/(1+M.dot(a,b)))
  return [[-1,.015],[1,.015],[1,thick],[-1,thick]].map(([side,h])=>{
   let p=centre+side*width/2,u=x+h*v[0],z=y+h*v[1]
   return axis===X?[p,u,z]:[u,p,z]
  })
 })
 for(let j=0;j<n;j++)for(let i=0;i<4;i++){
  let k=(i+1)%4,h=(j+1)%n
  let normal=axis===X?[0,normals[j][0],normals[j][1]]:[normals[j][0],0,normals[j][1]]
  face([row[j][i],row[h][i],row[h][k],row[j][k]],c,[mul(normal,-1),axis,normal,mul(axis,-1)][i])
 }
}
function casting(x,y,z,w,d,h,c,taper){
 const profile=(u,v,r)=>[[u-r,v],[-u+r,v],[-u,v-r],[-u,-v+r],[-u+r,-v],[u-r,-v],[u,-v+r],[u,v-r]]
 let prev
 for(let [s,p] of [[.52,0],[0,.5],[taper,h-.65],[taper+.6,h]]){
  let next=profile(w*.5-s,d*.5-s,.92).map(([a,b])=>[a+x,b+y,z+p])
  if(!prev)face(next,c,[0,0,-1])
  else for(let j=0;j<8;j++){
   let k=(j+1)%8
   face([prev[j],prev[k],next[k],next[j]],c)
  }
  prev=next
 }
 face(prev,c,Z)
}
const mineral=require('./mineral-finish.cjs')
stock('MixedSulphides',()=>{
 C([0,0,1],17.9,2,45,Z,48,0,.32)
 C([0,0,5],17.95,7,45,Z,48,16.8,.2)
 for(let z of [1.3,8.45])ring([0,0,z],Z,17.6,.49,51,48,8)
 C([0,0,4],18.02,3.2,59,Z,48,17.8)
 C([0,0,4.6],16.81,5.4,60,Z,40)
 mineral.build('vein-stock',stone=>{
  for(let i=0;i<112;i++){
   let a=i*2.39996,t=Math.sqrt(i/112),r=1.02+.59*Math.sin(i*8)**2
   stone(xy(a,15*t,7.2+.35*Math.sin(i)+1.4*(1-t)),[r,r*.94,r*.74],[46,62,47,60,48,50][i%6],a,a*.16,'stone',true)
  }
 })
},[.3,-1.7,1.56])
for(let gal of [true,false])stock(gal?'Galena':'Sphalerite',()=>mineral.build(gal?'galena':'sphalerite',stone=>{
 stone([0,0,6],[15,13,7],gal?47:50,.36,.05)
 for(let i=0;i<17;i++){
  const a=i*2.39996,t=Math.sqrt(i/17),r=5.9-1.9*t+Math.sin(i)*1.13
  const centre=xy(a,13*t,r*.96+7*(1-t*t))
  const col=gal?(i%3?46:47):(i%6===0&&i>0?50:i%2?48:49)
  const angle=gal?.6+Math.sin(i)*.46:a,tilt=.48*Math.cos(2*i)
  stone(centre,[r,r*.88,r],col,angle,tilt,gal&&i%4?'cube':'stone')
  if(gal)for(let j=0;j<2;j++){
   let d=M.spin(M.spin([.26*r,.11*r,r*(.89+j*.046)],Y,tilt),Z,angle)
   stone(add(centre,d),[r*(.51-j*.11),r*(.52-j*.13),.46],i%2?46:47,angle,tilt,'cube')
  }
 }
 for(let j=0;j<28;j++){
  let a=j*2.39996
  stone(xy(a,13.2,4+Math.sin(j)*1.6),[2.9,2.1,2.6],gal?(j%3?47:46):[50,48,49][j%3],a,.4,'stone',true)
 }
}),[1,-1.7,1.24])
stock('LeadMetal',()=>{
 casting(0,0,0,48,16,10,51,1.45)
 for(const t of ends){
  for(let s of ends){
   B(17*t,1.85*s,10.46,6,1,1.3,58,.25)
   B(17*t+2.62*s,0,10.46,1.1,3.5,1.3,58,.23)
  }
  B(17*t,0,10.04,4.2,2.66,.14,56,.04)
 }
},[-1.24,-1.42,1.1])
stock('ZincMetal',()=>{
 for(let j=0;j<4;j++)B(0,0,1.8+j*3.6,38,28,3.6,52,.48)
 const hull=[]
 for(let t of ends)for(let s of ends)hull.push([t*13.52,7.2+s*7.2],[t*14,7.2+s*6.72])
 for(let x of [-10,10]){
  wrap(hull,X,x,2.3,53,.24)
  B(x,-6,14.84,2.67,4,.58,63,.15)
  for(let y of [-7.2,-4.8])B(x,y,15.13,2.4,.25,.14,51)
 }
 place([0,0,14.49],Z,-.08,()=>{B(0,0,0,11,7.5,.2,61,.05);M.plate([0,0,.115],X,Y,10.5,7,8)})
},[1.05,-1.65,1.47])
stock('SilverMetal',()=>{
 for(let j=-1;j<=1;j++)place([j*11.65,0,0],Z,.02*j,()=>{
  casting(0,0,0,11.5,29,7,54,.8)
  ring([0,5,7.03],Z,1.85,.18,51,24)
  for(let i=-1;i<=1;i++){
   ring([i*1.68,-1,7.05],Z,.52,.14,58,12)
   B(i*1.68+.53,-1.68,7.05,.21,1.5,.18,58)
  }
 })
},[.63,-1.55,1.66])
stock('BrassStock',()=>{
 const hull=[],r=4.52
 for(let j=-1;j<6;j++){
  const angle=PI/6+j*PI/3,x=j<0?0:Math.cos(angle)*Math.sqrt(3)*r,z=j<0?0:Math.sin(angle)*Math.sqrt(3)*r
  C([x,0,z],r,46,55,Y,6,0,.14)
  around(6,a=>hull.push([x+r*Math.cos(a),z+r*Math.sin(a)]))
 }
 for(let s of ends)wrap(hull,Y,13*s,2.5,56,.32)
},[1.15,-1.32,1.13])
stock('HoistBallast',()=>{
 B(0,0,11,42,24,20,45,1.9)
 for(let s of ends){
  B(s*15,0,1.4,9,24,2.8,45,.8)
  const hull=[]
  for(let t of ends)for(let u of ends)hull.push([t*10.1,11+u*10],[t*12,11+u*8.1])
  wrap(hull,X,14*s,5.8,57,1.15)
  C([14*s,0,22.7],3.2,1.5,58,Z,24,0,.28)
  C([14*s,0,24.3],1.8,2.9,57,Z,16)
  ring([14*s,0,29],Y,4.3,1.15,12,32,10)
  for(let t of ends){
   C([14*s,13.14*t,6.1],2.4,.5,58,Y,24)
   C([14*s,13.79*t,6.1],1.7,1.33,3,Y,6)
  }
 }
 M.plate([0,-12.04,9],X,Z,16,4.6,7)
},[-.9,-1.7,1])
stock('LeadApron',()=>{
 for(let i=0;i<3;i++){
  const z=i*3.05
  B(0,0,z+1.4,43,28,2.8,58,.25)
  for(let s of ends){
   B(0,s*13.02,z+2.82,43,2,.19,51,.08)
   B(s*20.52,0,z+2.82,2,23.98,.19,51,.08)
   for(let j=-2;j<=2;j++)C([s*20.4,j*5,z+2.94],.51,.22,63,Z,12)
   for(let j=-3;j<=3;j++)C([j*6,s*12.94,z+2.94],.51,.22,63,Z,12)
  }
  for(let s of ends)B(0,s*14.06,z+1.4,42,.2,1.15,45,.08)
 }
 M.plate([5,-10,8.93],X,Y,14,3.8,7)
},[-1.2,-1.74,1.21])
stock('InspectedSet',()=>{
 B(0,0,2,44,24,4,53,1.4)
 for(let s of ends){
  B(0,s*11,6,44,2,6,53,.64)
  B(s*21,0,6,2,20,6,53,.6)
 }
 B(0,0,5.5,1.6,20,4,53,.35)
 for(let x of [-10,10]){
  C([x,0,7.8],9.46,7.6,63,Z,48,7.95,.32)
  C([x,0,7.8],5.62,7.6,63,Z,40,3.92,.38)
  C([x,0,7],8.04,2,55,Z,40,5.5,.18)
  around(15,t=>C([x+6.78*Math.cos(t),6.78*Math.sin(t),8.96],1.11,3.7,55,Z,12,0,.18))
  ring([x,0,11.55],Z,8.9,.12,51,40)
 }
 B(0,-12.06,4,13,.2,5,61,.08);M.plate([0,-12.18,4],X,Z,12.8,4.8,8)
},[-.65,-1.5,1.48])
fs.writeFileSync(path.join(path.dirname(raw),'BeltStock.png'),sheet(models,256,4))

