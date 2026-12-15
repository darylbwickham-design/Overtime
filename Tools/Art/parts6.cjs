'use strict';
// All dimensions are local to the item. model() fits the closed mesh to the
// same belt curvature and port gauges as the earlier district stock.
const M=require('./mesh.cjs');
const {O,X,Y,Z,PI,T,cos,sin,xy,add,mul,around,place,box,beam,cyl,turn,ring,rod,plate,pipe}=M;
const signs=[-1,1];
const disk=(x,y,z,r,h,c=3,hole=0,seg=24,b=.42)=>cyl([x,y,z],r,h,c,Z,seg,hole,Math.min(b,h*.22));
const hex=(x,y,z,r=1.3,c=2,axis=Z)=>cyl([x,y,z],r,r*.91,c,axis,6,0,.14);
function fasteners(p,n,r,count=8,rad=1.3,col=2){
 const [x,y]=M.frame(n);
 around(count,t=>hex(...add(p,add(mul(x,r*cos(t)),mul(y,r*sin(t)))),rad,col,n),PI/count)
}
function badge(x,y,z,w,h,swatch=38,frame=1){
 box(x,y,z,w+2,1.4,h+2,frame,.28);
 plate([x,y-.74,z],X,Z,w,h,swatch)
}
function vent(x,y,z,w,h,n){
 box(x,y,z,w+2,1.52,h+2,1,.48);
 for(let i=0;i<n;i++)box(x,y-1.2,z+h*((i+.5)/n-.5),w,1.5,h*.45/n,3,.2)
}
function cap(x,y,z,r,ink=2){
 disk(x,y,z,r*1.17,1.8,1);
 disk(x,y,z+1.6,r,3,ink,0,12);
 disk(x,y,z+3.3,r*.74,.65,3,0,12);
 box(x,y,z+3.59,r*.96,r*.24,.2,1)
}
function rails(w,d,ink=2){
 for(const y of signs){
  box(0,y*(d/2-5),2,w,8,4,1,.7);
  box(0,y*(d/2-5),4,w+1,9,2,ink,.4);
  for(let s of signs)hex(s*(w/2-4),y*(d/2-5),5.27,1.4,4)
 }
 for(let s of signs)box(w*.31*s,0,5,7,d-2,5,ink,.7)
}
function hand(x,y,z,w,h,c=2){
 for(let d of signs){
  box(x+d*w*.5,y,z+h*.47,2.7,4.3,h,2,.5);
  box(x+d*w*.5,y,z,4.5,6,2,3,.47)
 }
 box(x,y,z+h-1.2,w+2.66,4.3,3.2,c,.82)
}
// Ceramics and heat treatment. The pressed blocks retain their drying
// grooves until firing. The saggar is the same vessel in three states.
function clay(){
 // Fresh extrudate with cut folds, a steel drain board and a wet top.
 box(0,0,1.3,63,46,2.6,2,.93);
 for(let d of signs)box(0,d*21.2,2.8,61,3.7,2.7,3,.6);
 for(let j=0;j<3;j++){
  const z=7.6+j*9.5;
  box((j%2-.5)*1.3,-.42*j,z,57-j*1.37,39-j,10.55,17,3.3,.018*(j-1));
  for(let d of signs){
   box(-1.2,d*(18.34-.46*j)-.42*j,z+.13,48-j*1.7,2.52,5.1,19,1.11);
   for(let i=0;i<4;i++)box(-15+i*10.1-j*1.4,d*(19.17-.46*j)-.42*j,z-.14,5.1,.9,1.5,17,.31)
  }
 }
 for(let k=-2;k<=2;k++)box(k*.4,k*5.6,31.4,42-1.88*Math.abs(k),3.8,1.8,k%2?19:17,.62,.055)
}
function brick(fired){
 const shell=fired?19:17,core=fired?27:19;
 for(let j=0;j<2;j++)for(let d of signs){
  const x=j?-1.6:1.6,y=d*10.64,z=6.5+12.93*j;
  box(x,y,z,58,20.83,13,shell,fired?.93:1.65);
  for(let s of signs){
   box(x+28.72*s,y,z,1.08,14,7.5,fired?19:16,.51);
   for(let i=-1;i<=1;i++){
    if(fired)box(x+29.31*s,y+3.4*i,z,.49,1.93,4.25,17,.18);
    else cyl([x+29.31*s,y+4*i,z],1.6,.47,0,X,10)
   }
  }
  for(let k of [-1,1]){
   box(x+k*12.3,y,z+6.46,16,10.54,.8,fired?17:16,.3);
   box(x+k*12.3,y,z+6.88,12.7,7.79,.27,shell)
  }
 }
 if(fired){
  for(let d of signs){
   box(d*19,0,26.96,5.6,43,1.24,6,.25);
   for(let s of signs)box(d*19,s*21.74,13.8,5.6,1.74,27.6,6,.55);
   box(19*d,-22.9,13.4,6,.9,7.4,2,.3)
  }
 }else{
  for(let d of signs)box(d*17,0,-1.73,7,45,3.7,19,.52)
 }
}
function firing(stage){
 const hot=stage===1,spent=stage===2,shell=spent?17:19;
 turn(O,Z,[[0,0],[0,22],[2,26],[5,26],[6,24],[25,28],[28,29],[31,29],[32,28],[32,24],[30,23],[7,20],[6,18],[6,0]],shell,20,false);
 for(let z of [5,27])disk(0,0,z,z<10?26.4:29,2.4,spent?16:17,z<10?22:25,20);
 around(8,(a,i)=>place(O,Z,a,()=>{
  beam([24.5,0,4],[28,0,29],4.1,3.4,shell,.64);
  if(i%4===0){
   box(28.4,0,20,6.2,17,7,spent?16:17,.9);
   box(32,0,20,1.3,10,2.38,1,.3)
  }
 }));
 if(hot){
  disk(0,0,32.1,28.3,2.1,14);
  turn(O,Z,[[32.8,0],[32.8,29],[36,29],[39,24,19],[40,10],[42,9],[42,0]],17,20,false);
  for(let y of [-9,9]){
   box(0,y,39,52,4.6,3.06,2,.65);
   for(let d of signs){
    box(d*26.1,y,31.1,4.2,4.6,18.5,2,.6);
    hex(d*23,y,40.73,1.28,4)
   }
  }
  hand(0,0,41.25,13,7,1)
 }else{
  disk(0,0,6.31,19.8,1.02,spent?16:17);
  if(spent){
   turn(O,Z,[[6,0],[6,18],[21,20],[25,17],[25,0]],16,16);
   around(11,(a,i)=>{
    const x=cos(a)*12.6,y=sin(a)*12.6;
    box(x,y,24.45,6,6.1,4.4+i%3,16,.77,a);
    box(x,y,27+i%3*.5,4.1,3.3,1.2,i%4?2:29,.3,a)
   });
   disk(0,0,24.37,8.4,4.4,16,0,8);
   around(5,t=>box(8*cos(t),8*sin(t),26.8,5,4,2.6,1,.5,t))
  }else{
   disk(0,0,7.4,13.9,1.65,19,10);
   around(6,t=>disk(8*cos(t),8*sin(t),7.33,1.8,1.1,16,0,10))
  }
 }
}
function pins(){
 rails(56,44,2);
 for(let y of [-13,0,13]){
  turn([0,y,13.6],X,[[-29,0],[-29,6.6],[-27,7.5],[-24,7.5],[-23,6],[13,6,3],[14,5.75,4],[18,5.75],[18,4,1],[20,4],[20,5.75],[25,5.75,3],[27,4,4],[27,0]],2,20);
  for(let u of [-21,11])cyl([u,y,13.6],6.13,1.61,4,X,20,4,.25);
  for(let u of [-29.31,27.1])cyl([u,y,13.6],2.95,.81,1,X,6);
  cyl([23,y,19.24],1.05,.58,1,Z,10);
  for(let d of signs)box(d*17,y,9,5.8,11,4,2,.72)
 }
 for(let d of signs){
  const x=d*17;
  box(x,0,21.86,5.6,42,3.6,6,.43);
  for(let s of signs){
   box(x,s*21,14,5.6,2.4,19,6,.46);
   hex(x,s*20,23.71,1.42,1)
  }
 }
}
function chain(){
 // The shared pins pierce interleaved leaf plates. Every joint has a
 // washer and a retained end. The free ends turn back along the belt.
 const p=[[-31,-17],[-14,-17],[3,-17],[20,-17],[31,-4],[20,9],[3,9],[-14,9],[-31,9]];
 for(let i=1;i<p.length;i++){
  const [x,y]=p[i-1],[u,v]=p[i],a=Math.atan2(v-y,u-x),l=Math.hypot(u-x,v-y);
  place([x,y,0],Z,a,()=>{
   for(let j=0;j<3;j++){
    const z=2+(i%2)*3.66+j*7.32;
    box(l/2,0,z,l,9.6,3.34,j===1?2:3,.56);
    for(let xx of [0,l])disk(xx,0,z,6.37,3.43,j===1?2:3,2.6,12)
   }
  })
 }
 for(const [x,y] of p){
  disk(x,y,10.51,2.84,22.09,1,0,12);
  for(const z of [.15,21.74])disk(x,y,z,4.2,1.61,4,1.7,12);
  hex(x,y,22.2,2.24,2)
 }
}
// Exchange media, water treatment, ceramic dielectric.
function bed(used){
 const colour=used?29:8,body=used?17:5;
 disk(0,0,2.7,25,5.4,2);
 disk(0,0,21,22.4,35,body,17);
 for(let z of [5,35])disk(0,0,z,25,4,colour,18);
 disk(0,0,38.5,23,3,4,17);
 around(10,(a,i)=>place(O,Z,a,()=>{
  box(22.6,0,20,2.8,4.8,26,3,.62);
  hex(20.5,0,40.2,1.46,2);
  if(i%2)for(let j=0;j<4;j++)box(22,5.8,11+5.6*j,1.08,4.6,2,used?16:8,.3)
 }));
 disk(0,0,29,17.4,12,used?17:19);
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
  const x=i*4.59+(j%2)*2.26,y=j*4.07;if(Math.hypot(x,y)>15.68)continue;
  const n=(i*133+j*31+1000)%7,c=used?[16,17,29][n%3]:[19,11,5][n%3];
  cyl([x,y,35.68+n*.21],2.46,4+n*.27,c,Z,7,0,1.15)
 }
 badge(0,-23,20,15,10,used?43:38)
}
function water(brine){
 const t=brine?22:21;
 turn(O,Z,[[0,0],[0,18],[3,21],[40,21],[48,17],[52,11],[53,7],[53,0]],t,32);
 for(let h of [4,39])disk(0,0,h,22.26,4.45,3,19);
 around(brine?8:4,t=>place(O,Z,t+PI/4,()=>{
  box(21.36,0,21,2.28,5.2,35,brine?2:5,.7);
  for(let z of [9,34])hex(22.95,0,z,1,4,X)
 }));
 disk(0,0,53,8.2,5.5,2);
 cap(0,0,55,6,brine?6:8);
 for(let d of signs){
  beam([d*18.7,0,45],[d*13,0,63],2.86,5,2,.4);
  box(0,d*20.9,21,9.8,3,27,1,.57);
  box(-.3,d*22.4,21,5.7,1.86,23,brine?29:31,.3);
  for(let j=0;j<6;j++)box(-2,d*23.44,12+j*3.65,j%2?3.2:5.6,.51,.6,5)
 }
 box(0,0,63,28,5.22,3.3,brine?6:5,.72);
 if(brine){
  disk(0,0,14,21.84,3.8,6,19);
  disk(0,0,30,21.84,3.8,6,19)
 }else disk(0,0,23,21.45,18,8,19)
}
function salt(){
 box(0,0,3,56,38,6,2,1);
 for(let j=0;j<3;j++)for(const d of signs){
  const z=10+8.4*j;
  box(-1+j,d*8.92,z,54-j,17.47,8.54,5,1.72);
  for(let i=-3;i<=3;i++){
   let x=i*6.44+.9*cos(j+i),h=2+i%3*.4;
   box(x,d*17,z,4.8,1.62,h,i%3===0?3:4,.56,.09*cos(i));
   if(j===2)box(x,d*8.76,z+4.04,5.4,11.1,1.3,12,.44,.1*sin(i))
  }
 }
 for(let d of signs){
  box(d*16,0,31.86,4,38,1.24,8,.4);
  for(let s of signs)box(d*16,s*18.59,18,4,1.24,28.88,8,.4)
 }
}
function pail(){
 turn(O,Z,[[0,0],[0,18],[3,20],[35,23,5],[37,23],[37,0]],8,28);
 for(let z of [4,30,36])disk(0,0,z,z===4?21.5:24,3.3,3,z===4?18:21);
 disk(0,0,37,23,2,8);disk(0,0,38,20,1.5,5);
 cap(0,11,39,4.5,8);
 badge(0,-21,17,20,12,43,8);
 for(let d of signs){
  cyl([d*23,0,29],4.8,6.4,2,X,12,0,.6);
  hex(26.7*d,0,29,2.2,4,X)
 }
 pipe([[-26,0,29],[-26,0,50],[26,0,50],[26,0,29]],1.2,3,4,10);
 cyl([0,0,50],2.68,25,1,X,16,0,.6)
}
function porcelain(fitted){
 const profile=[[0,6],[0,12],[4,13],[7,11],[10,10]];
 for(let j=0;j<4;j++){
  const z=11+j*9;
  profile.push([z,17],[z+1,18],[z+2.7,18],[z+6,10],[z+8,10])
 }
 profile.push([47,11],[51,11],[52,6],[0,6]);
 turn(O,Z,profile,5,32);
 for(let z of [6,49])disk(0,0,z,12,1.35,20,9);
 if(fitted){
  disk(0,0,1.2,22,5.8,2,6);fasteners([0,0,4.37],Z,18,6,1.84,4);
  disk(0,0,28,5.84,75,10);
  for(let z of [-6,56,61])disk(0,0,z,8.62,4.36,11,4,6);
  for(let j=0;j<4;j++)disk(0,0,64+j*1.5,5.5,1.25,10,0,16)
 }
}
// Capacitor winding, insulation and power electronics.
function roll(foil){
 const c=foil?10:5;
 for(let x of [-19,19]){
  box(x,0,3,9,44,6,2,1);
  for(let d of signs)beam([x,d*17,4],[x,d*20,13],7,6,3,.8)
 }
 const p=[0,0,22];
 cyl(p,19.5,50,c,X,32,8.4,1);
 cyl(p,8.83,56,17,X,20,6,.35);
 for(let d of signs){
  for(let j=0;j<4;j++)cyl([d*25,0,22],10.4+2.56*j,.46,foil?11:4,X,32,10+2.56*j);
  cyl([d*15,0,22],19.9,3.5,foil?2:20,X,28,19.2,.23)
 }
 // Feed end held down against the shipping cradle.
 beam([0,-15,34.6],[0,-36,8.5],47,1.21,c,.18);
 box(0,-39,8.8,47,7,1.05,c,.29);
 for(let d of signs)box(d*19,-29,4,8.96,28,8,2,.74);
 box(0,-39,10,44,3.9,2,foil?6:20,.4)
}
function varnish(){
 box(0,0,23,39,28,46,15,3.7);
 for(let z of [2,44])box(0,0,z,40,29,3,2,.72);
 for(let d of signs){
  for(let i=0;i<3;i++)box(d*19.4,0,12+10*i,1.45,19,4.52,29,.6);
  box(0,d*13.89,22.7,31,1.2,27,5,.27)
 }
 badge(0,-14.68,24,23,14,43);
 box(0,-14.78,13,21,.7,2.8,15,.2);
 cap(-11,0,46.19,6.1,1);
 hand(7,0,45.58,15,10)
}
function wound(complete){
 if(!complete){
  disk(0,0,21.66,19,43.3,10,5);
  for(let i=0;i<7;i++)disk(0,0,43.34,7.7+1.67*i,.5,i%2?11:5,6.84+1.67*i,28,.08);
  for(let z of [5,16,27,38])disk(0,0,z,19.46,3.2,5,18);
  for(let d of signs){
   box(9*d,0,47.2,5.84,1.3,13,11,.29);
   box(9*d,0,52.5,5.84,3.4,1.8,10,.3)
  }
  return
 }
 disk(0,0,25,20,49,20,0,32,1.1);
 for(let z of [2,39,48])disk(0,0,z,21.7,4,2,18);
 disk(0,0,50,20,3.2,4);
 for(let d of signs){
  const x=9*d;
  disk(x,0,54,6.1,5,5);disk(x,0,57,5.7,1.35,2);
  disk(x,0,61,3.54,10,10);disk(x,0,62,5.1,3.7,11,2,6);
  box(x,-8,52.2,4.2,1.3,1,d<0?15:1);
  if(d<0)box(x,-8,52.23,1.3,4.2,1.2,15)
 }
 badge(0,-19.51,23,18,17,39,5)
}
function contactor(){
 box(0,0,3,54,37,6,1,.75);
 box(0,0,14,49,34,18,2,1.3);
 for(let x of [-17,0,17]){
  box(x,0,29,15.6,27,22,5,1.4);
  for(let s of signs){
   box(x,s*16,25,11,13,5.7,10,.74);
   disk(x,s*18,28.7,3.3,2.9,11,0,6);
   box(x,s*18,30.2,4.3,.98,.56,1);
   box(x,s*11,36.8,10,5.9,10,2,.92);
   box(x,s*12,41.7,7,4.7,1.72,3,.36)
  }
  for(let j=-1;j<=1;j++)box(x,j*4.3,39.8,9,1.84,1.15,1,.3)
 }
 for(let d of signs)box(d*8.52,0,24,1.82,44,27,1,.31);
 box(0,-16,13,23,6,13,8,.92);
 box(0,-19.12,13,15,3,6.6,6,.47)
}
function cabinet(drive){
 const h=drive?51:74,w=drive?47:42,d=drive?38:31;
 rails(w+6,d+6);
 box(0,0,h*.5+7,w,d,h,drive?2:3,2);
 const y=-d*.5;
 if(drive){
  for(let s of signs){
   for(let i=0;i<7;i++)box(s*24,14-i*4.6,32,6.8,2.18,41,3,.53);
   box(18*s,y,31,6,5,42,1,.86);
   for(let z of [12,51])hex(18*s,y-2.84,z,1.54,4,Y)
  }
  box(0,y-.4,37,31,5,39,8,1.9);
  badge(0,y-3.1,45,23,13,35);
  vent(0,y-3.2,24,21,9,4);
  disk(7,y-1,33,2,1,3);
  for(let j=0;j<3;j++)cyl([-8+j*7.5,y-3.6,33],2.38,2.7,j?5:6,Y,12);
  disk(0,0,58,15.6,1.5,1);
  around(9,t=>box(7*cos(t),7*sin(t),59,11.8,4.4,1,3,.33,t+.29));
  for(let r of [6,10,14])ring([0,0,59.9],Z,r,.69,2,22);
  disk(0,0,59.51,4.63,2.95,2)
 }else{
  box(0,y,44,39,2.2,69,1,1);
  box(0,y-1,44,36,2.3,66,5,.92);
  for(let z of [18,69])box(-18,y-1.6,z,3.17,4,9,2,.52);
  vent(0,y-2.3,19,29,10,5);
  badge(-3,y-2.4,61,22,13,41);
  badge(-3,y-2.3,36,14,10,43);
  for(let x of [-10,-3,4])cyl([x,y-2.6,49],1.94,2.6,x===-10?15:8,Y,12);
  box(13.9,y-3,42,4.9,4.2,14,1,.7);
  box(13.9,y-5,42,2.9,3.7,10,4,.45);
  for(let x of [-12,0,12])cap(x,0,81,4.1,1);
  for(let s of signs)for(let z of [20,70])for(let j=0;j<4;j++)box(s*21.2,0,z+j*2.5,1.08,17,1.53,2,.25)
 }
}
// Vacuum work and optics. Bolt circles and flanges repeat wherever two
// halves meet. The blank, window and coated mirror share a clear aperture.
function flange(p,n,r,hole,bolts=8){
 cyl(p,r,3.7,3,n,28,hole,.5);
 cyl(add(p,mul(n,.98)),r-1.16,2.14,4,n,28,hole,.2);
 fasteners(add(p,mul(n,2.33)),n,(r+hole)*.5,bolts,Math.min(1.35,(r-hole)*.21),1)
}
function bellows(){
 const profile=[[0,13],[0,17],[4,17]];
 for(let j=0;j<9;j++){
  const z=5+j*5;
  profile.push([z,16],[z+1.45,21],[z+2.6,21,4],[z+4.1,16,2])
 }
 profile.push([50,17],[54,17],[54,13],[0,13]);
 turn(O,Z,profile,3,28);
 for(let d of signs)flange([0,0,27+d*25.56],[0,0,d],24.7,13.18,10);
 around(4,t=>{
  const x=22.55*cos(t),y=22.55*sin(t);
  disk(x,y,27,1.12,58,11,0,10);
  for(let z of [-.9,54.9])hex(x,y,z,1.85,2)
 },PI/4)
}
function pump(){
 rails(77,34,8);
 cyl([12,0,23],15.6,45,2,X,26,0,1.37);
 around(16,t=>box(13,15.7*cos(t),23+15.7*sin(t),34,1.22,1.22,3,.3));
 cyl([32,0,23],16.6,9,8,X,26,0,1.23);
 cyl([36.51,0,23],12.77,1.8,1,X,26);
 for(let j=-3;j<=3;j++)box(37.6,3*j,23,1.47,1.47,Math.sqrt(145-9*j*j)*2,3,.29);
 box(-20,0,22,30,32,34,20,2.8);
 cyl([-26,0,22],17.28,18,20,X,24,0,2);
 flange([-35,0,22],[-1,0,0],15,9,6);
 cyl([-37,0,22],7.32,4.2,2,X,16,0,.57);
 for(let s of signs){
  box(-17,10*s,6,32,6.74,6,2,.92);
  box(19,10*s,8,17,6.82,8,2,1.26)
 }
 disk(-21,0,42,7,12,2,5);
 flange([-21,0,47],Z,11,5,6);
 box(11,-4,39,19,17,10,8,1.7);
 box(11,-4,44,20,18,2.6,3,.72);
 pipe([[3,-4,40],[-4,-4,40],[-4,-13,40],[-4,-13,31]],1.67,1,1.55,10);
 badge(-19,-16.46,23,21,11,38);
 cyl([-8,-16.77,14],3.7,2.84,6,Y,12,0,.42)
}
function viewport(){
 const front=[0,-1,0],p=[0,0,25];
 for(let s of signs){
  box(15*s,0,4,10,16,8,2,1);
  box(15*s,0,1.7,13,24,3.4,3,.74);
  hex(15*s,-9,3.8,1.41,1)
 }
 cyl(p,24,9,2,Y,32,17,1);
 flange([0,-5,25],front,26,18,12);
 cyl([0,4.4,25],26,3.7,3,Y,32,18,.5);
 cyl([0,-3.1,25],18.64,4.8,20,Y,32,0,1.12);
 ring([0,-6.4,25],front,18.71,.88,1,30);
 // Reflection bands sit behind the outer retaining ring.
 for(let i of [0,1])beam([-11+i*4,-5.57,19-i*3],[-1+i*4,-5.57,37-i*3],i?1.36:3.64,.25,31)
}
function trap(){
 turn(O,Z,[[0,0],[0,16],[4,19],[38,19],[48,15],[52,10],[64,10],[64,0]],20,30);
 for(let z of [6,38])disk(0,0,z,20.7,4.56,2,17);
 disk(0,0,52,13,4.62,4);
 disk(0,0,63,11,8,1);
 for(let d of signs){
  const n=[d,0,0];
  cyl([d*17,0,58],5.2,19,3,X,16,3,.42);
  flange([d*26,0,58],n,7.85,3,6);
  box(15*d,0,23,4.74,27,24,5,1.82)
 }
 cap(0,0,67.3,9.5,8);
 pipe([[-17,0,41],[-17,-23,41],[17,-23,41],[17,0,41]],2.2,3,2.5,10);
 badge(0,-18.8,21,18,14,40,8)
}
function bench(){
 rails(76,58);
 for(let x of [-24,25]){
  box(x,0,12,11,44,12,2,1);
  for(let s of signs)beam([x,s*18,9],[x,s*24,29],8.34,7.22,3,.6)
 }
 cyl([0,0,34],25,57,3,X,32,0,3.47);
 for(let d of signs){
  const n=[d,0,0];
  flange([d*28,0,34],n,27,19.4);
  cyl([d*30,0,34],20,4.15,2,X,28,0,1.1);
  cyl([d*32.1,0,34],14.5,2.36,d>0?20:1,X,26,0,.42);
  ring([d*33.1,0,34],n,14.53,1.54,4,24);
  box(d*17,-20,48,4.7,7.42,10.38,2,1.21);
  disk(d*17,0,58,6,8,2,3);flange([d*17,0,63],Z,8,3,6)
 }
 cyl([0,-25,34],13,8,2,Y,22);
 flange([0,-29,34],[0,-1,0],14.5,8,8);
 cyl([0,-31,34],8.17,2,8,Y,24,0,.52);
 ring([0,-31.4,34],Y,8.33,.8,4,24);
 pipe([[-17,-21,52],[-17,-21,60],[17,-21,60],[17,-21,52]],1.39,11,2.2,10)
}
function mirror(finished){
 if(!finished){
  for(let j=0;j<3;j++){
   const z=j*10.6;
   disk(0,0,z+4.89,26.91,9.65,30,0,36,1.7);
   disk(0,0,z+9.74,25.2,1.38,4,0,36,.58);
   if(j<2)disk(0,0,z+10.4,25,1,17,17)
  }
  for(let d of signs){
   box(d*16.8,0,32.21,4,45,1.29,5,.25);
   for(let s of signs)box(d*16.8,s*21.76,16,4,1.48,32.4,5,.22)
  }
 }else{
  disk(0,0,4,29,8,2,0,32,1.4);
  disk(0,0,8,26.72,4.2,30,0,36,1.21);
  disk(0,0,10.34,26.16,1.62,4,0,36,.48);
  ring([0,0,9.92],Z,26.2,.8,8,32);
  around(3,t=>place(O,Z,t,()=>{
   box(27,0,9.6,6.36,12,5.62,1,.9);
   box(25.73,0,12,8.7,11.23,2.85,3,.42);
   for(let d of signs)hex(26.2,3*d,13.81,1.46,11)
  }));
  for(let y of [-8,1,6]){
   const h=y<0?6.7:1.64;
   box(-4,y,11.18,39-Math.abs(y),h,.21,31,.073,.31)
  }
 }
}
function spectrometer(){
 rails(86,40,2);
 box(0,0,12,83,37,11,1,.92);
 box(0,0,17,86,40,3,3,.42);
 for(let s of signs){
  box(0,13*s,21,75,4,6,2,.68);
  for(let x of [-29,-8,24])box(x,13*s,25,10,7,5,4,.7)
 }
 // Input slit, folded optical path and detector with cooling fins.
 box(-18,0,37,37,34,24,8,2.03);
 box(-18,0,49,38,35,3.94,2,.96);
 for(let s of signs)for(let d of signs)hex(-18+s*15,14*d,51.3,1.4,4);
 cyl([-37,0,37],8.5,12,2,X,16,3,.53);
 cyl([-43,0,37],10,3,4,X,18,3,.65);
 cyl([6,0,37],9,15,1,X,20,0,.85);
 for(let x of [2,7,12])cyl([x,0,37],10.5,2.5,x===7?11:3,X,20,7,.32);
 box(24,0,37,21,32,24,20,1.38);
 for(let i=0;i<5;i++)box(18+i*3.35,0,49,1.95,30,6,3,.34);
 cyl([34,0,37],11,8,2,X,24,0,.54);
 cyl([38,0,37],8,4,20,X,20,0,.6);
 ring([40,0,37],X,8.4,.8,4,20);
 badge(-18,-17.41,37,25,14,35);
 vent(23,-16.3,37,12,12,5);
 badge(0,-19,12,24,6,39);
 pipe([[-12,10,38],[-12,23,38],[23,23,38],[23,14,38]],1.88,1,2.22,10)
}
// Coating lab. The observation window in the loaded fixture stays open
// to the stacked substrates. The source underneath shares the geometry
// of the loose graphite cup, scaled to the fixture.
function loaded(){
 rails(72,59,8);
 disk(0,0,8.7,33,7,2);
 disk(0,0,13,32,4.6,3);
 disk(0,0,15.4,30,1.76,1);
 fasteners([0,0,15.7],Z,30,14,1.23,4);
 for(let d of signs){
  const x=d*23;
  box(x,0,39,6,11,48,2,1);
  box(x,-.4,39,3,12,41,11,.66);
  for(let z of [18,61])box(x,0,z,9.6,14,6.7,3,.86)
 }
 // Front-facing sight glass framed by an insulated curved back shroud.
 for(let i=0;i<14;i++){
  const a=(i-2)*PI/9;
  box(25*cos(a),25*sin(a),39.8,4.72,9.36,48,2,.68,a);
  if(i===0||i===13)box(27*cos(a),27*sin(a),39.8,3.7,10.18,47,6,.48,a)
 }
 turn(O,Z,[[60.7,0],[60.7,29],[65,29],[67,26],[73,23,3],[77,17],[80,9],[80,0]],4,32);
 disk(0,0,62,31,3.1,2,24);fasteners([0,0,63.8],Z,29,12,1.25,4);
 cap(0,0,80.3,6.4,8);
 for(let d of signs){
  cyl([d*30,0,46],7.23,12,3,X,16,4,.52);
  flange([d*35,0,46],[d,0,0],9.14,4.3,6);
  disk(d*17,0,45,1.74,33,11,0,12)
 }
 for(let z of [40,46,52]){
  disk(0,0,z,16.46,4.26,30,0,28,.84);
  disk(0,0,z-.9,16.36,1.6,4);
  for(let d of signs)box(d*16.44,0,z-2.24,5.6,4.84,1.3,1,.29)
 }
 place([0,0,16],Z,0,()=>M.scaled(.423,()=>cup(true)));
 badge(0,-30.69,10.8,21,7.3,40)
}
function getter(spent){
 const tint=spent?17:3;
 box(0,0,2.8,63,34,5.6,2,1.19);
 for(let s of signs){
  box(0,s*14,8,65,5.7,10,spent?16:8,.8);
  for(let j=0;j<7;j++){
   box(-24+j*8,s*14,12,3.5,6.5,5.6,3,.52)
  }
  box(s*29,0,8.1,4.2,34,12,2,.66);
  for(let d of signs)hex(s*29,d*14,14.4,1.34,4)
 }
 for(let i=0;i<6;i++){
  const x=-20+i*8;
  cyl([x,0,21],16,4.83,tint,X,24,3.1,.66);
  cyl([x,0,21],13.34,5.19,spent?16:4,X,24,3.13,.27);
  for(let d of signs){
   around(6,(a,j)=>{
    cyl([x+2.61*d,9.3*cos(a),21+9.3*sin(a)],1.92,.41,spent&&j%2?29:1,X,8);
    if(spent&&d>0)box(x+2.71,7*cos(a+.47),21+7*sin(a+.47),.82,3,2.81,j%2?17:2,.31)
   })
  }
  if(spent)ring([x+2.38,0,21],X,12.1,.84,17,18)
 }
 badge(0,-17.08,7.3,18,7,spent?43:38)
}
function cup(charged){
 turn(O,Z,[[0,0],[0,16],[2,18],[7,18],[9,17],[27,22],[28,24],[32,24],[34,22],[34,17],[31,16],[11,12],[9,10],[9,0]],16,28);
 disk(0,0,28,24.4,2.2,1,21);
 disk(0,0,6,18.46,2.15,2,16);
 around(10,t=>beam([18*cos(t),18*sin(t),8],[22*cos(t),22*sin(t),28],2.8,2.3,1,.5));
 if(charged){
  for(let j=0;j<5;j++)ring([0,0,11.2+j*4.35],Z,10.4+j*.62,2.38,4,22,8);
  for(let d of signs){
   const a=[11.8*d,0,30],b=[11.8*d,-8*d,40],c=[5*d,-9*d,44];
   pipe([a,b,c],1.72,4,1.7,10);
   cyl(c,1.79,1.53,3,X,12)
  }
  disk(0,0,18,8,19,3,0,16)
 }
}
function coupon(){
 // The reduced gauge section and wider gripped ends are one continuous
 // coupon. Each end has an indexing mark and a milled witness recess.
 box(0,0,2,67,37,4,2,.88);
 for(let j=-1;j<=1;j++){
  const y=j*11,z=6+j*.25,c=[4,10,3][j+1];
  box(0,y,z,42,6.3,4.8,c,.49);
  for(let d of signs){
   box(23.2*d,y,z,15,9.72,4.9,c,.7);
   for(let h=0;h<3;h++)box(d*(24.8+h*1.99),y,z+2.47,1.02,7.24,.43,2);
   disk(d*20,y,z+2.52,1.89,.38,1,0,12)
  }
  for(let h=-1;h<=1;h++)disk(5.62*h,y,z+2.39,1.09,.31,2,0,10)
 }
 for(let x of [-12.6,12.6]){
  box(x,0,9.04,2.9,37,1.43,8,.33);
  for(let d of signs)box(x,18.2*d,6.5,2.91,1.7,6.5,8,.42)
 }
}
function spectrum(){
 box(0,0,1.95,50,62,3.9,1,1.31);
 box(0,-1.18,4.1,46,57,1.42,3,.52);
 box(0,-1.29,4.86,45,56,1.37,5,.33);
 box(0,25,6,31,8,3,2,.59);
 for(let d of signs){
  hex(12*d,25,7.57,1.36,4);
  for(let j=0;j<9;j++)disk(d*20,-24+5.32*j,5.64,.83,.32,2,0,8)
 }
 box(-7.1,15,5.62,20,3.2,.33,8);
 for(let j=0;j<3;j++)box(11,17-2.18*j,5.67,12,1,.33,1);
 box(0,-4.8,5.62,34.67,.7,.36,1);
 box(-16.8,2.4,5.62,.7,15,.36,1);
 const peaks=[1,2,1,5,3,2,8,14,4,2,1,2,1,5,2,4,9,3,2,1,2,1,4,1];
 for(let i=0;i<peaks.length;i++){
  const h=peaks[i];
  box(-15.4+i*1.36,-4.74+h/2,5.71,1.05,h,.37,h>6?29:20)
 }
 for(let i=0;i<5;i++){
  const w=[28,23,26,18,31][i];
  box(-16+w/2,-10-3.1*i,5.71,w,1.51,.33,2)
 }
 plate([10.5,-15.7,5.96],X,Y,11,8,40)
}
function standard(){
 box(0,0,5.2,49,47,10.4,8,1.7);
 box(0,0,10,47,45,4.32,1,.96);
 disk(0,0,12,20,6,2);
 disk(0,0,15.62,17.83,5.84,4,0,28,1.18);
 disk(0,0,18.55,13.6,.6,3);
 ring([0,0,18.81],Z,13.71,.42,11,28);
 fasteners([0,0,18.92],Z,9.04,6,.91,1);
 disk(0,0,19,5.26,.67,11,0,8);
 for(let d of signs){
  for(let s of signs)hex(d*19.7,s*18.44,12.62,1.75,11);
  box(d*17,-23.74,6,7.26,2.5,9,3,.61);
  box(d*17,-24.9,7,5.2,1.28,3.7,2,.28)
 }
 badge(0,-23.3,6,18,7,39)
}
const draw={
 Clay:clay,Greenware:()=>brick(false),Fireclay:()=>brick(true),Saggar:()=>firing(0),HotCase:()=>firing(1),SpentCase:()=>firing(2),HardenedPin:pins,LeafChain:chain,
 Zeolite:()=>bed(false),WetZeolite:()=>bed(true),SoftWater:()=>water(false),BitterWater:()=>water(true),SaltBlock:salt,Glaze:pail,Porcelain:()=>porcelain(false),Bushing:()=>porcelain(true),
 Foil:()=>roll(true),Varnish:varnish,Dielectric:()=>roll(false),WoundFoil:()=>wound(false),Capacitor:()=>wound(true),Contactor:contactor,Cubicle:()=>cabinet(false),DrivePack:()=>cabinet(true),
 Bellows:bellows,BackingPump:pump,Viewport:viewport,ColdTrap:trap,VacuumBench:bench,MirrorBlank:()=>mirror(false),Mirror:()=>mirror(true),Spectrometer:spectrometer,
 LoadedChamber:loaded,Getter:()=>getter(false),SpentGetter:()=>getter(true),Crucible:()=>cup(false),Charge:()=>cup(true),Sample:coupon,Assay:spectrum,Standard:standard
};
const names=Object.keys(draw);
function model(k){
 const m=M.stockFinish(()=>M.extract(draw[k])),{lo,centre,size}=M.bounds(m);
 const span=({HardenedPin:66,LeafChain:78,Porcelain:59,Bushing:69,Contactor:68,WoundFoil:63,Capacitor:72,Mirror:68,MirrorBlank:71,Spectrometer:98,VacuumBench:98,Cubicle:94,BackingPump:97,DrivePack:89,LoadedChamber:94,Sample:65,Standard:59,Assay:63,Getter:70,SpentGetter:70})[k]||82;
 const radius=m.v.reduce((r,[x,y])=>Math.max(r,Math.hypot(x-centre[0],y-centre[1])),0);
 const scale=Math.min(span/Math.max(...size),53/radius,94/size[2]);
 m.v=m.v.map(([x,y,z])=>[(x-centre[0])*scale,(y-centre[1])*scale,(z-lo[2])*scale]);
 return m
}
module.exports={names,model};
