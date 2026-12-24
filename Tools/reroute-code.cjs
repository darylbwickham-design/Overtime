'use strict';
const assert=require('node:assert/strict');

// Called after the stock cost/unlock batch. Only the machine slot of an
// existing recipe changes along with its optional Craft Bench slot.
// Preserve the class and all purchases, hard drive and Equipment Workshop grants.
module.exports=function routing({redirects=[],retire=[],buildings}){
 if(!redirects.length&&!retire.length)return '';
 const {plans,steps}=require('./database.cjs');
 const seen=new Set(),grants=new Set(),routes=[];
 const lit=s=>'TEXT('+JSON.stringify(s)+')';
 function check(r,build){
  const plan=plans[r.id];
  assert(plan&&plan.path===r.path&&plan.build===build,'Unexpected recipe '+r.id);
  assert(/^\/Game\/[\w/-]+\.\w+_C$/.test(r.path),'Invalid recipe path '+r.path);
  assert(!seen.has(r.id),'Duplicate route '+r.id);seen.add(r.id);
  return plan;
 }
 for(const r of redirects){
  const plan=check(r,false);
  assert(/^Build_\w+_C$/.test(r.from)&&plan.at.includes(r.from),'Missing producer '+r.id);
  assert(/^[A-Za-z][A-Za-z0-9_]*$/.test(r.to)&&typeof r.to==='string','Invalid destination '+r.id);
  if(buildings)assert(buildings.some(b=>b.id===r.to&&b.ports[0]>0),'Unknown factory '+r.to);
  const migrate=!!(r.workshop||r.fieldOrder);
  assert.equal(plan.at.includes('BP_WorkBenchComponent_C'),migrate,r.id);
  if(r.workshop)assert(buildings.some(b=>b.field&&b.id===r.workshop));
  const field=r.workshop?'AHWPlant'+r.workshop+'::StaticClass()':'nullptr';
  routes.push('{'+lit(r.path)+','+lit(r.from)+',AHWPlant'+r.to+'::StaticClass()'+(migrate?',true,'+field:'')+'}');
 }
 for(const r of retire){
  const plan=check(r,true);
  assert.deepEqual(plan.at,['BP_BuildGun_C'],'Unexpected construction method '+r.id);
  const parents=Object.values(steps).filter(s=>s.grants.includes(r.id));
  assert(parents.length,'No placement grant for '+r.id);
  for(const s of parents)grants.add(s.path);
  routes.push('{'+lit(r.path)+',TEXT("BP_BuildGun_C"),nullptr}');
 }
 return ['{',' const TArray<HWFoundations::FRouteDefinition> RoutingPlans={',
  '  '+routes.join(',\n  '),' };',
  ' const TArray<const TCHAR*> RoutingGrants={'+[...grants].map(lit).join(',')+'};',
  ' if(!HWFoundations::ApplyRoutes(World, RoutingPlans, RoutingGrants)) return;',
  '}'].join('\n ');
};
