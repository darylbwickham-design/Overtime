'use strict';
const {raw}=require('./finish.cjs'),fs=require('fs'),path=require('path');
const PI=Math.PI,T=2*PI,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0],{cos,sin}=Math;
const add=([a,b,c],[x,y,z])=>[a+x,b+y,c+z],sub=([a,b,c],[x,y,z])=>[a-x,b-y,c-z],mul=([a,b,c],s)=>[a*s,b*s,c*s],dot=([a,b,c],[x,y,z])=>a*x+b*y+c*z,cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x],len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),mix=(a,b,t)=>add(a,mul(sub(b,a),t));
const xy=(t,r=1,z=0)=>[r*cos(t),r*sin(t),z],spin=(p,a,t)=>add(add(mul(p,cos(t)),mul(cross(a,p),sin(t))),mul(a,dot(p,a)*(1-cos(t))));
const around=(n,fn,start=0)=>{for(let i=0;i<n;i++)fn(i*T/n+start,i)};
function blank(){return {v:[],n:[],uv:[],tri:[],charts:[]}}
let mesh=blank(),local=null;
function extract(f){let old=mesh;mesh=blank();f();const out=mesh;mesh=old;return out}
function place(p,axis,angle,fn){
 const prev=local,A=unit(axis),tr=v=>add(p,spin(v,A,angle));
 local={pos:v=>prev?prev.pos(tr(v)):tr(v),dir:v=>prev?prev.dir(spin(v,A,angle)):spin(v,A,angle)};fn();local=prev;
}
function across(factor,fn){
 if(!factor||factor===1)return fn();
 const prev=local;
 local={
  pos:([x,y,z])=>{const p=[x,y*factor,z];return prev?prev.pos(p):p},
  dir:([x,y,z])=>{const n=unit([x,y/factor,z]);return prev?prev.dir(n):n}
 };
 try{return fn()}finally{local=prev}
}
function scaled(factor,fn){
 const prev=local;
 local={pos:v=>prev?prev.pos(mul(v,factor)):mul(v,factor),dir:n=>prev?prev.dir(n):n};
 try{fn()}finally{local=prev}
}
function merge(a,b,off=O,scale=1){
 let base=a.v.length;
 for(let i=0;i<b.v.length;i++){a.v.push(add(mul(b.v[i],scale),off));a.n.push(b.n[i]);a.uv.push(b.uv[i])}
 for(let t of b.tri)a.tri.push(t.map(v=>v+base));return a
}
function face(P,c,dir,tex,band=0,segment=0){
 // Only the flat, forward-facing, correctly proportioned isolation badge
 // on a service console carries the warning. Other covers are plain enamel.
 if(c===41)c=2;
 else if(c===-41)c=41;
 if(!Number.isInteger(c)||c<0||c>=64)throw Error('bad finish '+c);
 const cr=cross(sub(P[1],P[0]),sub(P[2],P[0]));
 if(len(cr)<1e-8)throw Error('zero-area face '+JSON.stringify(P));
 if(!dir)dir=unit(cr);
 const smooth=Array.isArray(dir[0]),rev=dot(cr,smooth?dir[0]:dir)>0;
 const {v,n,uv,tri}=mesh,b=v.length,ox=c%8,oy=c>>3;
 mesh.charts.push([b,P.length,band,segment]);
 for(let i=0;i<P.length;i++){
  let nm=smooth?dir[i]:dir;
  v.push(local?local.pos(P[i]):P[i]);n.push(local?local.dir(nm):nm);
  const [u,w]=tex?tex[i]:P.length<=4?[[0,1],[1,1],[1,0],[0,0]][i]:[.5+.5*cos(T*i/P.length),.5+.5*sin(T*i/P.length)];
  uv.push([(ox+.05+u*.9)/8,(oy+.05+w*.9)/8]);
 }
 for(let i=1;i<P.length-1;i++)tri.push(rev?[b,b+i+1,b+i]:[b,b+i,b+i+1]);
}
function plate(p,r,u,w,h,c){
 const a=mul(r,w/2),b=mul(u,h/2);
 face([sub(sub(p,a),b),sub(add(p,a),b),add(add(p,a),b),add(sub(p,a),b)],c,unit(cross(r,u)))
}
let beltPart=false;
function stockFinish(build){
 const prev=beltPart;beltPart=true;try{return build()}finally{beltPart=prev}
}
function block(p,s,c,b=0,ax=[X,Y,Z]){
 if(beltPart&&!b&&Math.min(...s)>.54&&c!==13)b=Math.min(.255,Math.min(...s)*.095);
 const d=s.map(h=>h*.5);
 if(d.some(a=>a<=0))throw Error('invalid block '+s);
 b=Math.min(b,Math.min(...d)*.86);
 const point=([i,j,k])=>add(p,add(mul(ax[0],i),add(mul(ax[1],j),mul(ax[2],k))));
 for(let i=0;i<3;i++){
  let j=(i+1)%3,k=(i+2)%3;
  const pt=(a,h,l)=>{let q=[];q[i]=a;q[j]=h;q[k]=l;return point(q)};
  for(let s of [-1,1]){
   face([pt(d[i]*s,-d[j]+b,-d[k]+b),pt(d[i]*s,d[j]-b,-d[k]+b),pt(d[i]*s,d[j]-b,d[k]-b),pt(d[i]*s,-d[j]+b,d[k]-b)],c,mul(ax[i],s));
   if(b>0)for(let t of [-1,1]){
    let h=d[k]-b;
    face([pt(d[i]*s,(d[j]-b)*t,-h),pt((d[i]-b)*s,d[j]*t,-h),pt((d[i]-b)*s,d[j]*t,h),pt(d[i]*s,(d[j]-b)*t,h)],c,unit(add(mul(ax[i],s),mul(ax[j],t))))
   }
  }
 }
 if(b>0)for(let i of [-1,1])for(let j of [-1,1])for(let k of [-1,1]){
  let q=[i,j,k];face(q.map((_,a)=>point(d.map((h,l)=>(h-(a===l?0:b))*q[l]))),c,unit(sub(point(q),p)))
 }
}
function box(x,y,z,w,d,h,c=1,b=0,t=0){const a=xy(t);block([x,y,z],[w,d,h],c,b,[a,cross(Z,a),Z])}
function frame(axis){
 const a=unit(cross(Math.abs(axis[2])>.96?Y:Z,axis));return [a,cross(axis,a)]
}
function beam(A,B,width,depth,c,b=0){
 const z=unit(sub(B,A));block(mix(A,B,.5),[width,depth,len(sub(A,B))],c,b,[...frame(z),z])
}
// Profile pairs are axial distance and radius. A third field overrides the band material.
function turn(p,axis,profile,c,seg=16,soft=seg>=10){
 // Preserve toothed, polygonal and keyed sections. Only refine round turned surfaces.
 const radius=Math.max(...profile.map(a=>a[1]));
 if(beltPart&&process.env.OT_PART_OUT&&soft&&seg>=12&&radius>6)seg=Math.max(seg,32);
 if(soft&&seg>=10&&seg<=32&&radius>=4)seg=Math.max(seg,radius>140?48:radius>48?36:radius>14?24:16);
 const z=unit(axis),[x,y]=frame(z),rad=Array.from({length:seg},(_,i)=>add(mul(x,cos(T*i/seg)),mul(y,sin(T*i/seg))));
 const row=([a,r])=>rad.map(n=>add(add(p,mul(z,a)),mul(n,r)));
 let prev=row(profile[0]);
 for(let j=1;j<profile.length;j++){
  const [a,r]=profile[j-1],[b,s,cc=c]=profile[j],next=row(profile[j]),dh=b-a,dr=s-r;
  if(Math.abs(dh)+Math.abs(dr)<.000001)continue;
  const norm=u=>unit(sub(mul(u,dh),mul(z,dr)));
  if(!s||!r){face(s?next:prev,cc,mul(z,Math.sign(-dr)));prev=next;continue}
  for(let i=0;i<seg;i++){
   const l=(i+1)%seg,na=norm(rad[i]),nb=norm(rad[l]);
   face([prev[i],prev[l],next[l],next[i]],cc,soft?[na,nb,nb,na]:norm(unit(add(rad[i],rad[l]))),null,seg,i)
  }
  prev=next
 }
}
function cyl(p,r,h,c,axis=Z,seg=16,hole=0,b=0){
 if(beltPart&&process.env.OT_PART_OUT&&!b&&seg>=10&&h>.4&&r>1)b=Math.min(.21,h*.105,(r-hole)*.105);
 let a=h/2;b=Math.min(b,a*.85,(r-hole)*.45);
 if(!(r>hole)||h<=0)throw Error('bad cylinder '+[r,h,hole,b]);
 // Sink a dark Allen recess into both end faces of short hex fasteners.
 // Both ends are authored inside the original envelope for reversed mounts.
 if(seg===6&&!hole&&[1,2,3,4,11].includes(c)&&h>=.38*r&&h<1.92*r&&r<14&&r>.28){
  const lip=Math.min(.11*r,.31*a),well=Math.min(.27*r,.68*a);
  turn(p,axis,[[-a+well,0],[-a+well,.355*r,0],[-a+lip*.38,.355*r,1],[-a,.43*r,3],
   [-a,r-lip],[-a+lip,r],[a-lip,r],[a,r-lip],[a,.43*r],[a-lip*.38,.355*r,3],
   [a-well,.355*r,1],[a-well,0,0]],c,6,false);
  return
 }
 let points=[[-a,hole],[-a,r-b],[-a+b,r],[a-b,r],[a,r-b],[a,hole]];
 if(hole)points.push([-a,hole,0]);turn(p,axis,points,c,seg)
}
function rod(A,B,r,c,seg=10){cyl(mix(A,B,.5),r,len(sub(A,B)),c,unit(sub(B,A)),seg)}
function sweep(path,r,c,seg=8,cap=true,tangents=[]){
 let row,prevNorm,ex;
 for(let j=0;j<path.length;j++){
  const p=path[j],ez=tangents[j]||unit(sub(path[Math.min(path.length-1,j+1)],path[Math.max(0,j-1)]));
  ex=ex?unit(sub(ex,mul(ez,dot(ex,ez)))):frame(ez)[0];const ey=cross(ez,ex);
  const norm=Array.from({length:seg},(_,i)=>add(mul(ex,cos(T*i/seg)),mul(ey,sin(T*i/seg))));
  const ring=norm.map(n=>add(p,mul(n,r)));
  if(!j&&cap)face(ring,c,mul(ez,-1));
  if(j)for(let k=0;k<seg;k++){
   const m=(k+1)%seg;face([row[k],row[m],ring[m],ring[k]],c,[prevNorm[k],prevNorm[m],norm[m],norm[k]],null,seg,k)
  }
  if(j===path.length-1&&cap)face(ring,c,ez);
  row=ring;prevNorm=norm
 }
}
function pipe(nodes,r,c,elbow=2.2,seg=8){
 let line=[nodes[0]],tangents=[unit(sub(nodes[1],nodes[0]))];
 for(let i=1;i<nodes.length-1;i++){
  let p=nodes[i],a=sub(nodes[i-1],p),b=sub(nodes[i+1],p),d=Math.min(r*elbow,len(a)*.42,len(b)*.42),l=add(p,mul(unit(a),d)),h=add(p,mul(unit(b),d));
  for(let j=0;j<=4;j++){let t=j/4;line.push(mix(mix(l,p,t),mix(p,h,t),t));tangents.push(unit(mix(sub(p,l),sub(h,p),t)))}
 }
 line.push(nodes.at(-1));tangents.push(unit(sub(nodes.at(-1),nodes.at(-2))));sweep(line,r,c,seg,true,tangents)
}
function ring(p,axis,R,r,c,segments=24,tube=6){
 const [x,y]=frame(axis),arc=Array.from({length:segments+1},(_,i)=>add(p,add(mul(x,R*cos(T*i/segments)),mul(y,R*sin(T*i/segments)))));
 sweep(arc,r,c,tube,false)
}
function bounds(m){
 let lo=[Infinity,Infinity,Infinity],hi=lo.map(a=>-a);
 for(let v of m.v)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],v[i]);hi[i]=Math.max(hi[i],v[i])}
 return {lo,hi,centre:mix(lo,hi,.5),size:sub(hi,lo)}
}
function save(name,m,hull=null){
 if(name.startsWith('DP'))m.tri=require('./unique-faces.cjs')(m);
 if(!m.tri.length||m.v.length!==m.n.length||m.v.length!==m.uv.length)throw Error('empty '+name);
 for(let i=0;i<m.v.length;i++){
  if(!m.v[i].every(Number.isFinite)||Math.abs(len(m.n[i])-1)>.0001||!m.uv[i].every(x=>x>0&&x<1))throw Error(name+' vertex '+i);
 }
 for(const [i,j,k] of m.tri){
  const cr=cross(sub(m.v[j],m.v[i]),sub(m.v[k],m.v[i]));
  if(len(cr)<.0000001||dot(cr,add(add(m.n[i],m.n[j]),m.n[k]))>=0)throw Error(name+' inconsistent face '+[i,j,k]+' '+JSON.stringify([m.v[i],m.v[j],m.v[k]]));
 }
 let round=v=>v.map(q=>q.map(x=>Math.round(x*1e5)/1e5));
 const file=path.join(raw,'SM_'+name+'.json'),data=JSON.stringify({v:round(m.v),n:round(m.n),uv:round(m.uv),tri:m.tri,hull,planeParents:m.planeParents,charts:m.charts});
 if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==data)fs.writeFileSync(file,data)
}
module.exports={across,stockFinish,scaled,PI,T,X,Y,Z,O,cos,sin,add,sub,mul,dot,cross,len,unit,mix,xy,spin,around,blank,extract,merge,place,face,plate,block,box,frame,beam,turn,cyl,rod,sweep,pipe,ring,bounds,save};
