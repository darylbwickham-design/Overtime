'use strict';
// Salts, printed circuits and Bayer liquor. All fluids are in cubic metres.
// The first boards must be possible with Tier 5 equipment. The solvent and
// liquor return lines only become available after those boards reach the HUB.
module.exports=function brine(data,bill,kit){
 const {part,add,edit,patch}=kit;
 const R='OilRefinery',A='AssemblerMk1',M='ManufacturerMk1',K='Kiln',X='Mixer';
 const W='Wash deck',S='Still',F='FoundryMk1';
 const oil='Hub6',shop='Hub7',al='Hub8',advanced='Hub9',finish='Hub10';
 for(const [id,title] of Object.entries({
  Brine:'Brine',Caustic:'Caustic Soda',Solvent:'Industrial Solvent',
  SpentSolvent:'Spent Solvent',Etchant:'Etching Solution',SpentEtchant:'Spent Etchant',
  DigestLiquor:'Digestion Liquor',SpentLiquor:'Spent Liquor'
 }))part(id,title,true);
 for(const [id,title] of Object.entries({
  Quicklime:'Quicklime',Bleach:'Bleaching Powder',Gypsum:'Gypsum',
  CopperFlake:'Copper Flakes',Laminate:'Copper Clad Laminate',
  EtchedPanel:'Etched Panel',MaskFilm:'Dry Film Resist',
  CleanWafer:'Polished Wafer',FilterMedia:'Filter Media'
 }))part(id,title,false);

 // One salt roaster supplies two leachers. The gypsum can go to the building
 // yard while the brine runs the cells. Limestone reserves also determine
 // how much spare chlorine the district can fix into bleaching powder.
 add('BrineLeach','Salt Leaching',R,oil,8,
  {MineralSalt:2,Water:8},{Gypsum:1,Brine:6});
 add('LimeBurn','Lime Burning',K,oil,4,
  {Limestone:2},{Quicklime:1,'Kiln gas':1});
 add('ChlorAlkali','Brine Electrolysis',R,oil,8,
  {Quicklime:1,Brine:6},{Bleach:2,Caustic:3});
 add('SetRetarder','Gypsum Cement',A,oil,8,
  {Clinker:2,Gypsum:1},{'@Cement':5});
 // Run just the electronics line or just the alkali line. Each unwanted
 // product has a consumer available before paper, aluminum or the Blender.
 add('BleachScrub','Chloride Recovery',K,oil,8,
  {Bleach:2,'@Sulfur':1,Water:4},{Gypsum:1,Brine:2});
 add('AlkaliConcrete','Alkali Cement',R,oil,8,
  {Limestone:6,Caustic:3},{'@Cement':4,Water:2});

 // The early 16 s line runs at 7.5 panels/min. Its metal residue feeds a
 // contact press. Later, dissolve the copper directly into a fresh bath,
 // or use a film mask to get three panels out of the same two laminates.
 add('LaminatePress','Copper Clad Laminate',A,oil,16,
  {'@CopperSheet':4,'@Plastic':4},{Laminate:2});
 add('FreshBath','Etching Solution',R,oil,16,
  {Bleach:1,Water:4},{Etchant:4});
 add('PanelEtching','Panel Etching',R,oil,16,
  {Laminate:2,Etchant:4},{EtchedPanel:2,SpentEtchant:4});
 add('StripCopper','Copper Precipitation',R,oil,16,
  {Quicklime:1,SpentEtchant:4},{CopperFlake:1,Brine:2});
 add('CopperPress','Pressed Contacts',A,oil,16,
  {CopperFlake:1,Tin:1},{Contact:4});
 add('CopperInk','Conductive Ink',M,shop,16,
  {CopperFlake:2,'Card stock':4,CarbonBlack:1,'@Plastic':2},{Laminate:2});
 add('BathReturn','Etchant Regeneration',R,shop,16,
  {Bleach:1,SpentEtchant:4},{CopperFlake:1,Etchant:4});
 add('FilmCoat','Dry Film Resist',X,shop,16,
  {'@Plastic':2,CarbonBlack:1,Solvent:2},{MaskFilm:4,SpentSolvent:1});
 add('FilmEtching','Masked Etching',X,shop,16,
  {Laminate:2,MaskFilm:1,Etchant:4},{EtchedPanel:3,SpentEtchant:4});
 patch('CircuitBoard',{'Switch block':1,EtchedPanel:1});

 // A plastic refinery gives 10 residue/min, enough for a solvent line at
 // half clock. One reclaim unit at 100% cuts the 30 m³/min solvent draw of
 // one polishing line to 5. Fuel or clinker can take the dirty solvent when
 // it is cheaper to distil from residue than to ship filters.
 add('SolventCut','Solvent Cracking',R,shop,12,
  {'@HeavyOilResidue':4},{'@PetroleumCoke':1,Solvent:3});
 add('FilterPaper','Ceramic Filter Media',A,shop,12,
  {CeramicBed:1,Felt:1},{FilterMedia:3});
 add('CarbonFilter','Carbon Filter Media',A,shop,12,
  {Gauze:2,CarbonBlack:1},{FilterMedia:2});
 edit('Wafer',{gate:shop,i:{Quartz:2,CarbonBlack:1},o:{Wafer:2},s:8});
 // Precision Assemblers themselves require computers. Use existing alloy
 // furnaces and oil refineries until the first computer is assembled.
 const furnace=data.buildings.find(b=>b.n==='Alloy pot');
 Object.assign(data.recipes.find(r=>r.id==='Wafer'),{machine:furnace.n,station:furnace.title,also:F});
 add('WaferPolish','Wafer Polishing',R,shop,12,
  {Wafer:3,Solvent:6},{CleanWafer:3,SpentSolvent:6});
 add('SolventReclaim','Solvent Reclamation',R,shop,12,
  {FilterMedia:1,SpentSolvent:6},{'@PetroleumCoke':1,Solvent:5});
 add('SolventKiln','Solvent Fired Clinker',K,shop,8,
  {Limestone:4,SpentSolvent:4},{Clinker:2,'Kiln gas':1});
 add('SolventStill','Waste Solvent Distillation',S,al,8,
  {SpentSolvent:4},{CarbonBlack:1,'@LiquidFuel':2});
 add('OilSolvent','Light Oil Fractionation',S,al,8,
  {'Light oil':4},{Resin:1,Solvent:3});
 patch('Computer',{'@CircuitBoard':3,Cable:6,CleanWafer:2,'Trip plate':2});
 edit('Servoboard',{i:{'@CircuitBoard':1,Contact:2,CleanWafer:1,Potting:1}});
 edit('PrintedServo',{i:{CleanWafer:2,Potting:1,'@CircuitBoard':2,'@CircuitBoardHighSpeed':1}});

 // One solution refinery at full speed pairs with one scrap refinery at
 // half speed. Run a fresh mixer at 100% to fill the pipes. Once the return
 // is live the regenerator supplies 90 of 120 m³/min, leaving 25% make-up.
 add('BayerCharge','Digestion Liquor',X,al,6,
  {Caustic:3,Water:9},{DigestLiquor:12});
 patch('AluminaSolution',{Bauxite:12,DigestLiquor:12},6,
  {'@AluminaSolution':12,'@Silica':5});
 patch('AluminumScrap',{Coal:2,'@AluminaSolution':4},1,
  {'@AluminumScrap':6,SpentLiquor:2});
 add('BayerReturn','Liquor Regeneration',X,al,4,
  {Quicklime:1,MineralSalt:1,SpentLiquor:4,Water:2},{Gypsum:1,DigestLiquor:6});
 add('BayerCement','Slag Cement',R,al,4,
  {Clinker:2,SpentLiquor:4},{'@Cement':4,Water:2});
 add('Desilicate','Sand Digestion',X,al,8,
  {'Red sand':4,SpentLiquor:4,Water:2},{'@Silica':3,Brine:2});
 add('BauxiteScrub','Filtered Bauxite',X,advanced,6,
  {Bauxite:10,FilterMedia:1,DigestLiquor:8,Water:4},{'Red sand':3,'@AluminaSolution':10});

 // Paper, sulfur chemistry and printed control circuits provide remote
 // markets for the secondary belts when aluminum runs independently.
 add('BleachedStock','Bleached Cardstock',X,shop,8,
  {'Mineral pulp':3,Bleach:1,Water:4},{'Card stock':4,Brine:1});
 add('SulfurScrub','Sulfur Scrubbing',X,advanced,8,
  {'@Sulfur':4,FilterMedia:1,'Kiln gas':2,Water:4},{Gypsum:1,'@SulfuricAcid':3});
 add('SpentWash','Countercurrent Washing',W,advanced,8,
  {'Red sand':4,SpentLiquor:2},{'@Silica':3,MineralSalt:1});
 add('FlexConnector','Flexible Connector','Clean bench',advanced,16,
  {MaskFilm:2,EtchedPanel:2,'@HighSpeedWire':28,Ribbon:4},{'@HighSpeedConnector':2});
 add('PhotoLimiter','Thin Film AI Limiter','Clean bench',advanced,16,
  {CleanWafer:2,MaskFilm:1,CopperFlake:2,'@HighSpeedWire':24},{'@CircuitBoardHighSpeed':2});
 add('PhotoServo','Photolithographic Servo Board','Wet assembly',finish,20,
  {EtchedPanel:2,CleanWafer:3,MaskFilm:2,Solvent:4},{'Servo board':3});
};
