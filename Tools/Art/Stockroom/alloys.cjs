'use strict'
const fs=require('fs'),path=require('path'),{png,raw}=require('../finish.cjs'),{src,decode}=require('./catalogue.cjs')
// Metal wear uses the spare bank of the workshop atlas. Keep the tooling swatches intact.
module.exports=function(){
 const N=2048,read=k=>decode(path.join(raw,'T_Field6'+k+'.png')).out
 const finish=read('finish'),surface=read('surface'),normal=read('normal')
 let seed=71326
 const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 // tile, base colour, metal, roughness, photograph sample and contrast
 const samples=[
 [45,[70,66,64],176,166,973,563,36,.59],
 [46,[132,136,142],201,124,555,206,59,.8],
 [47,[68,66,75],193,118,642,178,52,.8],
 [48,[145,70,28],55,83,901,202,55,.84],
 [49,[89,40,23],23,73,1068,198,60,.75],
 [50,[216,197,163],8,136,1020,297,28,.67],
 [51,[122,122,125],164,179,1385,204,54,.87],
 [52,[138,152,158],144,159,1840,179,21,.67],
 [53,[39,73,76],19,157,1674,696,28,.52],
 [54,[183,179,174],229,101,93,570,33,.68],
 [55,[200,156,80],212,108,578,527,32,.65],
 [56,[44,39,35],27,152,1072,601,19,.34],
 [57,[177,76,24],45,158,940,603,13,.54],
 [58,[91,89,89],177,131,1388,519,55,.58],
 [59,[173,128,38],63,175,123,324,19,.52],
 [60,[129,92,59],61,172,194,220,102,.95],
 [61,[218,219,209],0,183,1800,134,26,.9],
 [62,[116,87,62],72,187,125,117,52,.86],
 [63,[176,186,198],239,68,626,172,54,.31]]
 const clamp=a=>Math.min(255,Math.max(0,Math.round(a)))
 for(const [id,base,met,rough,x0,y0,r,gain] of samples){
  const start=(id>>3)*256*N+(id%8)*256,H=new Float32Array(65536)
  const at=(x,y,k)=>src.out[4*(y*src.w+x)+k]
  let avg=[0,0,0]
  for(let j=-r;j<r;j++)for(let i=-r;i<r;i++)for(let k=0;k<3;k++)avg[k]+=at(x0+i,y0+j,k)/(4*r*r)
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   let i=4*(start+y*N+x),a=x0+Math.floor((x-128)*r/128),b=y0+Math.floor((y-128)*r/128)
   const fu=(x-128)*r/128,fv=(y-128)*r/128
   const U=fu-Math.floor(fu),V=fv-Math.floor(fv)
   const value=k=>(1-V)*((1-U)*at(a,b,k)+U*at(a+1,b,k))+V*((1-U)*at(a,b+1,k)+U*at(a+1,b+1,k))
   const edge=Math.min(x,y,255-x,255-y)-12
   const g=(noise()-.5)*11,fade=id===57||id===59||id===45
   const grain=value(1)-avg[1],wear=fade&&(grain<-38||noise()<(edge<4?.21:.01))
   for(let k=0;k<3;k++)finish[i+k]=clamp((wear?[67,59,52][k]:base[k])+(value(k)-avg[k])*gain+g+(edge<3?7:0))
   H[y*256+x]=g*.6+grain*(id<=50||id===60?.49:.13)+(wear?-7:0)
   surface[i]=0;surface[i+1]=wear?151:met;surface[i+2]=clamp(rough+g*2-grain*.54)
  }
  for(let q=0;q<24;q++){
   let x=noise()*256,y=noise()*256,dx=noise()-.5,dy=noise()-.5,n=noise()*142
   for(let j=0;j<n;j++,x+=dx,y+=dy){
    if(x<0||y<0||x>=256||y>=256)break
    let p=(y|0)*256+(x|0),i=4*(start+(y|0)*N+(x|0))
    H[p]-=2;surface[i+2]=clamp(rough*.65)
    for(let k=0;k<3;k++)finish[i+k]=clamp(finish[i+k]+11)
   }
  }
  for(let y=1;y<255;y++)for(let x=1;x<255;x++){
   let j=y*256+x,i=4*(start+y*N+x)
   normal[i]=clamp(128+H[j-1]-H[j+1]);normal[i+1]=clamp(128+H[j-256]-H[j+256]);normal[i+2]=255
  }
 }
 // Purpose-built warning tape, dispatch ticket and hammered iron.
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const u=(x/256-.05)/.9,v=(y/256-.05)/.9
  const stamp=(id,colour,gloss,metal)=>{
   const n=4*((id>>3)*256*N+(id%8)*256+y*N+x),grain=(noise()-.5)*18
   for(let k=0;k<3;k++)finish[n+k]=clamp(colour[k]+grain)
   surface[n]=0;surface[n+1]=metal;surface[n+2]=clamp(gloss+grain)
   normal[n]=clamp(128+grain*.62);normal[n+1]=clamp(128+(noise()-.5)*12);normal[n+2]=255
  }
  stamp(7,noise()<.06?[122,109,87]:(20+u*5+v*.63)%1<.49?[218,163,45]:[38,34,31],163,12)
  const code=u>.11&&u<.87&&v>.56&&v<.83&&Math.sin(109*u)+Math.sin(209*u)>.1
  const ink=v>.16&&v<.46&&u>.09&&u<.9&&(u<.36||Math.floor(v*17)%2===1&&Math.sin(97*u)<.5)
  stamp(8,code||ink?[44,46,43]:[212,205,183],179,0)
  stamp(12,noise()<.06?[82,64,43]:[160,73,22],148,82)
 }
 for(let [k,b] of Object.entries({finish,surface,normal}))fs.writeFileSync(path.join(raw,'T_Field6'+k+'.png'),png(N,N,b))
 return {N,finish,surface,normal}
}
