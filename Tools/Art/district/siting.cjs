'use strict';
// Physical socket mouths, in cm. +Y faces the utility aisle. The power feed stays at x=0.
const families={
 hearth:'SmeltingFurnace AlloyFurnace BlastFurnace SteelConverter MatteSmelter CopperConverter GlassFurnace',
 race:'RollingMill MachiningCenter WheelLathe ContinuousCaster ClinkerCooler AnnealingLehr TimberSplitter PaperMill FibreGrader TimberYard RubberCalender CoilWinder',
 basin:'IndustrialMixer LimeSlaker SlagGranulator SettlingTank PulpDigester CoolingTower',
 bridge:'AssemblyGantry TransportWorkshop RailServiceDepot ErectionGantry PrecastBed',
 cell:'EquipmentBench PrecisionAssembler SwitchgearAssemblyBay CalibrationBench WorkshopBench FieldClinic FieldBench ContactPress',
 tower:'GasScrubber TarStill RecoveryBoiler FractionatingColumn WaterTubeBoiler BoilerHouse PressureSwingSeparator',
 header:'FilterPress OreWasher ProcessReactor AcidPlant SolventStill FeedHeater FillingStation EtchingLine ElectrolyticRecoveryCell AirCompressor AirCondenser SurfaceCondenser FloatBath',
 hopper:'OreSeparator OreCrusher RotaryKiln CementMill FibreBushing PropagationNursery',
 skid:'MechanicalAssembler ForgingHammer TunnelKiln HydraulicPress CokeOvenBattery LaminatePress PalletPress'
};
const types=new Map();
for(const [name,ids] of Object.entries(families))for(const id of ids.split(' ')){
 if(types.has(id))throw Error(id);types.set('DP'+id,name)
}
function site(b){
 const shape=types.get(b.id);
 if(!shape){if(b.district)throw Error('Missing site '+b.id);return null}
 if(shape==='skid')return null;
 const L=b.l/2,W=b.w/2,sockets=[];
 for(const s of [-1,1]){
  const belts=b.ports[s<0?1:2],pipes=b.ports[s<0?3:4];
  for(let j=0;j<belts;j++)sockets.push({s,j,fluid:false,x:s*L,y:Math.round(275*(j-(belts-1)/2)/100)*100,yaw:s<0?180:0});
  // Separate high-flow headers, but put paired inlet/outlet risers on opposite cheeks of a tower.
  const rear=Math.min(pipes,shape==='tower'||shape==='basin'?1:2);
  for(let i=0;i<pipes;i++){
   const side=i-rear;
   // Split the reactor's three side outlets around the belt pair so the
   // return housing at the corner never cuts through the rear manifold.
   const split=b.id==='DPProcessReactor'&&s===1&&side===2;
   const y=split?-412.5:belts?((belts+1)/2+side)*275:(side-(pipes-rear-1)/2)*275;
   sockets.push({s,j:belts+i,i,fluid:true,...(side<0?{x:s*(200+275*i),y:W,yaw:90}:{x:s*L,y,yaw:s<0?180:0})})
  }
 }
 // The four metre snap stays centred. The landing and ladder can be handed independently.
 const right=/RollingMill|Press|Column|Cool|Caster|Bench|Kiln|Washer|Crush|Lime|Tar|Scrubber|Workshop|Converter|Timber|Cell|Digester|Winder|Clin|Tower|Air/.test(b.id);
 const arm={hearth:442,race:482,basin:408,bridge:L-219,cell:401,tower:436,header:452,hopper:423}[shape];
 const short={hearth:253,race:350,basin:230,bridge:L-247,cell:223,tower:230,header:245,hopper:279}[shape];
 const sign=right?1:-1,lo=right?-short:-arm,hi=right?arm:short,entry=sign*(arm-105);
 const beacon=[-sign*(short+52),-W+74],panel=[-sign*(short-118),-W+86];
 require('../port-layout.cjs').fit(sockets);
 return {shape,sign,lo,hi,entry,beacon,panel,sockets}
}
module.exports=site;

