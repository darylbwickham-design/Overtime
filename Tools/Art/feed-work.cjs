'use strict';
// Stock follows the actual rolls, sieve eccentric and vise, in process-local cm.
const {PI,T,X,Y,Z,O,cos,sin,around,box,cyl,plate,face,xy,add}=require('./mesh.cjs');
const {stroke,hold,strip}=require('./motion.cjs');
const sides=[-1,1],wrap=q=>q-Math.floor(q);
const gate=(q,visible)=>[q[0],q[1]||Z,q[2]||0,visible?[1,1,1]:O];
const rock=(x,y,z,r,h,hues,seed)=>{
 const low=[],high=[];
 around(6,(a,j)=>{
  const u=a+seed*.94,v=r*(.84+.13*sin(14*j+seed));
  low.push(add([x,y,z],xy(u,v)));high.push(add([x+r*.1,y-r*.07,z+h*(.6+.18*cos(seed+j*7))],xy(u+.11,v*.76)));
 });
 face(low,16,[0,0,-1]);
 for(let i=0;i<6;i++){
  const j=(i+1)%6;
  face([low[i],low[j],high[j]],hues[0]);
  face([low[i],high[j],high[i]],hues[(i+seed)%3]);
  face([high[i],high[j],[x-r*.1,y,z+h]],hues[(i+1+seed)%3]);
 }
};
const iron=[17,29,19],tin=[16,30,4];
function breaker(work){
 // Keep bars over the idler, leaving a clear bite between two rails. The charge
 // comes from the inclined elevator, directly under its armoured transfer lid.
 for(let j=0;j<3;j++)box(133+j*72,0,605,14,403,13,3,3);
 for(const s of sides)box(7,s*151,598,205,12,22,2,3);
 box(-202,0,503,207,309,10,3,3);
 for(let i=0;i<2;i++){
  const y=i?64:-64;
  const at=t=>wrap(t+(i?.50:0));
  work('Banded lump '+i,[0,y,0],()=>{
   rock(0,y,1,49,77,iron,4+i);
   rock(-26,y+19,30,17,26,tin,3+i);
   rock(23,y-19,29,18,29,iron,5+i);
  },t=>{
   let q=at(t);
   const p=stroke(q,0,.36,.2),u=stroke(q,.225,.37);
   return gate([[-286+283*p,0,508-66*u],Y,.49*u],q>.018&&q<.37);
  });
  for(const sign of sides)work('Crushed fraction '+i+'/'+sign,[0,y,0],()=>{
   for(let j=0;j<10;j++){
    const a=2.4*j,v=13+6*(j%4);
    rock(cos(a)*v,y+sin(a)*v,j%3*10,9+j%6,12+j%5,j%4?iron:tin,j+4);
   }
  },t=>{
   const q=at(t),p=Math.max(0,Math.min(1,(q-.37)/.215));
   // Fragments kick out of the bite, then are drawn into the throat.
   return gate([[sign*(16+35*sin(PI*p)),sign*29*p,461+140*p-424*p*p],Y,sign*3.2*p],q>=.37&&q<.585);
  });
 }
}
function separator(work){
 // Feed and takeoff hoods conceal the transitions to internal belts.
 for(const s of sides){
  box(s*607,0,571,224,732,34,2,6);
  box(s*687,0,425,63,715,272,1,8);
  for(const edge of sides)box(s*606,edge*353,408,211,21,288,2,5);
  box(s*577,0,590,125,708,10,6,3);
  for(const d of sides)box(s*590,d*175,413,151,298,29,1,4);
 }
 // The same vibration phase drives the top sieve. Five dense parcels and
 // one pale fraction split laterally as they pass the middle of the deck.
 for(let i=0;i<6;i++){
  const fine=i===5;
  const ore=['Gravitysplit','GauzeSieve'],carbon=['ScreenCoal','BreakCarbon'];
  for(const type of ['ore','coal']){const coal=type==='coal';
  work((coal?fine?'Coal fines ':'Sized coal ':fine?'Pale fraction ':'Ore concentrate ')+i,O,()=>{
   for(let j=0;j<24;j++){
    const a=j*2.4,v=11*Math.sqrt(j),r=9+(j%4)*2;
    rock(cos(a)*v*1.18,sin(a)*v*1.5,j%3*6,r,8+r+(j%6)*2,coal?(fine?[16,1,2]:[1,0,16]):fine?tin:iron,5+i+j);
   }
  },t=>{
   const z=4*t*T+.055*sin(2*t*T)+PI,q=wrap(t+i/6);
   const travel=1130*q-565,delta=19*sin(z)+1.45*sin(2*z-.4);
   const lane=fine?1:-1,spread=stroke(q,.21,.74);
   const y=(i%2?87:-87)*(1-spread)+lane*(148+i*15)*spread;
   const h=472+4.2*cos(z)+.62*sin(2*z)+Math.abs(sin(z+.19*i))*9;
   return gate([[travel+delta,y,h],Z,.14*sin(z+.47*i)],q>.012&&q<.988);
  },{recipes:coal?carbon:ore});
  }
 }
 require('./stamping.cjs')(work)
}
function mill(work){
 // A descending crop shear parts the leading blank at the end of the
 // forward stroke. Only the remaining strip reverses with the rolls.
 for(const d of sides){
  box(366,d*135,363,41,30,156,2,4);
  cyl([365,d*116,408],12,109,4,Z,12);
  box(686,d*138,319,169,32,121,2,5);
 }
 box(367,0,445,74,318,50,2,5);box(366,0,473,80,319,14,6,2);
 box(690,0,376,171,316,27,2,6);box(690,0,392,156,306,12,6,3);
 for(const d of sides){
  box(690,d*140,400,133,9,4,4,1);
  for(const n of [635,745])cyl([n,d*140,402],5.4,3,1,Z,6)
 }
 plate([649,0,398.2],X,Y,50,127,43);plate([709,0,398.2],X,Y,43,125,42);
 for (const s of sides)box(689,s*59,399,5,13,1.5,4);
 box(677,0,298,179,266,22,1,4);
 box(766,0,347,18,276,78,1,4);
 work('Crop shear',[363,0,357],()=>{
  box(363,0,376,20,213,61,1,4);box(363,0,339,8,205,16,4,1);
  box(363,0,373,26,209,19,7,2);
 },t=>[[0,0,32-56*hold(t,.428,.478,.497,.554)]]);
 // The leading blank dwells in the brake after the pinch rolls clear it.
 // The first roll touches the strip and the parted blank. The last one
 // carries formed stock under the delivery hood after the press retracts.
 const entry=t=>t<.45?156+strip(t):363+78*stroke(t,.513,.603,.29);
 const exit=t=>162*stroke(t,.798,.94,.31);
 const stock=t=>[[entry(t)+exit(t)+73,0,311]];
 for(const d of sides){
  box(509,d*144,208,317,38,72,2,5);
  box(509,d*143,249,318,28,10,3,2);
  box(320,d*111,310,65,13,62,1,3);
  box(539,d*121,192,260,13,19,6,3);
  for(let r of [407,616]){box(r,141*d,281,44,28,72,2,4);cyl([r,157*d,288.5],12,9,4,Y,8)}
 }
 box(509,0,183,312,286,28,1,5);
 box(319,0,333,62,234,13,2,4);
 box(319,0,341,54,209,6,6,2);
 for(let k=-3;k<=3;k++)box(319,26*k,344.5,39,11,1,1);
 box(363,0,284,35,232,45,2,4);box(363,0,307,22,211,3,4);
 for(const x of [407,616]){
  work('Delivery pinch '+x,[x,0,288.5],()=>{
   cyl([x,0,288.5],20,206,3,Y,32,0,1);
   cyl([x,0,288.5],9,288,2,Y,16);
   for(const d of sides)cyl([x,d*109,288.5],21,9,6,Y,20,0,1);
  },t=>[O,Y,x===407?(entry(t)-156)/20+((6*PI)-(285/20))*stroke(t,.76,.995):exit(t)/20+(4*PI-162/20)*stroke(t,.05,.426)],{hardware:true});
 }
 // Remote upper track carries exchangeable tools over the rear rail.
 const {beam,pipe}=require('./mesh.cjs');
 box(514,143,365,62,35,253,1,6);
 for(let i of sides){
  box(514+i*27,139,407,11,47,119,6,3);
  beam([514+i*23,145,457],[514+i*72,145,349],14,17,2,1);
 }
 box(514,69,487,53,214,38,2,6);
 box(514,66,507,40,170,9,6,2);
 cyl([514,0,488],41,61,1,Z,24,0,4);
 cyl([514,0,523],37,18,6,Z,24,0,3);
 cyl([514,0,533],27,5,3,Z,24,0,1);
 cyl([514,0,537],13,5,2,Z,8);
 for(const d of sides){
  pipe([[514+d*21,0,463],[514+d*21,0,441],[514+d*21,109,441],[514+d*21,109,479]],4.5,3,3,8);
  for(let i=0;i<3;i++)cyl([514+d*21,24+28*i,441],6,6,1,Y,10);
 }
 for(let i=0;i<8;i++)cyl([514+27*cos(i*T/8),27*sin(i*T/8),457],4.5,4,4,Z,6);

 require('./forming.cjs')(work,stock);
}
function bench(work){require('./machining.cjs').bench(work)}
function paper(work){require('./paper32.cjs')(work)}
module.exports=({b,work})=>{
 const fn=({Breaker:breaker,Rollstand:mill,Toolbench:bench,Shaker:separator,Cylindermill:paper})[b.id];
 if(fn)fn(work);
};
