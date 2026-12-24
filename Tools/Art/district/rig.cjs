'use strict';
const M=require('../mesh.cjs'),H=require('../hardware.cjs'),{raw}=require('../finish.cjs'),data=require('../../catalog.cjs'),fs=require('fs'),path=require('path');
const {X,Y,Z,O,T,PI,add,sub,mul,spin,box,cyl,rod,ring,beam,pipe,place,plate,around,turn,cos,sin}=M;
const pair=[-1,1],step=(u,a,b)=>{const t=Math.max(0,Math.min(1,(u-a)/(b-a)));return t*t*t*(10+t*(-15+6*t))},window=(u,a,b,c,d)=>step(u,a,b)-step(u,c,d);
const pose=(delta=O,angle=0,scale=[1,1,1])=>({delta,angle,scale});
const hide=()=>pose(O,0,[0,0,0]);
function permanent(label){return /^(Ore skip|Casting ejector|Driven roll|Shear crosshead|Transfer shoe|Chuck and blank|Tailstock|Tool slide|Trunnion vessel|Metering gate|Inclined vibrating screen|Index pallet|Head carriage|Placement spindle|Work clamp|Retractable lance|Guided tool|Hydraulic ram|Barrel and ring gear|Mixer gearbox|Valve stem|Travelling grate|Concrete spreader|Take-up mandrel|Traverse eye|Hydraulic pusher|Harvest bar|Filter plate|Filter piston|Rake arms|Oven door|Saw arbor|Drum shell|Filling lance|Electrode rack|Bridge|Bogies|Suspension|Lifting yoke)\b/.test(label)}
function stock(key){
 if(!key)return null;
 const item=data.items.find(i=>i.n===key),industrial=data.industrialProducts.find(i=>i.source===key||data.raw[key]?.split('/').at(-1)+'_C'===i.source);
 const profile='P_V3_'+(item?.id||industrial?.art);
 const custom=fs.existsSync(path.resolve(raw,'../../OTProfiles/Raw/SM_'+profile+'.json'));
 const label=custom?profile:item?(item.id==='CuRod'?'P_DrawnBars':(item.district||require('../../distinct-stock.cjs').includes(item.id)?'P_OT_':'P_')+item.id):'P_'+industrial?.art;
 for(const root of ['OTProfiles','OTDistrictMerged','OTCopper','OTArtRev','OTArt','HWArt6','HWArt5','HWArt33']){
  const f=path.resolve(raw,'../../'+root+'/Raw/SM_'+label+'.json');
  if(fs.existsSync(f)){
   const m=JSON.parse(fs.readFileSync(f)),{centre,lo,size}=M.bounds(m);
   m.v=m.v.map(p=>mul(sub(p,[centre[0],centre[1],lo[2]]),86/Math.max(...size)));
   return m
  }
 }
 return null;
}
function rig(b,index,bodyOnly=false){
 const key=b.id.slice(2),jobs=data.recipes.filter(r=>r.machine===b.n),rig=[],tracks={},pieces=[];
 const sample=jobs.find(r=>Object.keys(r.o).some(k=>!data.fluids.includes(k))&&Object.keys(r.i).some(k=>!data.fluids.includes(k)))||jobs[0];
 function moving(label,pivot,axis,mode,f,samplePose,period=4,prefix='Drive',recipes=null){
  const name=prefix+'_'+b.id+'_'+rig.length;
  const m=typeof f==='function'?M.extract(f):f;
  m.v=m.v.map(p=>sub(p,pivot));
  if(!bodyOnly)M.save(name,m);
  const frames=[],N=mode===40?97:mode===0?96:0;
  for(let j=0;j<N;j++){
   const u=j/96,{delta,angle,scale}=samplePose(u),v=[...mul(delta,32),...mul(axis,32767*sin(angle/2)),32767*cos(angle/2),...mul(scale,4096),0].map(Math.round);
   if(!v.every(x=>Math.abs(x)<=32767))throw Error(name+' invalid '+v);
   frames.push(v)
  }
  const p={name,label,pivot,mode,hardware:mode!==40||permanent(label),recipes,axis};
  rig.push(p);tracks[name]={frames,period,timing:[1.3,1.7,0],beat:0};pieces.push({p,m,samplePose,axis});
 }
 const work=(label,pivot,axis,f,fn,prefix,recipes)=>moving(label,pivot,axis,40,f,fn,1,prefix,recipes);
 const loop=(label,pivot,axis,f,fn,seconds)=>moving(label,pivot,axis,0,f,fn,seconds);
 function carrier(s,x1,x2,y,z,a,b,ordinal=0){
  const side=s<0?'i':'o',key=Object.keys(sample[side]).filter(k=>!data.fluids.includes(k))[ordinal];
  const m=stock(key)||M.extract(()=>{box(0,0,14,70,49,28,3,5);box(0,0,29,60,44,4,6)});
  m.v=m.v.map(p=>add(p,[x1,y,z]));
  work(s<0?'Charge':'Product',[x1,y,z],Z,m,u=>u<a||u>b?hide():pose([(x2-x1)*step(u,a,b),0,0]),(s<0?'Feed':'Goods')+ordinal);
  if(!key)pieces.at(-1).empty=true;
 }
 function visual(body,u){
  const out=M.blank();M.merge(out,body);
  for(const {p,m,samplePose,axis,empty} of pieces){
   if(empty||p.recipes&&!p.recipes.includes(sample.id))continue;
   const {delta,angle,scale}=samplePose?samplePose(u):pose();
   if(Math.min(...scale)<.002)continue;
   const v=m.v.map(q=>spin(q.map((x,i)=>x*scale[i]),axis,angle)),n=m.n.map(q=>spin(q,axis,angle));
   M.merge(out,{...m,v,n},add(p.pivot,delta))
  }
  return out
 }
 function controls(){H.controls(b,index,(label,pivot,axis,rate,mode,f)=>moving(label,pivot,axis,mode,f,null),284)}
 return {b,index,key,rig,tracks,work,loop,carrier,controls,jobs,sample,visual,pieces}
}
function foot(x,y,w,d,z=0){
 box(x,y,z+10,w,d,20,2,6);box(x,y,z+26,w*.79,d*.76,14,1,4);
 for(let s of pair)for(let v of pair)cyl([x+s*(w/2-13),y+v*(d/2-13),z+23],6,9,4,Z,6)
}
function fl(x,y,z,r,c=3){H.collar([x,y,z],Z,r,17,10,c)}
function motor(x,y,z,r,l,c=8){
 cyl([x,y,z],r,l,c,X,16,0,4);
 for(let i=-3;i<=3;i++)cyl([x+i*l*.108,y,z],r+6,6,2,X,12);
 for(const s of pair){cyl([x+s*l*.5,y,z],r+3,15,3,X,16,0,3);cyl([x+s*(l*.5+12),y,z],r*.71,17,1,X,12);box(x+s*l*.32,y,z-r,25,r*1.6,26,2,3)}
 box(x,y,z+r,l*.42,r*.95,22,1,3);box(x,y,z+r+12,l*.44,r,6,6);
 pipe([[x,y-10,z+r+4],[x,y-r-25,z+r+4],[x,y-r-25,z-r-6],[x+l*.35,y-r-25,z-r-6]],4,1,2)
}
function rail(x1,x2,y,z,h=103){
 const n=Math.ceil((x2-x1)/130);
 for(let j=0;j<=n;j++){const x=x1+(x2-x1)*j/n;box(x,y,z+5,19,21,13,1,2);rod([x,y,z],[x,y,z+h],4,3)}
 for(let q of [.5,1])rod([x1,y,z+h*q],[x2,y,z+h*q],4,7)
}
function tower(x,y,z,h,r,c=4,levels=3){
 turn([x,y,z],Z,[[0,0],[0,r*.79],[26,r*.79,2],[48,r,3],[h-53,r,c],[h-20,r*.76,4],[h-15,r*.43,3],[h,r*.43,2],[h,0,2]],2,24);
 for(let j=0;j<levels;j++){let v=z+59+(h-128)*j/(levels-1);cyl([x,y,v],r+5,15,2,Z,22);cyl([x,y,v+10],r+7,6,j%2?3:6,Z,22)}
 fl(x,y,z+h,r*.53);
 for(const s of pair)rod([x+s*r*.72,y-r*.72,z+54],[x+s*r*.72,y-r*.72,z+h-56],5,3);
 for(let j=0;j<4;j++)box(x,y-r-6,z+h*.55+j*11,36-j*4,11,5,1)
}
function ported(x,y,z,r,h,c=6){
 cyl([x,y,z+h*.5],r,h,c,Z,20,0,7);for(let s of [11,h-11])fl(x,y,z+s,r+7);
 cyl([x,y,z+h+12],r*.78,20,2,Z,18);cyl([x,y,z+h+27],r*.44,12,4,Z,14)
}
function dial(x,y,z,r=32){
 cyl([x,y,z],r+6,22,1,Y,22);cyl([x,y-12,z],r,5,5,Y,22);
 plate([x,y-15,z],X,Z,r*1.95,r*1.95,37);ring([x,y-16,z],Y,r+1,4,3);
 rod([x,y-18,z],[x+r*.57,y-18,z+r*.48],2,15,6)
}
function fan(g,x,y,z,r,rpm=1){
 cyl([x,y,z],r+13,24,1,Z,24);ring([x,y,z+18],Z,r+6,9,6);
 g.loop('Impeller',[x,y,z+23],Z,()=>{
  cyl([x,y,z+23],r*.2,23,3);around(7,t=>place([x,y,z+23],Z,t,()=>place([r*.55,0,0],X,.29,()=>box(0,0,0,r*.69,r*.19,5,4,1))))
 },u=>pose(O,T*u*2),rpm);
 for(const f of [.38,.68,1])ring([x,y,z+47],Z,r*f,3,2);
 around(5,t=>rod([x,y,z+46],[x+cos(t)*r,y+sin(t)*r,z+46],3,2))
}
function sight(g,x,y,z,h,r,c=9,index=0,phase=.12){
 for(const s of pair)rod([x+s*(r+7),y,z],[x+s*(r+7),y,z+h],5,4);
 for(let q of [0,h])cyl([x,y,z+q],r+14,20,2,Z,12);
 box(x,y+r,z+h/2,2*r,16,h,1,3);
 for(let i=1;i<8;i++)box(x+r+8,y-10,z+h*i/8,i%2?14:22,7,4,7);
 g.work('Process level '+index,[x,y,z],Z,()=>cyl([x,y,z+h/2],r,h,c,Z,16),u=>pose(O,0,[1,1,.12+.8*window(u,phase,phase+.24,.65,.97)]),'Sight'+index)
}
function run(nodes,r,c,...rest){if(nodes.slice(1).every((v,j)=>M.len(sub(v,nodes[j]))>r*4.8))return M.pipe(nodes,r,c,...rest);for(let i=1;i<nodes.length;i++){rod(nodes[i-1],nodes[i],r,c,12);if(i<nodes.length-1)cyl(nodes[i],r*1.24,r*2.33,c,Z,12,0,r*.57)}}
module.exports={...M,pipe:run,H,rig,pair,step,window,pose,hide,foot,fl,motor,rail,tower,ported,dial,fan,sight};
