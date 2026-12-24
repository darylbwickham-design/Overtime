'use strict';
// One operation corresponds to exactly one craft. The indexers take a single
// position per craft. Free spinning auxiliaries have a separate inertia clock.
const {Z,O,mul}=require('./mesh.cjs');
const {buildings,recipes}=require('../catalog.cjs');
const beats={Breaker:5.2,Hearth:7.65,Rollstand:4.65,Toolbench:4,Fittingtable:3.98,Shaker:2.4,Alloypot:8.2,
 Kiln:9.38,Gantry:12,Melttower:14.3,Castingwheel:4.8,Still:19.2,Mixer:10.2,Cleanbench:4.6,Wetassembly:5.75,Washdeck:14.8,Cylindermill:708/(20*2*Math.PI*156*.86/60)};
Object.assign(beats,{MineHead:12,Ropeway:30,Boiler:6,SteamTurbine:6,Settler:6,Preheater:6,Fractionator:6,Reactor:6,Filler:4,OilMill:8,Imprinter:10,Transmuter:8,Accelerator:12});
const authors={
 'mine5':['MineHead'],'power5':['Boiler','SteamTurbine'],'rope5':['Ropeway'],
 'units4':['Settler','Preheater','Fractionator','Reactor','Filler','OilMill'],
 'fields4':['Accelerator','Imprinter','Transmuter'],
 'feed-work':['Breaker','Rollstand','Toolbench','Shaker','Cylindermill'],
 'hot-work':['Hearth','Alloypot','Kiln','Melttower','Castingwheel'],
 'assembly-work':['Fittingtable','Gantry','Cleanbench','Wetassembly'],
 'fluid-work':['Still','Mixer','Washdeck']
};
const cache=new Map();
function attach({b,move,rigs}){
 const author=Object.keys(authors).find(f=>authors[f].includes(b.id));
 if(!author)return;
 function work(label,pivot,draw,pose,opts={}){
  const allowed=opts.recipes||[];
  // Keep historical tool tracks addressable when their jobs move. The
  // generated per-machine filters select only recipes still produced here.
  for(const key of allowed)if(!recipes.some(r=>r.id===key)&&!require("../catalog.cjs").motionAliases.some(a=>a.to===b.id&&a.motion===key))throw Error(b.id+' unknown recipe '+key);
  move(label,pivot,Z,1,40,draw);
  const rig=rigs.at(-1);
  rig.recipes=allowed;
  if(opts.hardware){if(allowed.length)throw Error("Permanent hardware needs no filter "+label);rig.hardware=true;}
  const sample=t=>{
   const [delta=O,n=Z,a=0,scale=[1,1,1],light=0]=pose(t);
   const result=[...delta,...mul(n,Math.sin(a*.5)),Math.cos(a*.5),...scale,light];
   if(result.length!==11||!result.every(Number.isFinite)||Math.abs(Math.hypot(...result.slice(3,7))-1)>.0001)throw Error(label+' invalid transform at '+t);
   return result;
  };
  cache.set(rig.name,{period:beats[b.id],sample,label});
 }
 require('./'+author+'.cjs')({b,work});
}
function resolve(id,p){
 if(!cache.has(p.name)){
  const i=buildings.findIndex(b=>b.id===id);
  require('./plant.cjs')(buildings[i],i);
 }
 const data=cache.get(p.name);
 if(!data||data.label!==p.label)throw Error('Regenerate rigs for '+p.name);
 return data;
}
function locked(id,p){
 return !!beats[id]&&![2,4].includes(p.mode)&&!(id==='Still'&&p.mode===0);
}
module.exports={attach,resolve,beats,locked};

