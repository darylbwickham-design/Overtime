'use strict';
// Rerender the saved mesh from below as well as from the belt viewing angle.
const fs=require('fs'),path=require('path');
require('os').setPriority(0,19);
const work=path.resolve(__dirname,'../../../../tmp/OTFinish4');
process.env.HW_ART6=path.join(work,'OTProfiles');
const {raw,png}=require('./finish.cjs'),{render}=require('./studio.cjs');
const maps={N:4096};
for(let k of ['finish','normal','surface'])maps[k]=fs.readFileSync(path.join(work,k+'.bin'));
const rows=['Tin','Aluminium','Steel','CuRod'],angles=[[.96,-1.68,1.12],[2.1,-1,-.04],[-.9,-1.6,-1.25]];
const w=256,W=w*angles.length,H=w*rows.length,px=Buffer.alloc(W*H*4);
for(const [j,id] of rows.entries()){
 const m=JSON.parse(fs.readFileSync(path.join(raw,'SM_P_V3_'+id+'.json')));
 m.atlas=maps;
 for(const [i,v] of angles.entries()){
  const b=render(m,w,v,2,.90);
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   const o=((j*w+y)*W+i*w+x)*4,q=(y*w+x)*4,a=b[q+3]/255;
   for(let k=0;k<3;k++)px[o+k]=Math.round(b[q+k]*a+(1-a)*([228,226,218][k]-((i+j)%2)*12));
   px[o+3]=255
  }
 }
}
fs.writeFileSync(path.resolve(work,'../../output/Overtime-Dev/Parts-dev4/Wrapping.png'),png(W,H,px));
