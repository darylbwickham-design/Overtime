'use strict';
// Geometry relative to the connection pin, +X points away from the machine.
const M=require('./mesh.cjs'),{box,beam,save,extract,face,X}=M;
function build(){
 const draw=(key,fn)=>save('Port5'+key,extract(fn));
 for(const pipe of [false,true]){
  const w=pipe?89:100,z=pipe?0:72.384,x=pipe?14:62;
  draw(pipe?'Collar':'Lining',()=>{
   for(const d of [-1,1])box(x,d*w,z,5,pipe?22:25,pipe?67:82,0,2);
   if(!pipe){
    // Deep light trap follows the chamfered inner frame.
    const p=[[-91,-86],[-79,-99],[79,-99],[91,-86],[91,86],[79,99],[-79,99],[-91,86]];
    // Native belt endpoint is X=0. Hide its normal inventory handoff
    // behind the inner lip, including the conveyor's own end cap.
    const rear=44,front=62;
    face(p.map(([a,b])=>[rear,a,b+z]),0,X);
    // UV0.x encodes diffuse exposure. Keep the gasket and guides clear.
    const weight=t=>.0001+.9998*(t*t*(3-2*t))**2;
    for(let j=0;j<10;j++){
     const lo=j/10,hi=(j+1)/10;
     const at=([a,b],t)=>[rear+(front-rear)*t,a*(1+.014*t),z+b];
     const uv=(t,v)=>[(8*weight(t)-.05)/.9,v];
     for(let i=0;i<8;i++){
      const l=p[i],r=p[(i+1)%8];
      face([at(l,lo),at(r,lo),at(r,hi),at(l,hi)],0,
       M.unit(M.cross(M.sub(at(l,hi),at(l,lo)),M.sub(at(r,lo),at(l,lo)))),
       [uv(lo,0),uv(lo,1),uv(hi,1),uv(hi,0)]);
     }
    }
   }
  });
  for(const dir of [-1,1])draw((pipe?'Pipe':'Belt')+(dir>0?'Out':'In'),()=>{
   for(const d of [-1,1])for(const j of [-1,1]){
    const y=d*w,t=d*dir;
    const v=[[8,0],[-4,j*25],[-9,j*22],[2,0]];
    face(v.map(([a,b])=>[x+2.85,y+a*t,z+b]),0,X)
   }
  })
 }
}
module.exports=build;
