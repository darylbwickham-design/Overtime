// Original metallic reflector inventory art. Orthographic render of silver
// spherical bands with recessed seats, tilted toward the viewer.
const fs=require('fs'), path=require('path'), zlib=require('zlib')
const {sqrt,hypot,sin,cos,atan2,acos,abs,PI,min,max,pow}=Math
const n=512, stride=4*n+1, data=Buffer.alloc(n*stride)
const clamp=x=>min(1,max(0,x))
const gauss=(x,w)=>Math.exp(-(x*x)/(w*w))
function sample(x,y){
 const rr=x*x+y*y
 if(rr>=1)return null
 const z=sqrt(1-rr), u=x*.8-y*.6,v=x*.6+y*.8
 const w=.8*z+.6*v, t=acos(w), a=atan2(.8*v-.6*z,u)
 let dark=1, bevel=0,brass=false
 const groove=(d,width)=>{
  const e=abs(d)-width
  if(e<0)dark*=.11+.16*gauss(e+width,width*.4)
  else bevel+=(d>0?1:-1)*gauss(e,.024)
 }
 groove(t-.28,.019)
 groove(t-.52,.035)
 groove(t-1.02,.043)
 groove(t-1.16,.014)
 groove(t-1.56,.039)
 groove(t-1.87,.013)
 if(t>.55&&t<.98){
  const q=sin(4*a)
  groove(q*.19,.009)
  if(t>.88&&abs(q)>.49)groove(t-.91,.013)
 }
 if(t>1.2&&t<1.51)groove(sin(6*a+.58)*.165,.009)
 if(t>.31&&t<.48){
  brass=true
  groove(sin(8*a)*.05,.005)
 }
 if(t>1.072&&t<1.105)brass=true
 const b=bevel*.33/max(.04,sin(t))
 const dx=x+b*(x*w-.36),dy=y+b*(y*w-.48),dz=z+b*(z*w-.8)
 const l=hypot(dx,dy,dz),X=dx/l,Y=dy/l,Z=dz/l
 const h=-Y*Z*2+.22*X*Z
 const sky=.45+.34*Math.tanh(8*h)
 const key=pow(clamp(-X*.49-Y*.62+Z*.61),14)
 const fill=pow(clamp(X*.86-Y*.24+Z*.45),22)
 const edge=pow(1-z,2)
 const lum=(.14+.64*sky+.43*gauss(h-.28,.12)+.77*key+.49*fill+
  .26*gauss(h+.63,.14)+edge*.67+.025*sin(t*725)+.017*sin(x*281+y*117))*dark
 const tint=brass?[1.17,.73,.32]:[.9,.96,1.03]
 return tint.map((c,i)=>clamp(lum*c+.025*i+.08*edge))
}
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 const p=j*stride+1+i*4, rgb=[0,0,0]
 let count=0
 for(let k=0;k<4;k++){
  const color=sample((i+.25+(k%2)*.5-n/2)/239,(j+.25+(k>>1)*.5-n/2)/239)
  if(color){count++;for(let c=0;c<3;c++)rgb[c]+=color[c]}
 }
 if(count)for(let c=0;c<3;c++)data[p+c]=Math.round(255*rgb[c]/count)
 data[p+3]=Math.round(255*count/4)
}
function word(x){const b=Buffer.alloc(4);b.writeUInt32BE(x>>>0);return b}
function chunk(id,bytes){
 const b=Buffer.concat([Buffer.from(id),bytes])
 let c=-1
 for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}
 return Buffer.concat([word(bytes.length),b,word(~c)])
}
const dir=path.join(__dirname,'../../Resources/Rift')
fs.mkdirSync(dir,{recursive:true})
fs.writeFileSync(path.join(dir,'Reflector.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
 chunk('IHDR',Buffer.concat([word(n),word(n),Buffer.from([8,6,0,0,0])])),
 chunk('IDAT',zlib.deflateSync(data)),chunk('IEND',Buffer.alloc(0))]))
