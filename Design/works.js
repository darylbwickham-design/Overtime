'use strict';
// Highwater, revision C. Batch definitions are the single source for the book and calculator.
// Units are items or cubic metres. Duration in seconds. Each maker runs one job.
const HW=(()=>{
const machines={
'Breaker':[4,1,1,0,0],'Hearth':[4,1,1,0,0],'Roll stand':[5,1,1,0,0],'Tool bench':[4,1,1,0,0],
'Fitting table':[6,4,1,0,0],'Shaker':[9,1,2,0,0],'Alloy pot':[8,2,1,0,0],
'Kiln':[14,2,1,1,1],'Mixer':[12,2,1,3,1],'Melt tower':[22,1,0,0,1],'Casting wheel':[10,0,1,1,0],
'Still':[18,0,1,1,1],'Wash deck':[24,1,2,1,0],'Clean bench':[18,4,1,0,0],'Gantry':[32,4,1,0,0],
'Wet assembly':[16,3,1,1,0],'Cylinder mill':[10,1,1,2,0]
};
const raw=['Banded ore','Copper ore','Limestone','Coal','Water','Crude oil','Quartz','Bauxite'];
const fluids=['Water','Crude oil','Kiln gas','Light oil','Coolant','Liquid iron'];
const phases=[
{n:'Intake',t:'0–2',route:'Hearth',d:{'Cable hoist':3,'Sump pack':1},minutes:20,belt:60,mk:1},
{n:'Switchyard',t:'3–4',route:'Sort',d:{'Powered winch':3,'Sump pack':1},minutes:30,belt:120,mk:1},
{n:'Incline',t:'5–6',route:'Sort',d:{'Traction unit':3,'Sump pack':1},minutes:40,belt:270,mk:2},
{n:'Cold front',t:'7–8',route:'Cast',d:{'Line condenser':3,'Sump pack':1},minutes:50,belt:480,mk:2},
{n:'Cloudbreak',t:'9',route:'Cast',d:{'Cloud engine':1},minutes:60,belt:780,mk:3}
];
const recipes=[],families=[
[2,'Sheet-metal works','Roll stand','24 Sheet + 24 Ribbon','Feed awkward castings from a copper-rich sheet shop.'],
[2,'Instrument wire','Tool bench','40 Spring + 20 Gauze','Pair contact plating with rolled spring stock to relieve both sides of the sorter.'],
[3,'Porcelain works','Kiln','20 Insulator + 12 Bearing set','Save tin at the cost of more kiln capacity.'],
[3,'Mountain haulage','Fitting table','8 Motor + 8 Pressure bed','Use iron near the incline to shave copper and water freight.'],
[4,'Dry cooling','Still','24 Sight glass + 10 Seal','Trade water for fuel. The still may have resin left over.'],
[5,'Airframe shop','Clean bench','6 Prism + 2 Trim vane','Exchange quarry or bauxite demand for local thermal capacity.'],
[3,'Mineral paper','Cylinder mill','10 Survey roll + 2 Trip relay','Insulate the electrical works with felt and card. The mill and the cold heads want the same kiln gas.']
];
function add(p,m,s,n,q,i,o={},a='',family=0,special=false){
 recipes.push({p,m,s,n,q,i,o:{[n]:q,...o},a,family,special,id:a||n});
}
function special(p,m,s,n,q,i,o={},name=''){add(p,m,s,n,q,i,o,name,0,true)}
special(1,'Breaker',4,'Crush',4,{'Banded ore':4});
special(1,'Hearth',6,'Iron',3,{Crush:3},{},'Direct iron');
special(2,'Hearth',8,'Tin',1,{Crush:4},{},'Lean tin');
special(2,'Shaker',4,'Rich iron',5,{Crush:4},{'Tin fines':1},'Gravity split');
special(2,'Hearth',4,'Tin',1,{'Tin fines':1},{},'Recovered tin');
special(2,'Hearth',4,'Iron',3,{'Rich iron':3},{},'Rich iron smelt');
special(4,'Melt tower',4,'Liquid iron',6,{'Rich iron':5});
special(4,'Casting wheel',4,'Iron',6,{'Liquid iron':6},{},'Continuous iron');
const R='Roll stand',B='Tool bench',F='Fitting table',G='Gantry',K='Kiln',M='Mixer',C='Clean bench';
for(const [m,n,c,q,s] of [[R,'Sheet',3,2,10],[R,'Channel',2,1,6],[R,'Tube',3,2,12],[B,'Spindle',1,1,6],[B,'Gear',2,1,8],[R,'Flywheel',3,1,10],[R,'Casing',3,1,12],[B,'Spring',1,2,10],[R,'Gauze',1,2,8],[B,'Rivets',1,4,6]])add(1,m,s,n,q,{Iron:c});
add(1,F,20,'Trestle',1,{Channel:2,Sheet:2,Rivets:4});
add(1,F,20,'Drum',1,{Flywheel:1,Spindle:1,Gear:1,Rivets:4});
add(1,F,12,'Check valve',1,{Tube:1,Spring:1,Gauze:1,Rivets:2});
add(1,F,15,'Lift pump',1,{'Check valve':1,Casing:1,Spindle:1,Gear:1});
add(1,F,20,'Cable hoist',1,{Trestle:1,Drum:1});
add(1,F,30,'Sump pack',1,{'Lift pump':1,'Check valve':2});
add(2,'Hearth',6,'Copper',6,{'Copper ore':6});
add(2,'Alloy pot',6,'Bronze',3,{Copper:2,Tin:1});
add(2,B,6,'Bearing set',1,{Bronze:3});
add(2,B,6,'Coil',1,{Copper:4});
add(2,R,4,'Ribbon',1,{Copper:2});
add(2,'Alloy pot',4,'Contact',1,{Copper:2,Tin:1});
add(2,F,10,'Switch block',1,{Contact:3,Ribbon:1});
add(2,F,12,'Escapement',1,{Flywheel:1,Spring:2,Spindle:1});
add(2,F,10,'Field cage',1,{'Bearing set':2,Coil:2});
add(2,F,20,'Governor',1,{'Switch block':1,Escapement:1,'Field cage':1});
add(2,F,20,'Powered winch',1,{'Cable hoist':1,Governor:1});
add(3,K,4,'Clinker',2,{Limestone:4,Coal:1},{'Kiln gas':1});
special(3,K,6,'Kiln gas',1,{Limestone:2,Coal:1},{},'Gas top-up');
add(3,K,10,'Insulator',1,{Clinker:2,Coal:1,Water:4});
add(3,K,12,'Pressure bed',1,{Clinker:8,Coal:4,Water:16});
add(3,F,12,'Motor',1,{Casing:1,Spindle:1,Coil:2,'Bearing set':1});
add(3,F,10,'Valve chest',1,{'Lift pump':1,Tube:2,'Check valve':2});
add(3,F,10,'Manifold',1,{'Valve chest':1,Contact:1,'Bearing set':1});
add(3,F,12,'Trip plate',1,{Sheet:1,Spring:1,Rivets:4});
add(3,F,12,'Trip relay',1,{'Trip plate':1,Contact:2,Ribbon:1,Insulator:1});
add(3,G,20,'Compressor',1,{Motor:1,Manifold:1,'Trip relay':1,'Pressure bed':1});
add(3,G,20,'Traction unit',1,{'Powered winch':1,Compressor:1});
add(3,'Cylinder mill',4,'Mineral pulp',2,{Limestone:2,'Kiln gas':1,Water:2});
add(3,'Cylinder mill',6,'Card stock',3,{'Mineral pulp':3});
add(3,'Cylinder mill',10,'Felt',2,{'Mineral pulp':2});
add(3,F,12,'Survey roll',1,{'Card stock':4,Felt:2});
special(4,'Still',4,'Resin',2,{'Crude oil':4},{'Light oil':2},'Oil split');
add(4,M,4,'Coolant',2,{'Light oil':1,'Kiln gas':1,Water:2});
add(4,M,4,'Seal',1,{Resin:2,'Light oil':1});
add(4,K,4,'Sight glass',1,{Quartz:2,Water:2});
add(4,C,15,'Sight pack',1,{'Sight glass':5,Seal:5});
add(4,F,12,'Jacket',1,{Tube:2,Sheet:2,Gauze:2,Casing:1});
add(4,F,12,'Heat stack',1,{Coil:4,Ribbon:12});
add(4,'Wet assembly',20,'Cold head',1,{Jacket:1,'Heat stack':1,'Sight pack':1,Coolant:10});
add(4,G,20,'Line condenser',1,{'Traction unit':1,'Cold head':1});
add(5,'Wash deck',4,'Alumina',4,{Bauxite:8,Water:8},{'Red sand':4});
add(5,'Alloy pot',6,'Aluminium',6,{Alumina:6,Coal:6});
add(5,'Alloy pot',4,'Steel',6,{Iron:6,Coal:2});
add(5,F,6,'Slew ring',1,{Steel:10,Gear:1,'Bearing set':1,Spindle:1});
add(5,C,6,'Wafer',1,{Quartz:2});
add(5,M,20,'Potting',3,{Resin:10,'Light oil':10});
add(5,C,6,'Servo board',1,{Contact:2,Ribbon:1,Wafer:1,Potting:1});
add(5,C,15,'Prism',1,{Quartz:4});
add(5,C,15,'Servo drive',1,{Motor:1,Coil:1,'Servo board':3,Prism:1});
add(5,G,20,'Slew frame',1,{'Slew ring':3,'Cable hoist':1,Channel:1,Ribbon:1});
add(5,G,20,'Trim vane',1,{Aluminium:20,'Red sand':20});
add(5,G,20,'Sky rudder',1,{'Slew frame':1,'Servo drive':1,'Trim vane':1});
add(5,G,20,'Cloud louvre',1,{'Sky rudder':1,'Line condenser':1});
add(5,G,60,'Cloud engine',1,{'Cloud louvre':3,'Sump pack':1});
function alt(f,m,s,n,q,i,a){add(families[f-1][0],m,s,n,q,i,{},a,f)}
alt(1,F,10,'Casing',1,{Sheet:1,Rivets:4,Ribbon:1},'Folded casing');
alt(1,F,12,'Tube',2,{Sheet:1,Ribbon:1},'Seamed tube');
alt(2,B,10,'Spring',3,{Ribbon:1},'Contact spring');
alt(2,'Alloy pot',8,'Contact',2,{Copper:5,Tin:1},'Plated contacts');
alt(3,F,8,'Bearing set',1,{Insulator:1,Ribbon:1},'Ceramic bearing');
alt(3,F,10,'Switch block',1,{Contact:2,Insulator:1},'Glazed switch');
alt(4,'Wet assembly',12,'Pressure bed',1,{Channel:2,Clinker:4,Coal:1,Water:8},'Channel bed');
alt(4,F,12,'Motor',1,{Casing:1,Coil:1,'Bearing set':1,Flywheel:1},'Inertia motor');
alt(5,K,6,'Sight glass',1,{Quartz:2,Coal:1},'Air-cooled glass');
alt(5,M,6,'Coolant',2,{'Light oil':2,'Kiln gas':1},'Oil coolant');
alt(6,C,12,'Prism',1,{'Sight glass':1,Aluminium:1},'Framed prism');
alt(6,G,18,'Trim vane',1,{Aluminium:10,'Red sand':10,Steel:10},'Steel spar');
alt(7,F,14,'Field cage',1,{'Bearing set':2,Coil:1,Felt:4},'Felt-wound cage');
alt(7,F,14,'Trip relay',1,{'Trip plate':1,Contact:1,'Card stock':6,Insulator:1},'Printed relay');
const alts=recipes.filter(r=>r.family),base=recipes.filter(r=>!r.family&&!r.special),byId=Object.fromEntries(recipes.map(r=>[r.id,r]));
const addTo=(d,k,v)=>d[k]=(d[k]||0)+v;
const eps=1e-7,ceil=x=>Math.ceil(x-eps);
function solve(phase,route,scale=1,choices=[],extra={},override=null,localTin=false){
 const order=phases[phase-1],targets={};for(const [k,v] of Object.entries(override||order.d))targets[k]=v*scale;
 for(const [k,v] of Object.entries(extra))if(v>0)addTo(targets,k,v);
 const use=Object.fromEntries([...base,...alts.filter(a=>choices.includes(a.a)&&a.p<=phase)].map(r=>[r.n,r]));
 const run={},need={},stack=new Set();
 function take(k,v){
  if(v<=eps)return;
  if(stack.has(k))throw Error('Cycle at '+k);
  addTo(need,k,v);
  const r=use[k];if(!r)return;
  if(r.p>phase)throw Error('Locked '+k);
  stack.add(k);const b=v/r.q;addTo(run,r.id,b);
  for(const [j,a] of Object.entries(r.i))take(j,b*a);
  stack.delete(k);
 }
 for(const [k,v] of Object.entries(targets))take(k,v);
 function job(k,b){if(b>eps)addTo(run,k,b)}
 const iron=need.Iron||0,tin=need.Tin||0;
 // Keep a small hearth for tin when industrial iron demand falls.
 let sorted=0,lean=0;
 if(route==='Hearth'){job('Direct iron',iron/3)}
 else if(route==='Sort'||route==='Cast'){
  sorted=iron/(route==='Sort'?1.25:1.5);
  job('Gravity split',sorted/4);
  job('Recovered tin',Math.min(tin,sorted/4));
  if(route==='Sort')job('Rich iron smelt',iron/3);
  else {job('Liquid iron',iron/6);job('Continuous iron',iron/6)}
 }else throw Error(route);
 lean=Math.max(0,tin-sorted/4);
 const native=localTin&&phase>=2?lean:0;
 lean-=native;
 const reduction={p:2,m:'Hearth',s:6,n:'Tin',q:3,i:{Cassiterite:3},o:{Tin:3},id:'Cassiterite reduction'};
 job(reduction.id,native/3);
 job('Lean tin',lean);job('Crush',((route==='Hearth'?iron:sorted)+4*lean)/4);
 job('Oil split',Math.max(need.Resin||0,need['Light oil']||0)/2);
 job('Gas top-up',Math.max(0,(need['Kiln gas']||0)-(run.Clinker||0)));
 const net={},traffic={},rows=[];let power=0,count=0;
 for(const r of native>eps?[...recipes,reduction]:recipes){
  const b=run[r.id];if(!b)continue;
  const eq=b*r.s/60,n=ceil(eq),clock=eq/n,w=n*machines[r.m][0]*clock**Math.log2(2.5);
  count+=n;power+=w;
  for(const [k,v] of Object.entries(r.i))addTo(net,k,-v*b);
  for(const [k,v] of Object.entries(r.o)){addTo(net,k,v*b);addTo(traffic,k,v*b)}
  rows.push({r,b,n,clock,w});
 }
 for(const [k,v] of Object.entries(targets))addTo(net,k,-v);
 const supply={},excess={};
 const resources=native>eps?[...raw,'Cassiterite']:raw;
 for(const k of resources)if(net[k]<-eps)supply[k]=-net[k];
 for(const [k,v] of Object.entries(net)){
  if(v>eps)excess[k]=v;
  if(v < -eps&&!resources.includes(k))throw Error('Short '+k+' '+v);
 }
 return {targets,need,iron,tin,sorted,lean,rows,power,count,supply,excess,traffic};
}
return {machines,raw,fluids,phases,recipes,alts,families,base,byId,solve,ceil};
})();
if(typeof module!=='undefined')module.exports=HW;
