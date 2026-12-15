'use strict';
// The detachable carrier runs on the world span. The lift delivers each
// covered tote to the underside of the transfer head before departure.
const M=require('./mesh.cjs');
const {T,X,Y,Z,O,cos,sin,place,around,box,beam,cyl,turn,ring,rod,plate}=M;
const {line,flange,dim,motor}=require('./units4.cjs');
const {stroke,hold}=require('./motion.cjs');
const sides=[-1,1];
module.exports=({b,work})=>{
 const hardware=(label,p,draw,pose)=>work(label,p,draw,pose,{hardware:true});
 for(let s of sides){
  for(let d of sides){
   const x=s*440,y=d*334;
   box(x,y,223,163,164,53,2,6);
   for(let f of sides)for(let g of sides)cyl([x+61*f,y+61*g,254],9,11,4,Z,6);
   beam([x,y,246],[s*162,d*156,1050],73,81,2,7);
   beam([x+35*s,y,246],[s*162+35*s,d*156,1050],17,60,6,4);
   box(x,y,279,117,115,78,6,7);
   for(let h of [310,505,700,895]){
    const k=(h-246)/804;
    box(s*(440-278*k),d*(334-178*k),h,120,112,29,3,5);
    if(h>700)continue;
    const j=k+195/804;
    beam([s*(440-278*k),d*(334-178*k),h],[s*(440-278*j),-d*(334-178*j),h+195],24,22,3,3)
   }
  }
  for(let h of [470,741]){
   const k=(h-246)/804;
   box(0,s*(334-178*k),h,2*(440-278*k),52,58,2,5);
   for(let a of sides)beam([a*(440-278*k),s*(334-178*k),h+8],[a*30,s*(334-178*(k+.30)),h+236],24,26,7,3)
  }
  box(s*140,0,616,25,99,806,1,4);
  box(s*125,0,631,11,66,770,4,1.5);
  line([[s*517,184,210],[s*517,184,296],[s*252,103,932],[s*211,103,1009]],8,1);
  for(let d of sides){
   box(s*201,d*147,446,70,53,198,1,6);
   for(let j=0;j<4;j++)box(s*201,d*175,381+j*40,58,7,13,4,2)
  }
 }
 for(const x of [-577,577]){
  box(x,0,274,237,338,145,2,13);
  box(x,0,359,249,365,27,6,5);
  for(let d of sides)for(let a of sides)cyl([x+d*101,a*157,377],6,9,3,Z,6);
  motor(x,0,373,87,191);
  for(const d of sides)line([[x,85*d,447],[x,139*d,447],[x,139*d,351]],10,4)
 }
 const wheel=[0,0,1105];
 dim(0,0,1002,254,58,1);dim(0,0,1027,264,19,6,236);
 hardware('Bullwheel',wheel,()=>{
  turn(wheel,Z,[[-32,272],[-32,335],[-19,335],[-8,316,3],[8,316],[19,335],[32,335,6],[32,272],[-32,272]],6,64);
  dim(...wheel,95,83,2);
  around(12,t=>place(wheel,Z,t,()=>{
   box(175,0,0,205,29,38,2,4);box(236,0,21,58,24,8,7,2);
   cyl([295,0,36],9,13,3,Z,6);cyl([295,0,-34],8,10,1,Z,6)
  }))
 },t=>[O,Z,T*(4*t-.15*sin(T*4*t)/T)]);
 ring(wheel,Z,320,8,1,64);
 dim(0,0,1174,189,54,2);dim(0,0,1202,204,19,7,146);
 dim(0,0,1233,138,93,3);dim(0,0,1284,161,22,1);
 for(let d of sides){
  box(d*76,0,1356,46,131,136,6,7);
  box(d*100,0,1373,9,74,71,2,5);
  cyl([d*108,0,1373],20,20,3,X,8);
  line([[d*86,0,1316],[d*132,0,1316],[d*132,0,1262]],7,1);
 }
 hardware('Fairlead',[0,0,1373],()=>{
  cyl([0,0,1373],56,95,2,X,32);
  for(let s of sides)cyl([s*44,0,1373],73,12,7,X,32,46,2);
  around(8,a=>box(0,56*cos(a),1373+56*sin(a),62,9,9,4,2))
 },t=>[O,X,-T*9*t]);
 const raise=t=>hold(t,.01,.16,.80,.99)*590;
 hardware('Lift table',[0,0,302],()=>{
  box(0,0,302,224,189,21,3,3);
  for(let s of sides){
   box(0,s*86,318,222,16,18,7,2);
   box(s*111,0,325,16,86,99,2,3);
   for(let z of [297,351])cyl([s*111,0,z],17,114,6,Y,20,0,2)
  }
 },t=>[[0,0,raise(t)]]);
 work('Freight cassette',[0,0,370],()=>{
  box(0,0,363,167,144,98,2,7);box(0,0,419,173,151,17,6,4);
  for(let s of sides){
   box(53*s,0,373,11,151,112,7,2);box(0,s*73,360,74,4,42,3,1);
   plate([0,s*75.4,360],[-s,0,0],Z,64,36,43)
  }
 },t=>[[0,0,raise(t)]]);
};
