'use strict';
const M=require('./mesh.cjs');
const {X,Y,Z,O,T,cos,sin,around,place,box,beam,cyl,turn,ring,rod,plate}=M;
const names=require('../district5.cjs').parts.map(p=>p[0]);
const signs=[-1,1];
function skip(){
 box(0,0,3,72,52,6,1,1);
 for(const d of signs){
  box(d*34,0,17,4,52,26,6,.85);
  box(0,d*24,17,64,4,26,6,.8);
  box(0,d*25,31,74,5,4,2,.7);
  box(d*34.5,0,31,5,45,4,3,.7);
  for(let x of [-29,-13,13,29]){
   box(x,d*26.4,16,3,2,24,7,.45);
   for(let h of [7,26])cyl([x,d*27.65,h],.87,1.04,2,Y,6)
  }
  for(let x of [-23,23])beam([x,d*24,32],[0,d*13,60],3,3,2,.4);
  box(0,d*26,18,20,1,12,1,.38);
  plate([0,d*26.65,18],[-d,0,0],Z,16,8,43);
  for(let y of [-16,16])box(d*36.3,y,17,1.5,6,25,2,.4);
  cyl([0,d*13,60],4,4,6,Y,12,1.7,.4)
 }
 cyl([0,0,60],1.75,33,4,Y,12);
 box(0,0,65,5,7,14,3,.6);
 box(0,0,72,27,9,6,1,1);
 for(const s of signs){
  cyl([10*s,0,73],4.8,7,7,Y,16,0,.6);
  cyl([10*s,0,73],2,11,3,Y,8)
 }
}
function vessel(steam){
 turn([0,0,0],Z,[[0,0],[0,21],[6,25],[56,25],[65,22],[69,12],[69,0]],steam?3:5,32);
 for(let h of [7,53]){
  cyl([0,0,h],27,6,1,Z,32,24,.6);
  ring([0,0,h],Z,26.7,1,steam?7:4,32)
 }
 for(const s of signs){
  rod([s*18,0,59],[s*12,0,76],1.7,2,12);
  box(0,25*s,31,14,4,32,1,.8);box(0,27*s,31,8,2,26,4,.5);
  for(let h=0;h<6;h++)box(0,28.16*s,21+4*h,h%2?3:6,.68,1,steam?7:5)
 }
 rod([-12,0,76],[12,0,76],1.75,2,12);
 cyl([0,0,71],6,8,6,Z,8);cyl([0,0,76],3,4,3,Z,8)
}
function drum(binder){
 box(0,0,3,53,53,6,2,2);
 cyl([0,0,30],25,50,binder?3:1,Z,24,0,1.2);
 for(let h of [6,17,43,55])cyl([0,0,h],26.6,3.1,h===55?6:2,Z,24,23,.6);
 for(let s of signs){
  box(0,s*24.7,30,18,3,17,binder?6:3,.5);
  plate([0,s*26.4,30],[-s,0,0],Z,15,12,43);
  cyl([15*s,0,56],4,3.8,4,Z,8,0,.35)
 }
 cyl([0,0,55],24.8,2,2,Z,24,0,.35);
}
function model(k){
 const draw={
  Steam:()=>vessel(true),Condensate:()=>vessel(false),FlyAsh:()=>drum(false),AshBinder:()=>drum(true),HaulSkip:skip,
  DeckPanel:()=>{
   for(let i=0;i<3;i++){
    for(let d of signs)box(24*d,0,2+i*14,6,50,4,2,.6);
    box(0,0,9+14*i,78,48,10,3,1.4);
    for(let y=-2;y<=2;y++)for(let d of signs)cyl([38.96*d,y*8,9+i*14],2.54,.54,1,X,12)
   }
   for(let d of signs){box(24*d,0,42.6,5,51,1.5,7,.3);for(let s of signs)box(24*d,25*s,22,5,1.4,41,7,.28)}
  },
  Sheave:()=>{
   turn(O,Z,[[0,29],[0,39],[3,40],[8,34,3],[11,34],[16,40],[19,39,6],[19,29],[0,29]],6,40);
   around(8,a=>place(O,Z,a,()=>{box(18,0,9.5,24,5,10,2,1);cyl([32,0,19.5],1.65,1.8,1,Z,6)}));
   cyl([0,0,10],12,20,3,Z,24,6,.7);ring([0,0,20],Z,9,.6,2,24)
  },
  HaulRope:()=>{
   cyl([0,0,19],17,38,2,Z,24,10,.8);
   for(let h of [3,35]){
    cyl([0,0,h],36,5,6,Z,32,12,1);
    around(6,t=>cyl([24*cos(t),24*sin(t),h+2.7],3.2,1.1,2,Z,8))
   }
   for(let i=0;i<7;i++)ring([0,0,7.9+3.74*i],Z,31,1.95,i%3?2:3,40)
  }
 }[k];
 const m=M.stockFinish(()=>M.extract(draw)),{lo,centre,size}=M.bounds(m);
 const R=Math.max(...m.v.map(p=>Math.hypot(p[0]-centre[0],p[1]-centre[1]))),scale=Math.min(90/Math.max(...size),53/R);
 m.v=m.v.map(([x,y,z])=>[(x-centre[0])*scale,(y-centre[1])*scale,(z-lo[2])*scale]);return m
}
function span(){return M.extract(()=>cyl(O,3.6,100,3,Z,12))}
module.exports={names,model,span};
