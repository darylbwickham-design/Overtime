'use strict';
// Check capacity and physical side labels without prescribing game inventory order.
const {recipes,buildings,fluids}=require('./catalog.cjs');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const sockets=fs.readFileSync(path.join(__dirname,'../Source/Highwater/Private/WorksSockets.inl'),'utf8');
const all=buildings.filter(b=>b.ports&&b.ports[0]>=0&&b.ports[2]+b.ports[4]>1);
const layouts=[];
let checked=0,multi=0,mixed=0,side=0;
for(const b of all){
 const [, ,belts, ,pipes]=b.ports;
 const section=sockets.split('TEXT("'+b.id+'")')[1]?.split('if(FCString')[0]||'';
 const ports=Array.from({length:belts+pipes},(_,i)=>({pipe:i>=belts,side:false,along:-i}));
 for(const match of section.matchAll(/End==1 && Idx==(\d+).*?FVector\(([^,]+),([^,]+),[^)]+\); Yaw=([^;]+)/g)){
  const [,i,x,y,yaw]=match;
  assert([0,90].includes(+yaw));
  const p=ports[i];p.side=+yaw===90;p.along=p.side?+x:-y;
 }
 if(ports.some(p=>p.side))side++;
 assert.equal(new Set(ports.map(p=>p.side+'/'+p.along)).size,ports.length,b.id);
 const rows=recipes.filter(r=>r.machine===b.n);
 const face=s=>ports.filter(p=>p.side===s).sort((a,b)=>a.along-b.along).map(p=>p.pipe?'P':'B').join(' ');
 const front=face(false),wall=face(true);
 const width=Math.max(front.replaceAll(' ','').length*26,wall.replaceAll(' ','').length*26+35);
 layouts.push({title:b.title||b.n,front,wall,width,count:rows.length,type:!pipes?'belt':!belts?'pipe':'mixed'});
 for(const r of rows){
  const products=Object.keys(r.o),liquid=products.filter(k=>fluids.includes(k)).length;
  assert(liquid<=pipes&&products.length-liquid<=belts,b.id+' '+r.name);
  checked++;
  if(products.length>1)multi++;
  if(liquid&&liquid<products.length)mixed++;
 }
}
if(process.argv.includes('--plan')){
 const doc=[
 '# Overtime dev.5 outlet guide',
 '',
 'Read each face from left to right as you stand facing it. B means a chamfered belt opening and P means a round pipe. SIDE identifies a separate wall. Only the face carrying this product appears on its row.',
 '',
 'Keep the marker at the lower right of the product row. A solid dark port with a mint chevron identifies the assigned outlet. Hollow grey ports mean this product does not use them. They may carry another product. Power, flow and connected belts do not determine the assignment.',
 '',
 'Match the product slot to the live connection inventory index and resource form. Never infer a destination from the product name or recipe order alone. Leave single-outlet machines unmarked.',
 '',
 '## In-game checks still required',
 '',
 'Compare each row with the machine lights and actual discharge. Start without power, attach only the indicated belt or pipe, then power up. Switch recipes, clear the recipe, reconnect and reopen the panel. Check that old markers disappear. Test the widest rows at reduced HUD scale and with long product names. Verify fluids and gases separately.',
 '',
 '## Physical layout by machine',
 '',
 'Generated from the catalogue and socket overrides. Width is in UI units before scaling. Counts cover recipe definitions, not live tests.',
 '',
 '| Machine | Main face | Side face | Max width | Recipes |','|---|---|---|---:|---:|',
 ...layouts.map(l=>['',l.title,l.front||'–',l.wall||'–',l.width,l.count,''].join('|'))
 ];
 fs.writeFileSync(path.join(__dirname,'../Design/Outlet-guide.md'),doc.join('\n')+'\n');
 console.log(layouts.reduce((a,l)=>(a[l.type]++,a),{belt:0,pipe:0,mixed:0}),layouts.sort((a,b)=>b.width-a.width).slice(0,2));
}
console.log({machines:all.length,checked,multi,mixed,side});
console.log('Other multi-product recipes',recipes.filter(r=>Object.keys(r.o).length>1&&!all.some(b=>b.n===r.machine)).map(r=>r.name).slice(0,10));
