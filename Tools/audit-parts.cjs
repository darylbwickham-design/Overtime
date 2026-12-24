const {items,industrialProducts}=require('./catalog.cjs'),{stock}=require('./Art/stock.cjs'),hash=x=>require('crypto').createHash('sha256').update(x).digest('hex');
const rows=new Map(),icons=new Map(),names=new Map(),ids=new Set();
function record(map,key,id){if(!map.has(key))map.set(key,[]);map.get(key).push(id)}
function check(id,m){
 const vertices=m.v.map(p=>p.map(x=>x.toFixed(3)).join(','));
 record(rows,hash(vertices.sort().join('|')),id);
 record(icons,hash(require('./Art/studio.cjs').render(m,64,[.88,-1.52,.96],1,.914)),id)
}
for(const item of items){
 record(names,item.title.toLowerCase(),item.id);ids.add(item.id);
 check(item.id,require('./distinct-stock.cjs').includes(item.id)?require(require('path').join(process.env.HW_ART6,'Raw','SM_P_OT_'+item.id+'.json')):stock(item.id));
}
for(const p of industrialProducts){
 record(names,p.title.toLowerCase(),p.id);
 if(!p.art.startsWith('OT_')){console.log('shared',p.id,p.art);continue}
 const m=require(require('path').join(process.env.HW_ART6,'Raw','SM_P_'+p.art+'.json'));
 check(p.art,m);
}
for(const [key,map] of Object.entries({rows,icons,names}))console.log(key,map.size,[...map.values()].filter(a=>a.length>1));

if([rows,icons,names].some(map=>map.size!==items.length+industrialProducts.length))throw Error('Duplicate part artwork or names');
