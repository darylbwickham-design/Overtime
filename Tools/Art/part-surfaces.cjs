'use strict';
const {byte,make,inks,metal,rough}=require('./finish.cjs');
const colours=['12161b','292b30','535960','95999a','c2c2bc','dedad0','e18e32','f5bd49','156974','278e8a','bb6b45','d09a50','f3f5ec','71eff0','f6792b','a44131','3b3934','73523a','a87048','b39574','617990','367597','5b547c','8aa051'];
const stone=[
 ['88543b','d79c63','59453d'],['9f846a','d6baa1','64554c'],['44474c','a4acaa','293039'],
 ['b47332','ffce63','593a27'],['2b7973','8dc5a7','174249'],['ded6bf','fff8e8','a69478'],
 ['25272b','707b86','0f1217'],['cb9391','fff4ef','a56875'],['ae4228','ef8d50','6d281d'],
 ['efbd19','fff882','aa6b11'],['7959b6','cbabf0','372864'],['303b30','b0d64e','141d22']
];
const rgb=h=>h.match(/../g).map(k=>parseInt(k,16));
const clamp=v=>Math.max(0,Math.min(1,v)),lerp=(a,b,t)=>a+(b-a)*t;
function hash(x,y){
 let v=Math.imul(x,17791171)^Math.imul(y,1976201);v=Math.imul(v^(v>>>14),13539827);return ((v^(v>>>16))>>>0)/4294967296
}
function noise(x,y){
 let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;u*=u*(3-2*u);v*=v*(3-2*v);
 return lerp(lerp(hash(a,b),hash(a+1,b),u),lerp(hash(a,b+1),hash(a+1,b+1),u),v)
}
function makeSurface(){
 const base=make(false),N=4096,S=N/8;
 const finish=Buffer.alloc(N*N*4),surface=Buffer.alloc(N*N*4),normal=Buffer.alloc(N*N*4);
 for(let k=0;k<64;k++){
  const rock=k>=52,engraved=k>=24&&k<52,steel=[2,3,4,10,11,18,20,30].includes(k);
  const [body,light,dark]=rock?stone[k-52].map(rgb):[colours[k]?rgb(colours[k]):inks[k]];
  const height=new Float32Array(S*S);
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
   const x=i/S,y=j/S,ix=(k%8*S+i),iy=((k>>3)*S+j),idx=(ix+iy*N)*4,bidx=((ix>>1)+(iy>>1)*base.N)*4;
   const grain=hash(ix,iy)-.5,dist=Math.min(x,y,1-x,1-y)-.05;
   let h=0,r=rough[k],m=metal[k],em=base.surface[bidx];
   if(rock){
    const u=x*4.5+9*k,v=y*4.5;
    const coarse=noise(u,v),medium=noise(u*4,v*4),fine=noise(u*21,v*21);
    let crack=Math.abs(noise(u*1.5+medium*.38,v*1.5+coarse*.28+fine*.05)-.49);
    let seam=clamp(1-crack*20),ore=clamp((medium*.42+coarse*.51+fine*.18-.51)*2.8);
    if(k===58){ore*=.52;seam=.37*clamp((noise(3*x,38*y+.5*coarse)-.62)*6)}
    if(k===63)ore=clamp((medium+coarse*.44-.97)*5);
    if(k===60)seam=clamp(1-Math.abs(fine-.35)*13)*.52;
    if(k===62||k===59)ore=clamp(ore*.64+y*.36);
    const sparkle=(grain>.474&&fine>.48)?44:0;
    for(let a=0;a<3;a++)finish[idx+a]=byte(lerp(lerp(dark[a],body[a],.42+medium*.56),light[a],clamp(ore*.76+seam*.47))+grain*19+(fine-.5)*27+sparkle);
    h=coarse*7+medium*4+fine*1.65-seam*.78+grain*.37;
    m=(k===55?.79:k===54?.5:.08)+.07*medium;
    r=(k===55||k===62?.27:k===57?.81:k===59?.35:.62)+.20*(fine-.5)+.18*grain;em=0
   }else{
    const patina=noise(x*5+7*k,y*5),fine=noise(x*32,y*33),stroke=noise(x*2.5+3*k,y*180)-.5;
    const scuff=clamp((noise(4*x+k,y*97+.27*x)-.84)*11)*clamp((fine-.4)*4);
    const wear=clamp(1-Math.abs(dist)*85)*clamp((fine+.5*patina-.58)*2.8);
    const fleck=(patina-.5)*11+(fine-.5)*7+grain*6;
    for(let a=0;a<3;a++){
     let v=engraved?base.finish[bidx+a]:body[a];
     if(!engraved)v+=fleck+(steel?stroke*14+scuff*17:0)+wear*(steel?24:12);
     finish[idx+a]=byte(v)
    }
    h=(fine-.5)*.55+grain*.25+wear*.6+(steel?stroke*.55-scuff*.85:0);
    if(steel){r=k===2?.5:k===4?.24:.36;m=k===2?.68:.85}
    if(engraved){m=base.surface[bidx+1]/255;r=base.surface[bidx+2]/255}
    r+=.14*(patina-.5)+.09*grain+(steel?.12*stroke-.13*scuff:0)-wear*.08
   }
   finish[idx+3]=255;surface[idx]=em;surface[idx+1]=byte(255*m);surface[idx+2]=byte(255*r);surface[idx+3]=255;
   height[i+j*S]=h
  }
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
   const p=j*S+i,b=((k%8*S+i)+((k>>3)*S+j)*N)*4;
   const dx=(height[p-1]-height[p+1]||0)*.29,dy=(height[p-S]-height[p+S]||0)*.29;
   let f=127/Math.sqrt(1+dx*dx+dy*dy);
   normal[b]=byte(128+dx*f);normal[b+1]=byte(128+dy*f);normal[b+2]=byte(128+f);normal[b+3]=255
  }
 }
 return {N,finish,surface,normal}
}
function half(a,w,alpha=false){
 const b=Buffer.alloc(w*w);
 for(let y=0,p=0;y<w;y+=2)for(let x=0;x<w;x+=2,p+=4){
  let q=(y*w+x)*4,r=q+4*w,z=a[q+3]+a[q+7]+a[r+3]+a[r+7];
  for(let c=0;c<3;c++)b[p+c]=alpha?Math.round((a[q+c]*a[q+3]+a[q+4+c]*a[q+7]+a[r+c]*a[r+3]+a[r+4+c]*a[r+7])/(z||1)):(a[q+c]+a[q+4+c]+a[r+c]+a[r+4+c]+2)>>2;
  b[p+3]=(z+2)>>2
 }
 return b
}
module.exports={makeSurface,half};
