'use strict';
const M=require('./mesh.cjs');
const {PI,T,X,Y,Z,O,cos,sin,add,sub,mul,unit,xy,around,extract,place,face,plate,box,beam,turn,cyl,rod,sweep,pipe,ring,bounds}=M;
const both=[-1,1],front=mul(Y,-1);
const round=(x,y,z,r,h,c,n=16,hole=0,b=0)=>cyl([x,y,z],r,h,c,Z,n,hole,b);
const rail=(x,y,z,r,h,c,n=16,hole=0,b=0)=>cyl([x,y,z],r,h,c,X,n,hole,b);
function wheel(x,y,z,R,c,teeth=12,hub=true){
 round(x,y,z,R*.87,R*.28,c,teeth*2,hub?R*.31:R*.66,.28);
 around(teeth,t=>box(x+cos(t)*R*.91,y+sin(t)*R*.91,z,R*.22,R*2.84/teeth,R*.26,c,0,t));
 if(hub){
  round(x,y,z+.4,R*.44,R*.37,1,16,R*.282);
  round(x,y,z+R*.22,R*.43,.68,11,16,R*.29);
  around(6,t=>round(x+R*.62*cos(t),y+R*.62*sin(t),z+R*.142,R*.09,.16,0,8));
 }
}
function scoop(seed,R,H,c){
 let rnd=()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296};
 let n=5+(rnd()*3|0),p=[];
 around(n,t=>p.push(xy(t,R*(.72+rnd()*.28))));
 const q=p.map(a=>add(mul(a,.52+rnd()*.25),[R*.15,-R*.18,H*(.72+rnd()*.28)]));
 const apex=[R*.12,0,H];
 for(let i=0;i<n;i++){
  let j=(i+1)%n;
  for(let [v,col] of [[[p[i],p[j],q[j]],c[0]],[[p[i],q[j],q[i]],c[i%c.length]],[[q[i],q[j],apex],c[(i+1)%c.length]]])face(v,col);
 }
 face(p,16,[0,0,-1])
}
function boulders(k,H,p,n){
 let id=k.length+H;
 scoop(id,13,H,p);
 around(n,(t,i)=>place(xy(t,12+(i%3)),Z,t,()=>scoop(id*7+i,7+(i*7%5),H*(.35+(i*13%6)*.105),i%2?p:[p[0],p[2],p[0]])));
}
function stack(c,stamp,set){
 const ingot=(x,y,z,t=0)=>place([x,y,z],Z,t,()=>{
  const a=[[-17,-4,0],[-15,-6,0],[15,-6,0],[17,-4,0],[17,4,0],[15,6,0],[-15,6,0],[-17,4,0]];
  const b=a.map(([x,y])=>[x*.94,y*.77,6.3]);
  face(a,1,[0,0,-1]);face(b,c,Z);
  for(let j=0;j<8;j++)face([a[j],a[(j+1)%8],b[(j+1)%8],b[j]],c);
  for(let i=0;i<set;i++)box(8-3*i,0,6.5,1.35,7,.47,stamp);
  plate([-5,0,6.34],X,Y,8,6,40)
 });
 ingot(0,-6.4,0);ingot(0,6.4,0);ingot(1,0,6.8,-.085);
}
function caseBase(w,d,h,c){
 box(0,0,h/2,w,d,h,c,Math.min(1.8,h*.26));
 for(let x of [-1,1])box(x*(w*.5-4),0,h*.48,3.8,d+1.4,h+.4,1,.58);
 box(0,-d/2-.2,h*.58,w*.45,1,h*.47,0,.4);
 plate([0,-d/2-.8,h*.58],X,Z,w*.4,h*.38,38)
}
function truss(w,d,h,c){
 for(let s of both){
  for(let z of [2,h])box(0,s*d/2,z,w,4,4,c,.6);
  for(let i=0;i<6;i++)beam([w*(i/6-.47),s*d/2,i%2?h:2],[w*((i+1)/6-.47),s*d/2,i%2?2:h],2.2,2.2,i%2?3:7);
  for(let x of [-.43,0,.43])box(x*w,0,s===1?h:2,3,d+3,3,c)
 }
}
function valve(r=1){
 cyl([0,0,7*r],5*r,21*r,8,Y,14,2.8*r,.55*r);
 for(let s of both)cyl([0,9*r*s,7*r],6.6*r,2.4*r,11,Y,14,3*r,.45*r);
 round(0,0,8*r,5.6*r,9*r,9,12);
 round(0,0,13*r,6.2*r,2*r,1,12);round(0,0,16*r,2*r,6*r,11,8);
 ring([0,0,19*r],Z,r*6,r*1.15,6,16,5);
 around(3,t=>rod([0,0,19*r],xy(t,6*r,19*r),r*.9,6,5));
 round(0,0,19*r,r*1.8,r*2.6,4,6);
}
function pump(){
 cyl([0,0,10],9,11,8,Y,18,0,1.1);cyl([0,-6,10],7.3,2,9,Y,18,3);
 cyl([0,-9,10],4.8,5,11,Y,14,2.8);
 round(0,0,22,5.6,11,3);round(0,0,28,6.8,2,8,16,3);
 pipe([[5,3,11],[9,3,11],[9,3,23],[4,3,23]],1,11)
}
function rotor(c){
 rail(0,0,14,10,27,c,16,0,1);
 for(let i=-10;i<=10;i+=4)rail(i,0,14,11.4,1,1,14);
 for(let s of both)rail(s*13,0,14,10.8,3,c,16,0,.7);
 rail(16,0,14,6,4,4);rail(19,0,14,3.4,7,2,10);
 box(-2,0,24,10,12,6,1,1);
}
function spool(z,type){
 const colors=[3,11,10,4];
 rail(0,0,z,7,28,1);
 for(let x of both){
  rail(x*12,0,z,12,2.8,type?6:3,18,4,.6);
  rail(x*15,0,z,6.6,4,1,12,2.7);
  rail(x*17,0,z,4.5,1.2,11,12,2.6);
 }
 for(let i=-9;i<=9;i+=2.5)rail(i,0,z,9.5,2.2,colors[type%4],14);
 if(type){
  caseBase(39,27,4,2);
  for(let s of both){box(s*14,0,9,3,20,12,6,1.2);box(s*14,0,4,6,24,2,7)}
  if(type>1){
   rail(-18,0,z,8,9,8,12);
   box(-4,11,z,13,7,10,9,1);
   pipe([[-17,0,z+5],[-17,11,z+4],[-3,11,z+4]],1.45,11)
  }
  if(type===3){
   for(let x of [-12,12])cyl([x,-12,7],7,5,0,Y,12,2);
   for(let z of [4,14])box(0,-15,z,26,3,3,7);
   box(0,1,27,36,6,4,3,.8)
  }
 }
}
function tank(c,h,mode){
 const r=mode===1?10:13;
 turn(O,Z,[[0,0],[0,r-1],[1.5,r],[h-4,r],[h,r*.67],[h,0]],c,18);
 for(let z of [2.4,h*.7,h*.7+2])round(0,0,z,r+.45,1.3,1,18);
 round(0,0,h+.8,r*.5,2,3);round(0,0,h+3,r*.38,2.7,mode===1?7:1,10);
 if(mode===1){ring([0,0,h+6],Z,4,1,6,14);round(0,0,h+5,2,4,11)}
 if(mode===2){for(let x of both)pipe([[x*8,0,h-1],[x*8,0,h+5],[x*3,0,h+5]],1.45,4)}
 box(0,-r,h*.42,12,1.6,10,1,.5);plate([0,-r-1,h*.42],X,Z,10,8,40);
}
function card(c,t){
 for(let i=0;i<4;i++)box(0,0,1.6+3.4*i,36,24,3.2,c,.54,-.04*i);
 if(t)for(let x of [-11,11])box(x,0,7,3.5,28,14.6,t,.42);
 else plate([0,0,13.7],X,Y,29,19,44)
}
function copperBoard(){
 box(0,0,2,38,27,3,1,.82);box(0,0,4,36,25,1.4,8,.4);
 for(let i=-15;i<=15;i+=5){box(i,-11,4.7,3,4,.8,11);box(i,-1,4.8,.72,18,.23,11)}
}
function wing(type){
 const engine=type===3;
 if(engine){
  turn([0,0,14],X,[[-20,3],[-20,8],[-13,12,9],[-6,14,5],[12,14,1],[18,15,9],[19,14,4],[19,11,4],[10,9,1],[10,0,0]],8,26);
  for(let i of [-8,1,13])rail(i,0,14,14.4,2,11,24,12);
  around(10,t=>place([16,0,14],X,t,()=>box(0,6.8,0,2,9,2.2,4,0,.32)));
  rail(18,0,14,4.4,5,11,14,0,.8);rail(21,0,14,2.4,1,13);
  box(-1,0,29,25,8,5,5,1);box(1,0,32,16,4,1,13)
 }else{caseBase(34,10,6,1);rail(0,0,7,4,36,8);rail(18,0,7,3,2,11)}
 for(let s of both){
  for(let j=0;j<(type>1?3:1);j++){
   const y=s*(engine?17:10),z=(engine?8:7)+7*j;
   place([-1,y,z],Z,s*.24,()=>{box(0,0,0,31,10,2.8,type===0?3:5,.91);box(0,s*4.4,.2,26,1.3,2.4,9,.33);box(-10,0,1.4,3.2,9,.37,6)});
  }
  if(type>1)box(-8,s*(engine?17:10),engine?15:14,2,3,19,11);
  if(type===1)beam([-2,7*s,6],[-10,s*7,26],4,10,9,.8);
 }
}
function cartridge(k){
 switch(k){
 case 'Crush':return boulders(k,16,[17,3,18],7);
 case 'Richiron':return boulders(k,22,[2,30,4],6);
 case 'Tinfines':return boulders(k,12,[3,20,4],10);
 case 'Cassiterite':return boulders(k,28,[16,10,11],5);
 case 'Clinker':return boulders(k,18,[16,17,6],7);
 case 'Alumina':return boulders(k,19,[30,5,12],8);
 case 'Redsand':return boulders(k,14,[29,6,19],9);
 case 'Mineralpulp':return boulders(k,12,[19,5,17],5);
 case 'Mineralfiller':round(0,0,3,18,6,2,12);return boulders(k,16,[19,3,30],6);
 case 'Iron':return stack(3,1,1);
 case 'Tin':stack(4,20,2);for(let s of both)box(s*11,0,6.8,2.7,25,14,20,.62);return;
 case 'Copper':return stack(10,6,1);
 case 'Bronze':return stack(11,10,3);
 case 'Aluminium':for(let i of [-1,0,1]){box(0,i*9,6,38,8.6,11,12,1);box(-13,i*9,11.52,6,7,.55,21)}box(4,0,12,5,27,1.2,3);return;
 case 'Steel':return stack(2,4,2);
 case 'Liquidiron':turn(O,Z,[[0,0],[0,12],[21,16,16],[23,17,6],[25,14,2],[25,11,4],[21,10,1],[21,0,14]],1,18);round(0,0,22,11,2,14);for(let s of both)rail(s*15,0,15,4,7,11,10);return;
 case 'Lightoil':return tank(1,25,0);
 case 'Kilngas':return tank(10,31,1);
 case 'Coolant':return tank(9,26,2);
 case 'Resin':for(let i=-1;i<=1;i++)for(let y of [-6,6])box(i*12,y,7,11,10,13,7,2,i*.13);return;
 case 'Potting':tank(22,15,0);round(0,0,20,6,1.5,12);return;
 case 'Sheet':return card(3,6);
 case 'Cardstock':return card(5,10);
 case 'Testrecord':card(12);box(-13,0,14,3,26,1.6,8);box(7,7,14,7,4,.6,6);return;
 case 'Channel':for(let j of [-9,0,9]){box(0,j,2,39,8,4,2,.6);for(let s of both)box(0,j+3*s,7,39,2,10,3,.48)}return;
 case 'Tube':for(let [y,z] of [[-9,4],[0,4],[9,4],[-4,12],[5,12]]){rail(0,y,z,4.4,37,3,12,2.95);rail(15,y,z,4.6,2,4,12,3)}return;
 case 'Spindle':for(let y of [-7,7])turn([0,y,7],X,[[-20,0],[-20,3],[-8,3],[-6,6,4],[6,6,3],[7,4,1],[15,4,4],[15,2,2],[20,2],[20,0]],3,12);return;
 case 'Gear':return wheel(0,0,4,19,3,14);
 case 'Slewring':wheel(0,0,5,20,4,20,false);round(0,0,8,16,4,1,24,12);around(10,t=>cyl(xy(t,14,10),1.2,1,11,Z,6));return;
 case 'Flywheel':round(0,0,5,20,10,1,28,15,1);round(0,0,6,6,11,11,16,3);around(6,t=>box(10*cos(t),10*sin(t),5,12,3,6,3,0,t));return;
 case 'Bearingset':for(let z of [3,12])round(0,0,z,17,4,4,22,9,.65);around(9,t=>cyl(xy(t,13,7.5),3.7,6,11,Z,9,0,1.9));return;
 case 'Seal':for(let z of [3,8,13])round(0,0,z,17,4.7,z===8?9:0,20,10,1);return;
 case 'Casing':caseBase(34,25,14,2);round(0,0,15,11,5,3,20,8);round(0,0,14,8,1,0);return;
 case 'Spring':sweep(Array.from({length:100},(_,j)=>xy(j*.34,10,2+j*.31)),1.75,4,6);return;
 case 'Gauze':box(0,0,3,36,25,6,2,.7);plate([0,0,6.1],X,Y,35,24,25);for(let x of [-13,13])box(x,0,3,2,26,7,11);return;
 case 'Rivets':for(let j of [-1,0,1])for(let i of [-1,0,1]){round(i*10,j*9,6,2.7,12,2,7);round(i*10,j*9,13,4.4,3,4,8)}return;
 case 'Trestle':return truss(40,19,16,3);
 case 'Slewframe':truss(40,20,19,8);round(0,0,23,16,5,4,20,10);round(0,0,26,15,1.8,11,20,11);return;
 case 'Pressurebed':truss(39,20,12,1);box(0,0,16,42,26,5,6,.8);round(0,0,20,10,5,2,16,6);return;
 case 'Drum':return spool(12,0);
 case 'Cablehoist':return spool(15,1);
 case 'Poweredwinch':return spool(15,2);
 case 'Tractionunit':return spool(15,3);
 case 'Checkvalve':return valve(1.42);
 case 'Liftpump':return place(O,Z,.61,pump);
 case 'Sumppack':caseBase(42,26,4,3);place([0,0,3],Z,0,pump);for(let s of both)place([s*15,0,4],Z,0,()=>valve(.84));return;
 case 'Valvechest':caseBase(36,20,11,1);for(let x of both)place([x*9,0,10],Z,0,()=>valve(1.05));return;
 case 'Manifold':rail(0,0,9,7,38,8,16,4);for(let i of [-12,0,12]){round(i,0,16,4,14,3,12,2.3);round(i,0,23,5.8,3,11,12,2.3)}return;
 case 'Coil':for(let z of [2,24])round(0,0,z,16,4,1,18,6);for(let i=0;i<7;i++)round(0,0,5+i*2.7,13,2.45,10,16,6);return;
 case 'Ribbon':round(-4,0,7,14,14,10,24,6);for(let d of [8,10.5,13])round(-4,0,14,d,.45,11,24,d-.7);box(10,-13,7,24,2,14,10);return;
 case 'Contact':for(let y of [-10,0,10]){box(0,y,4,34,7,5,11,.5);box(8,y,9,4,7,13,10,.65);round(-12,y,7,2.8,3,3,8,1)}return;
 case 'Switchblock':copperBoard();for(let x of [-11,0,11]){box(x,0,10,10,16,12,5,.87);box(x,-1,17,6,8,6,15,.8)}return;
 case 'Escapement':copperBoard();wheel(-5,0,8,10,11,10);wheel(10,3,8,6,4,8);beam([8,-9,10],[12,7,10],2,2,6);return;
 case 'Fieldcage':case 'Governor':for(let z of [2,23])round(0,0,z,16,3,1,16,z>3?7:0);around(8,t=>cyl(xy(t,13,12),2,20,11,Z,7));round(0,0,12,8,18,10);if(k==='Governor'){round(0,0,25,5,11,3);for(let s of both){rod([0,0,30],[s*11,0,25],1.3,4);round(s*11,0,25,4,7,11,10,0,2.2)}round(0,0,31,3,4,6)}return;
 case 'Insulator':round(0,0,14,6,27,5);for(let i=0;i<4;i++)turn([0,0,6+i*5],Z,[[-2,5],[-2,13],[-1,13],[2,7],[2,5]],12,14);round(0,0,28,5,5,10);return;
 case 'Motor':caseBase(31,19,4,2);return rotor(6);
 case 'Tripplate':box(0,0,3,35,25,5,1,.8);plate([0,0,5.6],X,Y,32,20,32);for(let x of both)round(x*12,0,6,3,1,4,6);return;
 case 'Triprelay':copperBoard();box(-9,1,10,14,17,12,2,1.4);round(8,2,11,7,14,10);beam([-10,1,19],[12,1,17],5,2,11);round(8,2,20,3,4,6);return;
 case 'Compressor':caseBase(40,27,4,1);rotor(8);for(let x of [-8,8]){round(x,0,28,5.5,10,4,10);round(x,0,33,6.4,2,8,10)}pipe([[-8,0,33],[-8,0,38],[8,0,38],[8,0,33]],1.65,11);return;
 case 'Surveyroll':case 'Felt':for(let [y,z] of [[-7,7],[7,7],[0,19]]){rail(0,y,z,6.5,36,k==='Felt'?17:5,14,2.5);rail(0,y,z,6.8,6,k==='Felt'?3:8,14,5.9)}return;
 case 'Sightglass':case 'Prism':case 'Wafer':if(k==='Wafer'){for(let j=0;j<4;j++)round(0,0,j*2+2,16,1.8,[20,21,22,31][j],24);for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)if(i*i+j*j<8)box(i*5,j*5,9,4.5,4.5,.4,(i+j)%2?21:22);return}
 if(k==='Prism'){rail(0,0,8,14,30,31,3);for(let s of both)rail(s*12,0,8,14.8,3,11,3,11);return}
 round(0,0,5,16,8,11,24,12,.8);round(0,0,5,12,7,21,24);round(0,0,9,11.7,1.2,31,24);box(-2,1,9.8,3,16,.15,12,0,-.45);return;
 case 'Sightpack':caseBase(36,26,8,8);for(let x of both){round(x*9,0,13,8,12,11);round(x*9,0,19,6,2,31)}return;
 case 'Jacket':rail(0,0,13,13,27,8,18,9,1.5);for(let x of both)rail(x*14,0,13,14,3,4,18,9);for(let j of [-8,8])round(j,0,26,4,7,11,10,2);return;
 case 'Heatstack':case 'Coldhead':case 'Linecondenser':caseBase(37,23,4,1);for(let i=-7;i<=7;i++)box(i*2.2,0,15,1.2,21,21,i%3?3:4);for(let x of both)box(x*17,0,15,4,24,26,8,1);for(let z of [9,16,23])rail(0,-11,z,1.2,36,10,7);if(k!=='Heatstack'){round(0,0,30,9,9,9);round(0,0,35,7,2,1,16,4);round(0,0,35,4,2,13)}if(k==='Linecondenser')for(let s of both)pipe([[s*16,0,26],[s*16,0,37],[s*8,0,37],[s*8,0,32]],1.45,11);return;
 case 'Servoboard':copperBoard();box(2,0,7,13,13,4,0,.6);box(2,0,9.4,9,9,1,3);for(let y of [-7,0,7])round(-12,y,8,3.1,8,4,10);for(let i=0;i<6;i++)box(13,-9+i*3.5,6,6,1.55,2,11);return;
 case 'Servodrive':copperBoard();for(let s of both)rail(0,6*s,12,6.5,30,8,14,2);box(0,0,17,21,20,7,5,.86);plate([0,0,20.6],X,Y,14,9,38);return;
 case 'Trimvane':case 'Skyrudder':case 'Cloudlouvre':case 'Cloudengine':return wing(['Trimvane','Skyrudder','Cloudlouvre','Cloudengine'].indexOf(k));
 case 'Surveystamp':box(0,0,3,23,22,6,11,1.3);turn(O,Z,[[5,0],[5,11],[10,8],[12,4],[17,5],[19,9],[26,9],[29,6],[29,0]],8,16);plate([0,0,29.1],X,Y,8,8,40);return;
 case 'Hoistcrate':case 'Compressorskid':caseBase(39,29,k==='Hoistcrate'?20:15,k==='Hoistcrate'?6:8);for(let x of both)for(let y of both)box(x*17,y*12,13,3,4,25,2,.5);if(k==='Hoistcrate'){box(0,0,23,40,30,4,2,.9);plate([0,0,25.1],X,Y,22,21,40)}else{for(let y of [-7,7])rail(0,y,23,6,33,4,12,2.5);for(let x of both)box(16*x,0,28,4,29,4,11)}return;
 case 'Gauge':round(0,0,4,6,8,11,8);place([0,0,18],X,-.28,()=>{cyl(O,15,8,2,Y,24,0,1);cyl([0,-4,0],14,2,11,Y,24);plate([0,-5.2,0],X,Z,22,22,37);beam([0,-5.6,0],[6,-5.6,7],1,1,15);cyl([0,-6,0],2,1,1,Y,10)});return;
 default:throw Error('No stock model '+k)
 }
}
// Families are keyed by stable recipe identifiers. Each receives a callback to
// reuse only the parts of the original casting that it needs.
const families={
 'parts-stock':'Crush Iron Tin Richiron Tinfines Liquidiron Sheet Channel Tube Spindle Gear Flywheel Casing Spring Gauze Rivets Clinker Kilngas Mineralpulp Cardstock Felt Surveyroll Resin Lightoil Coolant Seal Alumina Redsand Aluminium Steel Cassiterite Mineralfiller',
 'parts-drive':'Trestle Drum Checkvalve Liftpump Cablehoist Sumppack Copper Bronze Bearingset Coil Ribbon Contact Switchblock Escapement Fieldcage Governor Poweredwinch Insulator Pressurebed Motor Valvechest Manifold Tripplate Triprelay Compressor Tractionunit',
 'parts-precision':'Sightglass Sightpack Jacket Heatstack Coldhead Linecondenser Slewring Wafer Potting Servoboard Prism Servodrive Slewframe Trimvane Skyrudder Cloudlouvre Cloudengine Surveystamp Hoistcrate Compressorskid Gauge Testrecord'
};
const routes=Object.fromEntries(Object.entries(families).flatMap(([file,ids])=>ids.split(' ').map(id=>[id,file])));
function stock(k){
 if(require('./seams.cjs').owns(k))return require('./seams.cjs').model(k);
 if(require('./parts6.cjs').names.includes(k))return require('./parts6.cjs').model(k);
 if(require('./parts5.cjs').names.includes(k))return require('./parts5.cjs').model(k);
 if(require('./dispatch4.cjs').names.includes(k))return require('./dispatch4.cjs').model(k);
 if(require('./parts4.cjs').names.includes(k))return require('./parts4.cjs').model(k);
 const cycle=require('./parts-cycle.cjs');
 let m=M.stockFinish(()=>extract(()=>{ if(!cycle(M,k)&&!require('./parts-mills.cjs')(M,k)&&!require('./parts-carbon.cjs')(M,k)&&!require('./parts-brine.cjs')(M,k)) {
  if(!routes[k])throw Error('Missing part family '+k);
  require('./'+routes[k]+'.cjs')(k,()=>cartridge(k));
 }})),{centre,size,lo}=bounds(m);
 // CL523335 belt centres are 120 cm apart. Limit the swept diameter through
 // a bend to 108 cm, with room for the sill, walls and rollers in each port.
 const small=/^(Rivets|Gear|Spindle|Spring|Contacts?|Bearingset|Seal|Wafer|Testrecord|Surveystamp|Gauge|Sightglass|Switchblock|Triprelay|Insulator|Prism|Servoboard|Escapement)$/;
 const large=/^(Trestle|Liftpump|Cablehoist|Sumppack|Poweredwinch|Compressor|Tractionunit|Linecondenser|Slewring|Slewframe|Cloudlouvre|Cloudengine|Skyrudder|Trimvane|Hoistcrate|Compressorskid|Pressurebed|Sheet|Channel|Tube|Motor|Heatstack)$/;
 const span=large.test(k)?101:small.test(k)?68:86;
 const radius=m.v.reduce((r,p)=>Math.max(r,Math.hypot(p[0]-centre[0],p[1]-centre[1])),0);
 const f=Math.min(span/Math.max(...size),54/radius,94/size[2]);
 m.v=m.v.map(p=>mul(sub(p,[centre[0],centre[1],lo[2]]),f));
 return m
}
module.exports={stock,outcrop:require('./seams.cjs').outcrop}
