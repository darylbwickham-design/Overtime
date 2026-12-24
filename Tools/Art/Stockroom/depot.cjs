'use strict'
const fs=require('fs'),path=require('path'),{decode,ids}=require('./catalogue.cjs'),{png}=require('../finish.cjs')
const cat=require('../../catalog.cjs'),tmp=path.resolve(__dirname,'../../../../../tmp'),out=path.resolve(tmp,'../output/Overtime-Dev/Dev6-preview')
const items=[...cat.items.filter(a=>!ids.includes(a.id)),...cat.industrialProducts].map(a=>({id:a.art||a.id,name:a.title}))
const stock=(hd=false)=>path.join(tmp,'OTParts6',hd?'HD':'','OTProfiles/Raw')
const workshop=path.join(tmp,'OTWorkshop6/OTProfiles/Raw')
const depot=path.join(__dirname,'Depot')
const file=(root,id)=>path.join(root,'I_P_V3_'+id+'.png')
// Least-cost seams around each cutout follow the transparent gutters even where
// an angled shaft or hose strays into its neighbour's nominal square.
function seam(src,vertical,k){
 const {w,h,out}=src,W=vertical?w:h,H=vertical?h:w,mid=k*W/5,r=Math.floor(W*.064),a=Math.floor(mid-r),n=r*2
 let last=new Float64Array(n),curr=new Float64Array(n),steps=new Int8Array(n*H)
 for(let y=0;y<H;y++){
  for(let x=0;x<n;x++){
   let best=last[x],step=0
   for(let j=-2;j<=2;j++)if(last[x+j]+Math.abs(j)*.17<best){best=last[x+j]+Math.abs(j)*.17;step=j}
   let p=(vertical?y*w+x+a:(x+a)*w+y)*4+3,d=vertical?4:w*4
   const cost=q=>(Math.max(0,out[q]-25)/230)**2
   curr[x]=best+((x+a-mid)/r)**2+.01+20*(cost(p)+cost(p-d))+2*(cost(p+d)+cost(p-2*d))
   steps[y*n+x]=step
  }
  ;[last,curr]=[curr,last]
 }
 let x=last.indexOf(Math.min(...last)),cut=new Int32Array(H)
 for(let y=H-1;y>=0;y--){cut[y]=x+a;x+=steps[y*n+x]}
 return cut
}
function separate(s){
 const xs=[1,2,3,4].map(k=>seam(s,true,k)),ys=[1,2,3,4].map(k=>seam(s,false,k)),{w,h,out}=s
 let rect=Array.from({length:25},()=>[w,h,0,0,0]),owner=new Uint8Array(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let p=y*w+x,alpha=out[p*4+3];if(alpha<34)continue
  let j=0;for(let k=0;k<4;k++)j+=(x>=xs[k][y])+5*(y>=ys[k][x])
  owner[p]=j+1
  if(alpha<132)continue
  let r=rect[j];if(x<r[0])r[0]=x;if(y<r[1])r[1]=y;if(x>r[2])r[2]=x;if(y>r[3])r[3]=y;r[4]++
 }
 return rect.map(([x,y,X,Y,count],j)=>{
  if(count<w*h*.001)throw Error('Empty crop '+j)
  let size=Math.ceil(Math.max(X-x+1,Y-y+1)/.91),l=Math.round((X+x+1-size)/2),t=Math.round((Y+y+1-size)/2),dst=Buffer.alloc(size*size*4)
  for(let b=0;b<size;b++)for(let a=0;a<size;a++){
   let i=(b+t)*w+a+l,p=(b*size+a)*4
   if(a+l<0||a+l>=w||owner[i]!==j+1)continue
   dst.writeUInt32LE(out.readUInt32LE(i*4),p)
   dst[p+3]=Math.min(255,Math.round((dst[p+3]-34)*255/214))
  }
  return {w:size,h:size,out:dst,count}
 })
}
function resize({w,h,out},N){
 let scale=w/N,dst=Buffer.alloc(N*N*4)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let a=0,r=0,g=0,b=0,u=x*scale,v=y*scale
  for(let j=v|0;j<Math.min(h,v+scale);j++)for(let i=u|0;i<Math.min(w,u+scale);i++){
   const p=4*(j*w+i),k=out[p+3]*(Math.min(j+1,v+scale)-Math.max(j,v))*(Math.min(i+1,u+scale)-Math.max(i,u))
   a+=k;r+=k*out[p];g+=k*out[p+1];b+=k*out[p+2]
  }
  if(a){let p=4*(y*N+x);dst[p]=Math.round(r/a);dst[p+1]=Math.round(g/a);dst[p+2]=Math.round(b/a);dst[p+3]=Math.round(a/scale**2)}
 }
 return dst
}
const replacements=[[127,139,145,146,158,172,190,250,265,266,283,294,295,322,339,345,351,354,355,356,357,358,390,393,394],[53,56,61,64,67,69,73,104,107,119,157,200,201,202,203,205,211,213,219,230,232,378,391,392,432]]
function run(indices){
 for(let n of indices){
  const src=path.join(depot,n+'.png');if(!fs.existsSync(src)){console.log('pending',n);continue}
  let cells=separate(decode(src))
  for(let j=0;j<25;j++){
   let index=n<21?n*25+j:replacements[n-21][j];if(index>=items.length)break
   let {id}=items[index],cell=cells[j]
   for(let hd of [false,true]){
    let N=hd?256:128
    fs.writeFileSync(file(stock(hd),id),png(N,N,resize(cell,N)))
   }
  }
 }
}
if(require.main===module)run(process.argv.length>2?process.argv.slice(2).map(Number):Array.from({length:23},(_,i)=>i))
module.exports={items,stock,tmp,out,workshop,file,resize,separate,depot}
