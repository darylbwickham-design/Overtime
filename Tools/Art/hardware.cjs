'use strict';
const {PI,T,X,Y,Z,O,cos,sin,add,sub,mul,unit,xy,around,place,face,plate,block,box,beam,turn,cyl,rod,sweep,pipe,ring}=require('./mesh.cjs');
const pair=[-1,1],ny=[0,-1,0];
// Extruded, folded sections. The end caps are planar. Positive depth runs out of the machine.
function extrusion(p,right,up,shape,depth,c,cap=c){
 const normal=unit(require('./mesh.cjs').cross(right,up)),anchor=add(p,mul(normal,-depth));
 let a=shape.map(([u,v])=>add(p,add(mul(right,u),mul(up,v)))),b=a.map(v=>add(v,mul(normal,-depth)));
 face(a,cap,normal);face(b,c,mul(normal,-1));
 for(let i=0;i<a.length;i++){let j=(i+1)%a.length;face([a[i],b[i],b[j],a[j]],c)}
}
// Eight-sided apertures remain hollow through all four layers including the lining.
function tunnel(x,z,w,h,r,x1,w1,h1,r1,c){
 const rim=(x,a,b,r)=>[[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]].map(([y,h])=>[x,y,z+h]);
 const f=rim(x,w,h,r),s=rim(x1,w1,h1,r1);
 for(let i=0;i<8;i++){let j=(i+1)%8;face([f[i],f[j],s[j],s[i]],c)}
}
function collar(p,axis,r,t,n=8,mat=3){
 cyl(p,r,t,mat,axis,20,r*.6,3);
 const a=axis[0]?Y:X,b=axis[2]?Y:Z;
 around(n,q=>cyl(add(add(p,mul(axis,t*.5+1)),add(mul(a,r*.81*cos(q)),mul(b,r*.81*sin(q)))),r*.067,6,1,axis,6))
}
function serviceDoor(x,y,z,w,h,paint=41){
 box(x,y,z,w,18,h,1,7);plate([x,y-10,z],X,Z,w-12,h-12,paint);
 for(let t of pair)box(x-w*.476,y-10,z+t*h*.32,10,11,h*.13,3,2);
 box(x+w*.434,y-10,z,10,9,h*.23,1,2);
 box(x+w*.434,y-17,z,5,6,h*.144,4)
 // Folded pull handle and two independent hinge knuckles.
 for(const sign of pair){
  const s=z+sign*h*.32;
  cyl([x-w*.476,y-16,s],3.4,h*.145,2,Z,10);
  cyl([x-w*.476,y-16,s+sign*h*.075],3.9,1.5,3,Z,10);
  cyl([x+w*.434,y-17,z+sign*h*.087],2.45,5,3,Y,6)
 }
}
function guard(x,y,z,a,h,c=6){
 // Pressed cheek with an inset harness channel, double seam and an angled shoulder.
 const profile=(w,h)=>[[-w,-h],[w,-h],[w,h*.45],[w*.52,h],[-w*.66,h],[-w,h*.64]];
 for(let [d,t,k,v] of [[0,48,1,0],[-7,9,c,8],[-11,5,2,15]])extrusion([x,y+d,z],X,Z,profile(a/2-v,h/2-v),t,k);
 plate([x,y-12,z-h*.16],X,Z,a*.64,h*.44,42);
 plate([x,y-12,z+h*.195],X,Z,a*.46,h*.12,43)
}
function port(b,s,i,num,fluid,slot=require('./port-layout.cjs').bank(b,s)[i]){
 const {y,scale}=slot;
 place([s*b.l/2,y,0],Z,s===1?0:PI,()=>require('./mesh.cjs').across(scale,()=>{
  if(fluid){
   box(-174,0,184,125,221,268,2,22);
   // A recessed annular mounting flange matches the 224 cm pipe frame.
   turn([0,0,180],X,[[-62,97],[-62,110],[-59,112,3],[-26,112,2],[-23,109,3],[-23,98,1],[-62,97,1]],2,36);
   box(-76,0,179,31,212,231,1,13);
   turn([0,0,180],X,[[-169,0],[-169,78],[-75,78],[-71,97,3],[-49,98,1],[-40,92,6],[-20,92,2],[-17,83,4],[-8,82,3],[-6,66,4],[-9,62,1],[-113,62,0],[-113,0,0]],2,24);
   for(let j of pair){
    box(-29,j*89,178,46,23,72,1,6);
    for(let k=-1;k<=1;k++)box(-4,j*89,179+18*k,7,11,6,s<0?27:13);
   }
   around(10,t=>{if(Math.abs(sin(t))>.22)cyl([-5,74*cos(t),180+74*sin(t)],5,7,1,X,6)});
   box(-97,0,66,100,124,62,1,8);
   plate([-46,0,71],Y,Z,61,27,43);
   for(let u of pair)box(-67,88*u,283,96,41,57,2,4)
  }else{
   // Return lip, rubber gasket, brushed sill, guide tracks, inset throat.
   // Native frame on CL588266 spans z=76.707..268.061 about a 100 cm belt pin.
   const z=172.384;
   const rings=[[-208,114,119,26],[-64,114,119,26,1],[-58,112,117,24,3],[-54,112,117,24,2],[-51,105,112,24,3],[-27,105,112,24,1],[-26,111,114,24,4],[-12,111,114,24,2],[-5,106,108,21,3],[-5,95.677,100,13,2],[-10,94,100,13,4],[-36,94,100,13,2],[-40,92,100,13,0],[-57,92,100,13,1],[-65,92,100,13,2],[-100,92,100,13,0]];
   for(let t=1;t<rings.length;t++)tunnel(rings[t-1][0],z,...rings[t-1].slice(1,4),...rings[t]);
   box(-111,0,z,29,198,211,0);
   for(let j=0;j<5;j++)cyl([-16-19*j,0,68],6,151,j%2?2:3,Y,8);
   for(let d of pair){
    box(-54,d*73,70,101,9,6,4);
    box(-28,d*101,z,49,24,84,0,5);
    for(let v of [-1,0,1]){
     box(-39,d*91,z+v*23,59,7,12,1);
     box(-4,d*100,z+v*17,6,10,6,s<0?27:13)
    }
    for(let dz of [-67,67])cyl([-4,d*100,z+dz],4,5,1,X,6);
    box(-114,d*111,z,100,9,151,2,4);
    plate([-107,d*116,z],mul(X,-d),Z,76,83,42)
   }
   box(-98,0,296,122,223,23,2,7);
   box(-59,0,306,49,204,10,3,4);
   plate([-33,0,296],Y,Z,120,13,32);
   box(-61,0,47,114,184,26,2,4);
   plate([-3,0,47],Y,Z,152,12,24)
  }
  let top=fluid?321:318;
  box(-174,0,top,172,226,28,1,7);
  if(!fluid)plate([-174,0,top+14.3],X,Y,132,162,42);
  box(-91,0,top,17,184,23,2,4);
  plate([-81,0,top],Y,Z,74,16,32);
  for(let d of pair)box(-81,d*87,top,10,20,10,6)
 }));
 return slot;
}
function bank(b,s,belts,pipes,compact=false){
 const n=belts+pipes;if(!n)return;
 const row=require('./port-layout.cjs').bank(b,s);
 for(const p of row)port(b,s,p.j,n,p.fluid,p);
 const centres=row.map(p=>s*p.y).sort((a,b)=>a-b);
 // The sill, cheeks, and roof run all the way to the side skins. There is no separate port block.
 let half=Math.max(...row.map(p=>Math.abs(p.y)+114*(p.scale||1))),W=b.w/2,wing=compact?Math.max(half+83,W*.32):Math.max(half+38,W*(n===1?.677:.703));
 const depth=b.l*.152,top=pipes?367:326;
 const casting=['Hearth','Melttower','Alloypot','Castingwheel','Kiln'].includes(b.id);
 const single=n===1;
 const sheet=casting?2:n>2?6:1;
 place([s*b.l/2,0,0],Z,s===1?0:PI,()=>{
  box(-depth*.58,0,26,depth*1.13,wing*2-8,34,1,8);
  box(-22,0,22,29,2*wing,29,2,5);
  for(let i=-1;i<=1;i++)plate([-6.8,2*wing*i/3,21],Y,Z,wing*.661,14,24);
  // Continuous lintel, an angled corner return and a hem carrying through into the side covers.
  const h=top+(casting?121:single?65:33),d=depth+33,r=single?70:41;
  const shape=[[-wing,top-12],[wing,top-12],[wing,h-r*.7],[wing-r,h],[-wing+r,h],[-wing,h-r*.7]];
  extrusion([-13,0,0],Y,Z,shape,d,2,1);
  const topTrim=(z,k,w)=>{box(-d*.5-10,0,z,d+1,2*w,18,k,5)};
  topTrim(h-5,2,wing-r);topTrim(h-19,sheet,wing-r+11);
  const dw=wing-half;
  for(let u of pair){
   const y=(wing+half)*.5*u;
   box(-d*.5-12,y,top*.5+8,d,dw,top-42,1,9);
   box(-20,y,top*.5+9,25,dw-10,top-54,2,6);
   if(dw>80){
    const m=dw>223?2:1;
    for(let j=0;j<m;j++){
     const cy=u*(half+dw*(j+.5)/m),a=dw/m-11;
     box(-14,cy,top*.5+11,19,a,top-78,2,4);
     plate([-3.7,cy,top*.5+10],Y,Z,a-9,top-106,j===1?41:42);
     box(-11,cy,top-31,17,a,41,sheet,4);
     for(let j of [-1,1])cyl([-1.7,cy+j*a*.35,top-32],6,3,3,X,6)
    }
   }
   const a=wing-16;
   if(!single){
    const n=Math.floor((wing-r-28)/122);
    for(let i=0;i<n;i++){
     const span=(wing-r-28)/n,cy=u*(i+.5)*span;
     plate([-d*.5-12,cy,h+4.6],X,Y,d-34,span-6,25)
    }
   }else{
    box(-d*.57,u*(wing-84),h+6,d*.84,18,9,1,2);
    for(let x of [-44,-d+34])cyl([x,u*(wing-84),h+13],6,6,3,Z,6);
   }
   box(-d*.5-12,u*a,top*.5,d+8,36,top-88,2,6);
   box(-d*.5-9,u*a,top*.65,d+9,41,top*.59,casting||n>1?6:2,6);
   box(-d*.5-8,u*a,top-24,d+10,41,18,1,5);
   beam([-d/2-8,u*a,top-19],[-d/2-8,u*a,h-r*.7],d+5,43,6,5);
   beam([-d/2-8,u*a,h-r*.7-6],[-d/2-8,u*(wing-r-10),h-7],d+4,35,6,4);
   for(let z of [79,top-52,h-r])cyl([-3.5,u*a,z],6,5,1,X,6);
   if(dw>211)for(let j of [0,1]){
    const cy=u*(half+72+j*82);
    pipe([[-65,cy,h],[-65,cy,h+59],[-d-46,cy,h+59],[-d-46,cy,h-35]],17,3,3);
    for(let x of [-97,-d+19])cyl([x,cy,h+59],21,13,1,X,12)
   }
  }
  box(-12,0,h-13,18,(wing-r)*2,24,sheet,4);
  if(casting||single){
   const ht=h-top-22;
   box(-11,0,top+ht*.5,16,2*(wing-r-5),ht,2,4);
   for(let j of [-1,1])plate([-2.4,(wing-r-12)*.64*j,top+ht*.5],Y,Z,(wing-r-12)*.62,ht-7,42);
   plate([-2,0,top+ht*.5],Y,Z,Math.min(143,(wing-r-10)*.63),Math.min(ht-5,46),43);
  }
  for(let i=1;i<n;i++){
   if(centres[i]-centres[i-1]<275)continue;
   const y=(centres[i]+centres[i-1])/2;
   box(-97,y,top*.5+17,162,47,top-36,2,6);
   box(-16,y,top*.5+27,21,27,top-39,1,5);
   for(let z of [75,top-27])box(-8,y,z,10,24,34,6,3);
   if(i===2){
    for(let z=75;z<top;z+=39)box(-4,y,z,7,63,9,3);
   }
  }
  if(pipes&&belts)for(let i=0;i<belts;i++){
   const y=s*row[i].y;
   box(-107,y,327,187,226,59,2,7);
   plate([-12,y,324],Y,Z,205,44,42)
  }
 })
}
function skid(L,W,sign,side){
 const x=sign*(L-92),y=side*(W-67);
 place([x,y,0],Z,side<0?0:PI,()=>{
  let d=-sign*side;
  box(0,0,16,174,116,32,1,9);
  box(0,0,33,178,121,18,2,4);
  plate([0,-58.5,16],X,Z,155,19,32);
  plate([d*88,0,16],mul(Y,d),Z,94,18,32);
  for(let dx of pair)cyl([dx*64,-32,45],9,9,3,Z,6);
  beam([d*31,-12,42],[-d*33,44,184],81,68,1,6);
  beam([d*31,-44,39],[-d*33,9,177],39,31,2,4);
  box(-d*32,70,168,104,146,37,2,7);
  box(-d*32,69,191,103,135,14,3,4);
  cyl([-d*29,14,201],13,11,1,Z,6)
 })
}
function chassis(b,lift){
 const {l,w}=b,L=l/2,W=w/2;
 box(0,0,53,l-308,w-273,63,1,29);
 box(0,0,83,l-269,w-241,17,2,6);
 for(let d of pair){
  for(let t of pair)skid(L,W,t,d);
  let run=l-249;
  place([0,d*(W-112),0],Z,d<0?0:PI,()=>{
   box(0,15,84,run,135,31,1,9);
   box(0,-47,94,run,18,16,3,4);
   box(0,-41,68,run-20,25,12,2,4);
   const count=Math.ceil(run/217);
   for(let j=0;j<count;j++){
    let x=run*((j+.5)/count-.5);
    plate([x,9,100],X,Y,run/count-7,98,25);
    if(l>=1600&&j%3===1){
     box(x,3,47,67,75,81,1,6);
     beam([x,-18,23],[x,72,120],43,40,3,3);
     box(x,-29,12,99,93,24,2,5);plate([x,-76,12],X,Z,91,14,32)
    }
   }
   if(!lift)return;
   // Clad the transmission rather than leaving a rectangular plinth beneath the process space.
   const span=l*.77,deep=w*.666,front=W-112-deep/2;
   box(0,front+32,103+lift*.5,span,75,lift+25,1,9);
   box(0,front,110+lift,span+6,73,22,2,6);
   box(0,front-40,109+lift,span,12,9,3);
   let bays=Math.ceil(span/251);
   for(let j=0;j<bays;j++){
    const dx=span/bays,x=(j+.5-bays*.5)*dx;
    serviceDoor(x,front-16,101+lift*.5,dx-14,lift-13,j===1||j===bays-2?41:42);
    box(x-dx/2+1,front-15,105+lift*.5,14,38,lift+4,2,4)
   }
   for(let j of [0,1]){
    const y=front-54-j*22;
    pipe([[-span*.42,front,123],[-span*.42,y,123],[span*.42,y,123],[span*.42,front,123]],j?7:9,j?1:3,2.8);
    for(let x of [-.3,-.13,.13,.3])cyl([x*span,y,123],j?10:13,14,2,X,8)
   }
  })
 }
 if(lift){box(0,0,89+lift*.5,l*.77,w*.663,lift+21,1,17);box(0,0,103+lift,l*.776,w*.69,23,2,5)}
 const [,a,c,p,q]=b.ports;
 bank(b,-1,a,p);bank(b,1,c,q)
}

function controls(b,index,move,lift){
 const site=require('./district/siting.cjs')(b);
 const {l,w,h}=b,L=l/2,W=w/2;
 const z=Math.min(355,h-64),terminal=W-70;
 box(0,terminal,196,107,87,202,2,12);
 box(0,terminal,286,123,107,69,6,9);
 box(0,terminal,316,98,91,16,1,4);
 plate([0,terminal+54,283],mul(X,-1),Z,86,54,41);
 for(let j=0;j<4;j++)cyl([0,terminal,z-27+j*15],34-j*2,9,4,Z,14);
 cyl([0,terminal,z+5],17,71,1);
 cyl([0,terminal,z+31],21,12,3);
 pipe([[0,terminal,z-60],[0,W-187,z-60],[0,W-187,111],[0,0,111]],10,1,3.3);
 // The clear sliding indicator tracks the actual paused / idle / productive state.
 const [x,y]=site?.beacon||[-L+(l>800?192:153),-W+87],signal=Math.min(844,h-145,lift?lift+483:397);
 box(x,y,199,67,68,211,1,11);
 box(x,y,284,72,71,43,6,5);
 cyl([x,y,(313+signal)/2],10,signal-273,3,Z,10);
 for(let level of [319,signal-54,signal-23])cyl([x,y,level],17,20,1,Z,12);
 for(let j=0;j<3;j++){
  cyl([x,y,signal+34*j],20,32,[15,7,9][j],Z,14);
  cyl([x,y,signal+34*j+16],22,4,0,Z,14)
 }
 for(let dz of [-20,92])cyl([x,y,signal+dz],25,11,1);
 move('Signal collar',[x,y,signal],Z,0,2,()=>{
  cyl([x,y,signal],25,27,13,Z,16,20);
  for(let dz of [-13,13])cyl([x,y,signal+dz],26,5,2,Z,16,20)
 });
 // Pressure gauge, insulated bus terminals, fascia and hood on the operator side.
 const [cx,cy]=site?.panel||[L-(l>800?253:221),-W+95];
 box(cx,cy,194,204,101,193,1,13);
 box(cx,cy,269,212,122,63,2,8);
 box(cx,cy,301,215,125,16,6,6);
 plate([cx+28,cy-62,269],X,Z,106,34,45+index%19);
 // A 1.8:1 enamel badge faces the operator on the clear left half of the fascia.
 plate([cx-56,cy-62.3,269],X,Z,55.8,31,-41);
 plate([cx,cy,310],X,Y,157,81,42);
 for(let j of pair){
  box(cx+j*94,cy-25,187,22,77,156,2,5);
  box(cx+j*95,cy-64,202,15,9,72,3,3);
  for(let a of [130,261])cyl([cx+j*89,cy-63,a],5,5,0,Y,6);
  pipe([[cx+j*61,cy+32,158],[cx+j*61,cy+109,158],[cx+j*61,cy+109,102]],8,1,3)
 }
 box(cx-43,cy-54,182,76,12,100,2,3);
 plate([cx-43,cy-61,196],X,Z,68,52,38);
 for(let j of [-1,0,1])cyl([cx-43+j*21,cy-64,151],6,10,[15,7,27][j+1],Y,9);
 const p=[cx+41,cy-64,183];
 cyl(add(p,[0,9,0]),42,18,3,Y,22,32,3);
 plate(p,X,Z,76,76,37);
 // Captive bezel retainers and a separate power/feedback loom. The cable
 // colours carry through the rubber boots to the terminal on the plinth.
 around(8,t=>{
  const spot=add(p,[37*cos(t),-1,37*sin(t)]);
  cyl(spot,2.4,2.5,1,Y,6);
 },PI/8);
 for(const side of pair){
  const xx=cx+side*91;
  for(const zz of [135,273]){
   cyl([xx,cy-64,zz],4.6,5,3,Y,12,1.9,.5);
   cyl([xx,cy-67,zz],3.1,3.25,1,Y,6);
  }
  const pin=cx+side*12,yy=cy-61;
  cyl([pin,yy,134],6.2,19,1,Y,12);
  cyl([pin,yy-9,134],5,8,3,Y,8);
  pipe([[pin,yy-9,134],[pin,yy-17,134],[pin,yy-17,114],[pin+side*17,yy-17,114],[pin+side*17,yy+36,114]],2.35,side===1?6:2,3.4);
  for(const z1 of [124,127,130])cyl([pin,yy-17,z1],3.1,1.36,0,Z,9);
 }
 for(const j of [-1,0,1])cyl([cx-43+j*21,cy-66,151],8.3,5.6,3,Y,16,6.3,.6);
 for(const t of [1,-1]){
  const xx=x+t*20;
  cyl([xx,y-35,272],4.4,6,3,Y,6);
  pipe([[xx,y-24,265],[xx,y-42,265],[xx,y-42,163],[xx,y-23,163]],2.72,t<0?3:6,3);
  for(const level of [186,242]){
   box(xx,y-39,level,12,13,6,1,1);
   cyl([xx,y-47,level],2.4,4,3,Y,6)
  }
 }
 move('Load needle',p,Y,0,4,()=>{
  box(p[0],p[1]-3,p[2]+10,3,3,36,15);
  cyl(add(p,[0,-5,0]),6,7,1,Y,10)
 });
 require('./access.cjs').build(b);
}
module.exports={port,bank,chassis,controls,guard,serviceDoor,collar,extrusion};
