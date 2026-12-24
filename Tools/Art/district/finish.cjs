'use strict';
const {X,Y,Z,O,T,pair,pose,step,window,hide,H,fl,box,cyl,beam,pipe,rod,ring,turn,around,plate,place,motor,rail,tower,ported,dial,fan,sight,cos,sin}=require('./rig.cjs');
// Service hardware on the non-walkable strip. This is all behind the inner edge of the access deck.
const services={
 melt:'SmeltingFurnace AlloyFurnace BlastFurnace SteelConverter MatteSmelter CopperConverter ContinuousCaster GlassFurnace CokeOvenBattery RotaryKiln',
 tooling:'MachiningCenter ForgingHammer WheelLathe MechanicalAssembler ContactPress HydraulicPress TimberSplitter WorkshopBench PrecastBed LaminatePress PalletPress',
 winding:'RollingMill FibreBushing CoilWinder FieldBench PaperMill RubberCalender AnnealingLehr FloatBath',
 sample:'IndustrialMixer LimeSlaker SettlingTank FilterPress OreWasher SlagGranulator AcidPlant PulpDigester SolventStill TarStill ProcessReactor',
 hydraulic:'AssemblyGantry RailServiceDepot TransportWorkshop ErectionGantry AirCompressor BoilerHouse WaterTubeBoiler AirCondenser CoolingTower SurfaceCondenser RecoveryBoiler',
 bin:'OreSeparator OreCrusher PropagationNursery CementMill ClinkerCooler TunnelKiln TimberYard FibreGrader',
 electric:'EquipmentBench SwitchgearAssemblyBay FieldClinic PrecisionAssembler EtchingLine ElectrolyticRecoveryCell CalibrationBench FillingStation FeedHeater FractionatingColumn GasScrubber PressureSwingSeparator'
};
function strip(x,y,z,w,h,c){
 box(x,y,z,w,17,h,1,4);box(x,y-10,z,w-10,7,h-10,2,2);
 const n=Math.floor((h-18)/15);
 for(let i=0;i<n;i++)box(x,y-16,z+15*(i-(n-1)/2),w-24,9,7,c,1);
 for(const s of pair)for(const t of pair)cyl([x+s*(w/2-9),y-15,z+t*(h/2-9)],4,4,4,Y,6)
}
function clamp(x,y,z,r){box(x,y,z,11,r*2+7,28,2,2);cyl([x,y-2,z+16],4,6,4,Z,6)}
module.exports=g=>{
 const {b,key,index}=g,W=b.w/2,L=b.l/2,[style,r,n,dx]=g.foundation.split(' '),group=Object.keys(services).find(k=>services[k].split(' ').includes(key));
 if(!group)throw Error(key);
 const side=['winding','electric','melt'].includes(group)?1:-1;
 const col=group==='electric'?5:group==='sample'?8:6;
 // Segmented corner castings, power conduit and instrument loom on the returns of the belt frames.
 if(!g.baseStyle)for(const s of pair){
  const x=s*(L-158),y=-W+156;
  box(x,y,105,132,97,38,2,4);
  for(let j=0;j<3;j++){
   const f=139+j*18;pipe([[x+35*s,y,101],[x+35*s,y,f],[x-82*s,y,f],[x-82*s,y+129,f],[x-82*s,y+129,73]],5,j===0?10:1);
   pipe([[x-84*s,y+72,258+j*23],[x+37*s,y+72,258+j*23],[x+37*s,y+169,258+j*23],[x+37*s,y+169,195]],6,j===0?4:2)
  }
  for(const t of pair){
   const u=t*(W-169),v=s*(L-122);
   box(v,u,214,46,116,182,2,6);box(v+s*23,u,213,21,95,126,col,5);
   for(const q of pair)cyl([v+s*36,u,215+q*48],7,9,1,X,6);
   beam([s*(L-73),t*(W-125),53],[v,u,164],34,42,3,3)
  }
  const xx=s*(L-332),yy=-(W-238);
  box(xx,yy,287,159,112,129,2,7);
  box(xx,yy,353,173,129,19,col,4);strip(xx,yy-58,282,137,98,3);
  for(let j=0;j<2;j++)pipe([[xx,yy+31,341],[xx,yy+31,394+j*23],[xx-s*92,yy+31,394+j*23],[xx-s*92,yy+104,394+j*23]],8,j?1:3)
 }
 const x0=Number(dx),front=-Math.min(W-234,Math.max(393,Number(r)+62));
 // A narrow supported utility shelf leaves room for a 4 m wide approach to the catwalk socket.
 box(0,front,413,526,128,31,2,5);
 box(0,front-65,411,520,12,16,col,3);
 for(let t of pair){
  beam([228*t,front,398],[228*t,front+115,193],29,33,3,3);
  box(225*t,front+119,237,63,57,348,1,5);
  for(let j=0;j<3;j++){
   const y=front-36+j*25;
   pipe([[t*362,y,352],[t*362,y,317-j*17],[t*169,y,317-j*17],[t*169,y,391]],6,[1,10,3][j]);
   box(t*243,y,317-j*17,8,21,19,2,1)
  }
 }
 if(group==='tooling'||group==='hydraulic'){
  const x=side*132;
  box(x,front,470,209,114,87,2,5);box(x,front,516,223,123,13,col,3);
  strip(x,front-61,473,173,69,3);
  if(group==='tooling'){
   for(let j=0;j<5;j++){const h=32+8*((j+index)%4),a=x+(j-2)*38;cyl([a,front,521+h/2],14,h,3,Z,12);cyl([a,front,520+h],16,17,1,Z,8);cyl([a,front,537+h],8,19,11,Z,7)}
   box(138,front,475,171,112,94,6,7);H.serviceDoor(138,front-55,476,134,72,42)
  }else{
   motor(x,front,577,43,142,8);
   for(let j=0;j<3;j++){const y=front+15;ported(55+j*72,y,425,27,99+18*j,3);
    pipe([[55+j*72,y,564+18*j],[55+j*72,y,622+18*j],[55+j*72,y+90,622+18*j],[55+j*72,y+90,404]],7,1)}
  }
 }else if(group==='melt'){
  for(let i=0;i<3;i++){
   const z=464+i*39;
   pipe([[-215,front+83,413],[-215+i*19,front+83,z],[-215+i*19,front,z],[179-i*14,front,z],[179-i*14,front+113,z],[179,front+113,449]],11,i===1?10:3);
   for(let t of pair){H.collar([t*127,front,z],X,18,9,5,2);box(t*61,front,z,10,31,31,1,3)}
  }
  for(let s of pair)box(s*68,front,489,23,52,119,2,4);
  dial(66,front-42,502,38)
 }else if(group==='sample'){
  for(const t of pair){
   const x=175*t;
   box(x,front,492,131,108,127,3,6);
   H.serviceDoor(x,front-57,492,114,111,42);
   pipe([[x-41,front,552],[x-41,front,598],[x+41,front,598],[x+41,front,545]],9,4);
   dial(x,front-80,507,26)
  }
 }else if(group==='winding'){
  for(const s of pair){
   const x=s*132;
   for(const t of pair)box(x+t*87,front,482,23,100,107,3,4);
   cyl([x,front,502],49,119,key==='CoilWinder'?10:4,X,18);
   for(const t of pair)cyl([x+62*t,front,502],58,11,1,X,15);
   rod([x-101,front,502],[x+101,front,502],13,3)
  }
 }else{
  const count=group==='bin'?3:2;
  for(let j=0;j<count;j++){
   const p=478/count,x=p*(j-(count-1)/2);
   box(x,front,481,p-8,103,98,2,5);box(x,front,531,p-4,109,13,col,3);
   if(group==='electric'){H.serviceDoor(x,front-52,483,p-32,83,42);for(let n=0;n<4;n++)cyl([x-51+n*26,front-68,506],6,7,n===j?13:1,Y,9)}
   else{strip(x,front-53,479,p-33,78,3);plate([x,front,538],X,Y,p-25,88,25)}
  }
 }
 if(g.site)return;
 // End hubs support the service deck. The return pipe beside each outlet has a grounded elbow.
 for(const s of pair){
  const a=s*(L-250),y=Math.min(W-170,487);
  box(a,y,307,203,118,167,1,9);box(a,y,392,214,128,19,col,3);
  box(a,y+59,313,173,17,112,3,2);
  for(let j=0;j<3;j++)pipe([[a+s*(j-1)*43,y,394],[a+s*(j-1)*43,y,461+j*19],[s*293,y,461+j*19],[s*293,y,387]],8,j%2?10:3);
 }
};
