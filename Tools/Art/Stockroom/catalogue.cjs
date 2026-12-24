'use strict'
const fs=require('fs'),path=require('path'),z=require('zlib'),{png,raw}=require('../finish.cjs')
const ids=['MixedSulphides','Galena','Sphalerite','LeadMetal','ZincMetal','SilverMetal','BrassStock','HoistBallast','LeadApron','InspectedSet']
function decode(file){
 const buf=fs.readFileSync(file),w=buf.readUInt32BE(16),h=buf.readUInt32BE(20),parts=[]
 if(buf[24]!==8||buf[25]!==6||buf[28])throw Error(file)
 for(let off=8;off<buf.length;){
  const n=buf.readUInt32BE(off)
  if(buf.toString('ascii',off+4,off+8)==='IDAT')parts.push(buf.subarray(off+8,off+8+n))
  off+=n+12
 }
 const out=Buffer.alloc(4*h*w),b=z.inflateSync(Buffer.concat(parts))
 for(let y=0,j=0,k=0;y<h;y++){
  const type=b[j++]
  for(let i=0;i<w*4;i++,k++){
   const a=i>=4?out[k-4]:0,d=y?out[k-w*4]:0,c=(i>=4&&y)?out[k-w*4-4]:0
   const pa=Math.abs(d-c),pb=Math.abs(a-c),pc=Math.abs(a+d-2*c)
   out[k]=b[j++]+(type===1?a:type===2?d:type===3?(a+d)>>1:type===4?pa<=pb&&pa<=pc?a:pb<=pc?d:c:0)
  }
 }
 return {w,h,out}
}
const src=decode(path.join(__dirname,'stockroom.png'))
function tile(id,size){
 const {w,h,out}=src
 const x0=[0,397,787,1182,1588,0,391,786,1183,1580][id],x1=id===4||id===9?w:[397,787,1182,1588,0,391,786,1183,1580][id],y0=id<5?0:395,y1=id<5?395:h
 let l=x1,r=x0,t=y1,b=y0
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(out[4*(y*w+x)+3]>145){
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 const scale=Math.max(r-l+1,b-t+1)/(.907*size),dst=Buffer.alloc(4*size**2)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  let sx=(l+r+1-size*scale)/2+x*scale,sy=(t+b+1-size*scale)/2+y*scale
  let alpha=0,red=0,green=0,blue=0
  for(let v=Math.max(y0,Math.floor(sy));v<Math.min(y1,sy+scale);v++)for(let u=Math.max(x0,Math.floor(sx));u<Math.min(x1,sx+scale);u++){
   const i=4*(v*w+u),a=out[i+3]*(Math.min(sx+scale,u+1)-Math.max(sx,u))*(Math.min(sy+scale,v+1)-Math.max(sy,v))
   alpha+=a;red+=a*out[i];green+=a*out[i+1];blue+=a*out[i+2]
  }
  if(alpha){
   let p=4*(y*size+x)
   dst[p]=Math.round(red/alpha);dst[p+1]=Math.round(green/alpha);dst[p+2]=Math.round(blue/alpha);dst[p+3]=Math.round(alpha/(scale*scale))
  }
 }
 return dst
}
function sheet(arr,w,gap=0){
 const step=w+gap,W=step*5,H=step*2,pixels=Buffer.alloc(W*H*4,255)
 arr.forEach((item,id)=>{
  for(let y=0;y<step;y++)for(let x=0;x<step;x++){
   let k=4*((Math.floor(id/5)*step+y)*W+id%5*step+x),i=(y*w+x)*4,a=x>=w||y>=w?0:item[i+3]/255
   for(let c=0;c<3;c++)pixels[k+c]=a?Math.round(item[i+c]*a+202*(1-a)):x>=w||y>=w?19:202
  }
 })
 return png(W,H,pixels)
}
if(require.main===module){
 for(const size of [256,64,24]){
  const arr=ids.map((id,j)=>tile(j,size))
  if(size===256)ids.forEach((id,i)=>fs.writeFileSync(path.join(raw,'I_P_V3_'+id+'.png'),png(size,size,arr[i])))
  fs.writeFileSync(path.join(path.dirname(raw),'Inventory'+size+'.png'),sheet(arr,size,4))
 }
}
module.exports={decode,ids,src,sheet,tile}
