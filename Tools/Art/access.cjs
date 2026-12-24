'use strict';
const {X,Y,Z,box,beam,plate,rod,pipe,cyl}=require('./mesh.cjs');
// All dimensions in cm relative to the foundation plane. One definition feeds art, snaps and native colliders.
const routes={
 Kiln:[-780,937,386],Gantry:[-1082,1610,345],Melttower:[-406,1388,401],
 Still:[-247,846,388],Wetassembly:[-335,1282,357],Washdeck:[0,932,335],HighMast:[-175,1040,435]
};
// The clear 4 m gap belongs to the walkway. The other 1.3 m gap is the ladder.
function lowerRails(a,d,entry){
 return entry<0?[[a+10,entry-65],[entry+65,-210],[210,d-10]]:[[a+10,-210],[210,entry-65],[entry+65,d-10]]
}
function layout(b){
 const W=b.w/2,L=b.l/2,active=W>=800;
 if(!active)return null;
 const site=require('./district/siting.cjs')(b);
 const front=-W,entry=site?site.entry:(b.id==='Kiln'||b.id==='Melttower')?L-394:-L+394,start=site?.lo??(-L+254),end=site?.hi??(L-260);
 const upper=routes[b.id];
 const ladders=[[entry,front+11,0,400]],platforms=[[start,front+16,381,end,front+202,400]];
 const coreY=front+(upper?upper[2]:207);
 const blockers=[[site?start:-L+14,front+52,6,site?end:L-14,coreY+1,123]];
 if(site){
  // The back of a short landing is exposed. Keep the operator on the grating.
  blockers.push([start+10,front+189,400,end-10,front+201,509]);
 }
 if(upper){
  const [x,top,depth]=upper;
  // A real screen behind the first landing ends a held-forward climb on the deck.
  if(Math.abs(entry-x)<118)throw Error('Overlapping ladder exits '+b.id);
  blockers.push([entry-65,front+189,400,entry+65,front+201,609]);
  ladders.push([x,front+211,400,top]);
  platforms.push([x-113,front+217,top-20,x+113,front+depth,top]);
  blockers.push([-L+52,front+244,115,L-52,coreY+2,top-20]);
  for(let side of [-1,1]){
   let a=side<0?-L+54:x+113,d=side<0?x-113:L-54;
   blockers.push([a,front+242,top-20,d,coreY+1,Math.min(b.h,top+159)])
  }
 }
 // Collide with the safety rails, leaving an open lane at each pair of grab handles.
 for(const [a,y,z,d,v,h] of platforms){
  for(const x of [a+10,d-10])blockers.push([x-6,y+4,h,x+6,v-7,h+109]);
  const runs=h===400?lowerRails(a,d,entry):[[a+10,(a+d)/2-60],[(a+d)/2+60,d-10]];
  for(const [x,X] of runs)if(X-x>=20)blockers.push([x,y+1,h,X,y+13,h+109]);
 }
 blockers.push([-199,front,381,199,front+16,400]);
 // Native walkway straight and cross sockets lie at +/- 200, at sole height.
 return {ladders,platforms,blockers,point:[0,front,400],coreY};
}
function build(b){
 const plan=layout(b);if(!plan)return;
 const [lo,front,,hi]=plan.platforms[0],entry=plan.ladders[0][0];
 function rail(x1,y1,x2,y2,z){
  let length=Math.hypot(x2-x1,y2-y1);
  if(length<20)return;
  let steps=Math.ceil(length/144);
  for(let j=0;j<=steps;j++){
   let x=x1+(x2-x1)*j/steps,y=y1+(y2-y1)*j/steps;
   box(x,y,z+10,16,16,22,1,3);rod([x,y,z+6],[x,y,z+105],4.5,2,7);
  }
  for(let dz of [50,105])rod([x1,y1,z+dz],[x2,y2,z+dz],4.2,7,8)
 }
 for(const [a,y,z,d,v,h] of plan.platforms){
  const count=Math.ceil((d-a)/156),pitch=(d-a)/count;
  box((a+d)/2,(y+v)/2,h-12,d-a,v-y,14,1,3);
  for(let j=0;j<count;j++){
   const x=a+(j+.5)*pitch;
   box(x,(v+y)/2,h-3,pitch-3,v-y,6,2,2);
   plate([x,(v+y)/2,h+.35],X,Y,pitch-13,v-y-17,25);
   for(let t of [-1,1])cyl([x+t*(pitch*.5-9),y+10,h+1.5],3,3,3,Z,6)
  }
  for(let x of [a+10,d-10])rail(x,y+6,x,v-9,h);
  if(h===400){
   for(const [a0,b0] of lowerRails(a,d,entry))rail(a0,y+7,b0,y+7,h);
   if(require('./district/siting.cjs')(b))rail(a+14,v-7,d-14,v-7,h);
   if(plan.ladders.length>1){
    const gy=v-7;
    for(const u of [-59,59]){
     box(entry+u,gy,h+104,10,12,208,2,1.2);
     box(entry+u,gy-3,h+8,15,17,16,6,1.6);
     for(const dz of [14,185])cyl([entry+u,gy-7,h+dz],3,3,4,Y,6)
    }
    for(const j of [18,97,198])box(entry,gy,h+j,118,10,12,7,2);
    for(let j=-4;j<=4;j++)box(entry+11*j,gy,h+109,2.4,4,170,3);
    for(const z of [45,70,125,150,175])box(entry,gy-2,h+z,111,3,2.4,3);
    box(entry,gy-3,h+99,112,8,22,1,2);plate([entry,gy-7.2,h+99],X,Z,108,18,32)
   }
   for(let i=0;i<5;i++){
    const x=a+39+(d-a-78)*i/4;
    if(Math.abs(x-entry)<=75)continue;
    beam([x,v-10,h-161],[x,y+19,h-22],18,20,2,3);
    // These three open frames do not have a housing at the back of the
    // knee. Close each bracket against the rear flange of its own deck.
    if(['Ropeway','Boiler','SteamTurbine'].includes(b.id)){
     box(x,v-11,h-92,24,28,152,2,3);
     box(x,v-10,h-161,34,37,29,3,4);
     box(x,v-25,h-24,46,67,16,1,3);
     for(const sign of [-1,1])cyl([x+sign*18,v-10,h-161],7,6,1,X,6)
    }
   }
   // At the mine and rope terminals, hang the ladder cleats from twin
   // return channels. Stay clear of the outrigger jacks behind them.
   if(b.id==='MineHead'||b.id==='Ropeway')for(const s of [-1,1]){
    const x=entry+44*s;
    box(x,y+44,216,23,26,339,2,4);
    box(x,y+63,373,49,88,22,1,4);
    beam([x,y+47,236],[x,v-16,376],21,23,3,3);
    for(let z=65;z<h-40;z+=162){
     box(x,y+38,z,32,23,28,6,4);
     cyl([x+17*s,y+39,z],6,8,3,X,6)
    }
   }
   box(0,y-8,h-10,398,16,19,2,1);
   for(let s of [-1,1])plate([s*111,y-8,h+.1],X,Y,145,11,32);
   box(0,y+2,h-13,397,10,24,6,3);
   plate([0,y-3.4,h-13],X,Z,118,15,43);
   for(let t of [-1,1]){
    box(t*183,y+1,h-11,24,11,18,1,2);box(t*183,y-5,h-11,16,4,7,13);
    plate([t*121,y+24,h+1],X,Y,89,25,32)
   }
  }else{
   for(let x of [a+32,d-32])beam([x,v-14,h-223],[x,y+14,h-18],21,30,3,4);
   rail(a+10,y+8,(a+d)/2-60,y+8,h);rail((a+d)/2+60,y+8,d-10,y+8,h)
  }
 }
 for(const [x,y,start,end] of plan.ladders){
  const count=Math.round((end-start)/31),pitch=(end-start)/count;
  for(let s of [-1,1]){
   const u=x+s*44;
   box(u,y,(start+end)/2+12,8,9,end-start-24,3,2);
   for(let j=start+65;j<end-40;j+=162){
    box(u,y+20,j,11,43,13,1,3);cyl([u,y-5,j],4,4,4,Y,6)
   }
   // Handles remain outside the dismount lane and return into the deck.
   pipe([[u,y,end-12],[u,y,end+92],[u,y+42,end+92],[u,y+42,end]],4,7,4.7);
   box(u,y+42,end+4,16,19,9,1,2)
  }
  for(let j=1;j<count;j++){
   let z=start+j*pitch;
   box(x,y,z,86,9,6,4,2);
   for(let d of [-1,1])box(x+d*36,y,z,8,10,7,1,1)
  }
 }
}
module.exports={layout,build};
