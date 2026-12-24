'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),h=require('../Design/works'),d=require('../Design/design');
const id=k=>k.replace(/[^a-zA-Z0-9]/g,''),cost=t=>Object.fromEntries(t.split(' + ').map(x=>{let [,n,s]=x.match(/^(\d+) (.*)/);return [s,+n]}));
const raw={'Banded ore':'RawResources/OreIron/Desc_OreIron','Copper ore':'RawResources/OreCopper/Desc_OreCopper','Water':'RawResources/Water/Desc_Water','Coal':'RawResources/Coal/Desc_Coal','Crude oil':'RawResources/CrudeOil/Desc_LiquidOil','Quartz':'RawResources/RawQuartz/Desc_RawQuartz','Bauxite':'RawResources/OreBauxite/Desc_OreBauxite','Limestone':'RawResources/Stone/Desc_Stone','Hard Drive':'Environment/CrashSites/Desc_HardDrive','Iron Plate':'Parts/IronPlate/Desc_IronPlate','Iron Rod':'Parts/IronRod/Desc_IronRod','Wire':'Parts/Wire/Desc_Wire','Cable':'Parts/Cable/Desc_Cable'};
const machineGates=[0,0,0,0,1,4,4,6,7,8,8,8,7,8,7,10,7];
const buildings=d.buildings.map(([n,t,c,b],j)=>{let [w,l]=t.split('×').map(Number);return {n,id:id(n),desc:b,gate:machineGates[j],i:cost(c),w:w*800,l:l*800,h:[1000,980,890,850,1130,930,1110,1580,1970,2150,970,1850,1170,1190,1560,1210,1130][j],ports:h.machines[n]}});
buildings.push({n:'Ridge rotor',id:'RidgeRotor',desc:'A wind generator with a steady 24 MW output. Place its terminal on the service side.',w:800,l:800,h:1680,gate:0,ports:[-24,0,0,0,0],i:{'Iron Plate':12,'Iron Rod':8,Wire:20}},{n:'High mast',id:'HighMast',desc:'A 150 MW rotor with an integrated governor. Leave one tile clear around its footprint.',w:1600,l:1600,h:2920,gate:6,ports:[-150,0,0,0,0],i:{Governor:2,Trestle:4,'Powered winch':1}});
const inGame=[
 'One iron ore becomes one crush. Feed the hearth first. Split to a shaker once tin is useful.',
 'Smelt crush straight into iron, reduce tin or feed rich iron from the shaker. Works with copper too.',
 'Form sheet, channel and tube from iron. The same stand later rolls gauze and casings.',
 'Cut small batches of gears, pins and fasteners. Feed separate lines for rivets and gear blanks.',
 'Four belt inlets feed one fixture. Leave a clear lane for the output. This table builds everything from a drum to a governor.',
 'Turn 60 crush into 75 rich iron and 15 tin fines each minute. Unused fines overflow once the buffer is nearly full.',
 'Combine two solids in one crucible. Cast bronze for bearings now and structural alloys later.',
 'Make clinker and collect the off-gas for paper and coolant. Excess gas vents automatically. Wet recipes use the pipe inlet.',
 'Assemble compressors, traction units and the final cloud engine in the same four-input bay.',
 'Feed 75 rich iron per minute to supply one casting wheel with 90 cubic metres of liquid iron.',
 'Draw 90 iron per minute from a single melt tower. The pipe inlet faces the tower outlet.',
 'Split crude oil into resin and light oil. Surplus of one product overflows while the other is being used.',
 'Three pipe inlets mix oil, kiln gas and water into coolant. Can also recover mineral filler.',
 'Four solids in, one precision part out. Use the same layout for sight packs and servo boards.',
 'Fit a fluid circuit to a three-belt assembly line. Useful for pressure beds and cold heads.',
 'Wash bauxite for alumina and red sand. Keep the sand for trim vanes. Excess returns to backfill.',
 'Run one mill for pulp, then split it between felt and card mills. Kiln gas and water enter beside the belt.'
];
inGame.forEach((desc,j)=>buildings[j].desc=desc);
const hubText=[
 'You have been assigned a waterworks. The forecast is industrial. Start with iron ore in a breaker, then select Direct iron in the hearth.',
 'Footings approved. Channels, sheets and rivets form a trestle. Your first building material now has a second career.',
 'The first cableway is ready. Send three hoists for every sump pack. The return journey is not a break.',
 'Intake authorised. Each pack takes one lift pump and two spare valves. Project Assembly is accepting deliveries.',
 'Tin is a co-product. Please establish a destination for it before congratulating yourself on the increased yield.',
 'The governor is now available. One attaches to each existing cable hoist. The old workshop may remain exactly where it is.',
 'The kiln vents surplus gas. Consider leaving room for a pipe. This recommendation will become less optional.',
 'Pressure testing approved. The original pump table can now work at full speed. It has waited patiently.',
 'Your new melt tower supplies one casting wheel. Each pair produces ninety ingots per minute. Cold heads require more iron, but no more tin.',
 'The condensers can use every cubic metre the clinker kiln emits. If the paper mill already claimed it, add a gas top-up kiln.',
 'The final assembly needs three cloud louvres and a sump pack. The first pump specification remains current. A rare administrative success.'
];
const tech=[
 ['Strobe clamp','Inspect a production machine at close range with F7 to reveal its active recipe and dial setting.'],
 ['Stopwatch relay','The inspector measures the share of recent time a machine spent producing.'],
 ['Witness light','Show inlet and outlet stock on the inspector, including fluid quantities.'],
 ['Survey staff','The inspector now gives your elevation and the vertical difference to the target.'],
 ['Float bridge','Process surplus kiln gas and water into a convenient stack of mineral filler.'],
 ['Condensate lift','Extract process water at a remote site from an atmospheric collector.'],
 ['Return siding','Compact eight hoists for transport. Open the return crate without losing a hoist.'],
 ['Hanging transfer','Pack four compressors for rail or truck shipment. Reopen at the receiving works.'],
 ['Peak recorder','The inspector records the longest interruption while you watch a machine.'],
 ['Proof trolley','Set up a gauge inspection route. Prepare a gauge, check it at the fitting table and redeem the record for a stamp.'],
 ['Queue cam','Batch four inspection records per pass in the clean bench.'],
 ['Cloud atlas','The inspector reports the closest surveyed tin occurrence and the distance to it.']
];
const hub=d.hubs.map(([name,t,c],j)=>({n:name,id:'Hub'+j,t:[1,1,1,2,3,4,5,6,7,8,9][j],i:j?cost(c):{'Iron Plate':5,'Iron Rod':5},parent:j?['Hub'+(j-1)]:[],text:hubText[j],icon:['Crush','Trestle','Cable hoist','Sump pack','Tin','Governor','Clinker','Compressor','Liquid iron','Cold head','Cloud engine'][j]}));
const techGate=[3,5,7,3,7,9,5,7,10,5,9,10];
const studies=d.tech.map(([num,tree,dep,c],j)=>({n:tech[j][0],id:'Study'+num,t:0,i:cost(c),parent:['Hub'+techGate[j],...(dep.slice(1).match(/\d+/g)||[]).map(x=>'Study'+x)],text:tech[j][1],icon:Object.keys(cost(c))[0],tree:Math.floor(j/3),x:3,y:j%3}));
const families=h.families.map(([p,n,m,c,b],j)=>({n,id:'Family'+(j+1),t:0,i:{...cost(c),'Survey stamp':1},parent:['Hub'+[0,3,5,7,9,10][p]],text:b,icon:Object.keys(cost(c))[0],tree:4,x:j,y:0}));
const schematics=[...hub,...studies,...families];
function gate(r){
 if(r.family)return 'Family'+r.family;
 if(r.p===1){if(['Crush','Iron','Sheet','Channel','Spindle','Gear','Flywheel'].includes(r.n))return 'Hub0';
 if(['Rivets','Drum','Trestle'].includes(r.n))return 'Hub1';return r.n==='Sump pack'?'Hub3':'Hub2'}
 if(['Governor','Powered winch'].includes(r.n))return 'Hub5';
 if(['Trip relay','Pressure bed','Traction unit','Compressor','Mineral pulp','Card stock','Felt','Survey roll'].includes(r.n))return 'Hub7';
 if(['Line condenser','Cold head'].includes(r.n))return 'Hub9';
 return 'Hub'+[0,2,4,6,8,10][r.p];
}
const recipes=h.recipes.map(r=>({name:r.id,id:id(r.id),machine:r.m,s:r.s,i:r.i,o:r.o,gate:gate(r),hand:r.p===1&&!['Sump pack','Cable hoist'].includes(r.n)}));
function recipe(name,machine,s,i,o,g,hand=false){recipes.push({name,id:id(name),machine,s,i,o,gate:g,hand})}
recipe('Field survey','Fitting table',30,{'Cable hoist':3,'Sump pack':1},{'Survey stamp':1},'Hub4');
recipe('Decode survey','Tool bench',20,{'Hard Drive':1},{'Survey stamp':2},'Hub4',true);
recipe('Publish atlas','Fitting table',15,{'Survey roll':10},{'Survey stamp':1},'Hub7');
recipe('Cassiterite reduction','Hearth',6,{Cassiterite:3},{Tin:3},'Hub4');
recipe('Filler recovery','Mixer',4,{'Kiln gas':1,Water:2},{'Mineral filler':2},'Study05');
recipe('Filled pressure bed','Wet assembly',12,{'Mineral filler':4,Clinker:4,Coal:2,Water:6},{'Pressure bed':1},'Study05');
recipe('Mist collection','Kiln',12,{'Sight glass':1},{Water:24},'Study06');
for(const [k,n,name,idx] of [['Cable hoist',8,'Hoist crate','07'],['Compressor',4,'Compressor skid','08']]){
 recipe('Pack '+name,'Fitting table',6,{[k]:n},{[name]:1},'Study'+idx);
 recipe('Open '+name,'Fitting table',6,{[name]:1},{[k]:n},'Study'+idx);
}
recipe('Make gauge','Fitting table',12,{Spindle:2,'Bearing set':1,Spring:2},{Gauge:1},'Study10');
recipe('Inspect gauge','Fitting table',20,{Gauge:1,'Check valve':1},{'Test record':1},'Study10');
recipe('Certify survey','Tool bench',12,{'Test record':4},{'Survey stamp':1},'Study10');
recipe('Parallel inspection','Clean bench',24,{Gauge:4,'Check valve':2},{'Test record':4},'Study11');
const allnames=new Set(recipes.flatMap(r=>[...Object.keys(r.i),...Object.keys(r.o)]));
const names=[...allnames].filter(k=>!(k in raw));
const items=names.map(n=>({n,id:id(n),fluid:h.fluids.includes(n),uses:recipes.filter(r=>n in r.i).map(r=>r.name),makes:recipes.filter(r=>n in r.o).map(r=>r.machine)}));
const phases=h.phases.map((p,i)=>({n:p.n,index:i+1,i:Object.fromEntries(Object.entries(p.d).map(([k,v])=>[k,v*p.minutes]))}));
const code=new Set();for(const a of [...items,...buildings,...recipes,...schematics]){
 for(const k of Object.keys(a.i||{}))assert(k in raw||names.includes(k),k);
}
for(const arr of [items,buildings,recipes,schematics])assert(new Set(arr.map(a=>a.id)).size===arr.length);
for(const r of recipes){let b=buildings.find(x=>x.n===r.machine),p=b.ports;
 const counts=[...['i','o'].map(k=>Object.keys(r[k]).filter(n=>!h.fluids.includes(n)).length),...['i','o'].map(k=>Object.keys(r[k]).filter(n=>h.fluids.includes(n)).length)];
 assert(counts.every((n,i)=>n<=p[i+1]),r.name+' ports');assert(schematics.find(s=>s.id===r.gate));
}
for(const s of schematics){s.recipes=recipes.filter(r=>r.gate===s.id).map(x=>x.id);s.builds=buildings.filter(b=>'Hub'+b.gate===s.id).map(b=>b.id)}
const {name,job,prose}=require('./labels.cjs');
for(const b of buildings){b.title=name(b.n);b.desc=prose(b.desc)}
for(const item of items)item.title=name(item.n);
for(const r of recipes){r.title=job(r);r.station=name(r.machine)}
for(const s of schematics){s.title=name(s.n);s.text=prose(s.text)}
schematics[0].text='Put Iron Ore into an Ore Crusher. Split the crushed ore between two Smelting Furnaces set to Wrought Iron Ingot.';
schematics[8].text='One Induction Furnace supplies one Continuous Caster. Each pair produces 90 Wrought Iron Ingots per minute.';
buildings[0].desc='Crushes iron ore before smelting. One crusher feeds two furnaces or one ore separator.';
buildings[1].desc='Smelts crushed iron ore, iron concentrate, tin concentrate, cassiterite and copper ore.';
buildings[9].desc='Melts 75 Iron Concentrate into 90 m³ of Molten Iron per minute. Connect the pipe outlet to a Continuous Caster.';
buildings[10].desc='Casts up to 90 Wrought Iron Ingots per minute. Connect the inlet to one Induction Furnace.';
const data={raw,items,recipes,buildings,schematics,phases,fluids:h.fluids};
require('./network.cjs')(data);
for(const extra of require('./seams.cjs').extra)items.push({...extra,n:extra.id,fluid:false,uses:[],makes:[],stockUses:[]});
require('./expedition.cjs')(data);
require('./patch701.cjs')(data);
require('./districts.cjs')(data);
require('./consolidate.cjs')(data);
require('./production-sections.cjs')(data);
require('./mam-layout.cjs')(schematics);
for(const r of recipes)r.title=r.title.replace(/Iron Ingot \(/g,'Iron Billet (');
for(const s of [...schematics,...data.stock])if(s.text)s.text=s.text.replace(/Iron Ingot \(/g,'Iron Billet (');
const machineText=require('../Design/machines.json');
for(const b of buildings){
 if(b.district)continue;
 assert(machineText[b.id],b.id);
 b.desc=machineText[b.id]+(b.desc.includes('Output amplification disabled')?' Output amplification is disabled to prevent duplicate returns.':'');
}
const descriptions=require('../Design/descriptions.json');
for(const [group,entries] of [['parts',items],['industry',data.industrialProducts]]){
 for(const item of entries){
  if(item.district)continue;
  item.description=descriptions[group][item.id];
  assert(item.description&&item.description.endsWith('.'),item.id);
  if(item.source&&group==='parts')item.note=item.description;
 }
}
if(process.env.OT_BASELINE!=='5'){
 require('./dev6.cjs')(data);
 require('./recipe-review.cjs').finalize(data);
 require('./workshop9.cjs')(data);
 require('./outpost14.cjs')(data);
}
if(require.main===module){fs.writeFileSync(path.join(root,'Design','stock.json'),JSON.stringify(data.stock,null,2));fs.writeFileSync(path.join(root,'Design','campaign.json'),JSON.stringify(data,null,2));console.log(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,Object.keys(v).length])))}
module.exports=data;

