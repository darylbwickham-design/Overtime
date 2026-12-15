'use strict';
const assert=require('node:assert/strict');
const parts=[
 ['Clay','Washed Clay'],['Greenware','Green Brick'],['Fireclay','Firebrick'],['Saggar','Firing Case'],
 ['HotCase','Sealed Pin Charge'],['SpentCase','Spent Firing Case'],['HardenedPin','Hardened Pin'],['LeafChain','Lifting Chain'],
 ['Zeolite','Ion Exchange Medium'],['WetZeolite','Exhausted Exchange Medium'],['SoftWater','Soft Water',true],['BitterWater','Reject Brine',true],
 ['SaltBlock','Salt Cake'],['Glaze','Glaze Slip',true],['Porcelain','Porcelain Shell'],['Bushing','Porcelain Feedthrough'],
 ['Foil','Copper Foil'],['Varnish','Insulating Varnish',true],['Dielectric','Dielectric Paper'],['WoundFoil','Wound Element'],
 ['Capacitor','Power Capacitor'],['Contactor','Line Contactor'],['Cubicle','Switchgear Cubicle'],['DrivePack','Variable Speed Drive'],
 ['Bellows','Metal Bellows'],['BackingPump','Vacuum Pump'],['Viewport','Optical Viewport'],['ColdTrap','Cold Trap'],
 ['VacuumBench','Vacuum Chamber'],['MirrorBlank','Mirror Blank'],['Mirror','First Surface Mirror'],['Spectrometer','Optical Spectrometer'],
 ['LoadedChamber','Loaded Vacuum Chamber'],['Getter','Getter Cartridge'],['SpentGetter','Empty Getter Rack'],['Crucible','Evaporation Crucible'],
 ['Charge','Evaporation Charge'],['Sample','Alloy Coupon'],['Assay','Spectrum Record'],['Standard','Calibration Standard']
];
module.exports=function integrate(data,mods){
 const {schematics,recipes,buildings,phases,items}=data;
 for(const [id,title,fluid=false] of parts){
  items.push({id,n:id,title,fluid,uses:[],makes:[],stockUses:[]});
  if(fluid)data.fluids.push(id)
 }
 const find=(a,id)=>{const x=a.find(v=>v.id===id);assert(x,id);return x};
 const step=id=>find(schematics,id), task=id=>find(recipes,id), unit=id=>find(buildings,id);
 function study(id,title,tree,x,y,parents,i,icon,text,core=true){
  schematics.push({n:title,title,id,t:0,tree,x,y,parent:parents.split(' '),i,icon,text,core,recipes:[],builds:[]});
 }
 function make(id,title,gate,at,s,i,o,motion){
  const b=unit(at);
  recipes.push({id,title,name:title,gate,machine:b.n,station:b.title,s,i,o});
  if(motion)data.motionAliases.push({id:'HWMake'+id,to:at,motion})
 }
 // The shared controls are also used by the early workshop and the boiler room.
 for(const id of ['Study01','Study02','Study04','Study10','Study11'])step(id).core=true;
 step('Study03').parent.push('Switchgear');
 step('Study05').parent=['Hub7','Exchange'];step('Study05').y=2;step('Study06').y=3;
 step('Study06').parent.push('Trap');
 step('Study07').parent.push('Chain');
 for(const id of ['Study07','Study08','Study09'])step(id).y++;
 step('Study08').parent.push('Traction');
 step('Study11').parent.push('Coating');
 step('Study12').parent.push('Emission');
 step('Cycle1').parent.push('Study01');
 step('Cycle2').parent.push('Study04');
 step('Cycle3').parent.push('Exchange');
 step('Cycle4').parent.push('Switchgear');
 // Each survey still has a local entry point. Patents license different alternative lines.
 for(const [idx,x,y,parents] of [[1,1,0,'Study10'],[2,3,0,'Study10'],[3,2,1,'Family1 Family2 Feedthrough'],[4,5,0,'Study07'],[5,5,1,'Family4 Pump'],[6,4,2,'Family5 Coating'],[7,3,1,'Family2 Winding']]){
  const r=step('Family'+idx);Object.assign(r,{x,y});r.parent.push(...parents.split(' '))
 }
 // Ceramic works. Two kilns at equal speed use one brick press. The fired case
 // splits in the separator and its return is available in the same discovery.
 study('Brick','Firebrick',6,3,0,'Hub4 Study04',{Limestone:48,'Sump pack':2,Coke:6},'Fireclay','Separate the clay fraction from wet limestone. Divert the excess meal to cement or precast work.');
 study('PackFire','Pack Hardening',6,2,1,'Brick Study01',{Fireclay:10,Spindle:12,CoalFines:16},'Saggar','Pack steel pins in carbon, fire the case and break the seal in an Ore Separator. Route spent cases back to the workshop.');
 study('Mortar','Kiln Repairs',6,4,1,'Brick',{Fireclay:8,FlyAsh:12},'Greenware','Fire in an ash bed or bind chipped brick into lining. Useful where boiler ash accumulates.',false);
 study('Reface','Case Rebuilding',6,3,2,'PackFire Mortar',{SpentCase:4,Greenware:12},'SpentCase','Rebuild cases in pairs from unfired stock. A second route empties the return belt into a cement line.',false);
 study('Glazing','Salt Glaze',6,1,2,'PackFire Exchange',{Clay:20,SaltBlock:8,CeramicBed:8},'Porcelain','Mill quartz into slip with recovered salt and softened water. Fire two porcelain shells at a time.');
 study('Feedthrough','Sealed Terminals',6,1,3,'Glazing Study02',{Porcelain:8,Contact:12,TapBox:4},'Bushing','A copper conductor passes through the shell. The same sealed terminal fits a switchboard or a vacuum chamber.');
 study('Porous','Porous Ceramics',6,2,4,'Feedthrough Cycle3',{Porcelain:6,FilterFrame:4,Fireclay:8},'CeramicBed','Make hard filter media at a ceramic works. Spent exchange medium supplies the pore former.',false);
 const f='Fittingtable',k='Kiln',w='Washdeck',m='Mixer',c='Cleanbench',g='Gantry',r='Reactor',a='Wetassembly';
 make('Elutriate','Clay Separation','Brick',w,6,{Limestone:6,Water:8},{Clay:4,LimeMeal:2},'WashFines');
 make('PressBrick','Brick Moulding','Brick',f,6,{Clay:4,LimeMeal:1},{Greenware:4},'Tripplate');
 make('FireBrick','Brick Firing','Brick',k,6,{Greenware:2,Coke:1},{Fireclay:2},'LiningBrick');
 make('BuildCase','Firing Case','PackFire',f,6,{Fireclay:4,CoalFines:2},{Saggar:2},'Foldedcasing');
 make('SealCase','Carburising','PackFire',k,12,{Saggar:1,Spindle:2,Steam:2},{HotCase:1,Condensate:2},'Pressurebed');
 make('ShakeOut','Case Knockout','PackFire','Shaker',6,{HotCase:1},{HardenedPin:6,SpentCase:1},'CastRace');
 make('Reline','Case Relining','PackFire',f,6,{SpentCase:1,Clay:1,CoalFines:1},{Saggar:1},'Foldedcasing');
 make('AshBrick','Ash Brick','Mortar',k,9,{Greenware:3,FlyAsh:2},{Fireclay:4},'LiningBrick');
 make('Patch','Refractory Patch','Mortar',f,8,{Fireclay:2,AshBinder:2},{Refractory:3},'Tripplate');
 make('RefacePair','Case Rebuilding','Reface',f,8,{SpentCase:2,Greenware:1,CoalFines:1},{Saggar:2},'Foldedcasing');
 make('Grog','Crushed Firebrick Concrete','Reface',f,4,{SpentCase:1,LimeMeal:2},{Desc_Cement_C:4},'Tripplate');
 make('GlazeMill','Glaze Milling','Glazing',m,8,{Desc_Silica_C:3,SaltBlock:1,SoftWater:8},{Glaze:8},'Coolant');
 make('PorcelainFire','Porcelain Firing','Glazing',k,8,{Clay:4,Desc_Silica_C:2,Glaze:4},{Porcelain:2},'Insulator');
 make('Insert','Porcelain Feedthrough','Feedthrough',f,8,{Porcelain:2,CuRod:1,Contact:1},{Bushing:2},'Glazedswitch');
 make('BedFire','Porous Filter Bed','Porous',k,8,{Clay:4,WetZeolite:1},{CeramicBed:6},'Permeable');
 make('PorousFilter','Ceramic Filter','Porous',f,6,{Fireclay:1,CeramicBed:2,Gauze:1},{FilterMedia:5},'PleatedFilter');

 study('Chain','Chain Drives',2,2,0,'Hub4 PackFire',{HardenedPin:18,StripCoil:8,Sheave:2},'LeafChain','Pin paired links together. Use lifting chains for grid assembly and traction equipment.');
 study('Rigging','Lifting Frames',2,2,2,'Study07',{LeafChain:12,'Hoist crate':1},'HaulSkip','Assemble chain hoists or assemble skips without a separate sheave line.',false);
 study('HoistTest','Load Testing',3,2,1,'Study10 Chain',{LeafChain:4,Gauge:4},'HardenedPin','Measure the pins under load. The test consumes the pins and saves a check valve per record.',false);
 study('Failure','Condition Monitoring',0,2,2,'Study02 HoistTest',{'Test record':10,Governor:4},'Governor','Build a governor and a service kit around a common stock of hardened pins.',false);
 make('PinLinks','Lifting Chain','Chain',f,6,{StripCoil:1,HardenedPin:3,Rivets:4},{LeafChain:2},'Cablehoist');
 make('ChainSkip','Chain Sling Skip','Rigging',f,12,{LeafChain:2,Sheet:4,Girder:1},{HaulSkip:2},'Trestle');
 make('ChainWinch','Chain Hoist','Rigging',f,12,{LeafChain:3,Desc_Motor_C:1,Gear:3},{'Powered winch':2},'Poweredwinch');
 make('PinTest','Proof Load Test','HoistTest',f,8,{HardenedPin:2,Gauge:1},{'Test record':2},'Inspectgauge');
 make('PinGovernor','Pinned Governor','Failure',f,8,{HardenedPin:2,Flywheel:1,Spring:2},{Governor:2},'Governor');
 make('PinKit','Pin Service Kit','Failure',f,6,{HardenedPin:2,LeafChain:1,PackingRing:2},{ServiceKit:3},'Maintenance');

 // Two reactors operate in lockstep. Dissolving the recovered salt returns
 // four of the six brine units. Fresh feed has to replace the other two.
 study('Exchange','Ion Exchange',1,2,1,'Hub6 Study04',{FlyAsh:30,MineralSalt:20,Quicklime:10},'Zeolite','Soften water for glaze and paper. Regenerate exhausted beds with brine. Evaporation leaves a salt cake for the ceramic works.');
 study('PolishWater','Brine Recovery',1,2,2,'Exchange',{WetZeolite:4,SaltBlock:12},'SaltBlock','Dissolve salt cake to reduce the fresh brine requirement. Leave enough for porcelain.',false);
 study('TailWater','Tailings Recovery',1,2,3,'Hub8 PolishWater Study05',{Gypsum:24,'Mineral filler':8},'WetZeolite','Divert water treatment waste into chemical production or use it to recover clay from bauxite residue.',false);
 make('GrowBed','Zeolite Synthesis','Exchange',r,12,{FlyAsh:4,Desc_Silica_C:2,Caustic:3},{Zeolite:2,Water:2});
 make('Soften','Water Softening','Exchange',r,8,{Zeolite:1,Water:16},{WetZeolite:1,SoftWater:16});
 make('RechargeBed','Bed Regeneration','Exchange',r,8,{WetZeolite:1,Brine:6},{Zeolite:1,BitterWater:6});
 make('Crystallise','Salt Crystallisation','Exchange','Still',8,{BitterWater:6},{SaltBlock:2,Water:4});
 make('SaltReturn','Salt Dissolution','PolishWater',m,8,{SaltBlock:2,Water:4},{Brine:4},'SaltAcid');
 make('Ashless','Mineral Zeolite','PolishWater',r,12,{Clay:4,Desc_Silica_C:3,Caustic:4},{Zeolite:2,Water:2});
 make('ClayReturn','Red Clay Recovery','TailWater',w,8,{'Red sand':6,BitterWater:3},{Clay:5,MineralSalt:1},'SilicaRecovery');
 make('GypsumReturn','Gypsum Recovery','TailWater',r,8,{WetZeolite:2,Quicklime:2,Desc_SulfuricAcid_C:4},{Gypsum:6,Water:4});

 study('ThinStrip','Foil Rolling',7,3,0,'Hub6 Study10',{Desc_CopperSheet_C:24,Gauge:6},'Foil','Roll thin copper for wound elements. Recover etching flakes as foil at the alloy furnace.');
 study('Lacquer','Electrical Insulation',7,2,1,'Hub7 ThinStrip Exchange',{'Card stock':20,Bleach:8,Foil:8},'Dielectric','Dissolve pitch in solvent. Saturate mineral paper in varnish with softened rinse water.');
 study('ArcBreak','Arc Control',7,4,1,'ThinStrip Feedthrough',{Bushing:6,Coil:12,Contact:16},'Contactor','Combine a spring return and a coil with sealed contacts. Switchboards use two contactors.');
 study('Sequencing','Switch Interlocks',7,4,2,'ArcBreak Hub7',{Contactor:4,Governor:4},'Trip relay','Wire a contactor to an etched control panel for a compact trip relay.');
 make('Interlocked','Interlocked Trip Relay','Sequencing',c,10,{Contactor:1,EtchedPanel:2,Spring:2},{'Trip relay':3},'RelayConnector');
 study('Winding','Capacitor Winding',7,2,2,'Lacquer Feedthrough',{Dielectric:12,Foil:24,Contact:8},'WoundFoil','Wind the paper between copper strips. Terminate the roll and seal it in a casing.');
 study('Switchgear','Switchgear',7,3,3,'Winding Sequencing',{Contactor:4,Capacitor:4,TapBox:6},'Cubicle','Build switchgear for freight terminals and high-power plant. Keep some capacitors on a separate belt for drives.');
 study('Traction','Variable Speed Drives',7,3,4,'Switchgear Chain',{Inverter:3,Cubicle:2,LeafChain:4},'DrivePack','Pair a control cabinet with an inverter. Send complete drives to the gantry for traction units.');
 study('OilFilm','Film Capacitors',7,1,3,'Winding Family7',{MaskFilm:8,WoundFoil:4},'Capacitor','Wind polymer film instead of mineral paper. Impregnate the winding with insulating varnish on a wet assembly line.',false);
 study('Busbars','Busbar Assembly',7,4,4,'Switchgear Cycle3',{CopperFlake:10,Contactor:4},'TapBox','Plate a branch of the distribution grid with copper reclaimed from etching. Save wire at the junction box line.',false);
 make('RollFoil','Copper Foil','ThinStrip','Rollstand',6,{Desc_CopperSheet_C:2},{Foil:8},'Ribbon');
 make('CastFoil','Reclaimed Foil','ThinStrip','Alloypot',8,{CopperFlake:3,CuRod:1},{Foil:8},'Platedcontacts');
 make('MakeVarnish','Electrical Varnish','Lacquer',r,8,{Pitch:2,Solvent:4},{Varnish:6});
 make('CoatStock','Dielectric Paper','Lacquer','Cylindermill',6,{'Card stock':3,Varnish:3,SoftWater:4},{Dielectric:6},'ImpregnatedFelt');
 make('ArcSwitch','Line Contactor','ArcBreak',f,8,{Bushing:1,Contact:2,Spring:2,Coil:1},{Contactor:1},'Triprelay');
 make('SpiralWind','Capacitor Winding','Winding',f,6,{Foil:4,Dielectric:3},{WoundFoil:2},'WindRotor');
 make('CloseCan','Power Capacitor','Winding',c,6,{WoundFoil:2,Casing:2,Bushing:2},{Capacitor:2},'RelayConnector');
 make('BreakerPanel','Switchgear Cubicle','Switchgear',g,12,{Contactor:2,Capacitor:2,TapBox:1,Channel:4},{Cubicle:1},'SurveyRadio');
 make('SpeedDrive','Variable Speed Drive','Traction',c,12,{Cubicle:1,Inverter:1,Capacitor:2,'Trip relay':1},{DrivePack:1},'Servodrive');
 make('FilmWind','Film Winding','OilFilm',f,8,{MaskFilm:1,Foil:6},{WoundFoil:4},'WindRotor');
 make('WetCan','Impregnated Capacitor','OilFilm',a,9,{WoundFoil:3,Casing:3,Bushing:2,Varnish:2},{Capacitor:3},'CompactInverter');
 make('BusTap','Plated Junction Box','Busbars',f,8,{CopperFlake:2,StripCoil:1,Bushing:1},{TapBox:4},'Switchblock');
 make('BusSwitch','Busbar Switchgear','Busbars',g,16,{Contactor:3,Capacitor:4,CuRod:6,Girder:2},{Cubicle:2},'SurveyRadio');
 
 study('FormSeal','Flexible Seals',8,3,0,'Hub8 Traction',{Desc_AluminumCasing_C:16,Seal:8,DrivePack:1},'Bellows','Form a corrugated coupling so a pump can run without shaking the chamber.');
 study('Pump','Vacuum Pumps',8,2,1,'FormSeal Chain',{Bellows:6,HardenedPin:12,DriveShaft:4},'BackingPump','Pair a compression stage with its drive and a flexible inlet. Share pump production with the orbital order.');
 study('Window','Optical Seals',8,4,1,'FormSeal Feedthrough',{Bushing:4,OpticalFlat:6,Seal:8},'Viewport','Seal a polished optical flat against the metal bellows. Reserve viewports for the coating chamber.');
 study('Trap','Cold Traps',8,2,2,'Hub9 Pump',{BackingPump:2,'Cold head':2,Jacket:6},'ColdTrap','Condense vapour before it reaches the pump. Feed the trap with coolant from the jacket line.');
 study('OpticalTools','Mirror Blanks',8,4,2,'Window',{Viewport:2,Interferometer:1,OpticalFlat:8},'MirrorBlank','Bond a polished flat to a stiff aluminium carrier. The chamber puts the reflective film on the front face.');
 study('Coating','Vacuum Deposition',8,3,3,'Trap OpticalTools Evaporation',{MirrorBlank:4,ColdTrap:2,Viewport:2},'VacuumBench','Evacuate the chamber and deposit aluminium onto blanks. Clean and return the chamber after each batch.');
 study('Emission','Emission Spectroscopy',8,3,4,'Hub10 Sampling',{Mirror:6,Prism:3,'Test record':8},'Spectrometer','Align a prism with two front-surface mirrors. The last orbital shipment needs instruments for material analysis.');
 study('OpticalSort','Optical Inspection',8,4,5,'Emission Study12',{Spectrometer:2,'Test record':6},'Mirror','Adapt finished optics to guidance systems or reject flaws on a second pass through the clean room.',false);
 make('Hydroform','Metal Bellows','FormSeal',a,8,{Desc_AluminumCasing_C:2,Tube:2,Water:4},{Bellows:2},'JacketCooling');
 make('VacPump','Vacuum Pump','Pump',g,16,{Bellows:2,DrivePack:1,Compressor:1,HardenedPin:4},{BackingPump:1},'Compressor');
 make('SealGlass','Optical Viewport','Window',c,10,{OpticalFlat:1,Bellows:1,Seal:2},{Viewport:1},'Sightpack');
 make('TrapVapour','Cold Trap','Trap',a,12,{'Cold head':1,Bellows:2,Jacket:1,Coolant:6},{ColdTrap:1},'Coldhead');
 make('MountBlank','Mirror Blank','OpticalTools',c,10,{OpticalFlat:2,Desc_AluminumCasing_C:2,Seal:1},{MirrorBlank:2},'OpticalGauge');
 make('Chamber','Vacuum Chamber','Coating',g,24,{BackingPump:1,ColdTrap:1,Viewport:2,Bushing:4},{VacuumBench:1},'Linecondenser');
 // A chamber makes a closed circuit. The loading bench receives it from the
 // separator and is also its only entry point. A fresh chamber primes the loop.
 make('ChargeChamber','Mirror Deposition','Coating',g,24,{VacuumBench:1,MirrorBlank:6,Charge:1,Getter:1},{LoadedChamber:1},'Linecondenser');
 make('ReleaseMirrors','Chamber Unloading','Coating','Shaker',12,{LoadedChamber:1},{Mirror:6,VacuumBench:1},'GlassPreform');
 make('Spectrum','Optical Spectrometer','Emission',c,18,{Mirror:2,Prism:1,Interferometer:1,'Servo board':1},{Spectrometer:1},'OpticalGauge');
 make('MirrorDrive','Optical Servo','OpticalSort',c,12,{Mirror:1,'Servo board':2,Desc_Motor_C:2,Bushing:2},{'Servo drive':2},'Servodrive');
 make('SpectralTest','Optical Batch Test','OpticalSort',c,12,{Mirror:1,Gauge:6,EtchedPanel:2},{'Test record':12},'Parallelinspection');

 study('Evaporation','Thin Film Sources',6,1,4,'Feedthrough Window',{Fireclay:10,GraphiteRod:8,Viewport:2},'Crucible','Line a ceramic dish with graphite. Fill the dish with aluminium and prepare a fresh getter for each vacuum cycle.');
 study('GetterReturn','Getter Recycling',5,6,1,'Hub9 Cycle4 Evaporation',{Getter:4,Crucible:4},'Getter','Strip the spent filters from oil refining. Clean their housings and repack them as getter cartridges for the coating line.',false);
 study('Sampling','Alloy Sampling',3,4,2,'Study11',{Interferometer:2,Mirror:4,BearingSteel:8},'Sample','Section bearing steel and establish an optical reference for the first spectrometer.');
 study('Certification','Certified Alloys',3,4,3,'Sampling Emission',{Assay:6,Standard:1},'Assay','Process a different steel lot with a certified sample, or trade a stack of spectrum records for calibrated components.',false);
 make('FireCup','Evaporation Crucible','Evaporation',k,10,{Fireclay:2,GraphiteRod:1},{Crucible:3},'Sintered');
 make('Source','Evaporation Charge','Evaporation',f,6,{Crucible:1,Desc_AluminumIngot_C:2},{Charge:1},'PackCatalyst');
 make('GetterStack','Getter Cartridge','Evaporation',f,12,{ActivatedCarbon:2,StripCoil:1,Gauze:2},{Getter:3},'PleatedFilter');
 make('GetterCharge','Nitrogen Purged Charge','GetterReturn',a,10,{Crucible:3,Desc_AluminumIngot_C:4,Getter:1,Desc_NitrogenGas_C:4},{Charge:3},'RingFrame');
 make('ReturnGetter','Strip Spent Filters','GetterReturn','Shaker',8,{SpentFilter:2},{SpentGetter:1,CarbonBlack:1},'StripFilter');
 make('CleanGetter','Getter Reconditioning','GetterReturn',r,8,{SpentGetter:1,ActivatedCarbon:1,Solvent:2},{Getter:1,SpentSolvent:2});
 make('SliceTest','Alloy Coupon','Sampling','Toolbench',6,{BearingSteel:1},{Sample:4},'Spindle');
 make('OptRef','Calibration Standard','Sampling',c,12,{Sample:2,Mirror:1,'Test record':2},{Standard:2},'OpticalGauge');
 make('Measure','Emission Spectrum','Emission',c,20,{Sample:6,Standard:1,Spectrometer:1,'Survey roll':1},{Assay:12},'Parallelinspection');
 make('CertifiedSteel','Certified Bearing Steel','Certification','Alloypot',10,{StripCoil:4,Standard:1},{BearingSteel:6},'Steel');
 make('Grade','Calibrated Pins','Certification',f,8,{Assay:1,DriveShaft:1,GrindingWheel:1},{HardenedPin:12},'Journal');
 make('Acceptance','Accepted Batch','Certification',c,8,{Assay:4,Gauge:2},{'Test record':16},'Parallelinspection');

 study('DiamondTools','Diamond Tooling',5,1,1,'Hub10 Cycle1 Cycle2',{WornDie:8,Desc_Diamond_C:2},'Die','Dress an entire rack of worn dies with a single diamond. Divert the remaining concrete to construction.',false);
 task('DiamondDress').gate='DiamondTools';
 task('Tractionunit').gate='Traction';
 task('Cloudengine').gate='Emission';
 task('HangSkip').gate='Chain';
 // Installation choices are revisited in later tiers, rather than merely paying
 // for research. The first boiler and the first diagnostic tools stay independent.
 Object.assign(phases[1].i,{LeafChain:40});
 Object.assign(phases[2].i,{Cubicle:20});
 Object.assign(phases[3].i,{BackingPump:8,Viewport:24});
 Object.assign(phases[4].i,{Spectrometer:12,Assay:60});
 Object.assign(mods.get('Schematic_5-1_C').i,{LeafChain:16});
 Object.assign(mods.get('Schematic_7-1_C').i,{DrivePack:8});
 Object.assign(mods.get('Schematic_9-1_C').i,{Mirror:12});
 delete task('Tractionunit').i.Inverter;task('Tractionunit').i.DrivePack=1;
 task('Cloudengine').i.Spectrometer=1;
 task('Spectrum').i.Standard=1;delete task('Spectrum').i.Interferometer;
 task('HangSkip').i.LeafChain=2;delete task('HangSkip').i.Rivets;
 unit('Preheater').i.Fireclay=8;
 unit('HighMast').i.Cubicle=2;
 unit('Accelerator').i.DrivePack=4;
 unit('Transmuter').i.VacuumBench=1;
 unit('Imprinter').i.Mirror=4;
 // A manufacturer amplifies every outlet, including reusable containers and
 // catalysts. Protect the whole machine when it supports those operations.
 const single='Fittingtable Gantry Shaker Reactor Filler Washdeck Wetassembly Still Mixer OilMill MineHead Boiler SteamTurbine Ropeway Kiln'.split(' ');
 for(const id of single){
  const b=unit(id);b.singleYield=true;
  if(!['SteamTurbine','Ropeway'].includes(id))b.desc+=' Output amplification disabled to preserve return quantities.';
 }
 // A player can read requirements in the MAM even when its roads end at
 // the edge of a different tree. In-tree connectors are drawn by the engine.
 for(const s of schematics.filter(s=>!s.t)){
  const peers=s.parent.map(step).filter(p=>!p.t&&p.tree!==s.tree);
  s.text=(s.core?'Project research. ':'')+s.text+(peers.length?' Also requires '+peers.map(p=>p.title).join(' and ')+'.':'');
 }
 for(const a of [schematics,items,recipes])assert.equal(new Set(a.map(v=>v.id.toLowerCase())).size,a.length);
};
