'use strict';
// Two lip-axis ladles. The forward edge of each refractory nose is invariant
// under the tipping rotation. Runners converge on the same two-piece die.
const {X,Y,Z,O,T,PI,cos,sin,add,sub,spin,len,xy,around,place,box,beam,turn,cyl,rod,plate,sweep,pipe,face,ring}=require('./mesh.cjs');
const {stroke,hold}=require('./motion.cjs');
const {serviceDoor,collar}=require('./hardware.cjs');
const pair=[-1,1],hardware={hardware:true},hide=[O,Z,0,O];
const ids=['Bronze','Contact','Platedcontacts','Wafer','Steel','Aluminium'];
const basin=-306,floor=286,l=202,h=38,L=Math.hypot(l,h);
const nose=s=>[252*s,-274,600],slope=s=>-s*Math.atan2(h,l);
const arm=(s,t)=> (s<0?.586:.507)*hold(t,s<0?.006:.098,s<0?.196:.271,s<0?.441:.402,s<0?.621:.573,.37);
const heel=(s,d)=>[252*s+179*d,235,231];
const ear=(s,d,t)=>add(nose(s),spin([179*d,292,-146],X,arm(s,t)));
const A=s=>s<0?.128:.209,B=s=>s<0?.484:.443;
const slopeStart=s=>[s*252,basin,446];
const slopeEnd=s=>[s*50,basin,408];
const fill=t=>stroke(t,.284,.630,.23),cool=t=>stroke(t,.635,.764,.23);
const push=t=>495*stroke(t,.768,.986,.28);
const top=(s,t)=>446+13*hold(t,A(s)+.042,A(s)+.094,B(s)+.055,B(s)+.112);
const crown=t=>floor+38*fill(t);
const pin=(p,d,r)=>{cyl(p,r,20,1,X,24,0,3);cyl(add(p,[d*11,0,0]),r*.83,8,4,X,24,0,1);cyl(add(p,[d*16,0,0]),r*.46,8,2,X,6,0,1)};
function stand(s){
 const x=s*252;
 // Cantilevered supports keep the entire transfer valley clear.
 for(const d of pair){
  const u=x+d*191,b=[u,-274,600];
  box(u,-81,225,72,215,67,2,11);box(u,-148,337,56,74,234,2,9);
  beam([u,-148,384],b,58,60,1,7);beam([u,-32,236],[u,-148,408],47,50,3,7);
  beam([u,-183,384],[u,-290,577],26,32,6,4);
  for(let j=0;j<4;j++)box(u,-188,303+29*j,45,11,14,3,3);
  cyl(b,48,53,2,X,32,0,6);pin(add(b,[d*27,0,0]),d,31);
  around(8,a=>cyl([u+d*26,-274+38*sin(a),600+38*cos(a)],3.5,6,4,X,6));
  const q=heel(s,d);
  box(q[0],235,210,76,91,42,2,6);cyl(q,34,62,1,X,24,0,4);pin(add(q,[33*d,0,0]),d,22);
 }
 // Insulated induction bed with a replaceable heating collar.
 turn([x,-65,192],Z,[[0,0],[0,153],[7,162],[38,162],[42,156,3],[48,156,1],[53,148,4],[53,121,1],[57,113,29],[62,101,14],[62,0,29]],2,48);
 for(let j=0;j<3;j++)ring([x,-65,250],Z,39+j*24,5,14,44,8);
 around(12,a=>cyl(add([x,-65,236],xy(a,142)),6,14,1,Z,6));
 // Rear scrubber flues and charge doors.
 box(x,370,420,354,139,456,1,24);box(x,367,607,362,152,63,2,8);
 serviceDoor(x,293,533,231,106,42);
 for(let d of pair){
  box(x+d*154,294,410,29,30,361,2,5);
  pipe([[x+d*118,356,599],[x+d*118,356,714],[x,356,714]],15,3,2.5,14)
 }
 turn([x,367,634],Z,[[0,0],[0,115],[17,115,3],[25,92],[107,92,6],[119,104,1],[134,104,3],[150,86,2],[202,86,1],[215,93,2],[223,93,4],[223,72],[171,72,0],[171,0,0]],2,40);
 for(let a of [-1,1]){
  box(x+a*88,367,708,23,34,78,2,5);
  cyl([x+a*88,367,747],8,8,3,Z,6);
 }
 place([x,367,704],Z,-s*.35,()=>{
  box(0,-93,0,83,18,57,2,5);plate([0,-103,0],X,Z,73,51,43);
 });
 for(let j=0;j<4;j++)cyl([x,367,774+j*15],94,6,2,Z,36,80,1);
 for(let i=-4;i<=4;i++)box(x,367+i*15,850,2*Math.sqrt(75**2-(15*i)**2),5,8,2,1);
 // Sloped, open launder. Stand-offs sit behind its rails.
 const origin=slopeStart(s),a=slope(s);
 place(origin,Y,a,()=>{
  box(-s*84,0,-12,236,85,24,1,4);
  box(-s*88,0,-3,228,59,6,16,1);
  for(let d of pair){
   box(-s*83,d*39,5,238,16,44,2,3);
   box(-s*83,d*39,28,238,15,5,19,1);
   for(let j=0;j<6;j++){
    let q=s*(15-j*38);
    box(q,d*49,4,26,6,37,3,2);
    for(let v of [-7,16])cyl([q,d*53,v],4,5,1,Y,6)
   }
  }
  box(s*36,0,7,9,85,40,2,2)
 });
 for(let u of [155,259])beam([s*u,-208,320],[s*u,-276,424+.19*(u-208)],35,31,2,6);
 box(s*185,-203,251,180,47,118,2,9);
}
// Body local to its own trunnion. Refractory hood, feed cap and electrodes.
function pot(){
 const C=[0,212,0];
 turn(C,Z,[[-308,0],[-308,107],[-299,118,3],[-271,124,2],[-265,136,1],[-251,136,3],[-242,133,1],[-181,146,6],[-151,146,2],[-132,151,1],[-63,151,6],[-45,149,1],[-29,153,3],[12,153,2],[25,148,1],[35,139,4],[48,136,2],[66,107,6],[73,95,2],[76,54,1],[76,0,1]],2,56);
 around(16,(a,j)=>place(C,Z,a,()=>{
  box(146,0,-126,16,29,187,2,4);
  box(154,0,-103,11,19,82,1,3);
  for(let k of [-72,-135])cyl([160,0,k],5,6,4,X,6);
  if(j!==12){
   box(153,0,-6,7,46,26,1,3);
   box(157,0,-6,3,37,9,29,1);
   box(159,0,-5,2,29,4,14,.5)
  }
  cyl([121,0,54],6,14,3,Z,6)
 }));
 for(let z of [-58,-189,-213])cyl([0,212,z],158,9,z===-58?3:1,Z,56,130,2);
 turn(C,Z,[[74,0],[74,77],[82,77,3],[82,62],[90,62],[97,50,6],[97,0,2]],1,32);
 around(8,a=>cyl(add(C,xy(a,67,85)),5,9,1,Z,6));
 for(let d of pair){
  pipe([[d*85,241,63],[d*85,241,108],[d*44,241,108],[d*44,241,78]],7,4,1.9,10);
  // Tapered pouring cheeks and twin tilt journals.
  beam([d*115,130,-44],[d*164,0,0],43,48,2,7);
  beam([d*134,124,-105],[d*151,19,-9],21,25,3,3);
  cyl([d*155,0,0],25,62,3,X,28,0,3);
  cyl([d*139,292,-146],26,82,2,X,20,0,3);
  pin([d*186,292,-146],d,22);
  box(d*36,39,9,16,99,49,2,4);
  box(d*36,39,33,15,94,8,19,2);
  box(d*26,39,8,6,94,23,19,1);
 }
 box(0,36,-10,86,93,23,1,4);
 box(0,34,-2,48,86,4,19,1);
 box(0,60.7,12,49,9,25,0,2);
 for(let j=0;j<3;j++)box(0,12+17*j,-22,93,7,11,3,2)
}
function body(){
 for(const s of pair)stand(s);
 box(0,358,414,163,128,424,2,15);
 serviceDoor(0,290,554,124,104,41);
 pipe([[-166,354,783],[166,354,783]],21,3,2.35,16);
 cyl([0,354,705],21,175,3,Z,16);
 cyl([0,354,783],29,70,2,X,16,0,3);
 for(let d of pair)for(let i=0;i<2;i++)cyl([d*(55+i*80),354,783],27,15,2,X,18,0,2);
 // Die and take-off. Product stays on the tangent plane of the rollers.
 box(0,basin,219,1062,162,54,2,8);
 for(const d of pair){
  // The outer die shoes clear both guide lips at full travel.
  box(0,basin+d*76,258,1056,14,50,1,3);
  box(0,basin+d*76,281,1056,16,6,3,1);
  for(let i=-5;i<=5;i++){
   box(91*i,basin+d*86,242,78,9,63,2,5);
   for(let j of pair)cyl([91*i+26*j,basin+d*92,261],5,6,4,Y,6)
  }
 }
 for(let i=-9;i<=9;i++)cyl([i*29+144,basin,272],14,144,3,Y,18,0,2);
 box(0,basin,280,159,108,12,2,2);
 box(-264,basin,306,157,122,94,2,9);
 for(let j=0;j<4;j++)box(-204-j*25,basin,306,13,134,101,3,2);
 // Output enters a pull-through takeoff hood before the loop resets.
 box(470,basin,364,190,177,23,2,5);box(472,basin,379,177,164,12,6,3);
 plate([478,basin,385.5],X,Y,91,113,42);
 for(let d of pair)box(470,basin+d*75,320,190,17,81,2,3);
 box(562,basin,303,14,149,102,1,2);
 for(let j=-1;j<=1;j++)box(386,basin+44*j,348,12,40,11,1,2);
 for(let d of pair){box(d*362,-397,229,195,47,88,1,5);serviceDoor(d*362,-411,241,185,78,d===1?42:41)}
}

// Small cross-sections of a continuous ribbon, bent along the ballistic
// centreline. The head falls first. The trailing end leaves the lip last.
function ribbon(origin,fall,run,r){
 const n=14,m=11,points=[];
 for(let i=0;i<=n;i++){
  const q=i/n,d=.76+.24*(1-q),row=[];
  for(let j=0;j<m;j++){
   const a=T*j/m+.12*sin(q*7);
   row.push(add(origin,[d*r*cos(a),run*q+d*r*.56*sin(a),-fall*q*q]))
  }
  points.push(row)
 }
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const k=(j+1)%m,p=points[i],b=points[i+1];
  face([p[j],b[j],b[k],p[k]], j===8||j===5?27:j===2?29:14)
 }
 face(points[0],14,Z);face(points[n],14,[0,0,-1])
}
const streamName=(s,stage)=>(s<0?'Primary ':'Secondary ')+stage;
function pour(work,s,stage,from,bed,run,r,a,b,delay){
 const name=streamName(s,stage),H=from[2]-bed(a),hit=add(from,[0,run,-H]);
 const slide=v=>Math.max(0,Math.min(1,v));
 work(name,from,()=>ribbon(from,H,run,r),t=>{
  const f=slide((t-a)/delay),tail=slide((t-b)/delay),m=f-tail;
  if(m<.002)return hide;
  const d=from[2]-bed(t)+1.2;
  return [[0,run*tail,-tail*tail*d],Z,0,[(.966+.032*sin(17*T*t))*Math.min(1,2*m),m,(f*f-tail*tail)*d/H]]
 },{recipes:ids});
 work(name+' impact',hit,()=>place(hit,Z,0,()=>{
  turn(O,Z,[[-2,0],[-2,1.53*r],[0,1.53*r],[2,1.03*r,27],[6,.55*r,14],[6,0]],14,24);
  for(let j=0;j<4;j++){
   const line=Array.from({length:6},(_,i)=>xy(j*PI/2+.14*i,r*(.55+.19*i),1+3.3*sin(i*PI*.2)));
   sweep(line,1.3,j%2?27:14,6)
  }
 }),t=>{
  const q=hold(t,a+delay*.92,a+delay+.021,b+delay,b+delay+.014);
  if(q<=.01)return hide;
  return [[0,0,bed(t)-hit[2]],Z,.7*sin(5*T*t),[q,q,q*(1+.18*sin(19*T*t))]]
 },{recipes:ids})
}
function castShape(mat){
 if(mat===22){
  for(let s of pair)for(let j=0;j<4;j++)cyl([35*s,0,5+9.5*j],34,9.5,22,Z,32,0,1.7)
 }else if(mat===11){
  for(let d of pair)for(let i=-1;i<=1;i++){
   let x=48*i,y=d*21;
   box(x,y,18,46,39,36,18,3);cyl([x,y,36],14,6,11,Z,20,5,.9)
  }
 }else{
  const n=mat===18?3:mat===4?3:2, stack=mat===18?1:2;
  const pitch=84/n,dz=38/stack,bright=mat===18?11:4;
  for(let j=0;j<n;j++)for(let i=0;i<stack;i++){
   const y=pitch*(j-(n-1)*.5),z=i*dz;
   box(0,y,z+dz*.5,148,pitch-1,dz,mat,3.3);
   for(let d of pair)box(d*55,y,z+dz-.5,4,pitch-4,2,bright,.5);
   if(i===stack-1){
    box(-9,y,z+dz,16,pitch-8,2,bright,.75);
    for(let k=0;k<3;k++)box(9+6*k,y,z+dz+.3,2,pitch-9,1,mat===18?11:2,.25)
   }
  }
 }
}
function job(work){
 for(const s of pair){
  const p=nose(s),name=stage=>streamName(s,stage);
  work(name('ladle'),p,()=>place(p,Z,0,pot),t=>[O,X,arm(s,t)],hardware);
  for(let d of pair){
   const q=heel(s,d);
   const link=t=>sub(ear(s,d,t),q);
   const rot=v=>Math.atan2(-v[1],v[2]);
   work(name('ram barrel '+d),q,()=>place(q,Z,0,()=>{
    turn(O,Z,[[0,0],[0,23],[40,23],[54,26,3],[165,26,6],[179,26,1],[193,31,2],[210,31,4],[215,24,1],[215,16],[201,16,0]],2,20);
    for(let z of [70,145,183])cyl([0,0,z],28,9,1,Z,20,24,1)
   }),t=>[O,X,rot(link(t))],hardware);
   work(name('ram rod '+d),q,()=>place(q,Z,0,()=>{
    cyl([0,0,-127],15,254,4,Z,20,0,2);cyl([0,0,-30],20,19,2,Z,20,0,2)
   }),t=>[link(t),X,rot(link(t))],hardware)
  }
  work(name('nose charge'),p,()=>place(p,Z,0,()=>{
   box(0,32,6,41,68,12,14,3);
   for(let i of pair)box(i*9,30,12,3,61,1,27)
  }),t=>{
   const f=stroke(t,A(s)-.059,A(s)),q=1-stroke(t,B(s)-.046,B(s));
   const k=spin([0,62*(1-f),0],X,arm(s,t));
   return f*q>0?[k,X,arm(s,t),[1,f*q,hold(t,A(s)-.058,A(s)+.018,B(s)-.024,B(s))]]:hide
  },{recipes:ids});
  pour(work,s,'tap',p,t=>top(s,t),basin-p[1],s<0?17:14,A(s),B(s),.042);
  // One end of each run advances down the slope while the trailing end is
  // still attached to the impact pool. The other end drains after shutoff.
  const c=slopeStart(s),a=slope(s);
  work(name('run'),c,()=>place(c,Z,0,()=>{
   box(-s*L/2,0,6.5,L,51,13,14,3);
   for(let j=-2;j<=2;j++){
    const path=Array.from({length:18},(_,i)=>[-s*i*L/17,10*j+1.8*sin(.85*i+5*j),12.6+.44*sin(.8*i+j)]);
    sweep(path,j%2?1.48:.92,j%2?27:29,6)
   }
  }),t=>{
   const q=stroke(t,A(s)+.042,A(s)+.121,.2),tail=stroke(t,B(s)+.042,B(s)+.112,.21);
   if(q<=tail)return hide;
   return [[-s*l*tail,0,-h*tail],Y,a,[q-tail,1,hold(t,A(s)+.042,A(s)+.094,B(s)+.055,B(s)+.112)]]
  },{recipes:ids});
  pour(work,s,'gate',slopeEnd(s),crown,0,s<0?12:10,A(s)+.121,B(s)+.109,.036);
 }
 const seat=[0,basin,floor];
 // A liquid layer grows in the die, then a cold face spreads through it.
 // Finished castings are carried out on the same support plane.
 work('Die bath',seat,()=>place(seat,Z,0,()=>{
  box(0,0,19,148,84,38,14,4);
  for(let j=-1;j<=1;j++)box(11*j,-4*j,37,4,58,3,27,.9)
 }),t=>{
  let f=fill(t),q=cool(t);if(f<=.002||q>=1)return hide;
  return [[74*q,0,0],Z,0,[1-q,1,f]]
 },{recipes:ids});
 for(let [mat,recipes] of [[18,['Bronze']],[4,['Aluminium']],[3,['Steel']],[11,['Contact','Platedcontacts']],[22,['Wafer']]]){
  work('Die casting '+mat,seat,()=>place(seat,Z,0,()=>castShape(mat)),t=>{
   let q=cool(t);if(q<=.002||t>.992)return hide;
   return [[push(t)-74*(1-q),0,0],Z,0,[q,1,1]]
  },{recipes})
 }
 for(const d of pair)work('Die jaw '+d,seat,()=>place(seat,Z,0,()=>{
  box(0,52*d,24,164,18,49,1,2);
  box(0,52*d,49,166,20,5,3,1);
  for(let j=-2;j<=2;j++){
   box(j*32,63*d,23,15,11,33,2,2);
   cyl([j*32,69*d,24],5,4,4,Y,6)
  }
 }),t=>[[0,d*25*(1-hold(t,.159,.248,.717,.769)),0]],hardware);
 const eject=t=>push(t)+495*(1-stroke(t,.001,.165,.24));
 const ram=[-84,basin,306];
 work('Transfer head',ram,()=>place(ram,Z,0,()=>{
  box(0,0,0,20,76,36,3,3);
  for(let d of pair)box(7,d*21,0,6,19,31,4,2);
 }),t=>[[eject(t),0,0]],hardware);
 const anchor=[-190,basin,306];
 work('Transfer pins',anchor,()=>place(anchor,Z,0,()=>{
  for(let d of pair)cyl([50,d*21,0],8,100,4,X,12);
 }),t=>[O,Z,0,[(99+eject(t))/100,1,1]],hardware);
}
module.exports={body,job};
