'use strict';
// Heights are half rows below an odd-column root. A diagonal consumes
// one half row. The final vertical segment consumes two.
const layouts=[
 'Study01:30 Study02:32 Failure:25 Study03:45',
 'Study04:30 Exchange:32 PolishWater:25 Study05:45 TailWater:38 Study06:58 GasWorks:47 Tankhouse:49',
 'Chain:30 Study07:32 Rigging:25 Study08:45 Study09:47',
 'Petrology:30 Study10:32 HoistTest:25 Study11:45 Study12:38 Sampling:58 Certification:5a',
 'Archive:30 Family1:14 Family2:34 Family4:54 Family3:27 Family7:36 Family5:56 Family6:58',
 'Cycle1:01 Cycle2:21 DiamondTools:14 Cycle3:41 Cycle4:61 GetterReturn:63',
 'Brick:30 PackFire:23 Mortar:43 Glazing:16 Reface:36 Feedthrough:18 Evaporation:0b Porous:2b',
 'ThinStrip:30 Lacquer:23 ArcBreak:43 Winding:25 Sequencing:45 OilFilm:18 Switchgear:38 Traction:2b Busbars:4b',
 'FormSeal:30 Pump:23 Window:43 Trap:25 OpticalTools:45 Coating:38 Emission:61 OpticalSort:63'
];
module.exports=steps=>{
 steps.find(s=>s.id==='Failure').icon='Gauge';
 const assert=require('node:assert/strict');
 for(const [tree,str] of layouts.entries()){
  const nodes=steps.filter(n=>n.tree===tree),used=new Set(),roads=new Map();
  for(const entry of str.split(' ')){
   const [id,pos]=entry.split(':'),n=nodes.find(k=>k.id===id);
   const x=+pos[0],y=(parseInt(pos[1],16)-1+x%2)/2;
   assert(n&&Number.isInteger(y)&&y>=0&&!used.has(x+','+y),id);
   Object.assign(n,{x,y});used.add(x+','+y);
  }
  assert.equal(used.size,nodes.length);
  for(const n of nodes)for(const id of n.parent){
   const p=nodes.find(k=>k.id===id);if(!p)continue;
   let {x,y}=p;
   while(x!==n.x||y!==n.y){
    if(x!==n.x){y+=1-x%2;x+=Math.sign(n.x-x);assert(y<n.y,n.id)}
    else y++;
    assert(y<=n.y,n.id);
    if(x===n.x&&y===n.y)break;
    const key=x+','+y;assert(!used.has(key),n.id);
    const prev=roads.get(key);assert(!prev||prev.to===n.id||prev.from===id,n.id);
    roads.set(key,{from:id,to:n.id});
   }
  }
 }
};



