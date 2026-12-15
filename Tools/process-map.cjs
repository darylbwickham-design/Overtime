'use strict';
// Stock plans keep their class, time, outputs, research and manual stations.
// Only automatic producers change here. The second pass handles Highwater jobs
// which once depended on a native producer or also listed one as a shortcut.
const assert=require('node:assert/strict');
const {plans,steps,fluid}=require('./database.cjs');

// The construction recipe and its machine do not always share a name.
// Resolve through each build recipe's product, not the recipe stem.
const retired=['ConstructorMk1','SmelterMk1','FoundryMk1','AssemblerMk1',
 'ManufacturerMk1','OilRefinery','Blender','Packager','HadronCollider',
 'Converter','QuantumEncoder'].map(k=>'Build_'+k+'_C');
const machineSet=new Set(retired);
const sourceByPlan=new Map(Object.values(plans).filter(p=>p.build).flatMap(p=>
 Object.keys(p.o).map(desc=>[desc.replace(/^Desc_/,'Build_'),p])));

function route(to,motion,why){return {to,motion,why}}
const roll=route('Rollstand','Sheet','Roll flat stock and shear it to length.');
const channel=route('Rollstand','Channel','Bend strip around the forming die.');
const pipe=route('Rollstand','Tube','Form strip into a tube and close the seam.');
const drawn=route('Toolbench','Coil','Draw the conductor onto a take-up spool.');
const shaft=route('Toolbench','Spindle','Turn the stock to diameter before parting it off.');
const fastener=route('Toolbench','Rivets','Index the stock, form each head and cut the fasteners loose.');
const grind=route('Breaker',null,'Reduce the feed to smaller particles between the rolls.');
const ferrite=route('Kiln','Sintered','Sinter the mineral charge under controlled heat.');
const mineral=route('Kiln','Clinker','Fire the mineral mix in a rotating drum.');
const casting=route('Alloypot','Steel','Melt a two-part charge and cast the alloy.');
const copper=route('Alloypot','Bronze','Meter both metals into the same mould.');
const fixture=route('Fittingtable','Trestle','Locate the parts in a jig and fasten the frame.');
const winding=route('Fittingtable','Motor','Install the wound components and lock the housing.');
const spindle=route('Fittingtable','Drum','Build up the rotating assembly on its spindle.');
const seat=route('Fittingtable','Checkvalve','Seat the parts inside a prepared housing.');
const sandwich=route('Wetassembly','Channelbed','Close the forming press around the prepared blank.');
const precision=route('Cleanbench','Servoboard','Populate and check a board in the enclosed fixture.');
const optical=route('Cleanbench','Prism','Align the optical parts before closing their mount.');
const skid=route('Gantry','Compressor','Use an overhead lift to position the heavy subassemblies.');
const frame=route('Gantry','WeldedHeavyFrame','Lift the members into a frame jig and join the corners.');
const control=route('Gantry','SurveyRadio','Seat a preassembled control cabinet in the carrier.');
const liquor=route('Reactor',null,'React the charge in a closed vessel and separate the return stream.');
const blend=route('Mixer','BlendedFuel','Blend the liquid feed and additive under the covered agitator.');
const settle=route('Mixer','BayerReturn','Suspend the fine feed, then draw off the recovered liquor.');
const rinse=route('Washdeck','WetGrind','Wash the particulate feed over a draining screen.');
const still=route('Still',null,'Separate a volatile cut from the heavier residue.');
const oilMill=route('OilMill',null,'Machine the blank under a coolant stream and return the used liquid.');
const fill=route('Filler',null,'Meter liquid or gas into a reusable container.');
const empty=route('Filler',null,'Discharge the contents into a pipe and recover the container.');
const keyed={};
function bind(op,tags) {
 for(const key of tags.trim().split(/\s+/)){
  assert(!keyed[key],key);
  keyed[key]=op;
 }
}
// A material can pass through different machinery in different routes. Match
// recipe IDs here, including alternates, rather than testing the output alone.
bind(roll,'IronPlate CopperSheet FicsiteMesh');
bind(channel,'SteelBeam Alternate_SteelBeam_Aluminum AluminumCasing FluidCanister GasTank Alternate_SteelCanister');
bind(pipe,'SteelPipe Alternate_SteelPipe_Iron');
bind(drawn,'Cable Wire Quickwire Alternate_Wire_1 Alternate_Wire_2');
bind(shaft,'IronRod Alternate_AluminumRod Alternate_SteelRod');
bind(fastener,'Screw Alternate_Screw Alternate_Screw_2');
bind(grind,'Concrete Silica CopperDust QuartzCrystal IngotSAM Snow');
bind(route('Rollstand','Sheet','Compact the prepared fibre into dense sheets.'),'Biofuel');
bind(route('Hearth','BakeCoke','Heat the feed in a closed hearth.'),'Alternate_Coal_1 Alternate_Coal_2');
bind(route('Toolbench','Decodesurvey','Sort the small samples into a measured batch.'),'AlienDNACapsule');
bind(route('Hearth','Directiron','Reduce crushed ore to metal before rolling or forging.'),'IngotIron');
bind(route('Hearth','Copper','Smelt ore and tap the metal into ingot moulds.'),'IngotCopper IngotCaterium');
bind(route('Hearth','Remelt','Remelt sorted scrap and cast fresh ingots.'),'PureAluminumIngot');
bind(copper,'Alternate_CopperIngot_Tempered Alternate_CateriumIngot_Tempered Alternate_CopperAlloyIngot');
bind(route('Alloypot','Aluminium','Pour the alloy into a shallow ingot mould.'),'IngotAluminum');
bind(route('Alloypot','Wafer','Fuse the mineral charge and cast the solid.'),'Alternate_Quartz_Fused');
bind(route('Alloypot','Contact','Join both metals before the conductor is wound.'),'Alternate_FusedWire Alternate_Quickwire');
// Dry workshop jobs
bind(winding,'Stator Motor Alternate_Stator Alternate_ElectricMotor SpaceElevatorPart_3 Alternate_Cable_1 Alternate_Cable_2 AILimiter SAMFluctuator');
bind(spindle,'Rotor Alternate_Rotor Alternate_CopperRotor Fabric SpaceElevatorPart_1 Alternate_AutomatedMiner');
bind(seat,'FilterGasMask FilterHazmat');
bind(precision,'CircuitBoard Alternate_CircuitBoard_1 Alternate_CircuitBoard_2 Alternate_ElectrodeCircuitBoard Alternate_AILimiter_Plastic Computer ComputerSuper RadioControlUnit HighSpeedConnector ElectromagneticControlRod SpaceElevatorPart_7 Alternate_HighSpeedConnector Alternate_ElectromagneticControlRod_1 Alternate_Computer_2 Alternate_Computer_1 Alternate_OCSupercomputer Alternate_SuperStateComputer Alternate_RadioControlUnit_1 Alternate_RadioControlSystem Alternate_HighSpeedWiring');
bind(optical,'CrystalOscillator Alternate_CrystalOscillator');
bind(skid,'MotorTurbo SpaceElevatorPart_4 SpaceElevatorPart_8 SpaceElevatorPart_11 Alternate_Motor_1 Alternate_TurboMotor_1 Alternate_TurboPressureMotor');
bind(control,'SpaceElevatorPart_5');
bind(frame,'SpaceElevatorPart_6 ModularFrameHeavy Alternate_ModularFrameHeavy Alternate_HeavyFlexibleFrame PressureConversionCube SingularityCell');
bind(sandwich,'HeatSink AluminumSheet Alternate_HeatSink_1 Alternate_AlcladCasing Alternate_CoatedIronPlate Alternate_AdheredIronPlate Alternate_CoatedIronCanister Alternate_RubberConcrete');
bind(precision,'Alternate_ClassicBattery');
bind(route('Fittingtable','Tripplate','Compact loose feed into a solid blank.'),'Alternate_EnrichedCoal Alternate_Concrete Alternate_Silica');
// Wet chemistry and metals. Crude-product substitutions are applied by the
// oil network after this pass, retaining their original recipe classes.
bind(still,'LiquidFuel Alternate_HeavyOilResidue Alternate_PolymerResin');
bind(route('Kiln','BrakeFuel','Heat the residual fraction and discharge the solid carbon.'),'PetroleumCoke');
bind(rinse,'Alternate_PolyesterFabric Alternate_PureIronIngot Alternate_PureCopperIngot Alternate_PureCateriumIngot Alternate_PureQuartzCrystal Alternate_WetConcrete');
bind(route('Wetassembly','FilledCanister','Meter the fluid into the sealed assembly.'),'Alternate_DilutedPackagedFuel');
bind(route('Wetassembly','PaperCircuitBoard','Apply a surface coating under the pressure head.'),'Alternate_CoatedCable');
bind(route('Wetassembly','Channelbed','Press the heated blank under the forming tool.'),'Alternate_SteamedCopperSheet');
bind(route('Wetassembly','Coldhead','Attach the fluid circuit to the frame.'),'SpaceElevatorPart_10 Alternate_CoolingDevice');
bind(route('Mixer','Coolant','Circulate fluid through the assembly during joining.'),'CoolingSystem FusedModularFrame Alternate_HeatFusedFrame');
bind(blend,'ResidualRubber ResidualPlastic Alternate_Plastic_1 Alternate_RecycledRubber Alternate_Turbofuel Alternate_TurboHeavyFuel Alternate_DilutedFuel Alternate_TurboBlendFuel');
bind(settle,'AluminaSolution Alternate_SloppyAlumina Alternate_Silica_Distilled');
const stations={
 Build_ConstructorMk1_C:shaft,Build_SmelterMk1_C:route('Hearth','Remelt','Melt the single charge before casting.'),
 Build_FoundryMk1_C:casting,Build_AssemblerMk1_C:fixture,Build_ManufacturerMk1_C:seat,
 Build_OilRefinery_C:liquor,Build_Blender_C:liquor,
 Build_HadronCollider_C:route('Accelerator',null,'Expose the feed to a high-energy beam.'),
 Build_Converter_C:route('Transmuter',null,'Transform the feed under a conversion field.'),
 Build_QuantumEncoder_C:route('Imprinter',null,'Imprint the component and route the residual fluid to recovery.')
};
function machine(p,from){
 const key=p.id.replace(/^Recipe_|_C$/g,'');
 if(from==='Build_Packager_C')return key.startsWith('Unpackage')?empty:fill;
 if(/^(Biomass_|Protein_)/.test(key))return grind;
 if(/^PowerCrystalShard/.test(key))return route('Toolbench','Decodesurvey','Separate and sort the usable crystal fragments.');
 return keyed[key]||stations[from];
}

const jobs={};
function custom(op,keys) {
 for (const id of keys.split(' ')){
  assert(!jobs[id],id);
  jobs[id]=op;
 }
}
custom(fixture,'DieCut ChargeDie DressDie DiamondDress BendTray LoadTray GasketTank PaperSpacer BeltBush StampedCase Hone MountBroach Reface');
custom(seat,'CopperSeal Oakum Braid FibreBraid FilterPress PackFilter NewCell PorcelainLiner FilterPaper CarbonFilter');
custom(winding,'WindCore Magnetise MagneticMotor FitCore');
custom(spindle,'CableReel');
custom(route('Toolbench','Bearingset','Turn the steel race on a spindle.'),'TurnRace');
custom(route('Alloypot','Bronze','Alloy the charge before casting the bearing stock.'),'AlloyRace PowderBearing');
custom(route('Alloypot','Contact','Join the wire and tin in a contact mould.'),'TinSolder');
custom(casting,'AlloyBearing BearingBlend');
custom(mineral,'SaltRoast OxideCement FiredConcrete SetRetarder');
custom(ferrite,'FerriteBake DirectFerrite');
custom(rinse,'WetCopper');
custom(liquor,'SaltResin ChargeCell WetBattery SoftPitch PetroleumPitch CleanTar CrackTar CarbonPolish ChlorAlkali FreshBath PanelEtching StripCopper BathReturn SolventReclaim');
custom(settle,'Settle BrineLeach AlkaliConcrete BayerCement');
custom(precision,'RelayRack AnodeStack CopperInk');
custom(sandwich,'EncasedPressure LaminatePress CarbonCanister PressFines PressCarbon CopperPress');
custom(route('Toolbench','Spring','Wind the wire on a mandrel.'),'SpunSpring');
custom(route('Cylindermill','Felt','Pass the fibres through the felting rolls.'),'BypassPulp');
custom(shaft,'CastPin BlankRod');
custom(fastener,'Upset');
custom(oilMill,'CutBearing CutGear CutAxle Extrude WaferPolish');
custom(route('Wetassembly','LapLens','Clamp the lens carrier between the pressure pads.'),'LapPad UsedPad');
custom(still,'Lampblack SolventCut');

function layout(data,mods){
 const byId=new Map(data.buildings.map(b=>[b.id,b])), byName=new Map(data.buildings.map(b=>[b.n,b]));
 const amend=(id,gate,i,desc)=>{
  const b=byId.get(id); assert(b,'Missing building '+id);
  b.gate=gate;if(i)b.i=i;if(desc)b.desc=desc
 };
 // The first workshop feeds tutorial milestones. Its entire bill can be
 // hand-made. Use steel members for the gantry that builds heavy frames.
 amend('Fittingtable',0,null);
 amend('Kiln',4,{Desc_SteelPipe_C:8,Desc_Cement_C:20,'Bearing set':4,'Lift pump':1},
  'Sinter ferrite and fire cement. Fit an exhaust pipeline before firing batches which release kiln gas.');
 amend('Gantry',7,{'Powered winch':2,Trestle:8,'Trip plate':2,Desc_SteelPlateReinforced_C:8});
 amend('Still',6,{Desc_SteelPipe_C:18,'Powered winch':1,'Valve chest':2,Desc_SteelPlateReinforced_C:4});
 amend('Mixer',6,null);
 amend('Wetassembly',6,null);
 amend('Cleanbench',6,{Desc_SteelPipe_C:6,Governor:1,Insulator:4,'Switch block':6},
  'Locate circuit boards, connectors and optical parts in a clean fixture. Four belt inputs keep supplies separate.');
 byId.get('Breaker').desc='Crush iron ore for the smelting furnace or alloy furnace. Other settings reduce stone, quartz and biomass.';
 byId.get('Rollstand').desc='Roll ingots into sheet, channel or tube. Feed rolled sheet to a separate mill for finished iron plate.';
 const cycle=data.schematics.find(s=>s.id==='Cycle3');
 if(cycle)cycle.text='A reusable filter recovers copper and mineral salts from wet ore. Use the smelting furnace directly where water is scarce.';

 data.retire=retired.map(from=>{
  const p=sourceByPlan.get(from);assert(p,from);
  mods.delete(p.id); // retired equipment is not a sink for the revised parts
  return {from,id:p.id,title:p.title,path:p.path};
 });
 const liquids=new Set([...data.fluids,...data.items.filter(i=>i.fluid).map(i=>i.n)]);
 const liquid=k=>liquids.has(k)||fluid(k);
 function counts(i,o){
  const n=b=>Object.keys(b).filter(liquid).length;
  return [Object.keys(i).length-n(i),Object.keys(o).length-n(o),n(i),n(o)]
 }
 const aliases=[],routed=[],moves=[];
 function assay(id,op,i,o){
  assert(op,'No operation for '+id);
  const b=byId.get(op.to);
  assert(b,'Missing plant '+op.to+' for '+id);
  const need=counts(i,o),ok=need.every((n,j)=>b.ports[j+1]>=n);
  assert(ok,id+' requires '+need+' ports at '+op.to+' with '+b.ports.slice(1));
  if(op.motion)aliases.push({id,to:op.to,motion:op.motion});
  return {station:b.title,gate:'Hub'+b.gate,need,...op};
 }
 const grants=new Map();
 for (const s of Object.values(steps))for(const g of s.grants){
  if(!grants.has(g))grants.set(g,[]);
  grants.get(g).push(s.id);
 }
 for(const p of Object.values(plans)){
  const at=p.at.filter(k=>machineSet.has(k));
  if(!at.length)continue;
  assert.equal(at.length,1,p.id);
  const from=at[0],edited=mods.get(p.id)||{};
  const current=assay(p.id,machine(p,from),edited.i||p.i,edited.o||p.o);
  const other=p.at.filter(s=>s.startsWith('Build_')&&s!==from);
  routed.push({id:p.id,path:p.path,title:p.title,from,...current,...other.length?{duplicateFrom:other[0]}:{},
   manual:p.at.filter(s=>s.startsWith('BP_')),grants:grants.get(p.id)||[]});
 }
 // A native fallback on a Highwater job would let an obsolete machine
 // reappear in the Codex. Keep manual flags and custom rig filters intact.
 for(const r of data.recipes){
  const from=r.native||r.also;
  if(!from)continue;
  const primary=r.native;
  if(primary){
   const op=assay('HWMake'+r.id,jobs[r.id],r.i,r.o);
   r.machine=byId.get(op.to).n;
   r.station=op.station;
  }
  const plant=byName.get(r.machine);
  assert(plant,r.id);
  moves.push({id:r.id,title:r.title,from:'Build_'+from+'_C',to:plant.id,station:plant.title,secondary:!primary});
  delete r.also;delete r.native;
 }
 data.redirects=routed;
 data.migrated=moves;
 data.motionAliases=aliases;
 assert(routed.length&&new Set(routed.map(x=>x.from)).size===retired.length,'Production station coverage');
 assert.equal(routed.length,new Set(routed.map(x=>x.id)).size);
}
module.exports=layout;
