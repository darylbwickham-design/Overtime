'use strict';
// Bottom-driven jacketed mixer. Dimensions are local centimetres.
// The dosing arm lands on two keyed sockets sharing one pitch circle.
const {X,Y,Z,O,PI,T,xy,add,place,around,box,beam,plate,face,cyl,turn,pipe,ring,rod}=require('./mesh.cjs');
const {stroke,hold}=require('./motion.cjs');
const {sin,cos,atan2}=Math;
const tank=-158,dock=404,px=(tank+dock)*.5,py=274;
const home=atan2(-py,dock-px),end=atan2(-py,tank-px),reach=Math.hypot(py,dock-px);
const axis=[tank,0,0],pair=[-1,1],P=[px,py,0];
const D=(x,y,z,r,h,c,inside=0,b=0,n=24)=>cyl([x,y,z],r,h,c,Z,n,inside,b);
const collar=(p,a,r)=>{cyl(p,r,14,2,a,16,0,2);cyl(p,r+1,4,4,a,20)};
function pins(x,y,z,r,n,d,c=3){
 around(n,a=>D(x+r*cos(a),y+r*sin(a),z,d,d*.93,c,0,.3,6))
}
// Closed, bevelled annular sector, with continuous radial UVs.
function sector(a,width,ri,ro,z,h,col){
 const count=Math.ceil(width*19),b=Math.min(3,h*.23,(ro-ri)*.25);
 const profile=[[ri,z],[ro,z],[ro,z+h-b],[ro-b,z+h],[ri+b,z+h],[ri,z+h-b]];
 const point=(i,j)=>{const [r,w]=profile[j%6];return xy(a+width*(i/count-.5),r,w)};
 for(let i=0;i<count;i++){
  for(let j=0;j<6;j++){
   const vs=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
   const uv=j===3?vs.map(([x,y])=>[.5+x/(2*ro),.5+y/(2*ro)]):[[i/count,1],[(i+1)/count,1],[(i+1)/count,0],[i/count,0]];
   face(vs,col,undefined,uv)
  }
 }
 for(const i of [0,count]){
  const t=a+width*(i/count-.5);
  face(profile.map((p,j)=>point(i,j)),col,xy(t+(i?1:-1)*PI/2))
 }
}
function body(){
 // Rubber-lined vessel, end plates, trapped annular seal and split top cover.
 turn(axis,Z,[[156,0],[156,290],[185,317,1],[191,350,2],[214,356,1],[237,350,2],[254,342,3],
 [421,342,6],[433,354,1],[459,356,2],[466,350,1],[505,350,6],[524,358,3],
 [553,358,2],[561,348,1],[561,325,4],[466,325,1],[445,307,0],[445,0,0]],2,80);
 D(tank,0,229,360,17,2,343,3,80);
 D(tank,0,463,358,8,0,344,2,80);
 D(tank,0,530,363,11,4,347,2,80);
 D(tank,0,563,361,17,0,311,3,80);
 D(tank,0,575,368,17,2,308,3,80);
 D(tank,0,585,362,6,3,333,1,80);
 place(axis,Z,0,()=>{
  around(12,(a,i)=>place(O,Z,a+PI/12,()=>{
   box(341,0,337,34,34,204,1,5);box(357,0,339,8,22,137,3,2);
   box(350,0,427,34,53,43,2,5);box(351,0,245,30,46,39,2,6);
   if(i%2)box(359,0,339,7,25,64,2,1);
   // A captive swing bolt and latch shoe bridge the two lid flanges.
   box(355,0,544,33,47,39,1,5);box(366,0,573,16,31,59,3,3);
   cyl([369,0,553],10,53,2,Y,14,0,1);
   box(346,0,597,53,34,15,2,4);
   D(337,0,606,11,10,4,0,1,6);
   for(let d of pair)D(356,d*42,590,6,6,1,0,.8,6)
  }));
  // Three ports total about one fifth of the plan area. Deep, black inner
  // returns and thin safety bars put the agitated liquid below the operator.
  D(0,0,574,171,27,2,84,3,72);
  D(0,0,591,166,8,1,102,2,72);
  D(0,0,573,313,26,1,289,3,80);
  D(0,0,583,298,9,3,289,2,80);
  D(0,0,565,177,18,3,163,2,72);
  around(3,(th,i)=>{
   const a=th-PI/2;
   sector(a+PI/3,1.12,164,302,562,26,1);
   sector(a+PI/3,1.04,153,333,588,8,2);
   sector(a+PI/3,.88,183,298,596,9,i===0?6:5);
   sector(a+PI/3,.72,304,318,596,4,3);
   sector(a,1.038,295,332,587,11,2);
   for(let d of pair){
    place(O,Z,a+d*.493,()=>{
     box(231,0,587,139,11,20,3,2);
     D(195,18*d,606,5,5,1,0,.6,6);D(282,18*d,606,5,5,1,0,.6,6)
    });
    place(O,Z,a+d*.175,()=>{
     box(230,0,579,133,6,10,2,1);
     box(302,0,592,19,10,11,1,2)
    })
   }
   place(O,Z,a+PI/3,()=>{
    if(i!==1){
     box(238,0,605,91,137,7,1,3);
     plate([238,0,610],Y,[-1,0,0],127,79,i===0?41:42)
    }
   })
  });
  for(let s of pair){
   sector(-PI/2+s*.295,.355,303,320,597,5,7);
   for(let i=0;i<4;i++)place(O,Z,-PI/2+s*(.166+i*.07),()=>box(311,0,603,18,7,3,0,0,-.36))
  }
 });
 // The counterweight column is on the lid's reinforced rear quadrant.
 const p=P;
 turn(p,Z,[[158,0],[158,104],[178,113,2],[205,93,1],[579,84,2],[607,101,1],[663,97,6],[677,83,2],[713,83,1],[726,75,3],[831,75,2],[836,0,3]],2,40);
 for(let s of pair){
  beam([px+s*54,py+42,452],[px+s*75,py+100,180],41,52,2,5);
  pipe([[px+s*42,py+38,657],[px+s*42,py+103,657],[px+s*42,py+103,181]],10,3,2,14);
  for(let h of [250,533,627])collar([px+s*42,py+103,h],Z,15)
 }
 pins(px,py,608,90,12,6);
 // Meter skid. The centre reservoir connects to a pair of colour-coded
 // membrane pumps through the elevated crossover lines.
 for(let q of [-1,0,1]){
  const y=q*249,x=dock;
  turn([x,y,0],Z,[[162,0],[162,102],[179,108],[205,101,2],[220,95,3],[402,95,q?5:6],[412,102,1],[435,103,2],[459,98,3],[473,83,4],[481,52,3],[481,0,1]],2,36);
  D(x,y,233,99,12,1,88,2,36);
  D(x,y,391,99,10,2,88,2,36);
  pins(x,y,440,99,10,4);
  for(const d of pair){
   box(x+d*96,y,305,18,35,240,2,3);
   if(q)D(x+d*96,y,432,10,10,3,0,1,8)
  }
  if(!q)continue;
  D(x,y,490,48,38,1,0,4,32);D(x,y,508,53,13,2,0,2);D(x,y,548,24,79,4,0,1);
  D(x,y,587,37,17,2,0,3);pins(x,y,594,29,6,4);
  pipe([[x,y,534],[x,q*151,534],[x,q*151,420],[x,q*86,420]],16,2,2.45,16);
  pipe([[x,y,495],[551,y,495],[551,y,278],[551,0,278],[x+87,0,278]],17,3,2.7,18);
  for(let h of [335,442])collar([551,y,h],Z,23);
  for(let x0 of [468,518])collar([x0,y,495],X,23);
  cyl([x,y-93,320],46,19,1,Y,28,0,4);
  plate([x,y-104,320],X,Z,68,68,37);
 }
 // Straight-through dosing socket flange on lid and refill pedestal.
 D(dock,0,534,67,118,2,35,4,32);
 D(dock,0,536,69,43,6,52,4,32);
 for(let x of [dock,tank]){
  D(x,0,579,99,45,2,38,5,48);
  D(x,0,603,91,8,3,40,1,48);
  D(x,0,613,71,16,0,36,1,48);
  D(x,0,622,63,6,4,37,1,48);
  D(x,0,566,38,94,1,27,2,48);
  D(x,0,526,31,14,0,0,1);
  pins(x,0,610,81,12,6,1)
 }
 // Sight tube and captive level indicator are set into the jacket.
 const ax=-PI/2+.14;
 place(axis,Z,ax,()=>{
  box(346,0,341,58,135,183,1,8);box(376,0,341,8,110,159,0,3);
  for(let i=0;i<13;i++)box(384,29,275+11*i,4,i%3?18:31,3,i<10?5:6);
  for(let z of [272,410])D(387,-17,z,27,21,2,0,3);
 D(387,-17,340,15,128,1);
  for(let d of pair)rod([394,-17+21*d,274],[394,-17+21*d,408],3,4,8)
 });
 for(let d of pair){
  pipe([[-270,d*304,291],[-270,d*427,291],[482,d*427,291],[482,d*250,291]],20,2,3.1,16);
  for(let x of [-164,41,253,393])collar([x,d*427,291],X,27);
  pipe([[dock,d*246,330],[261,d*246,330],[261,d*151,330],[122,d*151,330]],14,4,2.55,16)
 }
}
const swing=t=>home+(end-home)*hold(t,.134,.36,.665,.912,.33);
const lift=t=>87*(hold(t,.028,.126,.372,.454)+hold(t,.574,.657,.915,.993));
const level=t=>.15+.53*hold(t,.018,.384,.762,.978)+.30*hold(t,.461,.57,.8,.973);
function job(work){
 const tool=(n,p,draw,pose)=>work(n,p,draw,pose,{hardware:true});
 function carrier(name,draw,dz=()=>0){
  tool(name,P,()=>place(P,Z,0,draw),t=>[[0,0,dz(t)],Z,swing(t)])
 }
 const R=reach;
 carrier('Dosing arm',()=>{
  // Dual boxed spars flank the feed tube. Smooth elbow returning to the pivot.
  D(0,0,835,95,105,1,0,8,40);
  D(0,0,886,93,26,6,0,4,40);
  D(0,0,902,67,10,2,0,2,40);D(0,0,913,39,14,3,0,3);pins(0,0,910,56,8,7);
  for(let s of pair){
   box(218,s*49,846,337,35,64,2,6);
   box(204,s*60,856,284,23,41,6,5);
   box(204,s*72,853,218,5,16,1,2);
   for(let x of [98,175,246,316])cyl([x,s*75,853],6,8,3,Y,8);
   beam([47,s*42,784],[201,s*44,836],28,25,1,4);
   pipe([[34,0,867],[108,s*26,889],[307,s*26,889],[R-34,s*33,861]],7,s<0?1:3,3,14);
   for(let x of [124,271])box(x,s*26,886,10,19,21,2,3)
  }
  for(let x of [124,271])box(x,0,867,16,94,22,2,4);
  box(197,0,878,102,91,17,1,4);
  plate([197,0,888],X,Y,94,78,43);
  D(R,0,842,77,73,2,38,4,40);D(R,0,855,79,44,6,37,4,40);
  D(R,0,882,69,13,1,36,2,36);
  pins(R,0,890,58,8,6,4);
  // Balanced end of the slew bearing.
  box(-94,0,837,123,155,97,2,11);box(-127,0,863,77,161,65,6,7);
  plate([-129,0,897],Y,[-1,0,0],130,53,26)
 });
 carrier('Metering head',()=>{
  D(R,0,649,26,130,4,14,2,30);
  D(R,0,591,27,15,2,14,2,32);
  D(R,0,633,54,16,2,23,3,36);
  D(R,0,646,60,9,6,20,2,36);
  D(R,0,700,54,24,2,18,4,32);
  D(R,0,767,34,210,4,0,3,32);
  D(R,0,738,36,14,1,0,1,32);
  for(let i=0;i<4;i++)D(R,0,773+i*25,35,5,2,32,0,32);
  for(let d of pair)for(let k of pair)rod([R+35*d,32*k,641],[R+35*d,32*k,702],4,4,10);
  D(R,0,868,35,12,2,0,3,24)
 },lift);
 carrier('Metering piston',()=>{
  D(R,0,656,42,12,4,32,2,36);
  D(R,0,656,43,6,7,39,0,36)
 },t=>lift(t)+24*hold(t,.001,.05,.457,.573));
 const ax=-PI/2+.14,at=add(axis,xy(ax,387,281));
 work('Jacket level',at,()=>place(at,Z,ax,()=>D(0,-17,60,17,120,21)),t=>[O,Z,0,[1,1,level(t)]]);
 tool('Sight indicator',at,()=>place(at,Z,ax,()=>{
  D(0,-17,0,21,7,2,17);box(15,8,0,6,22,7,6,1)
 }),t=>[[0,0,120*level(t)]]);
 // The discharge valve turns only after the charged bath has circulated.
 const base=[204,-427,332];
 D(...base,36,72,2,0,4);D(204,-427,370,22,29,4,0,2);
 tool('Discharge valve',base,()=>place(base,Z,0,()=>{
  ring([0,0,54],Z,58,6,6,36,8);D(0,0,54,16,18,2,0,2);
  around(3,a=>rod([0,0,54],xy(a,57,54),5,3));
  D(49,0,66,8,33,1,0,2)
 }),t=>[O,Z,1.6*hold(t,.693,.775,.929,.995)])
}
module.exports={body,job,swing,lift,level,reach,tank,dock,px,py};
