'use strict';
// All geometry is in centimetres. The factory's output side faces +X.
const fs=require('node:fs'),path=require('node:path'),catalog=require('./catalog.cjs');
const {cam}=require('./Art/motion.cjs');
const {raw,png,make}=require('./Art/finish.cjs');
const M=require('./Art/mesh.cjs'),{stock,outcrop}=require('./Art/stock.cjs'),plant=require('./Art/plant.cjs'),{render,draw}=require('./Art/studio.cjs');
const project=path.resolve(__dirname,'..'),rigs={},audit={},thumbs=[];
const write=(id,bytes)=>fs.writeFileSync(path.join(raw,id+'.png'),bytes);
make(false);
const cutback=[];
function save(id,model,collider){
 cutback.push(require('./Art/planes33.cjs')(model,id));
 M.save(id,model,collider);
 const {lo,hi}=M.bounds(model);
 audit[id]={tris:model.tri.length,min:lo.map(v=>+v.toFixed(3)),max:hi.map(v=>+v.toFixed(3))};
}
function icon(id,m,eye){
 const pixels=render(m,256,eye,3);
 write('I_'+id,png(256,256,pixels));thumbs.push(pixels);
}
function sheet(id,cols,step,thumbs){
 const w=cols*step,h=Math.ceil(thumbs.length/cols)*step,bytes=new Uint8ClampedArray(w*h*4);
 for(let i=0;i<bytes.length;i+=4)bytes.set([219,225,215,255],i);
 for(let i=0;i<thumbs.length;i++){
  let pix=thumbs[i];
  for(let x=0;x<step;x++)for(let y=0;y<step;y++){
   let ix=((Math.floor(i/cols)*step+y)*w+(i%cols)*step+x)*4;
   let get=(dx,dy)=>4*(Math.floor((y+dy)*256/step)*256+Math.floor((x+dx)*256/step));
   let v=[0,0,0];for(let u of [.25,.75])for(let t of [.25,.75]){
    const q=get(u,t),a=pix[q+3]/255;
    for(let k=0;k<3;k++)v[k]+=(a*pix[q+k]+(1-a)*bytes[ix+k])*.25
   }
   bytes.set(v,ix)
  }
 }
 fs.writeFileSync(path.resolve(raw,'../'+id+'.png'),png(w,h,bytes))
}
for(const [j,b] of catalog.buildings.entries()){
 console.log('Forge '+b.id);
 const a=plant(b,j);save(b.id,a.base,a.hull);
 const m=M.merge(M.blank(),a.base);rigs[b.id]=a.rigs;
 for(let [i,p] of a.pieces.entries()){
  const r=a.rigs[i];save(r.name,p);if([25,28,34,40].includes(r.mode)&&!r.hardware)continue;
  const pose=cam(b.id,r).sample(0);
  const vec=pose.slice(3,6),rotate=x=>M.add(x,M.mul(M.cross(vec,M.add(M.cross(vec,x),M.mul(x,pose[6]))),2));
  M.merge(m,{...p,v:p.v.map(rotate),n:p.n.map(rotate)},M.add(r.pivot,pose.slice(0,3)))
 }
 const eye=({Mixer:[.36,-1,.88],Washdeck:[.43,-1,1.13],Alloypot:[.39,-1,.71],Rollstand:[1.09,-1.26,.91]})[b.id]|| (b.ports[0]<0?[.85,-1.65,.57]:[0,2,7,8,16].includes(j)?[-1.02,-1.51,.74]:[-1.32,-1.13,.66]);
 const {lo,hi}=M.bounds(m);
 if(lo[2]<-.5||hi[2]>b.h+.01||Math.max(-lo[0],hi[0])>b.l/2+.01||Math.max(-lo[1],hi[1])>b.w/2+.01)throw Error('Outside clearance '+b.id+JSON.stringify([lo,hi]));
 if(!process.env.HW_HEADLESS)icon(b.id,m,eye);
 if(b.id==='Melttower'){
  let pixels=render(m,128,eye,4,.87);
  for(let i=0;i<pixels.length;i+=4){
   let a=pixels[i+3]/255;
   for(let k=0;k<3;k++)pixels[i+k]=pixels[i+k]*a+[13,36,42][k]*(1-a);
   pixels[i+3]=255
  }
  fs.writeFileSync(path.join(project,'Resources/Icon128.png'),png(128,128,pixels))
 }
}
save('Span',require('./Art/parts5.cjs').span());
const ore=outcrop();save('Outcrop',ore);thumbs.push(render(ore,256));
if(!process.env.HW_HEADLESS)sheet('Machinery',5,256,thumbs);thumbs.length=0;
for(const p of catalog.items){
 const m=stock(p.id);save('P_'+p.id,m);
 if(!process.env.HW_HEADLESS)icon('P_'+p.id,m,p.id==='Cloudengine'?[1.41,-1.16,.83]:[.95,-1.46,1.18])
}
if(!process.env.HW_HEADLESS)sheet('Stores',10,128,thumbs);
for(const [key,d] of Object.entries({rigs,geometry:audit}))fs.writeFileSync(path.join(project,'Design',key+'.json'),JSON.stringify(d,null,2)+'\n');
const total=Object.values(audit).reduce((x,m)=>x+m.tris,0);
fs.writeFileSync(path.join(project,'Design','cutback.json'),JSON.stringify(cutback,null,1)+'\n');
console.log(Object.keys(audit).length+' meshes, '+total+' triangles, '+Object.values(rigs).flat().length+' moving parts');
