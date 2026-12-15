'use strict';
// Run on the isolated CL588266 lab reports. No access to a live player profile.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {stock,items,schematics,buildings,recipes}=require('./catalog.cjs');
const proof=require('../Design/cross-check.json'),profiles=require('../Design/placement.json'),geometry=require('../Design/geometry.json');
const logs=path.resolve(__dirname,'../../../tmp/HWLogs');
const read=f=>fs.readFileSync(path.join(logs,f),'utf8');
const results=[];
function audit(file,checks){
 const log=read(file+'-stdout.log');
 assert.doesNotMatch(log,/LogHighwater: Error|Fatal error:|Assertion failed:|Unhandled Exception:/,file);
 assert.match(log,/HighwaterCheck orders=5 errors=0/,file);
 assert.match(log,/Highwater dispatch 49 contracts applied/,file);
 for(const re of checks){
  const match=log.match(re);assert(match,file+' missing '+re);
  results.push(match[0]);
 }
}
assert(proof.success&&!proof.issues.length);
assert.equal(new Set(items.map(p=>p.title)).size,items.length);
assert.equal(stock.filter(s=>s.kind==='schematic').length,49);
assert.equal(schematics.filter(s=>!s.t).length,61);
assert.equal(buildings.length,32);assert.equal(profiles.length,32);
assert.equal(Object.keys(geometry).length,920);
assert.equal(recipes.length,457);
const final=process.argv.includes('--clean');
audit('preview700',[/QA geology sites=[1-9]\d+ types=10 unconverted=0 extracted=10\/10 scanner=[1-9]\d* stale=0/,/QA recess belt=9\.387 pipe=8\.000 cm/,/QA previews complete machines=32 belts=73 pipes=41 errors=0/]);
audit('ports700',[/QA surfaces queries=3168 hit=\d+ belowRoofOrOpen=\d+/,/QA belts complete machines=32 belts=73 pipes=41 verified=114 ladders=34 walkways=27 floorHits=81/]);
audit('study700',[/QA research complete studies=61 links=135 grants=147 locked=\d+ available=\d+/]);
audit('mine700',[/QA mine complete heads=2 transfers=1 released=2 ore=\d+ fines=\d+ debited=\d+/]);
audit('walk700',[/QA traverse complete ladders=34 climbs=34 landings=34 snapped=27 built=27 crossed=27/]);
if(final){
 audit('clean700',[/HighwaterCheck retained 1196\/1196 meshes and icons/]);
 assert.doesNotMatch(read('clean700-stdout.log'),/HighwaterLab|QA previews/);
}
console.log(results.join('\n'));
if(final)fs.writeFileSync(path.resolve(__dirname,'../Design/lab7.json'),JSON.stringify({build:'7.0.0',game:588266,tests:results,staticChecks:proof.stats},null,2)+'\n');
