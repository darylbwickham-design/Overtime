'use strict';
// Transport stock is drawn at a common scale. A loaded pallet uses the
// same toes, fork openings, bearing pads and strap keepers as its return.
const M=require('./mesh.cjs');
const {X,Y,Z,O,T,cos,sin,xy,mul,around,place,plate,face,box,beam,cyl,turn,pipe,sweep,ring}=M;
const names=['Pallet','BeltLoad','GridLoad','TrussLoad','LimeMeal','CuRod','Armoured','Turbine'];
const sides=[-1,1];
function pallet(){
 for(const x of [-29,0,29]){
  box(x,0,1.25,9,49,2.5,2,.65);
  box(x,0,5.25,7,48,6.8,1,.6);
  for(const d of sides){
   box(x,24*d,5.4,8.2,1.4,6,6,.44);
   cyl([x,d*24.8,5],1.14,.58,2,Y,6)
  }
 }
 box(0,0,9,67,51,3,3,.7);
 for(let i=-3;i<=3;i++)box(i*9.5,0,11,8.7,48,1.8,2,.4);
 for(const d of sides){
  box(0,d*24.6,10.65,65,2.7,2.55,1,.42);
  for(const a of sides){
   box(30*a,d*23.2,11.1,6.2,5.6,2.35,6,.5);
   cyl([30*a,d*23.2,12.6],1.05,.85,3,Z,6);
   box(15*a,d*25.5,9.5,11,.68,2.55,7,.15)
  }
  plate([0,d*26.08,10.1],mul(X,-d),Z,13,3.1,43);
  box(33.3*d,0,9,1,18,3.2,1,.24);
  plate([d*33.88,0,9],mul(Y,d),Z,10,2.75,43)
 }
}
function belt(){
 pallet();
 // V blocks support the axle ends. A second rank nests on the first.
 for(const s of sides){
  box(0,s*19,13.2,64,5,3.1,1,.62);
  for(const x of [-30,-10,10,30]){
   box(x,s*19,15.9,4.5,5.4,6.3,3,.7);
   box(x,s*19,19,4.3,5.5,1.1,7,.22)
  }
 }
 for(let row=0;row<2;row++)for(let j=0;j<3-row;j++){
  const x=(2*j+row-2)*10,z=21.15+17.31*row;
  turn([x,0,z],Y,[[-23,0],[-23,3],[-17,3],[-17,8.5,1],[-15,10,2],[15,10,3],[17,8.5,2],[17,3,1],[23,3],[23,0]],4,18);
  for(const d of sides){
   cyl([x,d*13,z],10.12,2.5,1,Y,18,9.5,.18);
   cyl([x,d*17.3,z],6.1,1.1,6,Y,16,3.1,.23);
   cyl([x,d*23,z],1.61,.68,1,Y,6)
  }
 }
 for(const d of sides){
  // Each webbing strap spans the two crowns and clips below the side sill.
  const y=9*d;
  const line=[[-33,9],[-30,24],[-19,44],[-13,48.8],[13,48.8],[19,44],[30,24],[33,9]];
  for(let j=1;j<line.length;j++){
   const [x,z]=line[j-1],[u,v]=line[j];beam([x,y,z],[u,y,v],3.2,.75,7,.12)
  }
  box(0,y,49.5,6,4.5,1.2,2,.3);
  box(0,y,50.1,2.4,3.3,.5,4,.14)
 }
}
function grid(){
 pallet();
 for(const x of [-20,0,20])for(const s of sides){
  const y=s*10.1;
  box(x,y,13.1,18.9,17.7,2.4,1,.6);
  box(x,y,20.7,17.6,16.5,15.4,6,1.2);
  box(x,y,27.8,18.3,17.3,1.5,1,.3);
  box(x,y,29.1,18.7,17.8,2.2,6,.48);
  box(x,y,30.3,13.1,11.6,.79,2,.2);
  plate([x,y,30.76],mul(X,-s),mul(Y,-s),10.8,8.7,41);
  for(const a of sides)for(const d of sides)cyl([x+7.26*a,y+6.67*d,30.37],.68,.52,4,Z,8);
  for(const a of sides){
   const q=x+a*4.4;
   cyl([q,y+s*8.9,20.3],3.1,2.8,2,Y,8,0,.38);
   cyl([q,y+s*10.4,20.3],2.56,2.6,4,Y,12,1.5,.26);
   cyl([q,y+s*10.9,20.3],1.44,.87,0,Y,8)
  }
  box(x,y+s*8.3,25,10,1.2,2,1,.2)
 }
 for(const a of sides){
  const x=10*a;
  box(x,0,31,2.5,47,1,1,.2);
  for(const d of sides){
   box(x,d*23,21.5,2.5,.92,19,1,.18);
   box(x,d*23.5,23,3.6,1.45,4.2,4,.3)
  }
  box(x,0,31.55,3.7,5.5,.83,4,.16)
 }
}
function bundle(){
 for(const d of sides){
  box(27*d,0,1.6,9,43,3.2,2,.8);
  box(27*d,0,3.6,8.4,42,1.1,1,.3)
 }
 for(const y of [-13.5,0,13.5])for(const z of [11,25]){
  for(const s of sides){
   box(0,y,z+5.5*s,89,12,2.9,3,.45);
   for(let j=0;j<6;j++){
    const a=j%2?1:-1;
    beam([-43+j*14.33,y+s*4.5,z+a*5],[-43+(j+1)*14.33,y+s*4.5,z-a*5],2.35,1.9,2,.2)
   }
   box(s*43,y,z,3.3,11.8,10.4,2,.42);
   box(s*44.7,y,z,1.2,7.4,5.7,1,.35)
  }
 }
 for(const x of [-27,27]){
  box(x,0,32.6,4,42.7,1.5,7,.35);
  box(x,0,33.51,5.3,7.3,1.4,1,.32);
  box(x,0,34.25,3.8,2.7,.77,3,.2);
  for(const s of sides){
   box(x,20.8*s,17.4,4,1.51,31.7,7,.38);
   box(x,21.5*s,9,6,1,6,3,.26)
  }
 }
 box(0,-20.15,24,24,1.3,8.9,1,.34);
 plate([0,-20.89,24],X,Z,20,6,43)
}
function meal(){
 // Woven bulk bag. Radius and corner folds vary with fill depth.
 const sections=[[0,21],[3,25],[14,27],[34,26],[43,24],[50,11],[52,7],[58,7],[63,11]];
 const n=32,rows=sections.map(([z,r],i)=>Array.from({length:n},(_,j)=>{
  const a=j*T/n,fold=cos(a*8+.27*i)*.41+sin(a*7-.3*i)*.44;
  const scale=(r+fold)/Math.pow(cos(a)**4+sin(a)**4,.25);
  return [scale*cos(a),scale*sin(a),z+(i>1?.61*cos(4*a)+.3*sin(9*a):0)]
 }));
 for(let j=0;j<n;j++)face([O,rows[0][j],rows[0][(j+1)%n]],5,[0,0,-1]);
 for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++){
  const k=(j+1)%n,A=rows[i-1],B=rows[i],c=i===2&&j%8===4?19:5;
  face([A[j],A[k],B[k]],c);face([A[j],B[k],B[j]],c)
 }
 for(let j=0;j<n;j++)face([[0,0,63.5],rows.at(-1)[j],rows.at(-1)[(j+1)%n]],5,Z);
 for(const s of sides){
  for(const d of sides){
   pipe([[21*s,23*d,33],[21*s,23*d,55],[18*s,20*d,60],[15*s,17*d,60],[12*s,15*d,43]],1.6,17,2.6);
   const seam=[[19,1],[22.4,9],[23,16],[22,37],[20,44],[17,45]];
   for(let j=1;j<seam.length;j++){
    const [a,z]=seam[j-1],[b,h]=seam[j];
    beam([a*s,a*d,z],[b*s,b*d,h],3.2,2.4,17,.15)
   }
  }
  box(0,26.36*s,24,21,2.7,17,17,.83);
  plate([0,27.84*s,24],mul(X,-s),Z,18,14,44)
 }
 ring([0,0,54],Z,8.2,1.15,1,24,7);
 ring([0,0,56.1],Z,8.3,.9,6,24,6);
 box(0,-8,55.3,6,4,4.6,3,.7)
}
function rod(){
 const r=25.4,q=2.18;
 const spiral=Array.from({length:217},(_,i)=>xy(T*i/36,r,3.2+i*4.47/36));
 sweep(spiral,q,10,10);
 cyl([0,0,16.6],23.75,25.1,18,Z,32,16.7,.8);
 for(const z of [4.4,9,13.6,18.2,22.8,27.4])ring([0,0,z],Z,17.8,2.17,10,32,7);
 for(const d of sides)ring([0,0,16.1+d*12.24],Z,21.6,2.19,18,32,8);
 around(4,a=>place(O,Z,a,()=>{
  for(const z of [.65,32.35])box(21.6,0,z,15.1,4.4,1.3,1,.32);
  for(const x of [14.65,28.55])box(x,0,16.5,1.28,4.4,32.9,1,.28);
  box(29.3,0,17,1.3,6.5,8,3,.5);
  box(29.91,0,17,1.3,4.9,3,4,.3);
  box(21.5,0,33.2,7,5,.9,6,.24)
 }),T/8);
 box(0,-26.9,18,16,2,9,5,.5);
 plate([0,-28.03,18],X,Z,14,5,43)
}
function stator(){
 // Laminated shell with eight individually insulated teeth and two return leads.
 cyl([0,0,17],30,26,2,Z,32,25.6,.86);
 for(let i=0;i<6;i++)cyl([0,0,7+i*4],30.5,1.85,3,Z,32,29.5,.28);
 for(const z of [4.2,30.2])cyl([0,0,z],31.6,3.9,1,Z,32,24.8,.6);
 around(8,a=>place(O,Z,a,()=>{
  box(20,0,17.5,15,6,27.5,2,.42);
  box(12.9,0,17.3,2.3,7.1,26.6,3,.4);
  box(19.6,0,17.5,10.3,9,31,1,.9);
  for(const x of [16.4,19.6,22.8]){
   const loop=[[-5.4,5.3],[-4.2,2.4],[-2.6,1.45],[2.6,1.45],[4.2,2.4],[5.4,5.3],[5.4,29.5],[4.2,32.4],[2.6,33.65],[-2.6,33.65],[-4.2,32.4],[-5.4,29.5],[-5.4,5.3]];
   sweep(loop.map(([y,z])=>[x,y,z]),1.41,10,8,false)
  }
  cyl([27.9,0,32.7],1.21,1.14,3,Z,6)
 }));
 for(const d of sides){
  pipe([[20,-7*d,33.2],[22,-8*d,38.7],[29,-8*d,38.7],[34,-8*d,32],[34,-8*d,23]],1.14,d>0?15:1,2.8);
  cyl([34,-8*d,27],1.9,4,4,Z,12,0,.29)
 }
 box(30.5,0,17,8.6,23,13,1,1);
 box(34.7,0,17,2.4,21,11,6,.6);
 plate([36,0,17],Y,Z,17,6,43)
}
function turbine(){
 // A transport cradle bears on the journals. Alternating stator and rotor
 // stages are formed from tapered, pitched airfoils around a keyed shaft.
 const z=28;
 turn([0,0,z],X,[[-43,0],[-43,4],[-39,5],[-32,5],[-30,7],[-24,7],[-23,11,2],[22,13,2],[25,8],[35,8],[38,6],[42,6],[42,0]],4,24);
 for(const d of sides){
  const x=d*30;
  box(x,0,1.7,16,41,3.4,1,.55);
  box(x,0,6,12,29,7,3,.7);
  box(x,0,14.6,11,22,12,2,.8);
  cyl([x,0,z],13,10,2,X,20,7,.8);
  cyl([x+d*5,0,z],11,2.3,6,X,16,7,.26);
  for(const s of sides){
   beam([x,s*15,3],[x,s*10,24],5,5,6,.52);
   cyl([x,s*17.3,3.8],1.44,1.3,3,Z,6);
   if(d===1)box(0,s*18,1.4,60,4,2.8,2,.55)
  }
 }
 for(let i=0;i<3;i++){
  const x=-16+16*i,r=20.5+2.2*i,pitch=i===1?-1:1;
  cyl([x,0,z],14+i,11,3,X,24,8,.95);
  for(const s of sides)cyl([x+s*5.5,0,z],14.7+i,1.7,1,X,24,9,.2);
  around(15,a=>place([x,0,z],X,a,()=>{
   const blade=(h,y,slope,l)=>[[-l,-.67],[l*.41,-1.01],[l,.05],[l*.25,.77],[-l,.57]].map(([u,v])=>[u,y+v+pitch*u*slope,h]);
   const sections=[blade(12+i,-1,.22,5.46),blade(18+i,0,.44,4.61),blade(r,1,.72,3.85)];
   for(let j=1;j<sections.length;j++){
    const U=sections[j-1],V=sections[j];
    for(let k=0;k<U.length;k++){
     const m=(k+1)%U.length,c=i===1?19:k===1?3:4;
     face([U[k],U[m],V[m]],c);face([U[k],V[m],V[k]],c)
    }
   }
   face(sections.at(-1),3,Z)
  }),i*.14);
  if(i===1)cyl([x,0,z],r+1.27,9,2,X,32,r-.32,.28);
 }
 for(const s of sides)box(0,s*17.7,2.3,15,5.7,3,6,.4);
 plate([0,-20.65,2.25],X,Z,12,2.4,43);
 cyl([40.2,0,z],10.7,5,3,X,16,5.3,.57);
 around(6,a=>cyl([43,8*cos(a),z+8*sin(a)],.93,.93,2,X,6))
}
function model(k){
 const draw={Pallet:pallet,BeltLoad:belt,GridLoad:grid,TrussLoad:bundle,LimeMeal:meal,CuRod:rod,Armoured:stator,Turbine:turbine}[k];
 if(!draw)throw Error('Unknown dispatch part '+k);
 const m=M.stockFinish(()=>M.extract(draw));
 const {lo,centre,size}=M.bounds(m),R=Math.max(...m.v.map(p=>Math.hypot(p[0]-centre[0],p[1]-centre[1])));
 const scale=Math.min((k==='TrussLoad'?100:82)/Math.max(...size),53/R);
 m.v=m.v.map(([x,y,z])=>[(x-centre[0])*scale,(y-centre[1])*scale,(z-lo[2])*scale]);
 return m
}
module.exports={names,model};
