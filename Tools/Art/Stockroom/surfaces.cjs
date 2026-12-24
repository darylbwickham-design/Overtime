'use strict'
const {decode,src}=require('./catalogue.cjs'),{tmp,stock}=require('./depot.cjs'),{png,byte}=require('../finish.cjs'),fs=require('fs'),path=require('path')
const hd=process.argv.includes('--hd'),from=path.join(tmp,'OTFinish6',hd?'HD':'','OTProfiles/Raw')
const read=t=>decode(path.join(from,'T_V3'+t+'.png')),base=read('finish'),N=base.w,S=N/8
const finish=base.out,normal=read('normal').out,surface=read('surface').out
// Blend high frequency wear from the original metals cuts. Leave graphics, labels and mineral banks alone.
const samples=[[1388,519,48],[1385,204,45],[93,570,32],[578,527,32],[940,603,13],[1674,696,22]]
for(let k=0;k<32;k++){
 if([13,14,24,27,31].includes(k))continue
 const metal=[2,3,4,10,11,18,20,30].includes(k)
 let [cx,cy,r]=samples[[3,30].includes(k)?1:k===4?2:[10,11,18].includes(k)?3:[6,7,15].includes(k)?4:metal?0:5]
 const wrap=t=>Math.abs(((t+100*r)%(4*r))-2*r)-r
 const luma=(x,y)=>{let p=4*((cy+wrap(y))*src.w+cx+wrap(x));return (src.out[p]+2*src.out[p+1]+src.out[p+2])*.25}
 const h=new Float32Array(S*S)
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
  let u=Math.floor(x*.55+7*Math.sin(y*.086)),v=Math.floor(y*.58+9*Math.cos(x*.051))
  let d=luma(u,v)-.25*(luma(u+6,v)+luma(u-6,v)+luma(u,v-6)+luma(u,v+6))
  let i=4*((S*(k>>3)+y)*N+S*(k%8)+x)
  let grain=h[y*S+x]=Math.max(-38,Math.min(34,d*(metal?.88:.49)))
  let wear=metal?Math.max(0,-grain-6):0
  for(let q=0;q<3;q++)finish[i+q]=byte(finish[i+q]+grain+wear*[.44,.05,-.24][q]+(metal?[3,-2,-8][q]:0))
  surface[i+2]=byte(Math.min(247,surface[i+2]+(metal?13:4)-grain*.85))
 }
 for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){
  let j=y*S+x,i=4*((S*(k>>3)+y)*N+S*(k%8)+x)
  normal[i]=byte(normal[i]+.48*(h[j-1]-h[j+1]));normal[i+1]=byte(normal[i+1]+.48*(h[j-S]-h[j+S]))
 }
}
for(let [k,b] of Object.entries({finish,normal,surface}))fs.writeFileSync(path.join(stock(hd),'T_V3'+k+'.png'),png(N,N,b))

