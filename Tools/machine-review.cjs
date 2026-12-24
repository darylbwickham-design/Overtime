'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const d=require('./catalog.cjs'),q=require('../Design/cross-check.json'),moves=d.consolidation;
const B=d.buildings,R=d.recipes,S=d.schematics;
const notes={
 Breaker:'The same jaws crush ore, chalk and refractory. A second belt carries the separated fraction.',
 Hearth:'Switch recipes for charcoal, reduction or remelting. Ash and slag have their own outlet.',
 Rollstand:'The original rolls gain trim recovery, lubricated drawing and a slitting tool for round bar and rebar.',
 Toolbench:'Turning, contact cutting and riveting use the existing fixture. Collect swarf separately.',
 Fittingtable:'The existing fixture handles pallets, electrical panels and packed desiccant. Keep the Assembly Line for five-input and fluid-assisted jobs.',
 Shaker:'A third outlet lets the sieve grade siderite without a separate screen.',
 Alloypot:'The original ladle handles sand casting, steel and bronze. Sand and slag leave separately.',
 Kiln:'One drum covers firing and calcination. The tunnel kiln still fires continuous ceramic batches.',
 Gantry:'The same overhead crane builds prefabs, frames and load modules. Transport workshops still handle vehicle orders.',
 Melttower:'Melting metal for pipe transport is distinct from reducing ore with coke in a blast furnace.',
 Castingwheel:'Keep the carousel for molten iron. The Billet Caster takes solid converter copper and returns a second material.',
 Still:'The extraction and tar stills separate additional fractions that this solvent unit cannot discharge.',
 Mixer:'The original mixing vessel takes mineral feeds and slurry. Its third belt accepts dry blends.',
 Cleanbench:'Retain the clean assembly station. The earlier Electronics Line supports a five-part circuit board.',
 Wetassembly:'One hydraulic tool handles shaping and lamination. A second outlet takes cullet and scrap.',
 Washdeck:'Use the wash deck for ash leaching and cloth washing. A new drain carries wastewater.',
 Cylindermill:'Keep the later paper mill. The early sheet former uses three dry feeds before fluid papermaking is available.',
 RidgeRotor:'Keep starter wind power. No new machine duplicates its generating role.',
 HighMast:'Keep the higher-output wind upgrade.',
 Settler:'Keep oil separation independent of sludge and brine clarification. The Clarifier needs solid waste outlets.',
 Preheater:'Heat exchange and feedwater distillation produce different streams. Retain the evaporator.',
 Fractionator:'Atmospheric separation feeds the vacuum column. The second column makes four cuts.',
 Reactor:'The Reaction Train handles simultaneous output streams beyond the capacity of the original vessel.',
 Filler:'The original filling head handles acid transfer. The Mechanical Assembler packs dry desiccant.',
 OilMill:'Keep the wet machining circuit for jobs that return a liquid. The starter machine only takes fluid in.',
 Accelerator:'Retain late-game particle processing.',
 Transmuter:'Retain matter conversion and its existing progression.',
 Imprinter:'Retain quantum production and its existing progression.',
 MineHead:'Keep extraction separate from surface crushing and screening.',
 Boiler:'One boiler handles solid, gas and liquid fuel. A second pipe supplies fuel independently of water.',
 SteamTurbine:'Retain steam expansion. Boilers supply the turbine and condensers recover its exhaust.',
 Ropeway:'Retain two-way freight terminals. Building a vehicle and running a route are different jobs.'
};
const originals=B.filter(b=>!b.district);
assert.equal(originals.length,32);assert.equal(B.length,80);assert.equal(R.length,769);
assert(q.success);assert.deepEqual(q.phases.map(x=>x.tier),[2,4,6,8,9]);
assert.deepEqual(S.find(s=>s.id==='Hub0').builds,['Breaker','Hearth','Rollstand','Toolbench','Fittingtable']);
const grants=b=>S.filter(s=>s.builds.includes(b.id));
for(const b of B)assert.equal(grants(b).length,1,b.id);
const doc=['# Overtime machine review','', '32 originals and 48 additions remain. All 769 Overtime recipes are still present. The 23 consolidations below move 110 recipes. Existing development saves may lose removed machines, so use a fresh world.','', '## Original machines','', '| Machine | First HUB unlock | Decision |','|---|---|---|'];
for(const b of originals){
 assert(notes[b.id]);doc.push('| '+b.title+' | '+grants(b)[0].title+' | '+notes[b.id]+' |')
}
doc.push('','## Where the recipes moved','','The machine can be available before the recipe. The final column lists the actual recipe unlocks.','','| Former building | Use | Recipe and unlock |','|---|---|---|');
const removed=new Set(moves.map(m=>m.from));assert.equal(removed.size,d.removedPlants.length);
for(const name of removed){
 const rows=moves.filter(m=>m.from===name);
 for(const target of new Set(rows.map(m=>m.to))){
  const jobs=rows.filter(m=>m.to===target).map(m=>{
   const r=R.find(r=>r.id===m.recipe);
   assert.equal(r.station,target);
   assert(q.proof['automated:'+r.id]||q.optionalProof['automated:'+r.id],r.id);
   return r.title+' ('+S.find(s=>s.id===r.gate).title+')'
  });
  doc.push('| '+[name,target,jobs.join(' • ')].join(' | ')+' |')
 }
}
doc.push('','[Opening route and costs](First-shift.md) · [Machine previews](Machines.html) · [Works register](Works-register.html)','');
fs.writeFileSync(path.resolve(__dirname,'../../../output/Overtime-Dev/Machine-review.md'),doc.join('\n'));
console.log(originals.length,'originals,',removed.size,'consolidations,',moves.length,'transfers verified');

