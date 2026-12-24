'use strict';
const d=require('./catalog.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const steps=d.schematics,orders=steps.filter(s=>s.works).sort((a,b)=>a.t-b.t),machine=id=>d.buildings.find(b=>b.id===id);
const aliases={Wire:'Desc_Wire_C','Iron Rod':'Desc_IronRod_C',Desc_Wood_C:'Wood'};
const name=k=>d.items.find(i=>i.n===k)?.title||d.industrialProducts.find(i=>i.source===(aliases[k]||k))?.title||aliases[k]||k;
const bill=obj=>Object.entries(obj).map(([k,v])=>v+' '+name(k)).join(', ');
const title=id=>steps.find(s=>s.id===id).title;
const starter=steps.find(s=>s.id==='WorksTimber'),kit={};
for(const cost of [starter.i,...starter.builds.map(id=>machine(id).i)])for(const [k,v] of Object.entries(cost))kit[k]=(kit[k]||0)+v;
assert.deepEqual(kit,{Sheet:6,Rivets:8,CuRod:3,Iron:2,Wire:4,'Iron Rod':2});
function run(stock,jobs){
 const rows=[];
 for(const [id,n] of Object.entries(jobs)){
  const r=d.recipes.find(x=>x.id===id);
  const scale=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v*n]));
  for(const [k,v] of Object.entries(scale(r.i))){assert(stock[k]>=v,id+' lacks '+k);stock[k]-=v}
  for(const [k,v] of Object.entries(scale(r.o)))stock[k]=(stock[k]||0)+v;
  rows.push('| '+r.station+' | '+n+' | '+bill(scale(r.i))+' | '+bill(scale(r.o))+' | '+n*r.s+' s |')
 }
 return rows.join('\n')
}
const stock={Siderite:40,Marl:12,DPCharcoal:5};
const batches=run(stock,{DPMI13:4,DPMI02:5,DPML01:4,DPML14:1,DPML16:4,DPMI12:2});
for(const k of ['DPBackfill','DPRebar'])assert.equal(stock[k],d.phases[0].i[k]);
assert.equal(stock.Crush,10);assert.equal(stock.Iron,1);
const rolling={Crush:60,Desc_Wood_C:10};
const line={DPCFieldWood:2,DPCCharcoal:2,DPMI02:10,DPMI03:3,DPMI04:2};
run(rolling,line);
assert.equal(rolling.Sheet,30);assert.equal(rolling['Iron Rod'],24);
for(const k of ['Crush','DPWood','DPCharcoal','Iron'])assert.equal(rolling[k],0);
let power=0;
for(const [id,n] of Object.entries({Crush:15,...line})){
 const r=d.recipes.find(r=>r.id===id);
 assert.equal(n*r.s,60,id);
 power+=d.buildings.find(b=>b.n===r.machine).ports[0]
}
assert.equal(power,24);
const table='| Machine | Batches | In | Out | Time |\n|---|---:|---|---|---:|';
const doc=`# Overtime • First shift

Start after onboarding. This route assumes a fresh game and ordinary HUB progression. Keep a small supply of biomass for power and set aside wood for charcoal. No hard drives are needed.

## 1. Make the first five machines count

The Ore Crusher feeds the Smelting Furnace. Keep billets available for the Machining Center while the Rolling Mill makes sheet. The Mechanical Assembler stays available for early assemblies. These five designs are available immediately. You can craft the first batches by hand where the bench permits.

**Timber and Charcoal** is the first independent HUB order. The order and one Timber Splitter together cost ${bill(kit)}. This excludes the original machines, wiring between buildings, belts and extraction.

Budget 24 siderite and 8 chalcopyrite for that kit. Eight furnace batches make 16 iron billets. Spend nine on six rolled sheet, two on eight rivets and two on two round bars. Reserve two billets for construction. Draw six copper rods, keep three and turn two into four wire. You have one spare billet and one spare copper rod.

Run the splitter once with five wood. Your original Smelting Furnace can first turn the ten sawn timber into five charcoal, then switch to iron. Save the first five charcoal for **Continuous Rolling** after **Logistics**. Until then the original furnace runs without charcoal.

## 2. Balance the two mills

An extra Smelting Furnace costs six Cut Plate and two Iron Channel. A second Rolling Mill costs four Cut Plate and six Round Bar. If power is tight, run one of each and switch recipes between batches. No second machine is required to unlock the next stage.

For sustained production use one splitter, two Smelting Furnaces and two Rolling Mills. A starter crusher takes 60 siderite per minute. These six machines draw 24 MW together before mining or other loads. Prime the line with charcoal and billets. Keep all secondary outputs clear, including seeds and ash.

${table}
${run({Siderite:60,Desc_Wood_C:10},{Crush:15,DPCFieldWood:2,DPCCharcoal:2,DPMI02:10,DPMI03:3,DPMI04:2})}

The two mills need 36 and 14 billets per minute. Split the belt evenly and let the round bar input fill. Once it backs up the sheet mill gets the remaining 36. If a product backs up, the other mill cannot absorb the whole line. Store surplus or pause a furnace. The line still needs ten wood per minute.

## 3. Unlock the screen and mixer

1. Finish **Base Building**, then **Stone and Lime**. Ground chalk is already available from the starter line. Make ten aggregate for the next order separately.
2. Finish **Field Research** and build the MAM. Research **Field fuel and fibre**, then **Field metallurgy**.
3. Complete **Part Assembly** at Tier 2. Take **Bulk Screening** at the HUB and **General metalworking** followed by **Dry mineral recovery** in the MAM. Other Tier 2 industrial orders can wait.
4. Set the Ore Separator from Logistics to Siderite dry classification. Feed it raw siderite directly. It supplies 60 crushed siderite, six heavy sand and twelve aggregate per minute. Reserve the old crusher for slag.

## 4. First shipment

**Ship** ${bill(d.phases[0].i)}. Construction of the Space Elevator is separate. Reserve 320 chalk concrete, 16 trestles, four additional cable hoists and 600 drawn copper wire for the building.

The backfill and rebar portion alone takes 40 siderite, 12 chalk and five charcoal. Use the slag from those same five charcoal smelting batches. Switch the rod mill to rebar temporarily.

${table}
${batches}

Left over after this batch are ${bill(Object.fromEntries(Object.entries(stock).filter(([,v])=>v>0)))}. The times are machine working times. Feeding, transport and switching recipes take extra time.

## Industrial HUB orders

| Tier | Order | Requires | Payment | Buildings |
|---|---|---|---|---|
${orders.map(s=>'| '+[s.t,s.title,s.parent.map(title).join(', '),bill(s.i),s.builds.map(k=>machine(k).title).join(', ')||'New recipes on existing machines'].join(' | ')+' |').join('\n')}

## Build menu

${d.sections.map(s=>'- **'+s.name+'** — '+s.ids.map(k=>machine(k).title).join(', ')).join('\n')}
`;
fs.writeFileSync(path.resolve(__dirname,'../../../output/Overtime-Dev/First-shift.md'),doc);

