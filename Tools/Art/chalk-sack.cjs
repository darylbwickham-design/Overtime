'use strict';
const {face,unit,cross,sub}=require('./mesh.cjs');
const {sin,cos,abs,exp,PI}=Math;
const gauss=x=>exp(-x*x);
// Filled paper valve sack with compressed block ends and diagonal stress creases.
function sack(){
 function point(u,a){
  const p=sin(a),q=cos(a),e=abs(u),k=e**5;
  const t=(p**4+q**4)**(-.25);
  const y=t*p,z=t*q;
  const bend=.52*sin(a*9+u*5)+.35*sin(15*a-u*13)+.22*sin(a*24+u*9);
  const seam=abs(y)-.48-(1-e)*1.7;
  const wrinkle=k*bend+.11*sin(11*u+3*y)*sin(13*y-8*u)
    -1.48*gauss(seam/.079)*e**2+.79*gauss((seam+.095)/.07)*e**2
    -.58*gauss((u+.56-.12*y)/.038)*y*y-.42*gauss((u-.39+.14*y)/.034)*y*y;
  return [u*(35.6+1.15*(1-z*z)*(1-y*y)+.34*cos(5*a)*k),
   y*(20.8-1.7*k+.5*sin(6*u)+.62*wrinkle),
   9.7+z*(9.5-3.45*k+.52*cos(4*u+1.3*y)+wrinkle)+.28*sin(6*u+3*y)]
 }
 const n=52,m=48;
 const rows=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>{
  const u=i*2/n-1,a=(j/m-.5)*2*PI,h=.0005;
  const v=unit(cross(sub(point(u+h,a),point(u-h,a)),sub(point(u,a+h),point(u,a-h))));
  return {p:point(u,a),v,uv:[i/n,1-j/m]}
 }));
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const a=rows[i],b=rows[i+1],r=[a[j],b[j],b[j+1],a[j+1]];
  face(r.map(x=>x.p),24,r.map(x=>x.v),r.map(x=>x.uv))
 }
 for(const s of [-1,1]){
  const end=rows[s<0?0:n];
  const uv=p=>[.5+s*p[1]/46,1-p[2]/21];
  function fold(pts,c=26){face(pts,c,[s,0,0],pts.map(uv))}
  for(let j=0;j<m;j++)fold([[36.1*s,0,9.6],end[j].p,end[j+1].p]);
  // Two tucked ears, then the overlapping glued flaps.
  for(const d of [-1,1]){
   const a=[s*36.05,d*17,5.7],b=[s*36.05,d*17,14.1],tip=[s*36.47,d*9,9.6];
   fold([a,b,tip]);
   for(let j=-8;j<8;j++){
    function strip(i,t){
     const y=i*1.96;
     return [s*(36.42+.17*t-.006*y*y+(d<0?.16:0)),y,9.65+d*((1-t)*(5.45-.006*y*y)-.48*t)+.16*sin(y*.5)]
    }
    fold([strip(j,0),strip(j+1,0),strip(j+1,1),strip(j,1)]);
    if(d<0)fold([strip(j,1),strip(j+1,1),strip(j+1,1.07),strip(j,1.07)],17)
   }
  }
 }
}
function paper({N,finish,surface,normal}){
 const S=N/8,ink=[26,65,68],rust=[195,81,27],white=[245,235,204],kraft=[183,142,93];
 const print=Array.from({length:S},()=>Array(S));
 function rect(x,y,w,h,col){
  for(let j=Math.round(y*S);j<Math.round((y+h)*S);j++)
   for(let i=Math.round(x*S);i<Math.round((x+w)*S);i++)print[j][i]=col
 }
 const lettering=require('child_process').execFileSync('pwsh.exe',['-NoProfile','-NonInteractive','-File',require('path').join(__dirname,'sack-type.ps1')],{windowsHide:true,maxBuffer:2000000});
 if(lettering.length!==1048576)throw Error('Lettering failed');
 rect(.12,0,.76,1,white);rect(.132,0,.094,1,ink);rect(.237,0,.019,1,rust);
 rect(.801,0,.043,1,rust);rect(.85,0,.014,1,ink);
 rect(.265,.401,.527,.187,ink);


 rect(.557,.431,.206,.02,rust);

 rect(.28,.685,.492,.008,ink);rect(.28,.77,.492,.009,ink);
 for(let i=0;i<23;i++)rect(.694+i*.0034,.712,.0015+i%3*.00049,.041,ink);
 for(const tile of [24,26])for(let j=0;j<S;j++)for(let i=0;i<S;i++){
  const p=4*((tile>>3)*S*N+(tile%8)*S+j*N+i),g=sin(i*37.7+j*17.14)*3712;
  const fibre=(g-Math.floor(g)-.5),a=sin(51*i/S+sin(j*.07)+sin(i*.02)*7);
  const paper=tile===24?(print[j][i]||kraft):kraft;
  const alpha=tile===24?lettering[4*(512*j+i)]/255:0;
  const c=paper.map((v,k)=>v*(1-alpha)+(j>340?ink:white)[k]*alpha);
  const crease=sin(i*.16+j*.12+2*sin(j*.03))**18*(.4+.6*cos(j*.04));
  const wear=4*sin(i*.03+j*.07)+6*crease-11*crease*crease;
  for(let k=0;k<3;k++)finish[p+k]=Math.max(0,Math.min(255,c[k]+wear+fibre*24+4*a+3*cos((i+j)*.05)));
  normal.set([128+fibre*15,128+5*a+crease*14,254,255],p);
  surface.set([0,0,205+fibre*31,255],p)
 }
}
module.exports={sack,paper};
