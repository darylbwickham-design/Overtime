'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {buildings}=require('./catalog.cjs'),{raw}=require('./Art/finish.cjs');
let total=0,samples=0;
const blocked=[];
for(const {id} of buildings){
 const {v,n,uv,tri}=JSON.parse(fs.readFileSync(path.join(raw,'SM_'+id+'.json')));
 const indices=uv.flatMap(([u,t],i)=>Math.floor(u*8)+Math.floor(t*8)*8===41?[i]:[]);
 assert.equal(indices.length,4,id);
 assert(indices.every(i=>n[i][1]<-.999),id);
 const [a,,c]=indices.map(i=>v[i]);
 assert(Math.abs((c[0]-a[0])/(c[2]-a[2])-1.8)<.001,id);
 const hits=[];
 for(const [i,j,k] of tri){
  const A=v[i],B=v[j],C=v[k];
  if(Math.min(A[1],B[1],C[1])>=a[1]-.05||Math.max(A[0],B[0],C[0])<a[0]||Math.min(A[0],B[0],C[0])>c[0]||Math.max(A[2],B[2],C[2])<a[2]||Math.min(A[2],B[2],C[2])>c[2])continue;
  const x=B[0]-A[0],z=B[2]-A[2],u=C[0]-A[0],w=C[2]-A[2],det=x*w-z*u;
  if(Math.abs(det)<1e-5)continue;
  for(let col=0;col<13;col++)for(let row=0;row<7;row++){
   const X=a[0]+(c[0]-a[0])*(col+.5)/13-A[0],Z=a[2]+(c[2]-a[2])*(row+.5)/7-A[2];
   const l=(X*w-Z*u)/det,m=(x*Z-z*X)/det;
   if(l>=0&&m>=0&&l+m<=1&&A[1]+l*(B[1]-A[1])+m*(C[1]-A[1])<a[1]-.05)hits.push([col,row,i]);
  }
 }
 if(hits.length)blocked.push([id,hits.length,hits[0]]);
 total++;samples+=91;
}
console.log({total,samples,blocked});assert.equal(blocked.length,0);
