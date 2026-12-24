'use strict';
// Absolute cm. These structures end at the sole plates of the process plant.
// Port throats, ladder, walkway, operator pedestal and signal are shared parts.
const M=require('./mesh.cjs');
const {PI,T,X,Y,Z,O,cos,sin,mul,place,box,cyl,beam,rod,pipe,plate,ring}=M;
const {extrusion,serviceDoor,port}=require('./hardware.cjs');
const sides=[-1,1];
const bolt=(x,y,z,d=Z,r=7)=>cyl([x,y,z],r,r*.85,3,d,6);
function oct(x,y,dx,dy,chamfer,z,h,c){
 const w=dx*.5,d=dy*.5,r=chamfer;
 extrusion([x,y,z],X,Y,[[-w+r,-d],[w-r,-d],[w,-d+r],[w,d-r],[w-r,d],[-w+r,d],[-w,d-r],[-w,-d+r]],h,c)
}
function base(x,y,w,d,tone){
 oct(x,y,w,d,17,19,19,1);
 oct(x,y,w+3,d+3,18,29,11,tone);
 for(const s of sides)for(const q of sides)bolt(x+s*(w/2-21),y+q*(d/2-21),32,Z,8)
}
// Landing trimmers sit below the walking surface. The ladder cleats end
// against the paired channels rather than disappearing into a solid skirt.
function serviceSupports(fire){
 for(const [x,y,w,d] of [[-1008,-713,106,108],[947,-705,224,154],[0,730,140,126]]){
  base(x,y,w+9,d+7,fire?2:3);
  box(x,y,56,w-28,d-25,66,fire?1:5,9);
  box(x,y,87,w,d,15,2,4);
  beam([x,y,48],[x*.91,Math.sign(y)*382,152],57,62,fire?2:3,7);
  if(y<0)plate([x,y-d/2+11,55],X,Z,w-54,26,32)
 }
 box(-3,-614,371,1879,29,17,2,3);
 for(const x of [-899,-542,-173,184,541,895]){
  const inner=fire?-476:-371;
  beam([x,inner,354],[x,-752,354],35,50,fire?2:5,4);
  beam([x,inner,143],[x,-698,344],26,30,fire?3:2,4);
  box(x,-744,355,65,49,49,1,6);
  box(x,-769,356,56,10,36,6,3);
  for(const q of sides)bolt(x+q*17,-776,357,Y,5)
 }
 for(const q of sides){
  const x=-806+44*q;
  box(x,-732,212,22,34,332,2,3);
  for(const z of [65,227])beam([x,-732,z],[x,-378,z],22,28,3,3)
 }
 // Outgoing armoured cable enters the body at the centre of the rear wall.
 pipe([[0,715,76],[0,535,76],[0,535,166],[0,387,166]],16,1,2.7,10);
 for(const y of [572,649])cyl([0,y,76],22,19,3,Y,14,0,2)
}
// Work in a local end view. X points out, and +/-Y follow the cross section.
// Each inlet gets a load path into its duct and a clear lip at the belt or
// pipe centreline. No common rectangular bank spans the empty outer corners.
function throats(b,end,fire){
 const belts=b.ports[end<0?1:2],pipes=b.ports[end<0?3:4],n=belts+pipes;
 for(let i=0;i<n;i++){
  const fluid=i>=belts;
  const {y,support}=port(b,end,i,n,fluid);
  place([1200*end,y,0],Z,end>0?0:PI,()=>M.across(support,()=>{
   const roof=fluid?353:315;
   if(fluid){
    // Cylinder, expansion joint and a raised cover over the hot flange.
    cyl([-312,0,180],81,228,3,X,24,0,8);
    for(const x of [-368,-329,-290])cyl([x,0,180],90,17,1,X,24,74,3);
    for(const d of sides){
     box(-262,d*106,182,226,24,229,fire?2:5,6);
     box(-283,d*119,183,165,7,155,1,2);
     plate([-283,d*124,180],mul(X,-d),Z,143,133,26);
     box(-210,d*111,281,89,28,66,3,4)
    }
    box(-204,0,roof-24,339,245,27,fire?2:5,9);
    for(let j=-2;j<=2;j++)box(-201,j*39,roof-9,282,20,14,fire?3:2,4);
    for(const d of sides)cyl([-357,d*64,roof-9],8,9,3,Z,6);
    box(-219,0,49,277,233,22,2,5)
   }else{
    // The feed hopper and clinker trough narrow toward the shared doors.
    extrusion([-296,0,0],Y,Z,[[-115,31],[115,31],[115,285],[83,349],[-86,349],[-115,286]],181,2,1);
    box(-223,0,155,163,221,242,1,13);
    for(const s of sides){
     box(-152,s*117,156,239,18,251,2,5);
     box(-154,s*127,180,223,9,130,6,2);
     plate([-154,s*133,177],mul(X,-s),Z,183,87,42)
    }
    box(-223,0,roof-13,305,244,22,2,6);
    box(-269,0,335,203,208,39,6,7);
    plate([-273,0,355.1],X,Y,176,183,26);
    for(const s of sides)box(-299,s*109,353,168,17,11,3,2)
   }
   const w=fluid?243:251;
   base(-184,0,335,w,fire?2:4);
   box(-185,0,38,311,w-62,21,1,4);
   for(const s of sides){
    box(-67,s*116,154,61,24,278,fire?6:2,6);
    for(const z of [47,222])bolt(-32,s*116,z,X,6);
    box(-70,s*116,roof-38,54,24,77,1,5)
   }
   // Clear the ingress by a few cm at the lintel. Hazard bands sit on
   // separate tag carriers, never on top of existing socket decals.
   box(-36,0,roof-9,37,245,33,fire?6:5,6);
   plate([-16,0,roof-9],Y,Z,196,18,fire?24:43)
  }))
 }
}
function vault(x,faceY,len,inner,outer,from,to,c){
 const arc=(a,r)=>[r*cos(a),141+r*sin(a)];
 // The narrow chords have convex sections, so each masonry block has
 // actual front and soffit surfaces, including the joints of the arch.
 extrusion([x,faceY,0],X,Z,[arc(from,inner),arc(from,outer),arc(to,outer),arc(to,inner)],len,c)
}
function furnace(b,top){
 // Four concrete abutments support three refractory barrel vaults. The
 // combustion-air ducts and hearth cleanouts fit in the voids under them.
 for(const x of [-681,-227,227,681]){
  base(x,0,187,1094,2);
  box(x,0,167,103,995,275,2,13);
  box(x,0,329,121,976,96,1,11);
  for(const s of sides){
   box(x,s*498,175,87,49,266,1,6);
   box(x,s*526,219,61,18,271,3,4);
   box(x,s*536,237,19,10,201,6,2);
   for(const h of [109,330])bolt(x,s*537,h,Y,10);
   box(x,s*478,352,156,147,47,2,6)
  }
 }
 for(const x of [-454,0,454]){
  for(let j=0;j<17;j++){
   const q=PI/17;
   vault(x,-476,952,144,213,j*q,(j+1)*q,1);
   for(const d of sides){
    const key=j===8;
    vault(x,d<0?-522:474,48,key?133:145,key?226:211,(j+.019)*q,(j+.981)*q,key?6:j%4===1?18:17);
    vault(x,d<0?-531:479,52,132,145,j*q,(j+1)*q,3)
   }
  }
  for(const d of sides){
   for(const u of sides){
    box(x+u*157,d*482,82,36,77,122,18,4);
    box(x+u*139,d*513,83,16,32,133,3,3)
   }
   // Removable cleanout sled on twin steel tracks. The upper half of
   // the opening remains visibly recessed around the damper grille.
   box(x,d*371,119,265,97,207,1,15);
   cyl([x,d*399,147],126,72,2,Y,32,0,5);
   cyl([x,d*441,150],109,21,1,Y,26,0,4);
   box(x,d*461,112,219,31,132,2,7);
   box(x,d*479,114,191,11,107,1,4);
   plate([x,d*486,111],mul(X,-d),Z,173,96,26);
   for(const u of sides){
    box(x+u*99,d*431,51,21,199,22,3,3);
    box(x+u*103,d*481,133,19,22,93,6,4);
    for(const h of [105,163])bolt(x+u*103,d*495,h,Y,5)
   }
   box(x,d*475,187,170,30,19,3,3);
   pipe([[x-52,d*481,188],[x-52,d*518,188],[x+52,d*518,188],[x+52,d*481,188]],7,6,2.5);
   box(x,d*447,220,118,21,43,2,6);
   plate([x,d*459,220],mul(X,-d),Z,103,30,43)
  }
  // Large central distribution tubes are visible from below and join the
  // air plenums at both the firing face and the rear damper.
  cyl([x,0,163],98,704,3,Y,26,0,9);
  for(const y of [-289,0,289])cyl([x,y,163],112,48,2,Y,26,84,6)
 }
 // Deep box saddles over the crowns and narrow removable floor segments.
 for(const y of [-425,-192,0,192,425]){
  box(-14,y,360,1693,81,45,2,6);
  box(-14,y,374,1699,108,20,1,4)
 }
 for(let i=0;i<9;i++){
  const x=(i-4)*191;
  box(x,0,top-8,188,949,19,2,4);
  for(const s of sides){
   box(x,435*s,top,175,77,13,1,3);
   plate([x,435*s,top+7.2],X,Y,161,61,25);
   box(x,s*475,top+1,182,12,12,6,2)
  }
 }
 // Hooded vertical junctions blend into the side brickwork and the end
 // rows above the sockets. Leave an open shadow line under the hearth.
 for(const d of sides){
  for(const s of sides){
   const x=d*823;
   base(x,s*411,178,187,2);
   box(x,s*410,181,128,121,318,1,15);
   box(x,s*472,192,104,17,275,2,4);
   box(x,s*482,258,63,10,100,6,3);
   for(let j=0;j<4;j++)box(x,s*486,93+j*20,76,13,9,3,2);
   box(x,s*407,336,191,163,86,2,11)
  }
  box(d*802,0,179,132,728,296,1,13);
  box(d*895,0,359,126,d<0?781:514,28,3,6)
 }
 for(const h of [169,229]){
  pipe([[-828,444,h],[-828,612,h],[831,612,h],[831,445,h]],21,h===169?3:2,3.3,12);
  for(const x of [-598,-249,249,598])cyl([x,612,h],29,24,4,X,18,0,2)
 }
 for(const x of [-454,0,454]){
  pipe([[x,431,150],[x,566,150],[x,566,229],[x,612,229]],11,3);
  box(x,614,197,31,74,119,2,5)
 }
}

function engine(b,top){
 // Continuous upper inertia beam over four pairs of independent, dowelled
 // isolation pads. A full-height shadow gap separates neighbouring piers.
 const centres=[-703,-242,212,668];
 for(const x of centres)for(const s of sides){
  const y=279*s;
  base(x,y,290,293,3);
  oct(x,y,253,251,42,76,48,5);
  oct(x,y,206,214,36,98,25,2);
  for(const d of sides)for(const a of sides){
   const u=x+d*55,v=y+a*53;
   cyl([u,v,137],45,83,1,Z,20,0,6);
   for(const h of [108,164])cyl([u,v,h],48,12,3,Z,20,0,2);
   for(const h of [125,141,154])cyl([u,v,h],47,6,0,Z,20)
  }
  for(const d of sides){
   cyl([x+d*108,y,131],11,127,4,Z,10);
   cyl([x+d*108,y,135],16,27,2,Z,8)
  }
  oct(x,y,245,243,37,201,29,2);
  // Stepped concrete corbels carry the edge of the thinner top slab.
  oct(x,y,272,263,49,247,47,5);
  oct(x,y,308,287,53,276,31,5);
  box(x,s*398,212,179,22,36,1,5);
  plate([x,s*410,212],mul(X,-s),Z,128,26,32);
  box(x,s*407,232,146,17,11,3,2)
 }
 for(const x of centres){
  box(x,0,231,219,498,84,5,18);
  for(const s of sides){
   beam([x,s*317,233],[x-125,s*318,323],108,57,5,7);
   beam([x,s*317,233],[x+125,s*318,323],108,57,5,7)
  }
 }
 oct(-12,0,1746,912,157,326,64,5);
 oct(-12,0,1755,917,161,337,12,3);
 oct(-12,0,1726,882,135,368,33,5);
 // Independent bedplates sit on actual elastic packing beneath the shaft
 // bearings and motor. The inspection covers stop short of the chamfers.
 for(let i=0;i<5;i++){
  const x=-696+i*338;
  box(x,0,373,333,695,18,1,5);
  box(x,0,top-5,331,709,12,3,4);
  for(const s of sides)for(const d of sides)bolt(x+s*138,d*339,top+3,Z,5)
 }
 for(const d of sides)for(let i=-2;i<=2;i++){
  const x=273*i;
  box(x,d*394,375,269,86,19,2,5);
  plate([x,d*394,385.6],X,Y,252,67,25);
  box(x,d*430,378,246,8,11,6,2)
 }
 for(const s of sides){
  const n=s<0?2:1,u=275*n+79;
  // Enclosed side-entry galleries with a curved end cowl over each pipe,
  // different width at the dual inlet and the condensate outlet.
  place([s*865,0,0],Z,s===1?0:PI,()=>{
   extrusion([-12,0,0],Y,Z,[[-u*.5,33],[u*.5,33],[u*.5,267],[u*.5-86,357],[-u*.5+86,357],[-u*.5,267]],152,5,2);
   for(const d of sides){
    box(9,d*(u*.5-14),155,147,43,250,3,9);
    box(6,d*(u*.5+8),177,116,9,170,1,3);
    plate([6,d*(u*.5+14),177],mul(X,-d),Z,102,144,26);
    box(26,d*(u*.5-46),293,192,67,46,2,9);
   }
   for(let j=0;j<n;j++){
    const y=(j-(n-1)/2)*275;
    box(175,y,362,228,228,28,5,11);
    box(137,y,373,137,199,17,2,5);
    plate([137,y,383],X,Y,119,167,25);
    for(const d of sides)box(207,y+d*101,268,160,33,158,5,8);
    for(const d of sides)bolt(238,y+d*80,380,Z,6)
   }
  })
 }
 // Insulated busways follow the generator's side of the bed, then enter a
 // separate low switchgear cubicle between piers, below walkway height.
 const x=437;
 base(x,-425,336,209,2);
 box(x,-427,161,319,181,266,1,14);
 box(x,-509,165,297,35,231,3,9);
 for(const s of sides){
  box(x+s*73,-530,167,141,16,216,s>0?5:2,5);
  serviceDoor(x+s*73,-544,179,121,105,s>0?41:26);
  for(const a of sides)box(x+s*73+a*24,-543,82,26,15,29,a>0?6:1,3)
 }
 box(x,-432,298,348,221,39,2,9);
 plate([x,-544,298],X,Z,231,27,43);
 for(let i=-1;i<=1;i++){
  const y=-425+i*30;
  pipe([[x+139,y,132],[728,y,132],[728,y,292]],11,i?1:3,3,10);
  for(const a of [637,697])cyl([a,y,132],15,17,2,X,14,0,2)
 }
 // Access to the gland circuit is through the open bay at the steam end.
 for(const h of [121,178]){
  pipe([[-705,-306,h],[-705,-463,h],[-137,-463,h],[-137,-306,h]],16,h===121?3:2,3.1,10);
  for(const j of [-604,-349,-216])cyl([j,-463,h],23,24,3,X,14,0,3)
 }
 for(const x of [-578,-309]){
  box(x,-422,221,43,133,92,2,6);
  box(x,-483,153,53,24,127,1,3);
  for(const h of [100,208])bolt(x,-497,h,Y,5)
 }
 for(const x of [-414,0,443]){
  beam([x,276,277],[x,450,333],57,74,2,6);
  box(x,455,327,75,60,53,3,5)
 }
}
module.exports=function steamFoot(b,lift){
 const fire=b.id==='Boiler',top=lift+190;
 if(!fire&&b.id!=='SteamTurbine')throw Error('Unsupported foundation '+b.id);
 for(const end of sides)throats(b,end,fire);
 serviceSupports(fire);
 if(fire)furnace(b,top);else engine(b,top)
};
