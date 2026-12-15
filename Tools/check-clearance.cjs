'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {buildings}=require('./catalog.cjs'),{raw}=require('./Art/finish.cjs');
const plant=require('./Art/plant.cjs'),{layout}=require('./Art/access.cjs'),{cam}=require('./Art/motion.cjs');
const {bounds}=require('./Art/mesh.cjs');
const fromSource=process.argv.includes('--source');
const rigs=fromSource?null:require('../Design/rigs.json');
const report=path.join(__dirname,'../Design/clearance.json');
const failures=new Set();
const check=(ok,msg)=>{if(!ok&&!failures.has(msg)){failures.add(msg);console.error(msg)}};
const point=(x,y,z,r=40)=>[x-r,y-r,z,x+r,y+r,z+180];
const merge=(a,b)=>a.map((v,k)=>k<3?Math.min(v,b[k]):Math.max(v,b[k]));
const intersects=(a,b)=>a[0]<b[3]&&b[0]<a[3]&&a[1]<b[4]&&b[1]<a[4]&&a[2]<b[5]&&b[2]<a[5];
const vec=v=>v.map(x=>+x.toFixed(1)).join(',');
function models(b,i){
 if(fromSource)return plant(b,i);
 const load=k=>JSON.parse(fs.readFileSync(path.join(raw,'SM_'+k+'.json'),'utf8'));
 const base=load(b.id),rs=rigs[b.id];
 return {base,hull:base.hull,pieces:rs.map(p=>load(p.name)),rigs:rs};
}
// Clip against six planes. Testing only vertices misses rails crossing a long opening.
function clips(a,b,c,box){
 let v=[a,b,c];
 for(let i=0;i<6;i++){
  const k=i%3,bound=box[i],dir=i<3?1:-1;
  let w=[],last=v[v.length-1],d0=dir*(last[k]-bound);
  for(const p of v){
   const d=dir*(p[k]-bound);
   if((d0>0)!=(d>0))w.push(last.map((x,j)=>x+(p[j]-x)*d0/(d0-d)));
   if(d>0)w.push(p);
   last=p;d0=d;
  }
  if(!w.length)return false;v=w;
 }
 return true
}
function hit(m,box){
 for(const [i,j,k] of m.tri){
  const a=m.v[i],b=m.v[j],c=m.v[k];
  if(Math.max(a[0],b[0],c[0])<=box[0]||Math.min(a[0],b[0],c[0])>=box[3]||
     Math.max(a[1],b[1],c[1])<=box[1]||Math.min(a[1],b[1],c[1])>=box[4]||
     Math.max(a[2],b[2],c[2])<=box[2]||Math.min(a[2],b[2],c[2])>=box[5])continue;
  if(clips(a,b,c,box))return [a,b,c];
 }
}
function lanes(b,a){
 const plan=layout(b),paths=[];
 if(!plan)return paths;
 const {ladders,platforms,point:socket}=plan,body=withoutAccess(b,a.base);
 const [lo,front,,hi,back,h]=platforms[0],lane=(front+back)/2;
 const path=(tag,box)=>paths.push({tag,box});
 assert.equal(ladders.length,platforms.length,b.id);
 assert.deepEqual(socket,[0,-b.w/2,h],b.id+' walkway socket');
 assert(hi-lo>=400&&h===400&&back-front>=115,b.id+' walkway dimensions');
 path('lower gallery',[lo+33,lane-40,h+1,hi-33,lane+40,h+181]);
 path('walkway approach',[-198,socket[1]-90,h+1,198,lane+40,h+181]);
 const bridge=a.hull.some(([x,y,z,X,Y,Z])=>x<=-198&&X>=198&&y<=socket[1]&&Y>=front&&Z===h);
 check(bridge,b.id+' gap at walkway threshold');
 for(let i=0;i<ladders.length;i++){
  const [x,y,start,end]=ladders[i],[left,lip,z,right,inner,top]=platforms[i],tag=i?'upper ':'lower ';
  const pitch=(end-start)/Math.round((end-start)/31);
  assert(pitch>=25&&pitch<=36&&end===top&&lip>=y&&lip-y<=20,b.id+' ladder dimensions');
  assert(right-x>=58&&x-left>=58&&inner-lip>=110,b.id+' ladder exit');
  const contact=y-49;
  // Keep the climbing volume in front of the rails and rungs.
  if(!i)path('ground approach',[x-40,contact-141,start+1,x+40,contact+40,start+181]);
  path(tag+'ladder',merge(point(x,contact,start+1),point(x,contact,end+1)));
  path(tag+'dismount',merge(point(x,contact,end+1),point(x,lip+56,end+1)));
  if(i)path('upper approach',merge(point(x,lane,start+1),point(x,contact,start+1)));
 }
 for(const [j,box] of a.hull.entries()){
  assert(box.length===6&&box.every(Number.isFinite)&&box.slice(0,3).every((v,k)=>v<box[k+3]),b.id+' collider '+j);
  for(const p of paths)check(!intersects(box,p.box),b.id+' '+p.tag+' inside collider '+j+' ['+vec(box)+']')
 }
 for(const p of paths){
  // A standing character narrows at the feet and head. Test a full-width interior core for art.
  p.art=p.box.slice();p.art[2]+=10;p.art[5]-=10;
  const t=hit(a.base,p.art);
  check(!t,b.id+' '+p.tag+' static intersection '+(t?t.map(vec).join(' / '):''))
 }
 for(const [x,y,z,h] of ladders){
  const art=[x-48,y-8,z+10,x+48,y+6,h+94];
  const t=hit(body,art);
  check(!t,b.id+' ladder crosses machine '+(t?t.map(vec).join(' / '):''));
  paths.push({tag:'ladder frame '+x,art});
 }
 return paths;
}

function withoutAccess(b,base){
 const {extract}=require('./Art/mesh.cjs'),{build}=require('./Art/access.cjs');
 const route=extract(()=>build(b));
 const equal=(i,j)=>route.v[j].every((v,k)=>Math.abs(base.v[i][k]-v)<.00001);
 const lo=base.v.findIndex((_,i)=>equal(i,0));
 assert(lo>=0&&route.v.every((_,i)=>equal(lo+i,i)),b.id+' mismatch between built access and layout');
 // A coplanar cutback can add corners to an existing ladder tread.
 // Only exempt triangles whose three corners belong to the verified route.
 const parents=base.planeParents||[],end=base.v.length-parents.length;
 assert(parents.every(i=>Number.isInteger(i)&&i>=0&&i<end),b.id+' invalid cutback parent');
 const onRoute=k=>{const i=k<end?k:parents[k-end];return i>=lo&&i<lo+route.v.length};
 return {v:base.v,tri:base.tri.filter(t=>!t.every(onRoute))}
}


// 3x4 affine transform with world position first. Vertices are local to each moving pivot.
function matrix(p,s){
 const [x,y,z,a,b,c,d,sx,sy,sz]=s,o=p.pivot;
 return [o[0]+x,o[1]+y,o[2]+z,
  sx*(1-2*(b*b+c*c)),sy*2*(a*b-c*d),sz*2*(a*c+b*d),
  sx*2*(a*b+c*d),sy*(1-2*(a*a+c*c)),sz*2*(b*c-a*d),
  sx*2*(a*c-b*d),sy*2*(b*c+a*d),sz*(1-2*(a*a+b*b))];
}
function apply(A,[x,y,z]){
 return [A[0]+A[3]*x+A[4]*y+A[5]*z,A[1]+A[6]*x+A[7]*y+A[8]*z,A[2]+A[9]*x+A[10]*y+A[11]*z];
}
function sweep(v,A){
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 for(const a of v){
  const x=a[0],y=a[1],z=a[2];
  const u=A[0]+A[3]*x+A[4]*y+A[5]*z,w=A[1]+A[6]*x+A[7]*y+A[8]*z,h=A[2]+A[9]*x+A[10]*y+A[11]*z;
  if(u<x0)x0=u;if(u>x1)x1=u;if(w<y0)y0=w;if(w>y1)y1=w;if(h<z0)z0=h;if(h>z1)z1=h
 }
 return [x0,y0,z0,x1,y1,z1]
}
const {tracks}=require('./Art/tracks.cjs');
const live=m=>m===2||m===4;
const effect=m=>[25,28,34].includes(m);
function runtime(p,track,u){
 // The status collar and gauge are controlled by machine state, independently of production.
 if(p.mode===2)return [0,0,68*u,0,0,0,1,1,1,1,0];
 if(p.mode===4)return [0,0,0,0,Math.sin((2*u-1)*1.06),0,Math.cos((2*u-1)*1.06),1,1,1,0];
 const keys=track.frames,n=keys.length,i=u*(n-(p.mode===40?1:0)),t=Math.floor(i);
 let f=i-t;
 if(p.mode===40&&Math.min(...keys[t].slice(7,10),...keys[(t+1)%n].slice(7,10))<=8)f=0;
 const a=keys[t%n],b=keys[(t+1)%n],flip=a[3]*b[3]+a[4]*b[4]+a[5]*b[5]+a[6]*b[6]<0?-1:1;
 const s=a.map((x,j)=>((1-f)*x+f*b[j]*(j>=3&&j<7?flip:1))/(j<3?32:j<7?32767:4096));
 const norm=Math.hypot(s[3],s[4],s[5],s[6]);
 for(let j=3;j<7;j++)s[j]/=norm;
 return s
}
function seam(id,p,track){
 const {period,sample}=cam(id,p),h=1e-6/period;
 const n=track.frames.length-(p.mode===40?1:0);
 let previous=runtime(p,track,0);
 for(let i=1;i<=n;i++){
  const next=runtime(p,track,i/n);
  if(!(effect(p.mode)||p.mode===40)||Math.min(...previous.slice(7,10),...next.slice(7,10))>.002){
   const dot=previous[3]*next[3]+previous[4]*next[4]+previous[5]*next[5]+previous[6]*next[6];
   const travel=Math.hypot(next[0]-previous[0],next[1]-previous[1],next[2]-previous[2]);
   check(Math.abs(dot)>.79&&travel<50,p.name+' abrupt key change');
  }
  previous=next
 }
 // Workpieces can pass into the next station at t=1. Endpoints are independent.
 if(p.mode===40)return;
 const values=u=>{
  const s=sample(u);
  // Invisible spray clusters reset between passes. Their unlit coordinates have no meaning.
  return [...(p.mode===34&&s[7]===0?[]:matrix(p,s)),...s.slice(7)]
 };
 const a=values(0),b=values(1),prev=values(1-h),next=values(h);
 const seamError=Math.max(...a.map((v,j)=>Math.abs(v-b[j])));
 const speedError=Math.max(...a.map((v,j)=>Math.abs((next[j]-v)-(b[j]-prev[j]))*1e6));
 check(seamError<.001,p.name+' loop discontinuity '+seamError);
 check(speedError<.05,p.name+' loop velocity discontinuity '+speedError);
}


// Evaluate linkages on the *interpolated*, quantized transforms delivered to the game.
// The arm error budget includes 1/32 cm position and 1/32767 quaternion rounding.
function linkages(id,rs,baked){
 const group=m=>rs.filter(p=>p.mode===m),one=m=>group(m)[0];
 let worst=0,count=0;
 function near(label,d,tolerance=.1){
  count++;worst=Math.max(worst,d);
  check(d<=tolerance,id+' '+label+' linkage error exceeds '+tolerance+' cm');
 }
 function synced(modes,run){
  const pp=modes.flatMap(group);
  for(const m of modes)assert(one(m),id+' missing follower mode '+m);
  const driver=baked[pp[0].name],n=driver.frames.length*2;
  for(const p of pp)assert.equal(baked[p.name].period,driver.period,id+' drive clock '+p.label);
  for(let j=0;j<n;j++){
   const u=j/n,poses=new Map(pp.map(p=>[p,runtime(p,baked[p.name],u)]));
   const at=p=>poses.get(typeof p==='number'?one(p):p);
   const pose=m=>matrix(one(m),at(m));
   run(at,pose,u)
  }
 }
 if(['Fittingtable','Gantry','Castingwheel'].includes(id)){
  synced([16,17,18,19,20],(at,pose)=>{
   const link=(a,b,tip)=>{
    const v=apply(pose(a),tip),o=pose(b);
    near(one(b).label,Math.hypot(v[0]-o[0],v[1]-o[1],v[2]-o[2]))
   };
   link(16,17,one(16).link);link(17,18,one(17).fore);
   link(18,19,[-27,0,-92]);link(18,20,[27,0,-92])
  })
 }
 if(id==='Gantry')synced([7,8,27],(at,pose)=>{
  near('crosshead',Math.abs(pose(7)[0]-pose(8)[0]));
  for(const p of group(27)){
   const a=matrix(p,at(p)),b=pose(8);
   near(p.label,Math.hypot(Math.abs(a[0]-b[0])-166,a[1]-b[1],a[2]-b[2]+144))
  }
 });
 if(id==='Melttower')synced([9,23,24],(at,pose)=>{
  const lower=apply(pose(24),[0,0,-961])[2];
  near('skip line',Math.abs(lower-pose(9)[2]-74),.16);
  const theta=at(9)[2]/61,r=pose(23);
  near('winding sheave',61*Math.hypot(Math.cos(theta)-r[3],Math.sin(theta)-r[5]),.19)
 });
 if(id==='Cleanbench')synced([7,28],at=>{
  for(const p of group(7)){
   const q=group(28).find(q=>q.pivot[0]===p.pivot[0]);
   near('optical carriage',Math.abs(at(p)[0]-at(q)[0]))
  }
 });
 if(id==='Rollstand')synced([0,12],at=>{
  for(const p of group(0)){
   const theta=-Math.sign(p.rate)*(at(12)[0]+103.5)/67,r=matrix(p,at(p));
   near(p.label,67*Math.hypot(Math.cos(theta)-r[3],Math.sin(theta)-r[5]))
  }
 });
 if(id==='Breaker')synced([0],at=>{
  const [a,b]=group(0);
  near('counter-rotation',167*Math.abs(at(a)[4]+at(b)[4]))
 });
 if(id==='Kiln'){
  const drum=one(0),pinion=one(30),ax=drum.axis;
  const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
  const angle=q=>2*Math.atan2(dot(ax,q.slice(3,6)),q[6]);
  const v=pinion.pivot.map((x,i)=>x-drum.pivot[i]),D=Math.hypot(...v);
  near('gear centres',Math.abs(D-320));near('shaft offset',Math.abs(dot(ax,v)));
  near('shaft parallelism',320*Math.abs(dot(ax,pinion.axis)-1));
  const blade=(a,u,r,R)=>[[r,10.5],[R,10.5],[R,-10.5],[r,-10.5]].map(([x,y])=>
   [u+x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]);
  const separate=(a,b)=>[a,b].some(poly=>[0,1].some(i=>{
   const n=[poly[i][1]-poly[i+1][1],poly[i+1][0]-poly[i][0]];
   const proj=p=>dot(p,n);
   return Math.max(...a.map(proj))<Math.min(...b.map(proj))||Math.min(...a.map(proj))>Math.max(...b.map(proj))
  }));
  check(D>Math.hypot(264,10.5)+54&&D>Math.hypot(72,10.5)+246,id+' gear root interference');
  synced([0,30],at=>{
   const a=angle(at(0)),b=angle(at(30));
   near('gear pitch alignment',128*Math.abs(Math.sin((4*a+b)/2)));
   const pitch=Math.PI/14;
   for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
    const large=blade(a%pitch+i*pitch,0,240,264);
    const small=blade(Math.PI+b%(4*pitch)+(j+.5)*4*pitch,D,50,72);
    check(separate(large,small),id+' gear teeth overlap at '+a.toFixed(3))
   }
  })
 }
 if(id==='Cylindermill'){
  const radii=[156*.86,211*.86,179*.86,34,34];
  const speeds=[...group(0),...group(33)].map((p,i)=>radii[i]*2*Math.PI/baked[p.name].period);
  assert.equal(speeds.length,radii.length);
  check(Math.max(...speeds)-Math.min(...speeds)<.01,id+' web speed mismatch')
 }
 if(id==='Wetassembly')synced([6,26],at=>{
  if(at(6)[2]<160)for(const p of group(26))near('work stop',Math.abs(at(p)[0]))
 });
 // Verify that the die is up and the gate is shut when either indexer advances.
 if(id==='Fittingtable'||id==='Castingwheel'){
  const press=id==='Fittingtable',slots=press?6:12;
  synced(press?[5,6]:[13,14],(at,pose,u)=>{
   const t=(u*slots)%1;
   if(t<.65||t>.998)return;
   if(press)near('die retraction',Math.abs(at(6)[2]-201));
   else{
    near('pour gate retraction',Math.abs(pose(14)[5])*125);
    const pour=rs.find(p=>p.label==='Caster pour');
    assert(pour,'Missing stream from pour guide');
    const scale=runtime(pour,baked[pour.name],t).slice(7,10);
    check(Math.min(...scale)<=.002,id+' pours during indexing')
   }
  })
 }
 return {constraints:count,maxJointErrorCm:+worst.toFixed(4)};
}


function contact(id,rs,spans){
 const one=m=>rs.find(p=>p.mode===m),part=p=>spans.get(p),bottom=m=>part(one(m))[2];
 if(one(16)){
  const top=id==='Fittingtable'?part(one(5))[5]:id==='Castingwheel'?one(13).pivot[2]-315+416:one(8).pivot[2]-656+293.5;
  for(const m of [19,20]){
   const gap=bottom(m)-top;
   check(gap>.3&&gap<2,id+' finger clearance '+gap.toFixed(2)+' cm')
  }
 }
 if(id==='Gantry')for(const p of rs.filter(p=>p.mode===27)){
  const gap=part(p)[2]-(one(8).pivot[2]-656+281);
  check(gap>1&&gap<15,id+' hoist jaw to roller bed '+gap.toFixed(2)+' cm')
 }
 if(id==='Shaker'){
  const [lower,upper]=rs.filter(p=>p.mode===1).map(part);
  check(upper[2]-lower[5]>5,id+' trays overlap')
 }
 if(id==='Wetassembly'){
  const gap=bottom(6)-(one(6).pivot[2]-625+525.5);
  check(Math.abs(gap-32.47)<.12,id+' tool to forged stock '+gap.toFixed(2)+' cm')
 }
}


function verify(b,a){
 const {id,l,w,h}=b,{base,pieces,rigs:rs}=a,paths=lanes(b,a),{lo,hi}=bounds(base);
 let checks=0,tri=base.tri.length,extent=[...lo,...hi],samples=0;
 const baked=tracks({[id]:rs}),spans=new Map();
 assert.equal(rs.filter(p=>p.mode===2).length,1,id);
 assert.equal(rs.filter(p=>p.mode===4).length,1,id);
 assert(rs.length===pieces.length&&pieces.length>2,id);
 for(const [i,p] of rs.entries()){
  const m=pieces[i],track=baked[p.name],mode=p.mode;
  tri+=m.tri.length;
  const vertices=[...new Map(m.v.map(v=>[v.join(','),v])).values()];
  const steps=live(mode)?16:(track.frames.length-Number(mode===40))*2,phase=cam(id,p);
  if(!live(mode))seam(id,p,track);
  let first,moved=false,seen=false,part;
  const collisions=new Set();
  for(let j=0;j<=steps;j++){
   const u=j/steps,s=runtime(p,track,u),A=matrix(p,s);
   if(j===0)first=A;
   if(!moved)moved=A.some((v,k)=>Math.abs(v-first[k])>.0001);
   const q=phase.sample(u),sc=q.slice(7,10);
   check(q.length===11&&q.every(Number.isFinite)&&Math.abs(Math.hypot(...q.slice(3,7))-1)<1e-6,p.name+' invalid pose');
   check(mode===40?sc.every(v=>v>=0&&v<8):effect(mode)?sc.every(v=>v>=0&&v<=1.64):mode===24?sc[0]===1&&sc[1]===1&&sc[2]>.19&&sc[2]<1.01:sc.every(x=>x===1),p.name+' invalid scale');
   if(mode===40&&Math.min(...s.slice(7,10))<=.002)continue;
   if(effect(mode)&&s[7]<=.002)continue;
   const span=sweep(vertices,A);
   checks+=vertices.length;samples++;
   part=part?merge(part,span):span;
   seen=true;
   for(const path of paths){
    if(collisions.has(path.tag)||!intersects(span,path.art))continue;
    const hitTri=hit({v:m.v.map(v=>apply(A,v)),tri:m.tri},path.art);
    if(hitTri){
     collisions.add(path.tag);
     check(false,id+' '+path.tag+' crosses '+p.label+' at '+(u*track.period).toFixed(3)+'s '+hitTri.map(vec).join(' / '))
    }
   }
  }
  // Recipe-selective tooling and the stock travelling under its registration
  // marks must stay in place. Reject a moving bolster just as a frozen drive.
  const fixed=(id==='Rollstand'&&['Lower brake bed','Transfer bolster','Mandrel bed -1','Mandrel bed 1','Slitting guides','Wheel nest'].includes(p.label))||
    (id==='Cylindermill'&&['Pulp web','Card web','Felt web'].includes(p.label));
  check(seen&&(fixed?(!moved&&p.mode===40&&p.recipes.length>0):moved),p.name+' unexpected movement or visibility');
  if(part){extent=merge(extent,part);spans.set(p,part)}
 }
 contact(id,rs,spans);
 const margins=[extent[0]+l/2,extent[1]+w/2,extent[2],l/2-extent[3],w/2-extent[4],h-extent[5]].map(x=>+x.toFixed(3));
 check(margins.every(x=>x>=-.02),id+' exceeds clearance '+margins);
 return {id,title:b.title,tri,parts:pieces.length,checks,margins,samples,lanes:paths.length,...linkages(id,rs,baked)}
}

const result=buildings.map((b,i)=>verify(b,models(b,i)));
if(failures.size)throw Error(failures.size+' clearance or motion checks failed. Report left unchanged.');
const total=k=>result.reduce((s,r)=>r[k]+s,0);
console.log(result.length+' envelopes, '+total('parts')+' tracked parts, '+total('samples')+
 ' visible poses, '+total('checks')+' vertex positions, '+total('lanes')+' access volumes, '+
 total('constraints')+' linkage checks passed.');
const description='Offline checks in centimetres. Margins ordered min XYZ, max XYZ. Sweeps cover the quantized keys and their interpolated midpoints. Access uses an 80 x 80 x 180 standing envelope against colliders and a 160 cm high interior core against art. Linkages and selected working clearances are checked separately. This is not a general self-intersection solver or in-game placement test.';
if(!process.argv.includes('--dry-run'))fs.writeFileSync(report,JSON.stringify({description,result},null,2)+'\n');
