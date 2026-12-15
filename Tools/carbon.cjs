'use strict';

// Carbon products are physical loads. A dry steelworks needs no oil or
// pipework. The same coal handling can feed a tar plant once oil unlocks.
module.exports=function carbon(data,bill,kit){
 const {part,add,edit,patch}=kit;
 for(const [id,title] of Object.entries({
  CokingCoal:'Sized Coal',CoalFines:'Coal Fines',Coke:'Foundry Coke',
  CoalTar:'Coal Tar',Creosote:'Creosote',Pitch:'Binder Pitch',CarbonBlack:'Carbon Black',
  CarbonBlock:'Carbon Block',GraphiteRod:'Graphite Electrode',CarbonBrush:'Carbon Brush',
  Refractory:'Firebrick',ActivatedCarbon:'Activated Carbon',Catalyst:'Cracking Catalyst',
  SpentCatalyst:'Spent Catalyst',SpentFilter:'Spent Carbon'
 }))part(id,title,id==='CoalTar'||id==='Creosote');

 const S='Shaker',H='Hearth',A='AssemblerMk1',F='FoundryMk1',W='Wash deck',K='Kiln',
  R='OilRefinery',B='Fitting table',M='Mixer',D='Still';

 // A normal miner supplies one screen. Its two belts run at 45 and 15/min.
 // The furnace gives 30 coke to one steel foundry. Fines can go straight
 // into a limestone foundry, returning 30 concrete/min from 60 limestone.
 add('ScreenCoal','Coal Screening',S,'Hub4',4,{Coal:4},{CokingCoal:3,CoalFines:1});
 add('BakeCoke','Foundry Coke',H,'Hub4',4,{CokingCoal:3},{Coke:2});
 add('FiredConcrete','Fired Concrete',F,'Hub4',4,{Limestone:4,CoalFines:1},{'@Cement':2});

 // The closed kiln replaces the dry furnace without changing steel output.
 // Its tar takes all 15 fines per minute at the refinery. A remote oilfield
 // can instead buy into the binder line using refinery waste alone.
 add('TarRecovery','Coke and Coal Tar',K,'Hub6',4,{CokingCoal:3},{Coke:2,CoalTar:1});
 add('SoftPitch','Coal Tar Distillation',R,'Hub6',4,{CoalFines:1,CoalTar:1},{Pitch:1,Creosote:1});
 add('PetroleumPitch','Petroleum Pitch',R,'Hub6',8,{'@PetroleumCoke':4,'@HeavyOilResidue':2},{Pitch:2,Creosote:1});
 add('Lampblack','Carbon Black',R,'Hub6',8,{Creosote:2},{CarbonBlack:2,'@LiquidFuel':1});
 add('PressFines','Coal Briquettes',A,'Hub6',20,{CoalFines:5,Pitch:1},{Coal:5});
 // This is a lossy fallback for an isolated screen. Each 4 fines returned
 // as 3 sized coal permanently consumes the fines and releases mineral salts.
 add('WashFines','Coal Flotation',W,'Hub6',16,{CoalFines:4,Water:8},{CokingCoal:3,MineralSalt:1});

 // Three blocks per graphite batch. One kiln receives 15 blocks/min, feeds
 // 15 electrodes/min and gives a third of a paper mill's gas requirement.
 add('PressCarbon','Carbon Block',A,'Hub6',12,{Coke:3,Pitch:1},{CarbonBlock:3});
 add('Graphitise','Graphite Electrode',K,'Hub6',12,{CarbonBlock:3},{GraphiteRod:3,'Kiln gas':1});
 add('BrushPair','Carbon Brush',B,'Hub6',8,{GraphiteRod:1,Wire:4,Spring:1},{CarbonBrush:2});
 add('LiningBrick','Firebrick',K,'Hub6',8,{Clinker:2,CoalFines:1},{Refractory:2,'Kiln gas':1});
 add('BauxiteBrick','High Alumina Firebrick',K,'Hub8',8,{'Red sand':4,Pitch:1},{Refractory:4,'Kiln gas':1});
 add('GraphiteLining','Carbon Lining',K,'Hub8',12,{Refractory:4,Coke:2},{'Pressure bed':1,'Kiln gas':1});

 // The first filter charge is fresh carbon. Carbon that has taken up oil
 // can be steamed back to service or sacrificed for two solid fractions.
 // A full fuel refinery releases 10 spent charges/min, matching one kiln.
 add('SteamCarbon','Activated Carbon',K,'Hub6',8,{Coke:2,Water:4},{ActivatedCarbon:2,'Kiln gas':1});
 add('CarbonPolish','Filtered Fuel',R,'Hub6',6,{ActivatedCarbon:1,'Crude oil':6},{SpentFilter:1,'@LiquidFuel':4});
 add('CleanTar','Filtered Creosote',R,'Hub6',6,{ActivatedCarbon:1,CoalTar:3},{SpentFilter:1,Creosote:2});
 add('SteamStrip','Carbon Regeneration',K,'Hub6',6,{SpentFilter:1,Water:2},{ActivatedCarbon:1,'Kiln gas':1});
 add('BreakCarbon','Carbon Reclamation',S,'Hub6',6,{SpentFilter:1},{CarbonBlack:1,CoalFines:1});

 // The ceramic carrier stays in circulation. One residue cracker or one tar
 // cracker feeds a single wash deck. The alternative acid strip diverts
 // recovered deposits to the mineral route in place of carbon black.
 add('PackCatalyst','Cracking Catalyst',B,'Hub7',12,{Refractory:1,ActivatedCarbon:1,Tin:1,Gauze:1},{Catalyst:1});
 add('CrackResidue','Catalytic Fuel',M,'Hub7',6,{Catalyst:1,'@HeavyOilResidue':3,Water:2},{SpentCatalyst:1,'@LiquidFuel':5});
 add('CrackTar','Catalytic Light Oil',R,'Hub8',6,{Catalyst:1,CoalTar:4},{SpentCatalyst:1,'Light oil':3});
 add('WashCatalyst','Catalyst Washing',W,'Hub7',6,{SpentCatalyst:1,Water:4},{Catalyst:1,CarbonBlack:1});
 add('StripCatalyst','Catalyst Leaching',W,'Hub8',6,{SpentCatalyst:1,'@SulfuricAcid':1},{Catalyst:1,MineralSalt:2});

 // Separate outlets for tar and powder when rubber, electronics, steel or
 // thermal demand outgrow one another. All rates are at nominal clock.
 add('TyreRubber','Reinforced Rubber',M,'Hub7',8,{CarbonBlack:2,Pitch:1,'Crude oil':4},{'@Rubber':4,'@HeavyOilResidue':1});
 add('CreosoteResin','Creosote Distillation',D,'Hub8',8,{Creosote:4},{Resin:2,'Light oil':1});
 add('CarbonCanister','Carbon Canister',A,'Hub7',8,{CarbonBlock:1,'@Plastic':1},{'@FluidCanister':3});
 add('ThermalFiller','Conductive Compound',M,'Hub10',12,{CarbonBlack:2,Resin:2,Creosote:2},{Potting:2,'Light oil':1});

 edit('PleatedFilter',{i:{'@Fabric':2,Felt:2,ActivatedCarbon:2,Gauze:2}});
 edit('Tripplate',{i:{Sheet:1,Spring:1,Rivets:4,CarbonBrush:1}});
 edit('Pressurebed',{i:{Refractory:4,Coke:2,Water:16}});
 edit('Heatstack',{i:{Coil:4,Ribbon:8,GraphiteRod:1}});
 edit('Potting',{i:{Resin:4,'Light oil':4,CarbonBlack:2}});
 patch('FilterGasMask',{'@Fabric':2,ActivatedCarbon:2,'Iron Plate':2});
 // The original battery bill is fractional per unit. Double the batch to
 // preserve both water return and throughput in integral cubic metres.
 patch('Battery',{'@SulfuricAcid':5,'@AluminaSolution':4,'@AluminumCasing':2,GraphiteRod:1},6,{'@Battery':2,Water:3});
 patch('Locomotive',{'@ModularFrame':5,Motor:4,'@SteelPipe':20,'@Rubber':20,CarbonBrush:10});
};
