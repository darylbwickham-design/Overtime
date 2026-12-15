'use strict';
// Drive stock, drawn in local centimetres. +X shafts and -Y service faces
// keep bearing details visible in the item catalogue and at conveyor height.
const {PI,T,X,Y,Z,O,cos,sin,add,mul,xy,around,place,face,plate,box,beam,turn,cyl,rod,sweep,pipe,ring,frame}=require('./mesh.cjs');
const sides=[-1,1],f=[0,-1,0],u=[0,0,-1];
const d=(x,y,z,r,h,c,n=16,bore=0,b=0)=>cyl([x,y,z],r,h,c,Z,n,bore,b);
const axle=(x,y,z,r,h,c,n=16,bore=0,b=0)=>cyl([x,y,z],r,h,c,X,n,bore,b);
const hub=(x,y,z,r,h,c,n=16,bore=0,b=0)=>cyl([x,y,z],r,h,c,Y,n,bore,b);
const at=(p,n,offset)=>add(p,mul(n,offset));
const cap=(p,n,r,c=4)=>cyl(at(p,n,.18*r),r,.45*r,c,n,6);
function studs(p,n,r,m,h,c=4,offset=0){
 const [a,b]=frame(n);
 around(m,t=>cap(add(at(p,a,r*cos(t)),mul(b,r*sin(t))),n,h,c),offset)
}
function flange(p,n,r,c=11,N=6){
 const q=(s,d,h,k,m=14,b=0)=>cyl(at(p,n,s),d*r,h*r,k,n,m,b*r);
 q(-.25,.72,.54,2,12,.44);q(0,1,.32,c,16,.46);
 q(.16,.65,.15,4,16,.46);q(.19,.49,.16,1,16,.43);
 studs(at(p,n,r*.16),n,r*.811,N,r*.11,1,.19)
}
function sphere(p,r,c,n=12){
 turn(p,Z,Array.from({length:9},(_,j)=>[-cos(PI*j/8)*r,sin(PI*j/8)*r*(j===8?0:1)]),c,n)
}
function tag(x,y,z,w,h,c){
 box(x,y,z,w+.45,.46,h+.48,1,.14);
 plate([x,y-.25,z],X,Z,w,h,c)
}
function skid(w,gap,h=2.6,c=2){
 for(const s of sides){
  box(0,s*gap,h/2,w,3.1,h,c,.44);
  box(s*(w/2-3.9),0,h*.8,4.3,2*gap+1.6,h*.79,1,.28);
  for(const t of sides)cap([s*(w/2-3.9),gap*t,h*1.18],Z,.77)
 }
}
function gauge(p,r){
 place(p,X,-.26,()=>{
  hub(0,0,0,r,1.08*r,1,16,0,r*.09);hub(0,-r*.5,0,r*.95,.27*r,11,16,r*.76);
  plate([0,-.56*r,0],X,Z,r*1.46,r*1.46,37);
  rod([0,-.61*r,0],[.33*r,-.61*r,.44*r],.064*r,15,5);
  hub(0,-.62*r,0,.12*r,.21*r,1,8)
 })
}
function Trestle(){
 // Paired I-section saddles with web bracing, gusset strips and bearing mounts.
 for(const s of sides){
  let y=s*10;
  for(const z of [3,23]){
   let w=z===3?42:33;
   box(0,y,z,w,2.2,4,2,.3);for(const e of sides)box(0,y,z+e*1.8,w,4.5,.79,3,.19)
  }
  for(const h of sides){
   const foot=[17*h,y,3],shoulder=[12*h,y,23];
   beam(foot,shoulder,3.9,3.4,3,.39);
   beam(foot,[0,y,22],2.45,2.2,6,.26);
   box(17*h,y,1.6,8.5,7,2.6,1,.43);
   for(const [x,,z] of [foot,shoulder]){
    box(x,12*s,z,5,1.41,5,20,.61);cap([x,12.74*s,z],mul(Y,s),1.43)
   }
  }
  box(0,12*s,21,6.8,1.65,6.4,2,.49);
  for(const x of [-1.64,1.64])cap([x,12.8*s,21],mul(Y,s),.92,11);
  box(s*12,0,23,4.3,22,3,1,.4);
  box(s*16,0,3,5.5,22,2.5,3,.39);
  for(const t of sides){
   box(s*12,t*10,26,7,6,1.6,7,.3);
   d(s*12,t*10,26.9,1.66,.42,0,10)
  }
 }
 tag(0,-11.3,3,9,2.8,39)
}
function Drum(){
 // Empty reel. Outer webs are deliberately open to show the splined core.
 axle(0,0,15,7.7,26,2,18,3.3);
 for(let i=-9;i<=9;i+=3)axle(i,0,15,8.31,1.18,3,16,7.45);
 for(const s of sides){
  const x=s*13;
  axle(x,0,15,15,3,3,24,12.2,.46);
  axle(x+s*1.55,0,15,14.38,.66,20,24,12.85);
  axle(x,0,15,6.8,5.45,1,16,3.1,.6);
  axle(16*s,0,15,5.16,1.63,11,16,3.1);
  axle(17.8*s,0,15,4.09,2.53,4,14,2.65,.26);
  around(8,a=>place([x,0,15],X,a,()=>{
   box(0,9.49,0,2.52,7.42,2.99,4,.38);
   cap([1.45*s,13.52,0],mul(X,s),.74,1)
  }))
 }
}
function Checkvalve(){
 // Spring check with a directional inlet and a slanted inspection bonnet.
 hub(0,0,10,7,31,8,16,4.22);
 for(const s of sides){
  flange([0,s*15.1,10],mul(Y,s),9.6,3,8);
  hub(0,10.9*s,10,7.44,1,11,16,6)
 }
 place([0,0,10],X,-.48,()=>{
  d(0,0,6.2,8.1,13.6,8,16,0,.83);
  d(0,0,12,9.1,2.5,2,16,0,.4);
  d(0,0,13.4,8.1,1.17,11);
  d(0,0,18.4,2.25,10,4);
  sweep(Array.from({length:54},(_,i)=>xy(7*PI*i/53,4.6,14.5+8.5*i/53)),.84,10,6);
  for(const s of sides)d(s*6.4,0,19,1,11,4,8);
  d(0,0,24.5,8.3,2.6,8,14,0,.51);d(0,0,26.3,4.4,2.5,11,6);
  studs([0,0,25.82],Z,6.27,6,.81)
 });
 box(7.16,0,10,2.11,11.45,7.1,1,.43);
 plate([8.24,0,10],Y,Z,10,5.67,34)
}
function Liftpump(){
 // A horizontal intake and offset vertical outlet make the volute legible.
 skid(32,6.8,2.6);
 for(const s of sides)beam([12*s,0,3],[s*8,0,12],8,3.2,8,.53);
 hub(-2,1,15,13.4,13,8,22,0,1.2);
 hub(-2,-6,15,12.7,3.45,2,20,0,.57);
 hub(-2,-7.5,15,10.2,2.71,9,20,0,.62);
 studs([-2,-7.76,15],f,11.5,10,.8);
 hub(-2,-11,15,5,7,3,16,3);
 flange([-2,-15,15],f,7.95,11,8);
 for(const s of sides)hub(-2,9+s*1.23,15,8.6,1.8,1,16);
 hub(-2,13,15,4.3,6.15,4,12,1.5);
 d(9.17,.8,24.4,5.65,20,8,16,3.6,.42);d(9.17,.8,29,6.41,1.2,2,16,3.55);
 flange([9.17,.8,34],Z,7.81,3,6);
 pipe([[-12,2,19],[-15,2,24],[-15,2,29],[8,2,29]],.93,11,2,7);
 d(-15,2,28,1.42,2.6,4,6);
 tag(0,-8.55,1.42,10,2.3,40)
}
function winch(driven){
 // Grooved fairlead, suspended load hook and a fixed side gear housing.
 const z=16;skid(41,10.9,2.8);
 axle(0,0,z,8.29,24,2,18);
 for(let j=-9.4;j<=9.5;j+=1.73)axle(j,0,z,8.89,1.53,driven?10:4,16);
 for(const s of sides){
  const x=13.4*s;
  axle(s*11,0,z,11.45,2.35,driven?8:6,20,0,.56);
  for(const t of sides)beam([s*14,t*10,3],[x,0,17],3.1,4.1,driven?9:6,.43);
  axle(s*15,0,z,6.43,4,1,16,0,.7);
  axle(s*17,0,z,4.78,1.53,3,16,0,.28);
  studs([s*17.8,0,z],mul(X,s),3.6,5,.57,1);
  axle(s*18,0,z,1.92,2,11,8);
  box(s*10,-11,6.4,3,5,8.1,1,.5)
 }
 for(const a of [5,10])axle(0,-12,a,1.18,19,3,12);
 sweep([[4,-8.6,17],[4,-9,10],[4,-12,7.4],[4,-17,7.4]],.79,4,7);
 place([4,-16,7],Z,.31,()=>{
  d(0,0,0,2.4,3.7,7,10);
  sweep([[0,0,-1],[0,0,-3],[.78,0,-4.9],[2.6,0,-5.5],[4.4,0,-4.86],[5.11,0,-3.1],[4.8,0,-1.65]],1.15,6,8);
  rod([1.2,0,-1.65],[4.5,0,-2.43],.36,3,6)
 });
 if(driven){
  axle(-16,0,16,10.9,7.1,8,16,0,.66);
  axle(-16.2,12,21,6.4,7.1,8,14);
  axle(0,12.6,22,5.43,28,9,14,0,.55);
  for(let k=-9;k<=9;k+=3.6)axle(k,12.6,22,6.1,1.34,2,12);
  box(2,12.6,27,13,9,5,1,.73);box(2,12.6,29.54,12,7.8,.88,5,.2);
  pipe([[-16,-4,23],[-16,-3,30],[-16,12,30],[0,12,29]],1.15,7,2.1,6);
  box(19.22,0,16,4.03,16.51,18,6,1.19);
  axle(21.2,0,16,6.8,1.7,2,16);
  axle(22,0,16,5.35,.63,1,12);studs([22.39,0,16],X,5.9,6,.6);
  cap([22.5,0,16],X,1.65,11);
  tag(19,-8.4,16,3.5,6.2,39)
 }else{
  axle(19,0,z,2,3.7,3,10);
  beam([20,0,z],[20,6,24],1.73,1.58,6,.3);
  axle(22.5,6,24,1.56,6.4,1,10);
  axle(25.36,6,24,1.61,.7,7,10)
 }
}
function Sumppack(){
 skid(42,12,2.86);
 for(const s of sides){
  const x=9.8*s;box(x,0,4,16,25,3,2,.44);
  d(x,0,10,8,9.1,8,16,0,.67);d(x,0,14,8.6,1.61,3);d(x,0,20,6,11.4,s>0?7:9,14);
  for(const z of [16,23.8])d(x,0,z,6.38,1.11,2,14);
  d(x,0,26,5.68,2.78,1,14);d(x,0,28,3.5,2.4,11,8);
  hub(x,-8,10,4,6,8,12,2.5);
  flange([x,-11,10],f,5.83,3);
  for(let j=-1;j<=1;j++)box(x+1.8*j,-5.9,20,.9,.79,5,4,.11);
  pipe([[x,0,28],[x,0,33],[x,8,33],[x,10,10],[x,4,10]],1.33,11,2.3,7);
  pipe([[s*19,-12,3],[s*19,-12,28],[s*19,12,28],[s*19,12,3]],1.13,3,3,7)
 }
 axle(0,10,10,2.77,22,2,12);
 box(0,-11,7,8,6,9,1,.77);
 d(0,-11,15,1.82,10,11,8);gauge([0,-11,20],4.91);
 tag(0,-14.23,7,6,4,38)
}

// Foundry stock has a slightly wider foot, an inset cast face and mill marks.
// Keep the red cakes and the gold billets in different arrangements.
function billet(p,yaw,c,w,h,N){
 place(p,Z,yaw,()=>{
  let L=17.8,R=w/2;
  const outline=(a,b,v)=>[[-a+1.42,-b,v],[a-1.42,-b,v],[a,-b+1.42,v],[a,b-1.42,v],[a-1.42,b,v],[-a+1.42,b,v],[-a,b-1.42,v],[-a,-b+1.42,v]];
  const A=outline(L-.63,R-.7,0),B=outline(L,R,.69),C=outline(L-1,R-.77,h-.67),D=outline(L-1.59,R-1.46,h),E=outline(L-2.62,R-2.47,h-.17);
  const join=(a,b,cc)=>{for(let i=0;i<8;i++){let j=(i+1)%8;face([a[i],a[j],b[j],b[i]],cc)}};
  face(A,c,u);join(A,B,c);join(B,C,c);join(C,D,c);join(D,E,c);face(E,c,Z);
  // Raised parallel tally and a dark triangular die stamp.
  for(let i=0;i<N;i++)box(11.82-i*2.32,0,h,1.08,w*.45,.54,c===11?18:11,.18);
  d(-8,0,h,2.55,.36,c===11?10:29,6);
  d(-8,0,h+.19,1.49,.28,c,3);
  for(let i=0;i<N;i++)box(-11.4+i*2.13,-R+.31,h*.45,.79,.31,h*.55,c===11?10:29,.077)
 })
}
function Copper(){
 billet([0,-6.3,0],0,10,12.3,7.14,2);
 billet([.4,6.3,0],0,10,12.3,7.14,2);
 billet([-.4,.15,7.46],-.083,10,12.3,7.14,2)
}
function Bronze(){
 for(let j=0;j<3;j++)billet([j===1?1.9:0,(j-1)*11.8,0],0,11,11.6,8.7,3);
 // Thin retaining band in blue steel, tucked under a small folded buckle.
 box(3,0,9.3,3.4,35.5,.82,20,.12);box(3,0,.31,3.4,35.5,.72,2,.14);
 for(const s of sides)box(3,17.7*s,4.9,3.4,.58,9.39,20,.12);
 box(3,-5.9,9.94,4.7,5.31,1.02,2,.22);
 for(const j of [-7.77,-4.14])box(3,j,10.5,4.8,.56,.28,4)
}
function Bearingset(){
 // Open bearing with independently modelled balls, split brass cage and
 // grounded shoulder. A narrow race bevel catches light even on dark belts.
 const race=(r,R,c)=>turn(O,Z,[[0,r],[0,R-.63],[.61,R],[9.88,R],[10.5,R-.63],[10.5,r+.59],[9.94,r],[0,r]],c,32);
 race(15.28,19.35,3);race(6.9,9.97,4);
 d(0,0,10.57,18.62,.32,1,32,17.9);
 d(0,0,10.57,8.69,.32,2,28,8.05);
 for(const z of [4.26,6.88])d(0,0,z,15.36,.74,11,26,9.81);
 around(12,(a,i)=>{
  sphere(xy(a,12.62,7.12),2.67,4,10);
  d(12.62*cos(a+PI/12),12.62*sin(a+PI/12),6.47,.77,4.2,11,6);
  if(i%3===0)d(16.97*cos(a),16.97*sin(a),10.57,.62,.37,1,8)
 })
}
function Coil(){
 // Multiple turns of round wire and projecting tinned tails.
 d(0,0,12,9.27,23,1,24,7.15,.47);
 for(const z of [1.51,23.42]){
  d(0,0,z,17.42,2.8,2,28,6.87,.39);
  d(0,0,z,9.86,3.72,11,18,6.73,.23);
  d(0,0,z+1.47,16.32,.32,3,24,15.47)
 }
 around(6,a=>{
  place(O,Z,a,()=>{
   box(12.45,0,24.99,5.43,1.56,.7,3,.24);
   d(14.73,0,25.5,.83,.53,1,6)
  })
 });
 d(0,0,12.5,13.97,19.86,10,20,9);
 const winding=Array.from({length:155},(_,j)=>xy((j/154*9.25-.122)*T,14.3,3.66+j/154*17.79));
 sweep(winding,1.18,10,7);
 for(const [z,q] of [[3.69,-1],[21.51,1]]){
  pipe([[9,9.7*q,z],[14.4,10.5*q,z],[19,6.4*q,z],[19,2*q,z+q*-3]],1.16,10,1.6,7);
  d(19,2*q,z-4.5*q,1.36,5.12,4,8)
 }
}
function Ribbon(){
 // Flat rolled strip, edge-on winding with a tangent to the free end.
 const cx=-6;
 d(cx,0,9.2,14.8,18,10,34,6.24,.34);
 for(const z of [.17,18.27])for(const r of [7.9,9.78,11.57,13.32,14.36])d(cx,0,z,r,.38,r===14.36?11:18,32,r-.39);
 d(cx,0,9.2,6.39,18.92,1,22,5.5);
 let path=Array.from({length:27},(_,i)=>[cx+cos(i*.15+.1)*(14.52+i*.034),sin(i*.15+.1)*(14.52+i*.034)]);
 const [x,y]=path.at(-1);
 path.push([x+6,y-4.3],[x+12,y-6.4],[x+18,y-6.88],[x+24,y-4.5],[x+28,y-1.63]);
 for(let j=1;j<path.length;j++){
  const [x1,y1]=path[j-1],[x2,y2]=path[j],angle=Math.atan2(y2-y1,x2-x1),len=Math.hypot(x2-x1,y2-y1);
  box((x1+x2)/2,(y1+y2)/2,9.2,len+.16,.83,18,10,0,angle);
  box((x1+x2)/2,(y1+y2)/2,18.22,len+.16,.78,.22,11,0,angle)
 }
 // Wrap keeper crosses the annulus only, leaving a clear through bore.
 place([cx,0,0],Z,2.24,()=>{
  for(const z of [0,18.51])box(10,0,z,11.36,4,.73,2,.18);
  for(const x of [4.68,15.49])box(x,0,9.1,.75,4,19.2,2,.14);
  box(10,0,18.99,4.59,4.32,.43,4,.16)
 })
}
function Contact(){
 // A connected strip of three stamped spring contacts. A stepped leaf,
 // brazed silver button and a visible crimp eyelet belong to each position.
 for(const j of [-1,0,1])place([0,10*j,0],Z,0,()=>{
  box(-2.06,0,2,25.1,7,2.49,10,.54);
  d(-13.25,0,2,4.4,2.68,10,14,1.88,.37);
  d(-13.25,0,3.5,3.14,.86,4,14,1.76);
  d(-13.25,0,4.14,2.07,.45,1,12,1.7);
  box(-4.45,0,3.41,5.05,4.4,.61,11,.19);
  for(const t of [-1.72,0,1.72])box(t-4.45,0,3.76,.45,3.93,.2,18);
  for(const y of sides){
   beam([5,y*2.14,2.4],[9.8,y*2.14,12.87],2.6,1.37,11,.21);
   beam([9.65,y*2.14,12.15],[17,y*2.14,14.48],2.61,1.51,11,.25)
  }
  box(16.3,0,14.12,6.4,7.61,2.06,11,.49);
  d(16.75,0,15.58,3.29,1.52,2,12);d(16.75,0,16.58,2.84,1.12,4,14,0,.42);
  d(6.7,0,4.15,2.5,1.82,4,10,0,.37)
 });
 box(-.4,0,1.74,5,31,3.41,1,.42);
 box(-.4,0,3.88,4.86,30,1.64,5,.27);
 for(const y of [-10,0,10])cap([-.4,y,4.72],Z,1.26,11)
}
function Switchblock(){
 box(0,0,2.33,37,22,4.61,1,.86);
 box(0,0,4.34,38,19,2.42,3,.39);
 for(const j of [-1,0,1])place([j*11.85,0,0],Z,0,()=>{
  box(0,0,10.61,11.38,20.6,14.71,5,.98);
  box(0,0,17.59,10.85,11.6,5.58,2,.64);
  box(0,0,20.36,8.62,9.18,.75,1,.18);
  place([0,0,21.54],X,j===0?.41:-.41,()=>{
   box(0,0,0,7.23,10.43,3.63,j===0?15:6,.71);
   for(let i=-2;i<=2;i++)box(0,1.28*i,1.94,5.45,.46,.55,j===0?29:7,.17)
  });
  for(const s of sides){
   box(0,s*10.33,9.3,7.74,3.93,8.04,2,.47);
   hub(0,s*12.37,9.14,2.68,.75,11,10,1.54);hub(0,s*12.5,9.14,1.51,.47,0,10);
   d(0,s*7.9,18.21,2.08,1.13,1,12);d(0,s*7.9,18.78,1.54,.56,3,10);
   box(0,s*7.9,19.09,2.6,.54,.23,0,0,-.64)
  }
  tag(0,-10.44,15.78,6.9,2.04,j===0?39:38)
 });
 box(18.19,0,10,1.8,13,10,2,.41);plate([19.12,0,10],Y,Z,11,9,41)
}
function gear(x,y,z,r,n,c){
 d(x,y,z,r*.89,2.11,c,n*2,r*.61);
 around(n,a=>box(x+r*.91*cos(a),y+r*.91*sin(a),z,r*.21,r*2.82/n,2.05,c,0,a));
 around(5,a=>box(x+r*.45*cos(a),y+r*.45*sin(a),z,r*.52,r*.115,1.78,c,0,a+.19));
 d(x,y,z,r*.31,3.43,c,12);d(x,y,z+1.43,r*.158,2.3,3,12);
 cap([x,y,z+2.6],Z,r*.136,1)
}
function Escapement(){
 // The fork spans two pivot posts over the smaller wheel.
 d(-5.4,0,3.15,14.8,5.29,1,22,0,.66);
 d(-5.4,0,5.63,14.36,1.23,11,24,13);
 box(6,0,3.36,25,20.48,5.82,2,.95);
 for(const y of sides){
  d(15,y*7,7,2.07,7,3,12);cap([15,y*7,10.58],Z,1.34,1)
 }
 gear(-5.4,0,7.77,12.7,16,11);gear(12.42,1.2,7.77,6.5,11,4);
 sweep(Array.from({length:104},(_,j)=>add([-5.4,0,0],xy(j*.251,2.1+.065*j,10.05))),.45,4,5);
 d(-5.4,0,10.4,10.09,1.63,10,24,9.11,.33);
 beam([-13.5,-10.25,6.5],[-5.4,0,12.48],3.08,1.12,20,.31);
 d(-5.4,0,12.5,2.7,1.8,20,14);d(-5.4,0,13.47,1.3,1.13,15,10);
 for(const s of sides)beam([5,-8,11.01],[8.5+s*2.81,-2,10.85],1.6,1.46,11,.25);
 beam([3,-8,11],[15,-7.3,11],2.28,1.48,11,.31);
 d(5,-8,8.35,1.02,5.04,3,10);cap([5,-8,11.92],Z,1.42,15);
}
function Fieldcage(){
 d(0,0,12.31,14.67,20.33,2,24,8.75);
 for(const z of [2,22.7]){
  d(0,0,z,16.42,3.84,1,24,8.3,.57);
  d(0,0,z,10.2,4.65,4,24,7.64,.34)
 }
 around(8,(a,i)=>place(O,Z,a,()=>{
  // Consecutive enamelled turns bend around each tooth.
  for(const y of [-2.61,-.86,.89,2.64]){
   const P=[[12,y,1.05],[15.19,y,1.05],[17.64,y,3.43],[17.64,y,21],[15.4,y,24.77],[12.52,y,24.77],[10.68,y,22.61]];
   sweep(P,1.06,i%3===1?18:10,6)
  }
  box(18,0,12.12,2,8.5,4.71,2,.36);
  box(19.08,0,12.12,.46,5.39,2.65,7,.1);
  box(8,0,12,1.46,4.11,18.7,3)
 }));
 for(const s of sides){
  d(6*s,-15,25.93,1.96,3.71,5,10);
  d(6*s,-15,28.85,1.31,3.14,11,8);
  cap([6*s,-15,30.41],Z,1.49,4)
 }
}
function Governor(){
 // The links meet the flyweights at the equator, just clear of the sleeve.
 d(0,0,4.34,13,8.67,2,20,0,.93);
 for(const z of [1.87,7.66])d(0,0,z,13.52,1.56,11,22,11.6);
 d(0,0,9.96,9.2,4.23,1,16,0,.56);d(0,0,11.92,6.54,2.91,3,16);
 studs([0,0,8.48],Z,11,8,.93);
 d(0,0,22,2.19,22,4,12);d(0,0,14.7,4.37,3.9,11);
 d(0,0,32.81,4.35,4.24,11);d(0,0,35.83,2.75,2.39,1,6);
 sweep(Array.from({length:47},(_,j)=>xy(j*.48,3,17.53+12.61*j/46)),.64,10,6);
 for(const s of sides){
  const end=[14*s,0,22.5];
  sphere(end,5,11,16);
  for(const y of [-2.5,2.5]){
   beam([1.35*s,y,32.61],[14*s,y,22.5],1.83,1.46,2,.27);
   beam([14*s,y,22.5],[1.35*s,y,14.76],1.48,1.16,4,.21)
  }
  hub(14*s,0,22.5,1.86,10.44,3,10);
  cap([14*s,-5.33,22.5],f,1.2,1);
  d(9*s,0,4,1.1,8,2,7);
  for(const z of [14.87,32.68])cap([s*2.6,-3.4,z],f,1.29,3)
 }
 tag(0,-13,4.47,8.2,3.62,39)
}

function Insulator(){
 // Narrow glazed necks and undercut skirts keep highlights separated.
 d(0,0,2,13,4,2,20,0,.68);d(0,0,4.66,9.3,2.42,10,16);
 studs([0,0,4],Z,11.1,6,1.04);
 d(0,0,19,5.96,28,5,20);
 for(let j=0;j<4;j++){
  let h=6.67+j*6.15,R=14.19-j*.49;
  turn([0,0,h],Z,[[0,6],[-.3,R-1.19,3],[0,R-.37,5],[.76,R,12],[1.81,R-.28,5],[3.56,8.44,12],[4.82,6.24,5],[5.68,6]],12,21);
  d(0,0,h+5.43,6.46,.91,4,18)
 }
 d(0,0,31.52,7.52,3.78,5,16,0,.64);d(0,0,33.42,6.71,2.32,10,14);
 d(0,0,35.71,5.57,3.27,11,6);
 d(0,0,39.1,3.56,5.69,3,14);
 for(let q=0;q<4;q++)d(0,0,37.78+q*1.1,3.97,.66,4,14);
 d(0,0,42,3.27,1.29,11,14,1.4)
}
function Pressurebed(){
 // Four external mounting lugs, gasketed recessed seat and ceramic web.
 for(const d1 of sides){
  box(0,d1*10.6,2.5,40,8.6,5,1,.69);
  box(0,d1*10.6,4.27,38,7.7,3.86,17,.54);
  for(const s of sides){
   d(s*17,11.58*d1,5,4.61,8.07,2,12,2,.48);
   d(s*17,11.58*d1,9.21,3.68,1.1,4,12,1.92,.19);
   box(s*16,0,6,5.68,17.46,6.62,18,.95);
  }
 }
 box(0,0,7.46,32.36,25,8.4,29,1.16);
 box(0,0,11.7,29.71,23.18,2.32,17,.53);
 box(0,0,13,26.8,21.8,1.1,4,.26);
 d(0,0,13.63,10.68,1.68,2,22,7.83,.32);
 d(0,0,14.59,8.88,.51,11,22,8.19);
 d(0,0,13.57,7.81,.21,0,20);
 d(0,0,13.79,6.37,.59,3,20);
 for(const q of sides){
  for(let i=-2;i<=2;i++)box(4.32*i,12.59*q,7.43,2.06,1.45,5.54,18,.39);
  box(18.4*q,0,9,3.48,12,3.31,6,.44);
  for(const t of sides)cap([11.52*q,t*8.47,13.6],Z,1.36,1)
 }
 tag(0,-13.4,8.13,8.1,3.56,39)
}
function Motor(){
 skid(29,8.5,2.8);
 axle(-2,0,14,10.7,25,6,20,0,.94);
 around(18,a=>place([-1.88,0,14],X,a,()=>box(0,11.13,0,18.71,2.07,.82,6,.25)));
 for(const s of sides){
  axle(-2+s*10,0,14,11.45,1.66,2,20);
  for(const t of sides){
   box(8.85*s,8.46*t,5.24,4.39,4.32,5.13,2,.52);
   cap([8.85*s,8.46*t,7.77],Z,1.21,3)
  }
 }
 axle(-14,0,14,11.44,5.6,1,20,0,1);
 around(15,a=>place([-14,0,14],X,a,()=>box(0,11.36,0,3.29,.55,2.11,3,.12)));
 axle(10.2,0,14,11.11,3.6,3,20,0,.47);
 axle(12,0,14,8.8,1.67,1,18);
 studs([12.06,0,14],X,9.67,8,.82,1);
 axle(13.3,0,14,6.19,2.8,11,14,0,.32);
 axle(14.82,0,14,4.72,1.36,2,14);
 axle(19.7,0,14,3.39,9.47,4,16,0,.37);
 box(19.85,0,17.29,6.93,1.77,.75,1,.16);
 axle(24.51,0,14,1.02,.25,1,8);
 box(-2,0,25.31,11.73,9.21,5.29,1,.78);
 box(-2,0,28.17,12,9.54,1.54,6,.44);
 plate([-2,0,29],X,Y,8.13,6.1,41);
 hub(-3,-5.7,25.81,1.86,3.79,2,8);
 cap([-3,-7.66,25.81],f,1.39,11);
 tag(-1.52,-12.11,15.62,11.46,5.57,44)
}
function Valvechest(){
 // Two independent piloted spools share a gallery and service cover.
 box(0,0,7.7,36,17.7,14.36,8,1.26);
 box(0,0,2.57,37.8,19.6,4.23,2,.64);
 box(0,0,14.81,37.6,19,2.68,3,.53);
 for(const s of sides){
  const x=8.71*s;
  d(x,0,17,7.83,3.45,1,14,0,.49);
  d(x,0,20,6.61,4.51,8,12);
  d(x,0,22.49,6.75,1.64,11,14);
  d(x,0,24.34,5.31,2.73,4,6);
  d(x,0,27.39,2.55,4.34,3,10);
  d(x,0,29.48,3.38,2.32,s>0?15:9,12,0,.47);
  studs([x,0,18.73],Z,7,6,.61,3);
  hub(x,-9.66,8.65,5.38,3.36,2,14,2.91);
  hub(x,-12.3,8.65,4.78,3.12,11,6,2.63);
  hub(x,-14,8.65,3.64,1.17,4,12,2.67);
  hub(x,-13.91,8.65,2.65,.34,0,12);
  for(const t of sides)cap([16.42*s,7.16*t,16.17],Z,1.03);
  axle(18.49*s,0,8.88,4.17,2.26,2,12);
  axle(20.26*s,0,8.88,3.45,2.2,4,6)
 }
 pipe([[-8.66,5,19],[-8.66,11,19],[8.66,11,19],[8.66,5,19]],1.19,10,2.46,8);
 tag(0,-9.1,10,5.98,3.54,38)
}
function Manifold(){
 // Three-way header, branch strain relief and a top-mounted transducer.
 axle(0,0,9,7.37,38,8,20,4.1);
 for(const s of sides){
  flange([19*s,0,9],mul(X,s),8.97,3);
  axle(15.87*s,0,9,7.83,1.25,11,18,6.77);
  box(13*s,0,2.24,4.46,17.68,4.46,2,.45);
  for(const t of sides)cap([13*s,7.16*t,4.53],Z,1.09,4)
 }
 for(const j of [-1,0,1]){
  const x=11.35*j;
  place([x,0,9],X,.7,()=>{
   d(0,0,8,4.7,15.26,8,14,2.5);
   d(0,0,12.28,5.3,2.34,1,14,2.5);
   d(0,0,15.21,5.18,3.54,11,6,2.55);
   d(0,0,17.74,4.11,2.64,4,14,2.74);
   d(0,0,18.63,2.77,.47,0,12)
  });
  hub(x,7.56,9,3.62,5,2,12,2.1);
  hub(x,9.38,9,4.21,3.73,11,6,2);
 }
 d(0,2,17.42,4.53,6,11,8);d(0,2,21,3.45,3,3,10);
 box(0,2,24.92,13,9.1,7.71,1,.86);
 box(0,2,28.88,13.27,9.58,1,9,.19);
 plate([0,2,29.42],X,Y,10,6.27,38);
 pipe([[6,2,24.73],[12,2,24.73],[12,6,24.73],[12,6,12]],.97,6,2.6,7);
 axle(7,2,24.73,1.76,2.7,4,6)
}
function Tripplate(){
 // Exposed compression springs give a sense of travel even in a still icon.
 box(0,0,1.64,37.8,27.72,3.28,2,.68);
 box(0,0,3,34.4,24.2,2.2,1,.43);
 for(const x of [-14,14])for(const y of [-9,9]){
  d(x,y,7.27,1.52,9.9,4,10);
  d(x,y,3.81,3.5,1.18,3,12);
  sweep(Array.from({length:24},(_,i)=>add([x,y,0],xy(i*.73,2.5,4.76+i*.25))),.64,11,5)
 }
 d(0,0,7.31,7.78,6.9,2,16);
 box(0,0,11.96,36.64,25.63,3.31,6,.72);
 box(0,0,13.88,26,22.41,1.28,1,.32);
 for(let j=-3;j<=3;j++)box(0,j*2.66,14.67,21.3,1.51,.72,3,.22);
 for(const s of sides){
  plate([15.22*s,0,13.67],X,Y,4.23,12.46,32);
  for(const t of sides)cap([14*s,9*t,13.64],Z,1.61,4)
 }
 box(0,-12.3,6.42,13,5.81,6.11,1,.54);
 tag(0,-15.4,6.58,8.48,3.38,39);
 for(const s of sides)hub(5.41*s,-15.65,6.64,1.11,2.82,11,8);
}
function Triprelay(){
 // Heavy coil at right and a sprung changeover blade over the contact stack.
 box(0,0,2.71,37.34,25,5.43,1,.71);box(0,0,5.29,35.72,23.29,2.6,5,.48);
 for(const x of [-13,-4.3,4.3,13]){
  box(x,-12.66,5.43,7.13,5,6.34,2,.54);
  hub(x,-15.2,5.5,2.29,1.54,11,10,1.22);
  d(x,-12.58,8.74,1.97,1.2,4,10);
  box(x,-12.58,9.43,2.97,.64,.29,1,0,.5)
 }
 for(const z of [8.23,21.77])d(8,.44,z,8.52,2.3,2,16,0,.37);
 for(let i=0;i<7;i++)d(8,.44,10.14+i*1.67,7.47,1.72,10,18,0,.36);
 d(8,.44,22.23,4.72,2.9,4,14);
 for(const s of sides){
  const y=5.73*s;
  box(-12,y,12,7.87,6.69,11.32,5,.42);
  box(-10,y,17.57,11.61,5.7,1.78,11,.3);
  d(-8.56,y,19,2.07,1.71,4,10);
  beam([-16,y,8],[-14,y,23.34],1.36,2.54,10,.33);
  beam([-14,y,23.34],[-1.8,y,21.61],3.28,1.32,11,.23);
  d(-8.56,y,21.63,2.05,1.24,4,10)
 }
 box(-2.31,0,22.84,4.62,17.8,4.21,15,.58);
 beam([-2,0,23.71],[11.54,.44,25.86],6.04,1.82,3,.19);
 d(8,.44,27.1,4.55,3.6,15,14,0,.64);
 box(8,.44,29,5.87,1.16,.48,5,.17)
}
function Compressor(){
 // V-twin finned heads and a copper discharge pipe over the receiver.
 skid(40,11.36,2.95);
 axle(0,6.68,10.85,8,33,8,18,0,1.51);
 for(const s of sides){
  axle(12*s,6.68,10.85,8.4,2.37,3,14);
  axle(17*s,6.68,10.85,5.29,2.09,1,14,0,.53);
  axle(18.5*s,6.68,10.85,2.24,2,11,8);
  box(s*10,-7,5,5,10.49,4.2,2,.53)
 }
 box(0,-5.61,11.47,23.83,15.38,11.49,2,1.19);
 hub(0,-12.98,12.33,8.97,5.44,1,18,0,.45);
 hub(0,-15.64,12.33,7.08,1.88,3,18,5.47);
 studs([0,-15.77,12.33],f,7.87,8,.68);
 for(const s of sides){
  place([s*5.14,-5.62,14],Y,s*.5,()=>{
   d(0,0,8.64,5.27,17,2,12);
   for(let j=0;j<5;j++)d(0,0,4.77+j*2.28,6.58,1.01,3,14);
   box(0,0,16,12.85,12.36,4.85,9,.86);
   d(0,0,19.31,3.72,2.4,11,6);
   for(const q of sides)for(const v of sides)cap([4.65*q,4.31*v,18.5],Z,.82)
  });
  pipe([[s*14.2,-5.62,30.27],[s*17.6,-5.62,36.78],[s*17.6,6.7,36.78],[s*13,6.7,16]],1.28,10,2.9,8);
  d(13.86*s,6.7,20,2.16,3,11,6)
 }
 hub(0,-16,12.33,3.65,1.74,6,12);cap([0,-17,12.33],f,2.14,1);
 d(0,1.47,19.55,1.77,8.83,11,8);
 gauge([0,.84,26.19],5.51)
}
function Tractionunit(){
 // Double crawler module with exposed rollers, articulated pads and a
 // central power take-off. The chain follows two semicircular end paths.
 for(const s of sides){
  const y=s*11;
  for(const x of [-13,0,13]){
   hub(x,y,9,7.22,7.78,1,16);
   hub(x,y+s*4.22,9,5.52,1.18,x?7:3,14,0,.39);
   hub(x,y+s*4.92,9,3.4,.74,2,12);
   cap([x,y+s*5.41,9],mul(Y,s),1.76,4);
   studs([x,y+s*4.9,9],mul(Y,s),4.36,6,.57,1)
  }
  // Cylindrical chain returns and straight top and bottom runs.
  for(const t of sides){
   for(let j=-3;j<=3;j++)box(j*3.79,y,9+t*7.95,3.47,9.17,1.78,2);
   for(let j=-2;j<=2;j++)place([t*13.55,y,9],Y,j*PI/5.55,()=>{
    box(t*7.88,0,0,1.81,9.22,3.97,2,.24);
    cap([t*7.87,s*4.61,0],mul(Y,s),.69,4)
   })
  }
 }
 box(0,0,10,34,16,10,1,1);
 box(0,0,17.34,30,19,7.43,6,.73);
 box(-7.65,0,22.18,12.89,17.71,8,2,.94);
 for(let k=-2;k<=2;k++)box(-7.6+k*2.17,0,26.62,1.34,15.87,1.29,3,.28);
 d(6.85,0,22.28,8.22,5.53,1,16,3.78,.41);
 d(6.85,0,25.47,7.48,1.81,4,16,3.61,.28);
 d(6.85,0,26.47,4.97,2.37,11,12,3.37,.21);
 studs([6.85,0,26.43],Z,6.26,8,.83,1);
 pipe([[-13,-6,22],[-17,-6,22],[-17,6,22],[-13,6,22]],1.18,10,2.26,7);
 tag(-7.63,-9.2,22.74,9.68,3.81,38)
}
const build={Trestle,Drum,Checkvalve:()=>place(O,Z,-.39,Checkvalve),Liftpump,Cablehoist:()=>winch(false),Sumppack,
 Copper,Bronze,Bearingset,Coil,Ribbon,Contact,Switchblock,Escapement,Fieldcage,Governor,
 Poweredwinch:()=>winch(true),Insulator,Pressurebed,Motor,Valvechest,Manifold,Tripplate,Triprelay,Compressor,Tractionunit};
module.exports=(k,base)=>(build[k]||base)();
