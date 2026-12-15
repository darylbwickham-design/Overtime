'use strict';
// Coordinates in cm above the process deck. Each handoff shares an end pose with
// its successor. The product is a rigid part until the forming tools engage.
const {O,X,Y,Z,PI,box,beam,rod,cyl,around,place,spin,add,sub}=require('./mesh.cjs');
const {stroke,hold,hoist,press,transfer,soft}=require('./motion.cjs');
const sides=[-1,1],hidden=[O,Z,0,O],D=(x,y,z,r,h,c,n=16,hole=0)=>cyl([x,y,z],r,h,c,Z,n,hole);
function gantry(work){
 // The machined contact diameter is 90 cm. A pair of flanges run
 // either side of each track. Tread and axle follow one rigid transform.
 for(const d of sides){
  const x=d*163,p=[x,0,1461];
  work('Track wheel '+d,p,()=>{
   for(const q of sides){
    const y=q*715;
    cyl([x,y,1461],45,95,3,Y,40,18,2);
    for(const sign of sides)cyl([x,y+sign*51,1461],51,8,1,Y,40,18,1);
    cyl([x,y,1461],19.5,205,4,Y,24,0,2);
    const f=q*830;
    cyl([x,f,1461],38,27,1,Y,36,0,3);
    cyl([x,q*845,1461],29,8,3,Y,32,0,2);
    cyl([x,q*850,1461],15,7,2,Y,8,0,1);
    around(6,(a,i)=>cyl([x+21*Math.cos(a),q*850,1461+21*Math.sin(a)],4,5,i?1:7,Y,6));
   }
  },t=>{const {x}=hoist(t);return [[x,0,0],Y,x/45]},{hardware:true});
 }
 // Steel rollers run into short illuminated cassettes at either end.
 for(const d of sides){
  const x=1215*d;
  box(x,0,265,590,550,26,1,6);
  for(let i=0;i<6;i++)cyl([d*(1040+76*i),0,273],8,492,3,Y,10);
  for(const q of sides){
   box(x,262*q,398,590,27,259,2,6);
   box(x,276*q,389,522,13,164,1,6);
   for(let j=-1;j<=1;j++)box(x+j*162,284*q,390,139,10,126,3,4);
   for(const r of sides)box(x+r*258,275*q,398,39,31,255,7,4);
   // Leave room for the 473 cm pallet between the stainless wear strips.
   box(x,254*q,293,591,31,24,4,4);
  }
  box(x,0,528,590,562,28,2,9);
  box(x,0,545,503,467,16,3,5);
  box(944*d,0,512,19,454,8,13);
  box(1499*d,0,401,17,515,230,0);
 }
 for(const d of sides)box(-724,254*d,293,392,31,24,4,4);
 const tray=()=>{
  box(0,0,10,419,473,20,3,4);
  for(const s of sides){
   box(0,s*222,24,395,23,15,7,3);
   for(const d of sides)box(190*d,s*191,31,27,40,37,1,5)
  }
 };
 const drive=()=>{
  for(const d of sides){
   box(0,d*141,12,343,89,24,2,4);
   box(0,d*148,56,252,76,82,20,10);
   cyl([0,d*144,88],82,99,20,Y,18,0,6);
   cyl([0,d*183,88],78,23,4,Y,18,0,3);
   cyl([0,d*200,88],56,17,1,Y,18,22);
   cyl([0,d*212,88],20,29,11,Y,12);
   around(6,a=>cyl([65*Math.cos(a),d*197,88+65*Math.sin(a)],5,9,2,Y,6));
   for(const s of sides)rod([s*103,d*135,36],[s*70,d*135,128],13,4);
  }
  cyl([0,0,81],67,193,3,Y,18);
  for(let j=-2;j<=2;j++)cyl([0,j*33,81],79,10,4,Y,18)
 };
 const frame=()=>{
  for(const d of sides){
   box(0,d*151,12,343,82,24,3,3);
   box(0,d*149,135,325,66,39,20,5);
   for(const s of sides){
    beam([s*151,d*149,22],[s*146,d*149,138],34,42,4,3);
    beam([s*143,d*149,32],[0,d*149,116],33,25,11);
    cyl([s*141,d*182,135],15,13,1,Y,12,6);
   }
   box(57*d,0,60,42,257,86,3,4);
  }
 };
 // Both roller nests are 281 cm high. A waiting saddle on the outgoing
 // conveyor receives the casting on four feet while the jaw toes withdraw.
 const lug=()=>{
  box(0,0,82.4,229,112,16,11,3);
  for(const d of sides){
   box(91*d,0,79.9,45,112,9,4,2);
   box(67*d,0,64,18,102,32,3,3);
   for(const s of sides)D(89*d,39*s,93,6,4,1,6);
  }
 };
 const discharge=t=>stroke(t,.664,.969,.27);
 const slide=t=>662*(1-stroke(t,.044,.354,.26)+discharge(t));
 const cradle=()=>{
  tray();
  for(const s of sides){
   box(0,s*204,23,286,9,6,11,1);
   for(const d of sides){
    box(d*190,s*165,28,9,21,16,7,3);
    cyl([d*190,s*165,37],8,10,4,Z,8)
   }
  }
 };
 // A locating fixture travels in under the load. Keep it under the
 // workpiece after seating, without replacing two meshes in open view.
 work('Dowel pallet',[580,0,281],()=>place([580,0,281],Z,0,cradle),t=>[[slide(t),0,0]]);
 // Side dogs slide home against the feet after the hoist opens. Stay
 // attached to the pallet on the way out and release inside the enclosure.
 for(const d of sides)work('Pallet latch '+d,[580,0,281],()=>{
  for(const s of sides){
   box(580+186*d,133*s,313,13,27,24,7,2);
   box(580+182*d,133*s,325,5,25,23,2,1);
   cyl([580+186*d,133*s,328],5,5,11,Z,8);
  }
 },t=>[[slide(t)-d*8*hold(t,.485,.568,.911,.985),0,0]]);
 for(const d of sides){
  box(-730,190*d,291,420,18,20,2,3);
  for(let i=0;i<9;i++)cyl([-937+i*110,d*142,291],10,69,3,Y,12);
  for(let i=0;i<7;i++)box(-1412+i*73,d*148,291,70,90,20,2,3)
 }
 const turbine=()=>{
  drive();
  for(const d of sides){
   around(9,a=>{
    cyl([68*Math.cos(a),197*d,88+68*Math.sin(a)],4,9,1,Y,6);
    place([0,205*d,88],Y,a,()=>box(34,0,0,31,9,6,11,1,.1))
   });
   for(let x of [-86,86])rod([x,89*d,26],[x,92*d,122],6,11);
  }
 };
 const signal=()=>{
  frame();
  for(let i=-2;i<=2;i++){
   box(i*34,0,35,29,256,27,8,4);
   for(const d of sides)box(i*34,113*d,51,21,34,7,11,2)
  }
  for(const d of sides)for(const s of sides)cyl([88*d,180*s,114],32,21,4,Y,16,24,2)
 };
 const fleet=[
  ['Turbine cartridge',turbine,['Compressor','Tractionunit','Linecondenser','Cloudengine','SkidTraction','PrecisionDrive']],
  ['Spar frame',frame,['Slewframe','Trimvane','Skyrudder','Cloudlouvre','Steelspar','WeldedHeavyFrame']],
  ['Instrument rack',signal,['SurveyRadio']]
 ];
 for(const [name,build,recipes] of fleet){
  const draw=()=>{build();lug()};
  // Infeed ends exactly where the next cycle starts. Keep the same hoisted
  // mesh all the way to the discharge hood, including through jaw release.
  work(name+' infeed',[-580,0,301],()=>place([-580,0,301],Z,0,draw),
   t=>[[-662*(1-stroke(t,.595,.982,.26)),0,0]],{recipes});
  work(name+' lift and seat',[331,0,301],()=>place([331,0,301],Z,0,draw),t=>{
   const h=hoist(t);
   return t<.103?[[-911,0,0]]:t<.50?[[h.x-331,0,h.lift+13]]:[[249+662*discharge(t),0,0]]
  },{recipes})
 }
}
function hydraulic(work){
 // One ribbed preform throughout. The downward stroke drives both the
 // extrusion and its bonded surface layers. No replacement at bottom dead
 // centre. The volume scale is reciprocal to the two lateral scales.
 const z=525.5,H=126,min=32.47,ratio=H/min;
 const sx=Math.pow(ratio,.245),sy=ratio/sx;
 const pose=t=>{
  const h=Math.min(H,Math.max(min,738-.85*press(Math.min(t,.41))-z));
  const f=H/h,u=Math.pow(f,.245);
  return [[0,-473*(1-stroke(t,.011,.229,.32))+589*stroke(t,.738,.988,.29),0],Z,0,[u/sx,f/u/sy,h/min]];
 };
 for(const d of sides){
  const feed=d<0,y=feed?-395:492,len=feed?330:566;
  box(0,y,501.5,656,len,32,2,5);
  for(let i=0;i<(feed?8:14);i++)cyl([0,d*(251+39*i),516.5],9,624,4,X,12);
  for(const side of sides){
   box(318*side,y,520,20,len,24,1,3);
   for(let i=0;i<6;i++)D(318*side,d*(263+i*(len-52)/5),533,5,4,3,6);
  }
  const Y0=feed?-478:589,w=feed?497:632,high=feed?672:581,L=feed?150:390;
  box(0,Y0,high,w+21,L,20,2,5);box(0,Y0,high+13,w-35,L-26,9,6,3);
  for(const s of sides)box(w/2*s,Y0,(high+524)/2,15,L,high-522,2,3);
  box(0,Y0-d*(L*.5-9),high-12,w-30,10,5,13)
 }
 // The ram can descend only after the feed shoe clears the back edge.
 const shoeAt=-473-183/sy-6;
 work('Press feed shoe',[0,shoeAt,z],()=>{
  box(0,shoeAt,z+10,346,12,18,3,3);
  for(const d of sides)box(d*141,shoeAt,z+17,47,11,7,7,2);
 },t=>[[0,473*hold(t,.011,.229,.231,.307,.32),0]]);
 function web(){
  box(0,0,z+7,565,364,14,3,5);
  for(const s of sides){
   box(0,s*173,z+20,564,19,24,4,4);
   box(0,s*182,z+7,547,2,4,14);
   for(const x of [-244,244]){
    D(x,128*s,z+21,28,16,3,16,12);
    D(x,128*s,z+30.735,22,3.47,11,16,13)
   }
  }
 }
 const dies=[
  ['Fin pack',['Coldhead','BrazedHeatSink','JacketCooling','NitrogenColdHead'],()=>{
   for(let j=-10;j<=10;j++)box(j*20,0,z+22,9,292,16,j%4?18:11,2);
   for(const d of sides)box(0,d*145,z+23,441,18,18,4,3)
  }],
  ['Ribbed pressure pan',['Channelbed','Filledpressurebed','RingFrame'],()=>{
   for(const d of sides)for(let i=0;i<4;i++)box((i-1.5)*112,d*73,z+21,17,169,14,11,2,d*.46);
   D(0,0,z+23,57,18,4,24,24);
  }],
  ['Matched cavities',['FilledCanister','LapLens'],()=>{
   for(let i=-1;i<=1;i++)for(const s of sides){
    D(i*147,s*76,z+22,65,16,1,24,55);D(i*147,s*76,z+23,55,18,21,24);
    D(i*147,s*76,z+31,48,2,31,24,45);
   }
  }],
  ['Laminated conductors',['PaperCircuitBoard','CompactInverter','PhotoServo'],()=>{
   for(let i=-1;i<=1;i++){
    box(i*144,0,z+18,134,274,11,8,2);
    for(const s of sides)for(let j=-4;j<=4;j++){
     box(i*144+s*37,j*28,z+25,46,5,3,11);
     box(i*144+s*54,j*28,z+29,14,15,6,18);
    }
    box(i*144,0,z+28,41,224,8,1,1)
   }
  }]
 ];
 for(const [label,recipes,draw] of dies)work(label,[0,28,z],()=>place([0,28,0],Z,0,()=>{web();draw()}),t=>{
  const v=pose(t);v[0][1]-=28;return v
 },{recipes})
}
function fitting(work){
 const pitch=PI/3,cell=(slot,z=362)=>spin([229,0,z],Z,slot*pitch);
 const index=t=>pitch*(stroke(t,.66,.942,.36)+.0037*soft(t,.949,.023)-.0013*soft(t,.976,.017));
 const wrist=[-270,-198,613],A=[-94,0,361],B=[263,0,-53];
 function body(){
  D(0,0,7,38,14,4,24,12);
  D(0,0,28,32,30,20,18,13);
  D(0,0,42,31,7,11,18,13);
  D(0,0,59,15,32,4,18,7);
  around(6,a=>place(O,Z,a,()=>box(32,0,27,6,8,24,2,1)))
 }
 // Fixture stock rolls out through an open face. The collet follows the
 // wrist exactly until the fingers open, with a compliant pickup shoe.
 box(-270,-288,405,111,283,41,1,7);
 for(const d of sides){
  box(-270+d*58,-376,470,18,124,156,3,4);
  box(-270+47*d,-282,432,12,174,11,4,2);
  box(-114.5+53*d,421,443,17,182,175,1,4);
  box(-114.5+40*d,335,420,10,145,13,4,2)
 }
 box(-270,-383,550,132,123,14,3,3);box(-270,-432,470,132,17,156,2,4);
 box(-114.5,423,538,120,185,26,2,6);box(-114.5,342,524,104,16,8,13,2);
 box(-114.5,422,429,103,151,16,2,3);
 const pickup=add(wrist,[0,0,-187.5]),down=cell(-2);
 work('Collet stock',pickup,()=>place(pickup,Z,0,body),t=>{
  const [v,a]=transfer('Fittingtable',{mode:18,link:A,fore:B},Math.min(.266,t));
  const q=add(v,sub(spin([0,0,-187.5],Y,a),[0,0,-187.5]));
  if(t<.1)q[2]=Math.max(0,q[2]);
  q[1]+=(down[1]-pickup[1])*stroke(t,.212,.264);
  const turn=index(t),offset=sub(spin(down,Z,turn),down);
  return t<.265?[q,Y,a]:[add(sub(down,pickup),offset),Z,turn]
 });
 work('Reserve shell',pickup,()=>place(pickup,Z,0,body),t=>[[0,-180*(1-stroke(t,.656,.955)),0]]);
 work('Shell in transit',O,()=>place(cell(-1),Z,-pitch,body),t=>[O,Z,index(t)]);
 work('Shell under die',O,()=>place(cell(0),Z,0,body),t=>[O,Z,index(t)]);
 work('Retained shell',O,()=>place(cell(1),Z,pitch,body),t=>[O,Z,index(t)]);
 const exit=cell(2);
 const out=t=>[0,222*stroke(t,.276,.613),75*stroke(t,.071,.261)];
 work('Ejected shell',exit,()=>place(exit,Z,2*pitch,body),t=>[out(t)]);
 // The swage draws a new insert from the upper magazine. First contact
 // seats the flange, the last two centimetres lock it onto the hub. The
 // insert remains on the shell at both subsequent stations and on exit.
 for(const d of sides){
  box(229+d*54,246,544,11,128,81,3,3);
  box(229+d*25,187,531,12,236,8,4,2);
  box(229+d*45,145,528,8,169,14,7,2);
 }
 box(229,247,582,121,129,14,2,3);box(229,323,544,109,12,74,1,4);
 work('Flange feeder',[229,221,550],()=>{
  for(const d of sides){
   box(229+d*25,221,549,7,51,7,6,1);
   box(229+d*41,195,542,6,56,13,3,2);
   box(229+d*34,221,547,21,7,8,4,1)
  }
  box(229,222,551,54,9,13,2,2)
 },t=>[[0,68-245*(stroke(t,.622,.966)+1-stroke(t,.006,.155)),0]]);
 const winding=['Motor','Inertiamotor','Fieldcage','Feltwoundcage','Switchblock','Glazedswitch','Triprelay','Printedrelay','Heatstack','InsulatedStator','WindRotor','InverterModule','BrushPair'];
 const spools=['Drum','Surveyroll','Fieldsurvey','Publishatlas','PleatedFilter','PackCatalyst','Seamedtube','Cablehoist','Poweredwinch','CratedWinches'];
 const cage=['Trestle','Tripplate','Foldedcasing','PackHoistcrate','OpenHoistcrate','PackCompressorskid','OpenCompressorskid','Maintenance','StackedPlate','ToolGrind','Journal','WheelForge','Jacket'];
 const {buildings,recipes}=require('../catalog.cjs'),station=buildings.find(b=>b.id==='Fittingtable').n;
 const rest=recipes.filter(r=>r.machine===station&&!winding.includes(r.id)&&!spools.includes(r.id)&&!cage.includes(r.id)).map(r=>r.id);
 const groups=[
  ['Winding',winding,()=>{
   around(8,a=>place(O,Z,a,()=>box(29,0,58,14,14,24,18,2)));
   for(const z of [48,68])D(0,0,z,37,4,11,20,17)
  }],
  ['Wrapped spool',spools,()=>{
   D(0,0,58,37,24,5,24,17);
   for(const h of [48,57,68])D(0,0,h,38,3,h===57?6:3,24,36)
  }],
  ['Cross brace',cage,()=>{
   for(const d of sides){
    box(28*d,0,58,10,72,24,3,2);
    box(0,31*d,59,63,10,22,7,2);
    for(const s of sides)D(28*d,30*s,70,5,5,1,6)
   }
  }],
  ['Locking collar',rest,()=>{
   D(0,0,55,36,18,4,20,17);
   D(0,0,66,31,8,11,18,17);
   around(8,a=>D(31*Math.cos(a),31*Math.sin(a),64,4,4,2,6))
  }]
 ];
 // Contact at t=.298 corresponds to die bottom 438. The next cap travels
 // sideways from the magazine after the ram has retracted.
 const cap=t=>{
  const travel=127-125*hold(t,.087,.236,.432,.585)-2*hold(t,.253,.298,.33,.417);
  const turn=index(t);
  return [t<.298?[0,0,travel]:O,Z,turn];
 };
 for(const [name,recipes,fill] of groups){
  const build=()=>{fill();D(0,0,71,31,4,4,20,16);around(6,a=>D(24*Math.cos(a),24*Math.sin(a),74.5,4,3,1,6))};
  work(name+' seating',O,()=>place(cell(0),Z,0,build),cap,{recipes});
  work(name+' feed',[229,0,489],()=>place([229,0,489],Z,0,build),
   t=>[[0,245*(1-stroke(t,.622,.966)),0]],{recipes});
  work(name+' index',O,()=>place(cell(1),Z,pitch,build),t=>[O,Z,index(t)],{recipes});
  work(name+' exit',exit,()=>place(exit,Z,2*pitch,build),t=>[out(t)],{recipes})
 }
 work('Stripper fork',exit,()=>{
  for(const d of sides){
   box(-114.5+d*40,exit[1],388,7,29,19,7,2);
   box(-114.5+d*40,277,398,8,154,11,3,2)
  }
 },t=>[[0,222*hold(t,.276,.613,.62,.833),75*hold(t,.071,.261,.806,.974)]])
}
function precision(work){
 // Left carriage writes traces on the first pass. The right head carries
 // two columns of inserts from a magazine, dispensing one column at a time.
 // Board pitch is identical to the offset between carriages.
 const pitch=418,shift=t=>pitch*stroke(t,.898,.997,.32);
 const stock=()=>{
  box(0,0,345.7,253,282,1.4,28);
  for(const d of sides){
   box(0,143*d,348,257,6,6,11,1);
   for(let j=-4;j<=4;j++)box(j*24,135*d,346.9,11,7,1,4);
  }
 };
 // Trace geometry is local to its advancing edge, preventing centre-out
 // stretching before the writer reaches the copper. The two halves remain
 // fixed once the scan clears the board.
 const lines=()=>{
  for(const d of sides)for(let i=-2;i<=2;i++){
   // End the conductor within the contact land. Its growing end must
   // trail the exposed solder edge as the writer crosses a pad.
   box(51*d,i*49,347,102,6,1,11);

   for(let j of [-1,1])box(62*d,i*49+j*11,347,68,2,1,18)
  }
 };
 // Built-up collector and solder pads stand above both trace layers.
 const bus=()=>box(0,0,347.23,27,244,1.72,4,.11);
 const pads=d=>{for(let i=-2;i<=2;i++)box(101*d,i*49,347.31,14,22,1.88,24,.15)};
 const trace=()=>{lines();pads(-1);pads(1);bus()};
 for(const d of sides){
  box(d*681,0,329,180,350,32,2,7);
  box(d*681,0,389,176,350,16,3,3);
  for(const s of sides)box(d*684,s*163,354,156,22,56,7,3);
  box(d*490,0,383,88,346,19,1,5);
  box(d*448,0,372,5,328,5,13,1);
  for(const side of sides)box(d*490,side*163,352,88,12,53,2,2);
  for(let j=0;j<7;j++)cyl([d*(347+j*27),0,338],7,280,4,Y,10);
 }
 // At t=1 one board has moved beyond the inspection window, and the
 // first two boards are in the exact start poses of the next two.
 work('Infeed substrate',[-209,0,345],()=>{
  for(const x of [-627,-209,209])place([x,0,0],Z,0,stock)
 },t=>[[shift(t),0,0]]);
 work('Etched traces',[209,0,345],()=>place([209,0,0],Z,0,trace),t=>[[shift(t),0,0]]);
 const writer=t=>218*stroke(t,.084,.418,.155);
 for(const [label,start,width,draw] of [
  ['Feed pads',1,14,()=>pads(-1)],['Track deposition',6,206,lines],
  ['Centre bus',95.5,27,bus],['Test pads',203,14,()=>pads(1)]
 ])work(label,[-318+start,0,345],()=>place([-209,0,0],Z,0,draw),t=>{
  const travel=writer(t)-start;
  return travel<0?hidden:[[shift(t),0,0],Z,0,[Math.max(.0025,Math.min(1,travel/width)),1,1]]
 });
 work('Exposure comb',[-318,0,376],()=>{
  for(let j=-2;j<=2;j++){
   box(-318,j*49,362.3,3,21,21.4,13);
   box(-318,j*49,372,8,30,5,4,1)
  }
 },t=>[[218*hold(t,.084,.418,.591,.891,.155),0,0],Z,0,[1,1,.28+.72*hold(t,.062,.087,.418,.451)]]);
 const optics=['Sightpack','Prism','Framedprism','Parallelinspection','RegulatedCrystal','OpticalGauge'];
 const boards=['PhotoLimiter','Servoboard','Servodrive','SwitchLimiter','RelayConnector','OpticalComputer','TestedManifold','PrintedServo','FlexConnector'];
 const pos=t=>318-218*hold(1-t,.084,.418,.591,.891,.155);
 // A twin-feed magazine sends the far column under the head first.
 // Its neighbour follows on the return stroke, so the two inserts never
 // have to pass through one another. The head seats each bank in turn.
 const pressAt=t=>hold(t,.29,.319,.327,.36)+hold(t,.779,.815,.822,.852);
 work('Placing beam',[209,0,400],()=>{
  box(209,0,405,31,249,22,3,3);
  for(const j of [-1,0,1]){
   const y=j*86;
   D(209,y,386,10,25,4,12);
   D(209,y,375,14,6,7,12,3);
  }
 },t=>[[pos(t)-209,0,-6*pressAt(t)]]);
 // A guided shuttle brings each bank in under the head before seating.
 for(const j of [-1,0,1])for(const side of [-1,1]){
  box(411,j*86+side*40,344.35,68,5,1,4);
  box(440,j*86+side*40,364,15,4,3,7,1);
 }
 const advance=(t,u)=>stroke(t,u-.193,u-.041,.27);
 const offset=(t,u)=>advance(t,u)-stroke(t,u+.006,u+.071,.27);
 work('Magazine shuttle',[493,0,349],()=>{
  for(const j of [-1,0,1]){
   const y=j*86;
   box(534,y,357,8,78,11,7,2);
   for(const d of sides){
    box(494,y+d*38.5,356,83,3,12,4);
    box(493,y+d*37,354,29,1,6,11);
    box(634,y+d*39,354,197,4,7,2,1);
   }
  }
 },t=>[[-338*offset(t,.323)-230*offset(t,.819),0,-2.5*(hold(t,.303,.319,.337,.389)+hold(t,.799,.815,.835,.881))]]);
 for(const d of [1,-1]){
  const target=209+d*54;
  const u=d===1?.819:.323;
  for(const [label,recipes,fill] of [['Lens mount',optics,true],['Circuit package',boards,false]]){
   const build=()=>{
    for(const j of [-1,0,1]){
     const y=j*86;
     if(fill){
      D(target,y,352,37,9,3,24,29);D(target,y,355,29,15,21,24);
      D(target,y,363.5,20,5,31,20);
      around(6,a=>D(target+33*Math.cos(a),y+33*Math.sin(a),357,2.5,2,11,6))
     }else{
      box(target,y,354,63,59,13,1,3);box(target,y,362,42,37,8,4,2);
      for(const s of sides)for(let i=-3;i<=3;i++)box(target+33*s,y+i*8,351,7,4,7,11)
     }
    }
   };
   // The reserve bank moves forward while both fingers are in the
   // covered end bay. The robot never reaches through a seated array.
   work(label+' '+d,[target,0,347],build,t=>{
    if(t>=u)return [[shift(t),0,0]];
    const reserve=d===1?158*(1-stroke(t,.42,.60)):0;
    return [[reserve+(493-target)*(1-advance(t,u)),0,2.5*(1-stroke(t,u-.020,u-.004))]]
   },{recipes});
  }
 }
}
module.exports=({b,work})=>{
 const build=({Gantry:gantry,Wetassembly:hydraulic,Fittingtable:fitting,Cleanbench:precision})[b.id];
 if(build)build(work)
}
