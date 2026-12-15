'use strict';
const {X,Y,Z,O,PI,add,spin,unit,around,box,cyl,rod,place,beam}=require('./mesh.cjs');
// Extra operating details. Their pivots are local to the work deck.
module.exports=({b,move,rigs})=>{
 const k=b.id;
 if(k==='Breaker'){
  for(let j=0;j<2;j++){
   const x=j?-405:-667,z=j?626:353;
   move('Elevator hub '+j,[x,-315,z],Y,17,29,()=>{
    cyl([x,-320,z],34,14,2,Y,16,0,3);
    cyl([x,-332,z],12,13,3,Y,8);
    around(3,t=>place([x,-329,z],Y,t,()=>box(0,0,23,9,5,15,6,2)))
   })
  }
 }
 if(k==='Kiln'){
  // 28:7 external gear mesh. Parallel shafts, 320 cm centres, 2 cm tip clearance.
  const tilt=Math.atan(.081),axis=unit([1,0,-.081]);
  const p=add([54,-37,535],spin([0,-320*Math.cos(.269),-320*Math.sin(.269)],Y,tilt));
  move('Ring gear drive',p,axis,-28,30,()=>place(p,Y,tilt,()=>{
   cyl(O,54,71,2,X,28,0,4);
   around(7,t=>place(O,X,t+.269+PI/7,()=>box(0,61,0,59,22,21,3,3)));
   cyl(O,23,193,4,X,16);
   cyl([-99,0,0],27,21,4,X,6)
  }));
  for(let d of [-1,1]){
   const q=add(p,spin([d*70,0,0],Y,tilt));
   box(q[0],q[1],(q[2]+164)*.5,45,96,q[2]-204,1,6);
   cyl(q,39,49,2,axis,14,24)
  }
 }

 if(k==='Cylindermill'){
  for(let d of [-1,1])move('Tension roller '+d,[d*266,0,d<0?587:603],Y,18,33,()=>{
   cyl([d*266,0,d<0?587:603],34,504,3,Y,20);
   for(let s of [-1,1]){
    cyl([d*266,s*282,d<0?587:603],25,92,1,Y,12);
    box(d*266,s*332,d<0?601:617,10,11,17,6,2)
   }
  })
 }
 // Short, separately timed sprays. Each cluster fans out from an actual point of contact.
 let p=({Fittingtable:[229,-32,438],Wetassembly:[0,-202,527],
  Castingwheel:[-257,0,424],Gantry:[580,-69,316],Rollstand:[363,-91,311]})[k];
 if(p)for(let j=0;j<2;j++)move('Hot chips '+j,p,Y,12,34,()=>{
  for(let t=0;t<6;t++){
   let a=1.47*t+j,r=4+(t*17)%15;
   let x=Math.cos(a)*r,y=-r*.22-t*.86,z=Math.sin(a)*r*.63;
   beam([p[0]+x,p[1]+y,p[2]+z],[p[0]+1.29*x,p[1]+1.37*y,p[2]+z*1.12+1],1.35,1.5,t%3?14:27)
  }
 });
};
