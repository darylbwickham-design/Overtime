'use strict';
// Coplanar cutbacks. Every closed primitive has its own paint and UVs.
// When faces lie on the same plane, keep the small fitment or stencilled
// face intact and subtract only its footprint from the metal underneath.
// No mesh-wide depth bias, shell inflation, or movement of contact surfaces.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const d=Math.hypot(...a)||1;return [a[0]/d,a[1]/d,a[2]/d]};
const eps=1e-7;
const side=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
const area=p=>{
 let s=0;for(let i=2;i<p.length;i++)s+=side(p[0],p[i-1],p[i]);return Math.abs(s)
};
// Keep a disjoint set of surviving convex pieces. The remaining polygon
// after the third cut is the exact region both faces would have drawn.
function difference(poly,mask) {
 let inside=poly,kept=[];
 const dir=Math.sign(side(...mask));
 for(let i=0;i<3;i++){
  const a=mask[i],b=mask[(i+1)%3];
  const line=dir/Math.hypot(b.x-a.x,b.y-a.y);
  const inner=[],outer=[];
  let p=inside.at(-1),u=side(a,b,p)*line;
  for(const q of inside){
   const v=side(a,b,q)*line;
   if((u>eps&&v< -eps)||(u< -eps&&v>eps)){
    const t=u/(u-v),c={x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t};
    inner.push(c);outer.push(c)
   }
   if(v>=-eps)inner.push(q);
   if(v<=eps)outer.push(q);
   p=q;u=v;
  }
  if(inner.length<3)return;
  if(outer.length>=3)kept.push(outer);
  inside=inner;
 }
 const removed=area(inside);
 if(removed>2e-6)return {kept,removed}
}
function planes(m,owners=null){
 const bins=new Map(),faces=new Map();
 for(let i=0;i<m.tri.length;i++){
  const t=m.tri[i],a=m.v[t[0]],b=m.v[t[1]],c=m.v[t[2]];
  const n=norm(cross(sub(b,a),sub(c,a)));
  // The bucket must also determine the projection. Equal slopes on
  // mirrored 45 degree beams can differ by one floating point ULP.
  const q=n.map(v=>Math.round(v*10000));
  const z=Math.abs(q[0])>Math.abs(q[1])?(Math.abs(q[0])>Math.abs(q[2])?0:2):(Math.abs(q[1])>Math.abs(q[2])?1:2);
  if(!n[z])continue;
  const x=(z+1)%3,y=(z+2)%3;
  const key=q.join('/')+'/'+Math.round(dot(n,a)*1000);
  let group=bins.get(key);
  if(!group)bins.set(key,group=[]);
  const p=[{x:a[x],y:a[y]},{x:b[x],y:b[y]},{x:c[x],y:c[y]}];
  const uv=m.uv[t[0]],ink=Math.floor(8*uv[0])+8*Math.floor(8*uv[1]);
  const f={i,t,p,n,z,ink,src:owners?owners[i]:0,lo:Math.min(a[x],b[x],c[x]),hi:Math.max(a[x],b[x],c[x]),left:Math.min(a[y],b[y],c[y]),right:Math.max(a[y],b[y],c[y])};
  group.push(f);
  faces.set(t[0],(faces.get(t[0])||0)+area(p));
 }
 return {bins,faces}
}
function paintOrder(a,b,faces){
 if((a.ink>=32)!=(b.ink>=32))return a.ink>=32?1:-1;
 const size=faces.get(b.t[0])-faces.get(a.t[0]);
 return Math.abs(size)>.0001?size:a.i-b.i
}
function cuts(m,owners,record){
 const {bins,faces}=planes(m,owners);
 let conflicts=new Map(),pairs=0,kinds=0,total=0,largest=0;
 for(const group of bins.values()){
  if(group.length<2)continue;
  group.sort((a,b)=>a.lo-b.lo||a.i-b.i);
  for(let i=0;i<group.length;i++){
   const a=group[i];
   for(let j=i+1;j<group.length&&group[j].lo<a.hi-eps;j++){
    const b=group[j];
    if((owners&&a.src===b.src)||b.left>=a.right-eps||a.left>=b.right-eps)continue;
    const first=m.v[a.t[0]];
    let exact=true;
    for(const k of b.t)if(Math.abs(dot(a.n,sub(m.v[k],first)))>.00004){exact=false;break}
    if(!exact)continue;
    const match=difference(a.p,b.p);
    if(!match)continue;
    const ar=.5*match.removed/Math.abs(a.n[a.z]);
    if(record)record(a,b,ar);
    pairs++;if(a.ink!==b.ink)kinds++;
    total+=ar;largest=Math.max(largest,ar);
    const [base,cover]=paintOrder(a,b,faces)>0?[b,a]:[a,b];
    if(!conflicts.has(base.i))conflicts.set(base.i,{base,masks:[]});
    conflicts.get(base.i).masks.push(cover)
   }
  }
 }
 return {conflicts,pairs,kinds,total,largest}
}
function resolve(m,name){
 const {conflicts,pairs,kinds,total,largest}=cuts(m);
 const before=m.tri.length,bv=m.v.length;
 let removedArea=0;
 if(conflicts.size){
  const parents=m.planeParents??=[];
  const oldEnd=m.v.length-parents.length;
  const tris=[];
  for(let i=0;i<before;i++){
   const row=conflicts.get(i);
   if(!row){tris.push(m.tri[i]);continue}
   const {base,masks}=row;
   const {t,p}=base;
   const d=side(...p);
   let pieces=[p];
   for(const mask of masks){
    const next=[];
    for(const poly of pieces){
     const r=difference(poly,mask.p);
     if(!r)next.push(poly);
     else{removedArea+=.5*r.removed/Math.abs(base.n[base.z]);next.push(...r.kept)}
    }
    pieces=next;
   }
   const originals=new Map(p.map((q,j)=>[q,t[j]]));
   const vertex=q=>{
    if(originals.has(q))return originals.get(q);
    const w=[side(p[1],p[2],q)/d,side(p[2],p[0],q)/d,side(p[0],p[1],q)/d];
    const sample=arr=>arr[t[0]].map((_,k)=>w[0]*arr[t[0]][k]+w[1]*arr[t[1]][k]+w[2]*arr[t[2]][k]);
    const at=m.v.length;
    parents.push(t[0]<oldEnd?t[0]:parents[t[0]-oldEnd]);
    m.v.push(sample(m.v));m.n.push(norm(sample(m.n)));m.uv.push(sample(m.uv));
    originals.set(q,at);return at;
   };
   for(const piece of pieces)for(let k=2;k<piece.length;k++){
    const a=piece[0],b=piece[k-1],c=piece[k];
    if(side(a,b,c)*Math.sign(d)<=1e-6)continue;
    tris.push([vertex(a),vertex(b),vertex(c)])
   }
  }
  m.tri=tris;
 }
 return {name,pairs,kinds,total,largest,removedArea,before,after:m.tri.length,extra:m.v.length-bv}
}
module.exports=Object.assign(resolve,{cuts,planes})
