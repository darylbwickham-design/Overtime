'use strict';
const assert=require('node:assert/strict');
// The original build classes remain the producers. A recipe can unlock later than its machine.
// Entries name a matching 7.0.2 motion, never the first unrelated recipe in the list.
module.exports=d=>{
 const B=d.buildings,S=d.schematics,R=d.recipes;
 const plant=id=>B.find(b=>b.id===id),step=id=>S.find(s=>s.id===id);
 const oldRigs=require('../Design/rigs.json'),moved=[],retired=new Set();
 function merge(key,to,defaultMotion,overrides={}){
  const old=plant('DP'+key),target=plant(to);
  assert(old&&target&&!retired.has(old.id),key);
  const jobs=R.filter(r=>r.machine===old.n);
  assert(jobs.length);
  for(const r of jobs){
   const [id,clip]=overrides[r.id]||[to,defaultMotion],b=plant(id);
   assert(b&&!retired.has(id),id);
   r.machine=b.n;r.station=b.title;
   d.motionAliases=d.motionAliases.filter(a=>a.id!=='HWMake'+r.id);
   if(clip){
    assert(oldRigs[id].some(p=>p.recipes?.includes(clip)),id+' '+clip);
    d.motionAliases.push({id:'HWMake'+r.id,to:id,motion:clip})
   }
   moved.push({from:old.title,to:b.title,recipe:r.id,clip:clip||'shared',gate:r.gate});
  }
  for(const id of Object.keys(overrides))assert(jobs.some(r=>r.id===id),id);
  retired.add(old.id)
 }
 merge('OreCrusher','Breaker');
 merge('OreSeparator','Shaker','Gravitysplit');
 merge('SmeltingFurnace','Hearth','Directiron',{
  DPCCharcoal:['Hearth','BakeCoke'],DPMI05:['Hearth','Remelt'],DPMC01:['Hearth','Copper'],DPMC06:['Hearth','Copper'],DPMT03:['Hearth','Leantin'],DPMQ04:['Kiln','GlassCast']
 });
 merge('RollingMill','Rollstand','Sheet',{
  DPMI04:['Rollstand'],DPMI12:['Rollstand'],DPMI06:['Rollstand','Channel'],DPMI11:['Rollstand','Tube'],DPMI15:['Rollstand','Channel'],DPMI22:['Rollstand','Channel'],
  DPMC03:['Rollstand','Ribbon'],DPMC04:['Rollstand','Ribbon'],DPMC05:['Rollstand','Tube'],DPMC05a:['Rollstand','Tube'],DPMI29:['Rollstand','Ribbon']
 });
 merge('MachiningCenter','Toolbench','Bearingset',{DPMI07:['Toolbench','Rivets'],DPMI08:['Toolbench','Spindle'],DPMI09:['Toolbench','Gear']});
 merge('ContactPress','Toolbench','Rivets',{DPAContact:['Toolbench','Contactspring']});
 merge('AlloyFurnace','Alloypot','Steel',{DPMT04:['Alloypot','Bronze'],DPMT07:['Alloypot','Bronze'],DPMT08:['Alloypot','Bronze']});
 merge('RotaryKiln','Kiln','LimeBurn',{DPMK02:['Kiln','ClayForm'],DPMK03:['Kiln','LiningBrick'],DPCActivatedCarbon:['Kiln','SteamCarbon'],DPCCarbonBlack:['Kiln','TarRecovery']});
 merge('IndustrialMixer','Mixer','ThermalFiller',{DPCPulpSimple:['Mixer','BleachedStock'],DPCShortPulp:['Mixer','BleachedStock'],DPCWhiteLiquorStart:['Mixer','SaltAcid']});
 merge('OreWasher','Washdeck','SpentWash',{DPCPotash:['Washdeck','SaltLeach']});
 merge('HydraulicPress','Wetassembly','Channelbed',{DPMQ08:['Wetassembly','LapLens']});
 merge('LaminatePress','Wetassembly','PaperCircuitBoard');
 merge('BoilerHouse','Boiler');
 merge('WaterTubeBoiler','Boiler');
 merge('AssemblyGantry','Gantry','WeldedHeavyFrame',{DPAThermalSkid:['Gantry','Linecondenser'],DPAHoistAssembly:['Gantry','Tractionunit']});
 merge('ErectionGantry','Gantry','Steelspar');
 merge('PalletPress','Fittingtable','Trestle');
 merge('SwitchgearAssemblyBay','Fittingtable','Switchblock');
 merge('FieldBench','DPWorkshopBench');
 merge('EquipmentBench','DPWorkshopBench');
 merge('FieldClinic','DPWorkshopBench');
 merge('TimberYard','DPTimberSplitter');
 merge('FillingStation','Filler',null,{DPCDesiccant:['Fittingtable','PackFilter']});
 for(const s of S)s.builds=s.builds.filter(k=>!retired.has(k));
 for(let j=B.length-1;j>=0;j--)if(retired.has(B[j].id))B.splice(j,1);
 d.consolidation=moved;
 d.removedPlants=[...retired];
 function release(id,order,kit){
  const b=plant(id),s=step(order);
  for(const old of S)old.builds=old.builds.filter(k=>k!==id);
  s.builds.push(id);b.milestone=order;
  if(kit)b.i=kit;
 }
 release('DPWorkshopBench','WorksTools');
 release('Kiln','WorksStone',{Sheet:16,'Iron Rod':7,Marl:20,Wire:8,Desc_Cement_C:10});
 release('Alloypot','WorksCasting');
 release('Mixer','WorksSort',{Sheet:10,'Iron Rod':5,Desc_Cement_C:7,Spindle:2});
 release('Wetassembly','WorksGlass',{Spindle:4,Gear:5,CuTube:8,Rivets:22});
 release('Gantry','WorksPrecast',{Girder:96,Gear:20,'Bearing set':15,Desc_Cement_C:108,Steel:12});
 // Both frame orders depend on the crane. Drum filling requires the existing packaging milestone.
 step('WorksHandling').parent.push('WorksPrecast');
 step('DPCAlkali').parent.push('Hub15');
 for(const s of S.filter(s=>s.district)){
  for(const id of s.recipes){
   const b=B.find(b=>b.n===R.find(r=>r.id===id).machine);
   if(b.milestone&&!s.parent.includes(b.milestone))s.parent.push(b.milestone)
  }
 }
 // Preserve the initial machine prices. Size each bank for its busiest recipe including returns.
 for(const b of B.filter(b=>!b.district)){
  const orig=b.ports.slice();
  for(const r of R.filter(r=>r.machine===b.n)){
   for(const [side,bill] of [r.i,r.o].entries()){
    const keys=Object.keys(bill),wet=keys.filter(k=>d.fluids.includes(k)).length;
    b.ports[side+1]=Math.max(b.ports[side+1],keys.length-wet);
    b.ports[side+3]=Math.max(b.ports[side+3],wet);
   }
  }
  if(orig.join()===b.ports.join())continue;
  b.refit='DPRefit'+b.id;b.singleYield=true;
  const [,si,so,fi,fo]=b.ports;
  if(b.w===800){b.w=1200;b.pitch=320}
  if(Math.max(si+fi,so+fo)>4)b.w=Math.max(b.w,2000)
 }
 for(const s of S.filter(s=>s.stock||s.works)){
  const list=[...s.builds.map(id=>plant(id).title),...s.recipes.map(id=>R.find(r=>r.id===id).title)].slice(0,6);
  if(!list.length)continue;
  s.text='Unlocks '+list.join(', ')+'.';
  const contract=d.stock.find(x=>x.grant===s.id);if(contract)contract.text=s.text
 }
 for(const [key,text] of Object.entries({
  Timber:'The Timber Splitter supplies sawn timber. The Smelting Furnace can turn it into charcoal or use charcoal to recover more iron from crushed siderite.',
  Rolling:'The Rolling Mill gains high-yield sheet, round bar and wire recipes. Offcuts leave on the second belt.',
  Stone:'The Ore Crusher separates chalk into aggregate and ground chalk. The Rotary Kiln burns chalk into quicklime.',
  Tools:'The Workshop Bench handles field repairs and small batches of round bar and wire.',
  Sort:'The Ore Separator sorts siderite into crushed ore, heavy sand and aggregate. The Industrial Mixer blends mineral batches.',
  Drums:'The Mechanical Assembler makes reusable drums. Fluid Packaging unlocks the Filling Station for loading and draining them.',
  Handling:'The Assembly Gantry builds load handling frames from tension members, gears and bearings.'
 }))step('Works'+key).text=text;
 for(const r of R)if(['DPBHandrod','DPBHandwire'].includes(r.id))r.hand=true;
 assert(moved.every(x=>R.some(r=>r.id===x.recipe&&r.station===x.to)));
};

