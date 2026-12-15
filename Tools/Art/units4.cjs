'use strict';
// Vessel centre lines, bearings and calibration strokes are in centimetres.
// The shared plinth is 204 cm above grade. Top of the grating is at local 191.
const M=require('./mesh.cjs'),{T,PI,X,Y,Z,O,cos,sin,mul,add,around,place,box,plate,beam,cyl,turn,rod,pipe,ring,frame,xy}=M;
const {stroke,hold,soft}=require('./motion.cjs'),sides=[-1,1],{serviceDoor}=require('./hardware.cjs');
const dim=(x,y,z,r,l,c=3,h=0)=>cyl([x,y,z],r,l,c,Z,24,h,Math.min(4,l/6));
function flange(p,n,r=43,count=8){
 const [x,y]=frame(n);
 cyl(p,r,14,2,n,24,r*.44,2);
 for(let v of sides)cyl(add(p,mul(n,v*6.6)),r-3,4,4,n,24,r*.46,1);
 around(count,t=>{
  const a=add(p,add(mul(x,.79*r*cos(t)),mul(y,.79*r*sin(t))));
  for(let v of sides)cyl(add(a,mul(n,9*v)),Math.min(8,r*.085),6,1,n,6)
 })
}
function line(path,r=15,c=3){
 pipe(path,r,c,2.6,12);
 for(let [p,q] of [[path[0],path[1]],[path.at(-1),path.at(-2)]]){
  const dir=M.unit(M.sub(q,p)),d=M.len(M.sub(q,p));
  if(d<r*2.1)continue;
  cyl(add(p,mul(dir,r*.64)),r*1.27,r*1.6,1,dir,16);
  if(r>=12)flange(add(p,mul(dir,r*1.38)),dir,r*1.85,6);
  else cyl(add(p,mul(dir,r*1.6)),r*1.32,r*.8,7,dir,8)
 }
}
function cartridge(x,y,z,r,h,c=6){
 turn([x,y,z],Z,[[0,0],[0,r*.68],[h*.064,r*.91,3],[h*.12,r],[h*.857,r,c],[h*.934,r*.90,4],[h*.985,r*.52,3],[h,r*.49],[h,0]],c,32);
 for(const i of [.14,.82]){dim(x,y,z+h*i,r+6,15,1,r-3);dim(x,y,z+h*i+6,r+8,5,3,r-4)}
 dim(x,y,z+h,r*.38,11,1);
 around(8,t=>dim(x+r*.305*cos(t),y+r*.305*sin(t),z+h+7,4,5,4))
}
function motor(x,y,z,R,h){
 dim(x,y,z+h*.45,R,h*.9,2);
 for(let j=0;j<5;j++)dim(x,y,z+h*(.12+j*.112),R+6,5,j===3?7:1,R-1);
 dim(x,y,z+h*.775,R+3,h*.29,6);dim(x,y,z+h*.98,R-4,h*.16,3);
 dim(x,y,z+h*1.07,R*.67,4,0);
 around(6,t=>place([x,y,z+h*1.07],Z,t,()=>box(R*.39,0,2,R*.57,R*.12,4,4,1)));
 box(x+R,y,z+h*.5,R*.5,R*.84,h*.42,1,5)
}
function carrier(x,y,h){
 box(x,y,191+h*.5,76,74,h,1,7);
 for(let j of [0,h-15]){
  box(x,y,199+j,115,116,16,2,4);
  for(let a of sides)for(let b of sides)cyl([x+45*a,y+45*b,208+j],6,7,4,Z,6)
 }
 box(x,y-38,191+h*.5,35,5,h*.69,6,1)
}
module.exports=function units({b,work}){
 const part=(name,p,draw,fn)=>work(name,p,draw,fn,{hardware:true});
 function actuator(name,x,y,z,t0,t1,travel=35){
  const p=[x,y,z];
  dim(x,y,z,32,55,2);flange([x,y,z+19],Z,39);
  for(const s of sides)dim(x+30*s,y,z+58,5,76,4);
  dim(x,y,z+95,38,15,6);
  part(name,p,()=>{
   dim(x,y,z+65,12,108,4);dim(x,y,z+51,22,10,7);
   ring([x,y,z+118],Z,32,5,6,26);
   for(let i of [0,PI/2])box(x,y,z+118,62,6,6,2,2,i)
  },t=>{const q=hold(t,t0,t0+.078,t1,t1+.084);return [[0,0,travel*q],Z,q*PI*.65]})
 }
 function sender(name,x,y,z,r,angle=0){
  const p=[x,y,z];cyl(p,r,34,1,Y,32,0,4);cyl([x,y-19,z],r+3,10,4,Y,32,r-3,1);
  plate([x,y-20,z],X,Z,1.88*r,1.88*r,37);
  part(name,[x,y-23,z],()=>{
   box(x,y-24,z+r*.3,r*.075,3,r*.86,6,1);
   cyl([x,y-27,z],r*.176,9,1,Y,10)
  },t=>[O,Y,-.97+angle+1.38*hold(t,.025,.31,.65,.975)+.025*sin(8*T*t)])
 }
 function tank(){
  const x=-73;
  cartridge(x,16,190,333,451,5);
  for(let a of [0,1,2,3,4,5,6,7,8])place([x,16,0],Z,(a+.5)*T/9,()=>{
   box(328,0,403,16,22,294,2,4);
   for(let z of [277,533])box(340,0,z,12,42,40,6,3)
  });
  dim(x,16,650,130,19,2);dim(x,16,666,93,16,3);
  flange([x,16,656],Z,124,16);
  motor(x,16,675,55,82);
  line([[-520,-135,163],[-520,-135,494],[-365,-135,494]],26);
  for(let s of sides){
   line([[224,s*143,338+s*62],[490,s*143,338+s*62],[490,s*143,160]],23);
   actuator(s>0?'Water draw':'Oil draw',456,s*143,357+s*62,s>0?.59:.31,s>0?.86:.63,22)
  }
  // Level window in a recessed channel, with a moving float between the two phases.
  box(x,-325,419,101,32,260,1,7);box(x,-344,419,62,16,240,0,5);
  for(let i=0;i<10;i++)box(x-41,-346,314+i*23,i%3?10:19,7,3,4);
  for(const s of sides)dim(x+35*s,-352,417,4.3,248,4);
  work('Water interface',[x,-349,304],()=>box(x,-350,357,47,8,106,13,3),
   t=>[O,Z,0,[1,1,.7+.95*hold(t,.01,.47,.61,.935)]]);
  part('Float',[x,-358,304],()=>box(x,-358,304,69,13,13,7,2),t=>[[0,0,106*(.7+.95*hold(t,.01,.47,.61,.935))]]);
  sender('Head gauge',x+166,-309,431,53);
  line([[x+165,-304,390],[x+165,-302,271],[x+283,-302,271],[x+283,-114,271]],7.5,1);
  line([[x+53,17,717],[x+204,17,717],[x+204,17,602]],9,1)
 }
 function sight(name,x,y,z,t0,t1){
  box(x,y,z,61,32,186,1,7);box(x,y-16,z,44,10,160,0,3);
  for(let a of sides){
   dim(x+26*a,y-22,z,4,165,4);
   box(x,y-7,z+83*a,64,43,14,3,2)
  }
  for(let j=0;j<8;j++)box(x+21,y-24,z-63+j*18,j%2?7:14,5,3,4);
  work(name,[x,y-21,z-73],()=>box(x,y-23,z,30,6,146,13,2),t=>[O,Z,0,[1,1,.14+.84*hold(t,t0,t0+.21,t1,t1+.185)]])
 }
 function heater(){
  for(let d of sides){
   const y=d*222;
   for(let x of [-452,452])carrier(x,y,224);
   cyl([0,y,470],146,1152,2,X,40,0,13);
   for(let j=-5;j<=5;j++){
    cyl([j*99,y,470],153,87,j%3===0?5:6,X,36,140,5);
    cyl([j*99-40,y,470],157,9,3,X,36,142,1)
   }
   for(let s of sides){
    flange([s*566,y,470],X,167,18);cyl([s*591,y,470],143,37,1,X,32,0,6);
    for(let j=-2;j<3;j++)cyl([s*611,y+72*cos(j*1.26),470+72*sin(j*1.26)],19,29,4,X,12)
   }
   line([[-783,y,165],[-783,y,470],[-594,y,470]],28);
   line([[598,y,470],[755,y,470],[755,0,470],...(y>0?[[755,0,163]]:[])],26);
   line([[-484,y+158,420],[-484,y+158,707],[484,y+158,707],[484,y+158,422]],12);
   for(let j=0;j<6;j++){
    const x=-389+j*156,top=630;
    box(x,y,top-6,134,53,30,1,8);
    part('Jacket '+d+'/'+j,[x,y,top+10],()=>box(x,y,top+8,117,26,12,14,3),t=>{
     const on=hold(t,.025+j*.071,.125+j*.071,.486+j*.071,.634+j*.071);
     return [[0,0,-11+13*on],Z,0,[1,1,1],1.45*on]
    })
   }
  }
  for(let x of [-535,535]){
   box(x,0,679,31,812,41,1,4);
   for(let s of sides)box(x,385*s,436,35,35,484,2,3);
   box(x,0,716,52,180,40,2,4);plate([x,0,737],X,Y,35,146,24)
  }
  for(const s of sides){
   const x=s*248;
   sight('Header glass '+s,x,-386,457,s<0?.017:.30,s<0?.47:.78);
   for(const d of sides)line([[x,-366,457+d*79],[x,-312,457+d*79]],8)
  }
  for(let s of sides){sender('Outlet pressure '+s,s*535,-412,571,49);line([[s*535,-401,536],[s*535,-401,302],[s*294,-401,302],[s*294,-220,302]],8,1)}
 }
 function tower(){
  const x=-231,y=50;
  cartridge(x,y,190,244,1480,5);
  for(let i=0;i<7;i++){
   let z=391+i*161;
   dim(x,y,z,255,30,2,235);dim(x,y,z+13,259,11,4,240);
   if(i%2===0)dim(x,y,z+67,248,83,6,235);
   box(x,y-250,z+63,99,41,71,1,9);
   for(const d of sides)cyl([x+d*40,y-273,z+62],5,7,4,Y,6);
   work('Tray pressure '+i,[x,y-271,z+62],()=>box(x,y-272,z+63,60,14,33,13,6),t=>{
    const q=hold(t,.012+i*.063,.123+i*.063,.419+i*.062,.582+i*.062);
    return [[0,-12*q,0],Z,0,[1,1,1],.7*q]
   })
  }
  for(const d of sides){
   const z=d<0?773:1427;
   dim(x,y,z,312,22,1,226);dim(x,y,z+9,302,11,3,246);
   for(let i=0;i<20;i++)cyl([x+291*cos(i*T/20),y+291*sin(i*T/20),z+57],4,100,7,Z,8);
   for(let h of [51,102])ring([x,y,z+h],Z,291,5,7,48)
  }
  line([[-801,0,162],[-801,0,750],[x-196,0,750]],34);
  line([[x,y,1660],[x,y,1818],[361,y,1818],[361,y,1177]],28);
  cartridge(361,50,600,154,601,6);
  for(let s of sides){carrier(361,50+s*192,895);box(361,50+s*159,762,148,105,44,2,8)}
  line([[361,52,601],[361,52,440],[674,52,440],[674,-137,440],[795,-137,440],[795,-137,160]],25);
  line([[-100,137,312],[796,137,312],[796,137,160]],22);
  line([[361,-62,877],[361,-348,877],[x,-348,877],[x,-173,877]],17,4);
  for(let i of sides){actuator('Reflux valve '+i,674,i*137,i>0?326:454,i>0?.55:.33,i>0?.863:.663,24)}
  sender('Overhead',351,-386,865,67);
  for(let i=0;i<3;i++)line([[x-195,271,466+i*42],[x-243,315,466+i*42],[x-243,315,1482+i*42],[x-140,190,1482+i*42]],12,2);
 }
 function reactor(){
  cartridge(-14,30,193,319,482,6);
  dim(-14,30,667,210,33,1);flange([-14,30,692],Z,190,16);
  for(let s of sides){
   line([[-483,s*322,170],[-483,s*322,733],[-204,s*322,733],[-204,s*162,733],[-204,s*162,591]],18);
   line([[477,s*150,171],[477,s*150,440],[206,s*150,440]],21);
   actuator('Feed '+s,-404,s*322,747,s===1?.04:.19,s===1?.27:.42,24);
   for(let z of [303,377,451,525])box(s*312,25,z,42,156,23,1,5)
  }
  for(let z of [300,372,444,516])ring([-14,30,z],Z,324,12,4,48);
  motor(-14,30,763,108,203);
  for(let s of sides)box(s*135-14,30,783,37,68,199,1,7);
  box(-14,30,873,328,136,40,2,6);
  part('Coupling',[-14,30,720],()=>{
   dim(-14,30,721,65,101,3);
   for(let j of sides){dim(-14,30,724+j*22,91,18,1);around(8,a=>box(-14+90*cos(a),30+90*sin(a),724+j*22,9,17,18,7,2,a))}
  },t=>[O,Z,T*2*stroke(t,.11,.914)]);
  line([[-14,30,890],[181,30,890],[181,30,679],[304,30,679],[304,30,516]],9,1);
  sight('Reagent charge',167,-287,414,.071,.745);
  for(const s of sides)line([[167,-270,414+s*80],[167,-156,414+s*80]],10);
  sender('Pressure',13,-324,472,70);
  line([[10,-318,427],[10,-345,269],[109,-345,269],[109,-175,269]],8);
  for(const s of sides)box(s*381,0,286,92,263,187,2,9)
 }
 function filling(){
  box(0,0,253,1033,401,117,1,16);
  for(let s of sides){
   box(0,s*161,317,1017,53,41,2,7);
   box(0,s*157,348,971,18,18,7,4);
   for(let j=-3;j<=3;j++)cyl([j*143,s*188,320],8,6,4,Y,6);
   carrier(s*313,252,367);
  }
  for(let i=-6;i<=6;i++){
   cyl([i*74,0,301],32,274,3,Y,20,0,3);
  }
  box(0,243,563,787,115,86,6,10);box(0,115,571,245,417,82,2,12);
  cartridge(0,0,600,116,233,5);
  line([[-475,245,152],[-475,245,792],[-83,245,792],[-83,22,792]],19);
  line([[475,245,156],[475,245,792],[77,245,792],[77,23,792]],20);
  for(let s of sides){
   dim(s*87,0,513,16,182,4);dim(s*87,0,438,22,19,1);
   line([[s*82,-55,560],[s*193,-55,560],[s*193,220,560]],6,1)
  }
  const reach=t=>hold(t,.234,.358,.633,.746);
  part('Metering head',[0,0,519],()=>{
   dim(0,0,537,37,109,4);dim(0,0,494,48,22,6);dim(0,0,480,21,25,1)
  },t=>[[0,0,-35.375*reach(t)]]);
  for(let s of sides){
   box(5,s*215,377,137,87,65,2,8);
   part('Chuck '+s,[0,155*s,376],()=>{
    box(0,155*s,376,118,41,89,6,6);box(0,136*s,376,98,24,65,1,5);cyl([0,s*231,376],19,141,3,Y,18)
   // The forward pad stops against the raised label, the rear against
   // bare metal. Leave 1.25 mm between faces for the rubber seal.
   },t=>[[0,-s*(s<0?66.875:69.375)*hold(t,.173,.256,.709,.781),0]])
  }
  const travel=t=>-498+498*(stroke(t,0,.198)+stroke(t,.765,1));
  const visible=t=>.001+.999*hold(t,0,.036,.963,1);
  work('Container',[0,0,335],()=>{
   box(0,0,378,118,109,88,5,12);box(0,0,345,121,112,17,1,4);
   dim(0,0,425,29,14,2,16);
   box(0,-55,384,67,3,43,1,2);plate([0,-57,383],X,Z,53,28,38)
  },t=>[[travel(t),0,0],Z,0,[visible(t),visible(t),visible(t)]]);
  sender('Delivery gauge',0,-120,689,52);
 }
 function oilmill(){
  box(0,0,275,1676,835,164,2,17);
  for(let s of sides){
   box(0,264*s,362,1550,71,47,1,7);box(0,264*s,394,1540,34,25,3,4);
   for(let i=-7;i<=7;i++)cyl([i*100,s*264,409],7,8,1,Z,6);
   carrier(s*671,382,486);box(s*671,0,734,111,893,87,6,11);
   box(0,412*s,716,1401,97,105,2,10);
   line([[s*820,250,155],[s*820,250,563],[s*820,-160,563],[s*820,-160,363]],21);
   line([[s*670,-350,785],[s*670,-350,889],[s*374,-350,889],[s*374,-350,725]],11,4);
  }
  const x=t=>-369+738*hold(t,.18,.644,.776,.966,.19);
  const cut=t=>hold(t,.055,.166,.673,.766);
  part('Saddle',[0,0,737],()=>{
   box(0,0,742,322,927,55,6,9);
   for(let s of sides){box(0,s*419,734,370,134,105,1,9);box(0,s*419,800,292,97,25,3,4)}
   box(0,0,697,285,313,91,1,10)
  },t=>[[x(t),0,0]]);
  part('Quill',[0,0,662],()=>{
   motor(0,0,760,84,155);dim(0,0,694,98,210,2);dim(0,0,595,109,41,6);
   for(let s of sides)line([[0,s*72,631],[0,s*143,631],[0,s*143,553],[0,s*87,531]],8,4)
  },t=>[[x(t),0,-55.5*cut(t)]]);
  part('Face cutter',[0,0,535],()=>{
   dim(0,0,558,47,80,3);dim(0,0,513,73,29,1);
   around(12,a=>box(63*cos(a),63*sin(a),495,19,14,17,4,3,a))
  },t=>[[x(t),0,-55.5*cut(t)],Z,4*T*stroke(t,.013,.82)]);
  for(let s of sides)part('Cutting oil '+s,[0,87*s,531],()=>rod([0,87*s,531],[0,49*s,489],4,13,10),t=>[[x(t),0,-55.5*cut(t)],Z,0,[1,1,.001+.999*hold(t,.136,.188,.651,.695)]]);
  box(0,0,365,1522,358,30,1,4);
  for(let s of sides)box(0,140*s,389,1467,34,32,4,3);
  const feed=t=>-756+756*(stroke(t,0,.111)+stroke(t,.807,1));
  work('Strip',[0,0,382],()=>{box(0,0,406,861,185,50,3,4);for(const s of sides)box(0,s*87,431,860,12,9,4,2)},t=>{
   const a=.001+.999*hold(t,0,.074,.87,1);
   return [[feed(t),0,0],Z,0,[a,1,1]]
  });
  for(let s of sides)part('Vise '+s,[0,169*s,419],()=>{
   box(0,s*169,419,795,58,55,1,8);box(0,s*141,420,725,11,31,6,1)
  },t=>[[0,-s*43*hold(t,.087,.157,.717,.805),0]]);
  serviceDoor(-506,-434,276,485,120,43)
 }
 return ({Settler:tank,Preheater:heater,Fractionator:tower,Reactor:reactor,Filler:filling,OilMill:oilmill})[b.id]()
};
Object.assign(module.exports,{line,flange,cartridge,motor,dim,carrier});
