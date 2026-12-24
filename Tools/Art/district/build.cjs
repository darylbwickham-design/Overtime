'use strict';
const fs=require('fs'),path=require('path'),M=require('./rig.cjs'),{raw}=require('../finish.cjs'),{draw}=require('../studio.cjs'),d=require('../../catalog.cjs');
if(path.basename(path.dirname(raw))!=='OTDistrictMerged')throw Error('Use OTDistrictMerged');
const modules=['heat','lines','vessels','assembly','works'];
const designs=Object.assign({},...modules.filter(k=>fs.existsSync(path.join(__dirname,k+'.cjs'))).map(k=>require('./'+k+'.cjs')));
const rigs={},tracks={},meta={},args=process.argv.slice(2),plants=d.buildings.filter(b=>b.district);
for(const [index,b] of plants.entries()){
 const g=M.rig(b,index),{key}=g;
 if(args.length&&!args.includes(key)&&!args.includes('partial'))continue;
 if(args.includes('partial')&&!designs[key])continue;
 if(!designs[key])throw Error('Unassigned '+key);
 console.log(key);
 const body=M.extract(()=>{require('./foundations.cjs')(g);designs[key](g);require('./finish.cjs')(g)});
 const ext=M.bounds(body);
 if(ext.hi[2]>b.h+1||ext.lo[2]<-2)console.log('HEIGHT',key,b.h,ext.hi[2],ext.lo[2]);
 M.save(b.id,body,[]);rigs[b.id]=g.rig;Object.assign(tracks,g.tracks);
 const preview=g.visual(body,.55);
 fs.writeFileSync(path.join(raw,'I_'+b.id+'.png'),draw(preview,384,[1.04,-1.68,.89],2,.94));
 Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,110);
 meta[b.id]={baseStyle:g.baseStyle||'skid',foundation:g.foundation,bounds:ext,tri:preview.tri.length,sample:g.sample.id,actions:g.rig.map(p=>p.label),empty:g.pieces.filter(v=>v.empty).map(v=>v.p.name)};
 if(args.length===1&&args[0]!=='partial')fs.writeFileSync(path.join(raw,'../study.png'),draw(preview,960,[1,-1.8,1.05],2,.94))
}
if(!args.length){
 fs.writeFileSync(path.resolve(__dirname,'../../../Design/district-rigs.json'),JSON.stringify({rigs,tracks}));
 fs.writeFileSync(path.resolve(__dirname,'../../../Design/district-details.json'),JSON.stringify(meta,null,2));
}
console.log(Object.keys(meta).length,'machines',Object.keys(tracks).length,'moving parts');
