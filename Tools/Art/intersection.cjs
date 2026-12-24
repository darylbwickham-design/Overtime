'use strict';
// Clip against six planes. Testing only vertices misses rails crossing a long opening.
function clips(a,b,c,box){
 let v=[a,b,c];
 for(let i=0;i<6;i++){
  const k=i%3,bound=box[i],dir=i<3?1:-1;
  let w=[],last=v[v.length-1],d0=dir*(last[k]-bound);
  for(const p of v){
   const d=dir*(p[k]-bound);
   if((d0>0)!=(d>0))w.push(last.map((x,j)=>x+(p[j]-x)*d0/(d0-d)));
   if(d>0)w.push(p);
   last=p;d0=d;
  }
  if(!w.length)return false;v=w;
 }
 return true
}
function hit(m,box){
 for(const [i,j,k] of m.tri){
  const a=m.v[i],b=m.v[j],c=m.v[k];
  if(Math.max(a[0],b[0],c[0])<=box[0]||Math.min(a[0],b[0],c[0])>=box[3]||
     Math.max(a[1],b[1],c[1])<=box[1]||Math.min(a[1],b[1],c[1])>=box[4]||
     Math.max(a[2],b[2],c[2])<=box[2]||Math.min(a[2],b[2],c[2])>=box[5])continue;
  if(clips(a,b,c,box))return [a,b,c];
 }
}
module.exports=hit;
