'use strict';
// All poses are process-local centimetres. Stream origins stay attached to the
// spout. The lower end tracks the actual fill, including the last falling tail.
const {X,Y,Z,O,PI,T,place,box,beam,cyl,rod,turn,sin,cos,around,face,ring,sweep,pipe}=require('./mesh.cjs');
const {stroke,hold,soft}=require('./motion.cjs');
const both=[-1,1],full=[1,1,1],hide=[O,Z,0,O];
const show=(v,on)=>[v,Z,0,on?full:O];
const sat=t=>Math.min(1,Math.max(0,t));
const arc=(x,y,z,r,a)=>[x+r*cos(a),y+r*sin(a),z];
function stone(x,y,z,R,H,colors,seed){
 // Broken, angular ore, with a broad ground-contact facet and two broken rims.
 const n=7,base=[],a=[],b=[];
 for(let j=0;j<n;j++){
  const th=j*T/n+.51*seed,r=R*(.87+.13*cos(2.1*j+seed));
  base.push(arc(x,y,z,r*.69,th));
  a.push(arc(x,y,z+H*(.35+.13*cos(3*j+seed)),r,th+.08));
  b.push(arc(x,y,z+H*(.81+.09*sin(5*j+seed)),r*.74,th+.17));
 }
 face(base,colors[0],[0,0,-1]);
 for(let j=0;j<n;j++){
  const k=(j+1)%n;
  for(const [p,q] of [[base,a],[a,b]]){
   face([p[j],p[k],q[k]],colors[j%3]);face([p[j],q[k],q[j]],colors[(j+2)%3]);
  }
  face([b[j],b[k],[x,y,z+H]],colors[(j+seed)%3]);
 }
}
function nozzle(x,y,z,r){
 turn([x,y,z],Z,[[0,0],[0,r*.78,14],[0,r,1],[5,r*1.08,4],[13,r*1.1,2],[14,r*1.34,1],[21,r*1.34,3],[22,r*1.14,1],[29,r*1.1,2],[29,0]],1,20);
 around(8,a=>cyl(arc(x,y,z+13,r*1.2,a),2.3,5,1,Z,6));
}
function runner(x,y,z,w,d){
 box(x,y,z-13,w,d,25,1,5);
 for(const s of both){
  box(x,y+s*(d/2-4),z+7,w,9,29,2,3);
  box(x,y+s*(d/2-4),z+22,w,10,4,4,1);
  for(let j=0;j<Math.floor(w/51);j++){
   const u=x-w/2+j*51+25;
   box(u,y+s*d/2,z,38,4,29,3,2);
   cyl([u,y+s*(d/2+3),z],5,6,1,Y,6);
  }
 }
 box(x,y,z,w,d-19,3,16);
}
// Tapered stream with twisting colour bands and a bright central vena.
// x and top can be functions for a moving gate. z tracks surface level.
function stream(work,name,x,y,top,bottom,r,a,b,ids,ink=14,jet=27,lag=.049){
 const at=(v,t)=>typeof v==='function'?v(t):v;
 const p=[at(x,a),y,at(top,a)],H=p[2]-at(bottom,a);
 work(name,p,()=>place(p,Z,0,()=>{
  turn(O,Z,[[-H,0],[-H,r*.76],[-.58*H,r*.83],[-.19*H,r*.93],[1,r],[1,0]],ink,14);
  for(let j=0;j<3;j++){
   const path=Array.from({length:7},(_,k)=>arc(0,0,-H*k/6,r*(.97-.25*k/6),j*T/3+.22*sin(k+j)));
   sweep(path,r*(j?.064:.125),jet,6);
  }
 }),t=>{
  const tip=sat((t-a)/lag)**2,tail=sat((t-b)/lag)**2;
  if(tip<=tail)return hide;
  const h=at(top,t),d=h-at(bottom,t)+.8;
  const w=(.96+.034*sin(t*T*17)+.024*cos(t*T*9))*hold(t,a,a+lag*.52,b+lag*.15,b+lag);
  return [[at(x,t)-p[0],0,h-p[2]-d*tail],Z,.17*sin(t*T*8),[w,w,(tip-tail)*d/H]];
 },{recipes:ids});
 // The impact crown follows the meniscus. Short, connected crests collapse
 // before shutoff. There are no free hot blocks suspended above the mould.
 const c=[p[0],y,at(bottom,a)];
 work(name+' meniscus',c,()=>place(c,Z,0,()=>{
  turn(O,Z,[[-1,0],[-1,1.5*r],[.7,1.46*r,ink],[1.5,r,jet],[5,.53*r,ink],[5,0]],ink,18);
  for(let j=0;j<4;j++){
   const path=Array.from({length:7},(_,k)=>arc(0,0,.6+3*sin(PI*k/6),r*(.7+k*.147),j*T/4+k*.097));
   sweep(path,1.4,j%2?ink:jet,5)
  }
 }),t=>{
  const v=hold(t,a+lag*.96,a+lag*1.6,b+lag,b+lag*1.66);
  return v?[[at(x,t)-c[0],0,at(bottom,t)-c[2]],Z,3*t+.19*sin(t*12*T),[v,v,v*(1+.17*sin(T*t*12))]]:hide;
 },{recipes:ids});
}
function billet(x,y,z,w,d,h,c){
 box(x,y,z+h*.5,w,d,h,c,Math.min(5,h*.15));
 if(c===14)return;
 for(let s of both){
  box(x+s*w*.352,y,z+h-.65,4,d*.78,2,c===29?18:3,.5);
  for(let i=0;i<3;i++)box(x+s*(w*.31-i*6),y-d*.45,z+h*.7,3,6,h*.43,c,.8)
 }
}
function well(x,y,z,w,d,drop){
 // Side walls only. A solid receiver used to swallow finished metal in mid air.
 for(let s of both){
  box(x,y+s*(d*.5+6),z-drop/2,w,12,drop+12,2,3);
  box(x,y+s*(d*.5+6),z+9,w,14,12,6,3);
  for(let j=0;j<4;j++)box(x+w*(j-1.5)/4,y+s*(d*.5+13),z-drop/2,11,6,drop-11,1,2);
 }
 box(x+w*.5+4,y,z-drop/2,8,d+21,drop+14,1,3);
 box(x,y,z-drop,w,d,10,0);
 box(x,y,z-drop*.63,w,d,4,0);
}
const dark=[16,0,1],iron=[17,19,29];
function hearth(work){
 const y=-293,z=257,x=150,h=35,p=[x,y,z+1.5];
 const metal=['Directiron','Richironsmelt','Leantin','Recoveredtin','Cassiteritereduction','Copper','Remelt'];
 box(156,-218,449,99,187,68,2,9);
 for(const d of both)box(156+d*43,-245,449,16,156,77,6,5);
 nozzle(156,y,393,23);
 runner(148,y,z,214,94);well(323,y,z,136,80,137);
 for(const x of [104,237])beam([x,-198,149],[x,y,z-15],38,36,2,4);
 const fill=t=>stroke(t,.147,.425),cool=t=>stroke(t,.419,.624);
 const pos=t=>[174*stroke(t,.608,.803),0,-123*stroke(t,.808,.922)];
 const base=t=>p[2]+h*fill(t);
 stream(work,'Furnace tap',156,y,393,base,12,.092,.371,metal,14,27,.055);
 work('Ingot mould fill',p,()=>billet(p[0],p[1],p[2]+.3,118,62,h-.3,14),t=>{
  const v=fill(t),s=cool(t);
  return v&&s<1?[pos(t),Z,0,[Math.min(1,.22+1.36*v),Math.min(1,.57+v),v]]:hide;
 },{recipes:metal});
 // Metal chills in a directional front from the upstream wall. The leading
 // edge stays white-hot until it reaches the downstream mould wall.
 for(const [name,c,ids] of [['Iron',4,['Directiron','Richironsmelt']],['Tin',5,['Leantin','Recoveredtin','Cassiteritereduction']],['Copper',18,['Copper']],['Steel',3,['Remelt']]]){
  work(name+' chill front',[x-60,y,p[2]],()=>{
   billet(...p,120,64,h+1,c);
   if(c===18)for(let s of both)box(x-27*s,y,p[2]+h,11,49,3,11,1);
   else for(let j=0;j<4;j++)box(x-10+j*7,y,p[2]+h+1,3,9+j%3*3,1,2);
  },t=>{
   const v=cool(t);return v&&t<.925?[pos(t),Z,0,[v,1,1]]:hide
  },{recipes:ids});
 }
 // Coke is fired solid. Individual chunks tumble from the chute, collect on
 // the hearth and travel with the pusher rather than forming a molten ingot.
 for(let j=0;j<3;j++){
  const a=.108+j*.078;
  work('Coke drop '+j,[156,y,393],()=>{
   for(const d of both)stone(156+8*d,y+12*d,392,10+j,16+(d+1),dark,j+2);
  },t=>{
   if(t<=a||t>=.925)return hide;
   const q=sat((t-a)/.111),u=stroke(t,a+.056,a+.195),m=pos(t);
   return [[m[0]+(j*33-39)*u,0,m[2]+(p[2]-393)*q*q+6*soft(t,a+.132,.021)],Y,(j+1)*T*(u-1)];
  },{recipes:['BakeCoke']});
 }
 work('Casting pusher',[78,y,z+23],()=>{
  box(78,y,z+23,24,65,42,3,4);
  cyl([-49,y,z+23],9,232,4,X,14);
  for(let j of both)cyl([68,y+22*j,z+22],6,11,1,X,6);
 },t=>[[174*hold(t,.608,.803,.832,.995),0,0]],{recipes:metal.concat('BakeCoke')});
 box(-47,y,z+23,185,63,64,2,9);
 for(let i=0;i<5;i++)box(24-i*26,y,z+23,9,68,68,3,2);
 cyl([45,y,z+23],21,12,1,X,18,11);
 // The moving table supports the entire casting until the takeoff well.
 work('Ingot delivery lift',[324,y,z],()=>{
  box(324,y,z-3,136,74,9,3,2);
  for(let s of both)rod([324+39*s,y,z-117],[324+39*s,y,z-6],9,3)
 },t=>[[0,0,-123*hold(t,.808,.922,.93,.999)]],{recipes:metal.concat('BakeCoke')});
}
function alloy(work){require('./alloy32.cjs').job(work)}
function tower(work){
 const id={recipes:['Liquidiron']};
 const skip=t=>759*hold(t,.039,.391,.544,.931,.214)+2.2*soft(t,.406,.018)-1.7*soft(t,.948,.018);
 // The skip passes the same loading and discharge apertures at each end of
 // its travel. Rows clear the two cable channels and arrive in sequence.
 for(const high of [0,1]){
  const h=high?758:0;
  box(355,-313,328+h,216,86,44,1,5);
  box(355,-329,419+h,221,84,28,2,5);
  for(let s of both){
   box(355+s*102,-326,377+h,20,87,72,6,3);
   box(355+s*96,-387,373+h,11,48,51,3,3);
  }
  box(355,-367,379+h,180,4,55,0);
  for(let j=0;j<4;j++)box(310+j*31,-373,412+h,16,15,6,4,1)
 }
 // Low loading rollers and rails share the lift cam with the bucket.
 work('Skip sliding shoes',[355,-452,351],()=>{
  for(let s of both){
   const u=355+s*131;
   box(u,-455,359,9,143,26,3,3);
   for(let j of both){
    cyl([u,-424,278+j*37],7,24,1,Y,14);
    box(355+s*118,-445,278+j*37,33,22,16,3,2)
   }
   box(355+s*96,-536,355,47,8,16,6,2)
  }
  for(let i=0;i<4;i++)cyl([355,-394-i*34,344],8,245,3,X,10)
 },t=>[[0,0,skip(t)]],id);
 // The central blade and two outer shoes travel in the three corridors
 // between the winding lines. They retract before the next loading stroke.
 work('Skip discharge comb',[355,-528,352],()=>{
  for(const [dx,w] of [[0,98],[-91,42],[91,42]]){
   box(355+dx,-528,360,w,9,16,3,2);
   box(355+dx,-532,361,w-4,4,9,6,1);
   for(let s of both)cyl([355+dx+s*(w/2-6),-535,361],2.6,4,1,Y,6);
  }
 },t=>[[0,121*hold(t,.41,.524,.533,.587,.21),skip(t)]],id);
 for(let j=0;j<3;j++){
  const y=-505+j*51,H=352;
  const lead=.39+(2-j)*.009,tail=.925+(2-j)*.008;
  work('Concentrate row '+j,[355,y,H],()=>{
   for(const [i,dx] of [-86,-31,0,32,86].entries()){
    stone(355+dx,y,H+.31*j,dx===0?16:15,25+(i*3+j*5)%12,iron,j+i);
    if(i===0||i===4)stone(355+dx,y+15,H+.31*j+.15,10,17,[29,16,17],i+j+2)
   }
  },t=>{
   const q=t>.8?1-stroke(t,tail,.998,.22):stroke(t,lead,.536,.22);
   return show([0,(-319-y)*q,skip(t)],t<.542||t>.924)
  },id);
 }
 const x=-203,y=-446;
 box(x,-357,639,109,216,59,2,10);
 for(const d of both)box(x+d*44,-383,642,24,196,67,6,6);
 nozzle(x,y,588,26);
 turn([x,y,270],Z,[[0,0],[0,67],[113,82,2],[128,89,6],[128,71,1],[51,57,0],[51,0,0]],2,24);
 for(const h of [277,368])cyl([x,y,h],h===277?74:85,15,1,Z,24,61);
 rod([x,y,298],[x,-287,298],33,3);
 for(const s of both){
  pipe([[x+66*s,y,366],[x+106*s,y,366],[x+106*s,y,254],[x+106*s,-243,254]],9,3,2.1);
  cyl([x+102*s,y,302],13,11,6,Z,12);
 }
 const h=t=>66*hold(t,.603,.852,.869,.997);
 stream(work,'Induction tap',x,y,588,t=>324+h(t),17,.546,.794,id.recipes,14,27,.058);
 work('Molten holding bath',[x,y,321],()=>{
  turn([x,y,321],Z,[[-2,0],[-2,55],[1,57,14],[3,55,14],[3,0,14]],14,28);
  for(let i=0;i<4;i++){
   const path=Array.from({length:10},(_,j)=>arc(x,y,324,30+i*6,i*1.67+j*.16));
   sweep(path,1.6,i%2?27:29,6)
  }
 },t=>[[0,0,h(t)],Z,T*t+.4*sin(T*t),[1+h(t)/315,1+h(t)/315,1]],id);
}
function caster(work){
 const recipes=['Continuousiron'],opts={recipes};
 const angle=t=>T/12*(stroke(t,.66,.942,.36)+.0037*soft(t,.949,.023)-.0013*soft(t,.976,.017));
 const z=416.25,origin=[0,0,z],station=(j,f)=>place(origin,Z,PI+j*PI/6,f);
 const x=307;
 // Project the lip of the tilted gate onto a static refractory downspout.
 // There is an air gap over the mould so the wheel can index below it.
 turn([-220,0,451],Z,[[0,0],[0,14,1],[10,22,2],[15,22,4],[15,18,1],[13,17,1],[13,0,14]],2,20);
 const tilt=t=>.31*hold(t,.051,.237,.402,.56);
 const lipX=t=>-339+124*cos(tilt(t))+7*sin(tilt(t));
 const lipZ=t=>516-124*sin(tilt(t))+7*cos(tilt(t));
 stream(work,'Tilting gate lip',lipX,0,lipZ,464,7,.112,.371,recipes,14,27,.026);
 for(let s of both){
  beam([-333,s*44,462],[-225,s*21,453],9,9,3,2);
  box(-238,15*s,459,53,6,13,1,1)
 }
 box(-241,0,462,54,28,6,14,2);
 nozzle(-259,0,450,10);
 const filled=t=>stroke(t,.185,.438);
 stream(work,'Caster pour',-259,0,450,t=>z+25*filled(t),7,.157,.41,recipes,14,27,.028);
 work('Fill under pour gate',[-243,0,z],()=>billet(-x,0,z,128,59,25,14),t=>{
  const a=angle(t),f=filled(t);
  return f?[[243*(1-cos(a)),-243*sin(a),0],Z,a,[Math.min(1,.28+f*1.3),Math.min(1,.52+f),f]]:hide;
 },opts);
 // The mould fills out to a fine neck. At the fifth position the finger jaws
 // pinch this runner flush with the bed. It never reaches the output rollers.
 function sprue(c){
  box(387,0,5,35,8,10,c,1);
  cyl([413,0,9],10,18,c,Z,14,0,1)
 }
 work('Sprue fills last',origin,()=>station(0,()=>sprue(14)),t=>{
  const v=stroke(t,.362,.44);return v?[O,Z,angle(t),[1,1,v]]:hide;
 },opts);
 for(let j=1;j<=5;j++){
  const c=[0,14,29,29,4,4][j];
  work('Cooling station '+j,origin,()=>station(j,()=>{
   billet(x,0,.25,128,59,24.75,c);
   if(j<4)sprue(c);
  }),t=>[O,Z,angle(t)],opts);
  if(j===1||j===3){
   const theta=PI+j*PI/6,r=x-64,B=[r*cos(theta),r*sin(theta),z];
   work('Solidification front '+j,B,()=>place(B,Z,0,()=>billet(64,0,0,128.5,59.5,25.5,j===1?29:4)),t=>{
    const f=stroke(t,.059,.636),a=angle(t);
    return f?[[r*cos(theta+a)-B[0],r*sin(theta+a)-B[1],0],Z,theta+a,[f,1,1]]:hide;
   },opts);
  }
 }
 work('Sprue pinch',origin,()=>station(4,()=>sprue(4)),t=>{
  const h=1-stroke(t,.38,.454);return h?[O,Z,0,[1,1,h]]:hide;
 },opts);
 const take=t=>368*stroke(t,.09,.507,.26);
 const lift=t=>6*hold(t,.05,.091,.481,.515)-109*stroke(t,.515,.635);
 work('Ingot takeoff',[x,0,z],()=>billet(x,0,z,128,59,25,4),t=>show([take(t),0,lift(t)],t<.651),opts);
 // Extend an extraction shoe from the hub during dwell. Retraction under
 // the table rim completes before the next index starts.
 const ext=t=>take(t)-368*stroke(t,.51,.658,.235),raise=t=>6*hold(t,.05,.091,.481,.515);
 work('Takeoff ram',[104,0,z+21],()=>{
  cyl([161.5,0,z+21],7,115,4,X,12);
 },t=>[[0,0,raise(t)],Z,0,[1+ext(t)/115,1,1]],opts);
 work('Takeoff slide',[231,0,z],()=>{
  box(231,0,z+17,24,65,33,3,3);
  for(let s of both)cyl([222,s*23,z+16],5,13,1,X,6);
 },t=>[[ext(t),0,raise(t)]],opts);
 for(const d of both){
  box(609,d*82,371,228,46,101,2,6);
  box(625,d*82,420,259,43,19,6,4);
 }
 for(let i=0;i<3;i++)cyl([495+i*46,0,405],17,116,3,Y,16);
 well(675,0,z-1,135,101,121);
 work('Takeoff lift',[675,0,z],()=>{
  box(675,0,z-4,132,99,8,3,1);
  for(const d of both)rod([675+d*36,0,z-111],[675+d*36,0,z-7.5],11,4)
 },t=>[[0,0,-109*hold(t,.515,.635,.72,.96)]],opts);
}
function kiln(work){
 // A refractory-lined dogleg clears the existing mesh guard on the burner.
 // The chute then descends at one angle all the way to the return hood.
 const x=1065,y=-278,z=498,dy=32,dz=23,tilt=Math.atan(dz/dy);
 box(989,-108,557,226,213,135,2,10);
 for(let d of both){
  box(x+53*d,-237,559,20,126,151,1,4);
  box(x+54*d,-291,561,22,21,152,6,3);
  box(x+58*d,-294,648,13,17,91,3,2)
  box(x+50*d,-24,450,25,120,221,2,5);
  beam([x+56*d,-278,475],[x+56*d,-484,327],18,25,2,3);
  box(x+56*d,-454,245,20,51,187,1,5);
 }
 box(x,-255,618,114,95,36,2,5);
 box(x,-255,486,113,96,23,2,3);
 box(x,-213,550,87,16,103,0);
 box(x,-222,550,76,3,92,14);
 for(let i=0;i<7;i++){
  const v=y-i*dy,h=z-i*dz-14;
  cyl([x,v,h],11,105,3,X,12);
  for(let d of both)cyl([x+d*65,v,h],6,9,1,X,6);
 }
 // Hood conceals the end of the return chute. The product remains on the
 // moving grate until its centre is well inside the receiver.
 box(x,-562,309,151,39,168,2,6);
 box(x,-511,440,157,139,22,1,4);
 for(let d of both)box(x+69*d,-511,322,20,138,229,2,4);
 for(let i=-2;i<=2;i++)box(x+i*24,-510,454,11,119,6,6,1);
 box(x,-506,219,156,157,71,2,9);
 box(x,-506,253,124,134,10,0);
 // The ceramic grate contacts the roller crowns. Its cleats step one
 // pitch per cycle. The inlet hearth and outlet hood cover the end seams.
 place([x,y,z],X,tilt,()=>box(0,-119,-2.2,84,371,4.4,16,1));
 const families=[
  [['Clinker','CokeClinker','ClayForm','SolventKiln','CarbonatedConcrete','LimeBurn','BleachScrub'],()=>{
   stone(0,0,0,19,30,[29,17,19],3);
   for(let s of both)stone(24*s,8*s,0,11,21,[19,29,14],4+s);
  }],
  [['MachineOil','BrakeFuel','TarRecovery','SteamCarbon','SteamStrip'],()=>{
   for(let i=0;i<11;i++)stone((i%4-1.5)*16+3*sin(i),Math.floor(i/4)*14-14,0,9,14+7*cos(i),[16,1,0],i);
   stone(-8,2,10,15,17,[0,16,1],5);
  }],
  [['LiningBrick','BauxiteBrick','Pressurebed','GraphiteLining'],()=>{
   box(0,0,9,68,37,18,19,3);
   for(let j=-2;j<=2;j++)box(12*j,0,18,6,29,2,17,1);
  }],
  [['Insulator','Permeable','Sintered'],()=>{
   for(let d of both){
    turn([17*d,0,0],Z,[[0,0],[0,13],[4,15,5],[6,10,5],[11,10,5],[14,15,5],[16,10,5],[20,10,5],[23,15,5],[25,7,5],[29,7,11],[29,0,3]],5,12)
   }
  }],
  [['Sightglass','Aircooledglass','GlassCast'],()=>{
   for(let d of both)turn([d*19,0,0],Z,[[0,0],[0,15],[3,17,20],[8,17,31],[11,14,31],[12,8,12],[12,0,31]],31,18)
  }],
  [['Graphitise'],()=>{
   for(let j=-1;j<=1;j++){
    cyl([0,j*13,6],6,72,16,X,14,0,1);
    for(const d of both)cyl([d*33,j*13,6],6.6,5,3,X,12)
   }
  }],
  [['CalcinedAluminum'],()=>{
   for(let i=0;i<6;i++)stone((i%3-1)*21,(i%2?10:-10),0,11,12+i,[3,4,30],i);
  }]
 ];
 const solids=families.flatMap(a=>a[0]);
 work('Kiln discharge gate',[x,-271,551],()=>{
  box(x,-271,551,95,12,112,2,5);
  for(let i=-2;i<=2;i++)box(x+19*i,-279,550,11,6,86,4,2);
 },t=>[[0,0,99*hold(t,.069,.189,.709,.85)]],{recipes:solids});
 work('Cooler grate',[x,y,z],()=>{
  place([x,y,z],X,tilt,()=>{
   for(let i=0;i<9;i++)box(0,24-i*38,1,81,6,2,3,.7)
  });
 },t=>[[0,-38*t*cos(tilt),-38*t*sin(tilt)]],{recipes:solids});
 for(const [j,[recipes,make]] of families.entries()){
  for(let i=0;i<2;i++){
   const a=.184+.272*i;
   work('Kiln discharge '+j+'/'+i,[x,y,z],()=>place([x,y,z],X,tilt,make),t=>{
    const u=sat((t-a)/.381),v=(u*.77+.23*u*u)*300-46;
    if(!u||u>=1)return hide;
    const drop=17*stroke(v,235,254);
    return [[0,-v,1.7-v*dz/dy-drop+1.1*Math.abs(sin(v*PI/dy))],X,.024*sin(v*PI/16)];
   },{recipes});
  }
 }
 // Vapour-only recipes leave the dry gate closed. The condenser valve
 // and liquid sight glass above the sump respond to the selected route.
 const oil=['TarRecovery','BrakeFuel','MachineOil','BleachScrub','Mistcollection'];
 const gas=['Gastopup','Clinker','CokeClinker','CalcinedAluminum','GlassCast','Graphitise','LiningBrick','BauxiteBrick','GraphiteLining','SteamCarbon','SteamStrip','LimeBurn','SolventKiln'];
 const u=961,v=-414;
 pipe([[u,-173,617],[u,v,617],[u,v,534]],13,3,2.4);
 nozzle(u,v,507,14);
 turn([u,v,364],Z,[[0,0],[0,28],[43,32,3],[48,36,6],[48,25,2],[26,20,1],[26,0,0]],2,16);
 pipe([[u,v,374],[u,v,307],[u,-200,307],[879,-200,307]],12,2,2);
 for(const d of both)rod([u+d*24,v,408],[u+d*24,v,532],4,4);
 cyl([u,v,533],36,14,1,Z,16);
 for(const [ids,ink,c] of [[oil.slice(0,3),18,11],[oil.slice(3),21,31]]){
  stream(work,'Condenser return '+ink,u,v,507,392,8,.202,.705,ids,ink,c);
 }
 work('Exhaust valve',[u,-342,615],()=>{
  cyl([u,-342,631],32,8,6,Z,18,26);
  for(let i=0;i<3;i++)box(u,-342,631,56,5,7,4,1,i*PI/3);
  cyl([u+26,-342,641],6,20,1,Z,10)
 },t=>[O,Z,2.25*hold(t,.04,.182,.803,.966)],{recipes:gas});
}
module.exports=({b,work})=>({Hearth:hearth,Alloypot:alloy,Melttower:tower,Castingwheel:caster,Kiln:kiln}[b.id]?.(work));
