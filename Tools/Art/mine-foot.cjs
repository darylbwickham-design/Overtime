'use strict';
// The drill carrier sits between independent crawler boxes. The redirection
// cabinet and ladder are on the short side of the two front stabilizers.
const {PI,T,X,Y,Z,cos,sin,around,place,box,plate,beam,turn,cyl,pipe,rod,mul}=require('./mesh.cjs');
const sides=[-1,1],cx=-238;
function track(s){
 const y=s*422,zc=123,span=645,r=101;
 const wheel=(x,z,R)=>{
  cyl([x,y,z],R,109,1,Y,20,0,4);
  cyl([x,y+51*s,z],R*.91,20,2,Y,20,R*.58,3);
  cyl([x,y+58*s,z],R*.42,25,3,Y,14,0,4);
  cyl([x,y+71*s,z],R*.23,8,1,Y,10);
  around(6,t=>cyl([x+.71*R*cos(t),y+63*s,z+.71*R*sin(t)],5,6,4,Y,8));
 };
 // Hinged shoes follow the pitch circle around both end sprockets. The
 // grousers are raised off grade by the feet when the rig is deployed.
 const pad=(x,z,a)=>{
  place([x,y,z],Y,a,()=>{
   box(0,0,0,40,144,17,1,3);
   box(-6,0,11,13,138,8,2,2);
   cyl([19,0,0],6,153,3,Y,8);
  })
 };
 for(let i=0;i<30;i++)for(const v of sides)pad(-span+21.5+43*i,zc+r*v,v===1?0:PI);
 for(const u of sides){
  for(let j=0;j<8;j++){
   const t=u*(j+.5)*PI/8;
   pad(u*span+r*sin(t),zc+r*cos(t),t)
  }
  wheel(u*span,zc,91)
 }
 box(0,y,zc+12,1212,106,96,1,12);
 for(let j=-4;j<=4;j++){
  const x=j*128;
  wheel(x,90,59);
  beam([x+68,y+s*61,169],[x,y+s*61,90],18,32,2,4);
  cyl([x+67,y+s*67,167],19,20,1,Y,12);
  cyl([x+67,y+s*76,167],11,8,4,Y,8)
 }
 box(0,y+55*s,184,1198,21,35,2,4);
 for(let j=-2;j<=2;j++)plate([j*238,y+66*s,184],mul(X,-s),Z,224,22,j===0?32:24);
 // Twin channels straddling the track distribute the load to the axles.
 for(let v of sides){
  box(0,y+v*98,269,1436,35,85,2,5);
  box(0,y+v*95,301,1479,51,19,1,3);
  for(let x of [-615,-329,0,329,615]){
   box(x,y+v*99,242,46,49,117,1,4);
   cyl([x,y+v*114,208],17,29,3,Y,10)
  }
 }
}
function jack(u,s){
 // A long-stroke counterweight jack at the back. The shortened front
 // pair deploy beneath the open catwalk, well away from the ladder mouth.
 const x=u*(s<0?583:858),y=s*690,H=s<0?337:536;
 turn([x,y,0],Z,[[0,0],[0,82],[6,97],[21,97],[28,85,2],[28,61],[39,53,3],[39,0]],1,24);
 around(8,t=>cyl([x+73*cos(t),y+73*sin(t),31],7,8,4,Z,6));
 cyl([x,y,102],32,144,4,Z,20);
 cyl([x,y,57],45,25,1,Z,20,0,4);
 cyl([x,y,141],51,28,3,Z,20,0,4);
 cyl([x,y,(H+146)/2],58,H-146,6,Z,24,0,6);
 for(const z of [167,276,H-13])cyl([x,y,z],64,19,2,Z,24,54,2);
 cyl([x,y,H+1],52,17,1,Z,20,0,4);
 cyl([x,y,H+10],35,8,3,Z,12);
 around(6,t=>cyl([x+44*cos(t),y+44*sin(t),H+10],5,7,4,Z,6));
 for(const j of sides){
  const dx=j*44;
  rod([x+dx,y+s*43,166],[x+dx,y+s*43,H-12],5,3,8);
  cyl([x+dx,y+s*43,169],8,21,1,Z,8)
 }
 // Paired folded arms, retaining pin and a braided supply/return loop.
 const a=[u*(s<0?365:639),s*410,258],d=[x,y,228];
 beam(a,d,113,99,1,8);
 for(let dz of [-47,47])beam([a[0],a[1],a[2]+dz],[x,y,228+dz],135,18,2,4);
 cyl([x,y,228],72,86,2,Z,12,56,4);
 cyl([x,y+s*69,228],28,19,1,Y,16,0,3);
 cyl([x,y+s*81,228],18,11,4,Y,8);
 for(let j of sides){
  const z=j>0?H-34:180;
  pipe([[x+u*45,y,z],[x+u*(86+j*8),y,z],[x+u*(86+j*8),s*557,z],[x+u*(86+j*8),s*557,256+j*12],[a[0],s*514,256+j*12]],6,j>0?1:3,3);
  cyl([x+u*60,y,z],11,23,1,X,10);
  cyl([x+u*72,y,z],10,11,4,X,8)
 }
 if(s>0)for(let j of [-1,0,1])cyl([x,y,387+j*24],60,10,1,Z,24,55)
}
function carrier(lift){
 const top=lift+196;
 // Double-wall bore shoe and an open well through the entire chassis.
 turn([cx,0,0],Z,[[11,110],[11,158],[25,177],[54,177],[57,151],[314,151,2],
  [326,174,3],[top-20,174,2],[top,151],[top,108,4],[11,110,0]],1,32);
 for(let z of [81,246,302])cyl([cx,0,z],160,15,3,Z,28,146,2);
 around(8,t=>place([cx,0,0],Z,t,()=>{
  box(151,0,160,14,31,133,1,3);
  box(162,0,155,12,24,119,6,3)
 }));
 for(let x of [cx-281,cx+281,389,689,-733]){
  box(x,0,330,98,938,104,1,9);
  for(const v of sides)box(x,0,330+v*48,134,943,17,2,3);
  for(const v of sides){
   box(x,v*467,328,144,31,87,2,6);
   for(let d of sides)cyl([x+d*49,v*485,333],9,12,4,Y,6)
  }
 }
 for(let v of sides){
  // These ribs support the vertical masts and the two screen bearings.
  for(let [x,w] of [[cx,807],[495,676]]){
   box(x,v*236,383,w,173,34,2,6);
   box(x,v*236,369,w-10,156,17,1,4)
  }
  box(4,v*399,378,1631,152,44,2,6);
  for(let j=0;j<7;j++){
   const x=-684+j*226;
   box(x,v*389,399,223,145,8,1,2);
   plate([x,v*389,403.8],X,Y,211,136,25);
   box(x,v*476,376,212,11,25,6,3)
  }
  // Back the conveyor tunnels up against the transfer chests. A recessed
  // riser under each grading channel feeds one of the two discharge belts.
  const x=868,y=v*137.5;
  box(x,y,173,287,218,262,1,16);
  box(x-42,y,344,177,197,168,2,15);
  box(x-44,y,407,192,206,31,6,5);
  box(x-38,y,425,176,190,11,1,3);
  plate([x-38,y,431],X,Y,155,165,42);
 }
 box(-753,4,386,262,403,36,2,9);
 box(-739,-139,175,517,216,225,1,17);
 box(-641,-139,313,186,211,136,2,14);
 pipe([[-1007,137,184],[-843,137,184],[-843,137,377]],34,3,2.1,12);
 for(let z of [240,264,352])cyl([-843,137,z],44,17,2,Z,20,31,3);
 // The mast stands on its own transverse truss, leaving visible daylight
 // below the grader between the two crawler beams.
 for(const v of sides){
  beam([cx+v*137,0,193],[cx+v*281,0,328],76,87,2,8);
  for(const s of sides)beam([cx+v*281,s*226,329],[cx+v*412,s*385,279],77,85,1,6)
 }
}
module.exports=function mineFoot(b,lift){
 carrier(lift);
 for(let s of sides){
  track(s);
  for(let u of sides)jack(u,s);
 }
 // Cantilever brackets support the open service approach along the front
 // edge. Stops and toe plates sit entirely below the 4 m customer socket.
 box(-3,-594,276,1874,34,61,1,5);
 for(let x of [-909,-456,-3,450,903]){
  box(x,-585,328,36,48,118,2,4);
  beam([x,-595,243],[x,-486,307],34,30,2,4);
  box(x,-677,374,41,175,21,1,4);
  cyl([x,-617,260],13,17,3,Y,8)
 }
 for(let [x,y,w,d] of [[0,730,169,116],[-1008,-713,146,139],[947,-705,248,149]]){
  box(x,y,84,w,d,32,2,6);
  box(x,y,64,w-16,d-17,16,1,4);
  beam([x,y,72],[x,Math.sign(y)*511,172],w*.44,43,1,6);
  for(let u of sides)cyl([x+u*(w/2-12),y,103],6,7,4,Z,6)
 }
 // A centre spine protects the incoming power line down to the frame.
 box(0,612,99,62,256,45,2,5);
 beam([0,530,108],[0,419,244],67,37,1,4);
 for(let x of [-746,739])pipe([[x,421,335],[x,510,335],[x,510,226],[x*.84,510,226]],12,3);
};
