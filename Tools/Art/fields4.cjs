'use strict';
// Field machines. Dimensions are centimetres above the shared process deck.
// Every tool, actuator and witness mark uses the same stroke as its contact.
const {PI,T,X,Y,Z,O,cos,sin,add,mul,xy,around,place,plate,box,beam,turn,cyl,rod,sweep,pipe,ring}=require('./mesh.cjs');
const {stroke,hold,ease}=require('./motion.cjs');
const sides=[-1,1],hardware={hardware:true},off=[O,Z,0,O];
const D=(x,y,z,r,h,c,b=0,hole=0)=>cyl([x,y,z],r,h,c,Z,24,hole,b);
const screw=(x,y,z,r=6)=>cyl([x,y,z],r,r*.82,3,Z,6);
const seat=(x,y,z,w,d,c)=>{
 box(x,y,z,w,d,28,c,7);
 for(const a of sides)for(const s of sides)screw(x+a*(w/2-17),y+s*(d/2-17),z+16,8)
};
const label=(x,y,z,w,h,id=43)=>plate([x,y,z],X,Z,w,h,id);
const wrap=t=>Math.max(0,Math.min(1,t));

// A pair of dark transfer locks conceals the returning shuttle. The strip
// rails stay outside the lift bore. Both machines share the same load height.
function locks(heat){
 const edge=heat?415:384,top=heat?689:632,x0=(837+edge)/2,L=837-edge;
 for(const d of sides){
  const x=d*x0;
  box(x,0,325,L,510,269,1,23);
  box(x,0,414,L+12,522,56,2,11);
  box(x,0,top-39,L,492,76,heat?2:5,16);
  box(x,0,top+1,L-46,416,18,1,7);
  box(x,0,top+11,L-78,387,13,3,5);
  box(827*d,0,(top+409)/2,24,451,top-416,0,4);
  for(const s of sides){
   box(x,s*227,(top+399)/2,L,48,top-432,2,9);
   box(x,s*249,(top+403)/2,L-39,13,top-465,heat?6:3,4);
   box(x,s*260,312,L-46,22,148,2,6);
   for(const q of sides)box(x+q*(L/2-34),s*237,top-28,28,46,58,6,5);
   for(const a of sides)box(x+a*(L/2-27),s*218,305,23,93,221,3,5);
   for(let n=-1;n<=1;n++)cyl([x+n*87,s*185,top+19],7,6,2,Z,6)
  }
  label(x,-272,313,L-89,94,26);
  label(x,-257,514,115,35);
  box(d*(edge+14),0,top-76,21,395,12,heat?14:13,3);
  for(const y of [-158,158]){
   box(d*(edge/2+25),y,364,edge-36,47,177,1,8);
   box(x*.66,y,457,809,49,18,3,4);
   box(x*.66,y,467.5,810,29,5,4,1);
  }
  for(const y of [-193,193]){
   box(x,y,top+20,L*.55,22,9,6,2);
   for(const a of sides)screw(x+a*L*.23,y,top+25,5)
  }
  for(let n=-2;n<=2;n++){
   box(x+52*n,0,top+24,41,285,19,1,6);
   for(let j=-1;j<=1;j++)box(x+52*n+11*j,0,top+35,4,254,6,3,1)
  }
 }
}

// Three parallel exposure lanes. A column of conductor appears only behind
// the writing line and stays attached to its substrate through the exit lock.
function imprinter(work){
 locks(false);
 const load=t=>614*(stroke(t,.012,.20)-1+stroke(t,.758,.988));
 const focus=t=>hold(t,.204,.285,.682,.755);
 const read=t=>stroke(t,.265,.693,.19);
 const scan=t=>-216+432*(read(t)-stroke(t,.76,.988));
 const lanes=[-114,0,114];
 box(0,0,305,810,387,227,2,18);
 box(0,0,409,789,384,56,1,7);
 box(0,-197,310,692,20,149,3,9);
 for(const x of [-274,-134,134,274]){
  box(x,-212,311,123,19,122,1,5);
  label(x,-223,308,101,91,26);
  box(x,-221,369,91,9,7,6,1)
 }
 label(0,-208,313,92,75,41);
 for(const s of sides){
  const y=s*341;
  for(const d of sides){
   const x=d*549;
   seat(x,y,204,236,193,2);
   box(x,y,606,160,121,790,1,14);
   box(x,s*400,608,122,23,704,5,6);
   box(x,s*415,668,83,12,455,2,3);
   for(const a of sides){
    box(x+a*56,s*413,631,9,12,618,3,2);
    box(x+a*25,s*421,650,14,6,354,a<0?6:4,1);
    pipe([[x+a*93,y,216],[x+a*93,y,790],[x+a*83,y,856],[x+a*35,y,856]],9,3);
    for(const h of [321,747])box(x+a*87,y,h,37,45,22,2,3)
   }
   box(x,y,927,203,164,113,6,12);
   box(x,y,310,174,151,163,6,12);
   box(x,s*421,321,123,14,92,1,4);
   plate([x,s*429,321],mul(X,-s),Z,105,51,43);
   box(x,y,1038,133,139,122,2,9);
   cyl([x,s*416,1033],49,27,1,Y,22,0,4);
   cyl([x,s*433,1033],36,13,3,Y,22,0,3);
   cyl([x,s*440,1033],23,10,2,Y,8);
   for(const q of sides)screw(x+q*42,y,1102,8);
   beam([x,y,797],[x-d*174,y,954],60,70,2,7);
   beam([x+d*64,y,340],[x+d*166,y,209],58,56,3,6)
  }
  box(0,y,976,1310,103,78,2,10);
  box(0,y,1017,1122,73,13,4,2);
  box(0,s*394,981,913,8,26,1,2);
  for(let j=-16;j<=16;j++)box(j*26,s*399,982,6,5,j%4?9:19,j%4?3:7);
  for(const d of sides){
   box(421*d,y,1050,34,114,62,1,5);
   box(402*d,y,1051,15,96,45,6,4);
  }
  // Pneumatic hold-downs travel across the tray shoulder, clear of optics.
  box(0,250*s,440,428,76,85,2,9);
  for(const a of sides){
   cyl([145*a,271*s,487],29,111,3,Y,16,14,3);
   cyl([145*a,317*s,487],33,22,1,Y,18,0,2);
   pipe([[145*a,s*318,481],[145*a,s*348,481],[274*a,s*348,481],[274*a,s*348,270],[274*a,s*221,270]],7,1)
  }
  work('Registration jaw '+s,[0,214*s,484],()=>{
   box(0,s*212,484,370,27,36,6,5);
   box(0,s*198,484,344,8,26,1,2);
   for(const a of sides){
    cyl([145*a,s*250,487],12,99,4,Y,16);
    screw(a*146,s*213,504,6)
   }
  },t=>[[0,-11*s*focus(t),0]],hardware)
 }
 work('Vacuum platen',[0,0,470],()=>{
  box(0,0,479,399,366,18,1,4);
  box(0,0,489,387,356,6,3,1);
  for(const y of lanes){
   box(0,y,496,358,107,8,20,2);
   for(const s of sides)box(0,y+s*47,500.4,353,3,1.8,17)
  }
  for(const a of sides)for(const s of sides)screw(a*187,s*163,493,5)
 },t=>[[load(t),0,0]]);
 work('Scanner bridge',[0,0,1086],()=>{
  box(0,0,1100,245,779,108,1,14);
  for(const d of sides){
   box(d*113,0,1098,41,756,118,3,7);
   box(d*136,0,1092,14,620,60,6,3);
   box(0,d*342,1051,302,135,55,2,8);
   box(0,d*391,1110,265,31,112,6,8);
   box(0,d*409,1108,217,12,74,1,5);
   plate([0,d*416,1110],mul(X,-d),Z,163,45,43);
   for(const a of sides)cyl([a*114,d*410,1111],9,9,3,Y,6);
   for(const u of [-84,84]){
    D(u,d*203,957,28,204,3,4,17);
    D(u,d*203,870,33,28,1,3,17)
   }
   pipe([[d*91,288,1147],[d*91,288,1242],[d*91,-277,1242],[d*91,-277,1147]],10,4);
   for(const y of lanes)pipe([[d*91,y,1242],[d*91,y,1324],[d*52,y,1324]],7,17)
  }
  for(const y of lanes){
   turn([0,y,1151],Z,[[0,0],[0,54],[39,54],[57,43,3],[154,43,5],[171,51,3],[204,51],[212,39,3],[212,0]],2);
   for(const z of [1220,1290,1331])D(0,y,z,46,13,z===1290?6:1,2);
   D(0,y,1368,29,12,1,3);
   D(0,y,1376,16,7,13,1);
   D(0,y,975,53,154,2,5,38);
   for(const z of [907,945,983])D(0,y,z,55,13,17,1,39)
  }
 },t=>[[scan(t),0,0]],hardware);
 work('Focusing column',[0,0,785],()=>{
  box(0,0,810,199,461,71,5,12);
  box(0,0,767,212,459,28,2,6);
  label(0,-232,808,103,36);
  for(const d of sides)for(const s of sides){
   D(d*84,s*203,929,15,189,4);
   D(d*84,s*203,850,23,13,1,2);
   D(d*84,s*203,754,17,24,3,2)
  }
  for(const y of lanes){
   D(0,y,934,36,183,4);
   turn([0,y,753],Z,[[-133,0],[-133,26],[-126,39,3],[-96,39],[-48,54,3],[0,54],[4,0]],1);
   for(const z of [651,677,708])D(0,y,z,52,13,z===677?6:3,2);
   box(0,y,625,45,96,35,1,6);
   box(0,y,607,25,94,9,4,2);
   box(0,y,602,14,90,4,13,1)
  }
 },t=>[[scan(t),0,-66*focus(t)]],hardware);
 work('Exposure line',[0,0,500],()=>{
  for(const y of lanes){
   box(0,y,517,3.4,89,36,13);
   box(0,y,505,7,87,2,27)
  }
 },t=>t>.268&&t<.692?[[scan(t),0,0],Z,0,[hold(t,.268,.311,.648,.692),1,1]]:off);
 for(let n=0;n<6;n++){
  const start=-168+n*56;
  work('Conductor '+(n+1),[start,0,500],()=>{
   for(const y of lanes){
    const x=start+27;
    box(x,y,501,54,79,2,17,.65);
    box(x,y,502,36,42,2,1,.6);
    box(x,y,503.5,27,32,1.5,n%3===1?21:3,.5);
    for(const s of sides)for(let j=-1;j<=1;j++)
     box(x+12*j,y+s*29,502.5,5,17,1.6,4,.3)
   }
  },t=>[[load(t),0,0],Z,0,[wrap((432*read(t)-216-start)/54),1,1]])
 }
 // Constant-length festoon. Its return bend travels exactly half as far.
 const bend=t=>-359+scan(t)/2;
 for(const s of sides){
  const z=1160+54*s;
  work('Umbilical run '+s,[0,459,z],()=>{
   box(260,459,z,520,44,16,1,3);
   box(260,438,z,519,5,7,6,1)
  },t=>[[bend(t),0,0],Z,0,[((s>0?scan(t):0)-bend(t))/520,1,1]],hardware)
 }
 work('Rolling return',[0,459,1160],()=>{
  const path=Array.from({length:19},(_,n)=>[-54*sin(PI*n/18),459,1160-54*cos(PI*n/18)]);
  for(const q of [-13,0,13])sweep(path.map(p=>add(p,[0,q,0])),8,q?1:6,8);
  for(let j=1;j<18;j+=2)cyl(path[j],9,41,2,Y,8)
 },t=>[[bend(t),0,0]],hardware);
 work('Collector shoe',[0,447,1214],()=>{
  box(4,427,1214,65,106,39,3,6);
  box(4,381,1180,60,48,55,2,5)
 },t=>[[scan(t),0,0]],hardware);
 box(0,457,1070,72,53,113,2,7);
 box(0,422,994,68,115,67,1,6)
}

// A split magnetic yoke closes around the sample after the elevator clears
// the rails. The upper electrode then forges it against the insulated anvil.
// Its last 48 cm are the reduction in charge height, including the return.
function transmuter(work){
 locks(true);
 const feed=t=>622*(stroke(t,.008,.183)-1+stroke(t,.818,.992));
 const lift=t=>331*hold(t,.189,.332,.669,.81);
 const clamp=t=>hold(t,.323,.394,.609,.665);
 // Match the ram's .38 easing fraction over the compression stroke.
 const squash=t=>stroke(t,.439,.54,.38);
 const ram=t=>-115*hold(t,.346,.433,.555,.636)-48*hold(t,.439,.54,.556,.634);
 const heat=t=>hold(t,.365,.428,.542,.612);
 // Socket bored through the transfer rails, with a telescoping hydraulic foot.
 turn(O,Z,[[190,0],[190,253],[215,253],[230,195,3],[278,162],[408,162,2],[415,147,3],[415,113],[190,113,1]],1,32);
 D(0,0,404,174,22,6,3,116);
 around(10,a=>cyl(xy(a,224,219),9,11,3,Z,6));
 for(const z of [264,303,345,381])D(0,0,z,175,13,2,2,145);
 for(const s of sides){
  // The two stays carry the reaction load back down to the mounting feet.
  for(const d of sides){
   const x=s*356,y=d*353;
   seat(x,y,204,212,197,2);
   box(x,y,706,126,120,994,1,13);
   box(x,412*d,733,99,24,914,3,6);
   box(x,425*d,681,60,9,701,1,2);
   box(x,430*d,732,14,6,516,6,1);
   for(const z of [297,795,1093]){
    box(x,y,z,153,146,z===795?165:91,2,10);
    box(x,d*429,z,123,12,53,z===795?6:4,4);
    if(z===795)plate([x,d*436,z],mul(X,-d),Z,99,33,43);
    else for(const a of sides)cyl([x+a*40,d*436,z],9,8,2,Y,6)
   }
   beam([x+s*203,y,214],[x,y,616],67,86,2,10);
   beam([x+s*205,y,210],[x+s*71,y,489],35,93,6,7);
   box(x+s*198,y,222,117,148,61,1,7);
   pipe([[x+s*25,y,1081],[x+s*98,y,1081],[x+s*98,y,313],[x+s*25,y,313]],15,17,2.2);
   for(const z of [405,844,1021])cyl([x+s*98,y,z],21,29,2,Z,18,0,2)
  }
  box(s*356,0,1160,185,850,132,1,16);
  box(s*369,0,1244,194,850,76,6,12);
  box(s*356,0,1286,139,777,20,3,4);
  for(const d of sides){
   D(s*356,d*353,1302,51,32,2,4);
   cyl([s*356,d*353,1329],33,31,3,Z,8,0,4);
   D(s*356,d*353,1346,13,9,1,1)
  }
  box(0,s*349,1214,600,116,133,2,10);
  box(0,s*410,1230,492,21,79,5,5);
  plate([0,s*422,1232],mul(X,-s),Z,183,48,43);
  for(const d of sides)plate([d*202,s*422,1232],mul(X,-s),Z,68,45,24);
  // Side transformers, cooling loops and laminated feed bars.
  const x=s*657;
  box(x,0,786,282,565,126,2,16);
  box(x,0,850,265,544,34,1,6);
  box(x,-284,794,191,16,74,6,5);
  label(x,-293,795,126,39);
  for(const d of sides){
   const y=d*137;
   D(x,y,1025,88,331,1,6);
   for(let i=0;i<9;i++)D(x,y,896+29*i,101,17,17,3,81);
   for(const z of [884,1150]){
    D(x,y,z,113,32,3,5,73);
    for(const u of sides)D(x+u*76,y,z+16,9,13,1,2)
   }
   D(x,y,1190,94,58,5,8);
   D(x,y,1222,54,18,2,3);
   D(x,y,1237,28,29,4,3);
   for(const a of sides)box(x+a*74,y+d*70,1018,20,22,289,2,3);
   pipe([[x,y,1240],[x,y,1359],[s*217,y,1359],[s*181,y,1298]],17,4,3,12);
   for(const a of [491,567])cyl([s*a,y,1359],26,31,2,X,16,0,3);
   pipe([[x+s*80,y,872],[x+s*156,y,872],[x+s*156,y,1153],[x+s*97,y,1153]],10,3);
   for(const z of [888,1127])D(x+s*156,y,z,16,19,2,2)
  }
  for(const d of sides){
   box(s*434,d*86,794,236,55,55,1,6);
   box(s*445,d*86,825,220,33,15,17,3)
  }
 }
 // Two split cores are on independent X guides. A 237 cm clear radius admits
 // the round anvil carrier and the ram with the cores fully closed.
 for(const s of sides){
  box(0,s*345,806,706,94,122,1,10);
  box(0,s*396,797,571,14,87,2,4);
  box(0,s*406,824,535,10,12,4,2);
  for(const d of sides)box(d*235,s*408,793,69,14,41,6,4);
  work('Field pole '+s,[s*265,0,887],()=>{
   // A stack of two half-toroids, wound onto ceramic former rails.
   const arc=(r,z)=>Array.from({length:29},(_,j)=>{
    const a=(j/28-.5)*3.086;return [s*r*cos(a),r*sin(a),z]
   });
   for(const z of [881,946])sweep(arc(290,z),42,2,12);
   for(const z of [856,885,914,943,972])sweep(arc(334,z),13,17,10);
   for(const z of [869,956])sweep(arc(247,z),10,4,8);
   for(let j=-3;j<=3;j++){
    const a=j*.447;
    place([s*294*cos(a),294*sin(a),917],Z,s>0?a:PI-a,()=>{
     box(0,0,0,119,51,179,1,7);
     box(61,0,0,15,39,163,6,3);
     box(0,0,91,111,45,13,3,2);
     for(const d of sides)screw(35*d,0,99,6)
    })
   }
   for(const d of sides){
    box(s*102,d*320,877,131,60,68,3,6);
    box(s*74,d*344,884,117,65,38,2,4);
    box(s*119,d*351,905,19,38,11,7,2)
   }
  },t=>[[s*103*(1-clamp(t)),0,0]],hardware);
  // Heated pole shoes grow out of the recesses, never across the aperture.
  work('Flux strip '+s,[0,0,916],()=>{
   for(let i=-3;i<=2;i++){
    const arc=Array.from({length:7},(_,j)=>{
     const a=i*.447+.082+.283*j/6;return [s*331*cos(a),331*sin(a),916]
    });
    sweep(arc,9,13,8)
   }
  },t=>[[s*103*(1-clamp(t)),0,0],Z,0,[1+.056*heat(t),1+.056*heat(t),1]])
 }
 // Insulated thrust cap and oil accumulator.
 turn(O,Z,[[1105,0],[1105,236],[1130,286],[1269,286,2],[1301,240,6],[1338,229],[1360,207,3],[1380,207],[1380,0]],1,28);
 for(const z of [1138,1261])D(0,0,z,295,26,3,5,215);
 D(0,0,1393,162,44,5,7);
 D(0,0,1421,116,36,2,5);
 around(10,a=>cyl(xy(a,182,1385),9,11,3,Z,6));
 for(let i=-3;i<=3;i++)box(0,i*24,1441,155,13,9,1,2);
 D(0,0,1077,205,73,2,8,167);
 D(0,0,1048,188,28,3,4,167);
 work('Hydraulic sleeve',[0,0,398],()=>{
  D(0,0,427,104,58,4,0,81)
 },t=>[O,Z,0,[1,1,1+lift(t)/58]],hardware);
 work('Lift anvil',[0,0,470],()=>{
  D(0,0,446,122,48,1,5);
  D(0,0,453,131,18,6,2,86);
  D(0,0,432,109,22,3,3,84)
 },t=>[[0,0,lift(t)]],hardware);
 work('Upper electrode',[0,0,1060],()=>{
  D(0,0,1265,137,287,4,5);
  D(0,0,1126,166,41,2,5);
  D(0,0,1110,144,43,17,3);
  D(0,0,1114,159,11,3,2)
 },t=>[[0,0,ram(t)]],hardware);
 // The circular tray bridges the two wear strips. A concentric pack of
 // preforms is compressed into a denser billet and cools before unloading.
 const tray=t=>[feed(t),0,lift(t)];
 work('Annealing tray',[0,0,470],()=>{
  D(0,0,481,181,22,2,4);
  D(0,0,497,163,16,3,3);
  D(0,0,506,139,7,1,1);
  around(8,a=>cyl(xy(a,149,509),7,9,3,Z,6),PI/8)
 },t=>[tray(t)]);
 // Contact plane is 509.5 + 331 + 133 = 973.5 on first contact.
 const scale=t=>[1,1,1-48*squash(t)/133];
 work('Charge laminae',[0,0,509.5],()=>{
  D(0,0,576,112,133,3,3);
  for(let j=0;j<5;j++)D(0,0,522.8+26.6*j,119,24,20,3,104);
  D(0,0,640,85,5,4,2,35);
  around(6,a=>cyl(xy(a,66,641),6,3,1,Z,6))
 },t=>[tray(t),Z,0,scale(t)]);
 work('Incandescent seams',[0,0,509.5],()=>{
  for(let i=1;i<=4;i++)D(0,0,509.5+26.6*i,111,8,14,1,70)
 },t=>{
  const r=1+.103*heat(t);
  return [tray(t),Z,0,[r,r,scale(t)[2]]]
 })
}

// A stadium vacuum line. Both the pipe sweep and the field packet sample
// this centreline by distance. The packet orients to the local tangent even
// through the straight-to-bend transition.
function accelerator(work){
 const A=452,R=518,H=779,B=PI*R,P=4*A+2*B;
 function path(u,r=R,z=H){
  let d=(u+P*4)%P;
  if(d<A)return [[d,-r,z],0];
  d-=A;
  if(d<B){const a=d/R;return [[A+r*sin(a),-r*cos(a),z],a]}
  d-=B;
  if(d<2*A)return [[A-d,r,z],PI];
  d-=2*A;
  if(d<B){const a=d/R;return [[-A-r*sin(a),r*cos(a),z],PI+a]}
  return [[-A+d-B,-r,z],T]
 }
 function circuit(r,z,tube,paint,seg,cut=124){
  const points=[],tangent=[];
  for(let k=0;k<=144;k++){
   const [p,a]=path(cut+(P-cut*2)*k/144,r,z);
   points.push(p);tangent.push(xy(a))
  }
  sweep(points,tube,paint,seg,true,tangent)
 }
 circuit(R,H,54,1,14);
 for(const s of sides){
  circuit(R+s*91,H-25,15,17,9);
  circuit(R+s*84,H-64,10,3,8);
  circuit(R+s*41,H+47,10,4,8);
  circuit(R+s*22,H+51,6,20,8)
 }
 // Compact quadrupoles, with a second set of vacuum couplings separating
 // adjacent magnets. Outer saddles brace the return curves against the deck.
 const stations=[303,P-303,P/2-314,P/2+314];
 // Laminated cores are cut on sixteen flats. Use one continuous stepped
 // section per shell so the interfaces between buried rings need no faces.
 function sleeve(x,r,h,c,hole,edge){
  const d=h/2;
  turn([x,0,0],X,[[-d,hole],[-d,r-edge],[edge-d,r],[d-edge,r],[d,r-edge],[d,hole],[-d,hole,1]],c,16,false)
 }
 for(let n=0;n<4;n++)for(const d of [A,3*A+B])stations.push(d+B*(n+.5)/4);
 for(const [i,u] of stations.entries()){
  const [p,a]=path(u);
  place(p,Z,a,()=>{
   const light=i>=4&&i%2===1;
   seat(0,0,204-H,221,289,2);
   box(0,0,-323,156,179,497,1,14);
   box(0,0,-491,190,225,84,2,11);
   for(const s of sides){
    box(0,s*91,-336,133,20,219,light?3:6,5);
    box(0,s*106,-333,108,13,133,1,4);
    plate([0,s*114,-338],mul(X,-s),Z,82,100,26);
    box(0,s*109,-418,68,10,12,4,1);
    beam([0,s*124,-552],[0,s*81,-433],112,33,3,5);
    box(0,s*110,-85,173,67,112,2,10);
   }
   box(0,0,-157,241,302,52,2,6);
   box(0,0,-127,192,261,26,3,6);
   sleeve(0,111,208,1,74,7);
   for(const d of sides){
    sleeve(d*102,123,29,3,73,4);
    sleeve(d*121,102,16,2,73,2);
    sleeve(d*137,80,28,4,72,2);
    for(const s of sides)box(d*83,0,-128,34,276,24,1,3);
    for(const u of [-49,49])cyl([d*117,u,94],8,12,1,X,6)
   }
   for(let j=-2;j<=2;j++)sleeve(j*29,120,23,17,107,3);
   for(const s of sides){
    box(0,s*117,21,178,45,141,light?2:6,9);
    box(0,s*141,28,122,14,65,1,3);
    plate([0,s*149,27],mul(X,-s),Z,103,33,43);
    box(0,s*78,109,130,86,45,light?5:2,6);
    for(const d of sides)screw(d*44,s*92,134,7);
    pipe([[-77,s*115,66],[-77,s*139,145],[77,s*139,145],[77,s*115,66]],8,3);
   }
   box(0,0,140,176,116,38,light?6:5,6);
   box(0,0,161,148,81,12,1,3);
   for(let j=-3;j<=3;j++)box(j*18,0,169,9,63,8,3,1)
  });
  const sign=i===0||i===2?1:i===1||i===3?-1:1;
  const [q,v]=path(u+sign*184);
  place(q,Z,v,()=>{
   sleeve(0,74,50,3,69,1);
   for(const d of sides)sleeve(d*24,86,12,2,68,2);
   for(const s of sides){
    box(0,s*76,-26,38,68,34,2,4);
    box(0,s*93,-9,25,44,20,6,4)
   }
  })
 }
 // The attached RF cabinets stand either side of the removable target.
 for(const s of sides){
  const x=s*384;
  seat(x,0,210,403,526,1);
  box(x,0,371,359,462,303,2,22);
  box(x,-231,372,314,25,221,1,6);
  label(x,-245,386,265,143,26);
  box(x,-246,292,201,17,28,6,3);
  box(x,0,510,393,498,59,3,8);
  box(x,0,557,359,452,56,1,11);
  box(x,0,788,237,350,489,1,15);
  for(const d of sides){
   const y=d*142;
   D(x,y,810,121,496,2,11);
   for(const z of [607,1032]){
    D(x,y,z,137,46,3,5,92);
    for(const a of sides)D(x+a*109,y,z+23,9,10,1,1)
   }
   for(let j=0;j<7;j++)D(x,y,680+46*j,129,25,17,4,117);
   D(x,y,1081,119,69,5,12);
   D(x,y,1122,78,29,2,4);
   D(x,y,1141,41,21,4,2);
   for(const a of sides){
    box(x+a*92,y+d*87,820,38,54,391,1,6);
    box(x+a*93,y+d*115,818,26,14,335,3,3);
    D(x+a*92,y+d*87,1016,18,34,2,3)
   }
   pipe([[x,y,1143],[x,y,1234],[s*596,y,1234],[s*596,y,721],[s*456,y,721]],24,3,3.5,12);
   for(const z of [804,1103])D(s*596,y,z,35,44,2,4);
   pipe([[s*546,y,1215],[s*546,d*334,1215],[s*340,d*334,1215],[s*340,d*518,1215],[s*340,d*518,934]],17,4,4,10);
   for(const z of [1006,1136])D(s*340,d*518,z,26,39,1,3);
   for(const a of sides)cyl([s*340,d*518,981+67*(1+a)],23,14,17,Z,14,15,2);
   box(x,d*282,815,153,37,404,1,7);
   box(x,d*304,1011,149,24,65,6,6);
   plate([x,d*318,1012],mul(X,-d),Z,110,34,43);
   for(let i=0;i<8;i++)box(x,d*303,667+i*38,119,14,24,2,4)
  }
  box(x,0,1048,289,139,166,2,11);
  box(x,0,1139,268,111,36,6,6);
  for(const q of sides)pipe([[x+q*70,0,1146],[x+q*70,0,1290],[x+q*70,147,1290],[x+q*70,147,1111]],10,1);
  // A rising bank of indicators follows the actual charging interval.
  work('Cavity charge '+s,[x,0,652],()=>{
   for(const d of sides)for(const a of sides)
    box(x+a*41,d*313,807,19,9,310,13,3)
  },t=>[O,Z,0,[1,1,hold(t,.027,.233,.825,.911)]])
 }
 // Clearance to the moving sample is defined by the horn tips at x=±101.
 for(const d of sides){
  const x=d*161;
  cyl([x,-R,H],87,97,2,X,20,64,3);
  for(const q of sides)cyl([x+q*41,-R,H],95,17,3,X,22,65,3);
  cyl([d*112,-R,H],86,22,6,X,18,65,3);
  for(const q of sides)cyl([x,-R+q*88,H-33],25,85,1,X,12);
  box(x,-R,639,95,144,183,1,7);
  box(x,-R,602,130,171,69,2,8);
  for(const s of sides)box(x,-R+s*81,630,75,22,111,6,5)
 }
 // The target shuttle slides out on a transverse way during the last lap.
 // The packet makes one clear pass through the gap before the target arrives.
 box(0,-245,374,314,833,364,1,19);
 box(0,-245,557,412,849,51,2,8);
 box(0,-240,596,187,850,40,1,8);
 box(0,-666,392,257,28,242,2,8);
 label(0,-682,412,182,153,41);
 box(0,-689,309,212,19,35,6,3);
 for(const d of sides){
  box(d*71,-250,628,32,709,29,3,4);
  box(d*71,-596,650,43,28,45,6,5);
  box(0,100*d+188,775,349,94,415,2,15);
  beam([d*124,289,635],[d*125,459,719],61,59,2,6);
  box(d*125,440,543,82,157,419,1,10);
  seat(d*125,442,205,160,218,3);
  box(d*125,450,279,122,182,148,2,10)
 }
 box(0,208,987,364,293,77,6,11);
 box(0,208,1032,276,203,29,2,4);
 plate([0,208,1048],X,Y,231,166,26);
 label(0,39,930,164,44);
 box(0,167,733,277,248,308,0,7);
 box(0,-43,918,318,139,46,2,8);
 for(const d of sides)box(d*143,-49,754,38,132,315,3,5);
 cyl([0,-224,627],15,676,3,Y,12);
 const insert=t=>hold(t,.543,.726,.853,.982);
 const shift=t=>-44-474*insert(t);
 work('Target slide',[0,0,641],()=>{
  box(0,0,665,179,160,45,2,7);
  box(0,0,699,142,156,31,6,4);
  box(0,0,740,117,127,58,1,4);
  for(const s of sides){
   box(s*65,0,772,22,101,106,3,4);
   box(s*71,0,798,34,126,37,2,4);
   box(s*71,-64,795,21,9,19,7,1);
   for(const a of sides)screw(s*71,a*44,819,5)
  }
 },t=>[[0,shift(t),0]],hardware);
 work('Target sleeve',[0,0,743],()=>{
  cyl([0,0,829],50,100,2,X,18,21,3);
  for(const s of sides){
   cyl([s*39,0,829],59,20,4,X,18,19,3);
   cyl([s*44,0,829],37,22,1,X,18,17)
  }
  cyl([0,0,829],15,111,17,X,16)
 },t=>[[0,shift(t),0]]);
 // Copper core is coaxial with the packet at H+50. The heated band
 // emerges from under the sleeve only as the bunch reaches the target.
 const hit=t=>hold(t,.789,.807,.83,.856);
 work('Activation band',[0,0,829],()=>{
  cyl([0,0,829],49,49,14,X,28,38,3)
 },t=>[[0,shift(t),0],X,0,[1,1+.20*hit(t),1+.20*hit(t)]]);
 const travel=t=>88+(P*2-6)*stroke(t,.191,.824,.22);
 for(let j=0;j<4;j++){
  work('Bunch '+j,O,()=>{
   cyl(O,11-j*1.5,33-j*3,j?13:27,X,12,0,4)
  },t=>{
   const s=travel(t)-j*39;
   if(s<103||s>P*2-54.1)return off;
   const [p,a]=path(s,R,H+50);
   return [p,Z,a]
  })
 }
}
module.exports=function fields({b,work}){
 const author={Imprinter:imprinter,Transmuter:transmuter,Accelerator:accelerator}[b.id];
 if(!author)throw Error('Missing process equipment for '+b.id);
 author(work)
};
