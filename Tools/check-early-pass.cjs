'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../../..'),work=path.join(root,'tmp/OTWorkshop6/OTProfiles');
const audit=JSON.parse(fs.readFileSync(path.join(work,'early-pass.json')));
assert.equal(audit.machines.length,16);
assert.equal(new Set(audit.assets).size,audit.assets.length);
let triangles=0;
const checked=[...new Set([...audit.assets,...audit.machines.map(m=>m.body)])];
for(const key of checked){
 const m=JSON.parse(fs.readFileSync(path.join(work,'Raw','SM_'+key+'.json')));
 assert(m.v.length&&m.v.length===m.n.length&&m.v.length===m.uv.length,key);
 for(const p of m.v)assert(p.every(Number.isFinite),key);
 for(const n of m.n)assert(Math.abs(Math.hypot(...n)-1)<.015,key);
 for(const uv of m.uv)assert(uv.length===2&&uv.every(x=>x>0&&x<1),key);
 for(const t of m.tri)assert(t.length===3&&t.every(i=>i>=0&&i<m.v.length),key);
 triangles+=m.tri.length;
}
const code=fs.readFileSync(path.join(root,'mods/OvertimeDev/Source/Highwater/Private/Drive.cpp'),'utf8');
assert(code.includes('Plant->GetIsSignificant()')&&code.includes('WasRecentlyRendered(1.f)'));
assert(code.indexOf('if(DormantVisual)return;')<code.lastIndexOf('for(UHWDrive* D:Followers)'));
const result={machines:audit.machines.length,assets:checked.length,triangles,geometryChecks:'passed',runtimeProfiling:'pending in-game',visualApproval:'pending in-game'};
fs.writeFileSync(path.join(work,'early-checks.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
