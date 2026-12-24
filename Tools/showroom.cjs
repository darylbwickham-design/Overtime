'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),{raw}=require('./Art/finish.cjs');
const {buildings,items,recipes}=require('./catalog.cjs'),rigs=require('../Design/rigs.json'),geometry=require('../Design/geometry.json');
const {layout}=require('./Art/access.cjs'),tracks=require('./Art/tracks.cjs').tracks(rigs);
const output=path.resolve(__dirname,'../../../output/Highwater-1.4.0');
fs.mkdirSync(output,{recursive:true});
const b64=f=>fs.readFileSync(path.join(raw,f)).toString('base64');
function packet(id){
 const m=JSON.parse(fs.readFileSync(path.join(raw,'SM_'+id+'.json'),'utf8'));
 const scale=Math.max(...geometry[id].min.map(Math.abs),...geometry[id].max.map(Math.abs))/32760;
 const bytes=Buffer.alloc(m.v.length*16+m.tri.length*12);
 for(let i=0;i<m.v.length;i++){
  const at=i*16;
  for(let j=0;j<3;j++){
   bytes.writeInt16LE(Math.round(m.v[i][j]/scale),at+j*2);
   bytes.writeInt8(Math.round(m.n[i][j]*127),at+j+6)
  }
  for(let j=0;j<2;j++)bytes.writeUInt16LE(Math.round(m.uv[i][j]*65535),at+10+j*2)
 }
 let pos=m.v.length*16;
 for(let t of m.tri)for(let v of t){bytes.writeUInt32LE(v,pos);pos+=4}
 return {id,scale,count:m.v.length,tri:m.tri.length,blob:z.gzipSync(bytes).toString('base64')}
}
const label=key=>items.find(i=>i.n===key)?.title||require('./labels.cjs').name(key);
const bill=data=>Object.fromEntries(Object.entries(data).map(([k,v])=>[label(k),v]));
const models=[...buildings.map(b=>{
 const {id,title,desc,w,l,h,ports}=b;
 return {id,title,desc,w,l,h,ports,access:layout(b),jobs:recipes.filter(r=>r.machine===b.n).map(({id,title,s,i,o})=>({id,title,s,i:bill(i),o:bill(o)})),work:recipes.filter(r=>r.machine===b.n).map(r=>r.title),parts:[packet(id),...rigs[id].map(p=>({...packet(p.name),...p,track:tracks[p.name]}))]}
}),...items.map(i=>{
 const id='P_'+i.id,g=geometry[id];
 const jobs=recipes.filter(r=>r.o[i.n]);
 return {id,title:i.title,desc:jobs.length?'Produced in '+[...new Set(jobs.map(r=>r.station))].join(' or ')+'.':'Mined from a deposit of tin ore.',work:jobs.map(r=>r.title),w:g.max[1]-g.min[1],l:g.max[0]-g.min[0],h:g.max[2],parts:[packet(id)]}
})];
for(const m of models)m.icon=b64('I_'+m.id+'.png');
const g=geometry.Outcrop;
models.push({title:'Cassiterite Deposit',desc:'An optional local source of tin ore.',id:'Outcrop',w:g.max[1]-g.min[1],l:g.max[0]-g.min[0],h:g.max[2],work:[],parts:[packet('Outcrop')],icon:b64('I_P_Cassiterite.png')});
let html=fs.readFileSync(path.join(__dirname,'showroom.html'),'utf8').replace('/*CATALOG*/',()=>JSON.stringify(models));
for(let key of ['Finish','Surface','Normal'])html=html.replace('/*'+key+'*/',()=>b64('T_HW'+key+'.png'));
fs.writeFileSync(path.join(output,'Highwater Model Viewer.html'),html);
console.log('Viewer',models.length,'models,',html.length,'bytes')
