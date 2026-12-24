// CPU proof views of the exported meshes. No installed game or npm dependencies.
// node proof.cjs --motion tmp/RiftQC/motion-xxx.exe --az 32 --elev 22 --out overview
// node proof.cjs --input tmp/RiftQC/test.txt --stages 7 --size 540 --out stage7
// For an orthographic close-up set --span (width in metres) and --focus (height in metres).
const fs=require('fs'),path=require('path'),zlib=require('zlib'),{execFileSync}=require('child_process')
const root=path.resolve(__dirname,'../../../..'),work=path.join(root,'tmp/RiftQC')
const priv=path.join(__dirname,'../../Source/Highwater/Private')
const get=(key,def)=>{let i=process.argv.indexOf('--'+key);return i<0?def:process.argv[i+1]}
const read=p=>fs.readFileSync(p,'utf8'),list=s=>s.split(',').map(Number)
const az=Number(get('az',32))*Math.PI/180,el=Number(get('elev',24))*Math.PI/180
const ca=Math.cos(az),sa=Math.sin(az);let ce=Math.cos(el),se=Math.sin(el)
// --study keeps the moving portion framed for each step, at a fixed zoom per row.
const study=process.argv.includes('--study')
const stages=list(get('stages','1,2,3,4,5,6,7,8')),fractions=list(get('fractions','.1,.32,.55,.78,1'))
const rows=[],meshCache=new Map(),groups=new Map(),motion=get('motion'),input=get('input')
const palette=JSON.parse(read(path.join(root,'tmp/OTRift/palette.json'))).map(c=>c.slice(1,4).map(x=>Math.round(Math.pow(x,1/2.2)*255)))
for(const [table,folder] of [['RiftParts','OTRift'],['RiftSkin','OTDetails/OTRift']]){
 for(const line of read(path.join(priv,table+'.inl')).split(/\r?\n/)){
  if(!line.startsWith('{'))continue
  let [stage,kind,id,asset,...n]=line.slice(1,line.indexOf('}')).split(', ')
  rows.push({stage:+stage,kind:kind.split('::')[1],asset:asset.split('"')[1],folder,rest:n.slice(0,10).map(Number)})
 }
}
function mesh(r){
 if(meshCache.has(r.asset))return meshCache.get(r.asset)
 const a=JSON.parse(read(path.join(root,'tmp',r.folder,'Raw',r.asset+'.json')))
 const flat=(arr,T)=>{let x=new T(3*arr.length),n=0;for(let v of arr){x[n++]=v[0];x[n++]=v[1];x[n++]=v[2]}return x}
 const m={xyz:flat(a.v,Float32Array),tri:flat(a.tri,Uint32Array),mat:Uint8Array.from(a.uv,v=>Math.floor(v[0]*16))}
 meshCache.set(r.asset,m);return m
}
function parse(data){
 for(const line of data.trim().split(/\r?\n/)){
  if(!line)continue
  const [stage,adj,t,i,shown,...p]=line.trim().split(/\s+/).map(Number)
  if(!stages.includes(stage))continue
  if(p.length!==11||!rows[i])throw Error('Pose manifest mismatch '+line)
  if(!groups.has(stage))groups.set(stage,new Map())
  let frames=groups.get(stage)
  if(!frames.has(t))frames.set(t,new Map())
  frames.get(t).set(i,shown?p:null)
 }
}
if(input)parse(read(input))
else for(let stage of stages){
 if(motion)parse(execFileSync(motion,[stage,Math.max(0,stage-1),...fractions].map(String),{encoding:'utf8',maxBuffer:64e6}))
 else groups.set(stage,new Map([[1,new Map()]]))
}
if(!groups.size)throw Error('Empty pose file')
const size=+get('size',360),ss=+get('ss',2),w=size*ss,h=w,pad=23
const cols=Math.max(...[...groups.values()].map(g=>g.size)),W=size*cols,H=(size+pad)*groups.size
const out=Buffer.alloc(H*(W*3+1)),pixels=new Uint32Array(w*h),depth=new Float32Array(w*h)
const pack=(r,g,b)=>r<<16|g<<8|b
const glyph=['7 5 5 5 7','2 6 2 2 7','7 1 7 4 7','7 1 7 1 7','5 5 7 1 1','7 4 7 1 7','7 4 7 5 7','7 1 2 2 2','7 5 7 5 7','7 5 7 1 7','7 5 7 6 5','5 1 2 4 5','0 0 7 0 0']
function label(x,y,t){
 for(const l of t){
  const bits=glyph[l==='R'?10:l==='%'?11:l==='-'?12:l]
  if(bits)for(let i=0;i<10;i++)for(let j=0;j<6;j++)if(+bits[(i>>1)*2]&(4>>(j>>1))){
   let q=(y+i)*(W*3+1)+1+3*(x+j);out[q]=240;out[q+1]=220;out[q+2]=160
  }
  x+=9
 }
}
function draw(r,p,k,focus,offset=0,measure=null){
 const {xyz,tri,mat}=mesh(r),[px,py,pz,x,y,z,q,sx,sy,sz,clip]=p
 const m0=(1-2*(y*y+z*z))*sx,m1=2*(x*y-q*z)*sy,m2=2*(x*z+q*y)*sz
 const m3=2*(x*y+q*z)*sx,m4=(1-2*(x*x+z*z))*sy,m5=2*(y*z-q*x)*sz
 const m6=2*(x*z-q*y)*sx,m7=2*(y*z+q*x)*sy,m8=(1-2*(x*x+y*y))*sz
 const pts=new Float32Array(4*xyz.length/3)
 for(let i=0,j=0;i<xyz.length;i+=3,j+=4){
  let a=xyz[i],b=xyz[i+1],c=xyz[i+2]
  let X=px+m0*a+m1*b+m2*c,Y=py+m3*a+m4*b+m5*c,Z=pz+m6*a+m7*b+m8*c
  let u=ca*X+sa*Y
  if(measure){measure(ca*Y-sa*X,se*u-ce*Z,Z);continue}
  pts[j]=w/2+k*(ca*Y-sa*X-offset);pts[j+1]=h/2+k*(se*u-ce*(Z-focus));pts[j+2]=k*(ce*u+se*Z);pts[j+3]=Z
 }
 if(measure)return
 for(let i=0;i<tri.length;i+=3){
  const a=tri[i]*4,b=tri[i+1]*4,c=tri[i+2]*4
  const za=pts[a+3],zb=pts[b+3],zc=pts[c+3]
  if(Math.max(za,zb,zc)<clip)continue
  const X=pts[a],Y=pts[a+1],Z=pts[a+2],u=pts[b],v=pts[b+1],r=pts[c],s=pts[c+1]
  const xmin=Math.max(0,Math.ceil(Math.min(X,u,r))),xmax=Math.min(w-1,Math.floor(Math.max(X,u,r)))
  if(xmin>xmax)continue
  const ymin=Math.max(0,Math.ceil(Math.min(Y,v,s))),ymax=Math.min(h-1,Math.floor(Math.max(Y,v,s)))
  if(ymin>ymax)continue
  const dx=u-X,dy=v-Y,dz=pts[b+2]-Z,ex=r-X,ey=s-Y,ez=pts[c+2]-Z
  const d=dx*ey-dy*ex
  if(Math.abs(d)<1e-7)continue
  const nx=(dy*ez-dz*ey)/d,ny=(dz*ex-dx*ez)/d
  const f=1/Math.sqrt(nx*nx+ny*ny+1),j=mat[tri[i]],rgb=palette[j]
  const light=j===12||j===13?1.25:.54+.7*Math.max(0,(-.44*nx-.74*ny+.5)*f)+.22*(1-f)
  const color=pack(Math.min(255,rgb[0]*light),Math.min(255,rgb[1]*light),Math.min(255,rgb[2]*light)|0)
  for(let yy=ymin;yy<=ymax;yy++)for(let xx=xmin,bp=yy*w+xmin;xx<=xmax;xx++,bp++){
   const l=((xx-X)*ey-(yy-Y)*ex)/d,t=((yy-Y)*dx-(xx-X)*dy)/d
   if(l<0||t<0||l+t>1)continue
   const zc2=Z+l*dz+t*ez
   if(depth[bp]>=zc2||za+l*(zb-za)+t*(zc-za)<clip)continue
   depth[bp]=zc2;pixels[bp]=color
  }
 }
}
const word=v=>{let b=Buffer.alloc(4);b.writeUInt32BE(v>>>0);return b}
if(process.argv.includes("--icons")){renderIcons();process.exit(0)}
let rn=0
for(const [stage,frames] of groups){
 let cn=0
 const top=[11,11,11,12,18,35,97,187,317][stage]
 const span=+get('span',study?[72,11,9,13,54,43,121,210,355][stage]:Math.max(86,top*ce+2*se*(stage>=6?69:39)+6,stage>=6?[84,120,153][stage-6]:0))
 for(const [t,poses] of frames){
  pixels.fill(0x8797a4);depth.fill(-Infinity)
  rows.forEach((r,i)=>{
   if(r.stage!==stage&&!poses.has(i))return
   if(!poses.has(i)&&poses.size&&!['Deck','Well','Jack','Shoe'].includes(r.kind))return
   const p=poses.has(i)?poses.get(i):[...r.rest,-1e9]
   if(p)draw(r,study?[...p.slice(0,10),Math.max(-60,p[10])]:p,w/(span*100),+get('focus',study?[0,2.5,5,7,9,17,47,92,149][stage]:top*.45)*100)
  })
  const ox=cn++*size,oy=rn*(size+pad)
  label(ox+12,oy+6,'R'+stage+'  '+Math.round(t*100)+'%')
  for(let y=0;y<size;y++)for(let x=0;x<size-1;x++){
   let R=0,G=0,B=0
   for(let u=0;u<ss;u++)for(let v=0;v<ss;v++){
    let p=pixels[(y*ss+u)*w+x*ss+v];R+=p>>16;G+=(p>>8)&255;B+=p&255
   }
   const q=(oy+pad+y)*(W*3+1)+1+(ox+x)*3
   out[q]=R/(ss*ss);out[q+1]=G/(ss*ss);out[q+2]=B/(ss*ss)
  }
 }
 console.log('Rift',stage,frames.size,'poses');rn++
}
function chunk(id,data){
 const b=Buffer.concat([Buffer.from(id),data])
 let c=-1
 for(let v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}
 return Buffer.concat([word(data.length),b,word(~c)])
}
const name=path.join(work,path.basename(get('out','proof'))+'.png')
fs.mkdirSync(work,{recursive:true})
fs.writeFileSync(name,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([word(W),word(H),Buffer.from([8,2,0,0,0])])),chunk('IDAT',zlib.deflateSync(out)),chunk('IEND',Buffer.alloc(0))]))
console.log(name)

// Icon renderer. Use the deployed model transforms from check-motion, including
// their clip planes. Keep the lift wings and the foundations out of reward art.
function renderIcons(){
 if(!motion || fractions.length!==1 || fractions[0]!==1)throw Error('Use --motion <exe> --fractions 1')
 const dir=path.join(__dirname,'../../Resources/Rift')
 fs.mkdirSync(dir,{recursive:true})
 const core=new Set(('Race JackBody Knee Spine Seat Breech TopPlate Leaf Iris Shield Scute Clasp Petal Strut Barrel Bore Flange Rotor Shroud Knuckle Gimbal Plenum').split(' '))
 const rgba=Buffer.alloc(size*(4*size+1))
 const preview=Buffer.alloc((4*size*3+1)*size*2)
 const clamp=x=>Math.min(255,Math.max(0,Math.round(x)))
 function png(filename,data,width,height,channels){
  fs.writeFileSync(filename,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([word(width),word(height),Buffer.from([8,channels===4?6:2,0,0,0])])),chunk('IDAT',zlib.deflateSync(data)),chunk('IEND',Buffer.alloc(0))]))
 }
 for(const [stage,frames] of groups){
  const angle=[0,22,24,25,29,34,45,51,54][stage]*Math.PI/180
  ce=Math.cos(angle); se=Math.sin(angle)
  const poses=frames.get(1)
  // Fit the projected silhouette, keeping identical margins for all stages.
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity
  let items=[]
  for(const [i,pose] of poses){
   const r=rows[i]
   if(!pose||!core.has(r.kind))continue
   const p=pose.slice();p[10]=Math.max(0,p[10])
   items.push([r,p])
   draw(r,p,1,0,0,(x,y,z)=>{
    if(z>=p[10]){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
   })
  }
  if(!items.length||!isFinite(maxY))throw Error('Missing meshes for '+stage)
  const k=w*.92/Math.max(maxX-minX,maxY-minY)
  pixels.fill(0);depth.fill(-Infinity)
  for(const [r,p] of items)draw(r,p,k,-(minY+maxY)*.5/ce,(minX+maxX)*.5)
  // A short screen-space contact shadow keeps the folded shields legible.
  const taps=Array.from({length:18},(_,i)=>{
   const theta=i*2.39996,dist=1+w*.026*Math.pow((i+1)/18,1.6)
   return [Math.round(dist*Math.cos(theta))+w*Math.round(dist*Math.sin(theta)),dist]
  })
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   let R=0,G=0,B=0,a=0
   for(let u=0;u<ss;u++)for(let v=0;v<ss;v++){
    let at=(y*ss+u)*w+x*ss+v,col=pixels[at],z=depth[at]
    if(z===-Infinity)continue
    let shade=0,edge=0
    for(let [offset,radius] of taps){
     const d=depth[at+offset]-z
     if(d>radius*.8&&d<w*.12)shade+=1-d/(w*.12)
     if(d < -radius*2)edge++
    }
    const factor=1.21-.042*shade,glint=2.0*edge
    R+=clamp((col>>16)*factor+glint);G+=clamp(((col>>8)&255)*factor+glint);B+=clamp((col&255)*factor+glint);a++
   }
   let i=y*(4*size+1)+1+4*x
   const alpha=a/(ss*ss)
   let j=(Math.floor((stage-1)/4)*size+y)*(4*size*3+1)+1+3*(((stage-1)%4)*size+x)
   for(const total of [R,G,B]){
    const value=a?clamp(total/a):0
    rgba[i++]=value
    preview[j++]=clamp(value*alpha+(1-alpha)*56)
   }
   rgba[i]=clamp(alpha*255)
  }
  png(path.join(dir,'Column'+stage+'.png'),rgba,size,size,4)
  console.log('Rift',stage,items.length,'components')
 }
 png(path.join(work,'ColumnPreview.png'),preview,4*size,2*size,3)
}
