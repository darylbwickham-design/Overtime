// Sample physical shaft clearance on the same post-bake tracks as the GPU.
const fs=require('fs'),path=require('path')
const run=fs.readFileSync(path.join(__dirname,'test-unreal.cjs'),'utf8').split('const ends=')[0]
eval(run+'\n('+audit.toString()+')()')
function audit(){
 const bounds=Array.from({length:slots},()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity,[]])
 let start=header+60
 for(let j=0;j<ng;j++){
  const count=u[start++],idx=u[start++],zone=u[start++]
  if(zone>4)for(let k=0;k<count;k++){
   const x=start+8*k,id=f[x+6],t=bounds[id]
   t[6].push(x)
   for(let m=0;m<3;m++){
    t[m]=Math.min(t[m],f[x+m]); t[m+3]=Math.max(t[m+3],f[x+m])
   }
  }
  start+=8*count+idx
 }
 for(let section=5;section<=7;section++){
  const q=[126,166,206][section-5], floor=[34,96,148][section-5]*100
  const max=[0,0,0],hits=[],min=[1e9,1e9,1e9]
  for(let id=0;id<slots;id++){
   if(zones[id]!==section)continue
   const t=bounds[id],a=keys[id]
   let last=''
   for(let frame=(q+4)*hz;frame<=(q+40)*hz;frame+=3){
    const row=sample(id,frame)
    if(row[12]>floor)continue
    const tag=row.slice(0,12).join()
    if(tag===last)continue
    last=tag
    let lo=row[11],hi=row[11]
    for(let d=0;d<3;d++){
     const w=row[d+8]
     lo+=w*t[d+(w<0?3:0)];hi+=w*t[d+(w<0?0:3)]
    }
    if(hi<1||lo>=floor-1)continue
    for(const p of t[6]){
     const x=f[p],y=f[p+1],z=f[p+2]
     const height=x*row[8]+y*row[9]+z*row[10]+row[11]
     if(height<1||height>=floor-1)continue
     const cell=height<3400?0:height<9600?1:2
     const xx=x*row[0]+y*row[1]+z*row[2]+row[3],yy=x*row[4]+y*row[5]+z*row[6]+row[7]
     const r=xx*xx+yy*yy
     if(r>max[cell]){
      max[cell]=r; hits[cell]=[id,frame/hz,Math.round(height)]
     }
    }
   }
  }
  console.log(section+1,'peak feed radii (cm)',max.map(x=>Math.sqrt(x).toFixed(2)),hits)
 }
}
