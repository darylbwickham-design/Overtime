'use strict';
const {H,pair,X,Y,Z,PI,box,beam,foot,place,plate,cyl,pipe,rod,turn,around,ring,motor,sight,rail}=require('./rig.cjs');
// The anchor spacing follows the bed, ring or support span. Y < 0 is always the service side.
const plans={
 SmeltingFurnace:'ring 335 4 -96',RollingMill:'rail 360 3 0',MachiningCenter:'rail 264 2 -70',AlloyFurnace:'pot 322 6 12',
 OreSeparator:'trestle 339 3 -48',MechanicalAssembler:'raft 319 4 0',BlastFurnace:'buttress 401 8 -78',SteelConverter:'pot 380 4 -24',
 ForgingHammer:'anvil 312 3 0',WheelLathe:'pot 285 4 80',MatteSmelter:'buttress 318 6 -121',CopperConverter:'pot 343 5 -49',
 ContinuousCaster:'rail 315 5 49',OreCrusher:'anvil 358 4 -68',RotaryKiln:'trestle 398 3 21',IndustrialMixer:'ring 411 8 15',
 LimeSlaker:'ring 308 6 -48',ClinkerCooler:'rail 296 4 70',CementMill:'trestle 302 2 0',PrecastBed:'raft 365 3 -6',
 SlagGranulator:'pot 311 6 -75',TunnelKiln:'anvil 352 5 0',GlassFurnace:'buttress 344 4 13',FloatBath:'raft 295 5 0',
 AnnealingLehr:'rail 302 6 0',HydraulicPress:'anvil 320 4 0',FibreBushing:'trestle 305 3 -100',TimberSplitter:'rail 238 4 46',
 PropagationNursery:'raft 392 4 0',PaperMill:'rail 339 5 -20',FilterPress:'rail 286 3 7',OreWasher:'trestle 295 4 -21',
 SettlingTank:'ring 425 10 -43',CokeOvenBattery:'anvil 382 6 13',GasScrubber:'buttress 327 5 0',TarStill:'bund 440 3 -62',
 RecoveryBoiler:'buttress 366 6 -74',ProcessReactor:'bund 529 4 46',AcidPlant:'bund 396 3 38',SolventStill:'bund 358 2 -48',
 FibreGrader:'trestle 316 4 -60',TimberYard:'rail 340 3 42',PulpDigester:'pot 347 8 -42',FeedHeater:'bund 311 2 36',
 FractionatingColumn:'buttress 432 8 -93',FillingStation:'raft 268 3 86',RubberCalender:'rail 310 2 -48',EquipmentBench:'pod 226 2 -70',
 CoilWinder:'rail 243 3 -4',ContactPress:'anvil 244 2 4',PrecisionAssembler:'pod 377 4 0',SwitchgearAssemblyBay:'pod 289 3 -44',
 CalibrationBench:'pod 256 3 68',LaminatePress:'anvil 319 3 58',EtchingLine:'bund 354 4 -36',ElectrolyticRecoveryCell:'bund 383 5 0',
 AssemblyGantry:'pier 368 3 0',AirCompressor:'trestle 262 3 33',BoilerHouse:'anvil 327 4 -23',AirCondenser:'raft 328 4 3',
 WaterTubeBoiler:'buttress 339 6 24',SurfaceCondenser:'bund 346 3 90',CoolingTower:'ring 432 12 0',PressureSwingSeparator:'bund 326 2 0',
 WorkshopBench:'pod 237 3 -77',PalletPress:'raft 307 3 43',TransportWorkshop:'pier 447 3 0',RailServiceDepot:'pier 404 4 0',
 ErectionGantry:'pier 390 2 0',FieldClinic:'pod 278 2 63',FieldBench:'rail 219 2 -35'
};
module.exports=g=>{
 const {b,key}=g,[type,...p]=plans[key].split(' '),[r,n,dx]=p.map(Number),L=b.l/2,W=b.w/2;
 g.foundation=plans[key];
 const site=g.site=require("./siting.cjs")(b);
 g.baseStyle=site?.shape||'skid';
 const cold=['pod','bund','raft'].includes(type),paint=cold?8:6;
 // Open stringers carry the input and output throats. No continuous rectangular plinth.
 for(const s of pair){
  if(site){
   if(type==="rail"||type==="trestle"){
    box(dx,s*r,51,(L-312)*1.53+148,125,65,2,6);
    box(dx,s*r,86,(L-312)*1.53+144,116,11,paint,2)
   }
   continue
  }
  H.bank(b,s,...(s<0?[b.ports[1],b.ports[3]]:[b.ports[2],b.ports[4]]));
  for(const t of pair){
   const x=s*(L-154),y=t*(W-135);
   foot(x,y,178,134);
   beam([x,y,31],[x-s*98,y-t*82,293],68,77,2,6);
   beam([x,y,27],[x-s*67,y-t*176,103],50,48,3,4);
   box(x,y,55,124,83,40,1,5);plate([x,y-42,56],X,Z,118,29,32);
   cyl([x,y,78],32,12,3,Z,10);
   box(s*(L-214),t*(W-198),182,105,100,214,2,7);
   box(s*(L-214),t*(W-198),294,139,116,38,paint,5)
  }
  box(0,s*(W-132),88,b.l-235,116,41,2,5);
  box(0,s*(W-131),110,b.l-240,102,12,1,3);
  for(const x of [-L+250,L-250])box(x,s*(W-116),199,157,112,189,1,9);
  box(s*(L-233),0,89,106,b.w-228,60,1,5)
 }
 // A braced service balcony supports the ladder and leaves a clear walk-through at the snap.
 if(!site){
 for(const t of [-1,0,1]){
  const x=t*(L-300);beam([x,-r+28,89],[x,-W+135,349],50,42,2,4);
  box(x,-W+143,353,69,147,53,3,5)
 }
 box(0,-W+158,356,b.l-477,43,48,1,6);
 for(const t of pair)box(t*(L-192),-W+84,317,91,84,44,2,5);
 g.controls();
 }
 if(['ring','pot','buttress'].includes(type)){
  turn([dx,0,0],Z,[[12,0],[12,r+35],[35,r+35],[54,r+15,3],[82,r,2],[148,r*.79,1],[310,r*.79],[367,r+8,2],[405,r+8,paint],[432,r+26,3],[457,r+26,2],[457,0,2]],1,n*2,false);
  around(n,a=>place([dx,0,0],Z,a,()=>{
   foot(r+24,0,119,113);
   beam([r+29,0,32],[r-24,0,395],69,83,2,6);
   box(r+4,0,205,86,94,36,paint,5);cyl([r+54,0,208],13,20,4,X,6);
   if(type==='buttress')beam([r+66,0,49],[r-5,0,354],33,38,3,3)
  }),PI/n);
  for(const a of [101,129,314])ring([dx,0,a],Z,r*.88,12,3,n*4);
  if(type==='pot')for(const s of pair)box(dx,s*(r-40),384,263,135,153,2,11);
 }else{
  for(const t of pair){
   const y=t*r;
   for(let i=0;i<n;i++){
    const x=dx+(i/(n-1)-.5)*(L-312)*1.53;
    foot(x,y,147,135);box(x,y,206,103,99,350,2,9);
    for(const z of [54,345])box(x,y,z,135,132,28,3,4);
    if(type==='trestle'||type==='pier')beam([x,y,88],[x-Math.sign(x)*147,y,328],37,41,3,4);
    if(type==='rail')cyl([x,y,334],54,61,1,Z,12,0,5);
    if(type==='anvil')for(let j=0;j<4;j++)box(x,y,97+j*54,130,142,39,j%2?1:3,4);
   }
   box(dx,y,395,b.l*.65,84,76,2,7);box(dx,y,425,b.l*.66,105,14,paint,3);
   if(type==='bund')box(dx,y,118,b.l*.66,38,204,3,4);
  }
  if(type==='anvil'||type==='raft'||type==='bund'){
   box(dx,0,50,b.l*.63,r*2+80,80,2,11);
   if(type==='anvil')box(dx,0,221,b.l*.55,2*r-63,265,1,16);
   if(type==='bund')for(let j=0;j<n;j++)pipe([[-390,-r+37,119+j*44],[315,-r+37,119+j*44],[315,r-10,119+j*44]],11,j%2?10:3)
  }
  const span=b.l*.59,sy=type==='pier'?128:r*.78;
  for(const t of pair)box(dx,t*sy,439,span+76,2*r-sy+31,38,2,5);
  box(dx,0,427,span,Math.max(2*sy,352),52,1,8);
  if(type==='pod'||type==='raft'||type==='bund'){
   for(let j=0;j<n;j++){let w=span/n-8,x=dx+span*((j+.5)/n-.5);box(x,0,251,w,2*r-58,212,2,9);H.serviceDoor(x,-r+19,251,w-21,172,j%2?42:41)}
  }
 }
 if(site)return require("./apron.cjs")(g,r,dx);
 // A sump, bearing pedestal or valve island occupies the gap between the process bed and motor.
 for(const s of pair){
  const inset=L-335;
  box(s*inset,8,351,164,926,82,2,9);
  for(const v of pair){
   beam([s*inset,303*v,331],[s*(L-211),350*v,117],52,57,3,5);
   box(s*(L-311),v*337,401,212,239,31,1,5);
  }
  const side=s<0?b.ports[1]+b.ports[3]:b.ports[2]+b.ports[4];
  if(side>0){
   const span=Math.max(277,side*275);
   box(s*(L-327),0,190,67,span,287,1,7);
   box(s*(L-325),0,302,74,span+8,36,paint,3);
  }
 }
 box(0,W-130,163,144,123,109,2,5);
 beam([0,W-128,149],[0,r,194],78,57,2,4);
 const edge=Math.min(W-211,r+118);
 for(const t of pair){
  box(t*313,edge,254,382,157,234,1,11);box(t*313,edge,378,396,159,23,3,5);
  for(let j=0;j<3;j++)pipe([[t*133,edge+55,169+j*48],[t*74,edge+55,169+j*48],[t*74,edge-20,169+j*48],[0,edge-20,169+j*48]],10,j===1?paint:3);
  box(t*311,edge+82,238,299,14,160,2,4);
  for(let j=0;j<6;j++)box(t*311,edge+92,180+j*23,253,11,10,1,2)
 }
 // End transfer stations. Real stock travels on a supported belt between two covered lifts.
 for(const s of pair){
  const solids=b.ports[s<0?1:2],pipes=b.ports[s<0?3:4],x=s*(L-277);
  const y=-Math.min(W-322,441+(r>382?30:0));
  box(x,y,397,411,165,103,2,10);
  if(solids){
   box(x,y,464,379,136,31,1,3);
   for(let j=-3;j<=3;j++)cyl([x+j*48,y,470],14,127,3,Y,8);
   for(const t of pair){
    box(x,y+t*69,481,385,11,21,6,3);
    const xx=x+t*147;
    for(const v of pair)box(xx,y+v*63,533,109,13,121,2,4);
    box(xx,y,603,124,148,27,3,5);plate([xx,y,617],X,Y,94,119,25);
    box(xx+t*55,y,536,12,138,117,1,3);
    box(xx,y-72,581,94,8,14,s===1?8:6)
   }
   g.carrier(s,x-139,x+139,y,484,s<0?.012:.69,s<0?.31:.99);
  }else{
   portedCap(x,y);sight(g,x,y-64,462,122,19,s===1?8:10,s===1?0:1)
  }
  if(pipes){
   const a=s*(L-234);for(let j=0;j<pipes;j++){
    const yy=((solids+j)-(pipes+solids-1)*.5)*275;
    const rise=480+17*(j%3);
    pipe([[a,yy,340],[a,yy,rise],[s*416,yy,rise],[s*416,yy,308]],15,j%2?2:4);
    H.collar([a,yy,431],Z,27,13,6,2)
   }
  }
 }
 function portedCap(x,y){cyl([x,y,512],56,130,2,Z,12);H.collar([x,y,579],Z,72,16,8,6)}
};
