'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const c=require('./catalog.cjs'), M=require('./Art/mesh.cjs'),{stock}=require('./Art/stock.cjs'),plant=require('./Art/plant.cjs'),{raw}=require('./Art/finish.cjs'),rigs=require('../Design/rigs.json'),audit=require('../Design/geometry.json'),atlas=require('../Design/coatings.json');
const write=(file,obj,pretty=1)=>fs.writeFileSync(path.resolve(__dirname,'../Design',file),JSON.stringify(obj,null,pretty)+'\n');
function save(id,m,hull){
 require('./Art/planes33.cjs')(m,id);
 M.save(id,m,hull);
 const {lo,hi}=M.bounds(m),rounded=x=>+x.toFixed(3);
 audit[id]={tris:m.tri.length,min:lo.map(rounded),max:hi.map(rounded)}
}
for(const [i,b] of c.buildings.entries())if(i>=19){
 const a=plant(b,i);rigs[b.id]=a.rigs;save(b.id,a.base,a.hull);
 a.pieces.forEach((m,j)=>save(a.rigs[j].name,m));
 console.log(b.id,a.rigs.length,audit[b.id]);
}
for(const item of c.items.slice(156))save('P_'+item.id,stock(item.id));
write('rigs.json',rigs);write('geometry.json',audit);
const list=require('./Art/charts33.cjs').run(/^(Drive)?(Settler|Preheater|Fractionator|Reactor|Filler|OilMill|Imprinter|Accelerator|Transmuter)$|^Kit2[12]$/);
const tags=list.map(a=>a.tag);
atlas.sheets=atlas.sheets.filter(a=>!tags.includes(a.tag)).concat(list);
const labels=Object.fromEntries(atlas.sheets.flatMap(a=>a.meshes.map(n=>[n,a.tag])));
assert.equal(atlas.sheets.length,79);
assert.deepEqual(Object.keys(labels).sort(),Object.keys(audit).sort());
write('coatings.json',atlas);
write(path.join(raw,'materials.json'),labels,0);
write(path.join(raw,'..','refresh.json'),{tags,assets:list.flatMap(a=>a.meshes.map(n=>'SM_'+n))});
console.log('Meshes',Object.keys(labels).length)
