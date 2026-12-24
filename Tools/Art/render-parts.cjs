'use strict';
const {shapes,views}=require('./part-atlas.cjs'),M=require('./mesh.cjs'),{render}=require('./studio.cjs'),{png,raw,make}=require('./finish.cjs'),fs=require('fs'),path=require('path'),d=require('../catalog.cjs');

const prints=[],scores=[];
const args=process.argv.slice(2),idx=Object.keys(shapes),keys=args.length?args:idx;
const w=64,n=Math.min(12,keys.length),W=n*(w+4),H=Math.ceil(keys.length/n)*(w+4),buf=Buffer.alloc(W*H*4,255),meta=[];
const by=Object.fromEntries([...d.items.map(i=>[i.district||i.id,i]),...d.industrialProducts.map(i=>[i.art,{...i,id:i.art}])]);
for(let i=0;i<W*H;i++){let t=i%W%(w+4)<w&&Math.floor(i/W)%(w+4)<w?202:25;buf.fill(t,i*4,i*4+3)}
for(let [i,key] of keys.entries()){
 const item=by[key];if(!item)throw Error(key);
 const m=M.stockFinish(()=>M.extract(shapes[key])),{lo,centre,size}=M.bounds(m),eye=views[key]||[.96,-1.68,1.12],k='P_V3_'+item.id;
 m.v=m.v.map(v=>M.mul(M.sub(v,[centre[0],centre[1],lo[2]]),48/Math.max(...size)));
 M.save(k,m);
 const rgba=render(m,256,eye,2,.89);fs.writeFileSync(path.join(raw,'I_'+k+'.png'),png(256,256,rgba));
 const tile=render(m,w,eye,4,.89),x=i%n*(w+4),y=Math.floor(i/n)*(w+4);
 for(let j=0;j<w*w;j++){let p=4*((y+Math.floor(j/w))*W+x+j%w),a=tile[j*4+3]/255;for(let l=0;l<3;l++)buf[p+l]=Math.round(tile[j*4+l]*a+202*(1-a))}
 const fp=[];for(let a=0;a<64;a+=4)for(let b=0;b<64;b+=4){let sums=[0,0,0,0];for(let u=0;u<4;u++)for(let v=0;v<4;v++){const p=((a+u)*64+b+v)*4;for(let q=0;q<3;q++)sums[q]+=tile[p+q]*tile[p+3]/255;sums[3]+=tile[p+3]}fp.push(...sums.map(t=>t/16))}
 for(const old of prints){const distance=Math.sqrt(old.fp.reduce((s,v,n)=>s+(v-fp[n])**2,0)/fp.length);scores.push([+distance.toFixed(2),old.key,key])}
 prints.push({key,fp});
 meta.push({key,title:item.title,k,tri:m.tri.length});
 if(i%10===0)console.log(i,key)
 Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,35)
}
fs.writeFileSync(path.join(raw,args.length?'../sample.png':'../inventory.png'),png(W,H,buf));if(!args.length){
fs.writeFileSync(path.join(__dirname,'../../Design/part-profiles.json'),JSON.stringify(meta,null,2));
scores.sort((a,b)=>a[0]-b[0]);fs.writeFileSync(path.join(raw,'../nearest.json'),JSON.stringify(scores.slice(0,70)));const maps=make(false);for(let k of ['finish','normal','surface'])fs.writeFileSync(path.join(raw,'T_V3'+k+'.png'),png(maps.N,maps.N,maps[k]))}
console.log(meta.length,'models')
