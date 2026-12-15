'use strict';
// Foundation coordinates are absolute centimetres; each bolster meets the
// actual working assembly. Only the connector profiles and instrument mounts
// come from the common kit. A port centreline always uses the native pitch.
const M=require('./mesh.cjs');
const {T,PI,X,Y,Z,O,cos,sin,xy,around,box,beam,cyl,rod,ring,plate,turn,place,pipe,sweep,add,mul}=M;
const {port}=require('./hardware.cjs');
const {flange,motor,cartridge}=require('./units4.cjs');
const sides=[-1,1];
const cap=(x,y,z,r=7,c=3)=>cyl([x,y,z],r,Math.round(r*.88),c,Z,6);
const hex=(x,y,z,r=7,c=3)=>cyl([x,y,z],r,Math.round(r*.88),c,Y,6);
const shoe=(x,y,z,w,d,h,c=2,r=7)=>{
 box(x,y,z,w,d,h,c,Math.min(.18*h,7));
 for(let s of sides)for(let t of sides)cap(x+s*(w*.5-2*r),y+t*(d*.5-2*r),z+h*.5+r*.24,r,4);
};
function studs(x,y,z,R=62,n=8,r=7){around(n,t=>cap(x+R*cos(t),y+R*sin(t),z,r),PI/n)}
function grille(x,y,z,w,h,t=1,paint=3){
 box(x,y,z,w,11,h,1,4);
 for(let s of sides){
  box(x+s*(w*.5-8),y-5,z,10,11,h-6,2,1.8);
  for(let d of sides)hex(x+s*(w*.5-8),y-12,z+d*(h*.5-11),4);
 }
 const n=Math.floor((h-8)/13);
 for(let j=0;j<n;j++)box(x,y-8,z+(j-(n-1)/2)*13,w-32,8,6,paint,1.2);
 if(t)box(x,y-12,z,11,11,h-14,2,1)
}
function duct(path,r,c=3){
 pipe(path,r,c,2.3,10);
 for(let [p,q] of [[path[0],path[1]],[path.at(-1),path.at(-2)]]){
  const v=M.unit(M.sub(q,p));
  cyl(add(p,mul(v,r*.87)),1.28*r,2.1*r,1,v,12,0,1.4);
  cyl(add(p,mul(v,1.9*r)),1.39*r,.44*r,4,v,8,0,.6)
 }
}
function stringer(x,y,z,w,d,h,c=2,lip=12){
 box(x,y,z,w,d*.39,h,c,3);
 for(let s of sides)box(x,y,z+s*(h-lip)*.5,w+3,d,lip,c,2);
 const n=Math.ceil(w/190);
 for(let j=0;j<=n;j++)box(x+(w-17)*(j/n-.5),y,z,13,d-4,h-1.86*lip,c,2)
}
function rack(x,y,z,w=166,h=178,paint=6){
 box(x,y,z,w,102,h,1,9);
 box(x,y-47,z,w-12,23,h-15,paint,5);
 plate([x-w*.17,y-59,z+h*.19],X,Z,w*.46,h*.29,41);
 box(x+w*.33,y-62,z,10,11,h*.47,2,2);
 box(x+w*.33,y-71,z,6,13,h*.29,4,2);
 for(let i=0;i<4;i++)box(x-w*.11,y-61,z-h*.28+i*9,w*.55,9,5,2,1);
 for(let d of sides)for(let s of sides)hex(x+d*(w*.5-16),y-59,z+s*(h*.5-17),4,3)
}
function spring(x,y,z,r,h,paint=6){
 const path=[];
 for(let i=0;i<=76;i++){
  const a=T*i/19;
  path.push([x+r*cos(a),y+r*sin(a),z+h*i/76])
 }
 sweep(path,Math.min(h*.083,r*.155),paint,7);
 cyl([x,y,z+h*.5],r*.59,h+3,1,Z,16);
 for(let q of [z,z+h])cyl([x,y,q],r*1.29,13,2,Z,16,0,2)
}
function anchors(b,style){
 // Mount the signal, terminal and desk on small independent switch stands.
 // Route to the machine inside the two ladder uprights, never across them.
 const W=b.w/2,L=b.l/2,mini=b.id==='RidgeRotor';
 const P=[[-L+(mini?153:192),-W+87,93,111],[L-(mini?221:253),-W+95,212,131],[0,W-70,130,118]];
 for(const [i,[x,y,w,d]] of P.entries()){
  if(style==='bench'){
   cyl([x,y,12],Math.min(d*.5,55),24,1,Z,16,0,4);
   cyl([x,y,55],34,74,4,Z,16,0,2);
   shoe(x,y,89,w,d,21,5,5);
   cyl([x,y,35],43,14,2,Z,16)
  }else if(style==='mass'){
   box(x,y,48,w+10,d+2,96,3,12);
   box(x,y,9,w+24,d+7,18,2,4);
   for(let d of sides)box(x+d*(w*.5-8),y,49,13,107,73,1,3);
   shoe(x,y,91,w+5,d+2,18,2,6)
  }else{
   shoe(x,y,10,w+6,d,20,2,5);
   for(let a of sides){
    box(x+a*w*.31,y,53,19,64,72,2,3);
    beam([x+a*w*.31,y-36,21],[x+a*w*.31,y+30,84],21,19,style==='mast'?7:6,2)
   }
   box(x,y,91,w,d-7,22,1,4)
  }
  if(i===1){
   box(x,y+109,89,170,45,39,2,4);
   for(let a of sides)cyl([x+a*61,y+109,109],13,10,3,Z,10)
  }
  if(!mini&&i!==2){
   // Socket the control cable at the nearest load-bearing member. On
   // the racetrack the desk is nearly ten metres from the first saddle.
   const sign=Math.sign(x);
   const [tx,ty]=({
    Cleanbench:[344,-368],Wetassembly:[520,-341],HighMast:[390,-390],
    Filler:[364,-365],OilMill:[784,-399],Accelerator:[651,-474],
    Transmuter:[356,-353],Imprinter:[549,-341]
   })[b.id];
   const u=tx*sign;
   duct([[x,y,68],[x,-W+260,68],[u,-W+260,68],[u,ty,68]],8,1);
   for(let t of [0,.5,1]){
    const X=x+(u-x)*t;
    box(X,-W+260,29,36,48,58,2,4);
    box(X,-W+260,66,25,31,26,3,4)
   }
   box(u,ty,57,57,54,63,2,6)
  }
 }
 if(mini)return;
 // Low mounting bar for feet of the access hardware. The 4 m crossing and
 // the 1.3 m gap at the ladder remain open at their native heights.
 const entry=-L+394,y=-W+11;
 for(let a of sides){
  const x=entry+a*44;
  box(x,y+45,145,18,23,198,2,3);
  box(x,y+86,65,27,118,18,2,3);
  box(x,y+91,35,39,74,70,1,4);
  beam([x,y+51,224],[x,-W+183,383],19,25,2,2)
 }
 const {platforms,ladders}=require('./access.cjs').layout(b);
 const [a,,,d,v]=platforms[0];
 // Each diagonal below the gallery terminates at its own bottom cleat.
 for(let i=0;i<5;i++){
  const x=a+39+(d-a-78)*i/4;
  if(Math.abs(x-entry)<=75)continue;
  box(x,v-10,303,21,27,168,2,3);
  box(x,v-10,241,38,37,34,1,4);
  hex(x,v-31,241,8,3);
  box(x,v-23,376,52,69,23,2,3)
 }
 if(ladders.length===2){
  const [x,Y,,top]=ladders[1],inner=platforms[1][4];
  for(let side of sides){
   const q=x+side*44;
   shoe(q,Y+57,18,70,103,36,2,6);
   box(q,Y+55,top*.5,24,34,top-39,2,3);
   for(let z=465;z<top-40;z+=162){
    box(q,Y+51,z,32,31,28,1,4);
    cyl([q+side*17,Y+54,z],7,6,3,X,6)
   }
   const u=x+side*81;
   beam([q,Y+56,top-313],[u,inner-14,top-222],21,24,2,3);
   box(u,inner-14,top-120,26,22,220,2,3);
   beam([q,Y+55,top-109],[u,inner-14,top-29],19,18,3,2);
   box(q,Y+55,top-24,72,81,18,1,3)
  }
 }
}
function bridges(b,posts,railY,railZ){
 const y=-b.w/2+187;
 for(let x of posts){
  beam([x,railY,railZ],[x,y,364],36,37,2,3);
  box(x,y,368,73,94,34,2,4);
  for(let s of sides)hex(x+s*23,y-48,368,6,3);
 }
}
function portals(b,cover){
 // Local +X is always towards the belt. Keep the first 100 cm of the
 // throat open and key all port fairings to the same rule as InitWorks.
 const L=b.l/2;
 for(let s of sides){
  const belts=b.ports[s===-1?1:2],pipes=b.ports[s===-1?3:4],n=belts+pipes;
  for(let i=0;i<n;i++){
   const y=(i-(n-1)*.5)*Math.min(275,(b.w-230)/Math.max(1,n-1)),fluid=i>=belts;
   port(b,s,i,n,fluid);
   place([s*L,y,0],Z,s===-1?PI:0,()=>{
    const h=fluid?336:307;
    box(-233,0,h*.5+8,178,229,h-13,1,18);
    box(-112,0,14,218,245,24,2,5);
    for(let d of sides){
     box(-115,d*119,(h+23)*.5,137,15,h-24,2,4);
     box(-54,d*117,39,51,25,34,3,3);
     for(let z of [36,h-39]){
      box(-58,d*118,z,39,17,27,2,3);
      cyl([-37,d*118,z],6,9,4,X,6)
     }
    }
    cover(fluid,s,i,h,y,n)
   })
  }
 }
}
// A floating optical table rests on four pneumatic isolators. The filtered
// return plenum hangs from the upper slab, clear of the sealed floor pan.
function optics(b,lift){
 const H=lift+228;
 anchors(b,'bench');portals(b,(fluid,s,i,h)=>{
  box(-169,0,h+23,253,250,51,5,15);
  box(-63,0,h+11,77,237,26,1,5);
  box(-33,0,h+12,23,206,11,13,2);
  for(let d of sides){
   box(-138,d*123,190,163,18,266,5,7);
   box(-76,d*133,192,13,6,186,2,2);
   for(let j=0;j<4;j++)box(-157,d*133,111+19*j,93,6,8,3,1)
  }
  plate([-41,0,h+31],Y,Z,129,20,43)
 });
 // Input cassette transfer bar and end cover under the optics bridge.
 box(-570,0,H-33,172,1067,69,5,14);
 box(0,0,H-26,1152,866,74,2,14);
 box(0,0,H-67,1118,851,21,4,6);
 box(0,0,H-84,1044,794,22,1,4);
 for(let d of sides)for(let s of sides){
  const x=344*d,y=s*368;
  shoe(x,y,16,181,222,32,5);
  cyl([x,y,53],64,61,3,Z,24,0,7);
  cyl([x,y,110],51,88,2,Z,20,0,5);
  for(let j=0;j<7;j++)cyl([x,y,150+j*17],65+4*sin(j*.55),17,1,Z,20,0,4);
  cyl([x,y,268],46,47,4,Z,18);
  cyl([x,y,296],81,27,3,Z,24,0,5);
  box(x,y,321,197,223,27,5,6);
  box(x+d*45,y,365,266,216,86,5,9);
  box(x+d*99,y,398,224,219,21,2,4);
  duct([[x,y,107],[x-d*98,y,107],[x-d*98,y,283],[x-d*153,y,283],[x-d*153,y,310]],5,3)
 }
 for(let s of sides){
  const y=s*301;
  box(0,y,227,413,198,169,5,17);
  box(0,y+s*99,236,399,19,128,1,7);
  for(let j=-1;j<2;j++)place([j*126,y+s*110,239],Z,s<0?0:PI,()=>{
   grille(0,0,0,112,95,0,4);
   box(0,-5,-57,109,10,11,2,2);
   box(-26,-10,-57,52,6,5,13)
  });
  pipe([[-312,y+s*139,100],[-312,y+s*139,71],[312,y+s*139,71],[312,y+s*139,100]],6,3);
  for(let x of [-103,103])box(x,y+s*135,106,15,17,80,2,2)
 }
 for(let d of sides)box(d*465,-429,435,126,118,76,2,8);
 for(let d of sides){
  const x=d*465;
  box(x,-461,452,65,57,95,1,4);
  box(x,-471,519,57,53,39,3,4);
  cyl([x,-473,535],12,15,2,Z,10)
 }
 bridges(b,[-312,0,312],-413,269)
}
// Close the force loop beneath the hydraulic platen. The tie-rod ends
// pass through the box crossheads and terminate in separate pile caps.
function press(b,lift){
 const H=lift+226;
 anchors(b,'mass');
 portals(b,(fluid,s,i,h)=>{
  for(let d of sides){
   beam([-29,d*123,40],[-198,d*123,h+26],29,24,fluid?3:6,3);
   box(-203,d*125,182,62,22,287,1,4);
   cyl([-200,d*135,141],25,13,3,Y,12,0,3);
   hex(-200,d*143,141,14,2)
  }
  box(-151,0,h+19,238,256,42,2,7);
  plate([-31,0,h+20],Y,Z,172,28,32)
 });
 box(0,0,H-31,1382,886,102,2,12);
 box(0,0,H+11,1287,862,29,3,6);
 for(let s of sides){
  const x=520*s;
  box(x,0,128,303,969,248,3,29);
  box(x,0,19,336,1002,38,2,7);
  box(x,0,277,286,924,162,2,18);
  box(x,0,355,352,948,51,6,7);
  for(let d of sides){
   box(x,d*468,182,226,78,293,1,12);
   cyl([x,d*502,175],88,50,2,Y,24,0,8);
   cyl([x,d*532,175],60,33,3,Y,8,0,5);
   cyl([x,d*552,175],34,17,1,Y,14,0,4);
   around(8,t=>hex(x+70*cos(t),d*529,175+70*sin(t),7));
   for(let j of sides){
    box(x+j*126,d*428,211,39,138,335,2,5);
    box(x+j*126,d*498,180,21,15,224,6,3)
   }
   box(739*s,d*262,390,272,218,87,1,8);
   beam([x,d*341,143],[x+214*s,d*341,373],99,98,2,9);
   duct([[x,d*412,321],[x+74*s,d*412,321],[x+74*s,d*229,321],[s*828,d*229,321],[s*828,d*229,521]],18,3)
  }
  const u=828*s;
  turn([u,6,0],Z,[[0,0],[0,148],[51,148],[86,123],[311,119,1],[322,138,3],[412,138],[416,0]],2,20);
  for(let z of [107,244,373])cyl([u,6,z],139,22,6,Z,20,108,3)
 }
 // Two high-pressure accumulators and a return-oil reservoir under the die.
 for(let d of sides){
  box(0,d*261,130,635,204,180,1,17);
  box(0,d*277,51,651,229,34,2,8);
  for(let j of sides){
   const x=173*j;
   box(x,d*311,30,83,181,60,3,6);
   cartridge(x,d*379,69,71,275,6);
   box(x,d*372,354,177,179,33,2,4);
   duct([[x,d*377,224],[j*282,d*377,224],[j*282,d*322,224],[j*411,d*322,224]],11,3)
  }
  box(0,d*376,249,125,121,227,2,7);
  for(let j=0;j<5;j++)box(0,d*441,177+j*35,102,17,17,4,3);
  pipe([[-219,d*389,76],[0,d*389,76],[0,d*389,156]],9,3)
 }
 bridges(b,[-634,-75,504],-448,293)
}

// Short machines use three light outriggers with exposed levelling screws.
// The four longer struts land on a ballast ring with separate bearing caps.
function turbine(b){
 const W=b.w/2,tall=W>400,n=tall?4:3,a=.69*W;
 anchors(b,'mast');
 cyl([0,0,34],W*.478,68,2,Z,tall?12:9,0,6);
 cyl([0,0,16],W*.493,31,1,Z,24,0,4);
 studs(0,0,69,W*.457,n*5,7);
 around(n,t=>place(O,Z,t,()=>{
  if(tall){
   shoe(a,0,13,264,245,26,1,10);
   cyl([a,0,43],116,50,3,Z,8,0,6);
   box(a,0,69,185,152,19,2,3);
   box(438,0,39,327,104,70,2,5);
   for(let s of sides){
    beam([a+46,s*68,72],[300,s*59,182],27,26,2,3);
    box(a,s*60,97,135,32,84,2,6);
    for(let j of sides)cap(a+j*78,s*71,72,10);
    hex(a,s*89,92,17)
   }
  }else{
   stringer(207,0,47,241,96,61,2,10);
   cyl([a,0,9],69,18,1,Z,8,0,3);
   cyl([a,0,36],35,43,4,Z,16);
   for(let z of [25,45,67])cyl([a,0,z],51,13,2,Z,6);
   for(let s of sides){
    box(a,s*33,83,69,23,56,2,5);
    hex(a,s*46,89,13);
    beam([123,s*105,46],[a,s*35,56],18,19,7,2)
   }
  }
  cyl([a,0,92],19,tall?174:97,4,Y,14)
 }),PI/4);
 const r=W*.624;
 cyl([0,0,74],r+46,30,2,Z,24,r-47,4);
 ring([0,0,76],Z,r+48,8,7,48);
 around(tall?12:6,t=>place(O,Z,t,()=>{
  box(r-12,0,38,85,78,76,2,7);
  beam([r+14,0,92],[.35*W,0,147],26,43,1,3);
  box(r+21,0,130,55,86,94,2,6);
  for(let d of sides)cap(r+18,d*53,92,6)
 }));
 const x=-W*.52,y=-W*.42,top=tall?344:302;
 rack(x,y,top*.5+42,tall?187:121,top-71,6);
 box(x,y,53,tall?193:127,133,106,2,6);
 if(tall){
  for(let s of sides){
   rack(0,s*398,157,355,189,2);
   for(let j=-5;j<=5;j++)box(j*29,s*461,185,12,77,128,3,3);
   for(let z of [124,242])duct([[-234,s*381,z],[-234,s*477,z],[219,s*477,z],[219,s*381,z]],12,17);
   box(s*383,0,116,171,372,113,2,11);
   for(let i=-1;i<2;i++){
    const X=s*404,Y=i*114;
    cyl([X,Y,214],45,109,1,Z,18,0,5);
    for(let h=0;h<5;h++)cyl([X,Y,181+17*h],49,8,4,Z,16,0,2);
    duct([[X,Y,258],[X,Y,317],[s*224,Y,317],[s*224,Y,214]],11,3)
   }
  }
  for(let s of sides)beam([s*392,-391,94],[s*405,-449,242],48,41,2,5);
  bridges(b,[-405,-131,128,405],-442,231)
 }
}
// A wash-down filling line uses a shallow split catch pan. Two sloping
// sumps drain into a low receiver with the sanitary couplings exposed.
function filler(b,lift){
 const H=lift+196;
 anchors(b,'bench');
 portals(b,(f,s,i,h)=>{
  box(-176,0,h+20,286,257,46,5,12);
  for(let d of sides){
   box(-137,d*129,170,39,11,260,4,3);
   box(-95,d*129,231,39,11,126,5,3);
   cyl([-135,d*129,310],8,70,3,Z,12)
  }
  box(-60,0,h+39,32,201,14,f?20:2,3)
 });
 box(0,0,H-39,1118,588,94,3,17);
 box(0,0,H-19,1154,610,23,5,7);
 for(let s of sides){
  stringer(0,s*255,H-46,1063,84,84,5);
  for(let d of sides){
   const x=s*364,y=d*365;
   shoe(x,y,12,139,113,24,3);
   beam([x,y,21],[x*.88,y*.65,332],56,55,4,6);
   beam([x,y*.93,97],[x*.47,y*.67,314],29,32,3,4);
   box(x*.88,y*.68,313,133,97,51,5,8);
   box(x,y,46,68,71,51,2,5);
   for(let j of sides)hex(x+j*19,y-37,45,6);
   duct([[x*.91,y*.66,350],[x*.91,y*.66,258],[s*117,y*.66,258],[s*117,d*139,258],[s*117,d*139,140]],13,4)
  }
  turn([s*131,0,0],Z,[[173,0],[173,39],[208,51],[285,142,4],[318,142],[318,0]],3,18);
  cyl([s*131,0,205],65,12,2,Z,18);
  box(s*299,0,113,52,294,216,3,9);
  shoe(s*299,0,14,109,371,28,1)
 }
 cyl([0,0,124],104,695,20,X,24,0,14);
 for(let s of sides){
  cyl([s*345,0,124],91,29,3,X,24,0,6);
  for(let x of [221,324])cyl([s*x,0,124],111,22,4,X,24,92,3);
  duct([[s*331,0,124],[s*418,0,124],[s*418,152,124],[s*531,152,124]],18);
  cyl([s*418,76,124],31,22,4,Y,8,0,4)
 }
 duct([[-189,-65,130],[-189,-164,130],[189,-164,130],[189,-65,130]],16,3);
 for(let x of [-86,86]){
  cyl([x,-164,130],25,19,2,X,8);
  cyl([x,-164,163],10,58,4,Z);
  box(x,-164,194,63,18,10,6,3)
 }
 bridges(b,[-321,0,321],-275,312)
}
// A two-piece oil mill casting on sleds, with service hatches on the drive
// side and the circulating oil filters on the opposite side.
function oilmill(b,lift){
 const H=lift+196;
 anchors(b,'oil');
 portals(b,(f,s,i,h)=>{
  box(-170,0,h+15,271,258,41,6,6);
  for(let d of sides){
   box(-167,d*126,175,166,17,269,2,3);
   for(let j=0;j<=5;j++)box(-153,d*134,84+j*31,115,6,13,3,2);
   beam([-39,d*123,36],[-83,d*123,311],27,22,6,3)
  }
  plate([-34,0,h+17],Y,Z,202,29,32)
 });
 box(0,0,H-57,1845,841,126,2,15);
 box(0,0,H-117,1761,783,31,6,6);
 for(let d of sides){
  shoe(0,d*301,20,1842,393,40,1,10);
  stringer(0,d*381,64,1803,226,73,3,15);
  box(0,d*253,165,1721,263,179,2,16);
  for(let i=-3;i<=3;i++){
   const x=i*262;
   beam([x,d*475,78],[x,d*389,324],59,56,2,7);
   beam([x,d*501,76],[x,d*416,315],19,20,3,2);
   box(x,d*445,101,96,117,29,2,5);
   for(let t of sides)cap(x+t*32,d*486,117,8,4);
   box(x,d*413,H-42,94,47,81,2,6);
   hex(x,d*441,H-42,18)
  }
 }
 for(let i=0;i<6;i++){
  const x=(i-2.5)*262;
  rack(x,-368,194,203,167,i===2||i===3?6:2);
  grille(x,-431,241,176,54,0);
  cartridge(x,405,93,71,186,6);
  duct([[x,414,262],[x,414,317],[x,487,317],[x,487,249]],9,4);
  cyl([x,487,225],32,64,1,Z,12,0,4)
 }
 for(let z of [144,228])duct([[-784,381,z],[-784,488,z],[784,488,z],[784,381,z]],11,3);
 for(let s of sides)box(s*898,0,249,134,579,207,2,17);
 bridges(b,[-784,-262,262,784],-414,267)
}

// The accelerator service channels have the same two tangent points as
// the magnet path. Saddles are radial on bends and on the normal elsewhere.
function accelerator(b,lift){
 const H=lift+196;
 anchors(b,'mass');
 portals(b,(f,s,i,h)=>{
  box(-211,0,h+13,329,252,42,2,8);
  for(let d of sides){
   box(-121,d*126,175,66,17,287,5,4);
   for(let j=0;j<4;j++)box(-142,d*135,85+j*54,71,5,26,20,1)
  }
  box(-49,0,h+15,20,214,23,5,3);
  box(-38,0,h+14,9,161,8,13,2);
  box(-417,0,205,258,216,244,2,11);
  for(let u=0;u<5;u++)box(-337-u*38,0,219,21,224,257,3,4)
 });
 function seat(){
  shoe(0,0,23,222,327,46,2,10);
  box(0,0,118,191,271,161,3,19);
  box(0,0,204,216,309,32,1,7);
  box(0,0,256,119,186,92,20,6);
  box(0,0,H-64,235,301,129,2,14);
  for(let s of sides){
   box(0,s*143,122,132,29,91,1,4);
   for(let i=-1;i<2;i++)box(i*40,s*162,121,14,21,72,3,2);
   for(let d of sides){
    cyl([s*80,d*115,257],18,88,4,Z,10);
    for(let z of [229,273])cyl([s*80,d*115,z],27,25,2,Z,6)
   }
   box(0,s*148,H-51,207,21,63,20,7);
   box(0,s*159,H-51,75,8,14,13,2);
   for(let d of sides)hex(d*81,s*162,H-51,11,3)
  }
 }
 for(let s of sides){
  for(let d of sides)place([d*(s<0?303:314),s*518,0],Z,0,seat);
  for(let i=0;i<4;i++){
   const u=(i+.5)*PI/4;
   place([s*(452+518*sin(u)),-518*cos(u),0],Z,s*u,seat)
  }
  stringer(0,518*s,334,909,214,105,2,16);
  // Each return makes a half turn before entering the next straight.
  for(let [r,z,wire,c] of [[518,332,61,2],[628,307,28,4],[667,274,16,17],[672,235,13,3],[384,296,34,1]]){
   const arc=Array.from({length:33},(_,i)=>[s*(452+r*sin(i*PI/32)),-r*cos(i*PI/32),z]);
   sweep(arc,wire,c,12);
   cyl([0,s*r,z],wire,913,c,X,12);
   for(let k of [0,3,8,13,16]){
    const u=k*PI/16;
    cyl(arc[2*k],wire+6,21,2,[s*cos(u),sin(u),0],12,wire-4,1)
   }
  }
  // Generator rails span the central two RF modules.
  const x=s*384;
  box(x,0,344,427,551,115,2,14);
  for(let d of sides){
   const y=d*177;
   shoe(x,y,18,382,161,36,2,9);
   box(x,y,176,328,121,294,1,11);
   for(let i=-3;i<=3;i++)box(x+39*i,y,167,17,141,211,3,3);
   box(s*127,d*455,375,182,268,54,2,7);
   beam([x,y,108],[s*108,d*431,360],54,48,20,5)
  }
  beam([s*305,-646,77],[s*305,-1011,367],31,42,3,3);
  box(s*305,-843,31,109,396,62,2,9);
  box(s*305,-978,154,67,72,243,2,6);
  box(s*305,-977,294,81,98,101,1,6)
 }
 bridges(b,[-752,-305,305,752],-648,294)
}
// Load from the four yokes closes through a preloaded four-arm spider.
// Large hydraulic buffers sit below the bearings, away from the lock lines.
function transmuter(b,lift){
 const H=lift+196;
 anchors(b,'mass');
 portals(b,(f,s,i,h)=>{
  box(-192,0,h+22,298,258,53,2,7);
  for(let d of sides){
   box(-123,d*126,174,115,19,299,6,5);
   cyl([-112,d*130,170],46,16,3,Y,8,0,3);
   hex(-112,d*139,170,23,1);
   for(let z of [74,267])hex(-106,d*138,z,12,2)
  }
  plate([-42,0,h+24],Y,Z,186,32,32)
 });
 turn(O,Z,[[0,0],[0,345],[44,345],[93,296],[194,265,1],[316,247,3],[337,286,2],[H,286],[H,0]],2,24);
 studs(0,0,47,322,20,13);
 for(let z of [130,170,210,250,290])cyl([0,0,z],282,26,17,Z,24,238,5);
 for(let s of sides){
  box(s*754,0,325,464,521,149,2,14);
  box(s*497,0,360,458,539,74,3,11);
  box(s*689,0,170,394,438,222,1,11);
  box(s*713,0,47,427,463,94,2,6);
  for(let d of sides){
   const x=356*s,y=353*d;
   beam([s*140,d*140,81],[x,y,81],175,139,2,8);
   shoe(x,y,21,291,304,42,2,11);
   turn([x,y,0],Z,[[34,0],[34,124],[68,124],[107,93],[146,93,1],[148,68],[299,68,4],[305,101,1],[338,101],[338,0]],2,18);
   for(let h of [117,151,289])cyl([x,y,h],108,20,6,Z,18,61,4);
   for(let j of sides)for(let k of sides){
    const X=x+j*85,Y=y+k*85;
    cyl([X,Y,194],13,311,4,Z,12);
    for(let h of [57,302])cyl([X,Y,h],21,32,2,Z,6)
   }
   box(x+s*51,y,H-44,357,233,89,2,8);
   box(x,d*468,H-47,203,21,60,6,5);
   for(let j of sides)hex(x+j*72,d*482,H-48,13);
   beam([x+52*s,y,83],[x+188*s,y,327],78,81,2,6);
   const u=616*s,v=337*d;
   shoe(u,v,21,174,183,42,2);
   cartridge(u,v,42,69,264,6);
   duct([[u,v,291],[u,v,357],[u,d*411,357],[x,d*411,357]],13,3);
   duct([[u,v,121],[u,d*464,121],[x,d*464,121],[x,y,121]],15,4);
   for(let z of [148,199,250])duct([[s*205,d*136,z],[s*433,d*136,z],[s*433,d*203,z],[s*526,d*203,z]],12,17)
  }
  box(0,s*323,292,422,211,159,1,13);
  place([0,s*431,291],Z,s<0?0:PI,()=>grille(0,0,0,383,106,1,17));
  box(0,s*324,H-35,433,243,68,2,10)
 }
 bridges(b,[-540,-129,129,540],-433,351)
}
// Isolate the gantry rails from vacuum pump vibration. The long central
// waveguide passes between the two locks and is suspended below the table.
function imprinter(b,lift){
 const H=lift+196;
 anchors(b,'bench');
 portals(b,(f,s,i,h)=>{
  box(-169,0,h+15,255,262,39,5,9);
  for(let d of sides){
   box(-145,d*124,162,101,22,293,20,6);
   for(let j=0;j<4;j++)box(-107,d*131,85+j*48,13,11,31,4,2)
  }
  for(let j=-2;j<=2;j++)box(-43,j*41,h+19,26,28,9,j===0?13:2,1);
  box(-323,0,183,147,186,226,2,12)
 });
 box(0,0,335,1707,454,129,1,18);
 box(0,0,390,1689,478,21,4,6);
 for(let s of sides){
  const x=s*549;
  box(x,0,34,363,906,68,3,11);
  box(x,0,324,479,514,151,2,14);
  box(x,0,224,319,414,77,20,13);
  box(x,0,135,292,336,177,1,9);
  for(let d of sides){
   const y=d*341;
   shoe(x,y,67,347,288,39,1,11);
   box(x,y,149,267,226,147,3,14);
   box(x,y,218,262,239,28,2,7);
   for(let a of sides){
    const q=x+a*68;
    spring(q,y,240,42,75,4);
    cyl([q,y,317],63,27,20,Z,18,0,4)
   }
   box(x,y,H-39,287,231,79,20,12);
   for(let a of sides)hex(x+a*96,d*457,H-42,12);
   box(x,d*455,H-42,131,17,32,1,4);
   box(x,d*464,H-42,112,6,7,13,1);
   duct([[x,d*383,332],[x,d*499,332],[x+s*180,d*499,332],[x+s*180,d*372,332],[x+s*180,d*372,98],[x,d*372,98]],11,1);
   box(s*729,d*362,176,56,54,162,5,8)
  }
  shoe(0,s*261,20,627,197,40,2,9);
  for(let i=-1;i<2;i++){
   const u=i*194;
   cartridge(u,s*268,39,76,156,20);
   duct([[u,s*279,195],[u,s*279,261],[u,s*171,261],[u,s*171,333]],16,4)
  }
  stringer(0,s*303,343,960,121,86,2);
  for(let z of [211,247,283]){
   const y=s*391;
   duct([[-425,s*319,z],[-425,y,z],[425,y,z],[425,s*319,z]],11,z===247?17:3);
   for(let j=-2;j<=2;j++)cyl([178*j,y,z],16,19,1,X,8)
  }
  for(let i=-2;i<=2;i++){
   box(178*i,s*391,267,16,42,165,2,3);
   box(178*i,s*374,336,38,96,39,20,6);
   hex(178*i,s*421,338,7)
  }
 }
 bridges(b,[-549,-178,178,549],-414,326)
}
const plans={Cleanbench:optics,Wetassembly:press,RidgeRotor:turbine,HighMast:turbine,Filler:filler,OilMill:oilmill,Accelerator:accelerator,Transmuter:transmuter,Imprinter:imprinter};
module.exports=(b,lift)=>plans[b.id](b,lift);
