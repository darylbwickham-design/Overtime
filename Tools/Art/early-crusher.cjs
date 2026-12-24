'use strict';
const M=require('./mesh.cjs');
const {Y,Z,O,PI,cyl,box,place,around,extract,save,face,turn}=M;
// Existing drive pivots, shaft axis and counter-rotation remain unchanged.
for(const [id,side] of [[2,1],[3,-1]]){
 const mesh=extract(()=>{
  cyl(O,124,452,2,Y,64,0,3);
  for(const y of [-215,215]){
   cyl([0,y,0],132,18,3,Y,64,0,2);
   cyl([0,y+Math.sign(y)*16,0],95,15,2,Y,48,0,2);
  }
  for(let j=-2;j<=2;j++){
   const y=j*65;
   cyl([0,y,0],130,53,2,Y,64,0,2);
   around(12,a=>place([0,y,0],Y,a+side*.106*j+(side<0?PI/12:0),()=>{
    // Broad cast root, sloping crushing face and a narrow wear edge.
    const section=[[-27,122],[20,122],[25,145],[8,166],[-3,166],[-18,146]];
    const low=section.map(([x,z])=>[x,-24,z]),high=section.map(([x,z])=>[x,24,z]);
    face(low,2,[0,-1,0]);face(high,2,[0,1,0]);
    for(let i=0;i<section.length;i++){
     const n=(i+1)%section.length;
     face([low[i],low[n],high[n],high[i]],i===3?4:3);
    }
   }));
  }
  cyl(O,37,629,3,Y,48,0,1.5);
  cyl([0,-319,0],62,17,2,Y,48,26,2);
  around(6,a=>place([0,-330,0],Y,a,()=>cyl([0,0,46],4,7,3,Y,6)));
 });
 save('Drive_Breaker_'+id,mesh);
}
