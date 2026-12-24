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
 // The punch and rivet jobs share the Machining Center's forming tools.
 edit('Pierce','Punched Strip',{Sheet:2},{Strap:2,SlugBlank:1},'Toolbench','Rivets');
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

// Run after the copper, district and workshop lists have been merged. Preserve
// recipe class names, return belts and cycle sizes for existing factories.
module.exports.finalize=function finalize(d){
 const assert=require('node:assert/strict');
 const jobs=new Map(d.recipes.map(r=>[r.id,r]));
 const steps=new Map(d.schematics.map(s=>[s.id,s]));
 const retired=new Set(d.retiredJobs.map(id=>'HWMake'+id));
 d.motionAliases=d.motionAliases.filter(a=>!retired.has(a.id));
 const changed=new Set();
 function route(id,to,motion){
  const r=jobs.get(id), b=d.buildings.find(b=>b.id===to);
  assert(r&&b&&b.singleYield,id);
  const key='HWMake'+id;
  d.motionAliases=d.motionAliases.filter(a=>a.id!==key);
  if(motion)d.motionAliases.push({id:key,to,motion});
  r.machine=b.n;r.station=b.title;
  for(const k of Object.keys(r.o))changed.add(k);
 }
 route('StampGears','Toolbench','Gear');
 route('StampContacts','Toolbench','Contactspring');
 route('DrawShaft','Toolbench','RoughShaft');
 route('CastRace','Toolbench','Bearingset');
 route('GlassPreform','Wetassembly','LapLens');
 route('ElectroMotor','DPMechanicalAssembler');
 route('HotRoll','Rollstand','Sheet');
 route('Skelp','Rollstand','Ribbon');
 route('ScrapLath','Rollstand','Gauze');
 // Keep the early MAM samples obtainable by hand as well as by crushing.
 for(const id of ['SulfurBreak','VioletBreak'])route(id,'Breaker','Crush');
 for(const item of d.items)if(changed.has(item.n))
  item.makes=d.recipes.filter(r=>r.o[item.n]).map(r=>r.machine);

 function grant(id,to){
  const r=jobs.get(id),old=steps.get(r.gate),dest=steps.get(to);
  assert(old.recipes.includes(id)&&!dest.recipes.includes(id),id);
  old.recipes=old.recipes.filter(k=>k!==id);
  dest.recipes.push(id);r.gate=to;
 }
 // The two Logistics jobs previously used the same inputs, machine and time.
 // Reserve the 70/min upgrade for steel production, after the 60/min starter.
 grant('ScreenIron','Hub4');
 grant('BauxiteScreen','Hub8');
 function explain(id,text){
  steps.get(id).text=text;
  d.stock.find(s=>s.grant===id).text=text;
 }
 explain('Hub1','Unlocks the Ore Separator, Support Frame, Cable Drum and Punched Strip. Dry Siderite Screening produces 60 crushed siderite and 20 screenings per minute.');
 explain('Hub4',steps.get('Hub4').text+' Siderite Classification increases recovery to 70 crushed siderite per minute.');
 explain('Hub8',steps.get('Hub8').text+' Screen laterite in the Ore Separator for washed laterite and silica grit.');
 explain('Hub14','Unlocks Mine Head blueprints. Build with steel and bearings after Basic Steel Production. Supply water from Coal Power and keep both outputs clear.');

 // Leave starter orders, ore crushing and smelting unchanged. Single-part
 // press jobs should not beat powered production of the same batch.
 for(const id of ['Sheet','Channel','Spindle','Gear','Flywheel','Rivets','WireRod']){
  jobs.get('Field'+id).s=Math.ceil(jobs.get(id).s*4/3);
 }
 for(const id of ['FieldPlate','FieldMix'])jobs.get(id).s=8;

 // Use actual rig keys. Several jobs targeted another alias or had no
 // matching stock animation at all, making the active machine look empty.
 for(const [motion,keys] of Object.entries({
  Remelt:'ReturnBar',Copper:'WireEnds MatteCampaign RecoveredBar',Cassiteritereduction:'TinBatch',
  Tube:'DPMI04 DPMI12',Coil:'TinnedWire',Bearingset:'VeinShell',
  Tripplate:'DryMix FineMix AshFill BaseMix GritMix',PackFilter:'ClothCartridge',Hone:'GritBond',
  Trestle:'VeinPanel AxleMatched',Switchblock:'VeinScreen',
  Gravitysplit:'StarterScreen TinStarter GradedSand VeinSplit',
  Platedcontacts:'GiltContact',Steel:'SortedCharge',Clinker:'BlendedBinder',
  Servoboard:'PhotoPattern',OpticalGauge:'SectionStandard VeinMirror',
  SaltLeach:'GreenWash GoldWash VeinSand VeinSlime'
 })){
  for(const id of keys.split(' ')){
   const key='HWMake'+id,to=d.buildings.find(b=>b.n===jobs.get(id).machine).id;
   const current=d.motionAliases.find(a=>a.id===key);
   if(current)Object.assign(current,{to,motion});
   else d.motionAliases.push({id:key,to,motion});
  }
 }
};
