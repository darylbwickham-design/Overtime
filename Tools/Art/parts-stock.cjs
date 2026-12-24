'use strict';
// Castings, mill stock, wet processes and mineral fractions. Item-space dimensions
// are relative. stock.cjs centres the finished shape on the conveyor plane.
const {PI,T,X,Y,Z,O,cos,sin,add,mul,xy,around,place,face,plate,box,beam,turn,cyl,rod,sweep,pipe,ring}=require('./mesh.cjs');
const sides=[-1,1],front=[0,-1,0];
const disc=(z,r,h,c,n=16,hole=0,b=0)=>cyl([0,0,z],r,h,c,Z,n,hole,b);
const bar=(p,a,r,w,c,segments=12,hole=0)=>cyl(p,r,w,c,a,segments,hole);
const tag=(x,y,z,w,h,c=43)=>plate([x,y,z],X,Z,w,h,c);
const mark=(x,y,z,w,h,c=43)=>plate([x,y,z],X,Y,w,h,c);
const {tensionBand}=require('./strapping.cjs');
function band(x,w,d,h,c,clip=3){
 const r=d/2;
 tensionBand(x,w,c,[[-r,0],[r,0],[r,h],[-r,h]],clip)
}
function oct(w,d,z,q){
 const x=w/2,y=d/2;
 return [[-x+q,-y,z],[x-q,-y,z],[x,-y+q,z],[x,y-q,z],[x-q,y,z],[-x+q,y,z],[-x,y-q,z],[-x,-y+q,z]];
}
function sidesOf(a,b,col){
 for(let i=0;i<a.length;i++){
  const j=(i+1)%a.length;
  face([a[i],a[j],b[j],b[i]],Array.isArray(col)?col[i%col.length]:col);
 }
}
function casting(rows,top){
 const layers=rows.map(([z,w,d,q])=>oct(w,d,z,q));
 face(layers[0],2,[0,0,-1]);
 for(let i=1;i<layers.length;i++)sidesOf(layers[i-1],layers[i],rows[i][4]);
 face(layers.at(-1),top,Z);
}
function ingot(k){
 const tin=k==='Tin',steel=k==='Steel',al=k==='Aluminium';
 const skin=tin?4:al?12:steel?2:3;
 const shine=al?5:4,bandColor=tin?20:al?8:steel?6:2;
 const [d,h]=tin?[8.3,6.6]:al?[9,9]:steel?[13,10]:[12,7.8];
 // At both band stations take a convex hull of the actual casting cross sections.
 const contacts=[];
 function tie(x,w,col,clip){
  const pts=contacts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function hull(seq){
   const line=[];
   for(const p of seq){
    while(line.length>=2){
     const a=line.at(-2),b=line.at(-1);
     if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>1e-6)break;
     line.pop()
    }
    line.push(p)
   }
   return line.slice(0,-1)
  }
  tensionBand(x,w,col,hull(pts).concat(hull(pts.reverse())),clip)
 }
 function pig(x,y,z,a=0){
  place([x,y,z],Z,a,()=>{
   const draft=steel?.96:al?.93:tin?.79:.81;
   const rows=[[0,37,d-.75,1.13],[.55,38,d,1.22,2],[h*.2,38,d,1.22,skin],
    [h-.72,36,d*draft,1.4,[skin,shine,skin,shine]],[h,34.85,d*draft-1.05,1.04,shine]];
   casting(rows,skin);
   for(const [e,,depth] of rows)for(const s of sides)contacts.push([y+s*depth/2,z+e]);
   if(al)for(const s of sides)contacts.push([y+s*2.61,z+h+.305]);
   if(z===0&&(tin||steel||k==='Iron'))return;
   for(let dir of sides){
    box(dir*14.5,0,h+.08,1.4,d*draft-1.8,.21,bandColor,.06);
    if(steel)box(dir*11.98,0,h+.08,1,d*draft-1.8,.21,4);
   }
   if(al){
    for(let s of sides)box(0,s*2.26,h+.13,26,1,.35,4,.15);
    mark(-6.5,0,h+.04,7,3.18);
   }else{
    mark(-4.9,0,h+.05,8.6,d*draft*.66,40);
    for(let i=0;i<(tin?3:steel?2:1);i++)box(2+i*2.5,0,h+.14,1.1,d*.43,.4,bandColor,.14,.18);
   }
  });
 }
 if(al){
  for(let i=-1;i<=1;i++)pig(0,i*(d+.35),0);
  for(const s of sides)tie(11.5*s,2.8,bandColor);
 }else if(tin){
  for(let i=-1;i<=1;i++)pig(0,i*(d+.25),0);
  for(const s of sides)pig(0,s*(d+.25)*.5,h);
  for(const s of sides)tie(10.7*s,2.5,bandColor);
 }else{
  for(const s of sides)pig(0,s*(d+.22)*.5,0);
  if(steel){
   for(const s of sides)pig(0,s*(d+.22)*.5,h);
   tie(9.6,2.32,2,6);
  }else pig(.48,0,h,-.092);
 }
}
// Split-facet ore nodules. Each sample has its own deterministic fracture and
// mineral band. The broad, flat underside prevents stray chips hovering on belts.
function stone(seed,r,h,col,n=7,aspect=1){
 let random=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296;
 const a=[],b=[],c=[],d=[];
 around(n,(theta,i)=>{
  const R=r*(.8+random()*.23),t=theta+random()*.19;
  const v=(f,z,dx=0,dy=0)=>[(R*cos(t)*f+dx)*aspect,R*sin(t)*f+dy,z];
  a.push(v(.75,0));b.push(v(1,h*(.18+random()*.16)));
  c.push(v(.93,h*(.42+random()*.13),r*.06));d.push(v(.53,h*(.73+random()*.25),r*.15,r*.09));
 });
 const peak=[r*.08,-r*.03,h];
 face(a,col[0],[0,0,-1]);
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  for(let [lo,hi,k] of [[a,b,0],[b,c,1],[c,d,2]]){
   const color=col[(k+(i%3===0?1:0))%col.length];
   face([lo[i],lo[j],hi[j]],color);
   face([lo[i],hi[j],hi[i]],i%2===0?col[k]:color);
  }
  face([d[i],d[j],peak],col[(i+3)%col.length]);
 }
}
function mineral(k){
 const [seed,count,rad,high,col]={
  Crush:[319,10,11,18,[17,18,3,16]],
  Richiron:[881,8,13,22,[16,30,2,4]],
  Tinfines:[279,12,10,12,[2,20,4,30]],
  Clinker:[933,8,12,16,[16,29,17,18]],
  Cassiterite:[648,7,12,15,[16,17,10,2]],
  Redsand:[141,14,16,13,[29,18,29,10]]
 }[k];
 const sand=k==='Redsand',tin=k==='Tinfines',crystal=k==='Cassiterite';
 if(sand){
  turn(O,Z,[[0,0],[0,18],[1.5,18.9],[3.74,16.86],[7.2,11.6],[9.8,7.2],[10.4,0]],29,15,false);
  for(let i=0;i<5;i++)place(xy(i*1.92,4.5,8.5),Z,i,()=>stone(i*6+9,4.8,2.7,col,6,1.19));
 }else stone(seed,rad,high,col,9,1.09);
 around(count,(a,i)=>{
  const t=a+.21*sin(i*19.2),r=sand?15:13.2+(i%3)-1.1;
  const h=high*(sand?.36:tin?.54:.58)*(1+.31*sin(i*2.11));
  place(xy(t,r),Z,t+.6,()=>stone(seed+i*201,sand?5.9:tin?5.5:7.7,h,col,sand?5:6,.83));
 });
 around(tin||sand?20:13,(a,i)=>{
  const r=i%2?18:17.2;
  place(xy(a,r),Z,a,()=>stone(seed*3+i,1.9+.47*(i%4),1.9+(i%5)*.7,col,5,1.2));
 });
 if(crystal){
  // Tetragonal, twinned crystals growing out of the dark matrix.
  for(let [x,y,h,r,a] of [[-1,3,27,5,.21],[-5,5,20,4,-.4],[5,0,22,5,.45],[-5,-4,16,3.6,-.65],[4,-7,12,3.5,.82]]){
   place([x,y,5],Y,a,()=>place(O,Z,h*.7,()=>{
    const base=oct(r*1.6,r*1.6,0,r*.24),belt=oct(r*1.6,r*1.6,h*.74,r*.24),cap=oct(r*1.6,r*1.6,h*.82,r*.24);
    sidesOf(base,belt,[16,10,17,11,2,10,1,18]);sidesOf(belt,cap,[10,11,18,3]);
    for(let i=0;i<8;i++)face([cap[i],cap[(i+1)%8],[0,0,h]],[17,11,10,3][i%4]);
    face(base,16,[0,0,-1]);
   }));
  }
 }else if(k==='Clinker'){
  around(11,(a,i)=>{
   const p=xy(a,6.2+(i%2)*1.7,11.6-(i%2)*3.6);
   place(p,Y,.42*sin(a),()=>turn(O,Z,[[-3,0],[-2.1,2.65],[1.5,2.25,16],[1.78,1.29,17],[1.67,0,0]],16,6,false));
  });
 }else if(tin||sand){
  around(12,(a,i)=>place(xy(a,(tin?5:10)+i%4,high*(tin?.38:.31)),Z,a,()=>stone(seed*4+i,3.9,high*(.31+.09*sin(a)),col,5)));
 }
}
function sheet(){
 for(let i=0;i<8;i++){
  const x=(i%3-1)*.72,y=(i%2-.5)*.38,z=i*1.38;
  box(x,y,z+.64,37,25,1.28,3,.24,(i-4)*.004);
  for(const s of sides)box(x,s*12.4+y,z+1.12,35.5,.22,.16,4);
 }
 for(const s of sides)band(11.6*s,2.36,25.67,10.94,1,6);
 mark(-1,1.9,11.11,10,4.9,43);
 for(let i=0;i<3;i++)box(-7+i*1.52,-8.8,11.12,1,4,.16,i===2?6:4);
}
function channel(){
 // U-shaped hot-rolled sections with thicker radiused roots and sawn ends.
 for(let i=-1;i<=1;i++)place([i*.64,i*10.65,0],Z,0,()=>{
  box(0,0,1,40,10.45,2,2,.25);
  for(const s of sides){
   box(0,s*4.42,6.1,40,1.62,10.3,3,.22);
   beam([-19.9,s*3.23,2.27],[19.9,s*3.23,2.27],1.26,1.18,2,.41);
   box(0,s*4.42,11.21,39.46,1.35,.21,4);
   for(const d of sides)box(d*19.92,s*4.4,6.1,.27,1.42,9.9,4);
  }
  for(const d of sides)box(d*19.92,0,1,.27,10.1,1.78,4);
 });
 for(const s of sides)band(s*11.7,2.24,31.76,11.315,6);
 tag(0,-15.96,6,12,5);
}
function tubes(){
 for(let [y,z] of [[-9,4.5],[0,4.5],[9,4.5],[-4.5,12.3],[4.5,12.3],[0,20.1]]){
  turn([0,y,z],X,[[-19,3.05],[-19,4.04,4],[-18.6,4.5,4],[18.6,4.5,3],[19,4.04,4],[19,3.05,4],[18.6,2.9,2],[-18.6,2.9,1],[-19,3.05,2]],3,16);
 }
 // Two wraps over tangent runs with curved corners around the outer pipes.
 for(let x of [-11,11]){
  const loop=[];
  for(let [y,z,start] of [[-9,4.5,PI/2+PI],[0,20.1,PI-PI/6],[9,4.5,PI/6]]){
   for(let j=0;j<=5;j++)loop.push([x,y+4.65*cos(start-j*2*PI/15),z+4.65*sin(start-j*2*PI/15)]);
  }
  for(let i=0;i<loop.length;i++){
   const a=loop[i],b=loop[(i+1)%loop.length];
   face([add(a,[-1.22,0,0]),add(a,[1.22,0,0]),add(b,[1.22,0,0]),add(b,[-1.22,0,0])],1);
  }
  box(x,7,17.24,3.3,2.45,1.46,6,.27);
 }
}
function spindle(){
 place([0,0,8.95],Z,-.26,()=>{
  turn(O,X,[[-22,0],[-22,2.57],[-21.51,3.17,4],[-11,3.17],[-11,5,2],[-10.47,5.47,4],[-7,5.47,3],[-7,7.6,2],[-6.41,8.3,4],[-2.91,8.3,3],[-2.91,8.95,4],[-1.1,8.95],[-.59,8.44,4],[-.59,5.7,2],[6,5.7,3],[6,6.62,1],[8,6.62,4],[8.38,6.27,3],[8.38,4.07,1],[20,4.07,4],[20.55,3.6,3],[20.55,2.6,4],[18.34,2,1],[18.34,0,0]],3,20);
  for(let i=0;i<7;i++)bar([-20.76+i*1.32,0,0],X,3.52,.55,4,14,3);
  bar([-4.8,0,0],X,8.52,1.14,1,20,7.9);
  bar([4.6,0,0],X,5.94,.7,11,18,5.5);
  box(14,-.57,4.28,8.55,1.42,.89,2,.3);
  around(6,t=>bar([-.48,6.91*cos(t),6.91*sin(t)],X,.68,.31,1,6));
 });
}

function gear(){
 // Taper the teeth at both flanks and break the edges at the ground faces.
 // The web is open between six angled ribs so the silhouette survives distance.
 const pts=[];
 around(16,t=>{
  for(let [a,r] of [[-.5,16.4],[-.325,16.4],[-.203,19.21],[-.139,20.5],[.139,20.5],[.203,19.21],[.325,16.4]])
   pts.push([t+a*T/16,r]);
 });
 const rim=(z,offset)=>pts.map(([a,r])=>xy(a,r+offset,z));
 const tire=rim(1.35,0),outer=rim(7.7,0),land=rim(8.2,-.46);
 const bore=z=>pts.map(([a])=>xy(a,13.86,z));
 sidesOf(tire,outer,[2,3,4,3,4,3,2]);sidesOf(outer,land,4);
 sidesOf(land,bore(8.2),3);sidesOf(bore(8.2),bore(1.35),2);sidesOf(bore(1.35),tire,2);
 disc(8.34,15.5,.31,4,32,14.24);
 around(6,t=>place(O,Z,t,()=>{
  beam([5,-.5,4.47],[14.54,1.48,4.47],4.12,4.65,3,.52);
  box(10,.55,6.85,8.93,.85,.51,4,.19,.2);
 }));
 turn(O,Z,[[.06,3.47],[.06,6.25],[.66,7.04,4],[7.3,7.04,2],[7.91,6.74,4],[8.23,6.74,3],[8.23,5.71,2],[10.3,5.71,3],[10.7,5.3,4],[10.7,3.48,4],[10.38,3.22,2],[.06,3.47,1]],3,20);
 disc(9.23,5.92,.61,11,20,5.51);
 box(3.72,0,10.76,1.53,1.62,.16,1);
}
function flywheel(){
 // Belt grooves are cut into the rim. The six curved fins leave large windows.
 turn(O,Z,[[0,14.9],[0,19.3],[.6,20,3],[2,20,2],[3,18.3,1],[4,20,3],[6,20,2],[7,18.3,1],[8,20,3],[10,20,2],[10.6,19.3,4],[10.6,15.29,2],[10.1,14.68,3],[.52,14.68,1],[0,14.9,2]],2,32);
 disc(10.62,18.65,.37,3,32,17.87);
 around(6,a=>place(O,Z,a,()=>{
  for(let i=0;i<3;i++){
   const r=5.05+3.39*i;
   beam(xy(i*i*.034,r,5.14),xy((i+1)**2*.034,r+3.88,5.14),3.6-i*.36,6.6,2,.35);
  }
  bar([16.72,0,10.71],Z,.72,.32,1,7);
 }));
 turn(O,Z,[[0,2.86],[0,5.76],[.74,6.74],[9.4,6.74,2],[10,6.12,4],[10,5.22,1],[12.67,5.22,10],[13.13,4.66,11],[13.13,2.86,11],[0,2.86,1]],3,18);
 around(4,t=>cyl(xy(t,4,13.19),.51,.29,1,Z,6));
 for(let i=0;i<3;i++)box(-16.8,(i-1)*1.9,10.86,3.6,1.2,.56,i===0?7:6,.09);
}
function casing(){
 // Radiused cast body, real open bearing seat and ventilation vanes.
 casting([[0,37,29,3.7],[1.4,38,30,3.7,3],[3.23,38,30,3.7,2],[3.94,33,25,4,4],[15.84,31,24,4,2],[17.75,27,21,3,3]],2);
 for(let x of sides)for(let y of sides){
  box(x*14.81,y*10.51,8.4,4.1,4.1,14.2,3,.65);
  cyl([x*14.81,y*10.51,16.22],2.1,1.54,2,Z,12);
  cyl([x*14.81,y*10.51,17.14],1.41,.92,4,Z,6);
  box(x*15.6,y*11.2,1.06,6.7,6.6,2.11,2,.72);
 }
 for(let i=-4;i<=4;i++){
  for(const s of sides)box(i*2.73,s*12.47,9.84,1.28,3.33,10,3,.28);
 }
 for(let s of sides){
  cyl([s*16.38,0,10],6.37,2.74,2,X,14,3.9,.55);
  cyl([s*17.14,0,10],3.86,.93,1,X,12);
  cyl([s*17.87,0,10],2.62,1.03,11,X,6);
 }
 disc(18,10.22,2.3,3,22,7.7,.3);
 disc(19.79,9.3,2.6,4,22,7.34,.18);
 disc(21.22,9.5,.37,6,22,8);
 disc(17.85,7.77,.52,0,22);
 around(6,a=>cyl(xy(a,8.73,21.57),.46,.43,1,Z,6));
 mark(10.97,0,17.81,3.17,6.18,41);
}
function spring(){
 // A continuous helical centreline with closely wound seats at both ends.
 const pts=[],n=134;
 for(let i=0;i<=n;i++){
  const u=i/n,t=u*T*5.95;
  pts.push(xy(t+.75,10.95,1.91+u*31.2-1.48*sin(T*u)));
 }
 sweep(pts,1.83,4,7);
 for(const [p,q] of [[0,8],[115,121]])sweep(pts.slice(p,q),1.91,6,7);
}
function gauze(){
 // Woven strip pulled over the leading edge of a filter roll. Let light pass
 // between the actual wires instead of relying on a printed mesh texture.
 const centre=[0,5,10.7];
 bar(centre,X,10.33,31,2,22,7.75);
 for(const s of sides){
  bar([s*15.51,5,10.7],X,9.55,.22,4,18,8.87);
  bar([s*9.34,5,10.7],X,11,2.02,11,18,10.12);
 }
 for(let i=0;i<21;i++){
  const a=i*T/21;
  bar([0,5+10.36*cos(a),10.7+10.36*sin(a)],X,.35,31,3,5);
 }
 for(let i=-4;i<=4;i+=2)bar([i*2.68,5,10.7],X,10.74,.47,3,12,10.11);
 for(let i=-7;i<=7;i++){
  box(i*2.2,-6,.62,.51,23,.51,4);
  if(i>=-5)box(0,-6+i*1.66,.98,31.36,.54,.49,3);
 }
 for(let s of sides)box(s*15.36,-6,.72,1.01,23.14,1.14,11,.2);
 box(0,-17.24,.73,31.61,.96,1.48,2,.19);
}
function rivets(){
 // A single, stamped feed strip keeps each round head legible.
 for(const s of sides){
  box(0,s*4.25,5.4,37.4,7.54,2.4,1,.38);
  box(0,s*7.96,5.44,37.7,.56,2.88,6,.13);
 }
 for(let i=0;i<5;i++)for(const s of sides){
  const p=[(i-2)*7.53,s*4.19,0];
  turn(p,Z,[[0,0],[0,1.47],[.53,1.94,4],[10.29,1.94,3],[10.36,3.32,2],[11.49,3.57,3],[12.75,3.26,4],[13.69,2,4],[13.97,0,4]],3,12);
 }
 for(const s of sides)box(s*13,0,4.8,2.2,16.14,1.26,2);
 place([5,-12.12,3.51],Z,.07,()=>turn(O,X,[[-12,0],[-12,1.54],[-11.53,1.89,4],[-1,1.89],[-1,3.6,2],[.28,3.6,3],[1.31,3.16,4],[2.13,1.98,4],[2.36,0,4]],3,12));
}

function molten(){
 // Refractory-lined transfer ladle with two trunnions and a pivoting bail.
 turn(O,Z,[[0,0],[0,9.6],[1,10.74,3],[2.5,10.74,1],[18,14.4,2],[19,15.28,3],[21.35,15.28,1],
  [22.4,14.65,4],[22.4,13.84,3],[21.8,12.54,17],[17.9,11.86,16],[17.9,0,14]],2,24);
 disc(18.41,12.12,1.16,14,24);
 disc(18.93,10.8,.27,27,24,9.83);
 for(let j=0;j<8;j++)box(7*cos(j*2.3),7*sin(j*2.3),19.04,2.3+(j%3),.81,.19,j%2?27:29,0,j*.84);
 for(const [z,r] of [[5,11.91],[15,14.28]])disc(z,r,1.56,6,24,r-1.37);
 for(const s of sides){
  bar([14*s,0,12.93],X,4.32,5.6,2);
  bar([16.87*s,0,12.93],X,3.63,2.42,1);
  bar([18.51*s,0,12.93],X,2.44,1.31,11,8);
  bar([19.28*s,0,12.93],X,1.03,1.08,3,6);
  beam([16.92*s,0,12.84],[16.92*s,5.38,29.07],3.45,1.76,3,.36);
  beam([16.92*s,5.38,28.14],[6.67*s,8.19,35.24],2.65,1.85,2,.22);
 }
 bar([0,8.18,35],X,1.67,15.38,6,10);
 box(0,-13.46,11.01,9.14,1.64,6.06,1,.39);
 tag(0,-14.36,11,8.2,5.58,32);
}
function cap(p,r,c){
 place(p,Z,0,()=>{
  disc(.54,r*.9,1.13,2,12);disc(1.89,r,2.03,c,12);
  disc(2.98,r*.78,.55,3,12);
  around(8,t=>box(r*cos(t),r*sin(t),2,.7,r*.28,1.71,c,0,t));
 });
}
function gas(){
 // Paired bottles held by a common rack with a copper crossover.
 box(0,0,1.39,33,17.3,2.78,1,1.04);
 for(const s of sides){
  const x=s*7.59;
  turn([x,0,2],Z,[[0,0],[0,6.31],[1.28,7.31,2],[18.73,7.31,10],[20,7.31,7],
   [24,7.31,10],[26.17,6.46,10],[27.77,4.32,10],[28,2.87,11],[30.33,2.87,1],[30.33,0,3]],10,16);
  bar([x,0,33.27],Z,1.65,3.28,11,8);
  for(const z of [7,18])bar([x,0,z],Z,7.61,1.55,2,14,6.56);
  ring([x,0,35.12],Z,2.97,.72,15,10,4);
  box(x,0,35.09,5.86,1.17,.91,15);
  tag(x,-7.39,12.3,6.22,5.76,41);
 }
 for(const z of [7,18])box(0,-7.44,z,17,1.03,1.68,2,.22);
 bar([0,0,32.06],X,1.13,18.4,11,9);
 for(const s of sides)bar([s*4.8,0,32.06],X,1.64,1.65,3,6);
 bar([0,-2.21,32.32],Y,3.73,3.17,1,15);
 tag(0,-3.89,32.32,6.57,6.57,37);
}
function oil(){
 // Stamped can with shoulders set below a continuous carry handle.
 casting([[0,27.9,16.2,2],[1.19,30,17.66,2.2,3],[2.34,30,17.66,2.2,2],[2.83,29,16.72,2.42,1],
  [23.24,29,16.72,2.42,1],[23.78,30,17.66,2.21,3],[24.64,30,17.66,2.21,2],[28,26,14,2.11,1]],2);
 for(const s of sides){
  beam([-10.98,-8.36,13+s*8],[10.98,-8.36,13-s*8],2.49,1.86,2,.66);
  beam([-10.98,8.36,13+s*8],[10.98,8.36,13-s*8],2.49,1.86,2,.66);
  pipe([[-4.2,s*3.29,27],[-4.2,s*3.29,34.63],[11.2,s*3.29,34.63],[11.2,s*3.29,27]],1.69,1,1.73,7);
 }
 box(3.5,0,34.5,11.56,8.31,3.34,6,1.03);
 cap([-9.47,0,28],3.92,7);
 box(0,-9.61,13,12.37,1.46,9.12,7,.65);
 tag(0,-10.44,13,11.09,7.78,40);
 box(14.53,0,13.21,1.05,5.31,16.37,2,.34);
 box(15.11,0,13.29,.53,3.13,14.82,11);
 for(let i=0;i<6;i++)box(15.43,-.57,8+i*2.26,.15,i%2?1.7:2.57,.48,1);
}
function coolant(){
 // Jacketed coolant flask. The clear sight channel has a contrasting meniscus.
 turn(O,Z,[[0,0],[0,11],[.88,12.12,4],[4,12.12,2],[5.1,11.24,8],[26.4,11.24,9],[27.43,12.07,8],
 [29.76,12.07,2],[32.6,8.86,4],[32.6,0,8]],8,20);
 for(const z of [7.46,24.38]){
  disc(z,11.78,2.22,8,20,10.92);
  disc(z+.41,12.04,.57,4,20,11.33);
 }
 cap([0,0,32.6],5.06,8);
 for(const s of sides){
  pipe([[s*7,0,31.5],[s*15,0,31.5],[s*15,0,3.9],[s*9.1,0,3.9]],1.53,3,2.2,8);
  bar([s*15,0,17.29],Z,2.2,12.1,1,12);
  for(const z of [11,23.4])bar([s*15,0,z],Z,2.36,.93,6,10);
 }
 box(0,-11.27,15.62,11.92,2.31,14.58,1,1);
 box(1.8,-12.49,15.72,3.52,.48,11.81,28);
 box(1.8,-12.78,14.29,3.13,.25,8.83,13);
 for(let i=0;i<6;i++)box(-2.85,-12.51,10.54+i*2.05,i%2?2.72:1.59,.41,.42,4);
}
function seal(){
 // Twin black sealing rings and a third resting against a retaining clamp.
 function lip(){
  turn(O,Z,[[0,11.19],[0,16.22],[.59,16.8,2],[1.35,16.8,0],[1.7,16.43,1],[3.4,16.43,0],
   [3.4,16.86,1],[4.61,16.86,0],[5.27,16.2,2],[5.27,11.06,0],[4.86,10.5,1],[3.29,11.59,0],[2,11.61,1],[0,11.19,0]],0,20);
  disc(5.27,14.68,.16,8,18,13.61);
 }
 lip();place([0,0,5.6],Z,0,lip);
 place([0,1,15.33],X,.27,lip);
 for(const s of sides){
  box(s*13.49,0,10.39,2.76,4.56,21.03,2,.56);
  box(s*13.49,0,20.92,6.2,4.56,1.17,8,.34);
  box(s*13.49,0,21.62,2.83,3.15,.4,9);
 }
}
function pulp(){
 // Drain basket, stitched rim and pressed, uneven fibrous cakes.
 casting([[0,32,21,3],[2,34,23,3.2,2],[8.21,37,26,3.57,3],[9.1,37,26,3.57,2]],17);
 for(const s of sides){
  box(0,s*12.67,8.73,31.46,1.32,2.88,2,.33);
  box(s*18.04,0,8.73,1.32,20.16,2.88,2,.33);
  for(let i=-6;i<=6;i++)box(i*2.24,s*11.86,4.18,.97,.5,4.03,1);
 }
 for(let i=0;i<4;i++){
  place([(i%2-.5)*16.41,(i<2?-1:1)*5.62,8],Z,.08*sin(i*4),()=>{
   casting([[0,16.1,11,1.4],[4.7,16.17,10.96,1.9,19],[6.38,13.83,8.74,1.51,5]],5);
   for(let j=0;j<8;j++){
    const x=4.3*cos(7.21*j+i),y=3.11*sin(j*3.18+i);
    box(x,y,6.66,3.67+sin(j),.81,.46,[12,19,5][(i+j)%3],.14,1.27*sin(j*2.31));
   }
  });
 }
}
function cardstock(){
 for(let i=0;i<9;i++){
  const z=.78+i*1.48;
  box(.44*sin(i*1.6),.25*cos(i*4),z,37.55,26.1,1.47,i%3===0?5:12,.21,.021*sin(i*3.71));
  if(i%3===2)box(0,-13.32,z-.65,34,.19,.25,19);
 }
 band(-10.96,5.66,27.04,13.355,19,17);
 band(11.12,3.21,27.04,13.355,19,17);
 mark(.62,1.1,13.46,11.2,6.53,43);
 for(let j=0;j<5;j++)box(-2.3+1.24*j,-7,13.53,.73,3.6,.14,j%2?8:30);
}
function roll(survey){
 const material=survey?12:17,thread=survey?8:19,r=survey?8.24:11.42,y=survey?8.7:6.9,z=r+.84;
 turn([0,y,z],X,[[-16,3.08],[-16,r-.41,thread],[-15.74,r,material],[15.74,r,material],[16,r-.41,thread],[16,3.08,material],[-16,3.08,1]],material,20);
 bar([0,y,z],X,3.32,34.91,2,14,2.29);
 for(const s of sides){
  for(let i=0;i<3;i++){
   const R=4.46+i*(r-4.53)/3;
   bar([s*16.07,y,z],X,R,.21,survey?30:17,14,R-.42);
  }
  bar([s*11.9,y,z],X,r+.39,2.44,thread,20,r-.26);
  if(survey)bar([s*17.69,y,z],X,3.83,1.44,10,12,2.11);
 }
 // The leading edge lies beneath the roll and turns up at the free end.
 const length=survey?25:18.5;
 box(0,y-length*.5,.47,31.57,length,.94,material,.23);
 for(const s of sides)box(14.65*s,y-length*.5,.98,.72,length,.15,thread);
 if(survey){
  // Survey grid and two contour traces over unrolled paper.
  for(let i=-3;i<=3;i++)box(3.57*i,-6.1,.99,.15,18,.08,30);
  for(let i=0;i<5;i++)box(0,-14+i*3.59,1.02,27,.16,.08,30);
  for(let i=0;i<16;i++){
   const q=j=>[-12+1.5*j,-6.82+1.64*cos(j*1.31)+3*sin(j*.33),1.21];
   beam(q(i),q(i+1),.58,.19,8);
  }
  bar([-5.78,-4.19,1.43],Z,1.46,.33,6,10,.79);
  box(0,y-length+.42,1.11,31.65,1.17,1.27,8,.24);
 }else{
  for(let i=-8;i<=8;i++)box(i*1.6,y-length+1.31,.97,.99,2.9,.36,19,0,.22*sin(i));
  box(0,y-length+3.58,1.03,27,.48,.24,19);
 }
}
function resin(){
 // Amber pucks with chamfered mould edges, held in a reusable black liner.
 disc(1.4,17.69,2.8,1,20,0,.62);disc(3.38,17.72,1.65,6,20,16);
 function puck(i){
  turn(O,Z,[[0,0],[0,4.07],[1.51,5.1,10],[8.5,5.1,i%2?6:11],[9.76,4.27,7],[9.76,0,6]],6,8,false);
  bar([-.88,-.68,9.83],Z,1.92,.22,7,8);
 }
 place([0,0,2.68],Z,0,()=>puck(0));around(6,(a,i)=>place(xy(a,10.37,2.68),Z,.18+.15*i,()=>puck(i)));
 around(3,(a,i)=>place(xy(a,5.96,12.39),Z,a,()=>puck(i+1)),PI/6);
}
function alumina(){
 // Cloth sack pulled to a narrow tie with a rolled centre seam.
 const layers=[[0,10],[1.1,13.89],[6,15.39],[18.8,14.68],[24,12.43],[27.1,9.51],[30.7,4.87],[33.43,4.22],[37.6,6.37]];
 let prev;
 for(let j=0;j<layers.length;j++){
  const [z,r]=layers[j],poly=[];
  around(20,t=>{
   const wrinkle=.054*sin(5*t+.19*j)+.032*cos(7*t+.11*j);
   poly.push([r*1.12*cos(t)*(1+wrinkle),r*.81*sin(t)*(1+wrinkle),z+(j>1?.62*sin(8*t+j):0)]);
  });
  if(prev)sidesOf(prev,poly,j===3?30:[5,12,5,5]);
  else poly.forEach((a,i)=>face([O,a,poly[(i+1)%poly.length]],3,[0,0,-1]));prev=poly;
 }
 prev.forEach((a,i)=>face([[0,0,37.4],a,prev[(i+1)%prev.length]],5,Z));
 disc(32.16,5.73,1.68,8,14);
 for(const s of sides)beam([s*4,-2,32],[s*9.01,-1,28.57],1.16,1.12,8,.15);
 box(0,-11.69,11.8,13.25,1.56,10.6,5,.56);
 tag(0,-12.56,11.8,11.5,7.27,40);
}
function filler(){
 // Open fibre drum with a steel bail and a conical heap inside its rolled lip.
 turn(O,Z,[[0,0],[0,12.83],[1.61,13.96,2],[3.07,13.96,3],[4,13.32,19],[21.42,14.96,19],
 [22.07,15.54,1],[23.73,15.54,3],[24.43,14.93,4],[24.43,13.54,3],[19,13.54,2],[19,0,16]],19,20);
 for(const [z,r] of [[6,13.97],[19.11,15.13]])disc(z,r,1.4,2,20,r-1.34);
 place([0,0,20.58],Z,.32,()=>stone(432,14.06,8.88,[19,5,5,12],12));
 disc(22.42,13.91,1.69,5,20);
 box(0,-14.34,12.74,15.7,1.81,9.57,5,.67);
 tag(0,-15.33,12.74,14,7.86,43);
 for(const s of sides)bar([14.77*s,0,20],X,2.23,2.56,1,10);
 const bail=Array.from({length:19},(_,j)=>[15.78*cos(j*PI/18),7*sin(j*PI/18),20+16.28*sin(j*PI/18)]);
 sweep(bail,.62,3,6);bar([0,7,36],X,1.34,9,2,10);
}
const models={
 Crush:mineral,Iron:ingot,Tin:ingot,Richiron:mineral,Tinfines:mineral,Liquidiron:molten,
 Sheet:sheet,Channel:channel,Tube:tubes,Spindle:spindle,Gear:gear,Flywheel:flywheel,Casing:casing,
 Spring:spring,Gauze:gauze,Rivets:rivets,Clinker:mineral,Kilngas:gas,Mineralpulp:pulp,
 Cardstock:cardstock,Felt:()=>roll(false),Surveyroll:()=>roll(true),Resin:resin,Lightoil:oil,
 Coolant:coolant,Seal:seal,Alumina:alumina,Redsand:mineral,Aluminium:ingot,Steel:ingot,
 Cassiterite:mineral,Mineralfiller:filler
};
module.exports=(k,base)=>models[k]?models[k](k):base();
