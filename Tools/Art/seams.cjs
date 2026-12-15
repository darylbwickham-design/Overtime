'use strict';
const {X,Y,Z,add,sub,mul,unit,cross,cos,sin,T,face,cyl,box,pipe,place,extract,around,xy,plate,stockFinish,bounds}=require('./mesh.cjs');
const {seams,parts}=require('../seams.cjs');
// Eroded bedrock, with dislocated strata. Adjacent facets share vertex positions and
// a portion of the normal. Mineral bands follow the fracture instead of the UV box.
function fragment(center,rx,ry,h,seed,c){
 const n=11+seed%4;
 let s=seed;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
 const outline=Array.from({length:n},(_,i)=>[T*(i+.25*rnd())/n,.79+.23*rnd(),.085*rnd()]);
 function row(r,z,dx){
  return outline.map(([a,b,j])=>{
   const q=r*b*(.935+.125*rnd()),v=cos(a)*q;
   return add(center,[rx*(v+dx),ry*(sin(a)*q+.11*v),h*(z+(z>0?j+.09*v:0))])
  })
 }
 const rings=[row(.92,0,0),row(1,.24,0),row(.92,.48,.06),row(.89,.56,.07),row(.77,.76,.1),row(.43,.91,.18)];
 const top=add(center,[.18*rx,.037*ry,h*1.025]);
 const draw=(a,b,d,k)=>{
  let norm=unit(cross(sub(b,a),sub(d,a)));
  const smooth=p=>unit(add(mul(norm,.75),mul(unit(sub(p,add(center,[0,0,h*.32]))),.25)));
  face([a,b,d],k,[smooth(a),smooth(b),smooth(d)])
 };
 for(let i=0;i<n;i++){
  const l=(i+1)%n;
  for(let t=1;t<rings.length;t++){
   let [a,b,d,e]=[rings[t-1][i],rings[t-1][l],rings[t][l],rings[t][i]];
   let col=t===3?c[3]:t===1?c[0]:t===5?c[1]:i%5===1?c[2]:c[0];
   draw(a,b,d,col);draw(a,d,e,col)
  }
  draw(rings.at(-1)[i],rings.at(-1)[l],top,i%5===3?c[3]:c[1]);
  draw(rings[0][l],rings[0][i],center,c[0])
 }
}
function ore(idx){
 const c=idx>=0?seams[idx][3]:[16,2,17,10];
 fragment([-4,3,0],29,21,27+(idx%4)*3,331+17*idx,c);
 fragment([14,-10,0],17,14,19,441+idx,c);
 fragment([-16,-16,0],12,8,12,663+idx,c);
}
function outcrop(){
 return extract(()=>{
  const c=[16,2,17,10];
  fragment([0,0,-29],330,247,61,51,c);
  for(let i=0;i<11;i++){
   const a=i*2.39996,r=64*Math.sqrt(i);
   place([r*cos(a),r*sin(a)*.71,-23],Z,a*.23,()=>fragment([0,0,0],140-i*3,79,114-r*.23,114+i,c));
  }
 })
}
function tool(id){
 const d=(x,y,z,r,h,c,hole=0)=>cyl([x,y,z],r,h,c,Z,24,hole,.53);
 if(id==='Grit'||id==='Gangue'||id==='BlackSand'||id==='Flux'){
  const tone=({Grit:[19,5],Gangue:[17,2],BlackSand:[16,0],Flux:[30,12]})[id];
  for(let i=0;i<14;i++){const p=xy(i*2.4,Math.sqrt(i)*6,0);fragment(p,11,8,20-i*.82,i+23,[...tone,...tone])}
 }else if(id==='CopperMatte'){
  for(let i=-1;i<=1;i++)box(0,11*i,6,40,10,11,i===0?18:10,2);
  box(0,0,15,37,16,7,10,1.5,.19)
 }else if(id==='Liner'){
  for(let i=0;i<3;i++){d(0,0,3+i*7,20,6.8,17,12);d(0,0,6+i*7,18,.9,19,13)}
  around(8,a=>d(16*cos(a),16*sin(a),20,1.3,1,1))
 }else if(id==='Lead'||id==='Loom'){
  for(let i=0;i<(id==='Lead'?2:4);i++){
   const path=Array.from({length:27},(_,j)=>xy((j+2)*.208,22-i*3.4,2+i*2.5));
   pipe(path,1.65,[6,1,20,8][i],2.4);
   const p=path.at(-1);cyl(add(p,[0,3,0]),2.25,6,10,Y,12);
  }
  for(let a of [0,2.4,4.3])place(xy(a,17,6),Z,a,()=>box(0,0,0,17,4,12,4,1));
  if(id==='Loom')box(19,-7,7,22,10,14,1,1.4);
 }else if(id==='Rack'){
  box(0,0,2,51,36,4,1,1);box(0,13,15,50,7,28,3,1.2);
  for(let i=-2;i<=2;i++){
   box(i*9,0,14,8,23,22,2,1);box(i*9,-12,15,7,4,17,i===-2?6:5,.6);
   box(i*9,-14.4,19,4,1,3,8);d(i*9,1,25,2.5,3,10)
  }
 }else if(id==='Core'){
  for(let i=-1;i<=1;i++){
   cyl([0,i*13,7],6.3,42,16+i+1,X,16,0,.5);
   for(let s of [-1,1])cyl([s*17,i*13,7],6.7,3,6,X,16);
  }
  box(0,0,1,47,43,2,2,.45)
 }else if(id==='Section'){
  box(0,0,2,53,35,4,4,.8);box(1,0,4.6,31,29,1.4,2,.36);
  d(0,0,6.2,12,2,10);d(0,0,7.5,10.4,1,17);
  for(let j=0;j<5;j++)box(-21,5*j-10,4.6,3,1,1,0)
 }else if(id==='Jig'){
  for(let z of [2,18])box(0,0,z,49,33,4,3,.6);
  for(let x of [-19,19])for(let y of [-11,11]){d(x,y,11,3,21,2);d(x,y,22,3.6,2,1)}
  d(0,0,14,11,18,10,6);d(0,0,24,9,3,4,6)
 }else{
  const book=id==='Log';
  box(0,0,1.5,42,30,3,book?8:2,.65);
  for(let i=0;i<4;i++)box(1,0,3.7+i*1.6,39,29,1.36,book?5:3,.3);
  box(-17,0,6,6,31,10,book?8:6,.8);
  if(book){
   box(1,0,10,39,30,1.2,8,.35);box(5,-1,11,22,15,.9,5);
   for(let i=0;i<4;i++)box(3,4-3*i,11.6,i===0?12:16,1,.4,1)
  }else for(let i=0;i<6;i++)for(let j=0;j<4;j++)if((i+3*j)%4!==1)d(5*i-9,j*6-9,9.3,1.55,.6,0)
 }
}
function model(k){
 const j=seams.findIndex(v=>v[1]===k);
 const m=stockFinish(()=>extract(()=>j>=0||k==='Cassiterite'?ore(j):tool(k)));
 const {centre,lo,size}=bounds(m);
 const f=Math.min(75/Math.max(...size),49/Math.max(...m.v.map(p=>Math.hypot(p[0]-centre[0],p[1]-centre[1]))));
 m.v=m.v.map(p=>mul(sub(p,[centre[0],centre[1],lo[2]]),f));return m
}
module.exports={model,outcrop,owns:k=>k==='Cassiterite'||!!parts[k]||seams.some(s=>s[1]===k)};
