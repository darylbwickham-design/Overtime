'use strict';
const M=require('./mesh.cjs');
const {PI,T,X,Y,Z,O,cos,sin,add,mul,xy,around,extract,place,plate,box,beam,turn,cyl,rod,pipe,ring,bounds}=M;
const names=['DryCrude','HotCrude','Naphtha','Pellet','Gum','Idler','TapBox','Girder'],both=[-1,1];
function model(k){
 const i=names.indexOf(k);
 let m=M.stockFinish(()=>extract(()=>{
  if(i<3){
   const paint=[2,6,5][i];
   turn([0,0,1],Z,[[0,0],[0,18],[3,22],[43,22],[48,19,4],[50,11,4],[50,0]],paint,32);
   for(const z of [2,12,38,45]){cyl([0,0,z],23.1,2.4,z===2?1:3,Z,28,20,.4);ring([0,0,z+1.4],Z,22.1,.48,1)}
   for(const t of both){
    pipe([[t*18,0,46],[t*18,0,59],[t*8,0,59],[t*8,0,49]],1.4,1,2,10);
    cyl([0,t*11,51],5,4,1,Z,12);cyl([0,t*11,54],4.2,2,7,Z,8)
   }
   box(0,-22,26,25,4,21,1,1.2);plate([0,-24.1,26],X,Z,23,18,i===1?41:44);
   around(i+1,(a,j)=>box(0,-24.2,19+j*2,14,1,1,7));
   if(i===1)for(let z=14;z<=34;z+=4)ring([0,0,z],Z,22.5,1.3,4);
   if(i===2)for(const x of both)for(const y of both)box(x*16,y*16,23,2.8,2.8,44,7,.5)
  }else if(k==='Pellet'){
   box(0,0,2,60,46,4,2,1);
   for(let s of both){box(s*28,0,10,4,46,16,1,.7);box(0,s*21,10,54,4,16,3,.6);box(0,s*21,17,59,4,3,6,.4)}
   for(let y=-3;y<=3;y++)for(let x=-4;x<=4;x++){
    const q=(13*x+7*y)*.4;let z=14+2.1*cos(q)+3*cos(y*.55);
    cyl([x*5.5,y*5.3,z],2.68,6,(x+y)%7===0?4:5,[sin(q)*.36,.4*cos(q),1],9,0,.5)
   }
   box(0,-23,10,27,2,8,1,.4);plate([0,-24.1,10],X,Z,25,7,43)
  }else if(k==='Gum'){
   for(let j=0;j<5;j++)box(0,0,3+6*j,53-(j%2)*2,38,5.94,j%2?2:1,2,j*.026);
   for(let s of both){
    box(14*s,0,30,4,39,1.6,7,.2);
    for(let v of both)box(14*s,19.36*v,15,4,1.5,30,7,.22)
   }
   plate([0,0,30.2],X,Y,20,11,38)
  }else if(k==='Idler'){
   for(let j=-1;j<=1;j++){
    cyl([0,14*j,10],6.45,52,3,X,20,0,1);
    for(let s of both){
     cyl([s*24,14*j,10],6.8,2.5,1,X,16);
     cyl([s*28,14*j,10],2.5,12,4,X,12);
     box(s*29,14*j,8,4,12,14,6,1.2);
     cyl([s*32,14*j,10],3.6,2,1,X,6)
    }
   }
   for(let s of both)box(s*29,0,1.3,8,46,2.6,2,.72)
  }else if(k==='TapBox'){
   box(0,0,12,45,36,24,2,3);box(0,0,24,47,38,4,6,.95);box(0,0,26,34,26,1.6,1,.6);
   plate([0,0,27],X,Y,30,23,41);
   for(const s of both)for(const t of both)cyl([20*s,15*t,26],1.8,2,3,Z,6);
   for(let j=-1;j<=1;j++){
    cyl([j*12,-19,12],5.4,5,3,Y,6);cyl([j*12,-23,12],4,6,1,Y,16,2,.4);
    cyl([j*12,-23,12],1.3,4,8,Y,9)
   }
  }else{
   for(let s of both){
    for(let v of both)box(0,s*12,16+v*14,88,4,4,3,.83);
    for(let j=0;j<4;j++)beam([-42+21*j,s*12,16+14*(j%2?1:-1)],[-21+21*j,s*12,16-14*(j%2?1:-1)],3.4,3,2,.4);
    for(let j=-2;j<=2;j++)cyl([j*21,s*14.6,16+(j%2?14:-14)],1.5,1.8,4,Y,6);
    box(43*s,0,16,3,32,32,7,.8);
    for(let t of both)box(0,0,16+14*t,3,23,2,2,.3)
   }
  }
 }));
 const {lo,centre,size}=bounds(m),R=Math.max(...m.v.map(p=>Math.hypot(p[0]-centre[0],p[1]-centre[1])));
 const scale=Math.min((k==='Girder'?100:82)/Math.max(...size),53/R);
 m.v=m.v.map(([x,y,z])=>[(x-centre[0])*scale,(y-centre[1])*scale,(z-lo[2])*scale]);return m
}
module.exports={names,model};
