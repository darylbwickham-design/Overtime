'use strict';
const R=require('./rig.cjs'),{X,Y,Z,O,T,PI,pair,pose,step,window,hide,H,fl,box,cyl,beam,pipe,rod,ring,turn,around,plate,place,motor,rail,tower,ported,dial,fan,sight,cos,sin}=R;
const {_bed:bed}=require('./lines.cjs'),{_valve:valve,_headers:headers}=require('./vessels.cjs'),{_supports:supports}=require('./works.cjs');
function hoist(g,type){
 const road=type==='road',train=type==='train',civil=type==='civil',big=civil||type==='heavy';
 const span=g.b.l/2-380,w=big?316:282,z=big?(civil?1578:1824):g.b.h-215;
 const base=big?590:530,reach=span*.49,depth=big?258:112;
 const a=u=>reach*(step(u,.23,.52)*2-1-2*step(u,.81,1)),drop=u=>depth*(window(u,.01,.084,.145,.226)+window(u,.523,.626,.672,.776));
 supports(span,w,z,6);
 for(const s of pair){
  box(0,s*w,z+61,span*2+63,32,35,1,3);
  box(0,s*147,base-64,span*2+87,53,71,2,6);
  for(const t of pair){
   const x=span*t;
   box(x,w*s,479,159,139,114,2,11);
   beam([x+t*98,s*(w+123),423],[x,w*s,big?963:655],56,59,3,4);
   if(big){
    for(let j=0;j<3;j++){
     const h=648+j*(z-666)/3;
     box(x,s*w,h,113,104,31,6,5);
     beam([x,s*w,h],[x,0,h+(z-666)/6],32,28,3);beam([x,0,h+(z-666)/6],[x,s*w,h+(z-666)/3],32,28,3)
    }
   }
  }
  if(big){beam([span*s,-w,z-178],[span*s,w,z-178],82,42,2);box(span*s,0,z-14,121,2*w,44,2,4)}
 }
 if(big){rail(-span+68,span-68,w+72,z+32);box(0,w+48,z+9,span*2,99,39,2,4)}
 box(0,0,base-23,2*span-74,372,42,1,6);for(let t of pair)for(let j of pair)box(j*reach,t*133,(base+364)/2,89,83,base-363,2,5);
 // Bogies ride above the rail. Each wheel rolls by its actual travel divided by radius.
 g.work('Bridge',[0,0,z],Z,()=>{
  for(const s of pair){
   box(66*s,0,z+142,48,2*w+107,69,2,6);
   box(0,s*w,z+157,248,82,56,6,5);
   plate([0,s*w-42,z+158],X,Z,192,24,32)
  }
  box(0,0,z+93,149,211,74,3,9);cyl([0,0,z+44],49,62,1,Y,16)
 },u=>pose([a(u),0,0]));
 for(const s of pair)g.work('Bogies '+s,[s*85,0,z+103],Y,()=>{
  for(const t of pair){cyl([s*85,w*t,z+103],24,52,1,Y,16);cyl([s*85,(w+30)*t,z+103],15,12,4,Y,8);box(s*85,(w+37)*t,z+111,5,3,11,6)}
 },u=>pose([a(u),0,0],a(u)/24));
 const stop=base+151;
 for(const s of pair)g.work('Suspension '+s,[0,s*64,z+54],Z,()=>cyl([0,s*64,z-46],5,200,1),u=>pose([a(u),0,0],0,[1,1,(z+54-stop-depth+drop(u))/200]));
 g.work('Lifting yoke',[0,0,stop],Z,()=>{
  box(0,0,stop,175,206,29,6,4);plate([0,-104,stop],X,Z,141,19,32);
  for(let s of pair){cyl([0,s*64,stop+16],26,39,2,Y);box(s*74,0,stop-28,31,151,83,3,3)}
 },u=>pose([a(u),0,depth-drop(u)]));
 for(const s of pair){
  box(s*reach,0,base+22,265,263,43,3,4);
  if(road||train)for(const t of pair){
   cyl([reach+s*78,117*t,base+49],46,43,train?3:1,Y,20);cyl([reach+s*78,t*141,base+49],23,11,4,Y,15);
   box(reach+s*102,t*80,base+55,32,48,42,6,3)
  }
 }
 g.work('Suspended assembly',[0,0,base+71],Z,()=>{
  if(train)cyl([0,0,base+82],41,238,4,X,22);
  else if(road){box(0,0,base+64,201,156,37,2,5);box(58,0,base+92,77,150,56,6,7);box(72,0,base+103,54,154,21,1)}
  else if(civil)for(let n=-2;n<=2;n++)box(n*43,0,base+71,39,189,57,3,4);
  else{cyl([0,0,base+81],42,221,8,X,24);for(let s of pair)H.collar([s*73,0,base+81],X,51,11,6,2)}
 },u=>u>.974?hide():pose([u<.15?-reach:u>.654?reach:a(u),0,u<.145||u>.66?0:depth-drop(u)]));
 if(big){
  motor(-span+155,245,z+138,69,204);box(-span+155,245,z+43,243,167,56,2,6);pipe([[-span,252,452],[-span,252,z+102],[-span+86,252,z+102]],11,3)
 }else{motor(-span+49,413,549,67,167);box(-span+93,407,454,238,176,63,3,6)}
}
function station(g,kind){
 const electric=['switch','board','test','compass'].includes(kind),clinical=kind==='clinic';
 const width=kind==='switch'?367:kind==='bench'?301:kind==='compass'?212:273;
 const h=547;bed(332,h);
 box(0,0,h+11,797,353,27,2,4);
 for(const s of pair){
  box(s*width,146,731,54,79,421,2,6);
  box(s*width,146,912,79,106,24,6,3);beam([s*width,129,736],[s*width,28,894],31,24,3,2);
  box(s*width,-179,593,72,62,97,1,5);cyl([s*width,-181,645],24,14,6)
 }
 box(0,148,936,2*width+123,96,71,3,7);
 box(0,-4,939,2*width+137,102,89,clinical?5:6,7);
 for(let s of pair)box(s*width,69,941,76,172,38,1,4);
 if(kind==='test'||kind==='compass'){
  box(0,196,719,381,75,306,2,11);
  for(let s of pair)dial(s*83,143,786,63);
  plate([0,157,664],X,Z,303,74,42)
 }else{
  const n=kind==='switch'?5:3;
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*118;
   box(x,232,632,106,147,363,clinical?5:2,8);
   H.serviceDoor(x,155,652,92,205,i%2?42:41);
   pipe([[x,229,785],[x,229,988],[x,109,988],[x,109,925]],7,i%2?10:1)
  }
 }
 const y=-35,top=574,amount=kind==='switch'?4:clinical?2:electric?3:2;
 const travel=u=>-306+306*step(u,.013,.197)+312*step(u,.778,.984);
 const target=j=>(j-(amount-1)*.5)*48;
 const pos=u=>{let x=target(0);for(let j=1;j<amount;j++)x+=48*step(u,.178+j*.54/amount,.221+j*.54/amount);return x+(target(0)-target(amount-1))*step(u,.803,.991)};
 const drill=u=>{let total=0;for(let j=0;j<amount;j++){const a=.208+j*.54/amount,t=.54/amount;total+=window(u,a+.1*t,a+.37*t,a+.57*t,a+.87*t)}return total};
 g.work('Index pallet',[0,y,top],Z,()=>{
  box(0,y,top,224,184,16,3,3);
  if(kind==='compass'||kind==='test'){cyl([0,y,top+27],71,38,2,Z,28);cyl([0,y,top+48],63,7,5,Z,26);plate([0,y,top+52],X,Y,92,92,37)}
  else if(kind==='mechanical'){cyl([0,y,top+28],83,39,3,Z,24,28);around(14,a=>place([0,y,top+28],Z,a,()=>box(83,0,0,21,16,38,3,2)))}
  else if(kind==='clinic'){box(0,y,top+29,171,118,41,4,7);for(const s of pair)box(s*59,y,top+52,16,124,9,8,2)}
  else{box(0,y,top+29,199,137,41,electric?8:2,4);for(let v of pair)for(let j=-3;j<=3;j++)box(j*24,y+v*48,top+53,16,23,8,electric?10:3,1)}
 },u=>pose([travel(u),0,0]));
 for(let j=0;j<amount;j++){
  const a=.208+j*.54/amount,t=.54/amount,x=target(j);
  g.work('Installed piece '+j,[x,y,top+60],Z,()=>{
   if(kind==='switch'||kind==='board'){box(x,y,top+64,35,61,28,1,3);for(let s of pair)box(x,y+s*27,top+79,28,9,6,10)}
   else if(clinical)cyl([x,y,top+62],21,19,8,Z,18);
   else cyl([x,y,top+62],15,20,electric?11:4,Z,8)
  },u=>u<a+t*.17?hide():pose([travel(u),0,115*(1-step(u,a+t*.1,a+t*.37))]))
 }
 g.work('Head carriage',[0,y,845],Z,()=>{
  box(0,y,886,124,138,119,2,7);box(0,y-71,887,91,12,79,6,4);
  plate([0,y-78,887],X,Z,77,48,42);
  for(const s of pair)cyl([s*39,19,949],29,26,1,Y);
 },u=>pose([pos(u),0,0]));
 g.work('Placement spindle',[0,y,763],Z,()=>{
  cyl([0,y,814],24,182,4);cyl([0,y,767],35,53,1);cyl([0,y,742],21,24,6)
 },u=>pose([pos(u),0,-80*drill(u)],electric?0:T*5*step(u,.21,.76)));
 for(const s of pair)g.work('Work clamp '+s,[0,y+s*139,603],Z,()=>{
  box(0,y+139*s,603,159,32,57,2,5);box(0,y+119*s,603,159,10,33,7)
 },u=>pose([0,-s*26*window(u,.19,.232,.728,.772),0]));
 if(kind==='board'||kind==='switch'){for(const s of pair){cyl([s*(width+59),127,763],83,72,10,X,20);for(let j of pair)cyl([s*(width+59)+j*39,127,763],91,12,2,X,19);rod([s*width,127,763],[s*(width+107),127,763],16,3)}}
 else if(kind==='bench')motor(0,246,882,58,225);
 else if(clinical){box(0,137,1008,456,187,63,5,7);for(let j=-3;j<=3;j++)box(j*49,136,1043,17,133,9,2)}
 else{for(const s of pair)pipe([[s*width,142,878],[s*width,142,1004],[s*width,0,1004],[s*width,0,931]],10,4)}
}
function fill(g){
 bed(206,566);
 tower(-278,176,442,503,123,4);
 pipe([[-278,176,933],[-278,176,1020],[0,176,1020],[0,0,1020],[0,0,851]],17,3);
 for(const s of pair)box(114*s,119,714,48,51,532,2,6);
 box(0,51,959,331,213,48,6,6);
 const move=u=>-336*(1-step(u,.02,.205))+336*step(u,.759,.978);
 g.work('Drum shell',[0,0,568],Z,()=>{
  cyl([0,0,659],83,182,3,Z,24,72);
  for(let h of [579,648,744])cyl([0,0,h],89,15,2,Z,22,81);
  box(0,-84,694,77,9,64,6,4);plate([0,-89,693],X,Z,64,49,42)
 },u=>pose([move(u),0,0]));
 g.work('Fill level',[0,0,569],Z,()=>cyl([0,0,657],71,176,8,Z,20),u=>pose([move(u),0,0],0,[1,1,.04+.89*step(u,.273,.658)]),'Sight1');
 g.work('Filling lance',[0,0,853],Z,()=>{cyl([0,0,853],27,131,4);cyl([0,0,786],41,28,2)},u=>pose([0,0,-65*window(u,.202,.268,.676,.741)]));
 valve(g,-273,46,683,51,.12);sight(g,-269,27,704,166,17,9)
}
function plating(g,recovery){
 const span=318,w=212;
 supports(span,w,913,6);
 for(let s of pair){
  box(0,s*146,564,684,39,233,2,7);box(s*324,0,569,41,266,244,2,4)
 }
 box(0,0,644,612,254,19,8,4);
 for(let s of pair)box(0,s*123,686,624,86,18,3,4);
 const load=u=>window(u,.04,.245,.683,.888);
 g.work('Electrode rack',[0,0,869],Z,()=>{
  box(0,0,869,586,113,47,3,6);
  for(const s of pair)rod([s*178,0,882],[s*178,0,1054],17,4);
  for(let j=-2;j<=2;j++){rod([j*104,0,748],[j*104,0,856],8,10);box(j*104,0,751,93,16,171,recovery?3:10,2)}
 },u=>pose([0,0,-171*load(u)]));
 for(const s of pair)g.work('Copper deposition '+s,[0,s*9,744],Z,()=>{
  for(let j=-2;j<=2;j++)box(j*104,s*10,747,87,6,144,recovery?10:8,1)
 },u=>u<.48?hide():pose([0,0,-171*load(u)]));
 for(const s of pair){box(178*s,0,931,89,482,64,2,5);cyl([178*s,0,982],42,58,6)}
 headers(g,-279,-256,650,3);sight(g,219,-172,461,173,23,8,1);
 if(!recovery){pipe([[-345,0,443],[-345,0,733],[-345,213,733],[219,213,733],[219,0,733]],11,4)}
 else{for(const x of [-253,0,253])box(x,223,622,155,97,275,8,7)}
}
module.exports={
 MechanicalAssembler:g=>station(g,'mechanical'),EquipmentBench:g=>station(g,'compass'),PrecisionAssembler:g=>station(g,'board'),SwitchgearAssemblyBay:g=>station(g,'switch'),CalibrationBench:g=>station(g,'test'),WorkshopBench:g=>station(g,'bench'),FieldClinic:g=>station(g,'clinic'),
 AssemblyGantry:g=>hoist(g,'heavy'),RailServiceDepot:g=>hoist(g,'train'),TransportWorkshop:g=>hoist(g,'road'),ErectionGantry:g=>hoist(g,'civil'),
 FillingStation:fill,EtchingLine:g=>plating(g,false),ElectrolyticRecoveryCell:g=>plating(g,true),
 FieldBench:g=>{
  bed(166,587);
  for(let s of pair)roll(g,s*232,0,701,186,81,s>0?3:-3,3);
  for(let x of [-89,0,89]){
   box(x,0,668,53,163,182,2,6);
   H.collar([x+32,0,714],X,44,16,7,6)
  }
  g.work('Draw stock',[-348,0,714],X,()=>cyl([-176,0,714],21,344,10,X,16),u=>pose());
  g.work('Drawn section',[0,0,714],X,()=>cyl([171,0,714],8,342,10,X,12),u=>pose(O,0,[.02+.98*step(u,.126,.86),1,1]));
  motor(77,218,526,72,306);rail(-327,321,276,589)
 }
};
function roll(...args){require('./lines.cjs')._roll(...args)}
