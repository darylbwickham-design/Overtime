'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const c=require('./catalog.cjs'),d=path.resolve(__dirname,'..','Design'),root=path.resolve(d,'../../..');
const logs=path.join(root,'tmp/HWLogs'),report={version:'6.0.0',target:'Steam CL523335 / SML 3.12.1'};
const assets=Object.keys(require('../Design/geometry.json')).length+c.items.length+c.buildings.length;
const {selectedStock}=require('./fixture.cjs'),{layout}=require('./Art/access.cjs');
const accessPlants=c.buildings.filter(b=>layout(b));
const m=accessPlants.length,l=accessPlants.flatMap(b=>layout(b).ladders).length;
const custom=c.recipes.length,n=c.recipes.filter(x=>!x.node&&!x.route).length+selectedStock.length,g=c.schematics.length,nb=c.buildings.length;
const stockSteps=c.stock.filter(r=>r.kind==='schematic'),grants=stockSteps.filter(q=>q.grant);
const costs=stockSteps.filter(q=>q.i).length,bench=c.recipes.filter(r=>r.hand).length;
report.batches={custom,manufactured:n-selectedStock.length,mines:c.recipes.filter(x=>x.node).length,manifests:c.recipes.filter(x=>x.route).length,stock:selectedStock.map(r=>r.id),total:n};
function read(name){
 const log=fs.readFileSync(path.join(logs,name+'.log'),'utf8');
 function expect(tag){assert(log.includes(tag),name+' missing '+tag)}
 for (let text of ['Highwater: 6.0.0','SML: 3.12.1','HighwaterCheck orders=5 errors=0',`Highwater vanilla BeginPlay recipes=${c.stock.length-stockSteps.length} schematics=${stockSteps.length} costs=${costs} grants=${grants.length} added=${grants.length+1} errors=0`,`Highwater routing BeginPlay redirects=${c.redirects.length} retired=${c.retire.length} grants=${c.retire.length} errors=0`,'Loaded '+custom+' processes, '+nb+' plants, '+g+' schematics and 5 orders'])expect(text);
 for(let tag of ['Fatal error:','Unhandled Exception','LogHighwater: Error:','Assertion failed:','Fallback category','Failed to connect conveyor components'])assert(!log.includes(tag),name+' '+tag);
 const lines=log.split(/\r?\n/).filter(l=>l.includes('LogHighwater: Display: ')).map(l=>l.split('LogHighwater: Display: ')[1]);
 report[name]=lines.filter(l=>/^(Highwater vanilla|Highwater routing|HighwaterCheck|QA (bootstrap|retired visible|stock assignments|listed|preparations|order |paid|phase |assemblies|carrier|tin extractable|save complete|restored|district restored|access reload=|radio granted|elevator|transport t=100|belt lookup|belt time=3[68]|film complete))/.test(l));
 return {expect,log,lines};
}
function verifyAccess(run,restore){
 const prefix='QA access reload='+Number(restore);
 run.expect(prefix+' machines='+m+'/'+m+['ladders','climb','dismount','floor','route'].map(k=>' '+k+'='+l+'/'+l).join('')+
  ['entry','snaps','compatible'].map(k=>' '+k+'='+m+'/'+m).join(''));
 assert(!run.lines.some(line=>/^QA access (?:ladder |check |port |missing |hologram skipped)/.test(line)),
  prefix+' bad ladder direction, failed sweep or skipped preview');
 if(restore)return;
 const probes=run.lines.filter(t=>t.startsWith('QA access hologram '));
 assert.equal(probes.length,m*2,'Two walkway holograms per accessible plant');
 const names=['Walkway','Catwalk'];
 report.access={machines:m,ladders:l,holograms:probes.length,models:accessPlants.map(b=>b.id)};
 for(const b of accessPlants)for(const name of names){
  const token='recipe=Recipe_'+name+'_Straight_C spawned=1 snap=1 aligned=1 ';
  assert(probes.some(v=>v.includes(token)&&v.endsWith(' model=HWPlant'+b.id)),b.id+' '+name+' failed to snap');
 }
}
const run=read('production');
for(let t of ['QA bootstrap start=1 crush=1 sheet=1 forge=1 gear=1 late=0','HighwaterCheck retained '+assets+'/'+assets+' meshes and icons','QA preparations='+n+' circuits='+n,'QA listed='+g+' owned='+g+' gun='+nb+' bench='+bench+' processes='+custom,'QA stock assignments='+selectedStock.length+' granted=','QA retired visible=0','QA output '+n+'/'+n,'QA save complete=1','QA tin extractable 8/8','QA deposit 5'])run.expect(t);
assert(!run.log.includes('QA setup '));
report.production.push(run.lines.filter(l=>l.startsWith('QA output ')).at(-1));
assert.equal(report.production.at(-1),'QA output '+n+'/'+n);
console.log('Fresh game, unlocks, inventory, '+report.batches.manufactured+' custom and '+selectedStock.length+' stock batches, and save verified.');
verifyAccess(run,false);
if(!process.argv.includes('--full'))return;
const reload=read('reload');
reload.expect('QA district restored endpoints=2 marked=1 lots=2');

reload.expect('QA restored machines='+n+' recipes='+n+' batches='+n+' powered='+n+' generators='+n+' owned='+g+' tin=8 books=1 trials=0 deposited=5');
for (let p of c.phases){
 const sum=Object.values(p.i).reduce((a,b)=>a+b,0)-(p.index===1?5:0);
 reload.expect('QA paid phase='+p.index+' items='+sum+' ready=1');
}
verifyAccess(reload,true);
const back=read('backhaul');
back.expect('QA backhaul complete laps=4 belts=3 delivered=12 tools=1 remaining=0');
report.backhaul=back.lines.filter(l=>l.startsWith('QA backhaul')||l.startsWith('Highwater'));
const solvent=read('solvent');
solvent.expect('QA solvent connected mill=1 reactor=1 pipes=2 wafers=18 filters=5 solventL=18000');
solvent.expect('QA solvent complete polished=18 coke=5');
report.solvent=solvent.lines.filter(l=>l.startsWith('QA solvent'));
const final=report.solvent.at(-1);
assert(final.includes('expectedL=13000')&&Math.abs(parseFloat(final.split('deltaL=')[1]))<1);
assert(report.solvent.some(l=>/spentPipeL=[1-9]/.test(l))&&report.solvent.some(l=>/freshPipeL=[1-9]/.test(l)));
if(process.argv.includes('--oil')){
 const oil=read('oil');
 oil.expect('QA oil connected units=5 pipes=5 crudeL=48000');
 const first=oil.lines.map(t=>/QA oil resumed extraL=24000 pellets=(\d+) coke=(\d+)/.exec(t)).find(Boolean);
 const last=oil.lines.map(t=>/QA oil complete pellets=(\d+) coke=(\d+) crudeL=0/.exec(t)).find(Boolean);
 assert(first&&last&&+first[1]>=15&&+first[2]>=24);
 assert(+last[1]>=+first[1]+12&&+last[2]>=+first[2]+24);
 for(const n of [48000,72000])assert(oil.lines.some(t=>t.includes('suppliedL='+n+' ')&&t.includes('balanced=1')),'Line imbalance '+n);
 report.oil=oil.lines.filter(l=>l.startsWith('QA oil'));
 assert.equal(report.oil.filter(l=>l.startsWith('QA oil line=')).length,5);
}
const walk=read('traverse');
walk.expect('QA traverse complete ladders='+l+' climbs='+l+' landings='+l+' snapped='+m+' built='+m+' crossed='+m);
const movement=walk.lines.filter(t=>t.startsWith('QA traverse '));
const pass=movement.filter(t=>t.startsWith('QA traverse ladder '));
const cross=movement.filter(t=>t.startsWith('QA traverse crossing '));
assert.equal(pass.length,l);assert.equal(cross.length,m);
for(const b of accessPlants){
 const expected=layout(b).ladders.length;
 const name=' model=HWPlant'+b.id+' ';
 const paths=pass.filter(row=>row.includes(name));
 assert.equal(paths.length,expected,b.id);
 for(let j=0;j<expected;j++)assert(paths.some(row=>row.includes('tier='+j+' start=1')&&row.includes('grab=1 climb=1 landing=1')),b.id+' ladder '+j);
 assert(cross.some(row=>row.includes(name)&&row.includes('landed=1')&&row.includes('lost=0 crossed=1')),b.id+' bridge');
}
report.traverse=movement;
const research=read('research');
const studies=c.schematics.filter(s=>!s.t);
const grantsTotal=studies.flatMap(s=>s.recipes).length;
research.expect('QA research complete studies='+studies.length+' links='+studies.flatMap(s=>s.parent).length+' grants='+grantsTotal);
report.research=research.lines.filter(l=>l.startsWith('QA research complete'));
const states=/locked=(\d+) available=(\d+)/.exec(report.research[0]);
assert(states&&+states[1]>0&&+states[2]>=studies.length);
for (const id of ['civil','mine','rope','steam','belts']){
 const test=read(id);
 for(const marker of {
  belts:['complete machines=32 belts=73 pipes=41 verified=114 ladders=34 walkways=27 floorHits=81'],
  civil:['complete stages=1/2/4/8 repeat=0 locked=0 remote=0 unmarked=0 received=8 remaining=52'],
  mine:['exclusive=1 dry=1','complete heads=2 transfers=1 released=2 ore=72 fines=8 debited=80'],
  steam:['pause MW=0.000','half speed MW=75.000','backpressure MW=0.000','restarted MW=150.000','complete circuits=3 pipes=3 peakMW=150.000 deliveredMW=4.000'],
  rope:['complete metres=68 out=72 return=2 mismatched=0 standby=1 blocked=1 cancel=72 phantom=0']
 }[id])test.expect('QA '+id+' '+marker);
 if(id==='rope'){test.expect('-RenderOffScreen');test.expect('-HighwaterRope');}
 if(id==='steam'){
  const m=/QA steam balance steamErrorL=([-+.\d]+) waterErrorL=([-+.\d]+) starvedMW=0\.000/.exec(test.log);
  assert(m&&Math.abs(+m[1])<=2&&Math.abs(+m[2])<=2,'Steam circuit balance');
 }
 report[id]=test.lines.filter(k=>k.startsWith('QA '+id+' '));
}
report.method='Isolated offline single-player test. Recipe batch checks supply research, ingredients and power. The three field machines receive extra generator capacity for this test. The listed stock recipes cover every kind of production building that accepts a redirected recipe. Phase payments exercise the normal game manager. A separate rig starts with 12 lens blanks and a polishing pad. After loading, three stock belts alone carry the loaded plates, return the pad and send flats to storage. A Wet Machining Center and Process Reactor exchanged solvent over two pipes in a separate test. The solvent test used 18 m³ of solvent, 18 wafers and 5 filters, with no further transfers by the test harness. Hologram probes and capsule sweeps test entry and clearances. A separate test uses normal movement inputs to drive the Pioneer from the foundation, up the ladder and onto a landing, or across a snapped walkway. The player is repositioned between cases. Research tests supply stock HUB milestones, then grant eligible MAM research without forcing prerequisites, checking every recipe unlock. The connector test leaves the far ends of its ten-metre runs open. The meter counts both pipes and all four connected ports as well as machine inventories. The mine test uses two heads on one iron node. The civil test calls the same delivery path as the hotkey using a merger bill, with actual storage, foundation, walkway and paired terminals. The 68 m ropeway test runs the renderer offscreen, checking mismatch, standby, backpressure and disconnection. The power test loads a separate crusher circuit. Tests do not simulate a full campaign played by hand or keyboard input.';
fs.writeFileSync(path.join(d,'native-test.json'),JSON.stringify(report,null,2)+'\n');
console.log('Full regression recorded in Design/native-test.json');
