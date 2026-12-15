'use strict';
const {Z,X,Y,O,T,PI,cos,sin,around,place,scaled,cyl,box,turn,rod,beam,face,xy,sweep,pipe}=require('./mesh.cjs');
const {stroke,hold}=require('./motion.cjs');
const N=16,pitch=T/N,tool=-PI/2,bed=235,ratio=2.4;
// 576 work keys per craft. Sixteen identical 20-key indexing steps avoid
// subframe aliasing between the cutter bottom and the final layer of stock.
const cut0=128/576,cut1=448/576;
const side=[-1,1],one=[1,1,1],off=[O,Z,0,O];
const clock=t=>Math.max(0,Math.min(N,N*(t-cut0)/(cut1-cut0)));
function index(t){
 const u=clock(t),j=Math.floor(u);
 return pitch*(j+stroke(u-j,.64,.996,.28))
}
function quill(t){return 39-38.9*hold(t,.136,.211,.805,.866,.3)}
function path(t){return [0,246*(1-stroke(t,.002,.132,.27)-stroke(t,.869,.999,.27)),0]}
function carriage(t){
 const q=clock(t)%1;
 return 277-19*hold(t,.158,cut0,cut1,.844)-20.4*hold(q,.012,.4,.42,.614,.25);
}
const disc=(z,r,h,c,n=24,bore=0,b=0)=>cyl([0,0,z],r,h,c,Z,n,bore,b);
const job=(...recipes)=>({recipes});
const jig=(t,s=one)=>[path(t),Z,index(t),s];
function gear(work){
 // Same casting as the conveyor part. Fill the sixteen spaces between teeth
 // with removable material. Both tooth flanks share the cutting tool profile.
 const base=[0,0,bed],s=ratio,L=1.35*s,H=8.2*s,project=tool-pitch*.5;
 work('Six-spoke gear casting',base,()=>place(base,Z,project,()=>scaled(s,()=>require('./parts-stock.cjs')('Gear'))),jig,job('Gear'));
 const profile=(z,dz=0)=>[[-.361,20.5],[-.297,19.21],[-.175,16.4],[.175,16.4],[.297,19.21],[.361,20.5],[.2,20.5],[0,20.5],[-.2,20.5]].map(([a,r])=>xy(a*pitch,r*s+dz,z));
 function solid(bottom,top,skin,shoulder){
  // This outline follows the tooth root outwards, returning clockwise
  // along the OD. Wind that wall outwards so it survives backface culling.
  const rings=shoulder?[bottom,shoulder,top]:[bottom,top];
  for(let a=1;a<rings.length;a++)for(let i=0;i<bottom.length;i++){
   const j=(i+1)%bottom.length,b=rings[a-1],u=rings[a];
   face([b[j],b[i],u[i],u[j]],a===2?4:skin)
  }
  const center=z=>[18.91*s,0,z];
  for(let i=0;i<bottom.length;i++){
   let j=(i+1)%bottom.length;
   face([center(top[0][2]),top[i],top[j]],skin,Z);
   face([center(bottom[0][2]),bottom[j],bottom[i]],2,[0,0,-1])
  }
 }
 for(let j=0;j<N;j++){
  const p=[0,0,bed+L];
  work('Rim stock '+String(j+1).padStart(2,'0'),p,()=>place(p,Z,tool-pitch*j,()=>solid(profile(.065),profile(H-L-.065,-.46*s),3,profile(H-L-.5*s))),t=>{
   const delta=clock(t)-j;
   if(delta>=.4)return off;
   const height=delta<=0?1:Math.min(1,Math.max(0,(carriage(t)-bed-L)/(H-L)));
   return height<.002?off:jig(t,[1,1,height])
  },job('Gear'))
 }
 const p=[0,0,258];
 work('Form cutter',p,()=>place(p,Z,tool,()=>{
  solid(profile(0),profile(24),4);
  box(45,0,31,14,16,14,2,2);
  box(45,0,38,16,21,5,7,1);
  box(45,0,57,13,15,36,3,1);
  for(const d of side)cyl([47,d*6,30],2,10,1,X,8);
  box(52,0,63,4,7,20,6,1)
 }),t=>[[0,0,carriage(t)-258]],job('Gear'));
 for(let d of side)work('Sheared chip '+d,[0,-49,247],()=>place([0,-49,247],Z,0,()=>{
  sweep(Array.from({length:12},(_,i)=>[d*(3+2.1*cos(i*.63)),-i*.5,1.3*sin(i*.63)]),.79,4,6);
  rod([d*2,0,-2],[d*6,-3,-.7],.51,11,5)
 }),t=>{
  const age=(clock(t)%1-.253)/.71;
  if(age<=0||age>=1)return off;
  const k=hold(age,0,.15,.73,.995);
  return [[d*14*age,-31*age,12*age-44*age*age],Y,5*d*age,[k,k,k]]
 },job('Gear'));
}
function bench(work){
 // Feed and discharge are routed in enclosed cassettes at the ends of the slide.
 for(const d of side){
  box(0,d*246,283,153,115,25,2,5);box(0,d*251,298,146,81,10,6,3);
  box(0,d*303,244,146,11,57,0,2);
  for(const j of side){
   box(j*65,d*246,249,17,117,49,2,3);
   box(j*38,d*168,226,23,252,17,3,3);
   box(j*37,d*233,208,21,73,29,1,3);
   box(j*55,d*159,239,6,212,14,4,1);
   for(let m=0;m<4;m++)cyl([j*38,d*(97+39*m),231],4,24,4,X,10);
   for(let i=0;i<3;i++)box(j*43,d*(217+i*19),304,28,5,2,1)
  }
 }
 // The cutter guide is carried on the front flange. Its throat stays clear
 // of the sliding stock. Four bolts retain the two replaceable wear plates.
 box(0,-67,344,58,29,46,2,4);
 for(let j of side){
  box(j*15,-52,332,11,23,49,3,2);box(j*15,-62,332,12,5,37,6,1);
  for(let z of [319,345])cyl([j*15,-66,z],3,6,1,Y,6)
 }
 pipe([[-16,-64,347],[-42,-78,347],[-42,-78,299],[-29,-65,284]],2.7,11);
 work('Dividing plate',[0,0,229],()=>{
  disc(229,51,11,1,48,37.4,1);
  around(32,(a,i)=>place([0,0,229],Z,a,()=>box(50,0,1,2.4,2.2,i%4?4:8,i%4?3:7)))
 },t=>[O,Z,index(t)]);
 gear(work);
 const base=[0,0,bed];
 function fixed(title,list,fn,pose=jig){work(title,base,()=>place(base,Z,0,fn),pose,{recipes:list})}
 const races=['Bearingset','SinterRing'],shafts=['Spindle','RoughShaft'];
 fixed('Stepped spindle',shafts,()=>{
  turn(O,Z,[[0,8.3],[0,31],[2,34],[8,34,3],[9,30,4],[9,19],[11,17,4],[21,17,3],[23,15,4],[23,8.3],[0,8.3,1]],3,32);
  around(12,a=>place(O,Z,a,()=>box(17,0,16,3,4,10,4,.5)))
 });
 fixed('Race and rollers',races,()=>{
  disc(7,46,14,4,48,36,1);disc(7.25,24,14.5,3,36,15,1);
  around(12,a=>cyl(xy(a,30,7),5.7,12,4,Z,14,0,.8));
  disc(13.5,36,2,11,36,24,.5);around(4,a=>cyl(xy(a,17.4,18),1.18,11,4,Z,12,0,.4))
 });
 fixed('Bearing retainer',races,()=>disc(0,43,3,3,40,19,.6),t=>{
  const v=14+5*(1-stroke(t,.138,.218));
  const d=path(t);
  return [[0,d[1],v+2],Z,index(t)]
 });
 fixed('Turned shoulder stock',shafts,()=>disc(16,34,14,2,40,18),t=>{
  const q=1-stroke(t,.249,.752);
  if(q<.002)return off;
  return [[0,path(t)[1],9*(1-q)],Z,index(t),[1,1,q]]
 });
 work('Turning insert',[0,-35,250],()=>{
   box(0,-41,279,10,12,62,3,1);
   box(0,-36,250,12,14,6,7,1);
   box(0,-30,249,8,6,4,4,1)
 },t=>[[0,-14+7*hold(t,.145,.246,.760,.838),27*(1-hold(t,.142,.24,.76,.855))+9-14*stroke(t,.247,.752)]],{recipes:shafts});
 const wire=['Spring','Coil','Contactspring'];
 // Four turns emerge through the lower lip of the travelling wire guide.
 // The pitch and feed move in opposite directions, holding the contact
 // point at a fixed azimuth even while the chuck turns underneath it.
 const wrap=t=>stroke(t,.229,.777,.21),lead=4.15;
 const arbor=t=>[path(t),Z,-4*T*wrap(t)];
 const lift=t=>quill(t)-.1+4*lead*wrap(t)+4*stroke(t,.777,.828);
 const guide=t=>[[0,0,lift(t)]];
 fixed('Winding mandrel',wire,()=>{
  disc(3,37,6,2,40,8.4,1);disc(15,24.92,19,4,48,8.4,.7);
  around(16,(a,i)=>place(O,Z,a,()=>box(36.9,0,3,1.1,2,2,i%4?4:7)))
 },arbor);
 for(const [ink,ids] of [[18,['Coil','Contactspring']],[4,['Spring']]]){
  fixed('Continuous winding '+ink,ids,()=>{
   sweep(Array.from({length:161},(_,i)=>xy(T*i/40,27,8+lead*i/40)),1.85,ink,10)
  },t=>t<.218?[[0,0,14],Z,0,[1,1,0]]:arbor(t))
 }
 fixed('Winding die',wire,()=>{
  disc(17.1,33,21.9,2,48,25.05,.35);
  disc(7.8,34,2.9,4,48,32.8,.25);disc(23,35,5,6,48,32.75,.6);
  disc(27,33,3.5,3,48,23.5,.4);
  around(12,a=>place(O,Z,a,()=>box(33,0,15,1.7,2,9,3,.4)));
  for(const d of side)box(d*35,0,32,5,11,18,3,1);
 },guide);
 fixed('Traverse sleeve',wire,()=>{
  disc(44,38,9,2,40,32.4,.8);
  disc(47,39,3,7,40,37.75,.6);
  around(12,a=>cyl(xy(a,35,39),1.35,2,4,Z,6));
 },guide);
 fixed('Feed bearing',wire,()=>{
  disc(53,32,35,3,40,29.2,.7);
  disc(74,34,7,2,40,29.2,.6)
 },t=>[[0,0,quill(t)-.1],Z,index(t)]);
 for(const d of side)fixed('Wire feed roller '+d,wire,()=>{
  cyl([d*36,-16,16],6,11,3,Z,24,0,.7);
  cyl([d*36,-16,22],3.5,1.8,4,Z,8);
  rod([d*36,-16,11],[d*29,-10,11],2.4,2)
 },guide);
 fixed('Rivet stock',['Rivets'],()=>{for(let j of side)for(let d of side)cyl([j*21,d*21,7.5],8.5,15,3,Z,14,0,.9)});
 fixed('Upset heads',['Rivets'],()=>{for(let j of side)for(let d of side)cyl([j*21,d*21,4],14,8,4,Z,18,0,1.4)},t=>{
  const f=1-.38*(1-stroke(t,.172,.215));
  return [[0,path(t)[1],15],Z,index(t),[f,f,1/(f*f)]]
 });
 fixed('Batch stamp',['Decodesurvey','Certifysurvey'],()=>{
  disc(6,47,12,20,36,11,1);
  for(let j=0;j<3;j++)disc(12.5,42-j*8,1,4,36,39-j*8);
  around(16,(a,i)=>place(O,Z,a,()=>box(36,0,13.2,i%3?6:11,2,1.5,11)))
 });
}
module.exports={bench,index,clock,quill,carriage,cut0,cut1,N,ratio,bed};
