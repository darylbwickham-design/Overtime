'use strict';
// Fixed service routes use the same deck-local coordinates as their hosts.
// Connections on moving parts remain rigidly mounted on a single carriage.
const {PI,X,Y,Z,O,cos,sin,add,sub,mul,unit,xy,around,frame,place,plate,box,turn,cyl,pipe}=require('./mesh.cjs');
const both=[-1,1],front=[0,-1,0],down=[0,0,-1],aft=[-1,0,0];
const along=(p,a,d)=>add(p,mul(a,d));
const deck={Toolbench:168,Fittingtable:187,Shaker:192,Gantry:193,Cleanbench:176,Wetassembly:207,Cylindermill:227,RidgeRotor:0,HighMast:0};
// Captive hex cap, dark washer and inset socket. The seat starts below the
// panel skin. Avoid a coincident cap beneath the head, even at close range.
function bolt(p,n,r=4,mat=4){
 cyl(along(p,n,.095*r),r*1.28,r*.39,1,n,10);
 turn(p,n,[[r*.23,r],[r*.89,r],[r,r*.87],[r,r*.48],[r*.68,r*.48,0],[r*.68,0,0]],mat,6,false)
}
function stud(p,n,r=3,c=3){
 turn(p,n,[[-.125*r,0],[-.125*r,r],[.535*r,r],[.65*r,.84*r],[.65*r,0]],c,6,false)
}
function circle(p,n,R,N,r,phase=PI/6){
 const [u,v]=frame(n);
 around(N,a=>stud(along(along(p,u,R*cos(a)),v,R*sin(a)),n,r,1),phase)
}
// Electrical conduits use a crimp nut, boot and a calibrated identifier
// sleeve on each end. Hard lines use a nickel gland and flared ferrule.
function line(path,r,code=6,hard=false){
 pipe(path,r,hard?3:0,hard?2.3:3.5,8);
 for(const s of both){
  const p=s<0?path[0]:path.at(-1),a=unit(sub(s<0?path[1]:path.at(-2),p));
  const n=hard?4:2;
  cyl(along(p,a,.34*r),r*1.77,1.14*r,n,a,6);
  turn(p,a,[[.78*r,1.46*r],[1.24*r,r*1.46],[1.46*r,r*1.18,4],[2.31*r,1.18*r,hard?4:1],[2.35*r,r*.98,1]],n,8);
  cyl(along(p,a,r*3.25),r*1.085,.86*r,code,a,8)
 }
}
// A slotted instrument cover with hinge pins and one status window.
// Local -Y is outwards. Contact face is 2 cm behind the datum.
function station(p,w,h,c=2){
 place(p,Z,0,()=>{
  box(0,-5,0,w,14,h,1,3);
  box(0,-12,0,w-5,7,h-6,c,2);
  box(0,-16,h*.11,w*.68,4,h*.34,0,1);
  box(-w*.09,-18.2,h*.14,w*.36,1.5,h*.065,13,.36);
  box(w*.225,-18.4,h*.14,w*.102,1.6,h*.065,7,.36);
  for(const d of both){
   stud([d*(w*.5-7),-15.5,h*.5-8],front,2.5,1);
   stud([d*(w*.5-7),-15.5,8-h*.5],front,2.5,1)
  }
  for(let j=-1;j<=1;j++)box(w*.17*j,-16,-h*.22,w*.11,3,h*.106,j?1:3,.7)
 })
}
function clamp(p,a,r,c=2){
 cyl(p,1.28*r,r*1.04,c,a,10);
 cyl(along(p,a,-r*.61),r*1.1,r*.36,3,a,8)
}
// Closed-loop oil delivery block mounted to the cutter guide, with the
// needle valve aimed at the dry side of the tool path.
function lathe(){
 for(const d of both){
  // Replaceable gib strips retain the vise lead screw on the bed.
  for(const s of both){
   const x=d*94,y=s*87;
   box(x,y,222,67,17,13,2,2);
   box(x,y,228,61,11,4,4,1);
   for(const j of both)bolt([x+j*23,y,230],Z,3,2)
  }
  // Narrow ruled vernier on infeed. The vertical struts support the
  // lubricators independently from the sliding tool and the stock.
  box(58*d,-119,238,5.5,58,7,2,1);
  for(let i=0;i<9;i++)box(58*d,-142+5.85*i,241.6,i%4?2.6:4.8,1.6,1.15,i%4?3:7);
  for(const y of [-218,-243,-276])stud([62*d,y,303],Z,2.4,1);
  const x=d*26;
  bolt([x,-81.5,358],front,2.7);
  bolt([x,-81.5,332],front,2.7)
 }
 // Front of guide block, with etched depth marks, a captive zero
 // adjuster and its polished boss above the guard.
 box(0,-82,344,38,4,34,1,.8);
 box(-9,-84,344,9,1.6,30,2,.35);
 for(let j=-3;j<=3;j++)box(-9+(j%2),-85,344+j*4, j%2?4:8,1.4,1.4,j===0?7:4,.18);
 cyl([6,-85,344],9,4,3,Y,16,0,.8);
 bolt([6,-87,344],front,5,2);
 for(const d of both)stud([13,-84,344+13*d],front,1.75,4);
 // Right-hand micro nozzle and sensor. Mount above the highest vise jaw.
 box(34,-68,347,18,22,25,1,2);
 line([[37,-78,348],[37,-100,348],[58,-100,348],[58,-100,292],[36,-77,278]],2.55,6,true);
 const nozzle=[36,-77,278],v=unit([-18,15,-12]);
 turn(nozzle,v,[[0,3.9],[4,3.9],[9,2.1,4],[12,2.1],[12,0,0]],2,9);
 box(58,-98,323,12,10,22,2,1.6);
 box(58,-103,323,8,2.7,14,0,.5);
 box(58,-104.4,325,4.5,1.1,5.4,13,.3);
 line([[62,-99,319],[78,-99,319],[78,-99,355],[94,-99,355],[94,-137,355],[75,-137,355]],2.1,15);
 // Spindle motor, terminal and the loop to the adjacent conduit.
 station([-116,-129,518],76,68,6);
 for(let i=0;i<2;i++){
  const x=-130+i*24, end=-84+i*18, y=-39-i*27;
  line([[x,-133,550],[x,-133,615+i*7],[end,-133,615+i*7],[end,y,615+i*7],[end,y,594]],3.1,i?7:15);
  clamp([x,-133,590],Z,3.1)
 }
 for(const s of both){
  const x=s*45;
  box(x,-93,400,9,6,22,2,1.2);
  stud([x,-96,400],front,3);
 }
}

function millMotion(label){
 if(!label.startsWith('Vise slide '))return;
 const d=label.endsWith('-1')?-1:1;
 box(d*105,-67,242,24,6,29,1,2);
 for(const j of both){
  stud([d*105,-70,242+j*8],front,4,4);
  bolt([d*102,35*j,264],Z,3.3,2)
 }
 box(102*d,0,264,23,42,3,2,1);
 for(let i=-2;i<=2;i++)box(102*d,i*7,265.65,17,2.8,1.25,1);
}
// Two manifolds, one on each side of the swaging head. The oil feeds end
// at the barrel, away from the indexing table and the transfer shoulder.
function winding(){
 for(const d of both){
  const f=mul(Y,d);
  box(215,d*221,711,124,78,24,2,4);
  box(215,d*221,724,106,58,7,6,2);
  for(const s of both){
   const x=215+34*s;
   for(const u of both)stud([215+s*44,d*221+u*20,727.5],Z,4,1);
   line([[x,d*218,727],[x,d*218,765],[x,d*145,765],[x,d*145,831],[x,d*55,831]],5.8,s===1?7:15,s===1);
   clamp([x,d*145,797],Z,5.8);
   box(x,d*144,799,12,23,15,2,3);
   // Loom strain relief, with a short keeper across the two branches.
   box(x,d*273,659,28,44,54,2,3);
   stud([x,d*273,686],Z,6);
  }
  box(215,d*145,799,60,12,11,3,1.3);
  // Separate feed and return couplings at the pressure risers.
  for(let j of [566,614,723])clamp([240,d*357,j],Z,19);
  for(const s of both){
   bolt([215+63*s,489*d,574],f,8,4);
   bolt([215+63*s,489*d,617],f,7,2)
  }
  // Reference pin on the fixed annulus and permanent registration ticks.
  for(let i=-2;i<=2;i++)place(O,Z,d*(PI*.5+.065*i),()=>{
   box(353,0,307,i===0?19:12,5,3,i===0?7:2,.65)
  })
 }
 // Low profile face plate under the pressure outlet. Wiring stays
 // behind the fixed crossbar and clear of the lift package.
 box(215,-137,671,127,14,43,2,3);
 box(218,-145,671,80,6,29,1,2);
 for(const h of both){
  stud([215+h*54,-144,670],front,5);
  box(219+h*16,-148,672,24,3,5,h>0?13:6,.6)
 }
 cyl([215,0,909],27,10,2,Z,16,0,2);
 bolt([215,0,914],Z,13);
 // Terminal perched on top of the stationary pickup magazine.
 for(const d of both){
  box(-270+d*47,-381,558,13,103,5,2,1.6);
  for(const y of [-420,-341])stud([-270+d*47,y,560.5],Z,4,4)
 }
 station([-270,-439,484],85,97,2);
 line([[-294,-404,557],[-294,-404,588],[-274,-404,588],[-274,-495,588],[-274,-495,512],[-274,-456,512]],4,7);
 // Cabinet monitor and terminal loom.
 station([166,-495,469],59,63,6);
 line([[143,-502,494],[143,-502,542],[143,-468,542],[143,-468,576]],4,15)
}
function windingMotion(label){
 if(label==='Indexing fixture'){
  // Fitted below the sweep of the ejector fork and the outer collet.
  around(6,t=>place(O,Z,t,()=>{
   box(117,0,326,33,60,7,1,2);
   for(const d of both)bolt([117,d*18,329.5],Z,4,3);
   box(117,0,329.6,21,6,2.5,7,.8)
  }));
  circle([0,0,361.5],Z,74,12,6)
 }

}
// Stationary die bus with strain-relieved inspection leads. Low mass
// guards on the two vibrating trays follow their own eccentric drive.
function separation(){
 for(const d of both){
  const x=d*174;
  for(const s of both){
   const y=s*196;
   box(x,y,608,31,124,11,1,2);
   box(x,y,615,16,65,6,4,1);
   for(const offs of both)bolt([x,y+offs*49,613.5],Z,5.2,4);
   for(let i=-3;i<=3;i++)box(x+3*d*(i%2),y+i*9,618,13-6*Math.abs(i%2),3,2,2);
   line([[x,s*139,613],[x,s*115,613],[x,s*115,663],[x,s*85,663]],4,7);
   stud([x,s*307,631],Z,5,1);
   bolt([x,s*321.5,574],mul(Y,s),6)
  }
  // Pickups set next to the die cover. Leads rise above the sliding edge.
  box(d*114,0,714,37,28,19,2,2);
  box(d*114,0,723,29,19,6,3,1);
  line([[d*114,0,725],[d*114,0,734],[d*114,48,734],[d*40,48,734],[d*40,48,695]],2.65,d>0?6:13);
  for(let j=0;j<2;j++)bolt([d*165,54-107*j,696],Z,5.3,2);
  const bx=d*198;
  box(bx,-476,584.5,158,48,9,2,2);
  plate([bx,-476,590],X,Y,118,33,43);
  for(const s of both)stud([bx+s*69,-476,589],Z,4.5,4);
  // Suspension tensioners installed over the shroud.
  for(let j of [-208,208]){
   box(d*403,j,678.5,106,62,8,6,2);
   for(const s of both)bolt([d*403+s*37,j,682.5],Z,7,2)
  }
  line([[d*451,-139,677],[d*451,-139,706],[d*451,138,706],[d*451,138,677]],5.2,7,true);
  for(const j of [-90,90]){
   clamp([d*451,j,706],Y,5.2);
   box(d*451,j,689.5,13,11,26,2,2)
  }
 }
}
function separationMotion(label){
 if(label!=='Vibrating sieve 2')return;
 const h=431;
 for(const d of both){
  for(const s of both)for(const j of [57,139]){
   const x=s*j;
   box(x,d*391,h+96,54,29,8,2,2);
   for(const off of both)stud([x+off*17,d*391,h+100],Z,4,4)
  }
 }
}

// The bus is hung beneath the lower flange. Nothing runs up onto
// the rail heads or through the moving wheel flanges.
function crane(){
 for(const d of both){
  const x=d*1040;
  // External limit switch and estop on the fixed end tower.
  station([x,-853,1447],115,83,2);
  line([[x,-861,1487],[x,-861,1562],[x+d*84,-861,1562],[x+d*84,-783,1562],[x+d*84,-783,1538]],6,d>0?7:15);
  for(const s of both){
   bolt([x-62,s*660,1539],Z,10,3);
   bolt([x+62,s*660,1539],Z,10,3);
   const y=715*s;
   for(const i of [-43,43])bolt([x+i,y+138*s,1495],mul(Y,s),7,3);
   // Distribution point on the outside face of the upper members.
   box(x-95*d,y+94*s,1110,73,53,91,1,7);
   box(x-95*d,y+121*s,1110,58,19,73,6,4);
   for(const t of both)stud([x-95*d,y+131*s,1110+t*23],mul(Y,s),6);
  }
 }
 for(const d of both){
  const y=d*829;
  for(const s of both){
   const z=1108+s*10;
   line([[-911,y,z],[-826,y,z],[-780,y-38*d,z],[-706,y-38*d,z],[683,y-38*d,z],[751,y-38*d,z],[808,y,z],[911,y,z]],6,s<0?6:7);
   for(const x of [-660,-221,221,660])clamp([x,y-38*d,z],X,6)
  }
  for(const x of [-660,-221,221,660]){
   box(x,d*780,1112,22,11,45,2,2);
   stud([x,d*785.5,1110],mul(Y,d),5,3)
  }
  for(const x of (d<0?[-466,-233,233,466]:[-233,233,466])){
   box(x,d*344,297,56,105,15,2,3);
   for(const s of both)stud([x,d*344+s*37,304.5],Z,6,4)
  }
 }
}
function craneMotion(label){
 if(label==='Cable lift'){
  // Hydraulic jumpers are local to the travelling casting.
  for(const d of both){
   const x=d*155;
   box(d*95,-73,678,75,78,36,2,7);
   line([[d*95,-73,694],[d*95,-73,733],[d*95,-127,733],[x,-127,733],[x,-127,694]],6,d>0?7:15);
   for(const s of both){
    const y=177*s;
    circle([x,y,715],Z,32,6,4);
    for(const u of both)bolt([d*69,y+u*49,671.5],Z,6,2)
   }
   for(const s of both)bolt([d*98,-276,600+47*s],front,7);
   // Two cassette connectors and a red witness stamp on the front lip.
   box(d*105,-278,552,29,11,21,1,2);
   box(d*105,-284,552,19,5,6,d>0?7:13,.75);
   for(const y of [-142,74])bolt([d*259,y,599],mul(X,d),9)
  }
 }
 if(label==='Crosshead'){
  for(const d of both){
   const f=mul(Y,d);
   for(const x of [-205,-91,91,205])stud([x,835.5*d,1571],f,7,2);
   for(const s of both){
    const x=s*163;
    // Keep both free-running flanges and the outer six bolts unobstructed.
    box(x,d*811,1521,61,19,31,2,4);
    for(const q of both)bolt([x+19*q,d*820.5,1521],f,4,4)
   }
   box(0,d*836,1571,115,9,27,2,3);
   plate([0,d*842,1571],mul(X,-d),Z,98,16,32)
  }
 }
}
// Fixed inspection bed. A row of covered ribbon terminals is mounted
// between the infeed lip and the removable calibration bar.
function optics(){
 for(let i=-4;i<=4;i++){
  const x=i*78;
  box(x,-247,336,47,32,12,2,2);
  for(const s of both)stud([x+s*18,-247,342],Z,2.6);
  for(let j=-2;j<=2;j++)box(x+4.5*j,-251,342,2.7,14,2.2,3)
 }
 for(const d of both){
  const x=d*214;
  box(x,-362,469,28,13,68,2,3);
  box(x,-370,470,14,6,44,1,2);
  for(let j of both)stud([x,-373,470+14*j],front,4,4);
  line([[x,-361,502],[x,-361,551],[x-36*d,-361,551],[x-36*d,-361,620]],3.2,6);
  // Column sensor wire drops to a socket behind the fixed lower pivot.
  const u=d*465;
  line([[u,-411,624],[u,-469,624],[u,-494,534],[u,-507,379],[u,-473,379],[u,-473,357]],5,6);
  const f=d*270;
  // Purge valve and hard capillary across the roof filter bank.
  cyl([f,233,834],34,49,3,Z,16,0,3);
  cyl([f,233,861],25,12,2,Z,8);
  line([[f,233,866],[f,233,910],[f,-212,910],[d*465,-212,910],[d*465,-212,835]],6.5,d>0?15:7,true);
  for(const sign of both){
   const y=sign*91;
   box(f,y,839,17,16,124,2,2);
   clamp([f,y,910],Y,6.5);
   box(f,y,778,49,57,12,2,3);
   for(const q of both)stud([f+15*q,y,784],Z,5,4)
  }
 }
}
function opticsMotion(label){
 if(!label.startsWith('Optical carriage '))return;
 const x=label.endsWith('-1')?-209:209;
 // Two fibre boots per head, with a narrow gap around the moving aperture.
 for(const s of both){
  const p=[x,157*s,425.5];
  cyl(p,26.5,14,2,Z,14,0,1.5);
  cyl([x,157*s,418],19,6,1,Z,14);
  cyl([x,157*s,414],13,4,13,Z,12);
  line([[x+35,111*s,518],[x+35,111*s,464],[x+35,76*s,464],[x+35,42*s,464]],3.7,7);
  clamp([x+35,s*111,491],Z,3.7);
  for(const d of both)bolt([x+35*d,188*s,517],down,4)
 }
 cyl([x,0,431],75.5,8,3,Z,26,72);
 for(let i=-2;i<=2;i++){
  const a=1.5*PI+i*.43;
  stud([x+73*cos(a),73*sin(a),423],[cos(a),sin(a),0],4,4)
 }
}
// Instrumentation on the fixed pressure head, outboard of the twin dies.
function hydraulic(){
 for(const s of both){
  const x=639*s;
  line([[x,-434,711],[x,-483,711],[x,-506,828],[x,-506,871],[x,-451,871],[x,-451,893]],6,6);
  clamp([x,-506,846],Z,6);
  for(const d of both){
   clamp([828*s,d*231,628],Z,19);
   // Bleed screw and monitor on the auxiliary pipe.
   bolt([s*618,d*469,1016],mul(Y,d),7);
   bolt([s*528,d*469,1016],mul(Y,d),7)
  }
 }
 // The feed hood travels under the platen. Receiver eyes sit behind the
 // feed slot lip, with return wiring routed down outside the guide walls.
 for(const d of both){
  const x=d*199;
  box(x,-473,693,54,85,14,2,4);
  box(x,-458,700,31,37,7,1,2);
  box(x,-448,704,26,9,4,7,.8);
  for(const u of both)stud([x+15*u,-497,700],Z,4);
  line([[x,-474,699],[x,-474,726],[d*281,-474,726],[d*281,-474,563],[d*281,-474,517]],4.5,7);
  clamp([d*281,-474,635],Z,4.5);
  box(267*d,-474,635,21,12,11,2,1)
 }
 for(const x of [-302,0,302]){
  const y=-329;
  for(const d of both){
   for(const t of both)bolt([x+102*d,y+60*t,1120],Z,6,3);
   box(x+104*d,-415,972,24,38,54,2,3);
   stud([x+104*d,-434,967],front,6)
  }
  line([[x,-191,1166],[x,-248,1166],[x,-248,1117]],6,6);
  circle([x,0,1283.5],Z,41,6,5);
 }
}
function hydraulicMotion(label){
 if(label!=='Hydraulic platen')return;
 for(const d of both){
  const x=d*355;
  // Guide-grease tray on the moving crosshead. Outside the infeed hood.
  box(x,-404,612,85,18,84,2,5);
  box(x,-415,612,48,9,59,1,3);
  for(let j of [-1,0,1])box(x,-419,612+j*13,37,6,7,j?3:7,1);
  for(const j of both)for(const s of both)stud([x+j*31,-413,612+s*30],front,4,4);
  for(const j of both)bolt([d*414,-401.5,611+j*29],front,6,2);

 }
 for(const i of [-1,0,1]){
  const x=i*302;
  circle([x,0,719],Z,91,8,5)
 }
}

// Paper mill. The lead corner passes beneath the optical gate before the
// hold down engages. Carrier combs, rams and sheets retain the whole gap.
function paper(){
 for(const d of both){
  const y=253*d;
  circle([745,y,763],Z,19,6,3.4);
  bolt([745,y,763],Z,8,3);
  for(const s of both)bolt([788,y+22*s,699],X,5);
  // Side feed from the ram distributor to the shear's two side valves.
  line([[745,281*d,742],[745,338*d,742],[745,369*d,683],[745,369*d,575],[745,292*d,575]],5,d>0?6:15,true);
  clamp([745,d*369,627],Z,5);
  for(let j=0;j<2;j++){
   const x=821+j*104;
   // The comb actuator cartridges are retained by four bolts. Keep
   // the tops clean except for a single metering plug and identification.
   for(const u of both){
    for(const v of both)stud([x+u*22,d*325+v*39,564],Z,4,1)
   }
   box(x,d*325,565,29,64,5,2,1);
   box(x,d*308,568,17,16,4,1,1);
   stud([x,d*308,570],Z,5,4);
   plate([x,d*337,568.2],Y,aft,29,19,43)
  }
  // The line feeds both cylinders from a dovetailed valve block. It
  // sits behind the comb bodies, clear of the springs and sensor sightline.
  box(872,d*355,501,142,55,39,1,4);
  for(const x of [821,925]){
   const xx=x+(x<870?21:-21);
   line([[x,d*370,532],[x,d*401,532],[xx,d*401,532],[xx,d*401,501],[xx,d*381,501]],4,6);
  }
  line([[804,360*d,501],[774,360*d,501],[774,360*d,614],[774,293*d,614]],4,7);
  // A paired optical register reader, white reference stripe on each foot.
  box(752,d*154,704,26,33,32,2,2);
  box(761,d*154,686,19,29,13,1,2);
  box(763,d*154,679,13,18,5,13,1);
  bolt([765,d*154,704],X,4.3);
  for(const i of both){
   bolt([1098+24*i,d*169+25,572],Z,4.5);
   bolt([1098+24*i,d*169-25,572],Z,4.5)
  }
  // Indicators along the steam header line.
  for(const i of [-1,0,1]){
   const x=i*486,z=i?644.5:716.5;
   line([[x,426*d,z-1],[x,426*d,731],[x+42,426*d,731],[x+42,447*d,751]],3.5,i===0?15:7,true);
   for(const s of both)stud([x+s*100,468*d,z-27.5],mul(Y,d),5,1)
  }
 }
 // Exposed edge of the shear bridge. The serial plate stays between
 // the warning strips, and both oil tubes enter the end of the block.
 box(728,0,749,56,151,7,2,2);
 plate([728,0,753],Y,aft,113,35,43);
 for(const d of both){
  for(const s of both)stud([728+17*s,66*d,752.5],Z,4,4);
  line([[713,d*65,751],[713,d*65,784],[713,d*226,784],[713,d*226,742]],4,d<0?15:6);
  clamp([713,d*125,784],Y,4);
  box(713,d*125,764,9,9,36,2,1)
 }
}
function turbine(tall){
 const n=tall?4:3,W=tall?800:400,H=tall?1286:749,r=tall?243:139,R=tall?265:148;
 // A cable race follows each angled brace. The conduit exits the side
 // of a foot junction box, doglegs above its gland and enters the collar.
 around(n,t=>place(O,Z,t,()=>{
  const x=W*.624;
  box(x+29,-10,188,66,82,33,2,5);
  box(x+31,-10,204,48,66,7,6,2);
  for(const d of both)for(const s of both)stud([x+31+d*16,-10+s*24,207.5],Z,4,1);
  for(const d of both){
   const begin=[x+31,45*d,203],foot=[x+31,45*d,249],neck=[R*.54,47*d,H-221],end=[R*.54,47*d,H-116];
   line([begin,foot,neck,end],6,d<0?7:15);
   const axis=unit(sub(neck,foot));
   for(let j of [.26,.66]){
    const p=add(foot,mul(sub(neck,foot),j));
    clamp(p,axis,6)
   }
  }
  // Face of kick plate on the foot.
  const rim=x+(r+10)*.5;
  box(rim-4,0,109,22,89,60,2,3);
  plate([rim+9,0,109],Y,Z,58,35,32);
  for(const d of both)stud([rim+7,34*d,109],X,6,4)
 }),PI/4);
 // Alternator oil gallery. Low profile bolts stay below the blade roots.
 around(n*3,t=>place(O,Z,t,()=>{
  const u=R*.79;
  box(u,0,H-132,R*.3,32,36,2,4);
  stud([u,0,H-150],down,6,4);
  cyl([R,0,H-99],12,12,3,X,10);
  bolt([R+6,0,H-99],X,6,2)
 }),PI/n);
 const x=-W*.52, y=-W*.42;
 for(const d of both){
  const u=x+d*(tall?62:34);
  const top=tall?344:302;
  // Insulated takeoffs into buried switchgear.
  line([[u,y-8,top],[u,y-8,top+61],[u,y-108,top+61],[u,y-108,132],[u,y-108,89]],6,d<0?6:15);
  for(let i=0;i<2;i++)clamp([u,y-108,156+79*i],Z,6)
 }
}
function sail(tall,label){
 if(label!=='Helical sail'&&label!=='Return rotor')return;
 const upper=label==='Return rotor',H=tall?1286:749,cap=tall?2824:1584,mid=(H+cap)/2;
 const start=upper?mid+45:tall?H+65:H,end=tall&&!upper?mid-44:cap;
 const R=(tall?480:235)*(upper?.87:1),twist=(tall?1.38:1.75)*(upper?-1:1);
 // Rivets on the folded leading-edge spar, at the exact loft stations.
 around(3,a=>{
  for(const j of [2,6,10,15,20,24,28]){
   const f=j/30,t=a+twist*f,d=R*(tall?.78+.27*sin(PI*f):.94);
   const p=xy(t,d+.0795*R,start+(end-start)*f);
   const nose=add(p,xy(t+PI*.5,-.175*R));
   const outward=unit(add(xy(t),xy(t+PI*.5,-.15)));
   stud(nose,outward,tall?5:3.5,1)
  }
  for(const z of [start,end]){
   const f=z===start?0:1,t=a+twist*f,d=R*(tall?.78:.94);
   for(const [u,v] of [[-.27,.065],[-.08,.094],[.35,-.018]]){
    const seat=add(xy(t,d+v*R,z+23.5),xy(t+PI*.5,u*R));
    bolt(seat,Z,8,2)
   }
  }
 });
}
const plans={Toolbench:lathe,Fittingtable:winding,Shaker:separation,Gantry:crane,Cleanbench:optics,Wetassembly:hydraulic,Cylindermill:paper,RidgeRotor:()=>turbine(false),HighMast:()=>turbine(true)};
const moving={Toolbench:millMotion,Fittingtable:windingMotion,Shaker:separationMotion,Gantry:craneMotion,Cleanbench:opticsMotion,Wetassembly:hydraulicMotion,RidgeRotor:l=>sail(false,l),HighMast:l=>sail(true,l)};
module.exports=id=>{if(plans[id])place([0,0,deck[id]],Z,0,plans[id])};
module.exports.motion=(id,label)=>moving[id]?.(label);
