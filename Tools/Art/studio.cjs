'use strict';
const {X,Y,Z,unit,add,sub,mul,dot,cross}=require('./mesh.cjs'),{make,byte,png}=require('./finish.cjs');
const sat=x=>x<0?0:x>1?1:x;
const key=unit([-.46,-.74,1.24]),fill=unit([.84,.33,.65]);
function frame(m,eye,W,ratio){
 const v=unit(eye),r=unit(cross(Z,v)),u=cross(r,v);
 let l=1e12,h=1e12,a=-1e12,b=-1e12;
 let pts=m.v.map(p=>{let x=dot(p,r),y=dot(p,u);l=Math.min(l,x);a=Math.max(a,x);h=Math.min(h,y);b=Math.max(b,y);return [x,y,dot(p,v)]});
 let scale=ratio*W/Math.max(a-l,b-h),ox=(W-1)/2-(l+a)*.5*scale,oy=(W-1)/2-(b+h)*.5*scale;
 for(const p of pts){p[0]=ox+p[0]*scale;p[1]=oy+p[1]*scale;p[2]*=scale}
 return {pts,W,scale,ox,oy,v,r,u}
}
function raster(m,f,paint){
 const {pts,W}=f,z=new Float32Array(W*W).fill(-1e8);
 for(const t of m.tri){
  const [i,j,k]=t,A=pts[i],B=pts[j],C=pts[k];
  const ux=B[0]-A[0],uy=B[1]-A[1],vx=C[0]-A[0],vy=C[1]-A[1],d=ux*vy-uy*vx;
  if(d<=.000001)continue;
  const x0=Math.ceil(Math.min(A[0],B[0],C[0])),x1=Math.floor(Math.max(A[0],B[0],C[0]));
  const y0=Math.ceil(Math.min(A[1],B[1],C[1])),y1=Math.floor(Math.max(A[1],B[1],C[1]));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const s=x-A[0],h=y-A[1],u=(s*vy-h*vx)/d,v=(ux*h-uy*s)/d;
   if(u<-.000003||v<-.000003||u+v>1.000003)continue;
   const q=y*W+x,dep=A[2]+u*(B[2]-A[2])+v*(C[2]-A[2]);
   if(dep>z[q]){z[q]=dep;if(paint)paint(q,i,j,k,1-u-v,u,v)}
  }
 }
 return z
}
function render(m,w=256,eye=[.88,-1.52,.96],ss=w>=720?1:2,ratio=.912){
 const W=w*ss,F=frame(m,eye,W,ratio),L=frame(m,key,Math.max(650,Math.ceil(W*1.35)),.94),light=raster(m,L),maps=m.maps||[make(false)],N=maps[0].N,hd=!!m.maps;
 const data=new Float32Array(W*W*5),uv=m.uv,n=m.n;
 const depth=raster(m,F,(q,i,j,k,a,b,c)=>{
  q*=5;
  const A=n[i],B=n[j],C=n[k];
  for(let t=0;t<3;t++)data[q+t]=A[t]*a+B[t]*b+C[t]*c;
  data[q+3]=uv[i][0]*a+uv[j][0]*b+uv[k][0]*c;
  data[q+4]=uv[i][1]*a+uv[j][1]*b+uv[k][1]*c;
 });
 const bytes=new Uint8ClampedArray(w*w*4),sum=new Float32Array(w*w*4);
 const E=F.v,H=unit(add(E,key)),K=unit(add(E,fill));
 const axis=(d)=>[dot(d,F.r)*L.scale/F.scale,dot(d,F.u)*L.scale/F.scale,dot(d,F.v)*L.scale/F.scale],A=axis(L.r),B=axis(L.u),C=axis(L.v);
 const ao=[];
 for(let j=0;j<20;j++){let a=j*2.39996,d=2+W*.043*((j+1)/20)**1.7;ao.push([Math.round(d*Math.cos(a)),Math.round(d*Math.sin(a)),d])}
 for(let j=0;j<W*W;j++){
  if(depth[j]<-1e7)continue;
  const y=Math.floor(j/W),x=j-y*W,t=j*5;
  const s=1/Math.sqrt(data[t]*data[t]+data[t+1]*data[t+1]+data[t+2]*data[t+2]);
  const nx=data[t]*s,ny=data[t+1]*s,nz=data[t+2]*s;
  const D=v=>nx*v[0]+ny*v[1]+nz*v[2],facing=sat(D(E)),edge=(1-facing)**3.2;
  const tile=Math.floor(data[t+3]),{finish,surface}=maps[tile];
  const p=(hd?3:4)*(Math.floor((data[t+3]-tile)*N)+Math.floor(data[t+4]*N)*N);
  const mt=surface[p+1]/255,rg=surface[p+(hd?0:2)]/255,em=surface[p+(hd?2:0)]/255;
  const T=v=>(x-F.ox)*v[0]+(y-F.oy)*v[1]+depth[j]*v[2];
  const offset=Math.round(T(A)+L.ox)+Math.round(T(B)+L.oy)*L.W;
  const d=sat(D(key)),ld=T(C)+1.15+Math.min(8,1.35/(d+.06));
  let shade=0;
  for(let q=-1;q<=1;q++)for(let u=-1;u<=1;u++)shade+=light[offset+q+u*L.W]<ld?1/9:0;
  let occ=0;
  const nr=D(F.r),nu=D(F.u);
  for(let q of ao){
   const z=depth[j+q[0]+q[1]*W]-depth[j];
   if(z<0||z>W*.21)continue;
   occ+=sat((nr*q[0]+nu*q[1]+z*facing)/Math.sqrt(z*z+q[2]*q[2])-.14)*(1-z/(W*.21));
  }
  const amb=Math.max(.36,1-occ*.085);
  const refl=2*facing*nz-E[2],studio=(.6*Math.exp(-((refl-.42)**2)*31)+.48*Math.exp(-((refl+.36)**2)*80)+.38*sat(refl+.15));
  const diffuse=.33+.21*nz+.54*d*(.18+.82*shade)+.21*sat(D(fill))+.042*sat(nx);
  const shine=(.16+.63*mt)*(1.2-rg)*(Math.pow(sat(D(H)),14+105*(1-rg))*188*shade+Math.pow(sat(D(K)),23)*115+studio*54);
  const rim=edge*(.3+sat(nz+.2));
  const out=(Math.floor(x/ss)+Math.floor(y/ss)*w)*4;
  for(let k=0;k<3;k++){
   const base=finish[p+(hd?2-k:k)],light=base*(diffuse+.16*mt*studio)+shine;
   const radiance=amb*(light+rim*(k?87:68)+[4,6,10][k]+sat(nx)*(k===2?10:2))+em*(base*.68+21);
   sum[out+k]+=Math.min(255,radiance>229?229+26*(1-Math.exp((229-radiance)/28)):radiance)
  }
  sum[out+3]++
 }
 for(let i=0;i<sum.length;i+=4)if(sum[i+3]){
  for(let k=0;k<3;k++)bytes[i+k]=byte(sum[i+k]/sum[i+3]);bytes[i+3]=byte(255*sum[i+3]/(ss*ss))
 }
 return bytes
}
function draw(m,size,eye,ss,ratio){return png(size,size,render(m,size,eye,ss,ratio))}
module.exports={draw,render}
