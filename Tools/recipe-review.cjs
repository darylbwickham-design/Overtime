'use strict';
// Preserve class IDs in existing saves. Change the actual recipe, not its display label alone.
module.exports=function revise(d){
 const assert=require('node:assert/strict');
 const recipe=id=>{const r=d.recipes.find(r=>r.id===id);assert(r,id);return r};
 function edit(id,title,i,o,plant,motion){
  const r=recipe(id);
  Object.assign(r,{title,name:title,i});if(o)r.o=o;
  if(plant){
   const b=d.buildings.find(x=>x.id===plant);
   r.machine=b.n;r.station=b.title;
   d.motionAliases=d.motionAliases.filter(x=>x.id!=='HWMake'+id);
   d.motionAliases.push({id:'HWMake'+id,to:plant,motion});
  }
 }
 // One separator batch makes the strips plus the four rivets for a single plate.
 edit('StackedPlate','Strip-Reinforced Plate',{'Iron Plate':2,Strap:2,Rivets:4},{Desc_IronPlateReinforced_C:1});
 recipe('StackedPlate').s=12;
 edit('BlankRod','Punching Remelt',{SlugBlank:4},{Iron:1},'Hearth','Directiron');
 edit('BeltBush','Gusseted Support',{Channel:2,'Iron Plate':4,Rivets:4});
 edit('Shim','Flat Strip Spring',{Strap:2});
 edit('Leantin','Tin from Heavy Sand',{BlackSand:4});
 edit('GauzeSieve','Cassiterite Screening',{Cassiterite:4},{'Tin fines':4,Grit:1});
 edit('CleanCopper','Copper Matte Converting',{CopperMatte:6,Flux:1},{Copper:10},'Alloypot','Bronze');
 edit('PressFines','Coal Briquettes',{CoalFines:5,Pitch:1},{Desc_CompactedCoal_C:3});
 edit('Gastopup','Coal-Fired Lime',{Marl:2,Shale:1},{Quicklime:1,'Kiln gas':2});
 edit('Fillerrecovery','Precipitated Mineral Filler',{Quicklime:1,'Kiln gas':1,Water:2});
 edit('CarbonatedConcrete','Carbonated Concrete',{LimeMeal:3,Quicklime:1,'Kiln gas':1});
 edit('Mistcollection','Atmospheric Water',{FilterMedia:1,Coolant:1});
 edit('Ceramicbearing','Alternate: Ceramic Bearing',{Porcelain:1,Ribbon:1});
 edit('RegulatedCrystal','Regulated Quartz Resonator',{Escapement:1,'Desc_Cable_C':10,Insulator:2,Desc_QuartzCrystal_C:2});
 edit('HotRoll','Billet Descaling',recipe('HotRoll').i);
 edit('FilmEtching','Masked Etching',{Laminate:3,MaskFilm:1,Etchant:4});
 const note=(id,text)=>{const s=d.schematics.find(x=>x.id===id);s.text=text};
 note('Study05','Quicklime binds carbon dioxide from kiln exhaust into a fine mineral filler.');
 note('Study06','A chilled intake condenses atmospheric moisture. Filter media and coolant keep the intake working. Also requires Cold Traps.');
};
