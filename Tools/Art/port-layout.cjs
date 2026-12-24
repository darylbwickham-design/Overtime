'use strict';
// Centimetres. Keep the dev.9 metre grid and full-width belts. Only the outer
// casing, liner and arrows are narrower where adjacent pins are two metres apart.
function fit(row){
 for(const p of row){
  if(p.fluid)continue;
  const gap=Math.min(...row.filter(q=>q!==p&&q.s===p.s&&q.yaw===p.yaw).map(q=>Math.abs(p.y-q.y)));
  p.scale=gap<230?.84:1;
  p.support=gap<230?.68:gap<265?.74:1;
 }
 return row;
}
function bank(b,s){
 const belts=b.ports[s<0?1:2],total=belts+b.ports[s<0?3:4];
 const pitch=Math.min(b.pitch||275,(b.w-230)/Math.max(1,total-1));
 return fit(Array.from({length:total},(_,j)=>{
  const y=(j-(total-1)/2)*pitch,fluid=j>=belts;
  return {s,j,fluid,x:s*b.l/2,y:fluid?y:Math.round(y/100)*100,yaw:s<0?180:0};
 }));
}
function sockets(b){
 return require('./district/siting.cjs')(b)?.sockets||[-1,1].flatMap(s=>bank(b,s));
}
// Older single-atlas meshes still live in the base game container. Use
// distinct package names so they never compete for the same Unreal asset ID.
function body(b){
 return b.refit||(b.district||b.field?b.id:'Grid9_'+b.id);
}
module.exports={fit,bank,sockets,body};
