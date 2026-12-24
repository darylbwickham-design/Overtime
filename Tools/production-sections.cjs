'use strict';
const assert=require('node:assert/strict');
// Explicit membership keeps new machines out of Manufacturers until deliberately assigned.
const sections=[
 ['Preparation','Ore Preparation','Breaker Shaker Washdeck DPOreCrusher DPOreSeparator DPOreWasher'],
 ['Smelting','Smelting','Hearth Alloypot Melttower DPSmeltingFurnace DPAlloyFurnace DPBlastFurnace DPMatteSmelter'],
 ['Casting','Converting and Casting','Castingwheel DPSteelConverter DPCopperConverter DPContinuousCaster'],
 ['Forming','Rolling and Forging','Rollstand Wetassembly DPRollingMill DPForgingHammer DPHydraulicPress DPWheelLathe'],
 ['MachineTools','Machining','Toolbench OilMill DPMachiningCenter'],
 ['Assembly','Assembly','Fittingtable Gantry DPMechanicalAssembler DPAssemblyGantry'],
 ['FieldTools','Workbenches and Field Equipment','DPFieldBench DPEquipmentBench DPWorkshopBench DPCalibrationBench DPFieldClinic'],
 ['Timber','Timber and Fibre','DPTimberSplitter DPPropagationNursery DPTimberYard DPFibreGrader DPPulpDigester DPPaperMill Cylindermill'],
 ['Minerals','Minerals and Cement','Kiln DPIndustrialMixer DPRotaryKiln DPLimeSlaker DPClinkerCooler DPCementMill DPSlagGranulator DPTunnelKiln'],
 ['Glass','Glassmaking','DPGlassFurnace DPFloatBath DPAnnealingLehr DPFibreBushing'],
 ['Water','Water Treatment','Settler DPSettlingTank DPFilterPress DPFeedHeater DPCoolingTower DPAirCondenser DPSurfaceCondenser'],
 ['Steam','Steam and Gases','Boiler DPBoilerHouse DPWaterTubeBoiler DPRecoveryBoiler DPAirCompressor DPPressureSwingSeparator DPGasScrubber'],
 ['Oil','Oil and Carbon','Preheater Fractionator DPFractionatingColumn DPCokeOvenBattery DPTarStill DPRubberCalender'],
 ['Chemical','Chemical Processing','Mixer Reactor Still Filler DPProcessReactor DPSolventStill DPAcidPlant DPFillingStation'],
 ['Electrical','Electrical Components','DPCoilWinder DPContactPress DPSwitchgearAssemblyBay'],
 ['Electronics','Electronics','Cleanbench DPPrecisionAssembler DPLaminatePress DPEtchingLine DPElectrolyticRecoveryCell'],
 ['Construction','Construction and Freight','DPPrecastBed DPErectionGantry DPPalletPress DPTransportWorkshop DPRailServiceDepot Ropeway'],
 ['Advanced','Advanced Physics','Accelerator Transmuter Imprinter'],
 ['Extraction','Extraction','MineHead'],
 ['Generation','Generation','RidgeRotor HighMast SteamTurbine']
].map(([key,name,list],j)=>({key,name,ids:list.split(' '),priority:10+j}));
module.exports=d=>{
 for(const s of sections)s.ids=s.ids.filter(k=>!d.removedPlants.includes(k));
 for(const b of d.buildings){
  const matches=sections.filter(s=>s.ids.includes(b.id));assert.equal(matches.length,1,b.id);
  b.section=matches[0].key;
 }
 assert.equal(sections.flatMap(s=>s.ids).length,d.buildings.length);
 d.sections=sections;
};
