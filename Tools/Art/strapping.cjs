'use strict';
const {box,face,cos,sin}=require('./mesh.cjs'),sides=[-1,1];
// Continuous tension band. Follow the contact edges of the load in YZ,
// sweeping the stock thickness around each bend and back under the bundle.
function tensionBand(x,w,c,profile,clip=2){
 const n=profile.length,t=.43;
 const angle=profile.map(([y,z],i)=>{const b=profile[(i+1)%n];return Math.atan2(y-b[0],b[1]-z)});
 const edge=[];
 profile.forEach(([y,z],i)=>{
  const a=angle[(i+n-1)%n],d=(angle[i]-a+2*Math.PI)%(2*Math.PI);
  for(let j=0;j<=4;j++){
   const v=a+d*j/4;
   const at=(s,r)=>[x+s*w/2,y+r*cos(v),z+r*sin(v)];
   edge.push([at(-1,.008),at(1,.008),at(1,t),at(-1,t)])
  }
 });
 edge.forEach((a,i)=>{
  const b=edge[(i+1)%edge.length];
  for(let j=0;j<4;j++){
   const k=(j+1)%4;
   face([a[k],b[k],b[j],a[j]],c)
  }
 });
 const top=Math.max(...profile.map(p=>p[1]));
 box(x,0,top+t, w+.44,3.96,.49,clip,.13);
 for(const s of sides)box(x,s*1.18,top+t+.23,w+.25,.38,.19,3,.065)
}

// Tangent spans on bundles of round stock. Circumscribe the rounded turns
// so the chord between samples never enters a bar.
function wrapBars(x,width,colour,centres,radius){
 const loop=[],n=centres.length;
 const angle=centres.map(([y,z],i)=>{const q=centres[(i+1)%n];return Math.atan2(y-q[0],q[1]-z)});
 centres.forEach(([y,z],i)=>{
  const start=angle[(i+n-1)%n],sweep=(angle[i]-start+2*Math.PI)%(2*Math.PI);
  const count=Math.ceil(sweep/(Math.PI/24)),step=sweep/count,r=radius/Math.cos(step/2);
  for(let j=0;j<count;j++)loop.push([y+r*cos(start+step*(j+.5)),z+r*sin(start+step*(j+.5))])
 });
 tensionBand(x,width,colour,loop,4)
}
module.exports={tensionBand,wrapBars};
