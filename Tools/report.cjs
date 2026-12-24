'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../../..'),tmp=path.join(root,'tmp/HWLogs'),source=path.join(__dirname,'../Design');
const load=name=>fs.readFileSync(path.join(tmp,name+'.log'),'utf8');
const campaign=require('./catalog.cjs'),log=load('production');
function readLog(log){
 for(const s of ['Fatal error:', 'Assertion failed:', 'Unhandled Exception:', 'LogHighwater: Error:', 'Failed to connect conveyor components'])assert(!log.includes(s),s);
 assert(log.includes('Highwater: 1.4.0') && log.includes('Loaded 102 processes, 19 plants, 30 schematics and 5 orders'),'Wrong build or missing recipes');
 // Diagnostic reload exits on readback. The clean reload checks the later retained-art marker in release-check.py.
 if(!log.includes('-HighwaterReadback'))assert(log.includes('HighwaterCheck retained 436/436 meshes and icons'),'Missing assets');
 const entries=log.split(/\r?\n/).filter(l=>l.includes('LogHighwater: Display: ')).map(l=>l.split('LogHighwater: Display: ')[1]);
 for(const s of ['HighwaterCheck orders=5 errors=0','Highwater radio decoded 40/40'])assert(entries.includes(s),s);
 return entries;
}
const lines=readLog(log);
for(let line of ['HighwaterCheck orders=5 errors=0','QA listed=30 owned=30 gun=19 bench=17 processes=102','QA preparations=102 circuits=102','QA output 102/102'])assert(lines.includes(line),line);
const sites=lines.filter(l=>l.startsWith('Tin survey '));
const survey=lines.find(l=>l.startsWith('QA tin extractable'));
assert.equal(survey,'QA tin extractable 8/8');
assert.equal(sites.length,8);
const motion=lines.find(l=>l.startsWith('QA assemblies='));
const rigs=require('../Design/rigs.json');
const expected=campaign.recipes.reduce((total,r)=>{
 const b=campaign.buildings.find(b=>b.n===r.machine);
 return total+rigs[b.id].length+rigs[b.ports[0]>20?'HighMast':'RidgeRotor'].length-2;
},0);
assert(motion.startsWith('QA assemblies='+expected+' '));
assert.match(motion,/moving=[1-9]\d* indicators=204 running=[1-9]\d* missing=0$/);
const trials=lines.filter(l=>l.startsWith('Production trial '));
for(let i=1;i<=5;i++)assert(trials.includes('Production trial '+i+' passed'));
assert(lines.includes('QA deposit 5')&&lines.includes('QA save complete=1'));
const complete=process.argv.includes('--full');
const reload=complete?readLog(load('reload')):[];
const radio=complete?readLog(load('voice')):[];
const board=radio.filter(l=>l.startsWith('QA board '));
if(complete){
 for(const tier of [3,5,7,9]){
  const shown=board.filter(line=>line.includes('Tier '+tier+'    /'));
  assert(shown.some(line=>line.includes('Locked.')&&!line.includes(' in bag')), 'Premature HUB bill, tier '+tier);
  assert(shown.some(line=>!line.includes('Locked.')&&line.includes(' in bag')&&line.includes(' due')), 'Missing HUB bill, tier '+tier);
 }
 assert(board.some(line=>line.includes('Basic Metalworking')&&line.includes('Iron Plate')&&line.includes('Iron Rod')));
}
const cues=radio.filter(l=>l.startsWith('QA cue ')).map(l=>l.slice(7));
const iconChecks=radio.filter(l=>l.startsWith('QA icon check '));
const transport=complete?readLog(load('transport')).filter(l=>l.startsWith('QA transport ')):[];
const prior=complete&&fs.existsSync(path.join(tmp,'transport14-pass1.log'))?readLog(load('transport14-pass1')).filter(l=>l.startsWith('QA transport ')):[];
const endpoint=/^QA transport t=100 beltIron=36 pipeIron=108 ore=0 crush=0 hopper=0 rich=0 molten=0 ladle=\d{1,3}$/;
const transportRuns=[prior,transport].filter(rows=>rows.length).map(samples=>({samples,pass:endpoint.test(samples.at(-1))}));
if(complete){
 assert(radio.includes('QA elevator installed')&&radio.includes('QA radio granted=30 queued=40'));
 assert.deepEqual(cues.slice().sort(),Object.keys(require('../Design/radio.json')).sort());
 assert.deepEqual(iconChecks,[1,2,3,4,5].map(n=>'QA icon check '+n+' 99/99'));
 assert.equal(radio.filter(s=>s.startsWith('QA order test advanced ')).length,4);
 assert(reload.includes('QA restored machines=102 recipes=102 batches=102 powered=102 generators=102 owned=30 tin=8 books=1 trials=31 deposited=5'));
 for(const p of campaign.phases){
  const total=Object.values(p.i).reduce((x,y)=>x+y,0)-(p.index===1?5:0);
  assert(reload.includes('QA paid phase='+p.index+' items='+total+' ready=1'));
 }
 assert(transport.includes('QA transport connected belt=1 pipe=1'));
 assert(transport.at(-1).startsWith('QA transport t=100 '));
}
const phases=lines.filter(l=>l.startsWith('QA phase '));
for(const p of campaign.phases)for(const [n,v] of Object.entries(p.i))assert(phases.includes('QA phase '+p.index+' HWPart'+campaign.items.find(i=>i.n===n).id+' '+v),n);
const access=[...lines,...reload].filter(l=>l.startsWith('QA access '));
if(complete){
 for(let j of [0,1]){
  const prefix='QA access reload='+j+' machines=14/14 ladders=21/21 climb=21/21 dismount=21/21 floor=21/21 route=21/21 entry=14/14 snaps=14/14 compatible=14/14';
  assert(access.some(x=>x.startsWith(prefix)&&x.endsWith('player=1')),access.join('\n'));
 }
 for(const kind of ['Walkway','Catwalk']){
  const snap=access.filter(l=>l.includes('recipe=Recipe_'+kind+'_Straight_C spawned=1 snap=1 aligned=1'));
  assert.equal(new Set(snap.map(l=>l.split('model=')[1])).size,14,kind);
 }
 assert(!access.some(l=>/^QA access (ladder|blocked|check|port|missing)/.test(l)));
}
const summary={
 access,accessNotes:'The fixture sweeps the local Pioneer capsule along each ladder, across each top exit and along each platform. Traces test the floor. It checks registered ladder orientation and snap compatibility for all 14 machine classes with service decks and probes the two stock straight holograms at all 14 sockets. This test does not control the Pioneer or place a permanent walkway.',
 build:'Highwater 1.4.0 / Satisfactory Steam 1.2.6 CL523335 / SML 3.12.1 / CSS87 Win64 Shipping',
 scope:'Automated, muted, offline single-player tests with a development build. Granted schematics, primed inventories and wired separate generators. Two independent lines use a Mk.1 belt and a pipe. Elevator checks use the phase manager directly. Elapsed times are simulation seconds. No manual UI, visual or listening test.',
 radio:lines.find(l=>l.startsWith('Highwater radio decoded ')),motion,
 board,routing:{count:cues.length,cues,iconChecks,caption:radio.find(s=>s.startsWith('QA caption last=')),notes:'A second world built a Space Elevator, granted 30 schematics in tier order with prerequisite checks on and advanced the first four orders. The test invoked the end callback and seeded the five trial thresholds. The production world tested those same thresholds with actual batches. Each order included a forced garbage collection.'},
 trials,productionWindow:lines.filter(l=>l.startsWith('QA flow ')).at(-1),
 persistence:lines.filter(l=>l.startsWith('QA save')||l.startsWith('QA deposit')).concat(reload.filter(l=>l.startsWith('QA restored'))),
 payments:reload.filter(l=>l.startsWith('QA paid phase=')),
 transport,transportRuns,transportNotes:'Only sources were loaded. 36 Iron Ore through an Ore Crusher and Mk.1 conveyor to a Smelting Furnace. 90 Iron Concentrate through an Induction Furnace and a pipeline to a Continuous Caster. Molten and ladle are machine inventory readings in litres. Each attempt is graded against 36 and 108 ingots. A finite load can leave 5999 L in the caster when the next recipe needs 6000 L. Pipe contents are not measured.',
 catalog:lines.filter(l=>l.startsWith('Loaded ')||l.startsWith('HighwaterCheck')||l.startsWith('QA listed')||l.startsWith('QA preparations')),
 phaseCosts:phases,productionSamplesAtFiveSecondIntervals:lines.filter(l=>l.startsWith('QA output ')),sitesCentimetres:sites,resourceCheck:survey,
 art:['bake','cook'].map(k=>load(k).split(/\r?\n/).find(s=>s.includes('Success - 0 error(s)'))),
 plannerCases:require('../Design/checks.json').checks,localTinCases:require('../Design/checks.json').localChecks,mainPath:require('../Design/progression.json').stage
};
assert(summary.art.every(Boolean));
fs.writeFileSync(path.join(source,'native-test.json'),JSON.stringify(summary,null,2)+'\n');
console.log(survey,summary.productionSamplesAtFiveSecondIntervals.at(-1));
if(complete){
 console.log('Transport checks',transportRuns.map(run=>({pass:run.pass,end:run.samples.at(-1)})));
 assert.match(transport.at(-1),endpoint);
}
