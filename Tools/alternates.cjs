'use strict';
// Keep the stock hard-drive pools, recipe classes, machines and main products.
// Recovered metals are intentionally separate from the fresh ore routes.
const assert=require('node:assert/strict');
const {plans,steps,by,fluid}=require('./database.cjs');
module.exports=function alternates(data,bill,kit){
 const capacities={FoundryMk1:[2,0,1,0],AssemblerMk1:[2,0,1,0],ConstructorMk1:[1,0,1,0],
  OilRefinery:[1,1,1,1],ManufacturerMk1:[4,0,1,0],Blender:[2,2,1,1]};
 const gates=[0,1,1,2,3,4,5,6,7,8,9];
 const seen=new Set();
 function alt(key,milestone,i,s,o){
  const short='Alternate_'+key,id='Recipe_'+short+'_C',r=plans[id];
  assert(r&&!seen.has(id),id);
  seen.add(id);
  const unlock=Object.values(steps).find(t=>t.grants.includes(id));
  assert(unlock&&unlock.type==='EST_Alternate',id);
  const prerequisite='Schematic_'+milestone+'_C';
  const deps=by[unlock.id].mSchematicDependencies;
  assert(deps.some(d=>d.mSchematics?.includes('.'+prerequisite)),id+' milestone');
  const ins=bill(i),outs=o?bill(o):r.o;
  const keys=Object.keys;
  const liquid=k=>data.fluids.includes(k)||fluid(k)||data.items.some(t=>t.n===k&&t.fluid);
  const sizes=[ins,outs].flatMap(x=>{
   const fs=keys(x).filter(liquid).length;
   return [keys(x).length-fs,fs];
  });
  const host=r.at[0].slice(6,-2);
  assert(r.at.length===1&&capacities[host]&&sizes.every((v,j)=>v<=capacities[host][j]),id+' ports');
  assert(keys(outs)[0]===keys(r.o)[0],id+' main product');
  assert(!ins.Desc_OreIron_C&&!ins['Banded ore'],id+' raw iron shortcut');
  // The alternate schematic itself has tier 0. Check the actual milestone.
  for(const k of keys(ins)){
   if(k.startsWith('Desc_')||data.raw[k])continue;
   const sources=data.recipes.filter(t=>t.o[k]&&t.gate.startsWith('Hub'));
   assert(sources.some(t=>gates[+t.gate.slice(3)]<=steps[prerequisite].tier),id+' late or optional input '+k);
  }
  kit.patch(short,i,s,o);
 }
 const basic='3-4',motors='4-1',oil='5-1',factory='5-2',alum='7-1',
  control='7-5',advanced='8-2',nuclear='8-1';

 // Fresh ore has one hard-drive trade. In a copper district, divert some
 // ingots to avoid shipping molten metal. Sixty ore gives 75 concentrate,
 // which can take 12.5 copper ingots for 87.5 iron per minute, below casting.
 alt('IngotIron',basic,{'Rich iron':6,'@CopperIngot':1},8,{'@IronIngot':7});
 alt('IronIngot_Basic',basic,{Scrap:6,Limestone:3},12,{'@IronIngot':4});
 alt('PureIronIngot',oil,{MillScale:6,Water:12},12,{'@IronIngot':4});
 alt('IronIngot_Leached',control,{Grindings:6,'@SulfuricAcid':2},12,{'@IronIngot':6});
 // Solid steel uses an extra furnace for better coke efficiency. Compacted
 // steel needs sulfur and separation. Refineries can supply the carbon later.
 alt('IngotSteel_1',basic,{'@IronIngot':3,Coke:2},6,{'@SteelIngot':4});
 alt('IngotSteel_2',basic,{'Rich iron':4,'@CompactedCoal':2},8,{'@SteelIngot':4});
 alt('CokeSteelIngot',oil,{Crush:6,'@PetroleumCoke':4},8,{'@SteelIngot':6});
 // Molded stock consumes concrete from a scale line. Iron pipe remains a
 // dry remote fallback, but its tubes still come from the rolling mill.
 alt('SteelBeam_Molded',basic,{Slab:8,'@Cement':6},12,{'@SteelPlate':5});
 alt('SteelPipe_Molded',basic,{StripCoil:6,'@Cement':3},8,{'@SteelPipe':5});
 alt('SteelPipe_Iron',basic,{Tube:8},12,{'@SteelPipe':3});
 // Unlike the filtration plant these routes produce no mineral salts.
 alt('CopperAlloyIngot',basic,{'Copper ore':6,Scrap:3},8,{'@CopperIngot':8});
 alt('PureCopperIngot',oil,{CopperFlake:4,Water:8},8,{'@CopperIngot':3});
 alt('CopperIngot_Tempered',oil,{'Copper ore':6,CarbonBlack:2},10,{'@CopperIngot':8});
 alt('CopperIngot_Leached',control,{'Copper ore':8,'@SulfuricAcid':4},12,{'@CopperIngot':11});

 // Both plate upgrades start at the rolling mill. The fastener line can
 // substitute bolts for rivets or support frames for reinforced plates.
 alt('SteelCastedPlate',basic,{Sheet:2,'@SteelIngot':1},6,{'@IronPlate':5});
 alt('CoatedIronPlate',oil,{Sheet:4,'@Plastic':1},8,{'@IronPlate':8});
 alt('ReinforcedIronPlate_1','2-1',{'Iron Plate':12,'@IronScrew':36},18);
 alt('BoltedFrame','2-1',{Trestle:2,'@IronScrew':16},24);
 alt('ModularFrame',basic,{Trestle:2,'@SteelPipe':8},48);
 alt('ModularFrameHeavy',factory,{'@ModularFrame':9,'@SteelPlateReinforced':10,'@SteelPipe':30,'Pressure bed':2},64);
 alt('HeavyFlexibleFrame',factory,{'@ModularFrame':4,'@SteelPlateReinforced':3,'@Rubber':12,Trestle:2},20);
 alt('FlexibleFramework',oil,{'@ModularFrame':1,Trestle:1,'@Rubber':8},16,{'@SpaceElevatorPart_2':3});
 alt('AutomatedMiner',basic,{Spindle:2,'@SteelPipe':2},20);

 // One rotor shop can relieve its gear line using copper sheet, or its
 // spindle line using steel pipe. Neither alternate works on ore alone.
 alt('CopperRotor','2-1',{Spindle:4,'@CopperSheet':8},24);
 alt('Rotor',basic,{Gear:2,'@SteelPipe':1},12);
 alt('Stator',motors,{Coil:2,'@HighSpeedWire':18},15);
 alt('HighSpeedWiring',motors,{'@Stator':2,Contact:8,'@HighSpeedConnector':1},32);
 alt('Motor_1',motors,{'@Rotor':5,'Field cage':3,Governor:1,'@CrystalOscillator':1},40,{'@Motor':4});
 alt('ElectricMotor',nuclear,{'Field cage':2,'@ElectromagneticControlRod':1},16);
 alt('TurboMotor_1','8-4',{'@Motor':7,'@ModularFrameLightweight':6,'@ElectromagneticControlRod':3,'Cold head':2},64);
 alt('TurboPressureMotor','8-5',{'@Motor':4,'@PressureConversionCube':1,'@PackagedNitrogenGas':24,'Line condenser':1},40);

 // Etch the substrate once. A better conductor can stretch the panel
 // yield, and a carbon electrode saves the copper in the switch modules.
 alt('CircuitBoard_1',oil,{EtchedPanel:4,'@Silica':12},30);
 alt('CircuitBoard_2',oil,{EtchedPanel:5,'@HighSpeedWire':42},42);
 alt('ElectrodeCircuitBoard',oil,{EtchedPanel:1,CarbonBlack:2},10);
 alt('Computer_1',factory,{'@CircuitBoard':3,'@HighSpeedWire':16,CleanWafer:1,'Trip plate':1},20);
 alt('Computer_2',factory,{'@CircuitBoard':5,CleanWafer:4},40);
 alt('RadioControlUnit_1',advanced,{'@AluminumPlateReinforced':3,'@HighSpeedConnector':2,'Sight pack':1,CleanWafer:2},20);
 alt('RadioControlSystem',control,{'@CrystalOscillator':1,'@CircuitBoard':8,'@AluminumCasing':36,'Sight pack':1},48);
 alt('SuperStateComputer',nuclear,{'@Computer':3,'@ElectromagneticControlRod':1,'@Battery':8,'Trip relay':1},28);
 alt('OCSupercomputer',advanced,{'@ModularFrameLightweight':2,'Cold head':1},28);

 // A local acid circuit can supply the heat-fused frame blender.
 // All three aluminum shortcuts retain a digestion or spent-liquor stream.
 alt('SloppyAlumina',alum,{Bauxite:10,DigestLiquor:12},4);
 alt('ElectroAluminumScrap',alum,{'@AluminaSolution':12,GraphiteRod:2},4,
   {'@AluminumScrap':20,SpentLiquor:6});
 alt('InstantScrap',control,{Bauxite:15,Coke:6,'@SulfuricAcid':5,DigestLiquor:12},8,
   {'@AluminumScrap':27,SpentLiquor:7});
 alt('HeatFusedFrame','8-5',{'@ModularFrameHeavy':1,'@AluminumIngot':40,'@NitricAcid':6,Coolant:4},20);
 alt('HeatSink_1',advanced,{'@AluminumCasing':3,Seal:1},6);
 alt('CoolingDevice',advanced,{'@AluminumPlateReinforced':3,Jacket:1,'@NitrogenGas':24},20);
 alt('ClassicBattery',control,{'@Sulfur':6,'@AluminumPlate':7,'@Plastic':6,GraphiteRod:2},8);
};
