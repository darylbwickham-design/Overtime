/* Export the mod's own sampled kinematics into an offline viewer.
   Run from the workspace: node mods/OvertimeDev/Tools/Rift/concepts/bake.cjs tmp/RiftQC/motion-....exe */
const path=require('path'),fs=require('fs'),z=require('zlib'),cp=require('child_process')
const root=path.resolve(__dirname,'../../../../..'),tmp=path.join(root,'tmp'),cache=path.join(tmp,'RiftQC/concepts')
fs.mkdirSync(cache,{recursive:true})
const read=p=>fs.readFileSync(p,'utf8'),dump=(name,data)=>fs.writeFileSync(path.join(cache,name),data)
const rows=[],stills=['Jack','Shoe','Deck','Well'],assets=new Map()
for(const [table,folder] of [['RiftParts','OTRift'],['RiftSkin','OTDetails/OTRift']]){
 for(const l of read(path.resolve(__dirname,'../../../Source/Highwater/Private/'+table+'.inl')).split(/\r?\n/)){
  if(!l.startsWith('{'))continue
  const [s,k,id,a,...f]=l.slice(1,l.indexOf('}')).split(', '),kind=k.split('::')[1],asset=a.split('"')[1]
  rows.push({s:+s,kind,id:+id,asset,folder,rest:f.slice(0,10).map(Number)})
 }
}
const stride=14
function output(a){
 let n=0
 for(const s of a) n+=s.length
 return Buffer.concat(a,n)
}
function sample(stage,adj,first,last,count){
 const frames=[],exe=path.resolve(process.argv[2])
 for(let i=0;i<=count;i+=32){
  let ticks=Array.from({length:Math.min(32,count+1-i)},(_,n)=>String(first+(last-first)*(i+n)/(count||1)))
  const bin=cp.execFileSync(exe,[stage+'',adj+'','--binary',...ticks],{maxBuffer:64e6})
  const data=new Float64Array(bin.buffer,bin.byteOffset,bin.byteLength/8)
  const len=data.length/ticks.length
  if(len%stride)throw Error('Invalid row width')
  for(let j=0;j<ticks.length;j++)frames.push(data.subarray(j*len,(j+1)*len))
 }
 const tracks=[]
 for(let off=0;off<frames[0].length;off+=stride){
  const row=frames[0][off+1]
  if(rows[row].kind==='Shroud'||rows[row].kind==='Plenum')continue
  let seen=false
  for(let k=0;k<=count;k++){
   const p=frames[k]
   if(p[off+1]!==row)throw Error("Unexpected order")
   if(p[off+2])seen=true
   p[off+13]=Math.max(-2000,p[off+13])
   if(k){
    let dot=0
    for(let a=6;a<10;a++)dot+=frames[k-1][off+a]*p[off+a]
    if(dot<0)for(let a=6;a<10;a++)p[off+a]*=-1
   }
  }
  if(!seen)continue
  const points=[0]
  // Split at visibility boundaries. Error limit in the source units (centimetres).
  function refine(a,b){
   if(b-a<2)return
   let err=1,mid=0,F=frames[a],L=frames[b]
   for(let k=a+1;k<b;k++){
    const w=(k-a)/(b-a),m=frames[k]
    if(m[off+2]!==F[off+2]){mid=k;break}
    if(!m[off+2])continue
    for(let c=3;c<=13;c++){
     let ix=c+off
     const e=Math.abs(m[ix]-(F[ix]*(1-w)+L[ix]*w))*(c>=6&&c<13?9000:3)
     if(e>err){err=e;mid=k}
    }
   }
   if(mid){refine(a,mid);points.push(mid);refine(mid,b)}
  }
  refine(0,count)
  if(count&&(points.length>1||frames[count].subarray(off+2,off+14).some((x,i)=>Math.abs(x-frames[0][off+2+i])>1e-7)))points.push(count)
  tracks.push([row,points.map(k=>[k/(count||1),...frames[k].subarray(off+2,off+14)])])
 }
 for(let k=0;k<rows.length;k++){
  let a=rows[k]
  if(a.s===stage&&stills.includes(a.kind))tracks.push([k,[[0,1,...a.rest,-2000]]])
 }
 const result=[]
 for(const [idx,keys] of tracks){
  const a=rows[idx]
  if(!assets.has(a.asset))assets.set(a.asset,[assets.size,a])
  const f=new Float32Array(4+keys.length*13)
  f[0]=assets.get(a.asset)[0];f[1]=kinds.indexOf(a.kind);f[2]=a.id;f[3]=keys.length
  let ix=4
  for(const v of keys){
   const [t,visible,x,y,h,u,j,w,r,s1,s2,s3,clip]=v
   f.set([t,visible,y/100,h/100,x/100,j,w,u,r,s2,s3,s1,clip/100],ix);ix+=13
  }
  result.push(Buffer.from(f.buffer))
 }
 console.log(stage,adj,count,tracks.length,Math.round(result.reduce((a,b)=>a+b.length,0)/1024)+' KiB')
 return output(result)
}
const kinds=[...new Set(rows.map(r=>r.kind))]
if(require.main===module){
 const clips=[]
 for(let s=0;s<=8;s++){
  clips.push(sample(s,Math.max(0,s-1),s?0:1,s===8?42/36:1,s===8?420:s>=6?300:s?180:0))
  if(s<8)clips.push(sample(s,s+1,-1,-.000001,30))
 }
 dump('clips.bin',z.gzipSync(output(clips),{level:6}))
 dump('metadata.json',JSON.stringify({kinds,lengths:clips.map(b=>b.length/4),assets:[...assets.keys()]}))
 const payload=[]
 let total=0
 for(const [key,[index,rec]] of assets){
  const a=JSON.parse(read(path.join(tmp,rec.folder,'Raw',key+'.json')))
  const vertex=a.v.length,idx=Uint32Array.from(a.tri.flatMap(([a,b,c])=>[a,c,b]))
  const f=new Float32Array(5),d=new Int16Array(vertex*3),n=new Int8Array(vertex*4)
  f[0]=vertex;f[1]=idx.length
  const scale=[0,0,0]
  for(const v of a.v)for(let i=0;i<3;i++)scale[i]=Math.max(scale[i],Math.abs(v[i]))
  for(let i=0;i<3;i++)f[i+2]=scale[(i+1)%3]/3276700
  for(let k=0;k<vertex;k++){
   for(let i=0;i<3;i++){
    const m=(i+1)%3
    d[3*k+i]=Math.round(32767*a.v[k][m]/(scale[m]||1))
    n[4*k+i]=Math.round(127*a.n[k][m])
   }
   n[k*4+3]=Math.floor(a.uv[k][0]*16)
  }
  total+=idx.length/3
  payload.push(Buffer.from(f.buffer),Buffer.from(idx.buffer),Buffer.from(n.buffer),Buffer.from(d.buffer))
  if(d.byteLength%4)payload.push(Buffer.alloc(2))
 }
 const geom=z.gzipSync(output(payload),{level:6})
 dump('native.bin',geom)
 console.log('Native',assets.size,total,geom.length)
}
module.exports={root,cache,read,dump,output}
