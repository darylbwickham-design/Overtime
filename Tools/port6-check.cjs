'use strict';
// Independent of hardware.port. Recover the actual open volume and its lip
// from triangles. Run with node Tools/port6-check.cjs or pass --baked to
// check exported meshes. --static skips the sampled movement sweep.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {buildings}=require('./catalog.cjs'),plant=require('./Art/plant.cjs');
const {cam}=require('./Art/motion.cjs');
const baked=process.argv.includes('--baked'),motion=!process.argv.includes('--static');
const rigs=baked?require('../Design/rigs.json'):null;
function model(b,i){
 if(!baked)return plant(b,i);
 const read=k=>JSON.parse(fs.readFileSync(path.join(require('./Art/finish.cjs').raw,'SM_'+k+'.json'),'utf8'));
 return {base:read(b.id),rigs:rigs[b.id],pieces:rigs[b.id].map(p=>read(p.name))}
}
// Signed distances are positive inside. Sutherland-Hodgman clipping also
// catches a single face spanning the entire mouth with no vertices inside.
function clipped(tri,planes){
 let poly=tri;
 for(const [u,v,w,q] of planes){
  const cut=[];let prev=poly.at(-1),a=prev[0]*u+prev[1]*v+prev[2]*w+q;
  for(const p of poly){
   const r=p[0]*u+p[1]*v+p[2]*w+q;
   if((a>0)!==(r>0))cut.push(prev.map((x,j)=>x+(p[j]-x)*a/(a-r)));
   if(r>0)cut.push(p);
   a=r;prev=p
  }
  if(!cut.length)return null;poly=cut
 }
 return poly[0]
}
function prism(x,X,y,Y,z,Z,r){
 const p=[[1,0,0,-x],[-1,0,0,X],[0,1,0,-y],[0,-1,0,Y],[0,0,1,-z],[0,0,-1,Z]];
 if(r)for(let k=0;k<32;k++){
  const t=k*Math.PI/16;p.push([0,Math.cos(t),Math.sin(t),r])
 }
 return p
}
function ports(b){
 const result=[],[,si,so,fi,fo]=b.ports;
 for(let s of [-1,1]){
  const belts=s<0?si:so,n=belts+(s<0?fi:fo);
  const pitch=Math.min(275,(b.w-230)/Math.max(n-1,1));
  for(let i=0;i<n;i++){
   const fluid=i>=belts,y=(i-(n-1)*.5)*pitch,z=fluid?180:100;
   const name=b.id+' '+(s<0?'in':'out')+(i+1)+' '+(fluid?'pipe':'belt');
   // A round 116 cm bore up to the recessed socket plate 60.5 cm
   // behind the face (2.5 cm tolerance). For belts the cargo channel
   // begins 26 cm below belt datum, above the recessed return rollers.
   const bore=fluid?prism(-58,.01,-58,58,-58,58,58):prism(-90,.01,-78,78,-26,122);
   const outside=fluid?prism(.01,40,-99,99,-99,99,99):prism(.01,40,-113,113,-83,166);
   // Opposite side witness windows straddle the ferrule or the vertical
   // jamb. Both must contain art at the registered belt or pipe height.
   const lip=[-1,1].map(d=>prism(-10,-.1,d*(fluid?73:99)-5,d*(fluid?73:99)+5,-8,8));
   result.push({name,fluid,y,z,s,l:b.l/2,lip,bore,outside,marks:[false,false]})
  }
 }
 return result
}
const errors=new Set();
function probe(m,v,p,source){
 const {y,z,s,l}=p;
 const shift=a=>[s*a[0]-l,a[1]-y,a[2]-z];
 for(const [i,j,k] of m.tri){
  const a=v[i],b=v[j],c=v[k];
  if(Math.max(s*a[0],s*b[0],s*c[0])<l-100||Math.min(a[1],b[1],c[1])>y+114||
     Math.max(a[1],b[1],c[1])<y-114||Math.min(a[2],b[2],c[2])>z+167||Math.max(a[2],b[2],c[2])<z-100)continue;
  const tri=[shift(a),shift(b),shift(c)];
  if(!source)for(let j=0;j<2;j++)if(!p.marks[j]&&clipped(tri,p.lip[j]))p.marks[j]=true;
  const hit=clipped(tri,p.bore)||clipped(tri,p.outside);
  if(hit){
   const key=p.name+' '+(source||'housing');
   if(!errors.has(key))console.error(key+' obstructed (local xyz) '+hit.map(a=>a.toFixed(1)).join(','));
   errors.add(key);return
  }
 }
}
let belts=0,pipes=0,poses=0;
for(const [index,b] of buildings.entries()){
 const sockets=ports(b),{base,pieces,rigs:parts}=model(b,index);
 for(const p of sockets){
  probe(base,base.v,p);
  if(!p.marks.every(Boolean)&&!errors.has(p.name+' housing')){
   console.error(p.name+' missing mouth at datum');errors.add(p.name+' missing')
  }
  if(p.fluid)pipes++;else belts++
 }
 if(motion&&sockets.length)for(const [i,p] of parts.entries()){
  const m=pieces[i],curve=cam(b.id,p);
  const reach=m.v.reduce((r,v)=>Math.max(r,Math.hypot(...v)),0);
  for(let j=0;j<32;j++){
   const q=curve.sample(j/32),sc=q.slice(7,10);
   if(Math.min(...sc)<.0001)continue;
   poses++;
   const [x,y,z]=p.pivot.map((a,k)=>a+q[k]);
   const radius=reach*Math.max(...sc);
   const near=sockets.filter(t=>t.s*x+radius>t.l-100&&Math.abs(t.y-y)<114+radius&&z-radius<t.z+167&&z+radius>t.z-100);
   if(!near.length)continue;
   const [u,v,w,c]=q.slice(3,7);
   const points=m.v.map(([a,b,d])=>{
    a*=sc[0];b*=sc[1];d*=sc[2];
    const r=v*d-w*b+c*a,s=w*a-u*d+c*b,t=u*b-v*a+c*d;
    return [x+a+2*(v*t-w*s),y+b+2*(w*r-u*t),z+d+2*(u*s-v*r)]
   });
   for(const pin of near)probe(m,points,pin,p.name)
  }
 }
}
console.log('Port geometry '+(baked?'export':'source')+' machines='+buildings.length+' belts='+belts+' pipes='+pipes+' sampled poses='+poses+' issues='+errors.size);
assert.equal(errors.size,0);
