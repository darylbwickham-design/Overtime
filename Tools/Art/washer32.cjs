'use strict';
// A vibrating dewatering screen passes the charge under pressure headers.
// The settling tank beneath it is accessible through recessed arc windows.
const {PI,T,X,Y,Z,O,cos,sin,add,sub,mul,unit,xy,place,face,plate,box,beam,turn,cyl,rod,pipe,ring}=require('./mesh.cjs');
const {stroke,hold}=require('./motion.cjs');
const sides=[-1,1],down=[0,0,-1],slope=.128,theta=Math.atan(slope);
const z=x=>571-slope*x,head=x=>z(x)+158;
const drum=(x,y,h,r,t,c,n=16,b=0,hole=0)=>cyl([x,y,h],r,t,c,Z,n,hole,b);
const shaft=(x,y,h,r,t,c,n=16,b=0,hole=0)=>cyl([x,y,h],r,t,c,Y,n,hole,b);
const offset=(a,r,h)=>xy(a,r,h);
function arc(a,b,ri,ro,h,H,c,n=7,side=1){
 for(let j=0;j<n;j++){
  const A=a+(b-a)*j/n,B=a+(b-a)*(j+1)/n;
  const verts=v=>[xy(A,ri,v),xy(A,ro,v),xy(B,ro,v),xy(B,ri,v)];
  const p=verts(h),q=verts(H);
  face(q,c,Z);
  face([p[0],p[3],q[3],q[0]],side,xy((A+B)/2,-1));
  face([p[1],p[2],q[2],q[1]],side,xy((A+B)/2));
  if(!j)face([p[0],p[1],q[1],q[0]],side,xy(A-PI/2));
  if(j===n-1)face([p[2],p[3],q[3],q[2]],side,xy(B+PI/2))
 }
}
function tank(){
 turn([0,0,121],Z,[[0,0],[0,622],[27,676,1],[79,765,2],[85,781,4],[113,796,1],[121,796,6],[166,796,6],[175,787,1],[182,790,4],[198,790,1],[219,765,2],[219,710,3],[146,704,1],[116,696,0],[116,0,0]],2,64);
 drum(0,0,348,766,24,1,64,3,680);
 drum(0,0,343,465,33,2,52,3,107);
 drum(0,0,305,114,134,1,24,6);
 // Twelve individual hood plates. The inspection sectors leave a dark
 // coaming around the rotating vanes and a pair of tubular finger guards.
 for(let i=0;i<12;i++)place(O,Z,PI*i/6,()=>{
  const a=PI/12-.012,w=.21,open=i!==0&&i!==6&&i!==3&&i!==9;
  arc(-a,a,675,759,352,369,2,7,1);
  arc(-a,a,730,746,368,372,6);
  arc(-a,a,334,454,356,372,1);
  for(const d of sides){
   const v=d>0?a:-a;
   arc(Math.min(v,d*w),Math.max(v,d*w),439,705,331,374,2,2,1);
   for(const r of [426,713])cyl(xy(d*.215,r,374),7,9,4,Z,6);
  }
  if(!open){arc(-w,w,437,698,340,374,2);return}
  for(const [u,v] of [[440,479],[661,695]]){
   arc(-w,w,u,v,332,380,1);
   arc(-w,w,u+7,v-7,378,384,3)
  }
  for(const d of sides){
   place(O,Z,.207*d,()=>{
    box(565,0,374,196,20,20,1,4);
    box(565,0,384,178,11,7,3,2)
   });
   const a=.072*d;
   rod(xy(a,471,369),xy(a,673,369),5.6,2,8)
  }
  arc(-.09,.09,691,705,370,374,4,4,3);
  arc(-.026,.026,690,706,374,376,7,2);
 });
 // Angular shell saddles and return lines support the pan outside the skid.
 for(let s of sides){
  for(let d of sides){
   place(O,Z,s*PI/2+.46*d,()=>{
    box(718,0,181,126,100,139,1,11);
    box(746,0,248,118,86,186,2,14);
    box(802,0,256,29,64,143,6,8);
    for(let v of [206,306])cyl([821,0,v],9,12,4,X,6)
   })
  }
  pipe([[583*s,396,222],[896*s,396,222],[896*s,671,222],[896*s,671,0]],33,3,2.4,12);
  for(let x of [773,861])cyl([s*x,396,222],43,16,1,X,16);
  drum(s*896,671,116,42,23,6)
 }
}
function service(){
 // Meet the ladder landing at 932 cm above the foundation.
 box(0,-804,460,216,111,566,1,11);box(0,-765,729,226,200,43,2,6);
 plate([0,-767,751],X,Y,190,187,25);
 for(let d of sides){
  box(d*88,-812,463,41,94,537,2,8);
  box(d*88,-842,669,53,37,74,6,6);
  rod([d*103,-854,855],[d*103,-662,855],5,7);
  rod([d*103,-854,801],[d*103,-662,801],4,7);
  for(let y of [-847,-667])rod([d*103,y,736],[d*103,y,855],5,2)
 }
 // Gauge console on the dry segment of the lid.
 box(0,-654,581,103,87,409,2,10);
 box(0,-664,819,211,93,94,1,10);
 box(0,-666,862,226,108,24,6,6);
 for(const x of [-51,0,51]){
  shaft(x,-708,820,23,8,4,16);
  plate([x,-713,820],X,Z,36,36,37)
 }
}
function booths(){
 // Feed elevator and lined discharge pocket. The moving gate sits in two
 // guide shoes and the open mouth clears the full stroke of the tray.
 for(let s of sides){
  const x=672*s,h=z(x),roof=h+125;
  box(s*765,0,(roof+52)/2,162,447,roof-49,2,17);
  for(let d of sides){
   const n=h+110;
   box(742*s,223*d,n-170,107,31,287,1,9);
   box(745*s,240*d,n-173,48,14,244,2,4);
   for(let g of sides)shaft(745*s,249*d,n-173+g*92,9,9,4,6)
  }
  box(x,0,243,256,421,274,1,19);
  for(let d of sides){
   box(x,d*200,(roof+235)/2,316,75,roof-216,1,9);
   box(x,d*236,(roof+245)/2,244,22,roof-276,6,8);
   box(x-s*38,d*249,roof-138,119,14,164,1,6);
   plate([x-s*38,d*257,roof-138],mul(X,-d),Z,108,147,26);
   box(x-s*38,d*249,roof-260,101,14,43,2,2);
   plate([x-s*38,d*257,roof-260],mul(X,-d),Z,93,32,32);
   for(let j of sides)shaft(x-s*38+j*45,d*258,roof-52,6,6,4,6)
   box(540*s,d*185,(roof+378)/2,67,81,roof-364,2,11);
   box(540*s,d*185,roof-17,84,96,59,4,9)
  }
  box(x,0,roof,322,472,61,1,10);
  box(x,0,roof+45,350,478,52,6,12);
  box(x,0,roof+73,263,385,19,2,6);
  for(let j=-3;j<=3;j++)box(x,42*j,roof+86,217,17,9,1,3);
  for(let j of sides){
   box(525*s,j*89,roof-15,21,164,47,2,4);
   plate([s*511,j*89,roof-20],mul(Y,-s),Z,146,19,32)
  }
 }
 // Hardened gate tracks capture the slide across its entire travel.
 for(let d of sides){
  box(-496,137*d,761,40,36,154,2,4);
  box(-496,120*d,761,29,12,152,4,2);
  box(-479,137*d,758,16,36,139,6,2)
 }
 box(-496,0,844,43,310,22,2,4);
 box(-494,0,856,36,261,14,6,2);
 plate([-473,0,843],Y,Z,171,15,32);
 // Gearboxes drive the eccentric throw at both ends to prevent racking.
 for(let s of sides){
  const x=s*308;
  pipe([[s*50,-636,437],[s*50,-338,437],[x,-338,437],[x,-251,437]],10,2,2.6,8);
  for(let k of [111,201,259])cyl([s*k,-338,437],14,10,k===201?6:3,X,10);
  for(let r of [532,631])shaft(s*50,-r,437,15,14,6,12);
  for(const d of sides){
   box(x,d*211,408,179,109,115,1,10);
   box(x,d*221,(z(x)+388)*.5,131,82,z(x)-378,2,12);
   shaft(x,d*226,z(x),85,71,1,28,5);
   shaft(x,d*265,z(x),77,13,4,28,2);
   shaft(x,d*272,z(x),69,9,0,28);
   for(let c of sides){
    box(x+58*c,d*216,392,22,119,20,4,3);
    drum(x+58*c,d*252,403,8,12,1,6)
   }
  }
 }
}
function plumbing(){
 const r=369;
 pipe([[-934,0,0],[-934,0,363],[-934,r,363],[-934,r,728],[302,r,728],[302,r,324]],26,3,2.33,12);
 for(const x of [-753,-555,-304,138,220]){
  cyl([x,r,728],34,22,1,X,16);cyl([x-8,r,728],35,4,6,X,16)
 }
 for(const w of [-159,139]){
  const h=head(w);
  box(w,276,504,66,75,301,2,7);
  box(w,277,657,82,96,44,6,6);
  rod([w,r,728],[w,r,h],18,2,10);
  // Crank the rinse header above the handwheel and return to its original
  // elevation outside the swept handle. Nozzle seats stay on the same line.
  if(w>0)pipe([[w,-116,h],[w,112,h],[w,157,h+44],[w,245,h+44],[w,290,h],[w,r,h]],18,4,1.3,14);
  else shaft(w,(r-116)/2,h,18,r+116,4,14);
  drum(w,r,728,31,Math.abs(h-728)+50,1,20,4);
  drum(w,274,(h+657)/2,25,h-657,1,16,2);
  for(let i=-2;i<=2;i++){
   const y=48*i;
   shaft(w,y,h,22,18,1,12);
   drum(w,y,h-22,12,25,4,12,2);
   drum(w,y,h-37,15,10,6,12);
   drum(w,y,h-43,11,4,0,12)
  }
  shaft(w,-117,h,21,13,2,12,2)
 }
 // Nest the main gearbox on the closed rear sector.
 drum(0,576,404,127,70,1,24,6);
 drum(0,576,518,110,168,6,28,7);
 for(let h of [442,476,504,542,584,603])drum(0,576,h,119,11,2,28);
 drum(0,576,626,122,38,5,28,5);
 drum(0,576,645,92,9,1,28);
 for(let j=-4;j<=4;j++)box(0,576+17*j,651,2*Math.sqrt(83**2-(17*j)**2),6,7,3,1);
 pipe([[0,576,555],[301,576,555],[301,369,555]],22,2,2.6,12);
 for(const x of [124,218])cyl([x,576,555],27,13,4,X,12)
}
function body(){tank();service();booths();plumbing()}

const fixed={hardware:true};
const angle=t=>9*T*t-.33*sin(T*t);
const strokeAt=t=>[8*cos(angle(t)),0,-8*sin(angle(t))];
const shut=[O,Z,0,O];
function screen(){
 // The screen and journals describe the same 8 cm orbit. A lip below each
 // row of slots catches the fines on the way down to the settling chamber.
 place([0,0,z(0)],Y,theta,()=>{
  box(0,0,-28,1110,252,14,0,2);
  plate([0,0,-20],X,Y,1090,236,25);
  for(let j=-22;j<=22;j++){
   box(j*24,0,-7,16,251,14,3,2);
   box(j*24,0,-1.6,9,251,3,4,.6)
  }
  for(const d of sides){
   box(0,d*129,2,1114,21,75,2,5);
   box(0,d*130,39,1108,22,12,4,3);
   box(0,d*139,6,1102,7,35,6,2);
   for(let j=-4;j<=4;j++){
    box(j*117,d*144,2,16,10,58,1,2);
    shaft(j*117,d*151,17,5,8,4,6)
   }
  }
 });
 for(const s of sides)for(const d of sides){
  const x=308*s;
  shaft(x,d*158,z(x),34,34,1,16);
  shaft(x,d*182,z(x),17,42,3,16)
 }
}
function wheel(s){
 const x=308*s;
 for(const d of sides){
  shaft(x,278*d,z(x),66,20,2,28,4);
  shaft(x,289*d,z(x),53,6,1,24);
  shaft(x+8,294*d,z(x),21,11,4,16,1);
  shaft(x+8,301*d,z(x),12,9,2,6);
  for(let i=-2;i<=2;i++){
   const t=PI+i*.36;
   shaft(x+42*cos(t),294*d,z(x)+42*sin(t),7,6,i===0?7:3,10)
  }
  box(x+48,d*294,z(x),30,7,18,6,2)
 }
}
function washHead(work,x,first){
 const top=head(x)-44;
 // A short fan of water grows from each nozzle. The base stays below the
 // vibrating grate even at its lowest position. Specular strands sit within
 // the jet, and the water disappears between bars.
 const pulse=t=>first?hold(t,.095,.167,.487,.552):hold(t,.334,.403,.725,.789);
 work(first?'First wash':'Final rinse',[x,0,top],()=>{
  for(let j=-2;j<=2;j++){
   const y=j*48;
   // Small, conical streams break into thin filaments just above the ore.
   turn([x,y,top],Z,[[-126,0],[-126,4.1],[-59,5.6],[-13,7.6],[1,8.1],[1,0]],21,9);
   for(let d of sides){
    const a=[x+1.5*d,y+4*d,top],b=[x+10*d,y+15*d,top-126];
    rod(a,b,1.75,28,6)
   }
   rod([x-3,y-6,top],[x-2,y-3,top-126],1.22,31,5)
  }
 },t=>{const h=pulse(t);return h>.002?[O,Z,0,[1,1,h]]:shut});
 work(first?'Feed valve':'Rinse valve',[x,278,684],()=>{
  shaft(x,240,684,6,68,3,12);
  shaft(x,210,684,11,12,4,12,1);
  ring([x,211,684],Y,34,5,6,18,6);
  box(x,211,684,65,9,8,3,1);box(x,211,684,9,9,65,3,1);
  shaft(x+32,201,684,5,31,1,9)
 },t=>[O,Y,PI*.75*pulse(t)],fixed)
}
function aggregate(x,y,r,h,ink,seed,skirt=0){
 const row=(scale,dh,shift)=>Array.from({length:7},(_,i)=>{
  const a=T*i/7+seed;
  return [x+cos(a)*r*scale+shift,y+sin(a)*r*scale,dh]
 });
 const A=row(.74,skirt,0),B=row(1,h*.38,-r*.1),C=row(.55,h*.88,r*.12);
 for(let j=0;j<7;j++){
  const l=(j+1)%7,q=[x+r*.12,y+r*.08,h*(1+.13*sin(seed))];
  face([A[j],A[l],B[l],B[j]],ink[2]);
  face([B[j],B[l],C[l],C[j]],ink[(j+1)%3]);
  face([C[j],C[l],q],ink[j%2],Z)
 }
 face(A,ink[2],down)
}
function cargo(work){
 const wash=['Alumina','SpentWash','SilicaRecovery','SaltLeach'],waste=['WashFines','StripCatalyst','WashCatalyst'],crystal=['DepositGlass'];
 // Each parcel keeps its mineral core. The rust-coloured matrix washes out
 // down through the grate, leaving pale crystals on the very same carriage.
 for(let i=0;i<4;i++){
  const u=t=>(t-.004-.065*i)/.789;
  const run=t=>{
   const a=u(t),p=stroke(a,0,1,.18),x=-614+1227*p;
   const h=x>527?Math.min(1,(x-527)/88):0;
   const d=strokeAt(t),j=stroke(a,.03,.16)*(1-stroke(a,.82,.935));
   return [x+d[0],d[1],z(x)+d[2]+.4+3*j*(1+sin(angle(t)+i*.41))-187*h*h]
  };
  const origin=(t,w=1)=>u(t)>.001&&u(t)<1?[run(t),Y,theta, [1,1,w]]:shut;
  const stones=(colors,coat)=>()=>{
   for(let d of sides){
    const x=d*(9+6*sin(i*2)),y=d*(50+7*cos(i*3));
    const seed=i*2+d;
    for(let j=0;j<4;j++){
     let a=j*1.71+seed;
     // The washable crust has a finite skin around the satellite crystals.
     // Their facets must remain distinct even with the rind at full height.
     aggregate(x+cos(a)*28,y+sin(a)*25,(10+3*(j%2))*(coat?1.24:1),(9+5*(j%2))*(coat?1.31:1),colors,seed+a,coat?.38:0)
    }
    aggregate(x,y,coat?40:30,coat?55:39,colors,seed,coat?.38:0)
   }
  };
  work('Mineral cores '+i,O,stones([5,30,4],false),t=>origin(t),{recipes:wash.concat(crystal)});
  work('Bauxite rind '+i,O,stones([29,18,17],true),t=>{
   const v=1-stroke(u(t),.354,.63);
   return v<.012?shut:origin(t,v)
  },{recipes:wash});
  work('Dark concentrate '+i,O,stones([16,17,1],false),t=>origin(t),{recipes:waste})
 }
 // Reusable stock is held in a perforated quench tray. The same strokes
 // carry the tray through the two spray bars without changing its shape.
 work('Bearing tray',O,()=>{
  box(0,0,6,247,190,12,2,3);
  for(let d of sides)box(0,d*91,16,244,11,21,6,2);
  for(let d of sides)for(let j=-1;j<=1;j++)drum(77*j,42*d,26,34,28,4,16,2,16)
 },t=>{
  const x=-634+1268*stroke(t,.036,.997,.22),d=strokeAt(t);
  return [[x+d[0],0,z(x)+d[2]+1],Y,theta]
 },{recipes:['Immerse','WetGrind']})
}
function job(work){
 // The concealed bottom drive powers a low rake. A glimpse of the tops of
 // its tines through the ports carries the motion below the spray deck.
 work('Settling sweeps',[0,0,304],()=>{
  for(let i=0;i<3;i++)place([0,0,304],Z,T*i/3,()=>{
   box(370,0,0,555,24,18,2,3);
   for(let j=0;j<4;j++){
    const r=317+100*j;
    box(r,0,-18,14,76,47,3,3,.39);
    drum(r,0,11,8,8,4,8)
   }
  })
 },t=>[O,Z,T*t-.17*sin(T*t)],fixed);
 work('Drain screen',[0,0,z(0)],screen,t=>[strokeAt(t)],fixed);
 for(let s of sides)work('Throw wheel '+s,[s*308,0,z(s*308)],()=>wheel(s),t=>[O,Y,angle(t)],fixed);
 work('Charge slide',[-496,0,685],()=>{
  const h=z(-496)+66;
  box(-496,0,h,16,231,92,3,3);
  box(-495,0,h+20,23,223,22,6,3);
 },t=>[[0,0,86*hold(t,.003,.066,.377,.456)]],fixed);
 washHead(work,-159,true);washHead(work,139,false);
 cargo(work)
}
module.exports={body,job,angle,strokeAt};
