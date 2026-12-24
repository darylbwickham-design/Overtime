'use strict';
const M=require('./mesh.cjs'),{sin,cos,PI}=Math;
const codes='CG AIR O2 RG FG H2 ET PP BD CL N2 DA CO2 EX WW PW DI OW SR HW WS MS LO VO HO FL TU DC NA MO D DL HR F PH BR ML WL BL GL TR EP EW SA AL SI QE DE FS HL RM C K SM RF SF A G AU CF LM WD ES IR CU'.split(' ');
function label(code,x,y,z,a){
 const i=codes.indexOf(code);if(i<0||i>=72)throw Error(code);
 const w=a*3.65,h=a*2.87;
 M.box(x,y,z,2*w,2.65,2*h,2,.5);
 M.face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[x+s*(w-.6),y-1.37,z+t*(h-.6)]),-41,[0,-1,0],
 [[2,62],[62,62],[62,2],[2,2]].map(([u,v])=>[((i%8*64+u)/512-.05)/.9,(((i>>3)*64+v)*.875/512-.05)/.9]));
}
function sack(c,stripe,h){
 const N=32;
 const pos=(a,t)=>{
  const x=cos(a),y=sin(a),r=(x**4+y**4)**(-.25),p=t**6;
  const w=.49*sin(11*a+6*t)+.32*sin(19*a-8*t)+.18*cos(29*a);
  return [(15.2+1.15*sin(PI*t)+w*(1-.88*p))*x*r,(10.5+1.2*sin(PI*t)-8.7*p+w*(.5-.45*p))*y*r,h*t+.6*p*sin(a*3)]
 };
 const row=Array.from({length:14},(_,i)=>Array.from({length:N},(_,j)=>pos(2*PI*j/N,i/13)));
 for(let i=0;i<13;i++)for(let j=0;j<N;j++){
  let k=(j+1)%N,A=row[i],B=row[i+1];
  const n=(a,t)=>M.unit(M.cross(M.sub(pos(a+.01,t),pos(a-.01,t)),M.sub(pos(a,t+.01),pos(a,t-.01))));
  M.face([A[j],A[k],B[k],B[j]],i===2||i===10?stripe:c,[[j,i],[k,i],[k,i+1],[j,i+1]].map(([s,t])=>n(s*PI/16,t/13)))
 }
 for(let j=0;j<N;j++)M.face([[0,0,0],row[0][j],row[0][(j+1)%N]],c,[0,0,-1]);
 M.box(0,0,h,33,6.9,2.45,stripe,.6);M.box(0,0,h+1.6,32.5,4,1.1,c,.3)
}
function finish(m){
 const {N,finish:f,surface:s,normal:n}=m;
 const bytes=require('child_process').execFileSync('pwsh.exe',['-NoProfile','-File',require('path').join(__dirname,'stock-labels.ps1'),codes.join(',')],{windowsHide:true,maxBuffer:2000000});
 if(bytes.length!==1048576)throw Error('type');
 for(let j=0;j<512;j++)for(let i=0;i<512;i++){
  const a=4*(j*512+i),p=4*((2560+j)*N+512+i);
  f.set([bytes[a+2],bytes[a+1],bytes[a],255],p);s.set([0,0,188,255],p);n.set([128,128,255,255],p)
 }
 for(const k of [1,2,3,4,5,6,7,8,9,10,11,12,14,15,16,17,18,19,20,21,22,23]){
  const metal=[2,3,4,10,11,18,20].includes(k),fibrous=[5,12,17,19].includes(k);
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
   const p=4*((y+512*(k>>3))*N+x+512*(k%8));
   const stain=sin(x*.031+cos(y*.027))*cos(y*.045+sin(x*.06)),grain=sin(x*22.67+y*91.31)*17315.42;
   const grit=grain-Math.floor(grain)-.5;
   const line=sin(y*.85+.002*x+cos(y*.15)+.21*sin(x*.01));
   const scratch=Math.max(0,cos(y*.155+x*.009+sin(x*.008))-.996)*220;
   const mark=metal?line*6+scratch*35+grit*10: fibrous?sin(x*.78)*3+sin(y*.83)*4+grit*13:grit*6;
   for(let c=0;c<3;c++)f[p+c]=Math.min(255,Math.max(0,f[p+c]+mark+stain*7));
   s[p+2]=Math.min(251,Math.max(22,s[p+2]+stain*22+grit*14-(metal?scratch*39:0)));
   n[p+1]=Math.max(4,Math.min(250,n[p+1]+(metal?line*4:grit*9)))
  }
 }
}
module.exports={label,sack,finish};
