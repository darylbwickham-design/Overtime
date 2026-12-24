'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../../../..');
process.env.HW_ART6=path.join(root,'tmp/OTFinish6/OTProfiles');
const {draw}=require('./studio.cjs');
require('os').setPriority(0,19);
function atlas(p,N){
 const img=fs.readFileSync(p);assert.equal(img.readUInt32BE(16),N);
 const rows=zlib.inflateSync(img.subarray(41,41+img.readUInt32BE(33)));
 const bytes=Buffer.alloc(N*N*4);
 for(let j=0;j<N;j++){
  const b=j*(4*N+1);assert.equal(rows[b],0);
  rows.copy(bytes,j*N*4,b+1,b+1+N*4)
 }
 return bytes
}
for(const [dir,N] of [['OTProfiles',2048],['HD/OTProfiles',4096]]){
 const raw=path.join(root,'tmp/OTFinish6',dir,'Raw');
 const old=path.join(root,'tmp/OTFinish5',dir,'Raw');
 const file='T_V3finish.png',prev=atlas(path.join(old,file),N),finish=atlas(path.join(raw,file),N),s=N/8;
 const A=new Uint32Array(prev.buffer),B=new Uint32Array(finish.buffer);
 for(const k of [24,45,46,47,48,49,50,51])for(let j=0;j<s;j++)for(let i=0;i<s;i++){
  const p=((k>>3)*s+j)*N+k%8*s;
  assert.equal(A[p+i],B[p+s-1-i])
 }
 for(let k=0;k<64;k++)for(let j=0;j<56*N/4096;j++)for(let i=0;i<s/8;i++){
  const p=(5*s+(k>>3)*56*N/4096+j)*N+s+k%8*s/8;
  assert.equal(A[p+i],B[p+s/8-1-i])
 }
 console.log('Verified sack, numeric plates and 64 label cells',N);
 if(N===2048){
  const maps={N,finish,normal:atlas(path.join(raw,'T_V3normal.png'),N),surface:atlas(path.join(raw,'T_V3surface.png'),N)};
  for(const id of ['LimeMeal','OT_Cement','OT_Cable','TapBox','DPCoalGas']){
   const m=JSON.parse(fs.readFileSync(path.join(raw,'SM_P_V3_'+id+'.json')));
   // Reflect geometry, normals and winding to project the belt mesh in a left-handed frame.
   for(const row of [...m.v,...m.n])row[0]*=-1;
   for(const t of m.tri)t.reverse();
   m.atlas=maps;m.refined=true;
   fs.writeFileSync(path.join(root,'output/Overtime-Dev/Parts-dev5/Belt-'+id+'.png'),draw(m,288,[-.55,-2,id==='OT_Cement'?.85:1.6],2))
  }
 }
}
