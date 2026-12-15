'use strict';
// Local origin sits 204 cm above the belt foundations, at the same datum
// as the service deck on the other wet-process machines.
const M=require('./mesh.cjs');
const {X,Y,Z,O,PI,T,cos,sin,around,place,mul,box,plate,beam,cyl,rod,turn,sweep,ring}=M;
const {stroke,hold}=require('./motion.cjs'),{serviceDoor}=require('./hardware.cjs');
const {line,flange,cartridge,motor,dim}=require('./units4.cjs');
const sides=[-1,1],cx=-238;
const strokeDepth=t=>3*hold(t,.026,.088,.832,.938)+
  94*hold(t,.09,.274,.756,.949)+75*hold(t,.327,.495,.756,.949)+
  56*hold(t,.557,.724,.756,.949)-14*hold(t,.275,.295,.314,.348)-12*hold(t,.5,.519,.539,.568);
const drillTurn=t=>-T*10*stroke(t,.029,.826,.17);
const screen=t=>T*11*stroke(t,.152,.965,.13);
const wash=t=>hold(t,.039,.145,.707,.794);
function studs(x,y,z,r,n=8){
 around(n,a=>{const p=x+r*cos(a),q=y+r*sin(a);
  cyl([p,q,z],9,3,1,Z,12,4);cyl([p,q,z+4],6,8,4,Z,6)
 })
}
function terminal(x,y,z,w,d,h,c){
 box(x,y,z,w,d,h,1,10);
 box(x,y,z+h/2-16,w+12,d+12,31,c,7);
 box(x,y,z-h/2+17,w+8,d+8,24,2,5);
 serviceDoor(x,y-d/2-3,z-5,w-21,h-83,41)
}
function bearing(x,y,z){
 cyl([x,y,z],55,67,1,X,20,20,5);
 for(const s of sides)cyl([x+30*s,y,z],61,12,3,X,24,19,2)
}
module.exports=function mine({b,work}){
 const moving=(name,p,shape,fn)=>work(name,p,shape,fn,{hardware:true});
 // Reinforced plinth and a concentric casing. The upper lip, drill shaft
 // and bit all share a centreline; use an open throat under the auger.
 for(const s of sides){
  box(cx+259*s,0,241,267,704,92,2,16);
  box(cx,239*s,241,258,226,92,2,10);
  box(cx+255*s,0,281,247,656,27,1,7);
  box(cx,s*228,281,267,200,27,1,6)
 }
 dim(cx,0,242,185,95,1,105);
 dim(cx,0,315,264,55,3,106);
 dim(cx,0,359,219,62,2,105);
 dim(cx,0,400,222,32,6,105);studs(cx,0,417,195,16);
 dim(cx,0,432,162,40,1,101);
 dim(cx,0,454,145,14,4,100);
 dim(cx,0,467,148,16,2,98);
 studs(cx,0,476,130,12);
 ring([cx,0,439],Z,176,14,4,36);
 for(let k=0;k<8;k++)place([cx,0,379],Z,k*PI/4,()=>{
  box(235,0,-36,40,45,74,1,6);box(240,0,7,55,55,15,3,4);
  cyl([242,0,17],10,8,7,Z,6)
 });
 // Four built-up H sections with bolted footplates, polished slide rails,
 // triangulated rear ties and replaceable rack strips on each cheek.
 for(const s of sides){
  const x=cx+281*s;
  for(const d of sides){
   const y=d*239;
   box(x,y,315,152,152,43,3,8);
   for(const u of sides)for(const v of sides)cyl([x+u*56,y+v*55,341],9,11,4,Z,6);
   box(x,y,943,34,93,1231,1,5);
   for(const v of sides)box(x+v*37,y,943,34,109,1234,2,6);
   box(x,y,936,83,96,1164,6,5);
   for(let j=0;j<5;j++){
    const z=384+j*264;
    box(x,y,z,127,124,41,2,6);
    for(const u of sides)cyl([x+u*43,y-65,z],7,9,4,Y,6);
   }
   beam([x,y,741],[x+s*122,y,226],61,59,2,5);
   box(x+s*120,y,217,108,160,39,3,8);
   for(const v of sides)cyl([x+s*134,y+v*55,237],8,9,4,Z,6);
  }
  box(x,0,1558,169,608,122,2,12);
  box(x,0,1590,179,585,31,6,6);
  box(x,0,510,84,489,76,2,6);
  dim(x,-134,996,23,997,4);
  for(const z of [542,1461])dim(x,-134,z,43,45,1,23);
  for(let k=0;k<18;k++)box(x+47*s,-205,620+k*48,26,43,16,k%5===0?7:3,2);
  // A stationary cylinder barrel swallows the moving piston at full retract.
  dim(x,119,1310,54,421,6,26);
  for(const z of [1114,1467])dim(x,119,z,62,28,2,24);
  dim(x,119,1092,41,17,3,25);
  moving('Crowd piston '+s,[x,119,1045],()=>{
   dim(x,119,1219,24,375,4);
   dim(x,119,1053,48,40,2);studs(x,119,1074,38,6)
  },t=>[[0,0,-strokeDepth(t)]]);
 }
 for(let level=0;level<3;level++){
  const z=422+level*355;
  for(let s of sides)beam([cx+228*s,273,z],[cx-228*s,273,z+331],34,37,3,4);
  box(cx,273,z+165,93,54,78,1,5);
  for(const s of sides)cyl([cx+27*s,242,z+165],8,9,4,Y,6)
 }
 // Top traverse with paired grooved sheaves. The hanging rope length and
 // sheave rotation are derived from the actual crosshead displacement.
 for(const d of sides){
  box(cx,d*211,1544,582,100,111,6,9);
  box(cx,d*261,1544,458,14,67,1,4);
  plate([cx,d*269,1544],mul(X,-d),Z,288,54,d>0?43:24);
  for(const s of sides)for(let i=0;i<2;i++)cyl([cx+s*(191+i*19),d*273,1544],6,11,4,Y,6);
 }
 for(const s of sides){
  const x=cx+192*s;
  for(const v of sides){
   box(x+v*39,0,1600,24,209,134,3,7);
   bearing(x+v*47,0,1630)
  }
  cyl([x,0,1630],17,178,4,X,18);
  moving('Return sheave '+s,[x,0,1630],()=>{
   cyl([x,0,1630],82,36,1,X,28,22,3);
   for(const v of sides)cyl([x+v*19,0,1630],92,8,6,X,28,20,1);
   around(8,a=>cyl([x,62*cos(a),1630+62*sin(a)],6,54,4,X,6));
  // The return bearings leave 22 cm between their inner flanges. Fit
  // the 54 cm pin stock to that opening, keeping the 12 cm rope groove
  // clear and indexing the fasteners between stationary flange flats.
  },t=>[O,X,.042+strokeDepth(t)/86,[.405,1,1]]);
  sweep(Array.from({length:25},(_,j)=>[x,-86*cos(PI*j/24),1630+86*sin(PI*j/24)]),6,1,8,false);
  rod([x,86,1191],[x,86,1630],6,1,10);
  box(x,106,1214,74,106,94,2,7);
  beam([x,161,1207],[x,250,1207],40,40,1);
  moving('Hoist line '+s,[x,-86,1630],()=>rod([x,-86,1090],[x,-86,1630],6,1,10),
   t=>[O,Z,0,[1,1,(540+strokeDepth(t))/540]]);
 }
 moving('Crosshead',[cx,0,998],()=>{
  box(cx,0,996,608,310,115,1,14);
  box(cx,0,1022,575,340,92,6,8);
  box(cx,-173,1003,403,31,102,2,7);
  plate([cx,-190,1003],X,Z,224,66,43);
  for(let s of sides){
   const x=cx+281*s;
   box(x,0,990,116,315,137,2,10);
   for(let d of sides)dim(x,-134,993+d*57,49,37,3,24);
   for(let j=0;j<5;j++)box(x,-169,959+j*16,72,19,7,1,2);
   dim(cx+s*192,-86,1077,27,38,4,6)
  }
  flange([cx,0,937],Z,142,12);
  motor(cx,0,1061,116,255);
  dim(cx,0,1365,59,69,2);dim(cx,0,1403,73,16,4);
  for(let s of sides)line([[cx+s*96,0,1180],[cx+s*162,0,1180],[cx+s*162,0,1052]],12)
 },t=>[[0,0,-strokeDepth(t)]]);
 // Hinged power conduit rolls behind the moving head. Its two straight
 // limbs pay out equal and opposite lengths.
 const curl=t=>1256-strokeDepth(t)*.5;
 for(let k=0;k<2;k++){
  const y=176+k*66;
  moving('Cable limb '+k,[cx,y,1256],()=>{
   for(let d of [-15,0,15])rod([cx+d,y,1006],[cx+d,y,1256],6,d?1:7,8)
  },t=>[[0,0,curl(t)-1256],Z,0,[1,1,(250+(k?-1:1)*strokeDepth(t)*.5)/250]]);
 }
 moving('Cable loop',[cx,209,1256],()=>{
  for(let d of [-15,0,15])sweep(Array.from({length:17},(_,j)=>[cx+d,209-33*cos(j*PI/16),1256+33*sin(j*PI/16)]),6,d?1:7,8,false)
 },t=>[[0,0,curl(t)-1256]]);
 box(cx,252,1000,121,47,44,2,6);
 moving('Rotary drill',[cx,0,897],()=>{
  dim(cx,0,895,97,72,3,24);
  dim(cx,0,861,101,21,2,22);
  around(12,a=>cyl([cx+89*cos(a),89*sin(a),876],7,50,4,Z,6));
  dim(cx,0,670,43,405,4);
  for(let i=0;i<9;i++)dim(cx,0,489+i*42,46,8,1,40);
  // Continuous helical flute with staggered carbide edges.
  for(const d of sides){
   const helix=Array.from({length:96},(_,j)=>{
    const a=T*2.64*j/95;return [cx+d*63*cos(a),d*63*sin(a),481+j*3.83]
   });
   sweep(helix,21,2,8,false);
   for(let j=0;j<95;j+=5){
    const t=T*2.64*j/95;place(helix[j],Z,t,()=>box(d*15,0,-5,24,18,21,j%10?4:7,2))
   }
  }
  dim(cx,0,470,86,44,1);dim(cx,0,448,88,13,3);
  around(8,a=>place([cx,0,439],Z,a,()=>box(62,0,1,46,23,21,4,4,.15)))
 },t=>[[0,0,-strokeDepth(t)],Z,drillTurn(t)]);
 // Pump skid, guarded hose riser and two metered rinse nozzles.
 cartridge(-749,-36,200,96,452,6);motor(-749,-36,650,61,103);
 line([[-843,134,164],[-843,134,355],[-733,134,355],[-733,26,355]],19);
 line([[-743,-106,501],[-743,-365,501],[cx,-365,501],[cx,-219,501]],20);
 for(const s of sides){
  const x=cx+s*106;
  line([[cx,-230,500],[x,-230,500],[x,-161,500],[x,-122,516]],13);
  rod([x,-124,516],[x,-108,536],17,2,16);
  moving('Wash valve '+s,[x,-201,511],()=>{
   dim(x,-201,533,13,59,4);dim(x,-201,563,29,12,6)
  },t=>[[0,0,21*wash(t)],Z,PI*.4*wash(t)]);
  work('Coolant stream '+s,[x,-107,531],()=>rod([x,-107,531],[x,-88,468],7,13,10),
   t=>[O,Z,0,[1,1,.001+.999*wash(t)]]);
 }
 terminal(-673,330,426,191,219,455,6);
 for(let s of sides)line([[-667+s*21,312,650],[-667+s*21,312,803],[-540+s*16,312,803],[-540+s*16,312,1244],[-519+s*15,246,1244]],10,s>0?1:7);
 // The outfeed passes beneath a hood into a vibrating slotted screen.
 // Coarse pieces stay above the slot bank. Fines drop into a second
 // return channel and both leave beneath their own discharge hoods.
 box(55,0,385,231,378,178,2,15);
 box(46,0,471,258,391,38,6,6);
 for(let s of sides){
  box(393,221*s,258,686,47,127,2,10);
  for(let j=0;j<3;j++)box(173+j*225,246*s,255,211,15,83,6,4);
  for(let x of [205,565]){
   dim(x,214*s,321,37,67,1);
   for(let n=0;n<5;n++)dim(x,214*s,294+n*13,40,7,4,25)
  }
  box(691,s*117,315,250,202,251,2,11);
  box(704,s*117,438,234,215,30,6,7);
  plate([708,s*117,454],X,Y,158,96,s<0?42:43);
  for(let j=0;j<3;j++)box(737+j*23,s*230,361,15,14,73,1,3)
 }
 moving('Grading screen',[364,0,365],()=>{
  for(let y of [-188,0,188])box(357,y,395,475,16,68,2,4);
  for(let j=0;j<21;j++){
   const x=148+j*21;
   box(x,-94,363,19,166,18,3,2);
  }
  for(let j=0;j<8;j++)box(358,17+j*22,363,438,8,18,4,2);
  for(let s of sides){
   box(358,s*214,368,463,39,29,1,6);
   for(let j=0;j<5;j++)cyl([201+j*81,s*237,366],8,10,7,Y,6)
  }
 },t=>[[4*sin(screen(t)),0,5*cos(screen(t))]]);
 for(const s of sides){
  moving('Screen eccentric '+s,[378,251*s,339],()=>{
   cyl([378,251*s,339],61,38,2,Y,24,0,5);
   cyl([378,273*s,339],52,12,6,Y,24,21,2);
   cyl([378,281*s,373],13,16,4,Y,10)
  // Leave 1.25 cm between the rotating cheek and the shaker side rail.
  },t=>[[0,s*2.75,0],Y,screen(t)])
 }
 box(368,102,283,491,189,20,1,3);
 for(let j=0;j<6;j++){
  const t0=.178+j*.085;
  for(const s of sides){
   const base=s<0?389:378;
   work((s<0?'Coarse ore ':'Screenings ')+j,[72,94*s,base],()=>{
    for(let k=-1;k<=1;k++)box(72+k*9,94*s+k*44,base,s<0?32:8,s<0?35:11,s<0?34:12,k===0?3:17,3,.17*k)
   },t=>{
    const u=stroke(t,t0,t0+.302,.15);
    const drop=s<0?0:79*stroke(u,.365,.632);
    const bounce=5*cos(screen(t))*(s<0?1:1-stroke(u,.305,.391));
    return [[598*u,0,bounce-drop],Z,0,[1,1,hold(u,.005,.061,.91,.995)]]
   })
  }
 }
 terminal(433,364,406,528,155,407,2);
 for(let j=0;j<3;j++){
  let x=247+182*j;
  motor(x,364,604,57,92);
  line([[x,322,656],[x,263,656],[x,263,461]],11);
 }
 box(445,-358,264,666,117,134,2,12);
 for(let j=0;j<3;j++)serviceDoor(225+j*219,-418,265,209,109,j===1?43:42);
 line([[650,-124,244],[650,-357,244],[765,-357,244],[765,-357,159]],16)
};
