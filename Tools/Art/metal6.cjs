'use strict';
// Ground steel in absolute cm. Existing production rigs retain their local datums.
// Each conveyor throat is the standard connection casting; the load path, feed
// transition and support behind it belong to the machine.
const {PI,T,X,Y,Z,O,cos,sin,mul,around,place,box,beam,cyl,rod,pipe,sweep,ring,turn,plate}=require('./mesh.cjs');
const {port,extrusion,serviceDoor}=require('./hardware.cjs');
const pair=[-1,1];
function shoes(x,y,w,d,mat=2){
 box(x,y,9,w,d,18,1,4);
 box(x,y,24,w-7,d-7,19,mat,5);
 for(let s of pair)for(let t of pair){
  const p=[x+s*(w/2-19),y+t*(d/2-19)];
  cyl([...p,35],10,5,1,Z,12);
  cyl([...p,41],7,10,4,Z,6)
 }
}
function seat(x,y,z,w,d,c=3){
 box(x,y,z-13,w,d,29,c,6);
 for(let s of pair)for(let t of pair)cyl([x+s*(w/2-14),y+t*(d/2-14),z+4],5,7,1,Z,6)
}
function access(b){
 // Independent instrument stands, controls and junction pedestal. Short
 // machines attach to the castings. Long machines span the inspection aisle.
 const L=b.l/2,W=b.w/2,A=-L+(L>400?192:153),B=L-(L>400?253:221);
 for(const [x,y,w,d] of [[A,87,96,94],[B,95,221,122],[0,70,131,107]]){
  const side=x===0?1:-1,p=side*(W-y);
  box(x,p,8,w+23,d+20,16,1,5);
  box(x,p,49,w-16,d-17,72,2,11);
  box(x,p,91,w,d,19,3,4);
  for(let e of pair){
   box(x+e*(w/2-17),p+side*(d/2-11),49,10,19,59,6,2);
   cyl([x+e*(w/2-5),p+side*(d/2-2),20],6,9,4,Z,6)
  }
 }
 for(let d of pair){
  box(B+d*61,-W+176,68,47,84,77,1,6);
  cyl([B+d*61,-W+203,104],17,15,3)
 }
 // Cabling bridges the clearance between the machine and its cabinets.
 // Keep each run above the floor and below the back of the enclosures.
 for(let [x,y,x1,y1] of [
  [A,-W+87,A*.91,W<800?-124:W===800?-208:-695],
  [B,-W+170,B*.87,W<800?-95:W===800?-164:-710],
  [0,W-76,0,W<800?184:W===800?111:711]
 ]){
  beam([x,y,48],[x1,y1,48],61,46,2,4);
  for(let r of pair){
   rod([x+r*15,y,76],[x1+r*15,y1,76],8,r===1?1:3);
  }
  for(let f of [.18,.54,.83]){
   const xx=x+(x1-x)*f,yy=y+(y1-y)*f;
   box(xx,yy,74,63,17,24,1,3,Math.atan((x-x1)/(y1-y)));
   cyl([xx,yy,88],5,6,4,Z,6)
  }
 }
 if(W>=800){
  // Back the cleats of the projecting grating, leaving the ladder face open.
  box(0,-W+204,243,b.l-446,49,48,2,5);
  box(0,-W+203,269,b.l-442,57,10,3,2);
  // Each ladder return bolts to a stringer behind the rungs. The lower
  // feet bear on grade and tie directly into the gallery channel.
  const entry=-L+394;
  for(let d of pair){
   const x=entry+44*d;
   box(x,-W+67,13,53,75,26,1,5);
   box(x,-W+64,202,29,35,365,2,4);
   beam([x,-W+65,106],[x,-W+208,239],19,23,3,3);
   for(let z of [65,227])box(x,-W+53,z,39,19,31,6,3)
  }
  for(let x of [A+72,B-76]){
   box(x,-W+202,138,55,55,199,2,6);
   beam([x<0?A:x,-W+92,81],[x,-W+203,221],31,31,3,3);
   box(x,-W+204,47,75,84,38,1,5);
   box(x,-W+204,16,99,96,32,2,4)
  }
 }
}
// A pair of shouldered jaws encloses the connector. X is outward, the
// conveyor keep-out reaches 100 cm back from the snap.
function sockets(b,draw){
 const [,si,so,fi,fo]=b.ports;
 for(let s of pair){
  const belts=s<0?si:so,n=belts+(s<0?fi:fo);
  for(let i=0;i<n;i++){
   const fluid=i>=belts;
   const {y,support}=port(b,s,i,n,fluid);
   place([s*b.l/2,y,0],Z,s<0?PI:0,()=>require('./mesh.cjs').across(support,()=>{
    box(-99,0,14,182,243,16,2,4);
    box(-176,0,146,134,224,268,1,14);
    for(let d of pair){
     box(-70,121*d,149,101,17,262,2,5);
     for(let z of [42,251])cyl([-18,121*d,z],5,7,4,X,6)
    }
    draw(s,i,y,fluid)
   }))
  }
 }
}
function cheek(d,outline,paint=6,y=133,thickness=11){
 const shape=outline.map(([x,z])=>[-d*x,z]);
 extrusion([0,d*y,0],mul(X,-d),Z,d>0?shape.reverse():shape,thickness,2,paint)
}
function vents(x,y,z,w,count,sign=1,hot=false){
 const h=count*17+12;
 box(x,y,z,w,12,h,1,5);
 for(let i=0;i<count;i++){
  const p=z+17*(i-(count-1)/2);
  if(hot)box(x,y-sign*7,p,w-16,3,8,14);
  beam([x-w*.43,y-sign*10,p+4],[x+w*.43,y-sign*10,p+4],11,6,3,1)
 }
}
const foundations={
 Breaker(b,lift){
  sockets(b,()=>{
   shoes(-250,0,235,289);
   for(let t of pair){
    cheek(t,[[-261,39],[-42,39],[-42,111],[-198,297],[-261,297]]);
    beam([-58,t*132,65],[-269,t*132,320],27,22,3,4);
    for(let u of [0,1,2])cyl([-93-49*u,t*145,73+59*u],7,10,1,Y,6)
   }
   box(-324,0,174,237,248,251,2,22);
   box(-325,0,285,217,270,56,6,9);
   plate([-346,0,313.4],X,Y,133,201,25)
  });
  // Two steep discharge cheeks under the toothed rolls. The upper edge
  // ends below the teeth. The shaft housings sit on laminated isolators.
  for(let d of pair){
   beam([d*357,0,326],[d*145,0,104],435,24,3,6);
   box(0,d*213,192,634,29,242,2,15);
   box(0,d*247,316,735,69,69,1,9);
   for(let s of pair){
    const x=s*161,y=d*266;
    shoes(x,y,233,192);
    turn([x,y,32],Z,[[0,0],[0,79],[32,79],[49,62,3],[132,52],[145,72,1],[158,72],[159,0]],2);
    for(let i=0;i<4;i++){
     cyl([x,y,197+24*i],65,17,1);
     cyl([x,y,209+24*i],69,8,i===3?6:3)
    }
    seat(x,y,lift+196,203,128,6);
    box(x,y,315,144,110,75,2,8);
    for(let e of pair)rod([x+e*66,y,151],[x+e*66,y,349],8,4);
    box(x,d*318,316,101,13,47,2,4);
    for(let q of pair)cyl([x+q*37,d*326,316],8,10,3,Y,6)
   }
   box(d*424,0,336,198,398,57,2,10)
  }
  box(0,0,68,872,249,105,1,12)
 },
 Hearth(b,lift){
  sockets(b,()=>{
   for(let d of pair){
    cheek(d,[[-129,21],[-23,21],[-23,232],[-80,284],[-129,284]],3);
    box(-64,d*130,144,37,20,122,6,4);
    for(let z of [102,187])cyl([-63,d*141,z],6,7,1,Y,6)
   }
   box(-101,0,317,117,256,27,2,7);
   plate([-41,0,317],Y,Z,134,15,32)
  });
  turn(O,Z,[[0,0],[0,264],[26,264],[40,245,3],[55,240],[81,216],[259,203,1],[291,230],[323,247],[lift+183,242,3],[lift+183,0]],2,36);
  // Refractory vault, separate iron stave retainers and forced-draught grilles.
  for(let t of [-1,1])for(let i=-2;i<=2;i++)place(O,Z,t*PI/2+i*.325,()=>{
   box(211,0,166,27,63,184,17,6);
   for(let j=0;j<5;j++)box(228,0,99+j*35,12,59,31,29,3);
   box(235,32,175,28,12,218,2,3);
   for(let z of [104,245])cyl([250,32,z],6,7,4,X,6);
   if(i===0)place([236,0,157],Z,PI/2,()=>vents(0,0,0,64,5,1,true))
  });
  for(let z of [77,270,308])cyl([0,0,z],249,18,z===270?6:3,Z,32,202,3);
  for(let s of pair){
   cyl([-176,171*s,311],59,65,2);
   ring([-176,171*s,329],Z,55,7,3)
  }
  beam([130,-182,178],[156,-298,321],51,49,2,6);
  seat(156,-295,337,103,82)
 },
 Rollstand(b,lift){
  sockets(b,()=>{
   box(-271,0,191,273,250,278,2,14);
   for(let d of pair){
    cheek(d,[[-382,52],[-66,52],[-66,220],[-148,285],[-382,285]],3);
    vents(-180,132*d,170,141,7,-d);
    beam([-331,d*137,284],[-93,d*137,284],24,18,6,3)
   }
   seat(-257,0,339,311,312)
  });
  // Continuous stretchers on separate chocks. The oil pan hangs below
  // the pass line, with the screw-down hydraulics along the outside.
  box(0,0,70,977,380,73,1,12);
  for(let d of pair){
   const y=d*201;
   box(0,y,47,1220,117,68,2,10);
   box(0,y,248,1012,109,123,2,12);
   box(0,y,191,1040,131,24,3,4);
   box(0,y,303,1002,137,26,3,4);
   for(let j=-6;j<=6;j++){
    box(j*69,d*262,244,26,33,85,1,3);
    cyl([j*69,d*279,245],8,9,4,Y,6)
   }
   for(let s of pair){
    shoes(s*313,y,310,174);
    box(s*313,y,117,243,119,161,2,16);
    box(s*313,d*268,124,209,23,84,6,7);
    for(let u of pair)cyl([s*313+u*83,d*282,124],9,11,3,Y,6);
    seat(s*213,y,lift+140,299,126,2);
    beam([s*379,y,192],[s*604,y,45],57,82,2,6)
   }
   for(let j of pair){
    const x=j*177;
    rod([x,d*253,151],[x,d*302,151],31,2);
    cyl([x,d*298,151],28,61,3,X);
    pipe([[x,d*300,151],[x,d*300,76],[j*70,d*300,76],[j*70,d*240,76]],7,1)
   }
   cyl([0,d*299,151],15,338,4,X);
   cyl([-66,d*299,151],23,176,6,X);
   for(let x of [-140,6])cyl([x,d*299,151],26,13,2,X)
  }
 },
 Toolbench(b,lift){
  sockets(b,()=>{
   for(let d of pair){
    cheek(d,[[-224,34],[-57,34],[-38,120],[-38,261],[-110,311],[-224,311]],6);
    for(let j=0;j<3;j++)box(-84-25*j,d*136,183,14,9,99,2,3);
    box(-197,d*137,185,19,15,170,3,3)
   }
   box(-105,0,311,148,284,26,3,5);
   for(let d of pair)box(-99,d*110,328,159,35,16,1,3)
  });
  shoes(-9,-15,530,395);
  // Cantilever cast knee. The sump steps down below the spindle and
  // carries the removable swarf drawers on the operator side.
  extrusion([0,-148,0],X,Z,[[-201,24],[94,24],[210,271],[165,337],[-226,337]],320,2);
  box(0,1,324,579,425,37,1,12);
  box(-10,4,343,547,402,21,3,6);
  for(let d of pair){
   box(-8,d*200,353,563,24,22,6,4);
   for(let i=-4;i<=4;i++)cyl([i*59,d*201,366],5,5,1,Z,6);
   for(let j of pair){
    const x=d*207,y=155*j;
    cyl([x,y,91],32,124,2);
    cyl([x,y,191],18,141,4);
    for(let k=0;k<4;k++)cyl([x,y,155+k*11],22,6,1);
    cyl([x,y,265],31,94,3)
   }
  }
  box(-85,-205,169,214,131,275,1,12);
  for(let i=0;i<3;i++){
   const z=93+79*i;
   box(-86,-273,z,194,19,71,i?2:6,6);
   plate([-128,-283,z],X,Z,57,23,43);
   pipe([[-81,-280,z],[-81,-303,z],[-18,-303,z],[-18,-280,z]],4,4)
  }
  for(let i=0;i<4;i++)box(-79,-248+i*26,312,193-i*7,21,14,3,3);
  cyl([-127,213,161],45,234,1);
  for(let z of [63,254])cyl([-127,213,z],49,23,6);
  pipe([[-127,213,244],[-127,213,293],[-127,142,293]],9,3)
 },
 Fittingtable(b,lift){
  sockets(b,(s,i,y)=>{
   for(let d of pair){
    cheek(d,[[-254,31],[-66,31],[-28,76],[-28,233],[-126,286],[-254,286]],i%2?3:6);
    box(-60,d*131,146,29,10,110,1,4);
    for(let z of [105,187])cyl([-60,d*138,z],6,9,4,Y,6)
   }
   const u=s<0?-450:-435,v=-s*y*.49;
   beam([-177,0,155],[u,v,230],201,214,2,19);
   beam([-208,0,277],[u,v,343],197,33,3,5);
   for(let d of pair)beam([-188,d*115,262],[u,v+d*99,337],16,18,6,2)
  });
  // Comb feeder on the input side, open indexing ring on the operator
  // side. The six pawls bear on the underside of the turntable.
  box(-615,0,24,262,1102,40,2,8);
   box(-565,0,327,151,1101,58,2,8);
  box(-460,0,388,236,1081,69,1,9);
  for(let i=-2;i<=2;i++){
   const y=i*274;
   box(-608,y,173,203,17,287,2,6);
   box(-648,y,344,45,27,30,6,4)
  }
  for(let y of [-503,0,503])shoes(-554,y,195,174);
  shoes(543,0,326,310);
  turn(O,Z,[[0,0],[0,268],[41,268],[65,228,3],[234,207],[264,251],[281,291],[308,291,1],[308,0]],2,36);
  for(let z of [283,359,401])cyl([0,0,z],z===283?360:392,43,z===401?2:3,Z,40,z===283?194:209,4);
  around(36,t=>place(O,Z,t,()=>box(349,0,318,64,31,46,1,3)));
  around(6,t=>place(O,Z,t,()=>{
   shoes(315,0,174,162);
   beam([230,0,59],[318,0,253],103,86,2,6);
   box(336,0,202,121,102,182,2,9);
   box(395,0,215,30,125,204,6,6);
   cyl([409,0,211],41,27,1,X);
   cyl([423,0,211],27,14,3,X,12);
   cyl([432,0,211],16,13,1,X,6);
   for(let u of pair)cyl([412,0,211+u*71],9,12,4,X,6)
  }),PI/6);
  for(let d of pair){
   box(210,d*409,337,246,143,102,2,10);
   seat(210,d*409,379,281,168,3);
   beam([166,d*296,110],[203,d*414,310],71,93,2,5);
   box(-304,d*518,402,552,65,44,2,4);
   beam([-348,d*385,294],[-129,d*515,391],42,39,3,5)
  }
  for(let x of [-399,395])beam([x,-597,250],[x*.63,-422,340],32,39,3,3)
 },
 Shaker(b,lift){
  sockets(b,(s,i,y)=>{
   for(let d of pair){
    cheek(d,[[-262,21],[-61,21],[-34,95],[-127,285],[-262,285]]);
    beam([-57,d*126,51],[-243,d*126,224],26,27,3,3)
   }
   box(-303,0,156,233,220,218,2,11);
   box(-241,0,28,432,243,39,3,7);
   beam([-186,0,283],[-321,0,326],225,34,6,5)
  });
  // The two tapered collection bins end above separate discharge belts.
  // Each spring winds around a damper with clearance between every turn.
  for(let s of pair){
   const y=137.5*s;
   box(0,y,113,845,226,132,1,16);
   extrusion([414,y,0],Y,Z,[[-93,148],[93,148],[136,327],[-136,327]],828,2,3);
   box(0,y,330,853,265,34,6,6);
   for(let u of pair){
    const x=u*403,q=s*347;
    shoes(x,q,207,214);
    cyl([x,q,72],82,87,2);
    cyl([x,q,119],89,20,3);
    cyl([x,q,213],28,192,1);
    cyl([x,q,252],20,193,4);
    const path=[];
    for(let i=0;i<=144;i++){
     const a=T*i/24;
     path.push([x+60*cos(a),q+60*sin(a),129+196*i/144])
    }
    sweep(path,12,7,10);
    cyl([x,q,328],87,25,3);
    box(x,q,356,143,143,42,2,7);
    beam([x,q,78],[x*.8,s*147,90],72,74,2,6);
    beam([x,q,356],[x*.86,s*230,336],44,51,2,4)
   }
   for(let j=-2;j<=2;j++)beam([j*157,s*209,149],[j*157,s*281,331],17,21,3,3)
  }
  box(0,-443,367,875,96,47,2,6);
  for(let s of pair){
   // Separate rigid frame for the stationary hood and the motor-side
   // screen shroud. Moving screens travel inside the four corner posts.
   for(let d of pair){
    const x=403*s,y=477*d;
    seat(x,y,361,223,133);
    box(x,y,287,112,90,139,2,11);
    beam([x,d*379,76],[x,y,254],69,70,2,7);
    beam([x,y,319],[s*687,d*338,477],48,46,2,4);
    box(s*676,d*341,508,60,72,69,6,6);
    cyl([s*708,d*341,506],14,12,1,X,6)
   }
   box(s*622,0,461,176,719,35,2,6);
   for(let d of pair){
    beam([s*622,d*92,307],[s*622,d*298,453],54,44,3,4);
    box(s*622,d*106,387,121,97,127,1,9);
    box(s*622,d*102,396,138,122,18,6,3)
   }
  }
  for(let x of [-373,373])beam([x,-601,246],[x,-431,365],35,37,3,4);
  seat(274,512,289,462,188);
  for(let x of [122,424]){
   shoes(x,515,144,163);
   box(x,515,150,87,97,246,2,7);
   beam([x,516,101],[x,266,257],39,55,6,4)
  }
 },
 Alloypot(b,lift){
  sockets(b,(s,i,y)=>{
   for(let d of pair){
    cheek(d,[[-288,48],[-77,48],[-41,92],[-41,238],[-76,275],[-288,275]],2);
    for(let j=0;j<4;j++)box(-102-41*j,d*132,156,19,15,176,6,4)
   }
   box(-252,0,159,254,225,231,2,13);
   box(-199,0,29,301,252,37,3,6);
   for(let d of pair)cyl([-169,d*113,315],11,197,3,X);
   box(-240,0,308,284,215,47,1,7)
  });
  // Refractory stools with paired copper bus bars. The shared tapping
  // trench and the two rear filter pedestals stay below the tilting bowls.
  for(let d of pair){
   const x=d*252;
   shoes(x,16,472,646);
   box(x,61,191,401,478,311,2,24);
   box(x,-77,306,447,316,104,17,12);
   seat(x,-76,lift+192,464,345,3);
   box(x,254,355,401,273,47,1,8);
   cyl([x,370,203],105,360,2,Z,20);
   for(let z of [36,267,363])cyl([x,370,z],125,37,3);
   for(let i=-2;i<=2;i++){
    box(x+i*78,-195,192,63,35,232,29,5);
    box(x+i*78,-217,101,45,19,89,1,4);
    for(let j=0;j<4;j++)box(x+i*78,-228,77+j*16,32,5,7,14,1)
   }
   for(let k=0;k<2;k++){
    const z=165+k*51;
    pipe([[x-d*151,-181,z],[x-d*151,-281,z],[x+d*232,-281,z],[x+d*232,188,z],[x+d*143,188,z]],11,18,3,12);
    for(let j of [-1,0,1]){
     cyl([x+j*113,-246,z],17,73,1,Y);
     for(let m=0;m<3;m++)cyl([x+j*113,-231-m*14,z],23,8,19,Y)
    }
   }
   box(x,-354,308,463,187,101,1,13);
   vents(x,-449,313,368,4,1,true);
   box(x,-352,367,479,225,30,2,5);
   for(let q of pair)beam([x+q*161,-181,58],[x+q*161,-427,277],44,45,3,5);
   beam([x,-608,248],[x,-420,315],45,39,3,4)
  }
  box(0,-319,341,90,248,76,2,9)
 },
 Gantry(b,lift){
  sockets(b,(s,i,y)=>{
   for(let d of pair){
    cheek(d,[[-399,25],[-42,25],[-42,186],[-154,287],[-399,287]],2);
    box(-98,d*129,163,66,18,109,6,5);
    plate([-97,d*139,164],mul(X,-d),Z,48,73,42)
   }
   box(-323,0,169,297,233,281,2,14);
   box(-272,0,27,399,251,37,3,5);
   seat(-351,0,344,266,272);
   if(s>0){
    for(let d of pair)beam([-475,d*344,312],[-196,d*143,175],64,79,6,7)
   }
  });
  // The crane loads go straight into four tied buttresses. A second
  // lattice cradle carries the conveyor and jig independently.
  for(let s of pair){
   const y=s*715;
   box(0,y,94,2226,119,122,1,14);
   box(0,y,144,2132,127,32,3,5);
   box(0,s*446,352,2348,119,61,3,7);
   box(0,s*426,98,2367,81,55,2,6);
   for(let j=-5;j<5;j++){
    beam([j*225,s*434,j%2?105:336],[(j+1)*225,s*434,j%2?336:105],43,36,2,4);
    box(j*225,s*435,221,26,38,261,2,4);
    box(j*225,s*496,346,47,21,79,6,4);
    for(let z of [327,366])cyl([j*225,s*508,z],6,10,1,Y,6);
    if(j%2===0){
     beam([j*225,y,112],[j*225,s*458,330],49,55,3,4);
     beam([j*225,s*452,357],[j*225,0,357],88,46,2,5)
    }
   }
   for(let d of pair){
    const x=d*1040;
    shoes(x,y,718,375);
    extrusion([x,y-138,0],X,Z,[[-329,31],[329,31],[278,303],[-278,303]],276,19);
    box(x,y,307,581,308,58,1,9);
    box(x,y,348,634,298,48,3,6);
    box(x,y,379,237,228,69,6,10);
    for(let j of pair){
     box(x+j*215,y,189,51,306,263,2,6);
     for(let k of pair){
      const a=x+j*245,b=y+k*115;
      cyl([a,b,376],20,18,1);
      cyl([a,b,391],14,17,4,Z,6)
     }
    }
    if(s===-1)serviceDoor(x,y-141,172,202,132);
    beam([x,y,182],[x,s*444,314],92,88,2,7)
   }
   for(let k=0;k<3;k++){
    const z=221+k*43;
    pipe([[-905,y,z],[-785,y,z],[-697,y+s*77,z],[697,y+s*77,z],[785,y,z],[905,y,z]],14,k===1?3:1,2.5,12)
   }
   for(let j=-2;j<=2;j++)box(j*287,y+s*77,217,27,43,179,2,5)
  }
  box(0,0,lift+156,2329,766,84,2,14);
  box(0,-883,371,2131,71,44,2,6);
  for(let x of [-1036,-552,0,552,1036]){
   beam([x,-505,333],[x,-876,363],64,45,3,4);
   beam([x,-999,251],[x,-881,365],41,39,2,5)
  }
  seat(1032,-833,476,228,167);
  box(1032,-832,410,183,125,94,2,7);
  box(-1082,-858,375,210,159,66,2,7)
  // The high ladder hangs from two rails tied into the front gantry
  // column. Its two cantilever gussets land on a separate crosspiece.
  for(let d of pair){
   const x=-1082+d*44;
   box(x,-932,992,26,37,1209,2,4);
   for(let z=465;z<1570;z+=162)box(x,-947,z,35,17,29,6,3);
   for(let z of [415,793,1170,1534])beam([x,-934,z],[-1040+d*43,-756,z],29,32,3,4)
  }
  box(-1082,-870,1387,209,72,55,2,6);
  for(let d of pair)beam([-1082+d*74,-859,1387],[-1040+d*55,-753,1387],42,46,3,5)
 },
 Castingwheel(b,lift){
  sockets(b,(s,i,y,fluid)=>{
   for(let d of pair){
    cheek(d,[[-282,38],[-42,38],[-42,215],[-125,291],[-282,291]],fluid?3:6);
    cyl([-145,d*133,141],63,23,1,Y);
    cyl([-145,d*147,141],46,14,3,Y,16,25);
    cyl([-145,d*152,141],23,23,6,Y,8)
   }
   box(-268,0,170,218,219,249,2,15);
   box(-191,0,33,278,249,44,3,5);
   if(!fluid)seat(-192,0,331,281,261,6);
   else for(let j of [-102,-214])cyl([j,0,333],33,61,2)
  });
  // Hollow water jacket around the kingpost. Twelve spokes carry the
  // thrust race, leaving daylight between the perimeter roller pedestals.
  turn(O,Z,[[0,0],[0,202],[35,202],[43,172],[77,154],[282,133],[304,186],[349,196],[349,0]],2,32);
  for(let z of [88,143]){
   ring([0,0,z],Z,365,21,3,48,12);
   ring([0,0,z],Z,312,19,1,48,12)
  }
  cyl([0,0,328],491,44,2,Z,48,365,6);
  around(12,(t,i)=>place(O,Z,t,()=>{
   beam([87,0,305],[462,0,305],62,78,2,6);
   beam([101,0,101],[334,0,281],59,47,3,5);
   box(344,0,121,147,31,136,2,4);
   if(i%2===0)return;
   shoes(414,0,213,222);
   box(407,0,101,158,156,153,2,16);
   box(401,0,177,187,191,42,6,6);
   cyl([415,0,249],67,141,1,X);
   for(let j of pair){
    box(411+j*67,0,234,41,119,116,3,9);
    cyl([419+j*84,0,245],39,44,2,X);
    cyl([431+j*96,0,245],21,22,4,X,8)
   }
   for(let k=-2;k<=2;k++)box(491,24*k,106,23,11,66,3,2);
   for(let d of pair)pipe([[235,d*80,77],[235,d*80,172],[394,d*80,172],[394,d*80,276],[394,d*52,311]],8,3,2)
  }));
  // Puller pedestal, casting head and three driven take-off roller
  // bearings are stationary outside the sweeping mould pockets.
  shoes(520,-360,209,202);
  turn([520,-360,28],Z,[[0,0],[0,86],[26,86],[69,59],[287,53],[312,81],[349,81,6],[349,0]],2,16);
  beam([520,-360,109],[593,-157,325],59,61,3,5);
  seat(-518,279,395,131,139);
  beam([-409,227,179],[-519,280,383],65,57,2,6);
  for(let d of pair){
   box(-572,159*d,333,135,135,69,2,11);
   beam([-620,90*d,193],[-572,159*d,321],66,62,3,6);
   box(589,157*d,384,201,48,138,2,7);
   for(let j=-1;j<=1;j++){
    const x=589+58*j,z=487+14*j;
    cyl([x,164*d,z],26,45,3,Y,16,0,3);
    cyl([x,188*d,z],14,9,1,Y,6)
   }
  }
  box(0,-502,346,809,44,39,2,4);
  for(let j of [-388,0,388]){
   beam([j,-596,244],[j,-504,351],35,35,3,4);
   beam([j,-504,351],[j*.7,-338,322],39,37,2,4)
  }
 }
};
module.exports=(b,lift)=>{
 foundations[b.id](b,lift);
 access(b)
};
