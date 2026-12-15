'use strict';
// Fluid icons use matched sample vessels. Strap shape and closures distinguish
// the returned bath from its feed, even when the colour is hard to see.
module.exports=function brine(M,key){
 const {PI,T,O,X,Y,Z,xy,sin,cos,add,mul,around,place,face,box,plate,beam,turn,cyl,rod,sweep,pipe,ring}=M;
 const both=[-1,1];
 const disc=(x,y,z,r,h,c,n=16,b=0,hole=0)=>cyl([x,y,z],r,h,c,Z,n,hole,b);
 const end=(x,y,z,r,h,c,n=16,b=0,hole=0)=>cyl([x,y,z],r,h,c,X,n,hole,b);
 const tag=(x,y,z,w,h,c)=>plate([x,y,z],X,Z,w,h,c);
 function plug(x,y,z,r,c){
  disc(x,y,z+.4,r+1,1.4,1,16,.24);
  disc(x,y,z+1.6,r,1.8,c,12,.3);
  disc(x,y,z+2.52,r*.66,.21,1,8);
  box(x,y,z+2.8,r*1.29,.73,.48,4,.1)
 }
 function skid(w,d,c){
  box(0,0,2.7,w,d,1.75,2,.4);
  for(const s of both){
   box(s*(w/2-4),0,1.1,7,d,2.2,1,.44);
   box(0,s*(d/2-.57),3.4,w,1.32,1.36,c,.25);
   tag(s*(w/2-4),-d/2-.03,1.23,4.92,.98,32)
  }
 }
 function tote(soda){
  skid(36,30,soda?7:4);
  const c=soda?9:21,h=soda?30:25;
  box(0,0,3.6+h/2,32,26,h,c,3);
  box(0,0,h+3.3,28,22,1.5,soda?12:20,.65);
  plug(6,1,h+4,5,soda?6:1);plug(-8,6,h+4,2.3,4);
  for(const s of both){
   for(let i=-2;i<=2;i++)box(i*6.62,s*13.24,h*.5+3.6,1,1,h,4,.18);
   for(let i=-2;i<=2;i++)box(s*16.2,i*5.2,h*.5+3.6,1,1,h,4,.18);
   for(const z of [7,h*.5+3,h]){
    box(0,s*13.72,z,32,1.05,1.05,3,.19);
    box(s*16.7,0,z,1.05,28.4,1.05,3,.19)
   }
   box(s*15.65,0,h+2,2.2,27.7,2.7,1,.51)
  }
  if(soda){
   for(const s of both)pipe([[s*12,-10,h+1],[s*12,-10,h+7],[s*12,10,h+7],[s*12,10,h+1]],1.25,6,2.3,7)
  }
  box(0,-14,h*.54+4.8,13.8,1.12,8,1,.46);
  tag(0,-14.6,h*.54+4.8,13,7.3,soda?41:44);
  cyl([0,-14.6,7.6],3.2,4,2,Y,12,1.85,.33);
  cyl([0,-16.6,7.6],2.82,1.36,soda?7:9,Y,10,1.85,.27);
  box(0,-15.8,10.88,7,1.83,1,15,.24)
 }
 function drum(){
  turn(O,Z,[[0,0],[0,14,1],[.85,15,3],[2,15,2],[2.7,14,4],[6,14,12],[7,14.7,4],
   [9,14.7,7],[10,14,4],[21,14,12],[22,14.7,4],[24,14.7,7],[25,14,4],
   [29,14,12],[29.7,15,1],[31.3,15,3],[31.8,14.25,4],[31.8,13.3,1],[31.4,13,4],[31.4,0,7]],3,28);
  plug(6,0,31.4,4.3,12);plug(-7,4,31.4,2,1);
  for(const s of both){
   cyl([14.1*s,0,25],2,1.86,3,X,10);
   box(15.38*s,0,25,1.4,6,3.54,1,.53)
  }
  const bail=Array.from({length:17},(_,i)=>[16*cos(PI*i/16),0,25+16*sin(PI*i/16)]);
  sweep(bail,.73,4,7);end(0,0,40.6,1.64,10.4,1,10,.36);
  box(0,-13.75,15.35,13.8,1.09,9,1,.4);tag(0,-14.34,15.35,12.9,8,41);
  tag(9,-10.94,15,4.8,6,43)
 }
 function solvent(spent){
  skid(39,27,spent?15:6);
  const c=spent?18:11,z=16.54;
  turn([0,0,z],X,[[-18,0],[-18,9,2],[-16,12,4],[16,12,c],[18,9,3],[18,0,2]],3,24);
  for(const s of both){
   end(s*10,0,z,12.96,3,1,24,.32,11.75);
   end(s*10,0,z,13.06,1.21,spent?15:4,24,0,12.82);
   end(s*18,0,z,8.54,1.21,c,24,.34);
   end(s*19,0,z,4.53,2.2,1,12,.45,2.82);
   end(s*20.13,0,z,3.34,1.4,4,8,.21);
   around(6,a=>end(s*18.6,6.6*cos(a),z+6.6*sin(a),.76,1.24,3,6));
   for(const t of both)box(10*s,9.6*t,6,4.3,6,5.3,2,.7)
  }
  plug(8,0,z+11.57,3,spent?15:5);
  pipe([[-7,-6,z+8],[-7,-6,z+15],[-7,6,z+15],[-7,6,z+8]],1.24,3);
  box(0,-12,z,13.6,.95,7,2,.3);tag(0,-12.52,z,12.8,6.3,spent?32:43);
  if(spent)for(const x of [-3,1])end(x,0,z,12.23,1.34,17,24,0,11.8)
 }
 function etch(spent){
  const c=spent?8:23;
  skid(37,23,spent?6:23);
  for(const s of both){
   const x=8.53*s,h=spent?24:27;
   turn([x,0,0],Z,[[3.5,0],[3.5,6.5],[5,7.75,2],[h-2,7.75,c],[h,7.4,c],
    [h+2.8,4.5,c],[h+4,3.8,4],[h+5,3.8,1],[h+5,0,1]],c,16);
   plug(x,0,h+5,4.5,spent?6:1);
   for(let i=0;i<4;i++)box(x+2.4,-7.3,16+i*1.65,i===3?2.72:1.69,.61,.38,12);
   box(0,s*9.86,8,35,1.68,7.8,2,.47);
   box(0,s*9.86,13.44,35,1.8,2.5,spent?10:4,.35);
   for(const t of both)box(17.25*s,8.6*t,10,2.5,4.3,14.4,1,.32);
   box(17.25*s,0,13.47,1.96,19.4,2.5,3,.37);
   if(spent)disc(x,0,17.25,7.85,3.9,17,16,0,7.5)
  }
  pipe([[0,-9,12],[0,-9,40],[0,9,40],[0,9,12]],1.15,4,2.1,7);
  cyl([0,0,40],1.87,8,2,Y,8);
  tag(0,-10.76,8,12,5.4,spent?32:43);
  tag(-11,-10.76,8,6,4.5,spent?39:38)
 }
 function liquor(spent){
  const c=spent?29:20;
  turn(O,Z,[[0,0],[0,14],[1,15,3],[4,15,1],[5,14,4],[7,14,c],[7,13.4,1],
   [26,13.4,c],[26,14,1],[29,14,c],[34,8,4],[35,8,1],[35,0,1]],2,24);
  for(const z of [8,25])disc(0,0,z,14.25,1.48,spent?11:31,24,.26,13.1);
  around(8,a=>place(O,Z,a,()=>{
   box(13.33,0,16.5,1.97,2,25.6,2,.36);
   disc(13.27,0,29.7,1.49,1.46,4,6);
   box(14.49,0,14.18,1,1.85,7.4,spent?15:21,.24)
  }));
  plug(0,0,35,6.2,spent?10:9);
  for(const s of both)pipe([[4*s,6,33],[13.9*s,6,36],[16*s,6,32],[16*s,6,10],[12*s,6,7]],1.14,spent?10:4);
  box(0,-14.35,16.1,10,2.5,13.65,1,.73);
  tag(0,-15.7,18.5,7.5,7.5,37);tag(0,-15.7,12.72,7.3,2.5,spent?32:34);
 }
 function rubble(){
  // A central broken nodule and a runout of angular chalk chips.
  const chunk=(i,r,h)=>{
   const n=7,p=[],q=[],upper=[],tip=[1.2,0,h];
   around(n,(a,j)=>{
    const t=Math.abs(sin(71*i+47*j)),s=.81+.17*t;
    p.push(xy(a,s*r));q.push(xy(a+.11,r*(s+.16),h*(.35+.25*t)));
    upper.push(xy(a+.08,r*(.4+.31*t),h*(.77+.18*t)))
   });
   face(p,30,[0,0,-1]);
   for(let j=0;j<n;j++){
    const k=(j+1)%n;
    for(const [a,b,c] of [[p,q,4],[q,upper,5]]){
     face([a[j],a[k],b[j]],(j+i)%4===0?30:c);
     face([a[k],b[k],b[j]],(i+3*j)%6===0?27:c)
    }
    face([upper[j],upper[k],tip],(i+j)%2?12:5)
   }
  };
  chunk(79,13,24);
  around(10,(a,j)=>place(xy(a,12+1.2*cos(j*7)),Z,a,()=>chunk(j,6+2*sin(j),12+6*cos(j*9))));
  around(14,(a,j)=>place(xy(a,18+2*sin(j*9)),Z,a,()=>chunk(53+j,2+sin(j),3+cos(j))))
 }
 function gypsum(){
  // Bladed twins split at alternating angles from a mineral rosette.
  const blade=(d,h,c)=>turn(O,Z,[[0,0],[0,d*.73],[h*.21,d],[h*.88,d,c],[h,d*.64,27],[h,0,5]],c,5,false);
  disc(0,0,1.71,13,3.42,19,13,.92);
  for(let k=0;k<3;k++){
   around(7+k*4,(a,j)=>place(xy(a,k*4,1.6),Z,a,()=>{
    place(O,Y,.16+.39*k+.11*cos(29*j),()=>blade(3.68-k*.63,29-9*k+3*cos(47*j),[5,27,4,5,12][(k+j)%5]))
   }),k*.64)
  }
 }
 function flakes(){
  skid(36,27,11);
  for(const s of both){
   box(0,13*s,5.2,37,1.23,5.8,3,.26);box(17.9*s,0,5.2,1.24,26,5.8,3,.26)
  }
  box(0,0,5.88,34,24.75,4.13,18,.54);
  for(let j=0;j<92;j++){
   const a=j*2.399963,r=Math.sqrt((j+.5)/92),x=14*cos(a)*r,y=10*sin(a)*r;
   place([x,y,7.71+8*(1-r*r)+1.42*cos(23*j)],Z,a,()=>place(O,Y,.72*sin(41*j),()=>{
    disc(0,0,0,2.72+.91*sin(29*j),1.2,[10,11,18,10,19][j%5],5)
   }))
  }
  tag(0,-13.65,5.55,10,3,43)
 }
 function boards(etched){
  const w=37,h=27;
  for(let i=0;i<5;i++){
   const z=i*2.13+1.17;
   box(0,0,z,w,h,2.25,etched?8:17,.37);
   box(0,0,z+.88,w-.35,h-.35,.49,etched?8:10,.1);
   for(let s of both)box(0,13.49*s,z,36,.16,.6,etched?9:11)
  }
  if(!etched){
   for(const s of both){
    box(s*11,0,10.95,3.4,28,.96,1,.21);
    for(const t of both)box(s*11,t*13.6,5.6,3.4,.91,11.3,1,.29);
    box(s*11,3,11.6,3.84,5.3,.77,4,.15)
   }
   plate([0,5,10.93],X,Y,10,5,44);
   for(let k=0;k<4;k++)box(0,-7.4+k*1.2,10.93,10,.45,.15,11);
   return
  }
  const pad=(x,y,r=.81)=>{disc(x,y,10.95,r,.28,11,8);disc(x,y,11.12,r*.51,.11,0,8)};
  for(const s of both)for(const t of both)pad(s*16.42,t*11.4,1.11);
  for(const s of both)for(let i=0;i<7;i++){
   const y=-9+i*3,x=(12-(i%3)*1.16)*s;
   box(17.3*s,y,10.94,1.83,1.49,.19,11);
   const a=[s*16.43,y,10.98],b=[x,y,10.98],c=[x-3*s,y-.93*s,10.98];
   beam(a,b,.46,.28,11);beam(b,c,.46,.28,11);pad(c[0],c[1]);
   box(5*s,y,10.94,2.5,.86,.21,11)
  }
  for(let i=0;i<3;i++){
   box(0,6*i-6,10.97,6.31,5.2,.36,1,.11);
   plate([0,6*i-6,11.18],X,Y,5.8,4.73,42)
  }
 }
 function resist(){
  for(const t of both){
   const y=t*7.92;
   end(0,y,8,7.94,33.5,22,24,.38,3.58);
   end(0,y,8,3.7,36.53,5,18,.22,2.73);
   for(const s of both){
    for(let i=0;i<6;i++){
     const rim=(a,r)=>[16.79*s,y+r*cos(a),8+r*sin(a)],r=4.32+.58*i;
     around(24,a=>face([rim(a,r),rim(a+T/24,r),rim(a+T/24,r-.26),rim(a,r-.26)],20,mul(X,s)))
    }
    end(s*13,y,8,8.06,2.1,11,24,0,7.48)
   }
  }
  // The loose leader curls off the rear spool onto the front one.
  let a=[-10.6,7.92,15.9],b=[10.6,7.92,15.9];
  for(let i=1;i<=18;i++){
   const t=i/18,y=7.92-24.76*t,z=15.96+3.31*sin(t*PI)+.5*t;
   const c=[10.6,y,z],d=[-10.6,y,z];
   face([a,d,c,b],i<16?22:21);face([a,b,c,d],20);
   for(const s of both)rod(s===1?b:a,s===1?c:d,.23,4,5);
   a=d;b=c
  }
 }
 function wafer(){
  disc(0,0,2.3,18.7,4.6,2,28,.8);
  for(let n=0;n<5;n++){
   disc(0,0,5.13+n*1.6,17,1.18,22,32,.23);
   disc(0,0,5.66+n*1.6,17.17,.32,n%2?21:31,32)
  }
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
   if(Math.hypot(Math.abs(j)+.42,Math.abs(i)+.42)>5.97)continue;
   const v=[22,22,20,21,28,31,4,20,22,22,21,20][(i+2*j+24)%12];
   box(i*2.82,j*2.82,12.34,2.61,2.61,.29,v)
  }
  around(3,a=>place(O,Z,a,()=>{
   box(18,0,7.5,2.8,6,11.75,1,.46);
   box(16.71,0,13.64,5.17,6.13,2.31,3,.47);
   disc(17,0,14.97,1.7,.95,11,6);disc(17,0,15.49,.72,.17,1,6)
  }),PI*.5)
 }
 function media(){
  for(const t of both){
   const y=7.21*t;
   for(const s of both){
    box(s*16,y,9.25,3,14,18.5,2,.54);
    box(s*16,y,18.82,3.43,14.18,1.5,8,.37)
   }
   box(0,y,1.2,30,13.78,2.4,1,.4);
   for(let j=0;j<12;j++){
    const x=-13.25+2.41*j;
    box(x,y,10,1.82,13.2,15.74,5,.57);
    box(x,y,18.04,1.46,12.8,.8,4,.3)
   }
   for(const s of both){
    box(0,y+s*6.74,10,32,.8,15.7,25);
    tag(0,y+s*6.74-.46,10,30,15.51,33);
    for(const z of [2.1,18.24])box(0,y+s*6.74,z,34,1.1,1.82,8,.31)
   }
  }
  for(const s of both){
   box(s*8.4,0,18.78,2.2,29.5,1.37,6,.2);
   box(s*8.4,-14.36,10,2.2,1.3,17.4,6,.2)
  }
  tag(0,-14.69,11,9,5.3,43)
 }
 const draw={
  Brine:()=>tote(false),Caustic:()=>tote(true),
  Solvent:()=>solvent(false),SpentSolvent:()=>solvent(true),
  Etchant:()=>etch(false),SpentEtchant:()=>etch(true),
  DigestLiquor:()=>liquor(false),SpentLiquor:()=>liquor(true),
  Bleach:drum,Quicklime:rubble,Gypsum:gypsum,CopperFlake:flakes,
  Laminate:()=>boards(false),EtchedPanel:()=>boards(true),MaskFilm:resist,
  CleanWafer:wafer,FilterMedia:media
 };
 if(!Object.hasOwn(draw,key))return false;
 draw[key]();return true
};
