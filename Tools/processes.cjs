'use strict';

// Stock descriptors and reference batches come from Satisfactory's installed
// CommunityResources/Docs/en-US.json. Recipe_* references below identify
// the stock lines used to size the junctions. Rates assume 100% clock speed.
// Use the campaign aliases for shared resources such as Water, Wire and Cable.
// Liquids and gases use m³ here. Conversion to native units belongs in codegen.
const routes = [];
function route(id, title, machine, gate, s, i, o) {
  routes.push({id, name: title, title, machine, s, i, o, gate});
}

// One clinker kiln produces 15 m³/min of gas. Before paper is available a
// second kiln can use that entire stream with a normal 60/min limestone belt.
// The coke option shifts the fuel bill to oil without increasing clinker yield.
route('CarbonatedConcrete', 'Carbonated Concrete', 'Kiln', 'Hub6', 4,
  {Limestone: 4, 'Kiln gas': 1},
  {Desc_Cement_C: 2});
route('CokeClinker', 'Petroleum Coke Clinker', 'Kiln', 'Hub6', 4,
  {Limestone: 4, Desc_PetroleumCoke_C: 2},
  {Clinker: 2, 'Kiln gas': 1});

// The vanilla plastic refinery (Recipe_Plastic_C) supplies exactly 20 plastic
// and 10 residue per minute. One cardstock mill adds 30 sheets. The resulting
// 7.5 boards/min supply one manufacturer using the three-board bill in
// network.cjs (Recipe_Computer_C, 24 s). This line trades tin for copper.
// The parallel rubber line (Recipe_Rubber_C) yields twice as much residue.
// A second pulp mill can bind all of it into felt for a filter or motor line.
route('PaperCircuitBoard', 'Laminated Circuit Board', 'Wet assembly', 'Hub7', 24,
  {'Card stock': 12, Desc_CopperSheet_C: 8, Desc_Plastic_C: 8, Desc_HeavyOilResidue_C: 4},
  {Desc_CircuitBoard_C: 3});
route('ImpregnatedFelt', 'Oil-Treated Felt', 'Cylinder mill', 'Hub7', 12,
  {'Mineral pulp': 6, Desc_HeavyOilResidue_C: 4, Water: 6},
  {Felt: 6});
route('PleatedFilter', 'Pleated Gas Filter', 'Fitting table', 'Hub7', 12,
  {Desc_Fabric_C: 2, Felt: 2, Desc_PetroleumCoke_C: 4, Gauze: 2},
  {Desc_Filter_C: 2});
route('InsulatedStator', 'Insulated Stator', 'Fitting table', 'Hub7', 12,
  {Desc_SteelPipe_C: 5, Wire: 12, Felt: 4, Insulator: 1},
  {Desc_Stator_C: 2});

// The gantry itself costs two heavy frames. Once it is built, a cast bed
// trades half the steel pipe in network.cjs for local kiln throughput.
route('WeldedHeavyFrame', 'Welded Heavy Modular Frame', 'Gantry', 'Hub7', 36,
  {Desc_ModularFrame_C: 4, Desc_SteelPipe_C: 4, Desc_SteelPlateReinforced_C: 4, 'Pressure bed': 1},
  {Desc_ModularFrameHeavy_C: 1});

// A crate carries eight hoists, a skid four compressors. The receiving yard
// can feed them directly into batch production. No free packaging or duplicate
// machines are returned. Two paired drives share governors and stators.
route('CratedWinches', 'Powered Winch Batch', 'Fitting table', 'Study07', 60,
  {'Hoist crate': 1, Governor: 6, Desc_Motor_C: 8, Desc_Stator_C: 2},
  {'Powered winch': 8});
route('SkidTraction', 'Traction Unit Batch', 'Gantry', 'Study08', 60,
  {'Compressor skid': 1, 'Powered winch': 3, 'Cable hoist': 1, Desc_Motor_C: 1},
  {'Traction unit': 4});

// A full filler recovery mixer yields 30 mineral filler/min. Split its
// output across two presses or divert the balance to pressure plates.
route('FilledCanister', 'Composite Empty Canister', 'Wet assembly', 'Study05', 12,
  {'Mineral filler': 3, 'Card stock': 2, Desc_Plastic_C: 2, Water: 2},
  {Desc_FluidCanister_C: 6});

// Three destinations for one distillation column's 30 m³/min light oil.
// Dry cracking is the low-yield belt outlet. Blending also draws the combined
// residue of one plastic and one rubber refinery. A fuel refinery instead
// supplies 30 polymer resin/min (Recipe_LiquidFuel_C) to the resin line.
route('LightOilCoking', 'Light Oil Coking', 'Still', 'Hub8', 4,
  {'Light oil': 2},
  {Desc_PetroleumCoke_C: 3});
route('BlendedFuel', 'Blended Fuel', 'Mixer', 'Hub8', 6,
  {'Light oil': 3, Desc_HeavyOilResidue_C: 3, Water: 2},
  {Desc_LiquidFuel_C: 5});
route('ResinExtraction', 'Resin Extraction', 'Mixer', 'Hub8', 6,
  {Desc_PolymerResin_C: 3, 'Light oil': 1, Water: 2},
  {Resin: 2});
route('RubberCompounding', 'Compounded Rubber', 'Mixer', 'Hub8', 6,
  {Resin: 3, Desc_PolymerResin_C: 3, Water: 4},
  {Desc_Rubber_C: 3});

// Crystal processing comes with Bauxite Refinement. Leave radio controls,
// limiters and connectors until the player has supplied 32 vanilla radio
// units for Advanced Aluminum Production. This protects Control System
// Development (Schematic_7-5_C) even when the MAM tree has been skipped.
// One oscillator line serves two gantries making 2.5 radio units/min each.
route('SwitchLimiter', 'Switched AI Limiter', 'Clean bench', 'Hub9', 12,
  {'Switch block': 1, Desc_HighSpeedWire_C: 30, Desc_CircuitBoard_C: 1, Felt: 2},
  {Desc_CircuitBoardHighSpeed_C: 2});
route('RelayConnector', 'High-Speed Relay Connector', 'Clean bench', 'Hub9', 24,
  {'Trip relay': 2, Desc_HighSpeedWire_C: 80, Desc_CircuitBoard_C: 2, Cable: 12},
  {Desc_HighSpeedConnector_C: 2});
route('RegulatedCrystal', 'Regulated Crystal Oscillator', 'Clean bench', 'Hub8', 24,
  {Escapement: 1, Desc_QuartzCrystal_C: 12, Cable: 10, Insulator: 2},
  {Desc_CrystalOscillator_C: 1});
route('SurveyRadio', 'Calibrated Radio Control Unit', 'Gantry', 'Hub9', 48,
  {'Survey roll': 2, Desc_CrystalOscillator_C: 1, Desc_Computer_C: 2, Desc_AluminumCasing_C: 12},
  {Desc_ModularFrameLightweight_C: 2});
route('OpticalComputer', 'Optical Supercomputer', 'Clean bench', 'Hub9', 36,
  {'Sight pack': 1, Desc_Computer_C: 3, Desc_CircuitBoardHighSpeed_C: 2, Desc_HighSpeedConnector_C: 1},
  {Desc_ComputerSuper_C: 1});

// A single press cuts 15 heat sinks/min from heat exchangers. Two cooling
// presses use all 15, retaining nitrogen even in the jacketed design. The
// second cold head route lets a site with stock sinks run without a coolant
// pipeline. Turbo motors still need Leading-Edge Production at this point.
route('BrazedHeatSink', 'Brazed Heat Sink', 'Wet assembly', 'Hub9', 24,
  {'Heat stack': 1, Desc_AluminumPlate_C: 16, Desc_Silica_C: 10, Coolant: 4},
  {Desc_AluminumPlateReinforced_C: 6});
route('JacketCooling', 'Jacketed Cooling System', 'Wet assembly', 'Hub9', 24,
  {Jacket: 1, Desc_AluminumPlateReinforced_C: 3, Desc_Rubber_C: 4, Desc_NitrogenGas_C: 36},
  {Desc_CoolingSystem_C: 2});
route('NitrogenColdHead', 'Nitrogen Cold Head', 'Wet assembly', 'Hub9', 24,
  {Jacket: 1, 'Sight pack': 1, Desc_AluminumPlateReinforced_C: 3, Desc_NitrogenGas_C: 20},
  {'Cold head': 1});

// Inspection records let a receiving workshop certify a batch of three
// pressure circuits from two pump kits. Two inspection tables running the
// original test recipe provide the six records needed per minute.
route('TestedManifold', 'Pressure-Tested Manifold', 'Clean bench', 'Study11', 30,
  {'Test record': 3, 'Sump pack': 2, 'Bearing set': 3, Desc_CopperSheet_C: 6},
  {Manifold: 3});

// One bauxite washer feeds the following two lines simultaneously at 60
// alumina and 60 red sand/min. 90 scrap and 75 silica supply one stock
// Recipe_IngotAluminum_C foundry. The kiln gas can go back to carbonation.
// Acid washing competes for the same sand as the trim vane workshop.
route('SilicaRecovery', 'Silica from Red Sand', 'Wash deck', 'Hub10', 4,
  {'Red sand': 4, Desc_SulfuricAcid_C: 1},
  {Desc_Silica_C: 5});
route('CalcinedAluminum', 'Calcined Aluminum Scrap', 'Kiln', 'Hub10', 4,
  {Alumina: 4, Desc_PetroleumCoke_C: 3},
  {Desc_AluminumScrap_C: 6, 'Kiln gas': 1});
route('CooledBattery', 'Cooled Battery', 'Mixer', 'Hub10', 6,
  {Alumina: 2, Desc_AluminumCasing_C: 2, Desc_SulfuricAcid_C: 4, Coolant: 2},
  {Desc_Battery_C: 2, Water: 2});
route('RingFrame', 'Ring-Reinforced Fused Modular Frame', 'Wet assembly', 'Hub10', 40,
  {Desc_ModularFrameHeavy_C: 1, 'Slew ring': 1, Desc_AluminumCasing_C: 16, Desc_NitrogenGas_C: 25},
  {Desc_ModularFrameFused_C: 1});
route('PrintedServo', 'Printed Servo Board', 'Clean bench', 'Hub10', 12,
  {Wafer: 2, Potting: 1, Desc_CircuitBoard_C: 2, Desc_CircuitBoardHighSpeed_C: 1},
  {'Servo board': 2});
route('PrecisionDrive', 'Servo Turbo Motor', 'Gantry', 'Hub10', 36,
  {'Servo drive': 1, 'Cold head': 1, Desc_CoolingSystem_C: 1, Desc_Motor_C: 1},
  {Desc_MotorLightweight_C: 1});

module.exports = routes;
