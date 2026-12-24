'use strict';
// Offscreen renders of the exported meshes at mid-cycle, including rear utility views.
const fs=require('node:fs'),path=require('node:path'),{render}=require('./Art/studio.cjs'),{raw,png}=require('./Art/finish.cjs');
const M=require('./Art/mesh.cjs'),{rigs,tracks}=require('../Design/district-rigs.json'),meta=require('../Design/district-details.json');
const get=k=>JSON.parse(fs.readFileSync(path.join(raw,'SM_'+k+'.json')));
const N=400,w=N*3,h=N*2,canvas=Buffer.alloc(w*h*4,255);
const views=[
 ['BlastFurnace',[1.02,-1.85,.74]],['SettlingTank',[1.2,-1.77,1.08]],['RailServiceDepot',[.94,-1.75,.83]],
 ['TimberSplitter',[-1,-1.85,.71]],['ProcessReactor',[1.04,1.7,1.07]],['FractionatingColumn',[1,1.8,.73]]
];
for(const [j,[key,eye]] of views.entries()){
 const id='DP'+key,m=get(id),info=meta[id];
 for(const p of rigs[id]){
  if(info.empty.includes(p.name)||p.recipes&&!p.recipes.includes(info.sample))continue;
  const f=tracks[p.name].frames[52]||[0,0,0,0,0,0,32767,4096,4096,4096];
  if(Math.min(...f.slice(7,10))<=0)continue;
  const angle=2*Math.atan2(M.dot(f.slice(3,6),p.axis),f[6]);
  const piece=get(p.name),rotate=v=>M.spin(v,p.axis,angle);
  piece.v=piece.v.map(v=>rotate(v.map((x,i)=>x*f[i+7]/4096)));
  piece.n=piece.n.map(rotate);
  M.merge(m,piece,p.pivot.map((x,i)=>x+f[i]/32))
 }
 const bytes=render(m,N,eye,2,.91);
 for(let t=0;t<N*N;t++){
  const x=t%N,y=Math.floor(t/N),o=4*(Math.floor(j/3)*w*N+(j%3)*N+y*w+x),alpha=bytes[t*4+3]/255;
  const light=1-.044*y/N;
  for(let c=0;c<3;c++)canvas[o+c]=Math.round(bytes[t*4+c]*alpha+(1-alpha)*[227,232,229][c]*light);
 }
}
fs.writeFileSync(path.resolve(__dirname,'../../../output/Overtime-Dev/Foundations.png'),png(w,h,canvas));
