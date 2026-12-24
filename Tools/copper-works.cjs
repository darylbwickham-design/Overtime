'use strict';
// Overtime adaptation of Industry Plan M_C04–M_C10, M_T07, A_contact, A_wound_coil.
// Unit counts are production lots. Gas volumes are game pipe units.
module.exports=d=>{
 const assert=require('node:assert/strict');
 for(const [id,[title]] of Object.entries(require('./copper-goods.cjs'))){
  const fluid=id==='SmelterGas';
  d.items.push({id,n:id,title,fluid,uses:[],makes:[],stockUses:[]});
  if(fluid)d.fluids.push(id);
 }
 function study(id,title,parent,i,icon,text){
  d.schematics.push({id,title,n:title,t:0,tree:1,parent,i,icon,text,core:false,recipes:[],builds:[]});
 }
 study('GasWorks','Smelter Gas Recovery',['Study05'],{CopperMatte:12,Quicklime:8,CuTube:12},'SmelterGas','Collect sulphur dioxide from matte conversion. Scrub it with chalk for gypsum or recover the sulphur as process acid.');
 study('Tankhouse','Copper Electrorefining',['GasWorks','Hub8','ThinStrip'],{Copper:20,CuMesh:6,Desc_SulfuricAcid_C:4},'CuCathode','Cast anodes, run the refining bath and strip the cathodes. The residue carries traces of precious metals. Also requires Foil Rolling.');
 const job=(id,title,plant,gate,s,i,o,motion)=>{
  const b=d.buildings.find(x=>x.id===plant),g=d.schematics.find(x=>x.id===gate);
  assert(b&&g&&!d.recipes.some(x=>x.id===id),id);
  d.recipes.push({id,name:title,title,machine:b.n,station:b.title,gate,s,i,o,hand:false});
  g.recipes.push(id);
  if(motion)d.motionAliases.push({id:'HWMake'+id,to:plant,motion});
 };
 const change=(id,title,i,o)=>{
  const r=d.recipes.find(x=>x.id===id);assert(r,id);
  Object.assign(r,{name:title,title,i});if(o)r.o=o;
 };
 // Basic shop. Winding starts with wire, not cast metal. Tin stays out of the pure copper scrap loop.
 change('Coil','Wound Copper Coil',{Wire:8});
 job('CopperTubeDraw','Copper Tube Drawing','Rollstand','Hub4',6,{Copper:3},{CuTube:3},'Tube');
 job('WeaveCopper','Copper Screen Weaving','Rollstand','Hub4',6,{Wire:6},{CuMesh:2},'Gauze');
 job('SolderCast','Tin-Copper Solder','Alloypot','Hub4',12,{Tin:4,CuRod:1},{SolderWire:6},'Bronze');
 job('StampContacts','Stamped Contacts','Shaker','Hub4',15,{Ribbon:6},{Contact:10,CuTrim:1},'Pierce');
 job('ReturnTrim','Clean Copper Remelt','Hearth','Hub4',20,{CuTrim:4},{Copper:3},'Copper');
 job('ScrapSolder','Solder from Clean Trimmings','Alloypot','Hub4',15,{Tin:5,CuTrim:1},{SolderWire:7},'Bronze');
 job('SolderLeads','Soldered Leads','Fittingtable','Hub4',6,{Cable:3,SolderWire:1},{Lead:8},'CableReel');
 job('ShieldLoom','Shielded Wiring Loom','Fittingtable','Hub4',12,{Lead:5,CuMesh:1},{Loom:2},'WindCore');
 job('CoiledJacket','Coiled Cooling Jacket','Fittingtable','Hub8',12,{CuTube:3,Sheet:1,CuMesh:1,Casing:1},{Jacket:1},'Jacket');
 change('Heatstack','Finned Heat Exchanger',{CuTube:4,Ribbon:8,'Desc_AluminumPlate_C':2});
 job('SolderBoard','Soldered Control Board','Cleanbench','Hub7',12,{EtchedPanel:1,SolderWire:1,Contact:2},{Desc_CircuitBoard_C:2},'Servoboard');
 // Same 60 ore/min district as the Hub 4 converter. Advanced tapping adds gas and slag handling.
 job('BlowMatte','Air-Blown Matte Conversion','Kiln','GasWorks',8,{CopperMatte:6,Flux:1},{ConverterTap:1,SmelterGas:4},'Clinker');
 job('BreakTap','Converter Slag Separation','Shaker','GasWorks',8,{ConverterTap:1},{Copper:12,CuSlag:2},'HotRoll');
 job('SlagGrit','Slag-Bonded Grinding Wheel','Wetassembly','GasWorks',8,{CuSlag:2,Desc_Cement_C:1},{GrindingWheel:1},'Channelbed');
 job('SlagConcrete','Slag Aggregate Panel','Wetassembly','GasWorks',8,{CuSlag:2,Desc_Cement_C:1,Gauze:1,Water:2},{DeckPanel:1},'Channelbed');
 job('ScrubOffgas','Wet Chalk Scrubbing','Mixer','GasWorks',8,{LimeMeal:2,SmelterGas:4,Water:4},{Gypsum:2},'Fillerrecovery');
 job('OffgasAcid','Contact Process Acid','Reactor','GasWorks',8,{SmelterGas:4,Water:4},{Desc_SulfuricAcid_C:4});
 // Acid is electrolyte makeup. A single rack carries the cathodes and solids to the separator.
 job('AnodeCast','Fire Refining and Anode Casting','Alloypot','Tankhouse',8,{Copper:6,Coke:1},{CuAnode:3},'Bronze');
 job('CathodePlate','Copper Electrorefining','Reactor','Tankhouse',8,{CuAnode:3,Desc_SulfuricAcid_C:1},{CuHarvest:1});
 job('StripRack','Cathode Stripping','Shaker','Tankhouse',8,{CuHarvest:1},{CuCathode:5,CuResidue:1},'StripFilter');
 job('AnodeRecovery','Anode Slime Washing','Washdeck','Tankhouse',16,{CuResidue:4,Water:4},{CopperFlake:1,Desc_OreGold_C:1},'SaltLeach');
 job('CathodeRod','High-Conductivity Rod','Rollstand','Tankhouse',8,{CuCathode:5},{CuRod:8},'Ribbon');
 job('CathodeFoil','Cathode Foil Rolling','Rollstand','Tankhouse',8,{CuCathode:5},{Foil:16},'Ribbon');
 // Remove the ore-washing shortcut to finished metal. Cake is a concentrate for the smelter.
 // The washer separates the soluble stream. Only the kiln makes matte.
 change('WetCopper','Copper Ore Washing',{'Copper ore':8,Water:12},{CopperSludge:4,MineralSalt:2});
 change('SaltLeach','Concentrate Smelting',{FilterCake:4,Flux:1},{CopperMatte:7});
 const cake=d.recipes.find(x=>x.id==='SaltLeach');
 Object.assign(cake,{machine:'Kiln',station:'Rotary Kiln'});
 d.motionAliases.push({id:'HWMakeSaltLeach',to:'Kiln',motion:'Clinker'});
 change('Alumina','Caustic Alumina Recovery',{Bauxite:8,DigestLiquor:8});
 change('Aluminium','Aluminium-Copper Alloy',{Desc_AluminumIngot_C:19,CuRod:1},{Aluminium:20});
 d.recipes.find(x=>x.id==='Aluminium').s=20;
 change('CalcinedAluminum','High-Alumina Firebrick',{Alumina:4,Clay:2},{Refractory:4});
 change('Trimvane','Riveted Trim Vane',{Aluminium:20,Rivets:16,Spindle:1});
 change('Steelspar','Alternate: Steel-Spar Trim Vane',{Aluminium:10,Steel:10,Rivets:8,Spindle:1});
 change('TinSolder','Tinned Contacts',{Tin:1,Wire:6});
 change('Gravitysplit','Siderite and Cassiterite Separation',{Crush:4});

 change('SaltAcid','Sulphur-Derived Acid',{Desc_Sulfur_C:2,Water:8});
};


