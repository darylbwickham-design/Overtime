'use strict';
// Expand the exact Highwater routes used in the Plus comparison. This script
// reads the published audit as a regression check and never regenerates it.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {highwater,includingStock}=require('./plus-audit.cjs');
const campaign=require('../Design/campaign.json');
const stock=require('../Design/stock.json');
const audit=require('../Design/plus-audit.json');
const version=JSON.parse(fs.readFileSync(path.join(__dirname,'../Highwater.uplugin'),'utf8')).VersionName;
const labels={added:'New Highwater recipes',changed:'Changed vanilla recipes',stock:'Unchanged vanilla recipes'};
const method='One production route per delivery, using the same tier limits and lowest-depth producer choices as the Plus comparison. Each recipe is counted once per phase. The union counts it once across all phases. The calculation excludes optional Highwater research, vanilla alternates, construction costs, transport, material quantities and by-product handling. Other routes can use different recipes.';
const materialNames=new Map(),all=new Map();
const added=new Set(campaign.recipes.map(r=>r.id));
const changed=new Set(stock.filter(r=>r.kind==='recipe'&&!r.build).map(r=>r.id));
if(campaign.stock)assert.deepEqual(stock,campaign.stock);
const graph=highwater(campaign,stock);
const rows=includingStock(graph,true).vanillaExtractionOnly;
const reference=audit.measured.highwater3.includingStockProduction.vanillaExtractionOnly;
assert.equal(rows.length,reference.length);
assert.equal(rows.length,campaign.phases.length);

function counts(jobs){
  const result={total:0,added:0,changed:0,stock:0};
  for(const job of jobs){result[job.kind]++;result.total++;}
  return result;
}
const phases=rows.map(({trace,...summary},index)=>{
  assert.deepEqual(summary,reference[index],'Phase route differs from the published audit');
  const {phase,name,maxTier,depth}=summary;
  assert(Number.isFinite(depth)&&!summary.assumedInputs.length);
  const {targets,resources,producer,jobs}=trace;
  const available=new Set(resources),completed=new Set();
  const recipes=jobs.map(r=>{
    const kind=added.has(r.id)?'added':changed.has(r.id)?'changed':'stock';
    assert.equal(kind==='added',!r.vanilla,r.id);
    assert(r.tier<=maxTier&&!r.extra&&!r.event,r.id);
    assert(!completed.has(r.id),'Repeated recipe '+r.id);
    for(const key of r.i){
      assert(available.has(key),'Missing ingredient '+key+' for '+r.id);
      if(producer[key])assert(completed.has(producer[key]),'Producer order '+key);
    }
    const chosen=r.o.filter(k=>producer[k]===r.id);
    assert(chosen.length,'Unused recipe '+r.id);
    chosen.forEach(k=>available.add(k));
    completed.add(r.id);
    const job={id:r.id,name:r.n,kind,inputs:r.i,outputs:r.o};
    if(all.has(r.id))assert.deepEqual(job,all.get(r.id));
    all.set(r.id,job);
    for(const key of [...r.i,...r.o])materialNames.set(key,graph.title(key));
    return job;
  });
  for(const key of targets)assert(available.has(key),'Missing project part '+key);
  assert.equal(recipes.length,summary.recipesInOnePlan);
  assert.equal(recipes.length,audit.comparison.highwater3.recipesUsed[index]);
  return {phase,name,maxTier,depth,counts:counts(recipes),targets,resources,producer,recipes};
});
const materials=Object.fromEntries([...materialNames.keys()].sort().map(k=>[k,materialNames.get(k)]));
const report={version,method,labels,phases,materials,union:counts(all.values())};
if(require.main===module){
  const dest=path.resolve(__dirname,'../Design/phase-detail.json');
  const body=JSON.stringify(report,null,2)+'\n';
  if(process.argv.includes('--check'))assert.equal(fs.readFileSync(dest,'utf8'),body,'Phase detail is stale');
  else fs.writeFileSync(dest,body);
  console.table([...phases.map(p=>({phase:p.phase,...p.counts})),{phase:'Union',...report.union}]);
}
module.exports=report;
