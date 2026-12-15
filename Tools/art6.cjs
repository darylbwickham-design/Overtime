'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const c=require('./catalog.cjs'),M=require('./Art/mesh.cjs'),{stock}=require('./Art/stock.cjs'),plant=require('./Art/plant.cjs'),{raw}=require('./Art/finish.cjs'),rigs=require('../Design/rigs.json'),audit=require('../Design/geometry.json'),atlas=require('../Design/coatings.json');
const write=(file,obj,pretty=1)=>fs.writeFileSync(path.resolve(__dirname,'../Design',file),JSON.stringify(obj,null,pretty)+'\n');
const tags=new Set();
function save(id,m,hull){
 require('./Art/planes33.cjs')(m,id);
 M.save(id,m,hull);
 const {lo,hi}=M.bounds(m),rounded=x=>+x.toFixed(3);
 audit[id]={tris:m.tri.length,min:lo.map(rounded),max:hi.map(rounded)};
 console.log(id,audit[id].tris)
}
const only=process.argv[2]||'all';
if(only!=='items')for(const [i,b] of c.buildings.entries()){
 if(only==='bases'&&i>=28)continue;
 if(!['all','bases'].includes(only)&&!only.split(',').includes(b.id))continue;
 const a=plant(b,i);
 const mounts=rigs=>JSON.parse(JSON.stringify(rigs,(k,v)=>k==='recipes'?undefined:v));
 assert.deepEqual(mounts(a.rigs),mounts(rigs[b.id]),b.id+' changed its animation mounts');
 save(b.id,a.base,a.hull);tags.add(b.id);
}
if(only==='all'||only==='items'){
 assert.equal(c.items.length,220);
 for(const item of c.items.slice(180))save('P_'+item.id,stock(item.id));
 for(const j of [24,25,26,27,28])tags.add('Kit'+j)
}
assert(tags.size);
const list=require('./Art/charts33.cjs').run({test:tag=>tags.has(tag)});
assert.equal(list.length,tags.size);
atlas.sheets=atlas.sheets.filter(a=>!tags.has(a.tag)).concat(list);
const labels=Object.fromEntries(atlas.sheets.flatMap(a=>a.meshes.map(n=>[n,a.tag])));
assert.deepEqual(Object.keys(labels).sort(),Object.keys(audit).sort());
write('geometry.json',audit);write('coatings.json',atlas);
write(path.join(raw,'materials.json'),labels,0);
const refresh={tags:[...tags],assets:list.flatMap(a=>a.meshes.map(n=>'SM_'+n))};
write(path.join(raw,'..','refresh-'+only+'.json'),refresh);
write(path.join(raw,'..','refresh.json'),refresh);
console.log('Meshes',Object.keys(labels).length)
