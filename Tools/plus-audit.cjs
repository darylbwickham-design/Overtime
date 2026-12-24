'use strict';
// Run with Node from any directory. Input snapshots stay untouched.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const assert=require('node:assert/strict'), root=path.resolve(__dirname,'../../..');
const fingerprints={};
function read(file){
  const bytes=fs.readFileSync(path.join(root,file));
  fingerprints[file]=crypto.createHash('sha256').update(bytes).digest('hex');
  return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''));
}
const uniq=a=>[...new Set(a)], values=Object.values, keys=Object.keys;
const index=a=>Object.fromEntries(a.map(x=>[x.id,x]));
const game=x=>x?.classPath?.startsWith('/Game/FactoryGame/');
const count=(arr,f)=>arr.filter(f).length;
const histogram=arr=>Object.fromEntries(uniq(arr).sort((a,b)=>a-b).map(k=>[k,arr.filter(n=>n===k).length]));
const sum=a=>a.reduce((s,n)=>s+n,0);
const plus=read('output/Highwater/plus-index.json'), archive='research/satisfactory-plus/';
const meta=read(archive+'meta.json'),book=read(archive+'book-data.json');
function dataset(name){
  const data=read(archive+'modeler-catalog/'+name+'.json');
  assert.equal(data.dataVersion,plus.v);
  return data[name]??data;
}
const part=index(dataset('parts')), machine=index(dataset('machines')), special=dataset('special');
const progress=index(dataset('progression'));
const catalog=dataset('recipes'), visible=catalog.filter(r=>!r.excludedFromModeler), ordinary=visible.filter(r=>!r.assemblyId);
const docs=process.env.HW_DOCS||'D:/Program Files/steam/steamapps/common/Satisfactory/CommunityResources/Docs/en-US.json';
const stockDb=fs.existsSync(docs)?require('./database.cjs'):null;
if(stockDb)fingerprints['Satisfactory/CommunityResources/Docs/en-US.json']=crypto.createHash('sha256').update(fs.readFileSync(docs)).digest('hex');
const codegenFile='mods/Highwater33/Tools/codegen.cjs',codegen=fs.readFileSync(path.join(root,codegenFile),'utf8');
const remapSmelter=codegen.includes("key==='SmelterMk1'?'FoundryMk1':key");
fingerprints[codegenFile]=crypto.createHash('sha256').update(codegen).digest('hex');
assert.equal(catalog.length,plus.n);
assert.equal(visible.length,plus.rr.length);
assert.equal(ordinary.length,plus.plain);
const ports=(r,d)=>uniq(r.ports.filter(p=>p.direction===d&&p.partId).map(p=>p.partId));
function plusID(name){
  const found=values(part).filter(x=>x.name===name);
  assert.equal(found.length,1,name);
  return found[0].id;
}
const active=ordinary.map(r=>({
  id:r.id,n:r.name,i:ports(r,'input'),o:ports(r,'output'),b:r.producerIds,
  extra:r.alternate,event:r.events.length>0,pack:r.producerIds.some(k=>machine[k].name==='Packager'),
  vanilla:game(r),tier:r.progressionIds.length?Math.min(...r.progressionIds.map(k=>progress[k]?.tier??0)):0
}));
const plusData={
  all:active, iron:plusID('Iron Ingot'), title:k=>part[k].name, vanilla:k=>game(part[k]),producer:k=>game(machine[k]),
  buildings:values(machine).map(m=>({id:m.id,n:m.name,i:uniq(m.cost.map(t=>t.partId)),vanilla:game(m)})),
  orders:book.elevator.map(e=>({n:e.name,targets:e.cost.map(k=>plusID(k.name))})),
  source:new Set([...special.resourceSources.flatMap(m=>m.resourceIds),plusID('Air'),plusID('Toxic Air')]),
  scope:{dataset:plus.v,exportTime:meta.timestamp,mods:meta.loadedMods.map(x=>x.name+' '+x.version),
    records:catalog.length,modelerRows:visible.length,assemblies:visible.length-ordinary.length,
    ordinary:ordinary.length,multiOutputPortRows:plus.multi,hubRows:plus.hub.length,mamRows:plus.mam.length,
    listedAlternates:plus.alts.length,directMAM:count(plus.alts,x=>x[2]==='Direct MAM'),mapNodes:plus.nodes.length}
};
function highwater(h,stock=[]){
  const canon=k=>Object.hasOwn(h.raw,k)?h.raw[k].split('/').pop().replace(/_C$/,'')+'_C':k;
  const bill=x=>uniq(keys(x||{}).map(canon));
  const rawIds=new Set(keys(h.raw).map(canon));
  const native=k=>rawIds.has(canon(k))||/^Desc_/.test(k);
  const label=Object.fromEntries([...keys(h.raw).map(k=>[canon(k),k]),...h.items.map(x=>[x.n,x.title||x.n])]);
  const jobs=stock.filter(s=>s.kind==='recipe'&&!s.build);
  const builds=stock.filter(s=>s.kind==='recipe'&&s.build);
  const milestones=stock.filter(s=>s.kind==='schematic');
  const research=new Set(h.schematics.filter(s=>s.t===0).map(s=>s.id));
  const unlock=index(h.schematics);
  const host=x=>x.startsWith('Build_')?x:'Build_'+(remapSmelter&&x==='SmelterMk1'?'FoundryMk1':x)+'_C';
  const rows=h.recipes.map(r=>({
    id:r.id,n:r.title||r.name,i:bill(r.i),o:bill(r.o),
    b:uniq([r.native?host(r.native):r.machine,...(r.also?[host(r.also)]:[])]),
    extra:research.has(r.gate)||!!r.alternate,tier:unlock[r.gate]?.tier??unlock[r.gate]?.t??0,
    pack:/^(Pack|Open)(Hoistcrate|Compressorskid)$/.test(r.id),vanilla:false
  }));
  const bridges=jobs.map(r=>{
    const ref=stockDb?.plans[r.id];
    assert(r.o||ref,'Set HW_DOCS to the game CommunityResources/Docs/en-US.json. Missing output for '+r.id);
    return {id:r.id,n:r.title||r.id,i:bill(r.i),o:bill(r.o||ref.o),
      b:(r.at||ref?.at||[]).filter(k=>k.startsWith('Build_')),vanilla:true,extra:!!r.alternate};
  });
  const buildings=[...h.buildings.map(x=>({id:x.n,n:x.title||x.n,i:bill(x.i),vanilla:false})),
    ...builds.map(x=>({id:(keys(stockDb?.plans[x.id]?.o||{})[0]||x.id).replace(/^Desc_/,'Build_'),n:x.title||x.id,i:bill(x.i),vanilla:true}))];
  const vanillaItemIds=uniq([...rawIds, ...bridges.flatMap(x=>x.i.concat(x.o)).filter(native)]);
  // Stock intermediates that actually have a manufacturing route must earn their depth.
  const source=new Set(vanillaItemIds.filter(k=>!bridges.some(r=>r.o.includes(k))||k==='Desc_Water_C'));
  if(label.Cassiterite)source.add('Cassiterite');
  const stockUses=h.items.map(x=>{
    const using=list=>list.filter(y=>y.i?.[x.n]).map(y=>y.title||y.id);
    return {item:x.title||x.n,manufacturing:using(jobs),construction:using(builds),milestones:using(milestones)};
  }).filter(x=>x.manufacturing.length||x.construction.length||x.milestones.length);
  return {
    all:[...rows,...bridges],buildings,source,liquids:new Set(h.fluids.map(canon)),vanilla:native,producer:k=>k.startsWith('Build_'),
    stockChanges:stockDb?changes(h,stock,canon):undefined,
    stockUses,
    title:k=>stockDb?.by[k]?.mDisplayName||label[k]||k,
    iron:bridges.some(r=>r.o.includes('Desc_IronIngot_C'))?'Desc_IronIngot_C':'Iron',
    orders:h.phases.map(e=>({n:e.n,targets:bill(e.i)})),
    scope:{customRecipes:h.recipes.length,customItems:h.items.length,customBuildings:h.buildings.length,
      customRecipesAlsoOnStockMachines:count(h.recipes,r=>r.also&&!r.native),
      customRecipesOnlyOnStockMachines:count(h.recipes,r=>r.native),
      hubRows:count(h.schematics,s=>s.t>0),researchRows:count(h.schematics,s=>s.t===0),
      stockProduction:jobs.length,stockConstruction:builds.length,stockMilestones:milestones.length,
      customItemsUsedByStock:stockUses.length,
      stockMilestonesUsingCustom:count(milestones,x=>bill(x.i).some(k=>!native(k))),
      stockRecipesWithCustomInputs:count(bridges,x=>x.i.some(k=>!native(k))),
      stockRecipesWithCustomOutputs:count(bridges,x=>x.o.some(k=>!native(k)))}
  };
}

function changes(h,stock,canon){
  const normalize=bill=>{
    const amounts={};
    for(const [k,n] of Object.entries(bill)){
      const id=canon(k);
      amounts[id]=(amounts[id]||0)+n*(h.fluids.includes(k)?1000:1);
    }
    return amounts;
  };
  const signature=bill=>JSON.stringify(Object.entries(bill).sort(([a],[b])=>a.localeCompare(b)));
  const rows=stock.map(x=>{
    const ref=(x.kind==='schematic'?stockDb.steps:stockDb.plans)[x.id];
    assert(ref&&ref.path===x.path,'Unmatched stock path '+x.path);
    const edits=[];
    if(x.i&&signature(ref.i)!==signature(normalize(x.i)))edits.push(x.kind==='schematic'?'cost':'ingredients');
    if(x.o&&signature(ref.o)!==signature(normalize(x.o)))edits.push('products');
    if(x.s!==undefined&&ref.s!==x.s)edits.push('duration');
    if(x.grant)edits.push('grant');
    return {id:x.id,title:ref.title,kind:x.kind==='schematic'?'milestones':x.build?'construction':'manufacturing',edits};
  });
  assert.equal(rows.length,uniq(rows.map(r=>r.id)).length,'Duplicate change records');
  const category=k=>{
    const items=rows.filter(x=>x.kind===k);
    return {targets:items.length,changed:count(items,x=>x.edits.length>0),
      changesByField:Object.fromEntries(uniq(items.flatMap(x=>x.edits)).map(field=>[field,count(items,x=>x.edits.includes(field))])),
      byCombination:Object.fromEntries(uniq(items.map(x=>x.edits.join('+')||'unchanged')).map(label=>[label,items.filter(x=>(x.edits.join('+')||'unchanged')===label).map(x=>x.id)]))};
  };
  return {manufacturing:category('manufacturing'),construction:category('construction'),milestones:category('milestones')};
}

function includingStock(data,traceOrders=false){
  const patched=new Set(data.all.map(r=>r.id));
  const recipes=values(stockDb.plans).filter(p=>!p.build&&!patched.has(p.id)&&
    !stockDb.by[p.id].mRelevantEvents&&!/Alternate/i.test(p.path)&&!/^Unpackage|^Alternate:/i.test(p.title)&&p.at.some(k=>k.startsWith('Build_')));
  const rows=recipes.map(p=>({id:p.id,n:p.title,i:keys(p.i),o:keys(p.o),b:p.at.filter(k=>k.startsWith('Build_')),vanilla:true}));
  const source=new Set(keys(stockDb.pathOf).filter(k=>stockDb.pathOf[k].includes('/RawResources/')&&!k.includes('Packaged')));
  if(data.source.has('Cassiterite'))source.add('Cassiterite');
  const tier=new Map();
  for(const s of values(stockDb.steps))for(const id of s.grants)tier.set(id,Math.min(s.tier||0,tier.get(id)??Infinity));
  const all=[...data.all.filter(x=>!x.extra&&!x.event),...rows].map(r=>({...r,tier:r.tier??tier.get(r.id)??0}));
  const iron=all.filter(x=>x.i.includes(data.iron));
  const stockSources=new Set([...source].filter(k=>k!=='Cassiterite'));
  return {
    additionalRecipes:rows.length,
    nonPackingBaseIronConsumers:iron.filter(x=>!x.pack).map(r=>r.n).sort(),
    graph:branches(all.filter(r=>r.i.length&&r.o.length&&!r.pack&&!r.b.includes('Build_Packager_C')),source),
    orders:orders({...data,source},all),
    vanillaExtractionOnly:orders({...data,source:stockSources},all,false,true,traceOrders)
  };
}

function compatible(data){
  // Empirical lower bound on slot support from official recipes. This cannot prove in-game routing.
  const limits={};
  function need(i,o){
    const fluid=k=>stockDb.fluid(k)||data.liquids?.has(k);
    return [i,o].flatMap(list=>[count(list,k=>!fluid(k)),count(list,fluid)]);
  }
  for(const p of values(stockDb.plans))for(const id of p.at.filter(k=>k.startsWith('Build_'))){
    const slots=need(keys(p.i),keys(p.o));
    limits[id]=slots.map((n,i)=>Math.max(n,limits[id]?.[i]||0));
  }
  const review=[],mapped={};
  for(const x of data.all)for(const id of x.b.filter(data.producer)){
    const required=need(x.i,x.o);
    (mapped[id]??=[]).push(x.id);
    if(!limits[id]||required.some((n,i)=>n>limits[id][i]))review.push({id:x.id,producer:id,required,observed:limits[id]});
  }
  return {mapped,review};
}

function branches(rows,source){
  const made=uniq(rows.flatMap(r=>r.o)).filter(k=>!source.has(k));
  const consumers=made.map(k=>count(rows,r=>r.i.includes(k)&&r.o.some(x=>x!==k)));
  const suppliers=made.map(k=>count(rows,r=>r.o.includes(k)&&!r.i.includes(k)));
  const multi=rows.filter(r=>r.o.length>=2);
  const direct=new Map(made.map(k=>[k,new Set(rows.filter(r=>r.i.includes(k)).flatMap(r=>r.o).filter(x=>k!==x&&!source.has(x)))]));
  const reachable=new Map(made.map(k=>[k,new Set(direct.get(k))]));
  for(const links of reachable.values())for(const k of links)for(const x of direct.get(k))links.add(x);
  return {
    processes:rows.length,outputsExcludingResources:made.length,
    distinctInputsPerProcess:histogram(rows.map(r=>r.i.length)),
    distinctOutputsPerProcess:histogram(rows.map(r=>r.o.length)),
    productionRoutesPerProduct:histogram(suppliers),consumingRecipesPerProduct:histogram(consumers),
    productsWithMultipleSuppliers:count(suppliers,n=>n>1),productsWithMultipleConsumers:count(consumers,n=>n>1),
    productDependencyEdges:sum([...direct.values()].map(s=>s.size)),
    productsOnPotentialCycles:count(made,k=>reachable.get(k).has(k)),
    joinsOfThreeOrMore:count(rows,r=>r.i.length>=3),multiOutput:multi.length,
    multiOutputWithTwoUsedElsewhere:count(multi,r=>count(r.o,k=>rows.some(s=>r!==s&&s.i.includes(k)))>=2)
  };
}

// Earliest possible layer in an AND/OR recipe graph. Empty external inputs get depth zero.
// Every chosen supplier has strictly shallower dependencies. Returned matter cannot create itself.
function routes(rows,source){
  const depth=new Map(source.map(k=>[k,0])),maker=new Map();
  const d=k=>depth.get(k)??Infinity;
  let changed=true;
  while(changed){
    changed=false;
    for(const r of rows){
      const level=1+Math.max(0,...r.i.map(d));
      for(const k of r.o)if(level<d(k)){depth.set(k,level);changed=true}
    }
  }
  const weight=r=>sum(r.i.map(d));
  for(const r of [...rows].filter(x=>x.i.every(k=>isFinite(d(k)))).sort((a,b)=>weight(a)-weight(b)||(a.id<b.id?-1:1))){
    for(const k of r.o)if(!maker.has(k)&&d(k)===1+Math.max(0,...r.i.map(d)))maker.set(k,r);
  }
  return {d,maker};
}
function orders(data,rows,allowExternal=true,tierLimit=false,traceOrders=false){
  // Pin the set of valid external inputs before applying tier cutoffs.
  const products=new Set(rows.flatMap(x=>x.o));
  const external=new Set(rows.flatMap(x=>x.i).filter(k=>!products.has(k)&&!data.source.has(k)));
  const source=[...data.source,...(allowExternal?external:[])];
  const unrestricted=tierLimit?null:routes(rows,source);
  const earlier=new Set(), previousTargets=new Set();
  return data.orders.map((e,j)=>{
    const maxTier=tierLimit?Math.min(9,2*j+2):undefined;
    const {d,maker}=unrestricted??routes(rows.filter(r=>r.tier<=maxTier),source);
    const seen=new Set(),jobs=new Set(),chain=k=>{
      const r=maker.get(k);
      if(!r||!r.i.length)return [data.title(k)];
      const prev=r.i.find(q=>d(q)===d(k)-1);
      return [...chain(prev),data.title(k)];
    };
    function visit(k){
      if(seen.has(k))return;
      seen.add(k);
      const r=maker.get(k);
      if(r){jobs.add(r);r.i.forEach(visit)}
    }
    e.targets.forEach(visit);
    const names=a=>[...a].map(data.title).sort();
    const target=[...e.targets].sort((a,b)=>d(b)-d(a))[0];
    const row={
      phase:j+1,name:e.n,maxTier,depth:isFinite(d(target))?d(target):null,depthByDelivery:Object.fromEntries(e.targets.map(k=>[data.title(k),isFinite(d(k))?d(k):null])),
      deepestChain:isFinite(d(target))?chain(target):null,
      recipesInOnePlan:jobs.size,recipesReusedFromEarlierOrders:count([...jobs],x=>earlier.has(x.id)),
      priorDeliverablesStillNeeded:names([...seen].filter(k=>previousTargets.has(k))),
      ingredientsSharedByTwoOrMoreRecipes:names([...seen].filter(k=>d(k)>0&&count([...jobs],r=>r.i.includes(k))>1)),
      resources:names([...seen].filter(k=>data.source.has(k))),assumedInputs:names([...seen].filter(k=>external.has(k)))
    };
    // Keep the archived audit stable. The catalogue can request the exact
    // producer chosen for each material, including multi-product recipes.
    if(traceOrders)row.trace={
      targets:e.targets,
      resources:[...seen].filter(k=>data.source.has(k)),
      producer:Object.fromEntries([...seen].filter(k=>maker.has(k)).map(k=>[k,maker.get(k).id])),
      jobs:[...jobs].sort((a,b)=>Math.max(0,...a.i.map(d))-Math.max(0,...b.i.map(d))||
        (a.id<b.id?-1:a.id>b.id?1:0))
    };
    for(const r of jobs)earlier.add(r.id);
    for(const k of e.targets)previousTargets.add(k);
    return row;
  });
}

function audit(data){
  const {all,buildings,vanilla,title,iron,source}=data;
  const process=all.filter(r=>r.i.length&&r.o.length&&!r.pack&&!r.event);
  const base=process.filter(r=>!r.extra);
  const nativeBuildings=buildings.filter(b=>b.vanilla&&b.i.length);
  const linked=nativeBuildings.filter(b=>b.i.some(k=>!vanilla(k)));
  const hosts=uniq(process.flatMap(r=>r.b));
  const nativeHosts=hosts.filter(data.producer);
  const mix=r=>r.i.some(vanilla)&&r.i.some(k=>!vanilla(k));
  const route=rs=>({
    recipesMaking:rs.filter(r=>r.o.includes(iron)).map(r=>r.n).sort(),
    recipesConsuming:rs.filter(r=>r.i.includes(iron)).map(r=>r.n).sort(),
    directProducts:uniq(rs.filter(r=>r.i.includes(iron)).flatMap(r=>r.o)).map(title).sort()
  });
  return {
    scope:data.scope,base:branches(base,source),withOptions:branches(process,source),
    iron:{name:title(iron),base:route(base),withOptions:route(process)},
    integration:{
      registeredProducerClasses:hosts.length,factoryGameProducers:nativeHosts.length,
      recipesOnFactoryGameProducers:count(process,r=>r.b.some(data.producer)),
      recipesWithFactoryGamePath:count(process,r=>r.vanilla),
      recipesUsingFactoryGameIngredients:count(process,r=>r.i.some(vanilla)),
      recipesMixingFactoryGameAndModIngredients:count(process,mix),
      recipesMakingFactoryGameProducts:count(process,r=>r.o.some(vanilla)),
      recipesMakingFactoryGameProductsFromModInputs:count(process,r=>r.o.some(vanilla)&&r.i.some(k=>!vanilla(k))),
      factoryGameBuildingsWithCostsInDataset:nativeBuildings.length,
      factoryGameBuildingsCostingModItems:linked.length,
      factoryGameProductionBuildingsCostingModItems:count(linked,b=>nativeHosts.includes(b.id)),
      factoryGameConstructionExamples:linked.filter(b=>/Conveyor Splitter|Coal-Powered Generator|Railway$|Manufacturer$|Space Elevator|Constructor$|Assembler$/.test(b.n)).slice(0,10).map(b=>[b.n,b.i.map(title)]),
      customBuildingsCostingFactoryGameItems:count(buildings,b=>!b.vanilla&&b.i.some(vanilla))
    },
    orders:orders(data,all.filter(r=>r.o.length&&!r.extra&&!r.event&&!r.n.startsWith('Unpackage'))),
    atOrderTier:data===plusData?orders(data,all.filter(r=>r.o.length&&!r.extra&&!r.event&&!r.n.startsWith('Unpackage')),true,true):undefined,
    stockMachineCheck:stockDb&&data!==plusData?compatible(data):undefined,
    stockChanges:data.stockChanges,
    customItemsInStockBills:data.stockUses,
    includingStockProduction:stockDb&&data!==plusData?includingStock(data):undefined
  };
}

// A single normalized stream makes yield comparable despite different machine clocks.
function ironTrials(h){
  const line=(label,start,output,steps)=>{
    const stock={[start]:60},rates=[];
    for(const {n,i,o} of steps){
      const key=keys(i).find(k=>stock[k]>0);
      assert(key,'Missing stream into '+n);
      const multiplier=stock[key]/i[key];
      for(const [k,v] of Object.entries(i))stock[k]=(stock[k]||0)-multiplier*v;
      for(const [k,v] of Object.entries(o))stock[k]=(stock[k]||0)+multiplier*v;
      rates.push(n);
    }
    const other=negative=>Object.fromEntries(Object.entries(stock).filter(([k,v])=>k!==output&&(negative?v<0:v>0)).map(([k,v])=>[k,Math.abs(v)]));
    return {label,steps:rates,extraInputs:other(true),ironIngots:stock[output],sideStreams:other(false)};
  };
  const p=(label,...steps)=>line(label,'Siterite Ore','Iron Ingot',steps.map(n=>{
    const r=plus.rr.find(x=>x.n===n);
    const bill=a=>Object.fromEntries(a.map(([k,v])=>[k,v]));
    return {n,i:bill(r.i),o:bill(r.o)};
  }));
  const w=(label,...steps)=>line(label,'Banded ore','Iron',steps.map(id=>{
    const r=h.recipes.find(x=>x.id===id);
    return {n:r.title,i:r.i,o:r.o};
  }));
  return {
    scope:'Per minute for 60 units of the respective starting ore. Liquids and gases in m³. These are selected continuous streams with enough machines, no startup losses, no recirculation and no miner attachments. The gangue from every step is included. Highwater tin fines are smelted here.',
    plus:[
      p('Direct','Crushed Siterite','Impure Iron Ingot'),
      p('Sort','Crushed Siterite','Crushed Iron','Iron Ingot','Tin Ingot'),
      p('Sort and cast','Crushed Siterite','Crushed Iron','Molten Iron','Cast Iron Ingot','Tin Ingot'),
      p('Wash','Washed Iron','Iron Ingot'),
      p('Wash and cast','Washed Iron','Molten Iron','Cast Iron Ingot')
    ],
    highwater14:[
      w('Direct','Crush','Directiron'),
      w('Sort','Crush','Gravitysplit','Richironsmelt','Recoveredtin'),
      w('Sort and cast','Crush','Gravitysplit','Liquidiron','Continuousiron','Recoveredtin')
    ]
  };
}

function plusExamples(){
  const ore=special.resourceSources.flatMap(x=>x.modularMinerProfiles).find(x=>x.resourceId===plusID('Siterite Ore'));
  const matched=names=>names.map(name=>{
    const rows=plus.rr.filter(x=>x.n===name);assert.equal(rows.length,1,name);
    const r=rows[0], bill=lines=>lines.map(([k,n,f])=>[k,n,f?'m³/min':'items/min']);
    return {recipe:r.n,machine:r.b,unlock:r.u,inputs:bill(r.i),outputs:bill(r.o)};
  });
  const examples=['Conveyor Belt Mk.1','Conveyor Splitter','Constructor','Assembler','Coal-Powered Generator','Railway','Manufacturer','Space Elevator'];
  return {
    ironUnlocks:plus.hub.filter(x=>['Hub Upgrade 4','Ore Sorting','Modular Miner: Smelting Module','Advanced Melting & Casting','Basic Ore Washing'].includes(x[1])).map(x=>x.slice(0,2)),
    ironStages:matched(['Crushed Siterite','Impure Iron Ingot','Impure Tin Ingot','Crushed Iron','Iron Ingot','Washed Iron','Molten Iron','Cast Iron Ingot']),
    minerOptions:ore.wasteVariants.map(v=>({role:v.role,products:ports(catalog.find(x=>x.id===v.recipeId),'output').map(plusData.title)})),
    firstOrder:matched(['Iron Wire','Rotor','Bronze Ingot','Reinforced Iron Plate','Smart Plating','Modular Frame']),
    vanillaConstruction:values(machine).filter(x=>game(x)&&examples.includes(x.name)).map(x=>({building:x.name,path:x.classPath,cost:x.cost.map(y=>[part[y.partId].name,y.amount,game(part[y.partId])?'FactoryGame':'mod'])}))
  };
}
// Only compare identical recipe asset paths. A new mod recipe can replace an
// absent stock recipe without inheriting its ID. Omission is not a measured edit.
function compareBills(){
  if(!stockDb)return {unavailable:'Supply HW_DOCS to compare against stock recipe paths.'};
  const byPath=new Map(values(stockDb.plans).map(x=>[x.path.split('.')[0],x]));
  const rows=catalog.filter(r=>r.className==='FGRecipe'&&game(r)&&byPath.has(r.classPath));
  const sorted=b=>JSON.stringify(Object.entries(b).sort(([a],[b])=>a.localeCompare(b)));
  const compared=rows.map(r=>{
    const v=byPath.get(r.classPath);
    const bill={};
    for(const t of r.ports.filter(x=>x.direction==='input')){
      const p=part[t.partId];
      const k=game(p)?p.classPath.split('/').pop()+'_C':p.classPath;
      assert(Number.isFinite(+t.amount));
      bill[k]=(bill[k]||0)+Number(t.amount);
    }
    return {id:v.id,title:r.name,construction:v.build,stock:v.i,plus:bill,changed:sorted(bill)!==sorted(v.i)};
  });
  const samples=new Set(['Constructor','Assembler','Smelter','Manufacturer','Conveyor Splitter','Space Elevator','Railway','Conveyor Belt Mk.1','Coal-Powered Generator','Iron Plate']);
  const describe=rows=>({matchingAssetPaths:rows.length,differentIngredientBills:count(rows,r=>r.changed),withNonFactoryGameIngredient:count(rows,r=>keys(r.plus).some(k=>k.startsWith('/')))});
  return {
    caution:'Compare the local CommunityResources item bills to the archived mod stack. Their versions differ. Results identify differences across snapshots and cannot attribute every edit to Plus. This includes build variants and recipes hidden in the modeler.',
    construction:describe(compared.filter(r=>r.construction)),other:describe(compared.filter(r=>!r.construction)),
    examples:compared.filter(r=>samples.has(r.title))
  };
}
function summary(x){
  const whole=x.includingStockProduction;
  const base=whole?.graph||x.base,orders=whole?.vanillaExtractionOnly||x.atOrderTier||x.orders;
  return {
    baseTransformations:base.processes,withCoProducts:base.multiOutput,
    distinctProducts:base.outputsExcludingResources,
    withMultipleMakers:base.productsWithMultipleSuppliers,withMultipleConsumers:base.productsWithMultipleConsumers,
    threeOrMoreInputs:base.joinsOfThreeOrMore,dependencyPairs:base.productDependencyEdges,
    iron:x.iron.name,directIronConsumers:whole?.nonPackingBaseIronConsumers.length??x.iron.base.recipesConsuming.length,
    orderDepth:orders.map(o=>o.depth),recipesUsed:orders.map(o=>o.recipesInOnePlan),
    sharedIngredients:orders.map(o=>o.ingredientsSharedByTwoOrMoreRecipes.length),
    reusedRecipes:orders.map(o=>o.recipesReusedFromEarlierOrders),
    unpricedExternalInputs:uniq(orders.flatMap(o=>o.assumedInputs))
  };
}
function run(){
  const h14=read('mods/Highwater/Design/campaign.json');
  const report={
    reproduce:'node mods/Highwater33/Tools/plus-audit.cjs (set HW_DOCS to CommunityResources/Docs/en-US.json if needed)',
    scope:stockDb?'Comparison includes untouched stock production alongside Highwater. Plus reflects an archived stack with other mods enabled. Each order uses one low-depth route at the corresponding tier. Highwater uses only vanilla resources. Plus treats the listed biological inputs as external.':'Game Docs absent. Highwater numbers omit untouched stock production.',
    comparison:{},
    method:[
      'The Plus snapshot includes all loaded integrations. Under measured, the primary Highwater metrics cover additions and patches. The comparison table uses includingStockProduction for Highwater when local game Docs are available. Untouched vanilla construction is outside both Highwater data sets.',
      'Plus uses K-Mods part IDs. Two distinct Steam classes share a label. Source inputs come from resourceSources and air collectors. Highwater uses campaign material keys and vanilla raw inputs. The graph treats an ingredient with no supplied producer as external and lists it under assumedInputs when used.',
      'The ordinary Plus count omits special assemblies. Both process sets exclude empty inputs or outputs, event rows, and packaging. Base also omits Plus alternate flags and Highwater research recipes. Multi-output counts distinct products. One consumer is a recipe taking that product and making at least one different product.',
      'Dependency edges link a non-resource ingredient to a different non-resource product. A potential cycle means a path back to that item through two or more products. Such loops may involve competing recipes and do not imply balanced recycling.',
      'Delivery trees include forward packing for packaged ingredients and processes without inputs such as Excited Photonic Matter. Unpacking, alternate recipes, research-only routes, seasonal recipes and assembly variants remain out of scope.',
      'In includingStockProduction, Highwater also includes the untouched, non-seasonal and non-alternate production rows from the supplied game Docs. Base machines are selected by Build_ producer IDs. Only unpackaged RawResources and cassiterite are free mining or pumping inputs. Use this section for comparisons with the whole Plus export.',
      'The separate vanillaExtractionOnly test permits only unpackaged stock RawResources. It excludes cassiterite and all external products, including biomass gathered by the player. A null depth flags a delivery with no such route. This test and Plus atOrderTier additionally cap each recipe at tiers 2, 4, 6, 8 and 9 respectively. Earliest recorded grant wins. An unknown grant has no tier restriction. These estimates omit building unlocks, alternate grant conditions and construction costs.',
      'Stock change counts are exact class path matches to CommunityResources. Compare bills after merging aliases and converting m³ to litres. Grants count separately from payment changes. The machine check compares input solids, input fluids, output solids and output fluids against maxima observed on official recipes. A review flag requires investigation, while a clean result cannot establish runtime transfer.',
      'Depth is the minimum number of sequential processes assuming parallel preparation of ingredients. Select the producer with lowest maximum ingredient depth, then lowest sum of ingredient depths and lowest ID. For each order, combine the chosen dependency trees. Count each recipe once, irrespective of runs. Reuse means also present in any previous order.',
      'These are structural depths within each selected graph. Rows outside the tier checks ignore unlock order. The estimates omit quantities, transport, inventories, machine build costs and co-product balances. One solution can minimize sequential depth without minimizing total recipes or machine count.',
      'FactoryGame means a class path under /Game/FactoryGame/, or a Highwater raw descriptor or stock edit. Class paths identify links, not proof of which mod changed costs. Producer counts require an explicit producer. Construction counts include variants with costs. Multiple output ports can represent a single product.'
    ],
    measured:{plus:audit(plusData),highwater14:audit(highwater(h14))},
    plusExamples:plusExamples(),ironTrials:ironTrials(h14),comparedWithGameDocs:compareBills(),
    publicSources:[
      ['Official mod listing','https://ficsit.app/mod/SatisfactoryPlus'],
      ['K-Mods data sets, exports and mod combinations','https://docs.k-mods.com/production-modeler/game-data/'],
      ['K-Mods assembly and extractor rules','https://docs.k-mods.com/production-modeler/special-buildings/'],
      ['Blender port counts','https://satisfactory.wiki.gg/wiki/Blender'],
      ...book.sources.slice(2,10)
    ],
    playerReports:{
      limits:'A purposive sample of public Reddit discussions, selected for specific factory decisions. Posters self-select and may play different releases. Comments illustrate individual experiences only. No prevalence, difficulty ranking or playtime estimate can be inferred.',
      accounts:[
        ['A Phase 2 builder enjoyed making each resource stream useful and still had leftover cold slag.','https://www.reddit.com/r/SatisfactoryGame/comments/1rs1583/phase_2_raw_material_processing_facility/'],
        ['One sorting plant supplied glass, batteries and future electromagnetic control rods. Its builder enjoyed rediscovery and also described exhaustion.','https://www.reddit.com/r/SatisfactoryGame/comments/1v151k4/sf_wip/'],
        ['A player planning 20 motors per minute shared the complexity. A respondent described how existing byproducts change the preferred route.','https://www.reddit.com/r/SatisfactoryGame/comments/1rtg52a/satisfactory_plus_is_no_joke/'],
        ['One respondent near Phase 4 completion explicitly enjoyed rebuilding at each unlock.','https://www.reddit.com/r/satisfactory/comments/1wwm927/question/'],
        ['An earlier player disliked the difficulty of balancing ore sorting and looked for a different mod. This predates the measured snapshot.','https://www.reddit.com/r/SatisfactoryGame/comments/1cx3rwp/any_recommendations_for_mods_that_are_like_the/']
      ]
    },
    interpretation:[
      'An iron ingot count hides upstream decisions. A player can choose between sorting and washing before the same smelting recipe, or bypass the smelter with a miner attachment. The count of immediate producers deliberately keeps these separate from the number of process chains.',
      'A useful test of integration is to follow an intermediate into ordinary construction. In the Plus snapshot, Iron Sheet reaches splitters, Steel Bolt reaches rail, and Bronze Frame reaches the elevator itself. In Highwater 1.4, the new items mainly circulate inside a separate set of machines.',
      'For a successor, preserve early sheet and gear lines by adding repeat uses in logistics and later assemblies. Make separator byproducts useful before offering wet processing. Test whether players can name the reason for switching routes.'
    ],
    sha256:fingerprints
  };
  const prior=read('mods/Highwater2/Design/campaign.json');
  report.measured.highwater2=audit(highwater(prior,prior.stock));
  const folder='mods/Highwater33/Design/',v2=read(folder+'campaign.json');
  const stock=fs.existsSync(path.join(root,folder+'stock.json'))?read(folder+'stock.json'):(v2.stock||[]);
  if(v2.stock)assert.deepEqual(stock,v2.stock,'Rebuild stock.json and campaign.json together');
  if(stock.length||JSON.stringify(h14)!==JSON.stringify(v2))report.measured.highwater3=audit(highwater(v2,stock));
  for(const [key,x] of Object.entries(report.measured)){
    const s=report.comparison[key]=summary(x);
    assert.equal(x.orders.length,5,key);
    for(const o of [...x.orders,...(x.includingStockProduction?.orders||[])])assert(o.deepestChain,key+' cannot resolve '+o.name);
    console.log(key,s.baseTransformations,'processes,',s.directIronConsumers,'direct iron uses, order sizes',s.recipesUsed);
    if(x.stockMachineCheck?.review.length)console.warn('Check producer input and output limits',x.stockMachineCheck.review);
  }
  fs.writeFileSync(path.join(root,folder+'plus-audit.json'),JSON.stringify(report,null,2)+'\n');
}
if(require.main===module)run();
module.exports={audit,highwater,includingStock};
