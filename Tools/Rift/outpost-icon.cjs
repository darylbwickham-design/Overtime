// Render the folded Classic Outpost from the original rig at frame zero.
// Node 22+, no game client, graphics device or third-party libraries needed.
// node Tools/Rift/outpost-icon.cjs [output.png] [azimuth] [elevation] [size]
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const {createHash}=require('node:crypto')
const root=path.resolve(__dirname,'../..'),rig=path.join(root,'BuildTools/Rig')
const file=process.argv[2]||path.join(root,'Resources/Rift/Outpost.png')
const angle=(+process.argv[3]||53)*Math.PI/180,el=(+process.argv[4]||49)*Math.PI/180
const size=+process.argv[5]||512,ss=4,w=size*ss
const ca=Math.cos(angle),sa=Math.sin(angle),ce=Math.cos(el),se=Math.sin(el)
// Same data layout as FLancePrepared::Decode. The source rig includes
// the rigid deck, feet and workshop pivots replaced by native parts at runtime.
const buf=Buffer.concat(fs.readdirSync(rig).filter(x=>/^Lance\.\d\d$/.test(x)).sort().map(x=>fs.readFileSync(path.join(rig,x))))
if(createHash('sha256').update(buf).digest('hex')!==fs.readFileSync(path.join(rig,'sha256.txt'),'utf8').trim())throw Error('Incomplete rig')
let off=0
function take(Type,n){
 const a=new Type(buf.buffer,buf.byteOffset+off,n)
 off+=n*4
 return a
}
const [magic,fps,slots,count]=take(Int32Array,4)
if(magic!==0x52494634||fps!==30||slots!==4767||count!==953)throw Error('Unknown rig')
take(Int32Array,17)
const rgb=Array.from({length:20},()=>Array.from(take(Float32Array,3),v=>255*Math.pow(v,1/2.2)))
const meshes=[],poses=[]
for(let i=0;i<count;i++){
 const [n,m,zone]=take(Int32Array,3),v=take(Float32Array,n*8),t=take(Uint32Array,m)
 // The roof and extension banks are packed away at commissioning.
 if(!zone&&(i<481||i>504))meshes.push({v,t})
}
for(let i=0;i<slots;i++)poses.push(take(Float32Array,14*take(Int32Array,1)[0]).subarray(1,14))
if(off!==buf.length)throw Error('Track mismatch')
let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
for(const mesh of meshes){
 const v=mesh.v,p=mesh.p=new Float32Array(v.length/2)
 for(let i=0,j=0;i<v.length;i+=8,j+=4){
  const k=poses[v[i+6]],x=v[i],y=v[i+1],z=v[i+2]
  if(k[12]>=99900){p[j+3]=-Infinity;continue}
  // Transform to deck axes and clip each cartridge against its own shutter.
  const a=k[4]*x+k[5]*y+k[6]*z+k[7],b=k[0]*x+k[1]*y+k[2]*z+k[3],h=k[8]*x+k[9]*y+k[10]*z+k[11]
  const d=ca*a+sa*b,u=ca*b-sa*a,r=se*d-ce*h
  p[j]=u;p[j+1]=r;p[j+2]=ce*d+se*h;p[j+3]=h-Math.max(k[12],-68)
  if(p[j+3]<0)continue
  left=Math.min(left,u);top=Math.min(top,r);right=Math.max(right,u);bottom=Math.max(bottom,r)
 }
}
const scale=.94*w/Math.max(right-left,bottom-top),cx=(right+left)/2,cy=(top+bottom)/2
const depth=new Float32Array(w*w).fill(-Infinity),color=new Uint32Array(w*w)
const byte=x=>Math.max(0,Math.min(255,Math.round(x)))
for(const {p,t,v} of meshes){
 for(let i=0;i<p.length;i+=4){
  p[i]=w/2+scale*(p[i]-cx);p[i+1]=w/2+scale*(p[i+1]-cy);p[i+2]*=scale
 }
 for(let i=0;i<t.length;i+=3){
  const a=t[i]*4,b=t[i+1]*4,c=t[i+2]*4
  if(Math.max(p[a+3],p[b+3],p[c+3])<0)continue
  const x=p[a],y=p[a+1],z=p[a+2],dx=p[b]-x,dy=p[b+1]-y,dz=p[b+2]-z,ex=p[c]-x,ey=p[c+1]-y,ez=p[c+2]-z
  const det=dx*ey-dy*ex
  if(Math.abs(det)<1e-7)continue
  const x0=Math.max(0,Math.ceil(Math.min(x,p[b],p[c]))),x1=Math.min(w-1,Math.floor(Math.max(x,p[b],p[c])))
  const y0=Math.max(0,Math.ceil(Math.min(y,p[b+1],p[c+1]))),y1=Math.min(w-1,Math.floor(Math.max(y,p[b+1],p[c+1])))
  if(x0>x1||y0>y1)continue
  const nx=(dy*ez-dz*ey)/det,ny=(dz*ex-dx*ez)/det,n=1/Math.sqrt(nx*nx+ny*ny+1)
  const id=v[2*a+7],base=rgb[id===17||id===6&&v[2*a+6]===250?5:id]
  const light=id===12||id===13?1.35:.42+.79*Math.max(0,(-.48*nx-.66*ny+.56)*n)+.20*(1-n)
  const rim=28*Math.pow(Math.max(0,(.58*nx-.65*ny+.46)*n),8)
  const paint=(byte(base[0]*light+rim)<<16)|(byte(base[1]*light+rim)<<8)|byte(base[2]*light+rim)
  for(let py=y0;py<=y1;py++)for(let px=x0,at=py*w+x0;px<=x1;px++,at++){
   const u=((px-x)*ey-(py-y)*ex)/det,r=((py-y)*dx-(px-x)*dy)/det
   if(u<0||r<0||u+r>1)continue
   const h=z+u*dz+r*ez
   if(h<=depth[at]||(1-u-r)*p[a+3]+u*p[b+3]+r*p[c+3]<0)continue
   depth[at]=h;color[at]=paint
  }
 }
}
// Contact shading and coverage sampling, in the style of the Rift column icons.
const taps=Array.from({length:20},(_,i)=>{
 const theta=i*2.39996,d=1+w*.021*((i+1)/20)**1.6
 return [Math.round(d*Math.cos(theta))+w*Math.round(d*Math.sin(theta)),d]
})
const data=Buffer.alloc(size*(4*size+1))
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 let red=0,green=0,blue=0,coverage=0
 for(let py=0;py<ss;py++)for(let px=0;px<ss;px++){
  const at=(y*ss+py)*w+x*ss+px,z=depth[at],c=color[at]
  if(!Number.isFinite(z))continue
  let shade=0,edge=0
  for(const [offset,d] of taps){
   const delta=depth[at+offset]-z
   if(delta>d*.85&&delta<w*.105)shade+=1-delta/(w*.105)
   if(delta<-d*2)edge++
  }
  const gain=1.18-.041*shade,shine=1.65*edge
  red+=byte((c>>16)*gain+shine);green+=byte(((c>>8)&255)*gain+shine);blue+=byte((c&255)*gain+shine);coverage++
 }
 if(!coverage)continue
 const j=y*(4*size+1)+1+x*4
 data[j]=byte(red/coverage);data[j+1]=byte(green/coverage);data[j+2]=byte(blue/coverage);data[j+3]=byte(255*coverage/(ss*ss))
}
const word=x=>{const b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
const chunk=(type,bytes)=>{
 const body=Buffer.concat([Buffer.from(type),bytes])
 return Buffer.concat([word(bytes.length),body,word(zlib.crc32(body))])
}
const header=Buffer.concat([word(size),word(size),Buffer.from([8,6,0,0,0])])
fs.writeFileSync(file,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(data)),chunk('IEND',Buffer.alloc(0))]))
console.log('Rendered',file,size,'px')
