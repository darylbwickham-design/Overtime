'use strict';
// Construction.html carries its catalogue, examples, icons and calculator inside
// the file. This generator needs no asset server or browser at run time.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const c=require('./catalog.cjs'),db=require('./database.cjs');
const root=path.resolve(__dirname,'../../..');
const kit=new Map(c.siteKits.map(s=>[s.id,s]));
const stock=new Map(c.stock.filter(p=>p.build).map(p=>[p.id,p]));
const retired=new Map(c.retire.map(p=>[p.id,p.from]));
const products=new Map(c.items.map(product=>[product.n,product]));
const gates=new Map(c.schematics.map(s=>[s.id,s]));
const nativePlans=Object.values(db.plans).filter(p=>p.build);
const native=k=>c.raw[k]?c.raw[k].split('/').at(-1).replace(/_C$/,'')+'_C':k;
const materials={},icons=new Map(),rows=[];
function cost(bill) {
 const result={};
 for(const [name,n] of Object.entries(bill)) {
  const item=products.get(name), key=item?'HW_'+item.id:native(name);
  const title=item?.title||db.by[key]?.mDisplayName;
  assert(title&&!(item?item.fluid:db.fluid(key)),'Unresolved construction material '+name);
  assert(!Object.hasOwn(result,key)&&Number.isSafeInteger(n)&&n>0,'Bad bill for '+name);
  result[key]=n;
  materials[key]=title;
  if(item)icons.set(key,'I_P_'+item.id+'.png');
 }
 return result;
}
function source(s){
 const id=s.grants[0], step=db.steps[id], title=step?.title||db.by[id]?.mDisplayName;
 const stem=({Starter:'Starting blueprints',Tutorial:'Tutorial',HUB:step?.tier?'Tier '+step.tier:'HUB',
  Research:'MAM',Shop:'AWESOME Shop','Shop material':'Shop material',Seasonal:'FICSMAS'})[s.source];
 return [stem,title?.replace(/PIpe/g,'Pipe')].filter(Boolean).join(' · ');
}
// Material variants can have exactly the same display name and dimensions.
function variant(s) {
 const grant=s.grants.find(g=>g.startsWith('CBG_'));
 if(!grant)return '';
 for(const [re,name] of [[/Concrete/,'Concrete'],[/Asphalt/,'Asphalt'],[/Metal/,'Grip metal'],
  [/Coated|Polished/,'Coated concrete'],[/Steel/,'Steel'],[/Glass/,'Glass'],[/Tar/,'Tar']]){
  if(re.test(grant))return name;
 }
 return '';
}
assert.equal(kit.size,c.siteKits.length);
assert.equal(kit.size,nativePlans.length);
assert.equal(retired.size,11);
assert.equal(c.buildings.length,32);
for(const p of nativePlans){
 const s=kit.get(p.id);
 assert(s?.role&&s.category&&s.description&&s.source&&!s.unresolved,'Review '+p.id);
 assert.deepEqual(s.before,p.i,p.id);
 assert.equal(s.category==='Production',retired.has(p.id),p.id);
 const id=p.id.slice(7,-2), before=cost(s.before);
 let note='', after=null;
 if(retired.has(p.id)){
  const next=new Set(c.redirects.filter(r=>r.from===retired.get(p.id)).map(r=>r.station));
  note='Retired in Highwater. Recipes now run at '+[...next].join(', ')+'.';
 } else if(s.source==='Legacy'||s.source==='Hidden') note='Existing saves only. This part has no new placement.';
 else if(id.startsWith('VehiclePath_')) note='Route marker. Recording a path requires no construction stock.';
 else {
  assert.deepEqual(s.after,stock.get(p.id)?.i||p.i,p.id);
  after=cost(s.after);
  assert(Object.keys(after).length,p.id);
 }
 const measured=/^(Conveyor(Belt|Lift)Mk\d+|PowerLine|PipeHyper|Pipeline(MK2)?(_NoIndicator)?|RailroadTrack|Ladder|Elevator|xmassLights|Beam(?!_Connector|_Support).*)$/.test(id);
 const skin=variant(s);
 const title=skin&&!s.title.toLowerCase().includes(skin.toLowerCase())?s.title+' · '+skin:s.title;
 rows.push({id,title,category:s.category,role:s.role,desc:note||s.description,
  gate:note?'Reference':source(s),before,after,measured});
}
for(const b of c.buildings) {
 const gate=gates.get('Hub'+b.gate);
 assert(gate,b.id);
 const id='HW_'+b.id;
 icons.set(id,'I_'+b.id+'.png');
 rows.push({id,title:b.title,category:'Highwater facilities',role:b.ports[0]<0?'Power generation':'Production',
  desc:b.desc,gate:'Tier '+gate.tier+' · '+gate.title,before:null,after:cost(b.i),size:[b.w,b.l,b.h].map(cm=>cm/100).join(' × ')+' m'});
}
const index=new Map(rows.map(r=>[r.id,r]));
assert.equal(index.size,rows.length);
const examples=[
 ['Transfer point','Branch a belt, merge it again and support one level.',{ConveyorAttachmentSplitter:1,ConveyorAttachmentMerger:1,ConveyorPoleStackable:1}],
 ['Freight train','One locomotive and three freight cars. Track and platforms are separate.',{Locomotive:1,FreightWagon:3}],
 ['Loading bay','A station with three dry freight platforms and three bins.',{TrainStation:1,TrainDockingStation:3,StorageContainerMk2:3}],
 ['Factory floor','A four by four deck with a four-section service walkway and a railing on one side.',{Foundation_8x1_01:16,Walkway_Straight:4,Railing_01:4}],
 ['Iron line','One crusher feeding two furnaces. Include a splitter and a collection bin.',{HW_Breaker:1,HW_Hearth:2,ConveyorAttachmentSplitter:1,StorageContainerMk1:1}],
 ['Oil works','At 120 m³/min, one settling tank feeds two heaters and one column. Use separate buffers for both cuts.',{OilPump:1,HW_Settler:1,HW_Preheater:2,HW_Fractionator:1,PipeStorageTank:2}],
 ['Coal station','Eight generators use 360 m³/min from three extractors. Feed the water from several points so a single Mk.1 pipe never carries all of it.',{GeneratorCoal:8,WaterPump:3}],
 ['Pipe rack','Use three stacked saddles on each side of a tee. Fit a valve on the branch.',{PipeSupportStackable:6,PipelineJunction_T:1,Valve:1}]
];
for(const [name,,bill] of examples)for(const [id,n] of Object.entries(bill)){
 assert(index.get(id)?.after&&Number.isSafeInteger(n)&&n>0,name+' / '+id);
}
// Execute the same summation code in Node and the browser. Native item paths
// are canonicalised above so e.g. Cable and Desc_Cable_C share a single row.
function totals(orders,index) {
 const before={},after={};
 let count=0,added=0;
 for(const [id,n] of Object.entries(orders)){
  const row=index.get(id);
  if(!row?.after||!Number.isSafeInteger(n)||n<1)throw Error('Invalid order '+id);
  count+=n;
  if(!row.before)added+=n;
  for(const [src,out] of [[row.before,before],[row.after,after]]){
   for(const [key,amount] of Object.entries(src||{}))out[key]=(out[key]||0)+n*amount;
  }
 }
 return {before,after,count,added};
}
assert.deepEqual(totals(examples[0][2],index).after,{HW_Gear:1,HW_TapBox:1,HW_Idler:1,HW_Trestle:1});
assert.deepEqual(totals(examples[1][2],index).after,{HW_Wheelset:16,HW_Girder:16,HW_StripCoil:18,HW_Motor:4,Desc_Rubber_C:8,HW_TapBox:8});
assert.equal(totals(examples[4][2],index).added,3);
const water=db.by.Build_WaterPump_C,coal=db.by.Build_GeneratorCoal_C;
const supply=3*60*Number(water.mItemsPerCycle)/Number(water.mExtractCycleTime)/1000;
const demand=8*60*Number(coal.mPowerProduction)*Number(coal.mSupplementalToPowerRatio)/1000;
assert.equal(supply,360);
assert.equal(demand,supply);
assert.equal(totals(examples[6][2],index).after.HW_Turbine,8);
for(const [kind,n] of [['Coal',1],['Fuel',3],['Nuclear',6]])assert.equal(index.get('Generator'+kind).after.HW_Turbine,n);
assert(!index.get('GeneratorBiomass_Automated').after.HW_Turbine);
assert.equal(c.recipes.find(r=>r.o.Turbine)?.gate,'Hub3');
const freight=c.recipes.filter(r=>!r.route&&r.i.Pallet&&r.gate==='Study07').map(r=>{
 const [key]=Object.keys(r.i).filter(k=>k!=='Pallet'),[load]=Object.keys(r.o);
 const empty=c.recipes.find(other=>!other.route&&other.i[load]&&other.gate===r.gate);
 assert.deepEqual(empty.o,r.i,'Unpacking must return all parts and the empty pallet');
 assert.deepEqual(empty.i,r.o);
 assert.equal(r.i.Pallet,1);
 return {key:'HW_'+products.get(key).id,n:r.i[key]};
});
assert.equal(freight.length,3);
for(const row of rows.filter(r=>r.after)){
 const t=totals({[row.id]:3},index);
 for(const k of ['before','after'])for(const [item,n] of Object.entries(row[k]||{}))assert.equal(t[k][item],3*n);
}
// Thumbnail generation is optional. A clean checkout without sharp embeds the
// original PNGs. A clean checkout without art still gets legible line symbols.
async function emit(){
 let sharp;
 try {sharp=require('sharp')} catch {
  if(process.env.USERPROFILE)try {sharp=require(path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'))} catch {}
 }
 const pictures={};
 for(const [key,name] of icons) {
  const file=path.join(require('./Art/finish.cjs').raw,name);
  if(!fs.existsSync(file))continue;
  const bytes=sharp?await sharp(file).resize(112,112,{fit:'inside',withoutEnlargement:true}).png().toBuffer():fs.readFileSync(file);
  pictures[key]='data:image/png;base64,'+bytes.toString('base64');
 }
 const data=JSON.stringify({rows,examples,materials,pictures,freight}).replace(/</g,'\\u003c');
 const page=fs.readFileSync(path.join(__dirname,'construction4.html'),'utf8').replace('/* CALCULATE */',()=>totals.toString()).replace('/* CATALOGUE */',()=>data);
 new Function(page.split('<script>')[1].split('</script>')[0]);
 const out=path.join(root,'output','Highwater-6.0.0','Construction.html');
 fs.mkdirSync(path.dirname(out),{recursive:true});
 fs.writeFileSync(out,page);
 console.log('Construction.html',rows.length,'records,',rows.filter(s=>s.after).length,'installable,',Object.keys(materials).length,'materials,',Object.keys(pictures).length,'images,',Buffer.byteLength(page),'bytes');
}
emit().catch(e=>{console.error(e);process.exitCode=1});
