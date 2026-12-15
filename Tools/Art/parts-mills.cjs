'use strict';
// Separate rolling stock, workholding fixtures, journal assemblies and optical tooling.
module.exports=function milled(M,k){
 const {O,X,Y,Z,PI,T,cos,sin,place,box,plate,around,cyl,turn,ring,beam,pipe,rod,xy}=M;
 const d=(x,y,z,r,h,c,n=20,hole=0,b=.23)=>cyl([x,y,z],r,h,c,Z,n,hole,b);
 const a=(x,y,z,r,h,c,n=20,hole=0,b=.23)=>cyl([x,y,z],r,h,c,X,n,hole,b);
 const both=[-1,1],tag=(x,y,z,w,h,c)=>plate([x,y,z],X,Z,w,h,c);
 function pallet(w,h,edge=6){
  box(0,0,2,w,h,2,2,.47);
  for(const side of both){
   box(side*(w/2-4),0,.87,5,h,1.7,1,.27);
   box(0,side*(h*.5-.4),3.5,w,1.24,1.45,edge,.22);
   tag(side*(w/2-4),-h/2-.02,1,3.9,1,32)
  }
 }
 const pattern=(n,fn,rad=0)=>around(n,(t,i)=>place(O,Z,t,()=>fn(i)),rad);
 function bolt(x,y,z,r=1){d(x,y,z,r,.64,4,6);d(x,y,z+.36,r*.46,.14,0,6)}
 function coil(roll){
  pallet(34,28,roll?6:11);
  if(roll){
   for(const x of both)box(x*11,0,5,6,25,4.5,18,.45);
   place([0,0,18],X,PI/2,()=>{
    d(0,0,0,15,21,20,36,6,.37);
    for(let j=0;j<7;j++)d(0,0,10.55,6.6+j*1.3,.27,j%2?3:4,32,6.32+j*1.3,.045);
    for(const z of both)d(0,0,z*7.4,15.37,1.44,7,32,14.88);
    pattern(3,()=>box(10.6,0,10.92,9.3,1.2,.63,6,.14),.27);
    box(0,14.7,0,9,1,8,2,.27)
   })
  }else{
   for(let n=0;n<4;n++)for(let t of both){
    const z=n*2.1+4.35,y=t*5.7;
    box(0,y,z,29,9.6,1.94,n%2?3:4,.32);
    for(let x=-10;x<=10;x+=5)d(x,y,z+1,1.64,.14,1,10);
    for(let x of both)box(x*7.55,y,z+.05,1.45,9.9,2.06,11,.16)
   }
   box(1,0,13,21,1.2,2,2,.21);
   for(const t of both)bolt(t*6.7,0,14.3,.91);
  }
 }
 function remnants(style){
  const c=[6,15,11,8,20][style];pallet(37,29,c);
  if(style===4){
   for(let j=0;j<4;j++){
    const z=j*4+5.2;
    box(0,0,z,34,23,3.85,j%2?3:2,.7);
    box(0,-11.34,z,30,.45,1.42,4,.14);
   }
   for(const s of both){box(s*10.6,0,19.1,2.4,24.8,1.28,6,.17);box(s*10.6,-12,11,2.4,.96,16,7,.23)}
   tag(0,-11.62,16.8,11.5,2.3,38);return
  }
  for(const s of both){
   box(0,s*13.25,7.25,37,1.43,7.7,2,.3);
   box(s*17.6,0,7.25,1.6,25.5,7.7,3,.3);
   for(let x of both)box(x*13,s*13.8,7.25,2.4,.92,8,c,.2)
  }
  tag(0,-13.99,7.2,10,4.6,41);
  if(!style){
   for(let i=0;i<12;i++){
    let x=i%4*7.6-11.4,y=Math.floor(i/4)*7.32-7.32;
    for(let j=0;j<5+((i*37)%7);j++)d(x+.46*sin(i+j),y,4.45+j*1.23,3.4,1.24,j%2?4:3,12,0,.22)
   }
  }else if(style===2){
   for(let i=0;i<15;i++){
    let x=(i%2?1:-1)*7,y=(i%5-2)*4.2,z=5+Math.floor(i/5)*4.1+sin(i);
    place([x,y,z],Z,sin(i)*.45,()=>{
     box(0,0,0,13.4,3.3,1.65,i%2?4:3,.28);
     box(0,1.43,1.2,13.4,.63,3.15,i%2?3:2,.13);
     for(const w of both)d(w*4.2,0,.9,.85,.2,1,10)
    })
   }
  }else if(style===1){
   for(let i=0;i<48;i++){
    const x=i%6*5.24-13,y=Math.floor(i/6)%4*5.54-8.3;
    const z=6+Math.floor(i/24)*4.1+2.2*sin(i*.82)+3.2*(1-Math.abs(x)/15);
    place([x,y,z],X,.8*sin(i*5),()=>box(0,0,0,6.5,5.05,2.65,[16,18,2,17,3][i%5],.49,i*1.93))
   }
  }else{
   box(0,0,6.7,33.6,24.6,6,3,.35);
   for(let i=0;i<15;i++){
    const x=(i%3-1)*10.1,y=(Math.floor(i/3)-2)*4.5,z=11+sin(i*.9)*1.6;
    place([x,y,z],Z,.51*sin(i*7),()=>{
     const curve=[];for(let q=0;q<21;q++)curve.push([-4.5+q*.45,1.84*cos(q*.82),2.72*sin(q*.82)]);
     M.sweep(curve,.52,i%3===0?10:4,5)
    })
   }
  }
 }
 function spline(x,y,z,tool,old){
  const head=old?17:tool?11:4;
  a(x,y,z,3.9,38,2);a(x,y,z,5.8,18,head,18);
  for(const s of both){
   a(x+s*11,y,z,5.28,3.43,3,20);a(x+s*14.2,y,z,4.65,2.15,10);
   a(x+s*19,y,z,3.85,1.3,head,14,1.45)
  }
  if(tool){
   for(let j=0;j<9;j++)a(x-8+j*2,y,z,6.4+j*.2,1.24,old?[17,3,18][j%3]:j%2?11:4,18,0,.36);
   for(let j=0;j<3;j++)a(x-17.7+j*1.15,y,z,4.15,.51,old?15:9,14)
  }else{
   around(10,t=>place([x,y,z],X,t,()=>box(0,5.9,0,17,1.58,1.96,4,.37)));
   for(const s of both)a(x+s*8.35,y,z,6.96,1.28,1,20)
  }
 }
 function bench(tool,old,loaded){
  pallet(43,33,old?15:6);
  for(const s of both)box(12*s,0,5,4.3,31,4.5,18,.35);
  if(loaded){
   for(let i=-1;i<=1;i++)for(const s of both)a(10*s,i*9.6,10,4.73,14,20,18,2.2);
   for(const x of both){
    box(13*x,0,17,5,32,21,2,.6);box(x*13,0,28,7,33,4,6,.44);
    for(const y of both)bolt(x*13,y*12.5,30.4,1.52)
   }
   spline(0,0,23,true,false);tag(0,-16.76,2.6,8,2,38)
  }else for(const y of both)spline(0,7.8*y,12.1,tool,old)
 }
 function wheel(){
  a(0,0,15,2.7,43,3);
  for(const s of both){
   const x=12.1*s;a(x,0,15,14.1,4.8,4,28,10.2,.46);
   a(x-2.4*s,0,15,15.1,1.3,3,28,11.2,.3);
   a(x,0,15,11.1,3,2,24);a(x,0,15,6,9.3,6,16);
   a(x+4.8*s,0,15,4.4,2.3,1,16);
   for(let j=0;j<7;j++)a(x+1.54*s,sin(T*j/7)*8.32,15+cos(T*j/7)*8.32,1.78,.28,0,10);
   a(20.2*s,0,15,3.3,1.9,11)
  }
 }
 function motor(){
  a(0,0,12,3.22,41,4,20,1.2);
  for(let i=-5;i<=5;i++)a(i*1.86,0,12,11.6,1.75,i%2?2:3,22);
  for(const x of both){
   a(x*11.47,0,12,11.9,2.44,10,24,5);
   a(x*13.4,0,12,6.95,3,11,14);
   a(x*15.88,0,12,5.43,2.35,1)
  }
  around(10,t=>place([0,0,12],X,t,()=>box(0,10.8,0,22,1.88,2.2,10,.26)))
 }

 function journal(){
  box(0,0,2.8,28,36,5.6,2,1);
  for(let s of both){
   box(s*7.6,0,9,6.5,20,12,6,1);
   for(let t of both)bolt(s*9.4,t*14.7,6,1.75)
  }
  a(0,0,15,12.2,19,6,24,7.6,.55);a(0,0,15,8.3,23,2,24,5.8);
  for(let t of both){
   a(9.9*t,0,15,11.3,1.36,3,22,8);
   for(let i=0;i<8;i++)a(10.7*t,sin(T*i/8)*9.65,15+cos(T*i/8)*9.65,.91,.86,11,6)
  }
  d(0,0,27.6,2,3,10,10);d(0,0,29.3,1.52,.8,7,8)
 }
 function disk(style){
  const grinding=style===0,pad=style===1||style===2,loaded=style===2;
  const rad=grinding?18:16;
  d(0,0,1.6,rad,3.2,2,32,grinding?4:0,.39);
  d(0,0,4.38,rad+.43,3,grinding?17:9,32,grinding?5:0);
  d(0,0,7,rad,3,grinding?18:pad?5:31,32,grinding?5:0);
  if(grinding){
   for(const r of [9,12,14.5,16.5])ring([0,0,8.52],Z,r,.27,17);
   d(0,0,8,8,3.35,4,24,4,.28);pattern(6,()=>bolt(6,0,9.94,.99))
  }else{
   pattern(10,()=>box(13.51,0,8.86,3.25,1.8,.78,2,.12));
   d(0,0,9,11.5,1,8,28);
   if(loaded){
    pattern(3,()=>{d(6.8,0,10.3,5.4,2.4,4,20);d(6.8,0,11.69,4.8,.78,31,20)});
    d(0,0,13,2.62,7.6,11,8);d(0,0,16.2,4.5,1.4,7,8)
   }else for(const r of [3.9,6.75,9.3,11.24])ring([0,0,9.6],Z,r,.4,30,24,5)
  }
 }
 function optics(polished){
  pallet(38,27,polished?8:18);
  if(!polished){
   for(const x of both)for(const y of both)for(let j=0;j<3;j++){
    const z=j*4+5;d(x*8,y*6,z,5.9,3.78,21,16,0,.55);
    d(x*8,y*6,z+1.84,5.04,.36,31,16)
   }
  }else{
   for(let x of both)box(11*x,0,5.8,4.8,25,5.73,6,.5);
   for(let j=0;j<5;j++){
    const x=j*5.7-11.4;
    a(x,0,15,11.25,3.85,28,28,0,.75);
    a(x+1.84,0,15,10.7,.47,31,28);
    a(x+2.14,0,15,9.44,.24,21,28);
    a(x+2.29,0,15,8.4,.18,31,28)
   }
  }
 }
 function instrument(optical){
  pallet(38,28,6);
  box(0,0,9.4,35,24,11,2,1.14);
  box(0,0,15,36,25,2,5,.51);
  box(-7,-12,9.5,15,1.83,8,0,.3);
  tag(-7,-13,9.5,12,4.9,optical?42:36);
  for(let j=0;j<4;j++)box(6+j*2.65,-12.4,9.6,1.55,1.21,5.32,3,.18);
  for(let s of both)for(let t of both)bolt(15*s,10*t,16.44,.85);
  if(optical){
   for(let s of both){
    box(s*9,0,19.4,7,13,8,6,.47);
    a(s*10,0,26,6.52,9,8);
    a(s*15,0,26,6.23,2.5,3,24,4.66);
    a(s*15.78,0,26,4.65,1,31);
    a(s*4,0,26,3.9,5,11)
   }
   box(0,0,26,2.1,10,9.2,31,.35,PI/4);
   pipe([[-13,6,24],[-13,10,24],[10,10,24],[10,5,22]],.78,10)
  }else{
   for(let j=0;j<10;j++)box(-14+j*2.2,0,20,1.1,18,8.67,4,.19);
   for(let y of [-6,0,6]){
    d(11,y,20,2.81,8.67,11,16);d(11,y,24.6,2.43,1.2,1,12);d(11,y,25.5,1.4,1,4,6)
   }
   for(let t of both)box(-4,t*8.85,20,23,1.3,4.36,9,.25)
  }
 }
 function can(flavour){
  let c=[17,9,10][flavour];
  d(0,0,2,12,4,2,24,0,.71);
  d(0,0,14,11.55,22,c,24,0,.6);
  for(const z of [4,8.6,20.5,24.5])d(0,0,z,12.25,1.4,flavour?3:2,24);
  d(0,0,25.6,11.74,2.8,4,24,0,.5);
  if(!flavour){
   d(0,0,27,9.84,.9,16,22);
   for(let j=0;j<29;j++){const t=j*2.4;d(cos(t)*Math.sqrt(j)*1.49,sin(t)*Math.sqrt(j)*1.49,27.8,1.12,1.3,j%2?18:2,6)}
  }else{
   d(5,0,28.4,3.75,3.46,2,12);d(5,0,30.55,4,1.28,flavour===1?7:15,10);
   pipe([[-4,6,26],[-4,6,32],[-4,-6,32],[-4,-6,26]],1.2,2)
  }
  box(0,-11.39,14.4,11,1.37,9.15,5,.32);tag(0,-12.12,14.48,8.34,6.6,[34,40,35][flavour])
 }
 function magnets(){
  pallet(37,25);
  for(const s of both)place([s*8.3,0,4],Z,s*.12,()=>{
   for(const t of both){
    box(t*5.2,0,13,5.25,12,22,2,.68);box(t*5.2,0,24,5.5,12.14,6,t<0?15:20,.38);
    box(t*5.2,0,27.46,5.2,11.7,1.56,4,.25)
   }
   box(0,0,3,15.84,12.3,5.65,3,.74);tag(0,-6.18,3,10,3.2,37)
  })
 }
 const build={Strap:()=>coil(false),SlugBlank:()=>remnants(0),Slab:()=>remnants(4),MillScale:()=>remnants(1),StripCoil:()=>coil(true),Scrap:()=>remnants(2),GrindingWheel:()=>disk(0),
  Broach:()=>bench(true,false,false),LoadedBroach:()=>bench(true,false,true),DullBroach:()=>bench(true,true,false),Grindings:()=>remnants(3),DriveShaft:()=>bench(false,false,false),
  Axlebox:journal,Wheelset:wheel,Ferrite:()=>can(0),Magnet:magnets,RotorStack:motor,PolishingPad:()=>disk(1),SpentPad:()=>disk(2),OpticalFlat:()=>optics(true),LensBlank:()=>optics(false),
  Interferometer:()=>instrument(true),Inverter:()=>instrument(false),Emulsion:()=>can(1),SumpOil:()=>can(2),
  BearingSteel:()=>{pallet(41,28,9);for(let j=0;j<4;j++){a(0,6.38*j-9.57,6.26,3.14,37,4);if(j<3)a(0,6.38*j-6.38,11.8,3.14,37,3)}for(let x of both)box(x*10.5,0,15.2,3,25,1.4,9,.23)}
 };
 if(!Object.hasOwn(build,k))return false;
 build[k]();return true
};
