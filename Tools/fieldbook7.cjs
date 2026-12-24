'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const d=require('./catalog.cjs'),db=require('./database.cjs'),proof=require('../Design/cross-check.json');
const {items,buildings,recipes,raw,stock,schematics,phases}=d;
assert(proof.success&&proof.stats.highwaterRecipes===recipes.length);
const peers=Object.fromEntries(d.industrialProducts.map(x=>[x.source,x.title]));
for(const item of items.filter(x=>x.source))peers[raw[item.host].split('/').at(-1)+'_C']=item.title;
for(const [id,key] of Object.entries(d.canonical))peers[id]=items.find(i=>i.n===key).title;
const label=k=>peers[k]||peers[raw[k]?.split('/').at(-1)+'_C']||items.find(x=>x.n===k)?.title||db.by[raw[k]?.split('/').at(-1)+'_C']?.mDisplayName||db.by[k]?.mDisplayName||k;
const step=id=>schematics.find(x=>x.id===id).title;
const number=x=>Number(x.toFixed(2)).toLocaleString('en-GB');
const bill=(x,k=1)=>Object.entries(x||{}).map(([s,n])=>number(n*k)+(d.fluids.includes(s)?' m³ ':' ')+label(s)).join(' · ');
const cards=[];
function add(section,title,subtitle,detail,reference=''){cards.push([section,title,subtitle,detail,reference]);}
for(const ore of items.filter(x=>x.source)){
 const use=recipes.filter(x=>!x.route&&x.i[ore.n]);
 add('Seams',ore.title,'At former '+label(ore.host)+' sites',use.map(x=>x.station+' → '+bill(x.o)+' from '+bill(x.i)).join('\n'),ore.note);
}
for(const x of stock.filter(x=>x.kind==='schematic').sort((a,b)=>db.steps[a.id].tier-db.steps[b.id].tier)){
 const orig=db.steps[x.id];add('HUB',x.title,'Tier '+orig.tier+'  /  '+orig.title,x.text,bill(x.i)||'Available on landing');
}
for(const s of schematics.filter(s=>s.works).sort((a,b)=>a.t-b.t))add('HUB',s.title,'Tier '+s.t+'  /  '+s.parent.map(step).join(' + '),s.text,bill(s.i));
for(const s of schematics.filter(s=>!s.t).sort((a,b)=>a.tree-b.tree||a.y-b.y||a.x-b.x)){
 const branches=['Factory Diagnostics','Fluid Processing','Freight Logistics','Assay Office','Drawing Archive','Tooling and Recovery','Ceramics','Electrical Engineering','Vacuum Systems',...d.districtTrees.map(t=>t[0])];
 add('MAM',s.title,branches[s.tree]+(s.core?'  /  Campaign':'  /  Optional'),['Requires '+s.parent.map(step).join(' + '),bill(s.i),s.recipes.length?'Opens '+s.recipes.map(k=>recipes.find(x=>x.id===k).title).join(' · '):s.text].join('\n'));
}
for(const x of buildings){
 const [,i,o,p,q]=x.ports;
 add('Machines',x.title,d.sections.find(s=>s.key===x.section).name+'  /  '+step(x.milestone||'Hub'+x.gate)+'  /  '+x.l/100+' × '+x.w/100+' × '+x.h/100+' m',
 [x.desc,(x.ports[0]>0?x.ports[0]+' MW at full speed':x.ports[0]<0?-x.ports[0]+' MW nominal generation':'Steam drive'),'Belts  '+i+' in · '+o+' out     Pipes  '+p+' in · '+q+' out',bill(x.i)].join('\n'));
}
for(const x of recipes){
 const detail=x.route?'Outbound cargo and return cargo\n'+bill(x.i)+'   ⇄   '+bill(x.o):bill(x.i)+'   →   '+bill(x.o)+'\n'+number(x.s)+' seconds per batch';
 add('Recipes',x.title,x.station+'  /  '+step(x.gate)+(x.hand?'  /  Craft Bench':''),detail,x.route?'Paired terminal required':bill(x.i,60/x.s)+'   →   '+bill(x.o,60/x.s)+' per minute'+(x.node?' at normal purity':''));
}
for(const x of d.redirects){
 const original=db.plans[x.id],patch=stock.find(t=>t.id===x.id)||{};
 const row={...original,...patch},t=row.s;
 const fix=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,db.fluid(k)?v/1000:v]));
 const inputs=patch.i||fix(row.i),outputs=patch.o||fix(row.o);
 add('Transfers',(x.id==='Recipe_IronPlate_C'?'Cut Plate':x.id==='Recipe_IronRod_C'?'Round Bar':row.title).replaceAll('Limestone','Chalk').replaceAll('Iron Ore','Siderite').replaceAll('Iron Ingot','Iron Billet'),x.station+'  /  '+(row.alternate?'Alternate':'Transferred recipe'),bill(inputs)+'   →   '+bill(outputs),number(t)+' seconds per batch');
}
for(const x of phases)add('Orders',x.n,'Space Elevator  /  Phase '+x.index,bill(x.i));
for(const [id,p] of Object.entries(proof.proof))if(id.startsWith('phase:'))assert(p.tier<=9);
const page='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Overtime • Works register</title><style>'+
'*{box-sizing:border-box}body{background:#e9e7dc;color:#162f32;font:16px/1.55 Segoe UI,Arial,sans-serif;margin:0}header{background:#143235;color:#f3f2e9;border-top:6px solid #f7a13e}header div,main{max-width:1160px;margin:auto;padding:26px 4vw}h1{font-size:clamp(34px,5vw,54px);font-weight:600;letter-spacing:-2px;margin:0}small,b{font:600 13px/1.55 Consolas,monospace;letter-spacing:.6px}small{color:#ffc179}p{margin:7px 0;max-width:72ch;white-space:pre-line}details{padding:16px 20px;background:#f8f7ef;border-left:4px solid #c97724}summary{cursor:pointer;font-weight:650}nav{display:flex;flex-wrap:wrap;gap:6px;margin-top:16px}button,input{color:inherit;font:inherit;padding:9px 14px;border:1px solid #7a908f;border-radius:4px;background:transparent}button{cursor:pointer}button[aria-pressed=true],button:hover{background:#16474a;color:white}input{width:100%;padding:14px 18px;background:white;margin-top:16px}h2{font-size:23px;margin:0 0 2px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(400px,100%),1fr));gap:12px}article{padding:18px 21px;border-top:3px solid #518782;background:#faf9f2;overflow-wrap:anywhere}b{color:#236764}output{display:block;font-size:14px;margin:14px 0}aside{color:#76511e;font-weight:600;font-size:15px;margin-top:10px}</style>'+
'<header><div><small>OVERTIME   /   8.0.0-dev.3     •     NEW WORLDS</small><h1>Works register</h1><p>Follow a material from the seam to the workshop. Search by input, product, machine or research prerequisite.</p></div></header><main>'+
'<details><summary>First shift and field notes</summary><p>Build the HUB with 20 siderite. At the bench, choose Crushed Siderite, then make Iron Billets. The first crusher takes 60 siderite per minute. One Smelting Furnace uses 45 crushed siderite for 30 billets per minute. After Timber and Charcoal, one furnace uses 60 crushed siderite and 10 charcoal for 50 billets and 10 slag.</p><p>Look for chalcopyrite at copper sites and chalk at limestone sites. Prepare a core sample by cutting siderite at the bench. Save a crash-site drive for Recovered Drawings if you want the alternate families.</p><p>For tin, run three separators on Siderite Classification, three on Air Classification and two on Tin Sand. With 180 siderite per minute you get 210 crushed ore, 50 silica grit and 10 cassiterite. Keep every active outlet clear.</p><p>Rates assume full speed and clear outlets. A ropeway manifest describes both directions of travel. Transfers lists recipes that used to run in retired machines.</p></details>'+
'<input type="search" placeholder="Try siderite, wiring loom or cooling" aria-label="Search register"><nav></nav><output aria-live="polite"></output><section></section></main><script>const rows='+JSON.stringify(cards).replaceAll('<','\\u003c')+';'+
String.raw`const $=s=>document.querySelector(s);let active='Seams';
const elem=(tag,msg,parent)=>{const x=document.createElement(tag);x.textContent=msg;parent.appendChild(x);return x};
for(const k of ['All',...new Set(rows.map(a=>a[0]))]){
 const b=elem('button',k,$('nav'));b.onclick=()=>{active=k;render()};
}
$('input').oninput=()=>{active='All';render()};
function render(){
 const q=$('input').value.toLowerCase().trim().split(/\s+/),area=$('section');area.replaceChildren();
 document.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===active));
 for(const row of rows){
  if(active!=='All'&&active!==row[0]||!q.every(x=>row.join(' ').toLowerCase().includes(x)))continue;
  const a=elem('article','',area);elem('h2',row[1],a);elem('b',row[0]+'   /   '+row[2],a);elem('p',row[3],a);if(row[4])elem('aside',row[4],a);
 }
 $('output').textContent=area.children.length?area.children.length+' entries':'No matches. Try a material or a shorter name.';
}render();</script></html>`;
assert(!page.includes('undefined')&&!page.includes('NaN'));
fs.writeFileSync(path.join(__dirname,'../Design/Overtime.html'),page);
console.log('Works register',cards.length,'entries');

