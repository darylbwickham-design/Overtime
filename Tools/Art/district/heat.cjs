'use strict';
const R=require('./rig.cjs'),{X,Y,Z,O,T,PI,pair,pose,step,window,hide,H,fl,box,cyl,beam,pipe,rod,ring,turn,around,plate,place,motor,rail,tower,ported,dial,fan,sight,cos,sin}=R;
function chimney(x,y,z,h,r){
 turn([x,y,z],Z,[[0,0],[0,r+13],[35,r+13],[58,r,2],[h-34,r*.81,3],[h-19,r*.91,6],[h,r*.91],[h,r*.6,4],[h-51,r*.6,0],[h-51,0,0]],1,20);
 for(let j=1;j<4;j++)cyl([x,y,z+h*j/4],r+4,17,j===3?6:2,Z,18);
}
function balcony(x,y,z,r,n){
 const disk=(a,h)=>[x+r*cos(a),y+r*sin(a),h];
 cyl([x,y,z],r+12,17,2,Z,n,r-97);
 around(n,a=>{
  const b=a+T/n;rod(disk(a,z),disk(a,z+92),4,4);
  for(const dz of [47,92])rod(disk(a,z+dz),disk(b,z+dz),4,7);
  if(Math.round(a*n/T)%2===0)beam(disk(a,z-11),[x+(r-114)*cos(a),y+(r-114)*sin(a),z-107],13,14,3)
 })
}
function ladle(g,x,y,z,h,r,angle,c){
 const pivot=[x,y,z+h*.52];
 for(const s of pair){
  const a=y+s*(r+59);box(x,a,(pivot[2]+450)/2,118,87,pivot[2]-450,2,9);
  box(x,a,492,184,119,87,3,7);cyl([x,a,pivot[2]],86,107,c,Y,20,0,7);
  cyl([x,a+s*61,pivot[2]],63,22,1,Y,21);
  around(8,t=>cyl([x+49*cos(t),a+s*75,pivot[2]+49*sin(t)],7,9,4,Y,6))
 }
 g.work('Trunnion vessel',pivot,Y,()=>{
  turn([x,y,z],Z,[[0,0],[0,r*.5],[35,r*.8,3],[h*.34,r,c],[h*.7,r],[h-24,r*.78,2],[h,r*.78,4],[h,r*.64,1],[h-37,r*.65,18],[h-37,0,14]],2,26);
  for(const j of [.37,.64])cyl([x,y,z+h*j],r+8,18,1,Z,24);
  cyl(pivot,32,(r+139)*2,3,Y,18);
  box(x,y-r-140,pivot[2]+20,11,8,46,7,2);
  around(10,a=>place([x,y,z+h*.5],Z,a,()=>box(r,0,0,19,12,h*.28,3,2)));
 },u=>pose(O,angle*window(u,.44,.58,.71,.88)));
}
function cast(g,x,y,top,base,w,kind){
 const gap=top-base;
 box(x,y,base-21,w+75,164,38,1,7);
 for(const s of pair){box(x,y+s*51,base+22,w+18,19,54,3,4);box(x+s*(w/2+5),y,base+22,12,91,54,2,2)}
 g.work('Tap stream',[x,y,top],Z,()=>cyl([x,y,top-gap/2],14,gap,14,Z,10),u=>{
  const f=window(u,.53,.59,.69,.75);return f<.01?hide():pose([0,0,-(1-step(u,.69,.75))*0-(gap*(1-f))*(u>.69?1:0)],0,[.78+.2*sin(u*75),1,f])
 });
 g.work('Rising cast pool',[x,y,base],Z,()=>box(x,y,base+20,w-7,82,40,14,4),u=>u<.58||u>=.81?hide():pose(O,0,[1,1,.03+.97*step(u,.58,.76)]));
 g.work('Casting ejector',[x,y,base],Z,()=>{box(x,y,base-2,w-4,81,7,2);cyl([x,y,base-39],16,72,4)},u=>pose([0,0,68*window(u,.81,.88,.92,.98)]));
 g.work('Cooled casting',[x,y,base],Z,()=>box(x,y,base+21,w-7,82,40,kind,4),u=>u<.81||u>.988?hide():pose([172*step(u,.906,.99),0,68*step(u,.81,.88)]));
 for(let q=1;q<=4;q++)cyl([x+w/2+q*32,y,base+53],14,95,3,Y,10)
}
function charge(g,x,y,z,h){
 const end=Math.min(h-80,z+1990),run=end-z;
 for(const s of pair){
  box(x,y+s*87,z+run/2,32,31,run+147,2,4);rod([x+17,y+s*87,z-32],[x+17,y+s*87,end+53],6,4);
  cyl([x,y+s*87,end+67],33,18,6,Y,14);
  beam([x-53,y+s*95,z-28],[x,y+s*86,z+run*.45],21,24,3)
 }
 box(x,y,end+99,73,226,31,2,4);
 z+=run/2;g.work('Ore skip',[x,y,z],Y,()=>{
  box(x,y,z,148,139,18,1,3);
  for(const s of pair){box(x,y+s*64,z+38,151,13,86,6,4);box(x+s*67,y,z+31,12,122,63,3)}
  plate([x,y-71,z+39],X,Z,128,26,32)
 },u=>pose([0,0,run*(window(u,.03,.29,.43,.75)-.5)],1.19*window(u,.28,.34,.38,.45)));
 g.work('Graded charge',[x,y,z],Y,()=>around(8,(a,j)=>cyl([x+40*cos(a),y+37*sin(a),z+42+j%3*9],21,43,j%2?18:2,Z,6)),u=>u>.4?hide():pose([133*step(u,.29,.394),0,run*(step(u,.03,.29)-.5)-90*step(u,.35,.406)],1.18*step(u,.28,.34)))
}
function furnace(g,x,r,c,stacks,tilt=0){
 const roof=g.b.h-70,h=tilt?Math.min(465,roof-569):roof-567;
 box(x,0,453,r*2+189,r*2+174,49,2,10);
 if(tilt)ladle(g,x,0,539,h,r,tilt,c);
 else{
  tower(x,0,467,h,r,c,Math.max(3,Math.ceil(h/350)));
  for(const t of pair)for(const s of pair){
   const a=x+s*(r+31),b=t*r*.74;
   beam([a,b,442],[a,b,466+h*.87],30,38,2,4);
   box(a,b,497,71,66,104,3,7);beam([a,b,500],[x+s*.65*r,b,660],24,27,4);
  }
  if(h>700){
   for(const side of pair){
    const u=x+side*(r+26);
    for(let j=0;j<4;j++){
     let low=541+j*h*.189;
     beam([u,-r*.72,low],[u,r*.72,low+h*.18],24,21,3,2);
     beam([u,r*.72,low],[u,-r*.72,low+h*.18],24,21,2,2)
    }
    pipe([[u,0,482],[u,0,390+h],[x,0,390+h]],24,4)
   }
   for(let f of [.32,.72,.84]){const at=467+h*f;cyl([x,0,at],r+9,39,6,Z,26);for(let t of pair)cyl([x,0,at+25*t],r+12,10,1,Z,26)}
   for(let j=0;j<9;j++){let i=1084+j*87;if(i>h+155)break;box(x+48,-r-12,i,66,28,80,2,4);plate([x+48,-r-27,i],X,Z,51,64,42)}
   box(x-238,0,458+h,219,182,94,2,9);
  }
  if(h>700)balcony(x,0,526+h*.52,r+100,16);
  cyl([x,0,467+h],r*.38,95,2,Z,18,0,6);
  if(h>900)balcony(x,0,396+h,r+62,12)
 }
 for(let j=0;j<stacks;j++){
  const a=174+j*109,top=roof-j*78;box(a,293,407,121,132,75,2,6);if(h>700)for(let z of [990,1391,roof-271])beam([a,293,z],[x,128,z],28,29,2,3);
  chimney(a,293,433,top-433,46);
  pipe([[x,r*.4,641+j*48],[x,293,641+j*48],[a,293,641+j*48]],26,3)
 }
 if(tilt&&roof>1300){
  box(x,295,roof/2+223,97,116,roof-446,2,8);box(x,151,roof-54,114,410,82,6,6);
  g.work('Retractable lance',[x,0,roof-85],Z,()=>{
   cyl([x,0,(roof+1080)/2-85],23,roof-1080,4);cyl([x,0,roof-121],37,69,2);
  },u=>pose([0,0,-177*window(u,.02,.16,.28,.44)]))
 }
 if(!tilt)charge(g,-417,-31,505,467+h);
 const tx=x+r+82,ty=-173;
 box(tx,ty,467,235,173,78,2,6);
 pipe([[x+33,-r*.53,743],[tx,ty,743],[tx,ty,695]],23,1);
 H.collar([tx,ty,694],Z,34,12,6,3);cast(g,tx,ty,685,508,126,c===10?10:3);
 if(!tilt){
  for(const j of [0,1,2])pipe([[x-68,-r*.64,577+j*36],[x-68,-r-32,577+j*36],[x+42,-r-32,577+j*36],[x+42,-r*.64,577+j*36]],9,j===1?10:4);
  dial(x,-r-39,764)
 }
}
function boiler(g,kind){
 const {h}=g.b,Ht=h-550;
 box(-71,0,446,752,604,51,2,8);
 box(-71,0,470+Ht*.42,557,483,Ht*.84,1,19);
 for(const s of pair)box(-71+s*269,0,465+Ht*.45,43,544,Ht*.9,3,5);
 for(let j=0;j<kind+5;j++){
  let x=-295+j*(438/(kind+4));
  pipe([[x,-208,589],[x,-288,635],[x,-288,388+Ht*.86],[x,0,421+Ht*.88]],15,4);
  for(const f of [.25,.65])cyl([x,-288,618+(Ht*.86-240)*f],21,26,2)
 }
 const top=446+Ht*.88;
 cyl([-72,0,top],116,701,4,X,24,0,16);
 for(let j of [-386,-237,92,241])H.collar([j,0,top],X,126,17,10,2);
 for(const s of pair)pipe([[s*180-72,0,top+72],[s*180-72,0,top+169],[307,0,top+169],[307,0,596]],18,s===1?10:4);
 chimney(344,223,420,h-441,77);
 box(337,0,495,182,183,166,2,12);dial(323,-96,517);
 for(let i=0;i<kind;i++){
  const x=-80+159*(i-(kind-1)/2);
  box(x,-247,553,145,83,137,3,9);
  cyl([x,-295,552],55,19,1,Y,18);
  g.work('Firebox '+i,[x,-307,552],Y,()=>cyl([x,-307,552],39,7,14,Y,16),u=>pose(O,0,[.67+.13*sin(60*u+i)+.17*window(u,.04,.29,.65,.95),1,.84+.14*sin(74*u)]))
 }
 sight(g,205,-275,648,248,18,9);
 if(kind>1)balcony(-66,0,top-243,399,16);
}
module.exports={
 SmeltingFurnace:g=>furnace(g,-91,194,2,1),
 AlloyFurnace:g=>{furnace(g,-33,164,6,1,.76);ported(-369,239,437,83,299,3);motor(-290,-165,533,62,192)},
 BlastFurnace:g=>{furnace(g,-51,223,2,3);for(const z of [975,1238])ring([-51,0,z],Z,233,25,3);for(let j=0;j<6;j++){const t=-2.8+j*.49;pipe([[-51+232*cos(t),232*sin(t),968],[-51+267*cos(t),267*sin(t),834],[-51+169*cos(t),169*sin(t),772]],17,4)}},
 SteelConverter:g=>{furnace(g,-51,194,3,1,.99);tower(-376,232,441,791,99,8);sight(g,-376,114,547,333,21,8)},
 MatteSmelter:g=>{furnace(g,-81,187,10,2);ported(368,39,433,87,562,2);pipe([[368,39,1017],[368,39,1210],[174,39,1210],[174,293,1210]],24,3)},
 CopperConverter:g=>{furnace(g,-41,170,10,2,.88);cyl([-345,199,641],106,374,8,Y,20,0,13);box(-345,199,480,176,361,120,2,9);motor(-343,-125,520,51,187)},
 BoilerHouse:g=>boiler(g,1),WaterTubeBoiler:g=>boiler(g,3),RecoveryBoiler:g=>{boiler(g,2);tower(-407,273,438,993,105,8);pipe([[-407,273,1428],[-407,273,1630],[-194,273,1630],[-194,0,1630]],23,3)},
 GlassFurnace:g=>{
  box(-30,0,489,831,588,97,1,8);
  for(let j=0;j<5;j++)box(-89+j%2*8,0,571+j*58,652,469,55,j===2?17:18,5);
  for(const s of pair)for(let n=-2;n<=2;n++)box(-89+149*n,235*s,710,34,47,429,2,3);
  box(-89,0,877,697,542,69,2,14);
  for(const x of [-338,-106,123])chimney(x,155,896,281,58);
  box(-92,-244,718,476,39,97,1,6);
  for(const x of [-233,-89,55]){cyl([x,-272,719],37,23,14,Y,18);H.collar([x,-286,719],Y,49,12,8,3)}
  box(331,0,620,169,194,273,2,12);pipe([[219,0,738],[332,0,738],[332,0,429]],43,3);
  sight(g,333,-112,501,233,28,14);charge(g,-431,-12,492,963)
 },
 CokeOvenBattery:g=>{
  box(0,0,454,923,607,68,2,9);
  for(let q=0;q<5;q++){
   const x=(q-2)*168;box(x,0,710,164,537,449,18,5);box(x,-265,712,151,34,412,2,5);
   box(x,-284,627,122,8,191,14);box(x,0,941,163,551,32,3,4);
   g.work('Oven door '+q,[x,-301,630],Z,()=>{
    box(x,-301,630,126,23,214,1,6);H.serviceDoor(x,-319,630,113,175,42)
   },u=>pose([0,0,207*window(u,q*.15+.03,q*.15+.12,q*.15+.21,q*.15+.3)]));
   pipe([[x,0,935],[x,0,1177],[x,221,1177]],23,3)
  }
  cyl([0,221,1177],54,893,2,X,21);chimney(401,221,449,919,48)
 },
 _utils:{chimney,cast,charge,balcony}
};
