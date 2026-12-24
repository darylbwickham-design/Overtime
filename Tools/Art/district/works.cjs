'use strict';
const R=require('./rig.cjs'),{X,Y,Z,O,T,PI,pair,pose,step,window,hide,H,fl,box,cyl,beam,pipe,rod,ring,turn,around,plate,place,motor,rail,tower,ported,dial,fan,sight,cos,sin}=R;
const { _bed:bed,_roll:roll }=require('./lines.cjs'),{_valve:valve,_headers:headers,_condenser:condenser}=require('./vessels.cjs');
function gantrySupports(span,w,top,c){
 for(const s of pair){
  for(const t of pair){
   let x=span*s,y=w*t;
   box(x,y,(441+top)/2,62,67,top-421,2,6);
   for(let j=0;j<4;j++)box(x,y,485+(top-520)*j/3,76,81,17,3,2);
   rod([x+31*s,y+33*t,453],[x+31*s,y+33*t,top],6,6);
   beam([x,y,top-121],[x-s*112,y,top],23,34,3)
  }
  box(0,s*w,top,span*2+105,83,64,c,6);box(0,s*w,top+34,span*2+94,73,13,3,3);
  box(s*span,0,top-8,72,2*w-24,38,2,5);
  plate([0,s*w-42,top],X,Z,span*1.48,24,32)
 }
}
function die(g,type){
 const hot=type==='hot',sheet=type==='laminate',contact=type==='contact',wide=type==='pallet';
 const span=contact?182:wide?354:296,w=wide?226:172;
 const roof=hot?1307:899;
 gantrySupports(span,w,roof,hot?6:3);
 box(0,0,508,span*2+61,w*2+71,112,2,9);box(0,0,572,span*2-74,w*2-34,25,3,3);
 const z=585;
 const stroke=hot?287:sheet?88:117,count=hot?3:wide?2:1;
 const down=u=>{let n=0;for(let j=0;j<count;j++){const a=.165+j*.602/count,t=.604/count;n+=window(u,a,a+t*.43,a+t*.57,a+t*.99)}return n};
 const size=wide?461:contact?154:351;
 const crush=u=>{let q=0;for(let i=0;i<count;i++){const a=.165+i*.602/count;q+=step(u,a+.27/count*.604,a+.43/count*.604)/count}return q};
 const gap=u=>37+(hot?61:sheet?34:14)*(1-crush(u));
 const lift=u=>stroke*(1-down(u));
 const top=roof+62;
 box(0,0,roof,span*1.82,w*2,74,1,8);
 for(const v of pair){
  const x=v*span*.76;
  rod([x,0,557],[x,0,top],19,4);
  ported(x,0,roof+28,43,91,3);
  pipe([[x,0,roof+143],[x,112,roof+143],[x,241,roof+55],[x,241,442]],12,4)
 }
 ported(0,0,roof+33,81,hot?176:102,6);dial(0,-88,roof+81,29);
 g.work('Guided tool',[0,0,z],Z,()=>{
  const hh=z+34;
  box(0,0,hh+38,size,w*1.55,66,2,7);box(0,0,hh+38,span*1.56,44,41,3,4);
  box(0,0,hh+1,size*.91,w*1.36,11,4,2);
  
  box(0,-w*.78,hh+34,size*.89,13,43,6,4);
  for(const v of pair)cyl([v*span*.76,0,hh+42],32,71,2,Z,12,21)
 },u=>pose([0,0,lift(u)+gap(u)-29]));
 g.work('Supported stock',[0,0,z],Z,()=>{
  if(wide){for(let i=-2;i<=2;i++)box(i*79,0,z+22,72,306,13,19,2);for(let t of [-1,0,1])box(0,t*115,z+7,401,37,16,17,2)}
  else if(sheet){for(let n=0;n<4;n++)box(0,0,z+4+n*9,310,218,8,n%2?10:8,1)}
  else if(contact)box(0,0,z+18,119,81,36,10,2);
  else if(hot)cyl([0,0,z+18],73,36,14,Z,22,0,4);
  else turn([0,0,z],Z,[[0,0],[0,99],[9,117],[36,119],[36,103,4],[17,94,2],[15,0]],3,20);
 },u=>u<.025||u>.99?hide():pose([0,(-w*.75*(1-step(u,.02,.151))+w*.75*step(u,.801,.99)),0],0,[hot?.77+.59*crush(u):1,hot?.78+.49*crush(u):1,gap(u)/(wide?28.5:36)]));
 g.work('Hydraulic ram',[0,0,roof],Z,()=>cyl([0,0,roof-150],41,300,4),u=>pose(O,0,[1,1,(roof-(z+34+68+lift(u)+gap(u)-29))/300]));
 if(hot){for(let i=0;i<3;i++){
  const at=.25+i*.2;
  g.work('Scale break '+i,[0,0,z+16],Z,()=>around(9,(a,n)=>place([0,0,z+16],Z,a,()=>box(71+n*2,0,0,11,6,5,n%2?14:18,1))),u=>{
   const t=(u-at)/.095;return t<0||t>1?hide():pose([0,0,65*sin(PI*t)-31*t],0,[1+1.7*t,1+1.7*t,1])
  })
 }}
 box(-span-43,189,454,176,166,51,2,4);motor(-span-43,189,549,64,143);H.guard(span*.81,-w-84,537,136,126,6)
}
function lathe(g,wheel){
 const h=wheel?689:644;
 bed(316,563);
 box(-304,0,617,184,369,297,2,12);box(-304,0,760,199,379,43,6,5);
 for(let j=0;j<6;j++)box(-303,-188,558+23*j,127,9,11,1);
 motor(-288,0,862,79,196);
 const p=[0,0,h];
 g.work('Chuck and blank',p,X,()=>{
  cyl([-160,0,h],wheel?142:96,111,3,X,21,0,7);
  for(const n of [-203,-122])cyl([n,0,h],wheel?146:102,14,1,X,22);
  around(3,a=>place([-94,0,h],X,a,()=>box(0,0,wheel?104:64,33,49,52,2,5)));
  if(wheel){
   turn([0,0,h],X,[[-88,0],[-88,63],[-43,67],[-43,153],[-19,153,4],[-19,137,2],[42,137,4],[42,98,3],[22,92,2],[22,51],[81,46,4],[81,0,3]],3,30);
   around(8,a=>cyl([26,73*cos(a),h+73*sin(a)],13,11,1,X,10))
  }else{
   cyl([71,0,h],54,326,3,X,20,0,5);for(let n=0;n<4;n++)cyl([52+n*28,0,h],66,15,4,X,22)
  }
 },u=>pose(O,T*8*step(u,.055,.9)));
 box(326,0,h-39,119,254,209,2,12);
 g.work('Tailstock',[267,0,h],X,()=>{cyl([272,0,h],42,153,4,X,20);cyl([187,0,h],21,103,1,X,16)},u=>pose([wheel?-55*window(u,.01,.083,.87,.99):95,0,0]));
 const yy=wheel?-219:-144;
 const travel=u=>[(wheel?68:225)*window(u,.21,.69,.832,.978),-58*(1-window(u,.095,.2,.696,.81)),0];
 g.work('Tool slide',[0,yy,h],Z,()=>{
  box(-19,yy,h-63,132,109,174,6,7);box(-19,yy,h+31,139,106,27,2,4);
  box(-19,yy+44,h,27,91,21,4,3);box(-19,yy+86,h,19,17,15,7,2)
 },u=>pose(travel(u)));
 g.work('Cut swarf',[-19,yy+86,h],Z,()=>{
  for(let q=0;q<8;q++)ring([-19+6*cos(q),yy+86-q*3,h-q*7],Y,9,2,4,10)
 },u=>u<.21||u>.695?hide():pose(travel(u),T*9*u));
 box(316,0,h+101,131,294,24,6,3);dial(316,-137,h+17,31);
 pipe([[-329,169,773],[-329,251,893],[43,251,893],[43,107,h+171]],12,4)
}
function winder(g,glass){
 const z=666;
 for(let s of pair){
  box(s*216,0,574,76,252,274,2,7);box(s*216,0,458,138,309,35,3,4);
  cyl([s*216,0,z],68,91,1,X,20,0,7)
 }
 g.work('Take-up mandrel',[0,0,z],X,()=>{
  cyl([0,0,z],63,563,2,X,18);
  for(let s of pair){
   cyl([s*152,0,z],166,19,3,X,27,0,5);
   around(8,a=>cyl([s*165,111*cos(a),z+111*sin(a)],23,9,1,X,10));
   cyl([s*279,0,z],41,19,6,X,8)
  }
 },u=>pose(O,T*8*step(u,.085,.858)));
 const progress=u=>step(u,.09,.854);
 g.work('Laid winding',[0,0,z],X,()=>{
  for(let j=-11;j<=11;j++)cyl([j*12,0,z],132,11.6,glass?5:10,X,26,0,2)
 },u=>{const s=.49+.51*progress(u);return pose(O,T*8*progress(u),[1,s,s])});
 rod([-322,-164,895],[329,-164,895],16,4);
 for(let s of pair)box(307*s,-164,675,51,52,486,2,5);
 const path=u=>129*cos(T*3*progress(u));
 g.work('Traverse eye',[0,-164,895],Z,()=>{
  box(0,-164,895,56,69,76,6,6);cyl([0,-164,852],16,36,2)
 },u=>pose([path(u),0,0]));
 g.work('Drawn filament',[0,-164,850],X,()=>rod([0,-164,850],[0,-164,650],6,glass?5:10),u=>{
  const r=65+67*progress(u),alpha=Math.atan2(164,184)-Math.asin(r/Math.hypot(184,164));
  return pose([path(u),0,0],alpha,[1,1,Math.sqrt(184**2+164**2-r*r)/200])
 });
 if(glass){box(0,-164,993,711,156,99,2,13);for(let n=-4;n<=4;n++)cyl([n*61,-164,933],17,37,10);tower(-363,172,418,627,91,4)}
 else{motor(-362,0,663,78,149);box(-360,0,511,171,194,169,1,6);cyl([0,241,657],121,320,10,X,22);for(let v of pair){box(v*184,241,561,63,185,245,2,6);cyl([161*v,241,657],132,17,3,X,21)}}
}
function timber(g){
 bed(248,593);for(let s of pair)box(0,127*s,626,806,18,81,3,3);
 box(-332,0,653,192,202,139,2,6);cyl([-332,0,651],64,246,6,X,16);
 g.work('Hydraulic pusher',[-240,0,653],X,()=>{
  box(-240,0,653,28,191,116,2,5);cyl([-369,0,653],31,244,4,X)
 },u=>pose([223*window(u,.05,.598,.636,.91),0,0]));
 H.extrusion([0,0,774],X,Y,[[0,0],[129,-35],[129,35]],188,3,4);
 for(let s of pair)g.work('Split log half',[-119,0,655],Z,()=>{
  box(-119,s*31,651,212,61,111,19,11);box(-119,s*61,649,210,11,89,17,2)
 },u=>u>.98?hide():pose([223*step(u,.05,.598)+201*step(u,.6,.932),s*68*step(u,.17,.89),0],s*.11*window(u,.12,.52,.72,.89)));
 ported(232,271,408,88,278,6);motor(-129,251,565,67,221);
 pipe([[234,271,699],[234,271,817],[-364,271,817],[-364,0,817],[-364,0,698]],12,3)
}
function compressor(g){
 condenser(g,0,211,573,119,672,0);
 box(0,-89,512,662,258,123,2,9);
 for(let j=-1;j<=1;j++){
  const x=j*192;
  cylinderHead(x);
  g.loop('Piston '+j,[x,-85,662],Z,()=>{
   cyl([x,-85,662],23,169,4);box(x,-85,649,84,103,36,6,4)
  },u=>pose([0,0,54*cos(T*3*u+T*j/3)]),3);
  function cylinderHead(xx){
   for(let n=0;n<6;n++)cyl([xx,-85,748+26*n],84-n,24,n%2?2:3,Z,16);
   for(const s of pair)rod([xx+72*s,-116,572],[xx+72*s,-116,862],7,4);
   pipe([[xx,-85,888],[xx,-85,977],[xx,216,977],[xx,216,684]],17,4)
  }
 }
 motor(-367,-54,635,86,117);box(-363,-54,488,161,198,144,1,7);dial(263,-219,528)
}
function precast(g){
 gantrySupports(358,234,927,6);
 box(0,0,486,814,426,94,2,8);
 for(let s of pair){box(0,s*196,569,811,35,112,6,6);box(s*386,0,569,43,373,112,3,5)}
 for(let n=-3;n<=3;n++)rod([-361,n*44,557],[360,n*44,557],7,2);
 for(let n=-5;n<=5;n++)rod([66*n,-171,571],[66*n,171,571],6,2);
 const x=u=>654*window(u,.115,.694,.786,.98);
 g.work('Concrete spreader',[-326,0,844],Z,()=>{
  box(-326,0,890,126,427,114,2,9);box(-326,0,771,82,361,166,3,5);
  box(-326,0,680,61,342,31,7,3);for(const s of pair)cyl([-326,s*223,962],37,47,1,Y,16)
 },u=>pose([x(u),0,0]));
 g.work('Pour',[-326,0,665],Z,()=>box(-326,0,616,24,332,97,3),u=>u<.119||u>.698?hide():pose([x(u),0,0]));
 g.work('Filled mould',[-360,0,533],Z,()=>box(0,0,569,720,351,72,3,2),u=>u<.119||u>.985?hide():pose(O,0,[.05+.95*step(u,.119,.702),1,1]))
}
function nursery(g){
 gantrySupports(373,264,901,8);
 for(const s of pair){
  beam([-361,s*261,928],[-361,0,1054],19,19,4);beam([361,s*261,928],[361,0,1054],19,19,4);
  box(0,s*141,538,791,203,125,2,8);box(0,s*141,597,763,176,27,17,4);
  pipe([[-408,s*143,416],[-408,s*143,857],[405,s*143,857],[405,s*143,421]],11,3);
  for(let j=-3;j<=3;j++){
   const x=j*102,y=s*141;
   cyl([x,y,839],19,29,6);
   g.work('Seedling '+s+'/'+j,[x,y,610],Z,()=>{
    cyl([x,y,667],5,116,23,Z,7);
    around(5,(a,n)=>place([x,y,633+n*19],Z,a,()=>beam([0,0,0],[46,0,29],31,6,n%2?23:8,2)))
   },u=>pose(O,.07*sin(T*4*u+j),[1,1,.18+.82*window(u,.1+.017*j,.68,.82,.95)]))
  }
 }
 rod([-384,0,1054],[384,0,1054],13,4);
 g.work('Harvest bar',[-374,0,621],Z,()=>{box(-374,0,621,27,443,14,4,3);box(-374,0,758,58,64,279,6,5)},u=>pose([748*window(u,.702,.89,.919,1),0,0]));
 headers(g,-327,-318,720,2)
}
module.exports={
 MachiningCenter:g=>lathe(g,false),WheelLathe:g=>lathe(g,true),ForgingHammer:g=>die(g,'hot'),HydraulicPress:g=>die(g,'shell'),
 ContactPress:g=>die(g,'contact'),LaminatePress:g=>die(g,'laminate'),PalletPress:g=>die(g,'pallet'),TimberSplitter:timber,
 FibreBushing:g=>winder(g,true),CoilWinder:g=>winder(g,false),PrecastBed:precast,AirCompressor:compressor,PropagationNursery:nursery,_supports:gantrySupports
};
