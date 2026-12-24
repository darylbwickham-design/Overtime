'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
require('os').setPriority(0,19);
const work=path.resolve(__dirname,'../../../../tmp/',process.env.OT_FINISH5?'OTFinish5':'OTFinish4'),output=process.env.OT_TARGET||work,root=path.join(output,'OTProfiles'),hd=path.join(output,'HD/OTProfiles/Raw');
process.env.OT_PART_OUT=process.env.HW_ART6=root;
fs.mkdirSync(hd,{recursive:true});
const {shapes,views}=require('./part-atlas.cjs'),M=require('./mesh.cjs'),{png,raw}=require('./finish.cjs'),{render}=require('./studio.cjs');
const {items,industrialProducts}=require('../catalog.cjs'),{stock}=require('./stock.cjs'),specials=require('../distinct-stock.cjs'),{special}=require('../inventory.cjs');
const minerals=require('./mineral-finish.cjs'),{makeSurface,half}=require('./part-surfaces.cjs');
const orig=new Map(require('../../Design/part-profiles.json').map(o=>[o.k,o.key]));
const records=[...items.map(i=>({id:i.id,title:i.title})),...industrialProducts.map(i=>({id:i.art,title:i.title}))];
const args=process.argv.slice(2),subset=args.filter(k=>!k.startsWith('--')),meta=[],hashes=new Map();
const colours=['finish','surface','normal'];
let maps;
if(!args.includes('--mesh')){
 if(args.includes('--cache')){maps={N:4096};for(let k of colours)maps[k]=fs.readFileSync(path.join(work,k+'.bin'))}
 else {maps=makeSurface();for(let k of colours)fs.writeFileSync(path.join(work,k+'.bin'),maps[k])}
}
if(maps&&process.env.OT_FINISH5)require("./finish5.cjs").finish(maps);
if(maps)require('./chalk-sack.cjs').paper(maps);
function mesh(id,key,k){
 const mineral=minerals.all.includes(key),old=!orig.has(k);
 const trade=process.env.OT_FINISH5&&(require('./reworked.cjs')[id]||require('./trade.cjs')[key]);
 const m=trade?M.stockFinish(()=>M.extract(trade)):mineral?M.stockFinish(()=>M.extract(()=>minerals.build(key))):!old?M.stockFinish(()=>M.extract(shapes[key])):specials.includes(id)?special(id):stock(id);
 const {lo,centre,size}=M.bounds(m),R=m.v.reduce((r,p)=>Math.max(r,Math.hypot(p[0]-centre[0],p[1]-centre[1])),0);
 const scale=Math.min((old?mineral?73:specials.includes(id)?82:Math.max(...size):48)/Math.max(...size),53/R,94/size[2]);
 m.v=m.v.map(([x,y,z])=>[(x-centre[0])*scale,(y-centre[1])*scale,(z-lo[2])*scale]);
 if(process.env.OT_FINISH5&&require('../../Design/review-groups.json').Detail.includes(id)){
  require('./detail-pass.cjs')(id,m);
  const low=M.bounds(m).lo[2],rad=Math.max(...m.v.map(p=>Math.hypot(p[0],p[1]))),s=Math.min(1,52.9/rad);
  m.v=m.v.map(([x,y,z])=>[x*s,y*s,(z-low)*s]);
 }
 return {m,mineral,view:key==='OT_Cement'?[.55,-2.1,1.03]:trade?[.78,-1.95,1.8]:id==='LimeMeal'?[.78,-1.9,1.55]:mineral?[.59,-1.95,1.21]:views[key]||[.96,-1.68,1.12]}
}
const shard=Number(process.env.OT_SHARD||0),workers=Number(process.env.OT_WORKERS||1);
const list=records.filter((o,i)=>i%workers===shard).filter(({id})=>!subset.length||subset.includes(id)||subset.includes(orig.get('P_V3_'+id)));
for(const {id,title} of list){
 const k='P_V3_'+id,key=orig.get(k)||id;
 try{
 const {m,mineral,view}=mesh(id,key,k);
 if(process.env.OT_FINISH5&&(mineral||id==='LimeMeal'||/\bore\b|crushed/i.test(title))){
  meta.push(require('../../Design/parts-dev4.json').find(i=>i.k===k));continue
 }
 const name='SM_'+k+'.json',icon='I_'+k+'.png';
 if(!args.includes('--render')){
  M.save(k,m);const target=path.join(hd,name);
  if(!fs.existsSync(target)||!fs.readFileSync(target).equals(fs.readFileSync(path.join(raw,name))))fs.copyFileSync(path.join(raw,name),target)
 }
 if(maps&&!args.includes('--maps')){
  m.atlas=maps;m.refined=!!process.env.OT_FINISH5;
  const a=render(m,512,view,2,.91),b=half(a,512,true);
  fs.writeFileSync(path.join(hd,icon),png(512,512,a));
  fs.writeFileSync(path.join(raw,icon),png(256,256,b));
  const hash=crypto.createHash('sha256').update(b).digest('hex');
  if(hashes.has(hash))console.warn('DUPLICATE',id,hashes.get(hash));
  hashes.set(hash,id);
 }
 meta.push({key,title,k,tri:m.tri.length,mineral,view});
 if(subset.length||meta.length%20===0)console.log(new Date().toISOString(),meta.length,id,m.tri.length)
 }catch(e){console.error('ERROR',id,key,e.stack);process.exitCode=1}
}
if(workers===1&&(!subset.length||args.includes('--publish-subset'))&&!process.exitCode){
 if(subset.length){
  const all=require(process.env.OT_FINISH5?'../../Design/parts-dev5.json':'../../Design/parts-dev4.json');
  for(const item of meta)Object.assign(all.find(i=>i.k===item.k),item);
  meta.splice(0,meta.length,...all)
 }
 fs.writeFileSync(path.join(__dirname,process.env.OT_FINISH5?'../../Design/parts-dev5.json':'../../Design/parts-dev4.json'),JSON.stringify(meta,null,1)+'\n');
 if(maps&&process.env.OT_FINISH5&&!args.includes('--render'))require('./belt-print.cjs')(maps);
 if(maps&&!args.includes('--render'))for(const k of colours){
  fs.writeFileSync(path.join(hd,'T_V3'+k+'.png'),png(4096,4096,maps[k]));
  fs.writeFileSync(path.join(raw,'T_V3'+k+'.png'),png(2048,2048,half(maps[k],4096)));
 }
 console.log('Complete',meta.length,hashes.size,'unique icons')
}
