'use strict';
// Equipment coordinates are cm above the common chassis. The grate, inlet
// valves and pressure needles all follow actual manufacturer batch progress.
const M=require('./mesh.cjs');
const {PI,T,X,Y,Z,O,cos,sin,mul,around,place,box,plate,beam,cyl,turn,rod,pipe,ring,face}=M;
const {hold,stroke}=require('./motion.cjs');
const {line,flange,cartridge,motor,dim}=require('./units4.cjs');
const {serviceDoor}=require('./hardware.cjs');
const both=[-1,1],fixed={hardware:true};
const screw=(x,y,z,axis=Z)=>cyl([x,y,z],7.3,7.1,3,axis,6);
function mounting(x,y,w,d){
 box(x,y,205,w,d,30,2,7);
 for(const a of both)for(const q of both)screw(x+a*(w*.5-21),y+q*(d*.5-21),222)
}
function gauge(work,x,y,z,r,cycle){
 cyl([x,y,z],r,31,1,Y,30,0,4);
 cyl([x,y-18,z],r+3,12,4,Y,30,r-4,1);
 plate([x,y-17,z],X,Z,r*1.85,r*1.85,37);
 work('Steam pressure',[x,y-22,z],()=>{
  box(x,y-23,z+r*.36,5,4,r*.83,15,1);
  cyl([x,y-27,z],r*.17,13,1,Y,12,0,2);
  cyl([x,y-35,z],r*.10,7,4,Y,8)
 },t=>[O,Y,-1.07+cycle(t)*1.67],fixed)
}
function valve(work,id,x,y,z,cycle){
 flange([x,y,z],Z,53,8);
 dim(x,y,z+33,38,60,2,15);
 for(const s of both)dim(x+s*31,y,z+84,6,85,4);
 dim(x,y,z+125,43,15,6,17);
 work(id,[x,y,z],()=>{
  dim(x,y,z+87,12,154,4);
  dim(x,y,z+88,21,15,7);
  dim(x,y,z+162,24,18,2);
  ring([x,y,z+162],Z,51,6.5,6,32);
  for(const a of [0,PI/2])box(x,y,z+162,101,10,10,3,2,a)
 },t=>[ [0,0,31*cycle(t)],Z,cycle(t)*PI*.67 ],fixed)
}
function boiler(work){
 const burn=t=>hold(t,.04,.28,.69,.924);
 const pressure=t=>hold(t,.132,.516,.67,.969);
 // Refractory chamber and the travelling grate. Ash exits below the fuel.
 mounting(-46,0,1149,739);
 box(-46,0,407,1070,619,381,1,24);
 box(-46,0,287,1118,662,98,2,11);
 box(-46,0,649,1101,648,129,6,22);
 box(-46,0,707,1064,606,45,2,12);
 for(const s of both){
  box(-46,315*s,459,1047,31,229,2,8);
  box(-46,s*338,660,1022,40,87,1,7);
  cyl([-46,s*354,672],47,1073,3,X,20,0,7);
  for(let j=0;j<3;j++){
   const x=-374+j*328;
   box(x,s*336,470,310,24,197,6,12);
   box(x,s*351,469,278,15,153,1,6);
   box(x,s*361,470,257,10,139,0,6);
   // Recessed flame fronts move under the port ribs in firing order.
   work('Firing port '+j+' '+s,[x,s*358,418],()=>{
    for(let k=-4;k<=4;k++)box(x+k*27,s*367,461+8*cos(k),23,4,93+16*cos(k),k%3?14:27,1)
   },t=>{const on=hold(t,.023+j*.08,.171+j*.08,.599+j*.069,.8+j*.074);return [O,Z,0,[1,1,.05+.94*on]]});
   for(let k=-4;k<=4;k++)box(x+27*k+11,372*s,470,8,17,143,2,2);
   for(const a of both){
    box(x,371*s,469+a*74,277,27,19,3,4);
    for(const q of both)screw(x+q*121,s*387,469+a*74,Y)
   }
   box(x,s*332,281,293,21,64,1,3);
   plate([x,s*344,281],mul(X,-s),Z,222,48,j===1?43:26)
  }
  // Water rises through the sidewalls and separates in the steam drum.
  for(let j=0;j<9;j++){
   const x=-445+j*100;
   pipe([[x,s*354,686],[x,s*354,803],[x,s*197,993],[x,s*112,1082]],23,j%3===1?3:4,2.7,12);
   dim(x,s*354,743,28,28,1);
   dim(x,s*354,758,26,8,6)
  }
  box(-45,339*s,818,948,31,34,2,4);
  for(let j=-4;j<=4;j++)screw(-45+j*100,356*s,818,Y);
  for(const q of both){
   const x=-46+q*472;
   box(x,s*265,905,76,62,401,2,9);
   beam([x,s*269,986],[x,s*101,1094],49,65,3,6);
   box(x,s*267,856,97,79,63,6,6);
   box(x,s*276,971,66,50,130,1,5);
   for(const h of [927,1011])screw(x,s*305,h,Y)
  }
 }
 // Riveted saddle straps terminate at the front and rear stays.
 turn([-46,0,1121],X,[[-563,0],[-555,83],[-531,142,4],[-489,174,3],[-467,179],[467,179],[489,174,3],[531,142,4],[555,83,3],[563,0]],5,40);
 for(const s of both){
  const x=-46+s*466;
  cyl([x,0,1121],196,53,2,X,36,168,6);
  cyl([x,0,1121],202,18,6,X,36,192,2);
  for(const d of both)beam([x,d*245,1060],[x,d*130,1199],42,47,2,5);
  cyl([-46+s*557,0,1121],84,41,2,X,24,0,3);
  flange([-46+s*579,0,1121],X,98,10);
  cyl([-46+s*593,0,1121],48,19,4,X,24,0,4);
  for(const d of both)cyl([-46+s*(255+38*d),0,1121],186,22,3,X,28,174,3)
 }
 box(-46,-177,1132,327,36,107,1,9);
 plate([-46,-196,1132],X,Z,268,83,43);
 for(const d of both)for(const s of both)screw(-46+d*146,-197,1132+s*34,Y);
 line([[-775,275,193],[-775,275,671],[-574,275,671],[-574,354,671]],22);
 line([[45,0,1285],[45,0,1440],[778,0,1440],[778,0,742],[778,138,742],[778,138,195]],31);
 for(const x of [259,604])flange([x,0,1440],X,54,6);
 valve(work,'Main steam stop',778,0,1154,t=>hold(t,.43,.578,.875,.992));
 for(const x of [154,378])beam([x,0,1289],[x,0,1419],36,44,2,4);
 // Stack is behind the takeoff, leaving a clear inspection side.
 box(599,262,438,248,277,484,2,18);
 cartridge(601,260,612,116,492,3);
 turn([601,260,1011],Z,[[0,0],[0,105],[79,108],[118,87,4],[417,87],[433,100],[462,100],[462,76,3],[166,76,0],[166,0,0]],2,26);
 for(const z of [1182,1306,1430])dim(601,260,z,94,24,6,78);
 box(553,275,649,204,137,166,1,12);
 line([[608,158,909],[608,-174,909],[405,-174,909],[405,-89,1096]],17);
 // The fan's spider is integral to its hub, beyond the guard clearance.
 const x=-688,y=-248,z=558;
 mounting(x,-148,254,354);
 box(x,-148,395,223,268,366,2,16);
 cyl([x,y,z],145,176,6,Y,30,0,9);
 cyl([x,-339,z],147,29,2,Y,26,115,4);
 cyl([x,-336,z],114,14,1,Y,26);
 work('Forced draught fan',[x,-351,z],()=>{
  cyl([x,-357,z],39,33,4,Y,18,0,4);
  around(9,a=>place([x,-352,z],Y,a,()=>{
   box(0,0,70,34,10,82,3,4,.42);
   box(15,0,94,12,12,30,7,2,.42)
  }))
 },t=>[O,Y,T*(4*t+2*stroke(t,.071,.813))],fixed);
 for(const r of [51,92,124])ring([x,-379,z],Y,r,4,1,34);
 for(const a of [0,PI/3,2*PI/3])place([x,-380,z],Y,a,()=>box(0,0,0,254,7,7,1,2));
 for(const s of both)cyl([x+125*s,-366,z],9,37,2,Y,8);
 // Pressure impulses open the blowdown valves on the return stroke.
 line([[-342,-151,1107],[-342,-292,1107],[-342,-292,1228]],10,1);
 gauge(work,-342,-303,1237,74,pressure);
 line([[-184,0,1286],[-184,0,1340],[-275,0,1340]],12);
 valve(work,'Relief stem',-184,0,1294,t=>hold(t,.585,.722,.77,.857));
 box(654,-193,402,271,266,413,2,17);
 serviceDoor(657,-330,420,205,162,41);
 motor(653,-198,594,88,152);
 line([[640,-198,531],[640,-198,822],[493,-198,822],[493,-198,673]],17);
 line([[641,-281,496],[641,-379,496],[445,-379,496],[445,-322,496]],9,1);
 // Cam-operated grate rack beneath the fire doors.
 box(-45,-359,357,993,51,29,1,4);
 work('Grate rack',[-45,-375,355],()=>{
  box(-60,-386,354,883,14,17,4,3);
  for(let j=-5;j<=5;j++)box(-60+j*80,-396,354,31,12,20,6,2)
 },t=>[[41*burn(t),0,0]],fixed);
 for(let i=-2;i<=2;i++)box(i*193-45,-381,356,19,64,36,2,4)
}

function turbine(work){
 const z=620;
 const shaft=t=>T*6*t;
 const admission=t=>hold(t,.021,.168,.681,.927);
 const steam=t=>hold(t,.074,.235,.719,.981);
 mounting(-31,0,1568,652);
 box(-42,0,260,1508,573,83,1,14);
 for(const s of both){
  box(-42,s*284,302,1476,46,65,3,7);
  for(let i=0;i<6;i++){
   const x=-644+242*i;
   box(x,319*s,294,223,39,95,2,6);
   plate([x,340*s,297],mul(X,-s),Z,188,60,i===1?43:26);
   for(const d of both)screw(x+95*d,341*s,265,Y)
  }
 }
 const journal=(x,r)=>{
  box(x,0,427,112,256,255,2,12);
  box(x,0,506,159,285,77,6,11);
  cyl([x,0,z],r,137,2,X,26,55,6);
  cyl([x,0,z],r+7,45,3,X,24,r-9,4);
  for(const d of both){
   cyl([x+73*d,0,z],66,21,1,X,22,48,3);
   box(x,d*94,557,126,63,41,3,5);
   for(const q of both)screw(x+q*44,95*d,580)
  }
 };
 journal(-649,109);journal(123,105);
 // The removable upper casing stops at two parting flanges around the
 // inspection throat. There is a physical gap between each rotor and shroud.
 function shell(x,r1,r2,length){
  const span=1.45*PI,a0=-.72*PI,N=36;
  const rim=(a,r,u)=>[u,r*cos(a),z+r*sin(a)];
  function section(a){
   return [rim(a,r1,x-length/2),rim(a,r2,x+length/2),rim(a,r2+22,x+length/2),rim(a,r1+22,x-length/2)]
  }
  for(let j=0;j<N;j++){
   const p=section(a0+span*j/N),q=section(a0+span*(j+1)/N);
   for(let i=0;i<4;i++){
    const k=(i+1)%4;
    face([p[i],p[k],q[k],q[i]],i===2?5:i===0?1:3)
   }
   if(j===0)face(p,2);
   if(j===N-1)face(q.reverse(),2)
  }
 }
 box(-255,0,355,718,414,120,1,13);
 for(let j=0;j<3;j++){
  const x=-461+j*202,r=154+j*34;
  shell(x,r+13,r+31,200);
  cyl([x-88,0,z],r+56,36,2,X,28,r+6,5);
  cyl([x-87,0,z],r+59,12,6,X,28,r+46,2);
  for(const d of both){
   box(x,0,z+d*(r+35),157,114,50,3,7);
   for(const q of both)screw(x+q*54,0,z+r+62)
  }
  beam([x-90,-186,333],[x-90,-119,z-114],43,72,2,5);
  box(x-89,-r-36,z,42,62,94,2,5);
  for(const d of both)screw(x-89,-r-69,z+d*30,Y)
 }
 cyl([45,0,z],281,30,2,X,28,229,4);
 // Fixed nozzle guide vanes angle in opposition to the spinning blades.
 for(let j=0;j<3;j++){
  const r=154+j*34,x=-521+j*202;
  cyl([x,0,z],r+10,22,1,X,24,r-11,3);
  around(16,a=>place([x,0,z],X,a,()=>{
   box(0,0,r*.69,21,10,.56*r,3,2,-.67)
  }))
 }
 work('Expansion rotor',[-20,0,z],()=>{
  cyl([-244,0,z],46,986,4,X,32,0,5);
  for(let j=0;j<3;j++){
   const x=-431+j*202,r=154+j*34;
   cyl([x,0,z],r*.59,81,2,X,28,31,5);
   for(const s of both)cyl([x+42*s,0,z],r*.49,18,3,X,24,40,3);
   around(17+j*3,(a,k)=>place([x,0,z],X,a,()=>{
    // Twisted, tapered blades are seated into the common shaft wheel.
    const at=(h,w,l)=>[[-w,-6],[.42*w,-8],[w,-2],[.3*w,6],[-w,5]].map(([u,v])=>[u,u*l+v,h]);
    const rows=[at(r*.54,42,.23),at(r*.8,37,.51),at(r,31,.76)];
    for(let h=1;h<3;h++){
     const P=rows[h-1],Q=rows[h];
     for(let u=0;u<P.length;u++){
      const v=(u+1)%P.length,c=u===2?4:k===0?7:j===1?19:3;
      face([P[u],P[v],Q[v]],c);face([P[u],Q[v],Q[u]],c)
     }
    }
    face(rows[2],4,Z)
   }),j*.18)
  }
  cyl([-728,0,z],69,41,1,X,20,0,4);
  around(6,a=>cyl([-751,50*cos(a),z+50*sin(a)],9,12,3,X,6));
  cyl([230,0,z],85,86,3,X,22,0,5);
  for(const d of both)cyl([230+d*27,0,z],96,21,2,X,26,64,2);
  around(8,a=>place([230,0,z],X,a,()=>box(0,0,83,38,14,12,6,3)))
 },t=>[O,X,shaft(t)],fixed);
 // An open rib guard covers the cutaway without obstructing the shaft.
 for(const h of [-107,107])beam([-552,-211,z+h],[-13,-317,z+h],24,22,2,4);
 for(let i=0;i<10;i++){
  const x=-542+i*58,y=-216-i*11.35;
  box(x,y,z,9,11,218,3,2)
 }
 for(const s of both){
  box(-13,-272,z+107*s,38,99,32,6,5);
  box(-554,-195,z+107*s,31,48,31,6,4)
 }
 // Copper coils run into the alternator frame at the driven end.
 const x=513;
 box(x,0,397,446,381,178,2,20);
 cyl([x,0,z],204,453,1,X,28,0,8);
 for(let i=-4;i<=4;i++)cyl([x+41*i,0,z],226,28,10,X,26,196,4);
 for(const d of both){
  cyl([x+d*205,0,z],253,72,2,X,28,0,10);
  cyl([x+d*204,0,z],259,37,6,X,26,237,4);
  for(const s of both){
   box(x+d*201,148*s,382,105,99,132,2,9);
   box(x+d*192,s*187,357,96,72,30,3,4);
   screw(x+d*181,s*195,375)
  }
 }
 around(9,a=>place([x,0,z],X,a,()=>{
  box(0,0,231,407,34,31,2,5);
  box(0,0,248,333,17,9,3,2)
 }),.22);
 cyl([x+251,0,z],191,29,3,X,28,0,4);
 cyl([x+268,0,z],153,17,1,X,28,0,4);
 around(12,a=>screw(x+267,172*cos(a),z+172*sin(a),X));
 work('Alternator fan',[x+277,0,z],()=>{
  cyl([x+285,0,z],43,34,2,X,18,0,5);
  around(9,a=>place([x+284,0,z],X,a,()=>box(0,0,80,12,39,105,3,3,.49)))
 },t=>[O,X,shaft(t)],fixed);
 for(const r of [47,91,141])ring([x+314,0,z],X,r,4,1,38);
 for(const a of [0,PI/3,2*PI/3])place([x+315,0,z],X,a,()=>box(0,0,0,9,290,9,1,2));
 for(const a of [0,PI])cyl([x+291,138*cos(a),z],9,47,2,X,8);
 box(x,-225,z,231,89,141,2,15);
 serviceDoor(x,-273,z,185,74,43);
 for(const d of both)line([[x+d*58,-230,542],[x+d*58,-230,454],[x+d*58,334,454],[x+d*58,334,195]],11,1);
 // The upper admission chest splits into the three pressure stages.
 line([[-773,-138,193],[-773,-138,947],[-432,-138,947],[-432,0,947],[-432,0,772]],24);
 valve(work,'Throttle',-668,-138,875,admission);
 cyl([-236,0,955],49,537,2,X,26,0,6);
 for(let j=0;j<3;j++){
  const u=-437+j*202;
  dim(u,0,897,32,128,3);
  flange([u,0,932],Z,47,6);
  dim(u,0,996,44,34,2);
  work('Admission piston '+j,[u,0,1010],()=>{
   dim(u,0,1014,14,52,4);
   dim(u,0,1040,33,13,6)
  },t=>[[0,0,28*hold(t,.013+.082*j,.119+.082*j,.627+.064*j,.756+.064*j)]],fixed)
 }
 // Hot return shell, coolant line and condensate outlet.
 cyl([10,348,489],111,1095,3,X,24,0,10);
 for(const d of both){
  cyl([10+453*d,348,489],124,47,2,X,24,93,6);
  box(10+453*d,348,316,107,129,238,2,12)
 }
 line([[-774,138,193],[-774,138,487],[-774,348,487],[-519,348,487]],22);
 line([[549,348,489],[765,348,489],[765,0,489],[765,0,192]],24);
 line([[-70,215,656],[-70,348,656],[-70,348,519]],27);
 line([[114,-71,702],[114,-351,702],[114,-351,792]],11,1);
 gauge(work,114,-359,832,65,steam);
 box(114,-351,465,77,38,543,2,8);
 serviceDoor(114,-373,522,108,96,41);
 line([[124,351,473],[124,351,958],[5,351,958],[5,0,958]],16);
}
module.exports=({b,work})=>({Boiler:boiler,SteamTurbine:turbine}[b.id])(work);
