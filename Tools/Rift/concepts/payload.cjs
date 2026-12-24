// Pack only the original platform and support tracks. No legacy towers.
module.exports=cache=>{
 const z=require('zlib'),fs=require('fs'),path=require('path')
 const original=JSON.parse(fs.readFileSync(path.join(cache,'metadata.json')))
 const included=new Set('Deck Well Bay Seal Slat Cover Console Apron Dog PitDoor Footing Crown Brace Socket Yoke Jack Shoe Toe Pile Saddle Stay Hanger'.split(' '))
 const blob=k=>z.gunzipSync(fs.readFileSync(path.join(cache,k+'.bin')))
 const stream=blob('clips'),clips=new Float32Array(stream.buffer,stream.byteOffset,stream.length/4)
 let offset=0
 const tracks=[],ids=new Map(),metadata={kinds:original.kinds,lengths:[],assets:[]}
 for(const size of original.lengths){
  let count=0
  for(let k=offset;k<offset+size;){
   const id=clips[k],kind=original.kinds[clips[k+1]],len=4+13*clips[k+3]
   if(included.has(kind)){
    if(!ids.has(id)){ids.set(id,ids.size);metadata.assets.push(original.assets[id])}
    clips[k]=ids.get(id);tracks.push(stream.subarray(k*4,(k+len)*4));count+=len
   }
   k+=len
  }
  offset+=size;metadata.lengths.push(count)
 }
 const data=blob('native'),parts=[]
 for(let i=0,k=0;i<data.length;k++){
  const n=data.readFloatLE(i),m=data.readFloatLE(i+4),end=i+20+m*4+n*10+2*(n%2)
  if(ids.has(k))parts[ids.get(k)]=data.subarray(i,end)
  i=end
 }
 return {metadata,clips:z.gzipSync(Buffer.concat(tracks)),native:z.gzipSync(Buffer.concat(parts))}
}
