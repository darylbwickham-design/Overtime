'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {buildings}=require('./catalog.cjs'),{layout}=require('./Art/access.cjs');
const project=path.resolve(__dirname,'../../../output/Highwater-6.0.0');
const notes={
 Breaker:'The jaws narrow into two sloping cheeks. The discharge travels between the supports under the crushing rolls.',
 Hearth:'The hot chamber stands on a refractory vault. Air enters through the grilles below the iron staves.',
 Rollstand:'Two long beams sit on separate chocks. The oil pan hangs below the strip, leaving the hydraulic gear outside the rolls.',
 Toolbench:'A cast knee carries the spindle over a stepped sump. The swarf drawers pull out on the operator side.',
 Fittingtable:'Four belt throats converge at the indexing table. The turntable rests on an exposed ring with six locating pawls.',
 Shaker:'The vibrating screen sits on springs inside a fixed hood. Two tapered bins keep the separated streams apart.',
 Alloypot:'Copper busbars run between the refractory supports. The space below the two tilting bowls is reserved for tapping.',
 Kiln:'Two pairs of rollers carry the inclined drum. The lower shoes can move along the guide rails as the shell heats up.',
 Gantry:'Four buttresses carry the crane. A separate lattice frame supports the workpiece and feed rollers.',
 Melttower:'Radial piers surround the hearth. The side guides leave a clear run for the charging skip.',
 Castingwheel:'Twelve spokes carry the circular casting bed around its cooling jacket. Independent bearings support the take-off rollers.',
 Still:'The columns and compressor frames leave the discharge side clear for the solid product.',
 Mixer:'A ring of dampers carries the vessel over a low drive. The stepped dosing rack holds three small vessels beside it.',
 Cleanbench:'Four pneumatic supports isolate the optical table. The filtered air plenum hangs clear of the floor pan.',
 Wetassembly:'The press rods run through the lower crossheads to separate footings. The oil reservoir sits below the die.',
 Washdeck:'Twelve spring packs support the rim. The centre stays open for a steep sludge cone.',
 Cylindermill:'Paired bearing stands span the white water trough. The entry guides run back to the pulp chest, clear of the moving web.',
 RidgeRotor:'The smaller rotor sits on a compact three-legged mast with a local control box.',
 HighMast:'Four long struts spread the rotor load around a ballast ring. The second ladder reaches the upper service deck.',
 Settler:'Three outriggers leave room below the tank for the cone and bottom valve.',
 Preheater:'Each tube bundle rests on a fixed saddle and a sliding hot end. Two separate headers collect condensate.',
 Fractionator:'An anchor cage holds the tower skirt while a separate frame carries the reflux equipment.',
 Reactor:'A ten-sided containment pan surrounds the reaction vessel. Straight rails project below the catalyst hatch.',
 Filler:'A pair of sloping pans drains to the low central receiver. The couplings stay accessible on the outside.',
 OilMill:'Two long skids carry the split casting. Filters and drive hatches face opposite sides.',
 Accelerator:'The service channels follow the magnet path. Radial saddles follow both curves. Straight rails support the central units.',
 Transmuter:'Four arms take the yoke loads. Hydraulic buffers below the bearings keep the transfer passages clear.',
 Imprinter:'The rail supports stand apart from the vacuum pumps. A long guide hangs below the table between the locks.',
 MineHead:'The drill sits on a crawler undercarriage. Four stabilisers carry the load when the head is in service.',
 Boiler:'The pressure drum sits over the firebox arches. Cleanout doors face the long service platform.',
 SteamTurbine:'Separate piers support the rotating equipment, leaving room for pipe returns beneath the casing.',
 Ropeway:'Diagonal trusses take the cable load down to four feet. The belt feeds the central skip position.'
};
const rows=buildings.map((b,i)=>{
 const a=layout(b),ports=[];
 for(let face=0;face<2;face++){
  const belts=b.ports[1+face],n=belts+b.ports[3+face],pitch=Math.min(275,(b.w-230)/Math.max(1,n-1));
  for(let j=0;j<n;j++)ports.push({out:!!face,fluid:j>=belts,y:(j-(n-1)*.5)*pitch});
 }
 assert(notes[b.id]&&fs.existsSync(path.join(project,'Machinery',b.id+'.png')));
 return {id:b.id,title:b.title,description:notes[b.id],l:b.l,w:b.w,h:b.h,ports,climbs:a?.ladders||[],snap:a?.point||null};
});
assert.equal(rows.flatMap(b=>b.ports).length,114);
assert.equal(rows.flatMap(b=>b.climbs).length,34);
assert.equal(rows.filter(b=>b.snap).length,27);
fs.writeFileSync(path.join(project,'Machines.html'),fs.readFileSync(path.join(__dirname,'gallery6.html'),'utf8').replace('/*ROWS*/',JSON.stringify(rows)));
