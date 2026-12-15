'use strict';
// Fluid heights and tooling are measured in the same process-local cm as plant.cjs.
// The two inspection surfaces run underneath close-fitting protective hoods.
const {T,Z,X,Y,O,box,beam,cyl,pipe,turn,place,ring,around,face,xy,unit,sub,cross,add,mul}=require('./mesh.cjs');
const {stroke,hold}=require('./motion.cjs');
const {sin,cos,PI,exp}=Math;
const disc=(p,r,l,m,h=0,n=20,b=0)=>cyl(p,r,l,m,Z,n,h,b);
const level=(j,t)=>{
 const [a,b,c,d]=[[.013,.25,.29,.67],[.24,.62,.72,.945],[.40,.75,.81,.985]][j];
 return -143+hold(t,a,b,c,d,.32)*([294,261,212][j]+2.4*sin(T*t*5+j))
};
const sides=[-1,1];
function surface(map,n,m,ink,uv) {
 const row=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>{
  const u=i/n,v=j/m,p=map(u,v),e=.00002;
  const a=sub(map(u+e,v),map(u-e,v)),b=sub(map(u,v+e),map(u,v-e));
  const z=unit(cross(a,b));
  return {p,z:z[2]<0?mul(z,-1):z,tex:uv?uv(p):[u,v]}
 }));
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const corners=[row[i][j],row[i+1][j],row[i+1][j+1],row[i][j+1]];
  const material=typeof ink==='function'?ink(i,j):ink;
  face(corners.map(c=>c.p),material,corners.map(c=>c.z),corners.map(c=>c.tex))
 }
}
const gaugeY=x=>x===0?-221:-383;
function float(x,sy){
 const p=[x-8,gaugeY(x),547];
 disc(p,25,14,2,18,24,1.4);
 disc(p,26,5,13,21,24);
 for(const d of sides)disc(add(p,[0,0,8*d]),23,4,4,18,24);
 // The graduated ruler sits to the right of the sight tube.
 beam([x+14,p[1],547],[x+39,p[1],547],5,8,7)
}
// The liquid is a single recessed surface under the inspection slots.
// Normals follow a smooth vortex. The inlets are inside the dosing port
// or up at the washer screen, away from the open portions of this lid.
function bath(work,wash){
 const recipe=wash?[
   ['Ore wash',22,['Alumina','SilicaRecovery','SaltLeach','SpentWash']],
   ['Fines',21,['WashFines','WashCatalyst','StripCatalyst']],
   ['Rinse',21,['Immerse','DepositGlass','WetGrind']]
 ]:[
   ['Aqueous',21,['Coolant','Oilcoolant','SaltAcid','Fillerrecovery','CooledBattery','BayerCharge','BleachedStock','SulfurScrub']],
   ['Carbon',22,['BlendedFuel','CrackResidue','TyreRubber','FilmCoat','Potting','ThermalFiller','Degrease']],
   ['Mineral',22,['Seal','ResinExtraction','RubberCompounding','FilmEtching','BayerReturn','Desilicate','BauxiteScrub']]
 ];
 const mx=require('./mixer32.cjs');
 const centre=wash?[0,0,279]:[mx.tank,0,495],R=wash?717:329;
 for(const [name,ink,recipes] of recipe){
  work(name+' bath',centre,()=>{
   const point=(u,v)=>{
    const a=T*u,r=(wash?102:11)+(R-(wash?102:11))*v;
    const h=wash?1.7*sin(3*a+v*8)+1.1*cos(5*a-v*19)+2.1*v:
      -19*(1-v)**2+2.3*sin(2*a+v*8)+1.5*cos(4*a+14*v)+.84*sin(7*a-9*v);
    return add(centre,xy(a,r,h))
   };
   surface(point,96,15,ink,p=>[.5+(p[0]-centre[0])/(2*R),.5+p[1]/(2*R)])
  },t=>{
   const rise=wash?10*hold(t,.044,.4,.686,.975):mx.level(t)*56;
   const phase=wash?T*t-.17*sin(T*t):T*(.35*t+1.65*stroke(t,.11,.911,.42));
   return [[0,0,rise],Z,phase,[1,1,wash?1:.52+.48*hold(t,.08,.48,.708,.994)]]
  },{recipes})
 }
}
function mixer(work){require('./mixer32.cjs').job(work);bath(work,false)}
function washer(work){require('./washer32.cjs').job(work);bath(work,true)}
function still(work){
 for(let j=0;j<3;j++){
  const x=(j-1)*572,y=(j===1?104:-88)-[213,234,201][j]-29;
  const gy=gaugeY(x),p=[x-8,gy,370],ink=[18,21,28][j];
  // The cylindrical sight tube, meniscus, and guided float share an elevation.
  work(['Charge receiver','Condensate level','Light fraction'][j],p,()=>{
   turn(p,Z,[[0,0],[0,15],[335,15],[349,14],[350,0,31]],ink,22);
   cyl([p[0]-7,p[1]-12,545],2,350,31,Z,8)
  },t=>[O,Z,0,[1,1,(177+level(j,t))/350]]);
  box(x+28,gy+12,545,21,10,382,1,2);
  for(let i=0;i<21;i++)box(x+28,gy+6,383+i*16,i%5?11:20,3,i%5?2:4,i%5?4:7);
  for(const z of [359,731]){
   const dz=z<500?-1:1;
   cyl([x-8,(gy+y+95)/2,z],11,y+95-gy,3,Y,14);
   box(x+13,gy+12,z,48,13,11,3,2);
   disc([x-8,gy,z],25,23,2,0,22,3);
   disc([x-8,gy,z+dz*9],26,5,7,0,22)
  }
  const side=j===1?-1:1,sx=x+side*98;
  pipe([[sx,y+122,853],[sx,y-11,853],[sx,y-11,939],[sx,y+171,939],[sx,y+171,870]],16,2,2.2);
  const knob=[sx,y-38,896];
  for(const z of [866,926])disc([sx,y-11,z],22,9,3,0,16,1);
  cyl([sx,y-17,896],26,41,1,Y,18,0,4);
  work('Outlet valve '+j,knob,()=>{
   ring(knob,Y,39,5,6,28,8);
   for(const a of [-1,1])beam([sx-28,knob[1],896-a*28],[sx+28,knob[1],896+a*28],7,8,7);
   cyl([sx,y-47,896],12,18,4,Y,8);
   cyl([sx+39,y-50,896],7,24,5,Y,8)
  },t=>[O,Y,2.34*hold(t,...[[.22,.29,.65,.72],[.65,.72,.91,.975],[.74,.805,.94,.996]][j])])
 }
}
function fluid({b,work}){
 ({Still:still,Mixer:mixer,Washdeck:washer})[b.id](work)
}
module.exports=Object.assign(fluid,{level,float});
