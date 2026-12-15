'use strict';
// Keep shared sampling for small hardware. Give the principal faces and turned
// bands their own islands, weighted by area, without splitting on each facet.
const {buildings,items}=require('../catalog.cjs'),{raw}=require('./finish.cjs');
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const dest=path.join(raw,'..','Charts');fs.mkdirSync(dest,{recursive:true});
const K=2048,margin=5;
function layout(meshes,tag,number,caption){
 const kit=tag.startsWith('Kit'),moving=tag.startsWith('Drive'),rock=tag==='Ore';
 const shelves=[],entries=[],patches=[],reserve=new Map(),models=[];
 function add(c,w,h,style,idx){
  const a={c,w,h,style,idx,serial:entries.length+1};
  entries.push(a);return a
 }
 const pos=(i)=>Math.max(0,Math.min(1,i));
 for(const [item,name] of meshes.entries()){
  const m=JSON.parse(fs.readFileSync(path.join(raw,'SM_'+name+'.json')));
  const P=m.v,uv=m.uv,charts=m.charts,links=m.planeParents||[];
  assert(charts?.length&&charts.at(-1)[0]+charts.at(-1)[1]===P.length-links.length,name);
  const destUV=Array(P.length),ref=Array(P.length);
  const dist=(i,j)=>Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1],P[i][2]-P[j][2]);
  let model={name,uv,destUV,ref,links};models.push(model);
  for(let j=0;j<charts.length;j++){
   const [i,n,band,idx]=charts[j];
   const c=Math.floor(uv[i][0]*8)+Math.floor(uv[i][1]*8)*8;
   if(!reserve.has(c))reserve.set(c,{c,w:0,h:0,style:0,idx:0,serial:0});
   let u=dist(i,i+1),v=dist(i,i+n-1),style=0;
   if(band){
    if(idx)throw Error('Unexpected band '+name);
    u*=band;style=1
   }else if(n>=5){
    u=v=dist(i,i+Math.floor(n/2));style=2
   }else if(n===4){
    const a=m.n[i];
    if(Math.abs(a[2])>.999||Math.abs(a[0])>.999||Math.abs(a[1])>.999)style=3;
    if(Math.abs(u-dist(i+2,i+3))>.05||Math.abs(v-dist(i+1,i+2))>.05)style=0;
   }
   // Luminous inserts, liquids, access plates, grate patterns and printed
   // labels are individual high-resolution trims, never per-facet islands.
   const printed=[13,14,24,25,26,27,31].includes(c)||c>=32||([21,22].includes(c)&&/Mixer|Washdeck/.test(tag));
   const area=u*v,thin=Math.min(u,v),cut=kit?1.8:rock?20:moving?19:56;
   let p=!printed&&area>=cut&&thin>(kit?.4:moving?1.4:2.1)?add(c,u,v,style,item):null;
   let reps=band||1;
   for(let a=0;a<reps;a++){
    const [b,count,nb,q]=charts[j+a];assert(!band||(q===a&&nb===band));
    const record={p,c,q,band,u,v};
    for(let r=b;r<b+count;r++)ref[r]=record;
   }
   j+=reps-1
  }
 }
 for(const a of reserve.values()){
  const [x,y]=a.c>=45?[944,300]:a.c===37?[552,552]:a.c===43?[588,182]:[41,42,44].includes(a.c)?[546,448]:a.c>=32?[358,236]:[24,25,26].includes(a.c)?[408,272]:[21,22].includes(a.c)?[394,394]:[3,4,6,7,1,2].includes(a.c)?[196,196]:[138,138];
  a.width=Math.round(x*.5);a.height=Math.round(y*.5);
  if(a.c===41){a.width=342;a.height=190}
 }
 // Shelf pack with gutters on every mip, no rotation across brushed grain.
 const pool=[...reserve.values(),...entries];
 function pack(scale){
  shelves.length=0;patches.length=0;
  for(let a of pool){
   a.W=a.width||Math.round(Math.min(1460,Math.max(9,a.w*scale)));
   a.H=a.height||Math.round(Math.min(1460,Math.max(9,a.h*scale)));
   a.live=!a.serial||(a.w*scale>=7&&a.h*scale>=7&&a.w*a.h*scale*scale>=315);
   if(a.live)patches.push(a)
  }
  patches.sort((a,b)=>b.H-a.H||b.W-a.W);
  let bottom=0;
  for(const a of patches){
   const w=a.W+margin*2,h=a.H+margin*2;
   let s=shelves.find(row=>row.x+w<=K);
   if(!s){
    if(bottom+h>K)return false;
    shelves.push(s={x:0,y:bottom});bottom+=h
   }
   a.x=s.x+margin;a.y=s.y+margin;s.x+=w
  }
  return true
 }
 let lo=0,hi=kit?75:32;
 for(let t=0;t<17;t++){const scale=(lo+hi)/2;if(pack(scale))lo=scale;else hi=scale}
 assert(lo>0&&pack(lo));
 for(const {name,uv,ref,links,destUV} of models){
  const end=uv.length-links.length;
  for(let i=0;i<uv.length;i++){
   const {c,p,q,band,u,v}=ref[i<end?i:links[i-end]],a=p?.live?p:reserve.get(c);
   let x=pos((uv[i][0]*8-c%8-.05)/.90),y=pos((uv[i][1]*8-(c>>3)-.05)/.90);
   const wx=band?(x+q)/band:x;
   if(band&&a.serial)x=wx;
   if(c>=43||c===41||c===37)x=1-x;
   // The long edge runs vertically on the mill cover and crane columns.
   // Turn the marking without rotating the secondary brushed-grain UVs.
   const grainY=y;
   if((c===43||c>=45)&&v>u){
    if(kit&&c===43)x=.066+.276*x; // bottle carries the emblem at this scale
    else [x,y]=[1-y,x]
   }
   const size=kit?62:290;
   destUV[i]=[+((a.x+.5+x*(a.W-1))/K).toFixed(7),+((a.y+.5+y*(a.H-1))/K).toFixed(7),+(wx*u/size).toFixed(6),+(grainY*v/size).toFixed(6)]
  }
  fs.writeFileSync(path.join(dest,name+'.uv'),JSON.stringify(destUV))
 }
 const score=patches.reduce((s,a)=>s+(a.W+2*margin)*(a.H+2*margin),0)/K/K;
 const header=[K,number,margin,kit?1:rock?2:moving?3:0,patches.length,caption.toUpperCase()].join(' ');
 fs.writeFileSync(path.join(dest,tag+'.plan'),header+'\n'+patches.map(a=>[a.x,a.y,a.W,a.H,a.c,a.style,a.serial,a.idx,Math.round(a.w),Math.round(a.h)].join(' ')).join('\n')+'\n');
 return {tag,caption,meshes,texelsPerCm:+lo.toFixed(3),islands:patches.length,coverage:+score.toFixed(4),unique:patches.length-reserve.size}
}
const plans=[],rs=require('../../Design/rigs.json');
for(let [j,b] of buildings.entries()){
 plans.push([[b.id],b.id,j+1,b.title],[rs[b.id].map(v=>v.name),'Drive'+b.id,j+101,b.title])
}
for(let j=0;j<156;j+=8)plans.push([items.slice(j,Math.min(156,j+8)).map(p=>'P_'+p.id),'Kit'+(j/8+1),201+j/8,'PARTS   /   '+String(j/8+1).padStart(2,'0')]);
plans.push([items.slice(156,164).map(p=>'P_'+p.id),'Kit21',221,'SITE   /   21']);
plans.push([items.slice(164,172).map(p=>'P_'+p.id),'Kit22',222,'FREIGHT   /   22']);
plans.push([[...items.slice(172,180).map(p=>'P_'+p.id),'Span'],'Kit23',223,'INFRASTRUCTURE   /   23']);
for(let j=180;j<items.length;j+=8){const idx=24+(j-180)/8;plans.push([items.slice(j,j+8).map(p=>'P_'+p.id),'Kit'+idx,200+idx,'SPECIALTIES   /   '+idx])}
plans.push([['Outcrop'],'Ore',301,'TIN']);
function run(filter){
 const list=plans.filter(v=>!filter||filter.test(v[1])).map(doc=>{
  const row=layout(...doc);console.log(row.tag,row.islands,row.coverage,row.texelsPerCm);return row
 });
 const sets=Object.fromEntries(list.flatMap(r=>r.meshes.map(n=>[n,r.tag])));
 if(!filter){
  assert.equal(Object.keys(sets).length,plans.reduce((n,p)=>n+p[0].length,0));
  fs.writeFileSync(path.join(raw,'materials.json'),JSON.stringify(sets));
  fs.writeFileSync(path.join(__dirname,'../../Design/coatings.json'),JSON.stringify({mapSize:K,sheets:list},null,1)+'\n')
 }
 return list
}
if(require.main===module)run(process.argv[2]?new RegExp(process.argv[2]):null);
module.exports={layout,run,plans};
