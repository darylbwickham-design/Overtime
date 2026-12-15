'use strict';
const {X,Y,Z,T,cos,sin,place,around,box,cyl,rod,beam,plate,pipe,turn}=require('./mesh.cjs');
const {port}=require('./hardware.cjs');
const sides=[-1,1];
// Four ground anchors carry the pull, independently of the suspended
// cross-conveyor. The open space below the high steelwork is intentional.
module.exports=(b,lift)=>{
 const cap=lift+196;
 for(let s of sides){
  port(b,s,0,1,false);
  // Projecting roller throat with a tapered orange hood.
  box(s*471,0,164,339,247,277,1,16);
  box(s*521,0,33,529,288,34,2,6);
  box(s*657,0,307,225,302,31,6,7);
  for(let d of sides){
   box(s*643,d*135,164,244,35,241,2,8);
   box(s*708,d*152,170,103,14,172,6,5);
   for(let j=0;j<5;j++)box(s*708,d*160,115+j*23,76,6,12,1,1.5);
   beam([s*776,d*143,275],[s*565,d*143,369],32,42,6,4);
   for(let j of [672,730])for(let z of [92,246])cyl([s*j,d*161,z],5,7,3,Y,6);
   cyl([s*724,d*137,19],17,37,2,Z,12)
  }
  box(s*261,0,181,135,230,324,2,24);
  box(s*578,0,375,242,411,49,2,7);
  for(let d of sides){
   box(s*578,d*201,370,241,16,42,6,4);
   plate([s*578,d*210,370],[-d,0,0],Z,207,31,32);
   beam([s*337,0,123],[s*623,d*163,359],34,35,3,3)
  }
  for(let d of sides){
   const x=s*440,y=d*334,ax=590*s,ay=487*d;
   turn([ax,ay,0],Z,[[0,0],[0,118],[20,118],[29,106],[46,103,3],[65,85],[65,0]],2,12);
   around(8,a=>cyl([ax+99*cos(a),ay+99*sin(a),34],9,13,4,Z,6));
   cyl([ax,ay,89],63,69,1,Z,16);
   cyl([ax,ay,125],76,34,6,Z,16,0,4);
   cyl([ax,ay,167],49,67,4,Z,16);
   cyl([ax,ay,214],71,65,2,Z,16,0,5);
   beam([ax,ay,213],[x,y,363],107,116,6,8);
   beam([ax,ay,74],[x,y,357],61,71,2,7);
   cyl([ax,ay+d*58,213],26,29,3,Y,16);
   cyl([ax,ay+d*76,213],16,13,1,Y,6);
   box(x,y,cap-26,203,200,52,1,8);
   box(x,y,361,198,204,18,6,3);
   pipe([[ax,ay,190],[ax-79*s,ay,190],[ax-79*s,ay,257],[x,y,323]],9,1,2.7)
  }
  // Twin Warren trusses and cross-braces span between the anchor castings.
  for(let h of [178,341])box(0,s*334,h,939,67,32,2,4);
  for(let j=0;j<6;j++){
   const xx=-450+150*j;
   beam([xx,s*334,j%2?341:178],[xx+150,s*334,j%2?178:341],26,29,6,3);
   for(let d of sides)cyl([xx,s*334+37*d,j%2?341:178],9,8,3,Y,6)
  }
  box(s*422,0,331,112,741,42,2,5);
  for(let d of sides){
   beam([s*446,333*d,178],[s*446,152*d,329],32,33,2,4);
   beam([s*446,333*d,198],[s*628,161*d,307],26,26,3,3)
  }
  box(0,s*221,376,780,155,43,2,6);
  for(let j=-2;j<=2;j++)plate([141*j,s*224,398],X,Y,136,116,25);
  box(s*215,0,377,153,356,44,3,4)
 }
 box(0,0,231,372,344,351,2,21);
 for(let d of sides){
  box(0,d*187,247,260,23,271,1,8);
  for(let j=0;j<7;j++)box(0,d*200,141+j*34,218,12,18,3,2)
 }
 // The operator walk floats on brackets, without extending the plinth.
 for(let [x,y,w] of [[-608,-713,91],[547,-705,232],[0,730,127]]){
  box(x,y,83,w,135,28,2,5);
  const tx=x===0?0:Math.sign(x)*583,ty=x===0?334:-482;
  beam([x,y,82],[tx,ty,184],45,43,2,4);
  beam([x,y,91],[tx,ty,237],23,17,3,2);
  if(x===0)box(0,358,203,97,83,102,6,8)
 }
 for(let x of [-351,351]){
  beam([x,-335,191],[x,-636,371],37,47,3,3);
  box(x,-479,363,44,331,38,2,4)
 }
};
