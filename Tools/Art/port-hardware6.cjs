'use strict'
// Clip-in covers on the fixed marker housings, relative to each belt or pipe pin.
// Leave a 19 cm window over the luminous chevron. The socket and belt path stay clear.
const M=require('./mesh.cjs'),{box:B,cyl:C,plate,X,Y,Z}=M
for(const pipe of [false,true]){
 const x=pipe?14:62,z=pipe?0:72.384,w=pipe?89:100,h=pipe?33.5:41
 M.save('Field'+(pipe?'Seal':'Guide'),M.stockFinish(()=>M.extract(()=>{
  for(const d of [-1,1]){
   let y=w*d
   for(const side of [-1,1]){
    B(x+2.65,y+side*10.8,z,2.7,2.4,2*h-5,2,.58)
    B(x+4,y+side*10.8,z,1.1,1.55,2*h-10,3,.33)
    const corner=z+side*(h-3.1)
    B(x+2.7,y,corner,3,22,6.1,2,.85)
    for(let s of [-1,1]){
     C([x+4.3,y+7.7*s,corner],1.62,.62,0,X,12)
     C([x+4.85,y+7.7*s,corner],1.22,.8,3,X,6)
    }
    if(pipe)C([x+4.42,y,corner],2.2,.74,4,X,16,1.2,.18)
    else B(x+4.4,y,corner,.81,8.6,1.5,4,.24)
   }
   if(!pipe){
    B(x+2.8,y,z+30,1.5,17,8,1,.45)
    plate([x+3.65,y,z+30],Y,Z,15,6.5,43)
    for(let k=-3;k<=3;k++)B(x+2.95,y+k*2.2,z-30,.71,1.16,5.1,2,.22)
   }
  }
 })))
}
