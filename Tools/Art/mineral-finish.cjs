'use strict';
// Hand-sized specimens. Clip a polyhedron with cleavage and break planes,
// project striations in object space and retain a hard break between faces.
const M=require('./mesh.cjs'),{X,Y,Z,add,mul,unit,sub,cross,dot,mix,spin,len}=M;
const ores={
 Siderite:[52,52,53,54],Chalcopyrite:[55,56,55,54],Marl:[57,57,57,53],Shale:[58,58,58,54],
 Quartzite:[59,59,57,59],Laterite:[60,60,52,53],Brimstone:[61,61,61,53],
 Auriferite:[54,54,55,53],Breccia:[62,62,62,54],Veinstone:[63,63,58,63]
};
const fines={
 Crush:'Siderite',OT_OreCopper:'Chalcopyrite',coal:'Shale',OT_OreBauxite:'Laterite',OT_RawQuartz:'Quartzite',
 sulfur:'Brimstone',OT_OreGold:'Auriferite',OT_SAM:'Breccia',OT_OreUranium:'Veinstone',
 aggregate:[53,54,57,53],furnace_slag:[54,58,52,54],granulated_slag:[54,54,58,56],
 OT_PetroleumCoke:[58,58,54,58],Clinker:[52,60,53,60],mineral_scale:[57,53,57,54],
 backfill:[53,54,52,53],spent_refractory:[52,53,60,54],cullet:[28,31,56,57],
 Richiron:[54,54,52,54],Tinfines:[54,4,3,54],Cassiterite:[54,52,58,54],CopperFlake:[10,18,11,10],
 MillScale:[54,58,2,54],FlyAsh:[53,54,53,54],Coke:[58,54,58,58],CoalFines:[58,58,2,58],
 Gangue:[53,54,53,52],Flux:[57,53,57,57],BlackSand:[58,54,58,54],Redsand:[60,60,53,60],
 Grit:[54,53,54,54],CuSlag:[54,56,58,52]
};
const all=[...Object.keys(ores),...Object.keys(fines)];
function build(id,custom){
 let seed=9349; for(const ch of id)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),range=(a,b)=>a+rand()*(b-a);
 function stone(pos,span,c,angle=0,tilt=0,kind='stone',lite=false){
  const sides=[],cube=kind==='cube',flake=kind==='bed',prism=kind==='prism';
  const axis=(p)=>spin(spin(p,Y,tilt),Z,angle);
  const plane=(d,w)=>sides.push({d:unit(d),w});
  if(prism){
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3;plane([Math.cos(a),Math.sin(a),0],.82);
    plane([.7*Math.cos(a),.7*Math.sin(a),1],range(.77,.86));
   }
   plane([0,0,-1],.94)
  }else{
   for(let a of [X,Y,Z])for(let s of [-1,1]){
    const jitter=cube?.008:flake&&a===Z?.032:.17;
    plane(mul(a,s).map(q=>q+range(-jitter,jitter)),cube?.93:range(.76,1))
   }
   for(let i=0;i<(cube?8:lite?9:34);i++){
    let z=range(-1,1),a=i*2.39996+range(-.39,.39),r=Math.sqrt(1-z*z);
    plane(cube?[i&1?1:-1,i&2?1:-1,i&4?1:-1]:[r*Math.cos(a),r*Math.sin(a),z],cube?range(1.26,1.47):range(.77,1.08))
   }
  }
  for(const q of sides){
   const [a,b]=M.frame(q.d),origin=mul(q.d,q.w);
   let poly=[[4,4],[-4,4],[-4,-4],[4,-4]].map(([x,y])=>add(origin,add(mul(a,x),mul(b,y))));
   for(const cut of sides){
    if(cut===q)continue;
    const p=[];
    for(let i=0;i<poly.length;i++){
     const A=poly[i],B=poly[(i+1)%poly.length],h=dot(A,cut.d)-cut.w,j=dot(B,cut.d)-cut.w;
     if(h<=0)p.push(A);if((h>0)!=(j>0))p.push(mix(A,B,h/(h-j)))
    }
    poly=p;if(poly.length<3)break;
   }
   if(poly.length<3)continue;
   const normal=unit(axis(q.d.map((v,i)=>v/span[i])));
   const points=poly.map(p=>add(pos,axis(p.map((v,i)=>v*span[i]))));
   const u=poly.map(p=>[.5+.28*dot(a,p),.5+.28*dot(b,p)]);
   const normals=poly.map(p=>unit(mix(normal,unit(axis(p)),cube||prism?.025:lite?.24:.34)));
   for(let i=1;i<poly.length-1;i++){
    let ii=[0,i,i+1],f=ii.map(k=>points[k]);
    if(len(cross(sub(f[1],f[0]),sub(f[2],f[0])))>1e-4)M.face(f,c,ii.map(k=>normals[k]),ii.map(k=>u[k]));
   }
  }
 }
 if(typeof custom==='function')return custom(stone);
 const mineral=ores[id],pal=mineral||ores[fines[id]]||fines[id];
 if(!mineral){
  const fine=/Fines|Tinfines|RawQuartz|granulated|Sand|sand|FlyAsh/.test(id),n=fine?105:75;
  for(let i=n-1;i>=0;i--){
   let t=i*2.39996+rand()*.35,r=Math.sqrt(i/n),s=range(.6,1.26)*(fine?3.25:4.15)*(1.14-.25*r);
   stone([20*r*Math.cos(t),15.5*r*Math.sin(t),s*.78+(1-r)*(fine?8.2:10.5)],[s,s*range(.56,1),s*range(.52,1)],pal[i%5===4?0:i%4],t,range(-.6,.6),'stone',true)
  }
  return;
 }
 const coal=id==='Shale',chalk=id==='Marl',isCrystal=['Brimstone','Breccia','Quartzite'].includes(id);
 if(coal){
  for(let i=0;i<5;i++)stone([-4+i*1.6,2,2.6+i*4.3],[18-i*1.15,11-i*.58,3.25],58,-.26+rand()*.23,-.11,'bed');
 }else{
  stone([-3,3,isCrystal?6:10],[16,12,isCrystal?7:12],pal[0],-.39,-.18);
  stone([10,2,6],[10,9,7],pal[1],.43,.14);
  if(!isCrystal){
   stone([-9,4,16],[10,9,chalk?6:8],pal[1],.67,-.24);
   stone([5,6,16],[9,8,7],pal[2],.32,.37);
  }
 }
 if(isCrystal){
  const violet=id==='Breccia';
  for(const [x,y,h,r,lean] of [[-8,3,11,6,-.47],[1,5,15,7,.14],[10,1,9,5,.57],[-2,-4,7,5,-.3],[6,-5,6,4,.23]]){
   stone([x,y,10+h*.45],[r,r,violet?r*1.15:h],pal[0],range(-.4,.45),lean,violet?'cube':'prism')
  }
 }
 if(id==='Chalcopyrite'||id==='Auriferite'||id==='Siderite'){
  for(let i=0;i<9;i++){
   const r=range(1.7,4.15);
   stone([-11+2.3*i,-5+Math.sin(i)*1.6,12+Math.sin(i*.48)*4],[r,r*.9,r],id==='Siderite'?52:id==='Chalcopyrite'&&i%4===1?56:55,rand()*2,rand()-.5,'cube')
  }
 }
 for(let i=0;i<25;i++){
  let a=i*2.3999,t=range(.72,1.12),r=(i<4?5.7:range(.95,3.3));
  stone([16.7*Math.cos(a)*t,12.5*Math.sin(a)*t,r*.71],[r*1.16,r*.91,r*(coal?.42:.82)],pal[i%4],a,range(-.35,.35),'stone',true)
 }
}
module.exports={build,all,ores,fines};

