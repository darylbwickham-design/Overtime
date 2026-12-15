'use strict';

// Service parts. All dimensions are local to a single belt item. Paired
// states use the same mounting surfaces, handle spacing and pitch.
module.exports = function cycle(M,key) {
 const {PI,T,O,X,Y,Z,xy,sin,cos,add,mul,around,place,face,box,plate,beam,turn,cyl,rod,sweep,pipe,ring}=M;
 const both=[-1,1],front=[0,-1,0];
 const D=(x,y,z,r,h,c,n=16,bore=0,bevel=0)=>cyl([x,y,z],r,h,c,Z,n,bore,bevel);
 const A=(x,y,z,r,h,c,n=16,bore=0,bevel=0)=>cyl([x,y,z],r,h,c,X,n,bore,bevel);
 const at=(n,fn,t=0)=>around(n,(a,i)=>place(O,Z,a,()=>fn(i)),t);
 const bolt=(x,y,z,r=1,c=4)=>{D(x,y,z,r,.58*r,c,6);D(x,y,z+.32*r,r*.48,.08*r,0,6)};
 const tag=(x,y,z,w,h,c)=>plate([x,y,z],X,Z,w,h,c);
 const arc=(r,z,a,b,steps)=>Array.from({length:steps+1},(_,i)=>xy(a+(b-a)*i/steps,r,z));

 function die(worn) {
  // A draw ring with segmented carbide shoes. On the spent tool three
  // shoes are lost and the surrounding inserts have shortened wear lands.
  turn(O,Z,[[0,9],[0,18],[1,19,4],[4,19],[4.6,18,4],[4.6,16,1],[6,16,1],
   [6,17],[11,17,worn?17:20],[11,18,4],[13.8,18],[14.5,17.3,4],[14.5,8.2],
   [13.6,7.4,1],[4,7.4,2],[0,9,1]],3,32);
  D(0,0,10.4,17.15,.82,worn?15:9,32,16.5);
  D(0,0,14.83,14.2,1,1,32,7.7);
  at(16,i=>{
   const broken=worn&&[0,10,13].includes(i), h=broken ? .65 : worn ? 1.4+1.3*cos(i*2)**2 : 3.7;
   // Tapered shoes have the actual bore radius on the short edge.
   const v=[[7.6,-1.43],[13.7,-2.59],[13.7,2.59],[7.6,1.43]];
   const lo=v.map(([x,y])=>[x,y,15.25]),hi=v.map(([x,y],k)=>[x+.35,y*.95,15.25+h*(worn&&k===0 ? .58 : 1)]);
   face(lo,1,[0,0,-1]);face(hi,broken?16:worn?[19,17,3,18][i%4]:4,Z);
   for(let j=0;j<4;j++){const k=(j+1)%4;face([lo[j],lo[k],hi[k],hi[j]],worn?17:3)}
  });
  at(8,i=>{
   D(15.8,0,14.6,1.25,.26,1,10);bolt(15.8,0,14.72,.86);
   box(17.1,0,8.1,1,2.2,3.7,worn?16:2,.25)
  },PI/8);
  box(0,-16.85,8.3,9,1.6,4.3,1,.36);tag(0,-17.7,8.3,8.2,3.3,worn?32:45);
 }
 function press() {
  // The upper die travels on two guide pins. Four side pockets remain open
  // so that the point of the punch can be seen even on the small icon.
  box(0,0,2.5,41,28,5,2,1);
  for(const s of both){
   box(s*15.6,0,5.2,7.8,26,2,6,.4);
   D(s*15.6,0,17,2.44,25,4,16,0,.3);
   for(const z of [8,22])D(s*15.6,0,z,3.75,5,11,12,0,.53);
   D(s*15.6,0,28,3.25,2,1,12);bolt(s*15.6,0,29.45,2.33);
   for(const q of both)bolt(s*15.6,q*9,6.28,1.18);
   box(s*15.6,-14,2.4,7,.8,2.5,3,.19)
  }
  D(0,0,7,11,5,3,20,5.4,.55);D(0,0,9.8,9.6,1.6,4,20,5.4,.4);
  at(6,()=>bolt(7.8,0,10.76,.82));
  turn(O,Z,[[14,0],[14,5],[16,5],[19,9,3],[23,9,1],[23,0]],4,18);
  box(0,0,24.3,39,17,5,6,.78);tag(0,-8.53,24.2,18,3.2,32);
  D(0,0,27.3,7.9,2,2,18,0,.4);D(0,0,30.5,4.4,5,4,16,1.7,.38);
  for(const s of both)for(const t of both)bolt(s*9.6,5.4*t,27,1.04)
 }
 function bearing() {
  // Tapered rollers between the inner race and bronze cage.
  turn(O,Z,[[0,12],[0,16],[1,17,4],[4,17],[4,15],[13,13],[14,11,4],[14,8.7,3],[13,8,4],[1,8,1],[0,12,3]],3,28);
  D(0,0,2,20,3.8,2,28,16,.6);
  D(0,0,4,19.85,1.25,11,28,15);
  at(14,()=>{
   rod([17.35,0,4.3],[14.96,0,14.45],2.65,4,12);
   D(15,0,15.2,1.25,1.4,1,8);
   box(17.27,3.92,9.45,1.62,.67,11.7,10,.23)
  });
  D(0,0,15,17.4,1.58,11,28,11,.27);
  D(0,0,15.9,12.7,2.4,4,28,8,.5);
  D(0,0,17.11,11.9,.14,2,28,11.1)
 }
 function tray(full) {
  // One returnable rack. Relief slots under both grips and raised corner
  // stops stay clear when another return tray nests above.
  box(0,0,2,40,28,2.7,2,.6);
  for(const s of both){
   box(0,s*10,.72,35,3,1.44,1,.24);
   box(0,13.2*s,5.5,39,1.75,6.35,8,.34);
   box(0,13.2*s,8.56,39.9,2.2,1.1,9,.25);
   box(19*s,0,4.35,2,26,3.2,8,.32);
   box(19*s,0,10.7,2.38,26,2.2,6,.43);
   for(const t of both){
    box(s*18.95,t*10.6,7.5,3.1,5.1,9.8,1,.49);
    box(s*18.95,t*10.6,12.6,2.72,4.36,1,3,.23);
    box(s*14.8,t*14.11,5.95,3.9,.72,6,6,.16)
   }
  }
  tag(-8.5,-14.11,5.95,7,4,46);tag(6,-14.11,5.9,10,3.6,34);
  for(const x of [-11.6,0,11.6])for(const y of [-5.8,5.8]){
   D(x,y,3.5,5.5,.7,1,14);D(x,y,4.15,5.62,1.1,3,14,5.14);
   D(x,y,4.55,1.64,2.4,8,10,1);
   if(full){
    turn([x,y,0],Z,[[3.87,1.92],[3.87,5.03],[7.26,5.03],[9.33,5.03,1],
     [12.26,5.03],[12.53,4.76,4],[12.53,3.81,4],[12.35,3.81,1],
     [12.35,2.62,11],[12.83,2.62],[12.83,1.92,4],[3.87,1.92,1]],3,14)
   }
  }
 }

 function filter(loaded){
  // Cassette hangs by its ears. The ribs of clean cloth lie behind the
  // outer gasket. Drying solids accumulate in front of those ribs.
  for(const s of both){
   box(s*14.5,0,17,5,10,32,loaded?17:2,.85);
   box(0,0,17+s*14,29,10,5,loaded?17:2,.85);
   box(s*14.6,0,1.55,6.8,15,3.1,3,.57);
   box(s*17.6,0,24.5,6,8,3.8,6,.49);
   box(s*20,0,25.2,2,8,4.35,3,.32);
   box(s*12,-4.56,17,1.68,2.08,25.3,loaded?10:9,.21);
   box(0,-4.56,17+s*12,23.5,2.08,1.68,loaded?10:9,.21);
   for(const q of both){
    cyl([14.5*s,-5.5,17+13.35*q],1.72,1.6,4,Y,10,.9,.12);
    cyl([14.5*s,0,17+13.35*q],1.02,10.1,0,Y,10)
   }
   D(8*s,0,33.4,2.9,2,11,12,1.7,.2);
  }
  box(0,.85,17,24,3.6,24,loaded?16:5,.65);
  for(let i=-5;i<=5;i++)box(i*2.1,-1.26,17,1.58,2.45,22.4,loaded?17:12,.53);
  plate([0,2.72,17],[-1,0,0],Z,23.3,23.3,33);
  if(loaded){
   // Sediment builds up from the bottom. Leave the upper pleats exposed.
   const p=(i,j)=>{
    const x=(i-8)*1.45,z=5.51+j*(1.29+.087*sin(i*1.17));
    const edge=i===0||i===16||j===0||j===16;
    const u=sin(17*i*j+37*i+183*j),v=cos(33*i-7*j+u*8);
    const thickness=4.38+.37*sin(i*.65+j*.73)+.31*cos(i*.46-j)+.42*u;
    return [x+(edge?0:.32*v),edge?-1.8:-thickness,z+(edge?0:.19*u)]
   };
   for(let j=0;j<16;j++)for(let i=0;i<16;i++){
    const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);
    const s=sin(i*.59-j*.45)+.76*cos(i*1.64+j*1.6);
    const col=s<-1.26?8:s<-.56?17:s>.95?10:18;
    face([a,b,c],col);face([c,d,a],(i+53*j)%9===0?19:col)
   }
   for(let j=0;j<24;j++){
    const [x,y,z]=p(1+j*11%15,1+(j*j+7*j)%13);
    cyl([x,y+.33,z],.59+.38*sin(j)**2,1.91,[16,10,18,17][j%4],Y,6,0,.4)
   }
  }
  tag(0,-5.06,31.15,9,2.23,loaded?32:47);
  cyl([0,-6.68,3],2.69,5.33,3,Y,14,1.5,.29);
  cyl([0,-9.17,3],2.42,1.13,11,Y,14,1.5)
 }
 // A compressed, chipped circular slab with exposed seams. Vary the rim
 // per layer to avoid repeating an identical rock silhouette.
 function cake(){
  for(let k=0;k<3;k++){
   const n=24,base=k*6.27,top=base+6.37,rows=[];
   for(let j=0;j<5;j++){
    let row=[];
    around(n,(a,i)=>{
     const x=17.93+.71*cos(5*a+k)+.72*sin(11*a+7*k)-((i+7*k)%9===0?2.3:0);
     const r=[x-1.36,x,x-.5,x,x-1.2][j];
     row.push(xy(a,r,[base,base+1.1,base+3+.41*cos(13*a),top-1,top][j]))
    },k*.67);
    rows.push(row)
   }
   for(let i=0;i<n;i++){
    let l=(i+1)%n;
    for(let j=1;j<5;j++)face([rows[j-1][i],rows[j-1][l],rows[j][l],rows[j][i]],
     j===1?16:j===3?17:[18,17,19,18,10,17,18][(i+j+k)%7]);
    face([[0,0,base],rows[0][l],rows[0][i]],16);
    face([[0,0,top],rows[4][i],rows[4][l]],(i+k)%5===0?17:18)
   }
  }
  for(let i=0;i<58;i++){
   const [x,y]=xy(i*2.39996,Math.sqrt(i)*2);
   D(x,y,18.98,.84+.9*cos(i)**2,.62+.67*sin(i)**2,[17,18,10,16,19,8,17][i%7],5)
  }
  for(let i=-3;i<=3;i++)box(0,i*3.6,19.03,2*Math.sqrt(192-13*i*i),.52,.35,17)
 }
 function ceramic(){
  // Open hexagonal channels, refractory collars and lifting shackles.
  D(0,0,8,18.3,15.7,5,24,15.65,.62);
  for(const z of [2,14]){
   D(0,0,z,19.2,3.85,2,24,17.8,.35);
   D(0,0,z,19.32,.93,11,24,18.5)
  }
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   const x=4.5*i,y=5.196*(j+i*.5);
   if(Math.hypot(x,y)<14)D(x,y,8.4,3.03,16.25,12,6,2.01,.14)
  }
  at(4,()=>{
   box(18.5,0,8,2.23,5.8,15.84,3,.43);
   A(19.5,0,8.3,2.24,2.35,6,12,1.12);
   bolt(18.6,0,16.14,.83)
  },PI/4)
 }

 function sludge(){
  // Copper-rich sediment travelled in an open, low-sided process pan.
  turn(O,Z,[[0,0],[0,15],[1,16],[2,16,1],[12,19,20],[12.6,19.8],[14,19.8,4],
   [14,18],[12,17.4,17],[2,14,16],[2,0]],2,20);
  D(0,0,10,18.43,1.46,6,20,17.8);
  D(0,0,9.9,17.6,6.35,17,20);
  for(const x of both){
   pipe([[17.9*x,-5,12],[22.1*x,-5,12],[22.1*x,5,12],[17.9*x,5,12]],1.22,3,1.88,6);
   for(const y of both)A(18.87*x,5*y,12,2.06,2.35,2,8)
  }
  // Settled slurry with a damp blue-green crust and exposed copper fines.
  let prev;
  for(let j=0;j<=9;j++){
   const row=[];
   around(26,(a,i)=>{
    const r=j*(1.94+.053*sin(311*i));
    const h=18.83-.32*r+Math.min(1,j)*(.72*sin(4*a+j)+.49*cos(51*i+j));
    row.push(xy(a,r,h))
   },j*.087);
   if(prev)for(let i=0;i<26;i++){
    const n=(i+1)%26,s=cos(i*.77+j*.5)+sin(j*1.6+i*1.3);
    const c=s>1.42?8:s>.85?17:s<-.55?10:18;
    face([prev[i],row[i],row[n]],c);
    if(j>1)face([row[n],prev[n],prev[i]],(i+j)%8?c:19)
   }
   prev=row
  }
  for(let i=0;i<55;i++){
   const r=Math.sqrt(i)*2.12,p=xy(i*2.39996,r,18.47-r*.32);
   const w=1.14+.61*cos(i),h=.83+.53*sin(i);
   turn(p,Z,[[-1.7,0],[-1.7,w],[.25,w],[h,w*.51],[h,0]],
    [8,10,18,29,10,28,17,10,18,18,10,10,8,18,29,19,10][i%17],6,false)
  }
  box(0,-17.64,8.1,10,1.56,5,1,.4);
  tag(0,-18.45,8.1,9,3.81,48)
 }
 function salt(){
  // Cubic crystal habit. Several large stepped cubes on a fine matrix,
  // with fractured edges revealed by inclining each growth axis.
  const cube=(p,s,a,k)=>{
   place(p,Z,a,()=>place(O,X,.21+.34*sin(k),()=>{
    box(0,0,0,s,s,s,[5,31,12,30,12,5][k%6],.058*s);
    if(s>6){
     box(-.08*s,.08*s,.51*s,.76*s,.76*s,.094*s,12,.25);
     box(-.12*s,.12*s,.58*s,.58*s,.58*s,.08*s,5,.19);
     box(0,-.504*s,.21*s,.89*s,.02*s,.054*s,31)
    }
   }))
  };
  turn(O,Z,[[0,0],[0,15],[2,17],[6,14],[6,0]],30,10,false);
  cube([-5,3,13.4],15,.4,0);cube([5.8,5,10],12,-.32,1);
  cube([4,-6,8.43],11,-.43,2);cube([-7,-7,7.3],9,.32,3);
  around(18,(a,i)=>cube(xy(a,14.4,4.4+sin(i)*.63),5.6+1.58*cos(i),a*1.58,i));
  around(21,(a,i)=>cube(xy(a,16.45,2.5),3.59+.63*cos(i),a-1.17,i+1));
 }
 function packing(){
  // A split graphite seal. The bronze ferrule at the scarf joint and
  // the diagonal yarn marks continue onto both turns of the packing.
  for(let i=0;i<2;i++)place([0,0,4.32+8.4*i],Z,.19*i,()=>{
   sweep(arc(14,0,.12,T-.22,32),4.25,1,12);
   around(24,(a,j)=>{
    if(j===0||j===23)return;
    const path=Array.from({length:6},(_,k)=>{
     const t=PI*(k/5-.17);
     return xy(a+.15*(k/5-.5),14+4.24*cos(t),4.24*sin(t))
    });
    sweep(path,.56,j%4===0?11:3,4);
   });
   for(const a of [.17,T-.28])place(xy(a,14,0),Z,a,()=>{
    cyl(O,4.59,1.84,11,Y,12,0,.3);
    cyl([0,0,4.55],.79,.37,1,Z,6)
   });
  });
  for(const s of both)place(O,Z,s*PI/2,()=>{
   box(14,0,8.43,9.84,4.83,17.37,6,.77);
   box(14,0,17.15,6.12,4.3,.83,1,.21);
   plate([14,0,17.59],X,Y,5.26,3.58,32)
  })
 }
 function service(){
  // Cantilever service box with outward-hinged organizers, spanners,
  // socket rail, seal pouch and a carry handle above the centre of mass.
  box(0,0,5.4,38,18,10.8,6,1.2);
  box(0,0,10.4,38.5,18.6,2.24,2,.41);
  box(0,0,11.58,36,16,.59,1,.2);
  for(const s of both){
   box(s*17.6,0,13.9,2.8,10,15.74,2,.56);
   box(17.6*s,0,21.17,3.22,5.9,4.9,3,.62);
   box(0,s*12.69,12.84,32,9.7,3.97,6,.72);
   box(0,s*12.69,14.65,30.44,8.33,1.09,1,.26);
   for(const t of both){
    beam([s*19,3.7*t,4.1],[s*16.13,t*13,13.14],1.47,2.34,3,.2);
    A(s*19.35,t*3.7,4.1,1.8,1.3,1,10);
    A(s*19.92,t*3.7,4.1,.86,.84,4,6);
    box(s*12,8.94*t,5.48,3.21,1.61,10.2,1,.26)
   }
   bolt(14.51*s,-12.6,15.27,.76);
  }
  A(0,0,21.36,1.83,36,4);A(0,0,21.36,2.38,23,1,14,0,.37);
  for(let i=-4;i<=4;i++)A(i*2.4,0,21.36,2.48,.82,2,12,2.23);
  for(let i=0;i<7;i++){
   const r=1.27+.145*i;
   D(-12.5+i*3.93,12.7,16.3,r,4+i*.32,4,12,r*.55,.21);
  }
  D(-9,0,12.41,5.72,1.46,8,16,3.25);
  D(-9,0,13.48,5.34,1.32,9,16,3.2);
  for(let i=0;i<3;i++){
   const x=2.6+4.3*i;
   box(x,0,12.97,2.42,9.81,2.3,11,.4);
   D(x,2.06,14.54,1.32,1.92,4,8,0,.24)
  }
  // Combination wrench retained by two red clips.
  D(-10.3,-12.7,16.17,3.28,1.61,4,12,1.68,.31);
  box(-.96,-12.7,16,15.26,2.29,1.39,4,.32);
  box(-.96,-12.7,16.73,10.2,.8,.29,3,.13);
  for(const s of both){
   beam([5.61,-12.7,16],[8.18,-12.7+s*2.32,16],1.74,1.77,4,.24);
   box(10.04,-12.7+s*2.29,16,4.31,1.62,1.66,4,.21);
   box(s*4,-12.7,16.27,1.42,3.69,2.42,15,.31)
  }
  tag(0,-9.04,5.3,11,4.65,49);tag(0,-17.59,12.77,14,2.32,32)
 }
 function stack(){
  // Exposed bipolar plates, alternating collector tabs and insulated rods.
  for(let s of both){
   box(0,0,11.8+s*10.25,36,27,3.1,2,.82);
   for(const t of both){
    D(15.23*s,10.75*t,12.24,1.29,24.3,4,10);
    D(15.23*s,10.75*t,24,1.88,1.8,11,10);
    bolt(15.23*s,10.75*t,25.08,1.44);
   }
   box(8*s,0,23.76,9.24,18.44,1.55,4,.39);
   for(const y of [-6,0,6])box(8*s,y,24.67,7.12,2.89,.68,10,.19);
   box(17.07*s,0,11.76,2.29,6.68,19.11,10,.43)
  }
  for(let i=0;i<7;i++){
   let z=4.09+i*2.54;
   box(0,0,z,26.6,25.37,1.93,i%2?31:5,.4);
   box(0,0,z+1.11,27.1,26.37,.65,1,.19);
   box(i%2?-14.45:14.45,0,z,4.08,5.64,.94,11,.12)
  }
  box(0,0,23.9,5.34,26,1.36,8,.28);
  plate([0,0,24.6],X,Y,4.57,10,34)
 }
 function cell(live){
  // Both packs are the same assembly. A dropped load isolator and a
  // short red charge bar identify the spent unit independently of colour.
  let paint=live?8:2,lit=live?13:15;
  box(0,0,2.25,39,20,4.5,1,.9);
  for(const x of [-12,0,12]){
   turn([x,0,0],Z,[[3,0],[3,5.3],[5,5.88,3],[6.8,5.88,4],[6.8,5.64],
    [20.64,5.64],[20.64,5.94,1],[22.9,5.94,4],[24,5.42],[24,0]],paint,16);
   for(let z of [7.72,19.62])D(x,0,z,5.83,1.21,live?9:17,16,5.37);
   const n=live?5:1;
   for(const s of both){
    box(x,5.65*s,13.7,6.61,1.11,10.95,0,.42);
    for(let i=0;i<5;i++)box(x,s*6.22,9.99+i*1.85,4.73,.3,1.29,i<n?lit:2,.11)
   }
  }
  box(0,0,25,39,19.7,3.98,paint,.83);
  tag(0,-9.91,25,13,2.4,live?38:32);
  for(const s of both){
   for(const t of both){
    box(18*s,t*7.75,13.77,2.88,3.48,24.9,3,.51);
    bolt(17.79*s,7.38*t,27.16,1.33);
   }
   const x=s*12.32;
   D(x,0,27.83,4.81,2.43,s===1?15:1,16,0,.46);
   D(x,0,30.22,3.32,3.51,11,12,0,.37);
   D(x,0,32.37,2.56,1.34,4,6,1.14);
   box(x,-6.61,27.1,4.69,1.2,.45,5,.09);
   if(s===1)box(x,-6.61,27.16,1.19,4.47,.45,5,.09)
  }
  box(0,0,27.31,11,12,1.46,1,.37);
  for(const s of both)box(4.46*s,0,28.34,1.38,10.34,2.22,3,.3);
  box(0,live?2.83:-2.83,29.32,8.28,4.27,3.27,live?9:15,.72);
  box(0,live?2.83:-2.83,31.06,6.64,1.42,.52,lit,.14);
  tag(0,-10.04,2.27,11.28,2.7,live?51:50)
 }
 function rotor(){
  // Bare skew-bar rotor. Copper bars traverse the lamination stack and
  // terminate in shorting rings. The tapered shaft carries a raised key.
  turn([0,0,12.8],X,[[-22,0],[-22,2.88],[-21,3.58,4],[-14,3.58],[-14,5.9],
   [13,5.9],[13,4.51,4],[17,4.51],[17,3.44],[22,3.44,4],[22,0]],3,18);
  box(18.5,0,16.34,5.63,1.64,1.42,11,.24);
  A(0,0,12.8,11.67,21,1,24,5.7);
  for(let i=-5;i<=5;i++)A(i*1.88,0,12.8,12.12,1.28,3,20,11.38);
  around(16,a=>{
   const point=(x,t)=>[x,12*cos(t),12.8+12*sin(t)];
   rod(point(-11.37,a),point(11.37,a+.28),.87,10,7);
  });
  for(const s of both){
   A(11.54*s,0,12.8,13.06,2.53,10,24,7.26,.39);
   A(12.83*s,0,12.8,12.44,.86,11,24,10.75);
   A(12.47*s,0,12.8,8.4,3.42,2,16,4.38,.44);
   A(14.41*s,0,12.8,6.81,1.15,4,16,4.36,.22);
   around(8,a=>cyl([13.03*s,9.46*cos(a),12.8+9.46*sin(a)],1,1.19,4,X,6))
  }
 }

 const render={
  Die:()=>die(false),WornDie:()=>die(true),PressKit:press,BearingBlank:bearing,
  BearingTray:()=>tray(true),EmptyTray:()=>tray(false),FilterFrame:()=>filter(false),
  LoadedFilter:()=>filter(true),FilterCake:cake,CeramicBed:ceramic,CopperSludge:sludge,
  MineralSalt:salt,PackingRing:packing,ServiceKit:service,CellStack:stack,
  SpentCell:()=>cell(false),ChargedCell:()=>cell(true),RotorCore:rotor
 };
 if(!Object.hasOwn(render,key))return false;
 render[key]();
 return true
};
