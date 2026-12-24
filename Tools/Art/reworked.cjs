'use strict';
const M=require('./mesh.cjs'),{PI,T,X,Y,Z,box,beam,rod,cyl,turn,ring,pipe,face,place,unit,cross,sub,around,scaled,sweep}=M;
const {sin,cos,abs}=Math,both=[-1,1],front=[0,-1,0];
const {label,sack}=require('./finish5.cjs');
function arc(p,R,r,c){ring(p,Z,R,r,c,40,7)}
function disc(x,y,z,r,h,c){cyl([x,y,z],r,h,c,Z,24,0,.18)}
function handle(x,z,w,c){pipe([[x-w,0,z],[x-w,0,z+9],[x+w,0,z+9],[x+w,0,z]],1.65,c,3,10)}
function cap(x,z,c,r=5){
 disc(x,0,z,r*.81,4,1);disc(x,0,z+2,r,3.8,c);
 around(16,t=>box(x+r*cos(t),r*sin(t),z+2,.54,.68,3,c,0,t))
}
function ribs(z,r,c,n){for(let i=0;i<n;i++)arc([0,0,z+i*2.1],r,.42,c)}
function tank(r,h,c,end=2){
 turn([0,0,0],Z,[[0,0],[0,r-1],[.8,r],[2,r],[2.6,r-.5],[h-4,r-.5],[h-2,r-1],[h,r-4],[h,0]],c,36);
 arc([0,0,2],r,.72,end);arc([0,0,h-4],r,.75,end)
}
function scale(y,z,h){
 box(0,y,z,4,1,h,0,.3);box(0,y-.6,z,2,.45,h-1,9);
 for(let i=-4;i<=4;i++)box(1,y-.9,z+i*h*.098,i%2?1.6:2.9,.2,.35,12)
}
function gauge(x,y,z,r){
 place([x,y,z],Z,0,()=>{
  cyl([0,0,0],r,4,1,Y,32,0,.4);cyl([0,-2,0],r*.94,.6,12,Y,32);
  ring([0,-2.38,0],Y,.955*r,r*.065,3,36,8);
  for(let i=-10;i<=10;i++){
   const a=i*.237,P=h=>[h*r*sin(a),-2.42,h*r*cos(a)];
   rod(P(i%2?.7:.59),P(.81),r*.024,i>6?15:0,5)
  }
  rod([0,-2.58,0],[r*.41,-2.58,r*.51],r*.043,15);
  cyl([0,-2.77,0],.13*r,.5,0,Y,12)
 })
}
function jug(c,h,accent,code){
 box(0,0,h/2,31,21,h,c,3);box(0,0,2,31.6,21.4,2.5,c,.7);
 handle(5,h-2,7,c);cap(-9,h,accent,4.6);
 for(const x of [-13,13])box(x,-10.3,h*.5,1.6,1.3,h-8,c,.45);
 for(const z of [5,9,h-7])box(15.42,0,z,.92,15,1.6,c,.35);
 if(code)label(code,-2,-10.64,h*.53,2.21);
 place([9,0,h*.5],Z,0,()=>scale(-10.6,0,h*.59))
}
function tray(w,d,h,c){
 box(0,0,1,w,d,2,1,.6);
 for(const s of both){
  box(0,s*(d/2-1),h/2,w,2,h,c,.6);box(s*(w/2-1),0,h/2,2,d-3,h,c,.5);
  box(0,s*d/2,h,w+1,2.4,1.2,2,.35);box(s*w/2,0,h,2.4,d-1,1.2,2,.3)
 }
}
function crate(x,y,z,w,d,h,c){box(x,y,z,w,d,h,c,.52)}
function ribbon(w,d,z,c){
 for(const s of both)box(s*w/2,0,z/2,1.2,d,z,c,.3);
 box(0,0,z,w+1,d,1.2,c,.29)
}
function cloth(w,d,z,c,phase){
 const P=(i,j)=>{const a=2*i/14-1,b=2*j/10-1;
 return [w*a*(1-.06*b*b),d*b,z+1.2*sin(a*5+b+phase)+.68*sin(a*9-b*3)+.5*cos(b*6+a)+.4*sin(b*12)]};
 for(let i=0;i<14;i++)for(let j=0;j<10;j++){
  const A=P(i,j),B=P(i+1,j),C=P(i+1,j+1),D=P(i,j+1);
  face([A,B,C,D],c,Z);
  if(!j||j===9||!i||i===13)for(const [l,r,ok] of [[A,B,!j],[B,C,i===13],[C,D,j===9],[D,A,!i]])
   if(ok)face([l,[l[0],l[1],l[2]-4],[r[0],r[1],r[2]-4],r],c)
 }
}
function scatter(kind){
 let seed=123;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const chip=kind==='chip',seeded=kind==='seed',ball=kind==='poly',salt=kind==='salt';
 if(!chip){
  tray(43,31,seeded?6:11,seeded?18:salt?8:20);
  const height=seeded?5:10;
  box(0,0,height/2,39,27,height,seeded?17:ball?4:salt?5:20);
 }else{
  tray(45,33,9,17);box(0,0,5,41,29,8,17,.4)
 }
 for(let i=0;i<(chip?144:112);i++){
  const a=rnd()*T,r=Math.sqrt((i%56+.5)/56),x=chip?34*(rnd()-.5):18*r*cos(a),y=chip?22*(rnd()-.5):12*r*sin(a),z=(seeded?5:chip?8:11)+(i>=56?2.2:0)+(1-r)*(chip?4:5);
  place([x,y,z],Z,rnd()*PI,()=>place([0,0,0],Y,rnd()-.5,()=>{
   if(chip){const c=[17,18,19,11][i%4],l=2+rnd()*3;
    const w=1.1+rnd()*.46;
    const row=j=>[[-w,0],[w,0],[w,1.2],[-w,1.2]].map(([y,z])=>[l*j,y,z+.8*j*j]);
    const A=row(-1),B=row(0),C=row(1);
    face(A,c,[-1,0,0]);face(C,c,X);
    for(const [a,b] of [[A,B],[B,C]])for(let j=0;j<4;j++){const k=(j+1)%4;face([a[j],a[k],b[k],b[j]],c)}}
   else if(seeded)turn([0,0,0],X,[[-2.9,0],[-1.2,1],[.9,1.13],[2.1,.74],[2.7,0]],i%4?17:19,6);
   else if(ball)turn([0,0,0],X,[[-1.3,0],[-1.3,1],[-1,1.5],[1,1.5],[1.3,1],[1.3,0]],i%6?5:4,7);
   else box(0,0,0,1+rnd()*3,1+rnd()*3,1+rnd()*3,salt?12:i%3?4:20,.32)
  }))
 }
}
function pcb(power){
 box(0,0,1,45,35,2,power?1:8,.45);
 for(let i=0;i<13;i++)box(i*3-18,-16,2.06,2,4,.15,11);
 for(const x of both)for(const y of both)cyl([x*20,y*15,2.12],1.3,.4,11,Z,14,.8);
 if(power){
  for(const x of [-14,0,14]){
   box(x,0,4,10,24,5,0,.75);box(x,0,7,7,29,2,10,.35);
   for(const y of [-10,10]){disc(x,y,9,2.55,2,3);box(x,y,10.1,3.6,.65,.3,1)}
   box(x,0,11,9,11,6,6,1)
  }
  for(const x of [-7,7])box(x,0,8,1.6,32,13,2,.35)
 }else{
  for(let i=-4;i<=4;i++){box(-6+i*1.66,0,2.6,.72,22,.85,4);box(-6,i*1.66,2.6,22,.72,.85,4)}
  box(-6,0,4,16,16,3,0,.52);box(-6,0,5.8,11,11,.6,3);
  for(let i=-2;i<=2;i++){box(10,i*5,3.5,7,3.7,2.5,1);box(10,i*5,4.8,4,3,.3,2);disc(17,i*5,5,1.9,6,2)}
  box(-5,14,4,23,4,4,5);for(let i=0;i<12;i++)box(-15+i*1.8,13.6,6.2,.85,1.6,.5,11)
 }
}
const make={
 AshBinder(){
  sack(19,17,30);for(const x of both)for(const y of both)pipe([[13*x,y*6,23],[14*x,y*6,37],[10*x,y,39],[8*x,0,31]],.89,8,2);
  for(let i=-10;i<11;i+=2)box(i,-3.5,30,.9,.5,.36,5)
 },
 DPDirtyLubricatingOil(){jug(2,23,15,'DL');for(let i=-2;i<=2;i++)box(-9+i,-10.58,19+cos(i),.68,.25,4+sin(i),16)},
 DPProtectiveClothing(){
  for(let i=0;i<3;i++)cloth(19,15,4+3*i,14,i);
  for(const x of both){
   box(10*x,0,11,15,30,5,14,2);box(10*x,-7,13.55,15,4,.32,4);
   box(10*x,4,13.55,4,21,.32,4);box(10*x,-13,13.6,14,1.7,.4,1)
  }
  box(0,0,11,5.5,29,4,1);for(let i=-13;i<13;i++)box(0,i,13.2,1.8,.5,.4,3);
  ring([0,12,14],Z,6,2.1,14);disc(0,12,13,4,2,1);box(0,6,14,1.7,4,.8,4)
 },
 OT_CircuitBoardHighSpeed:()=>pcb(false),
 DPProcessInstrument(){
  cyl([0,0,22],14,9,2,Y,32);
  gauge(0,-4.6,22,15);cyl([0,0,6],4,12,11,Z,6);
  ribs(-4,3.5,11,4);disc(0,0,-1,3.3,8,11)
 },
 OT_Silica(){sack(5,21,39);label('SI',0,-11.9,21,2.55);for(let i=-15;i<=15;i+=1.5)box(i,-3.47,39,.89,.3,.42,8)},
 Mineralpulp(){tray(46,32,8,8);for(let i=0;i<3;i++)cloth(20,13,9+i*2.8,i===2?19:17,i*.44);for(let i=-3;i<=3;i++)box(i*5,-16.9,5,2,.4,4,1)},
 OT_SingularityCell(){
  disc(0,0,18,9,30,13);for(const s of [2,33]){disc(0,0,s,15,4,2);arc([0,0,s],15,.73,11);disc(0,0,s+2,11,1.8,1)}
  around(6,t=>{const x=12*cos(t),y=12*sin(t);cyl([x,y,18],1.25,35,3);disc(x,y,35.65,1.75,1.3,11)})
 },
 Alumina(){sack(4,8,30);for(let i=0;i<10;i++)box(i*3-13.5,-3.55,30,1,.3,.7,5);pipe([[-14,0,31],[-14,0,37],[14,0,37],[14,0,31]],.8,1,2);label('AL',0,-12,14,2.25)},
 DPGearbox(){
  box(0,0,2,46,35,4,2,1);box(0,0,15,36,29,27,20,4);box(0,0,17,39,32,2,2,.5);
  for(let i=-3;i<=3;i++)box(i*4,0,28,1.7,23,4,20,.65);
  for(const x of both)for(const y of both)cyl([x*17,y*13,18.8],1.7,1.8,3,Z,6);
  for(const x of [-8,8]){cyl([x,-15,13],7.7,6,2,Y,24);cyl([x,-20,13],5,5,3,Y,24);cyl([x,-24,13],3.4,7,4,Y,18);box(x,-24,16,1.5,6,1,1)}
  cyl([18,0,10],3,2,11,X,6)
 },
 DPCalciumChloride(){tank(16,31,5,21);disc(0,0,31,17,4,21);arc([0,0,29],16.9,.6,7);label('CL',0,-15.6,15,2.2);box(12,-12,28,4,4,4,7)},
 DPRefineryGas(){
  tank(13,38,15,1);ribs(13,13,5,2);disc(0,0,41,3,8,11);disc(0,0,45,5,1.6,15);
  rod([0,0,42],[0,-9,42],1.45,11);gauge(0,-9,42,4.9);arc([0,0,47],11,1.2,2);for(const s of both)box(10*s,0,42,2,6,11,2,1)
 },
 DPSteelWire(){for(let j=0;j<9;j++)arc([0,0,1+1.85*j],21+.2*sin(j),.975,3);around(3,t=>place([0,0,0],Z,t,()=>place([21,0,0],Z,0,()=>ribbon(5,3,17,1))));pipe([[21,0,16],[23,12,16],[12,23,16]],.96,3)},
 MineralSalt:()=>scatter('mineral'),
 DPMotherLiquor(){tank(13,33,20,3);scale(-12.45,14,21);cap(0,34,1,7);arc([0,0,4],13,.72,5)},
 OT_FluidCanister(){jug(4,31,8);cap(11,31,1,2);pipe([[-12,0,35],[-17,0,34],[-16,-3,24]],.6,0)},
 DPFreightInterlock(){box(0,0,3,42,26,6,1,1);for(const s of both){box(s*13,0,12,6,24,21,7,2);cyl([s*13,0,15],6,7,2,X,20)}cyl([0,0,15],4,46,3,X,24);cyl([21,0,15],6,4,6,X);rod([-19,0,7],[-19,0,23],1,11);pipe([[-19,0,23],[-24,-11,23],[-22,-16,6],[-12,-11,4]],.7,3)},
 DPTreatmentReagent(){tank(11,24,8,8);cap(0,26,14,7);scale(-10.6,13,16);disc(0,0,24,8,3,5)},
 Loom(){
  for(let j=0;j<4;j++)pipe([[-23,-8+j*2,6],[-15,-8+j*2,6],[0,0,6],[15,3*j,7],[23,j*7-8,8]],1.11,[15,21,7,0][j],4);
  rod([-14,-5,6],[0,0,6],3.4,1,16);for(let j=0;j<4;j++){box(24,j*7-8,8,8,5,6,1,.7);box(27,j*7-8,11,4,2,1.4,6);box(28,j*7-8,8,1.5,3,3,11)}
  box(-23,-5,6,10,15,11,2,1);box(-23,-5,12,6,8,2,7)
 },
 DPGreenLiquor(){turn([0,0,0],Z,[[0,0],[0,14],[2,15],[14,11],[20,6],[30,6],[30,0]],23,36);arc([0,0,14],11,.45,5);cap(0,31,5,6);for(let i=0;i<6;i++)box(0,-14.6+i*.8,4+i*2,i%2?4:7,1,.55,5)},
 DPWoodChip:()=>scatter('chip'),
 DPFibreSeedPacket(){
  box(0,0,2,32,43,4,19,1.7);box(0,1,4,31,35,.6,5);box(0,15,4.7,32,7,.9,8);
  rod([-6,-12,4.7],[6,10,4.7],.6,23);
  for(let i=-2;i<=2;i++)place([i*1.6,i*3,4.6],Z,i%2?.25:2.1,()=>turn([3.8,0,0],X,[[-4.5,0],[0,1.65],[4,0]],23,8));
  for(let i=-7;i<=7;i++)box(i*2,-19,4,.68,3,.54,17)
 },
 OT_PolymerResin:()=>scatter('poly'),
 OT_PackagedAlumina:()=>jug(5,33,21,'AL'),
 DPFibreSeed:()=>scatter('seed'),
 DPSeedMeal(){for(let i=0;i<4;i++)place([0,0,0],Z,.08*sin(i*2),()=>cloth(16,12,4+i*3.72,i%2?19:18,.53*i));for(let j=0;j<45;j++)box(15*sin(j*27),10*cos(j*57),16+sin(j),2,1.45,1.25,j%4?18:19,.38,j)},
 DPHazardousResidue(){tank(15,36,7,1);ribs(9,15,1,2);ribs(25,15,1,2);disc(0,0,36,16,2,1);cap(7,37,3,3);box(0,-15,18,12,2,12,1);for(let i=-1;i<=1;i++)beam([i*3-2,-16.1,14],[i*3+2,-16.1,22],1.7,.6,7)},
 DPMiddleOil(){jug(17,29,7,'MO');pipe([[-9,0,33],[-9,0,38],[-13,0,41],[-18,0,41]],1.87,7)},
 DPCoolingBlowdown(){
  tray(40,27,7,2);sweep([[0,11,4],[0,11,19],...Array.from({length:17},(_,i)=>[0,2.5+8.5*cos(i*PI/16),20+8.5*sin(i*PI/16)]),[0,-6,15]],3.45,3,18);
  disc(0,11,17,7,6,8);rod([0,11,17],[13,11,17],1.75,11);ring([14,11,17],X,6,1,15);rod([14,5,17],[14,17,17],.68,15);
  disc(0,-6,15,5.4,2,2);disc(0,-6,10,3,8,9)
 },
 DPSpentRinse(){tank(15,31,8,3);scale(-14.4,14,17);cap(0,31,2);cyl([9,-14,6],3,9,3,Y);box(9,-16,9,8,2,1.5,15)},
 DPClothScrap(){for(let i=0;i<6;i++)place([0,0,i*3.2],Z,.14*sin(i*4),()=>cloth(19,14,4,[8,5,19,20,4,8][i],i));for(const x of both)place([9*x,0,0],Z,PI/2,()=>ribbon(32,2.5,21,17))},
 OT_SpaceElevatorPart_11:()=>pcb(true),
 DPSalt(){
  turn([0,0,0],Z,[[0,0],[0,13],[1,14],[21,17],[22,18],[23,18],[23,15],[20,14],[20,0]],8,36);
  arc([0,0,18],16.65,.67,5);
  for(let i=0;i<100;i++){
   const a=i*2.4,r=13*Math.sqrt(i/100);
   place([r*cos(a),r*sin(a),21+6*(1-r/13)],Z,a,()=>box(0,0,0,3+cos(i),3,3+sin(i),i%4?12:5,.33))
  }
 },
 DPDustSuppressant(){
  tank(11,22,9,5);disc(0,0,24,6,6,1);box(0,0,30,14,9,9,5,2);box(8,0,32,15,8,6,8,1);cyl([16,0,32],3.5,3,6,X);
  beam([6,0,29],[10,0,22],3,2,6,.5);pipe([[-5,0,31],[-15,0,31],[-15,0,15],[-8,0,15]],1.18,5,3.4);scale(-10.6,12,13)
 }
};
module.exports=make;
