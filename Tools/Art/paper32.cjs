'use strict';
// All heights relative to the machinery deck origin, before the 227 cm lift.
// A single feed curve drives roll travel, web registration and all three cuts.
const {X,Y,Z,O,T,PI,sin,cos,box,beam,turn,cyl,plate,add,sub,mul,unit,rod,place,pipe,face}=require('./mesh.cjs');
const {stroke,hold}=require('./motion.cjs');
const both=[-1,1],parts=[0,1,2],off=[O,Z,0,O],hw={hardware:true};
const length=236,pitch=.225,cut=755,level=548,mid=cut+length/2,width=405,thick=10;
const pause=t=>stroke(t,0,.106,.26);
const feed=t=>parts.reduce((s,i)=>s+length*pause(t-pitch*i),0);
const take=t=>475*stroke(t,.783,.914,.29);
const descend=t=>10*stroke(t,.211,.264)+10*stroke(t,.436,.489)+164*stroke(t,.665,.773,.27);
const low=t=>487-descend(t);
const lift=t=>low(t)+184*stroke(t,.920,.996,.31);
const cycle=(t,a,b,c,d)=>parts.reduce((v,i)=>v+hold(t-i*pitch,a,b,c,d,.31),0);
const pull=t=>cycle(t,.141,.158,.189,.210);
const clamp=t=>cycle(t,.102,.123,.158,.181);
const knife=t=>cycle(t,.115,.142,.151,.176);
const recipes=[['Pulp',19,['Mineralpulp','ShredRag']],['Card',5,['Cardstock']],['Felt',30,['Felt','ImpregnatedFelt']]];
// Each stage owns its sheet from the first 1 mm of feed right through to
// discharge. The knife releases it only after the stroke has stopped.
function sheet(t,i){
 const q=t-pitch*i,f=pause(q),h=low(t)+5+i*thick;
 if(f<.0021||t>.919)return off;
 const air=Math.min(1,Math.max(0,(q-.158)/.049));
 const z=level+(h-level)*air*air;
 return [[0,take(t),z-level],Z,0,[f,1,1]]
}
const A=[-519.55,0,564.05],B=[-44.96,0,681.96],C=[37.61,0,683.63],D=[518.06,0,584.67];
const alpha=Math.atan2(C[2]-D[2],D[0]-C[0]),R=167;
const E=[D[0]+(D[2]-level-R*(1-cos(alpha)))/Math.tan(alpha),0,level+R*(1-cos(alpha))];
const F=[E[0]+R*sin(alpha),0,level],G=[cut,0,level];
function makePath(){
 const path=[];
 const straight=(a,b)=>{
  const angle=Math.atan2(a[2]-b[2],b[0]-a[0]),len=Math.hypot(b[0]-a[0],b[2]-a[2]);
  path.push({len,n:1,eval:u=>[add(a,mul(sub(b,a),u)),angle]})
 };
 straight(A,B);
 const a=Math.asin(B[0]/186.46),b=Math.asin(C[0]/186.46);
 path.push({len:(b-a)*186.46,n:10,eval:u=>{
  const q=a+(b-a)*u;return [[186.46*sin(q),0,501+186.46*cos(q)],q]
 }});
 straight(C,E);
 path.push({len:alpha*R,n:6,eval:u=>{
  const q=(1-u)*alpha;return [[F[0]-R*sin(q),0,level+R*(1-cos(q))],q]
 }});
 straight(F,G);
 return path
}
const path=makePath(),span=path.reduce((s,w)=>s+w.len,0);
function along(d){
 for(const v of path){if(d<=v.len)return v.eval(d/v.len);d-=v.len}
 return [G,0]
}
function web(c){
 let last=null;
 for(const v of path)for(let j=last?1:0;j<=v.n;j++){
  const [p,a]=v.eval(j/v.n);
  const q=(d,s)=>add(p,[5*s*sin(a),width*.5*d,5*s*cos(a)]);
  const row=[q(-1,1),q(1,1),q(1,-1),q(-1,-1)];
  if(last)for(let k=0;k<4;k++){
   const l=(k+1)%4;
   face([last[k],row[k],row[l],last[l]],c)
  }
  last=row
 }
 face(last,c,X)
}
function registration(t,j){
 // Three marks cross the knife. They remain on their original sheet when
 // it leaves the feed line. Registrations farther upstream never wrap.
 const d=feed(t)-length*j-14;
 if(d<0){
  if(span+d<0)return off;
  const [p,a]=along(span+d);
  return [add(p,[5.56*sin(a),0,5.56*cos(a)]),Y,a]
 }
 const q=sheet(t,j);
 if(q===off)return off;
 return [[cut+d-length*Math.max(0,(feed(t)/length-j)-1),take(t),level+5.56+q[0][2]]]
}
function material(work){
 for(const [name,c,list] of recipes){
  const group={recipes:list};
  work(name+' web',O,()=>web(c),()=>[O],group);
  for(const i of parts)work(name+' sheet '+i,[cut,0,level],()=>{
   box(mid,0,level,length,width,thick,c,.8);
   for(const d of both)box(mid,width*.5*d,level-1.2,length-3,1,1.6,c===5?30:17)
  },t=>sheet(t,i),group)
 }
 for(let j=0;j<9;j++)work('Web registration '+j,O,()=>{
  for(const d of both){
   box(0,178*d,0,6,29,.95,1);box(-6.8,181*d,0,3,22,.95,20);
   box(0,148*d,0,3,18,.95,30)
  }
 },t=>registration(t,j));
}
// Tangent pair around the web. Exactly four full turns feed three sheets.
const pinch=3*length/(4*T),strip=[639,0,D[2]-(639-D[0])*Math.tan(alpha)];
function nip(work){
 // The entry nose shelters the wrap point at the felt cylinder.
 box(-516,0,593,102,446,23,2,6);
 for(let d of both){
  box(-515,220*d,517,86,19,164,1,4);
  box(-516,d*190,605,91,35,10,6,2);
  box(645,253*d,449,103,65,405,2,9);
  box(645,255*d,620,117,78,78,6,9)
 }
 for(const d of both){
  const p=add(strip,[d*(pinch+5)*sin(alpha),0,d*(pinch+5)*cos(alpha)]);
  for(const s of both)cyl(add(p,[0,285*s,0]),34,17,1,Y,18,13,2);
  work('Nip roll '+d,p,()=>{
   cyl(p,pinch,419,3,Y,28,0,1.3);
   for(const s of both){
    cyl(add(p,[0,s*252,0]),11,101,3,Y,12);
    cyl(add(p,[0,s*302,0]),21,14,6,Y,12,0,1.5);
    box(p[0]+12,310*s,p[2],16,4,7,2,1)
   }
   for(let j=0;j<4;j++)place(p,Y,T*j/4,()=>box(0,0,pinch-.4,3,404,1.5,4,.3))
  },t=>[O,Y,-d*feed(t)/pinch],hw)
 }
}
function shear(work){
 // The clamp is upstream of the falling blade, above the fixed anvil.
 box(725,0,525,52,424,36,1,3);
 box(749,0,534,12,424,18,4,1);
 for(const d of both){
  const y=d*253;
  box(736,y,390,83,77,324,1,8);
  box(742,y,630,92,82,234,2,10);
  box(742,y+d*41,633,54,15,170,1,2);
  box(756,y+d*47,633,22,12,175,3,2);
  cyl([745,y,729],34,58,6,Z,18,0,3);
  cyl([745,y,758],28,10,2,Z,14);
  for(const h of [583,711])cyl([724,y+d*49,h],7,9,4,Y,6);
  pipe([[739,y+d*24,669],[739,y+d*77,669],[700,y+d*77,669],[700,y+d*77,450],[736,y,450]],9,3,2.5)
 }
 box(728,0,714,64,527,41,1,6);box(728,0,737,74,522,22,6,5);
 for(let d of both){
  plate([728,d*162,749],Y,mul(X,-1),116,44,32);
  cyl([721,d*101,652],14,104,2,Z,14,0,2);
  cyl([721,d*101,602],16,13,4,Z,14);
  cyl([748,d*184,680],17,65,2,Z,14,0,2);
  cyl([748,d*184,657],20,10,4,Z,14)
 }
 work('Web clamp',[721,0,567],()=>{
  box(721,0,577,28,419,22,2,3);box(721,0,565,24,417,7,1,1);
  for(const d of both)cyl([721,d*101,598],8,42,4,Z,10)
 },t=>[[0,0,-8.5*clamp(t)]],hw);
 work('Flying knife',[755,0,583],()=>{
  // The moving edge passes the fixed anvil with a 2.5 mm running gap.
  // The nearest receiving finger starts at x=791, beyond the knife back.
  box(cut+5.25,0,610,10,432,57,3,1);
  box(cut+3.25,0,585,6,429,8,4,.7);
  box(752,0,632,31,475,38,6,3);
  for(let j=-4;j<=4;j++)cyl([768,j*46,630],5,6,2,X,6);
  for(let d of both)cyl([748,d*184,681],10,82,4,Z,12)
 },t=>[[0,0,-40*knife(t)]],hw);
}

// Two interleaved support combs let the severed sheet settle by gravity.
// Their full-height rails stay outside the stack envelope at every phase.
function catcher(work){
 for(const d of both){
  const C=d*width*.5,p=[mid,C,543];
  box(952,d*330,497,323,62,39,2,5);
  box(1098,d*263,484,59,198,60,1,5);
  for(let q of both){
   box(mid+q*52,d*325,527,56,93,62,1,6);
   box(mid+q*52,d*325,555,65,99,18,6,4);
   cyl([mid+q*52,d*278,533],17,9,4,Y,12,0,1)
  }
  work('Sheet comb '+d,p,()=>{
   box(mid,C+d*9,533,164,16,20,2,2);
   for(let i=-2;i<=2;i++){
    box(mid+i*36,C-d*20,537.5,20,51,11,3,2);
    box(mid+i*36,C-d*43,538,18,9,9,4,1.5)
   }
   for(const s of both)cyl([mid+52*s,C+d*61,533],9,97,4,Y,10)
  },t=>[[0,54*d*pull(t),0]],hw)
 }
 for(let d of both){
  box(1098,169*d,376,79,77,308,1,9);
  box(1098,169*d,532,85,90,63,6,8);
  box(1098,169*d,566,76,79,12,4,2);
  cyl([1098,169*d,577],17,17,2,Z,10);
  box(1098,169*d,401,87,24,163,2,2)
 }
 box(1098,0,410,61,375,84,2,8);
 plate([1130,0,410],Y,Z,208,47,26)
}
const roll=475/(5*T);
function stacker(work){
 // Cross-belt pocket. Its shoulders are wider than the sheet and the roof
 // clears three layers above transfer level. The cover hides the retraction.
 box(912,193,183,392,964,88,1,12);
 box(902,468,241,292,444,56,2,7);
 box(mid,472,377,265,455,56,1,8);
 box(mid,472,409,286,444,26,6,5);
 box(mid,472,426,246,370,11,2,3);
 for(let j=-2;j<=2;j++)box(mid,472+j*58,433,172,19,8,1,1);
 for(let d of both){
  box(mid+d*131,474,298,20,439,190,2,4);
  box(mid+d*128,258,301,18,27,153,3,3);
  box(mid+d*141,478,325,16,392,68,1,4);
  for(let y=309;y<650;y+=80)cyl([mid+d*151,y,325],8,9,4,X,6);
  const x=mid+d*104;
  for(let y of [-148,148]){
   cyl([x,y,196],20,151,1,Z,14);
   cyl([x,y,249],25,23,6,Z,14)
  }
 }
 plate([mid,244,377],X,Z,202,25,32);
 box(mid,689,310,262,20,143,1,3);
 for(let i=0;i<11;i++)cyl([mid,241+41*i,303-roll],roll,238,3,X,12,0,1);
 // Lift rollers share one translation, with their surface speed matched by
 // a group of painted timing collars. The two ram tubes telescope on travel.
 work('Stack table',[mid,0,487],()=>{
  box(mid,0,446,251,419,17,2,3);
  for(let d of both){
   box(mid+d*122,0,457,8,419,28,1,2);
   for(let y of [-148,148])cyl([mid+d*104,y,345],12,190,4,Z,12)
  }
 },t=>[[0,0,lift(t)-487]],hw);
 for(let i=-4;i<=4;i++){
  const p=[mid,43*i,487-roll];
  work('Transfer roller '+i,p,()=>{
   cyl(p,roll,233,i%3?3:2,X,16,0,1);
   for(const d of both)cyl(add(p,[d*119,0,0]),8,15,4,X,10);
   box(p[0],p[1],p[2]+roll-.75,216,4,1.5,4,.15)
  },t=>[[0,0,lift(t)-487],X,-take(t)/roll],hw)
 }
}
function paper(work){
 nip(work);shear(work);catcher(work);stacker(work);material(work)
}
module.exports=Object.assign(paper,{feed,angle:alpha,pitch,sheetLength:length,lift,recipeSets:recipes,registration,span,pinch,roll,take});
