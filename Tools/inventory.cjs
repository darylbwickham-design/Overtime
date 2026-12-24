'use strict';
const fs=require('fs'),path=require('path'),M=require('./Art/mesh.cjs');
const {raw,make,png}=require('./Art/finish.cjs'),{render}=require('./Art/studio.cjs');
const {box:b,cyl:c,around,ring,beam,X,Y,Z,O,xy,place,cos,sin}=M;
const both=f=>[-1,1].forEach(f), seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
function bundle(tube){
 for(let [y,z] of [[-9,0],[9,0],[0,15.59]]){
  c([0,y,z],9,78,tube?2:3,X,20,tube?6:0,.7);
  both(s=>c([s*38,y,z],9.15,2,4,X,20,tube?6:0,.35));
 }
 both(s=>{
  const x=s*22;
  for(let [y,z,a] of [[0,-9,0],[-12.4,12.3,1.047],[12.4,12.3,-1.047]])place([x,y,z],X,a,()=>b(0,0,0,6,19,1.3,tube?8:6));
  for(let [y,z] of [[-9,0],[9,0],[0,15.59]])c([x,y,z],9.55,6,tube?8:6,X,20,8.8);
  b(x,0,25,7,7,2,1);b(x,0,26,4,4,1,4)
 })
}
function sheet(col,n,strap,th=4){
 seq(n,i=>b(0,0,i*th,72,46,th,col,.7));
 both(s=>{b(s*22,0,(n-1)*th/2,5,47,n*th+1,strap);b(s*22,-10,(n-.5)*th+1,7,8,2,2)})
}
function circuit(col,n){
 b(0,0,0,70,50,3,col);
 seq(13,i=>b(i*4-24,-22,1.6,2.6,6,.5,11));
 for(let x of [-24,23])seq(n,i=>{b(x,i*9-10,3,13,6,3,1);both(s=>b(x+s*6,i*9-10,3.2,1,6,3,4))});
 b(0,3,3,25,26,3,11);b(0,3,6,21,22,4,1);b(0,3,8,15,16,1,n===3?3:9)
}
function drive(col,kind){
 let hollow=kind===1;
 c(O,18,48,2,X,24,hollow?12:0);
 seq(9,i=>c([i*5-20,0,0],20,3,col,X,20,17,.4));
 both(s=>{c([24*s,0,0],21,5,3,X,24,hollow?12:0,.7);c([27*s,0,0],16,2,1,X,24,12);
 around(8,a=>c([27*s,18*sin(a),18*cos(a)],1.3,1.2,4,X,6))});
 if(!hollow)c(O,6,77,4,X,16,0,.6);
 if(kind===2){b(0,0,22,22,18,9,2);b(0,0,27,23,19,2,col);both(s=>b(0,s*12,-19,50,8,6,2))}
 if(kind===0)around(12,a=>b(0,20*cos(a),20*sin(a),43,3,3,10))
}
function truss(col,braced){
 both(s=>{both(t=>{b(s*30,t*20,0,7,7,48,col); b(0,s*20,t*20,66,6,7,col);b(s*30,0,t*20,6,40,6,col);
 b(s*30,t*20,21,9,9,5,2);c([s*30,t*20,24],2,1,4,Z,6)});
 beam([-30,20*s,-20],[30,20*s,20],4,4,braced?6:3);
 if(braced)beam([30*s,-20,-20],[30*s,20,20],5,5,3)})
}
function cell(col,n){
 seq(n,i=>place([(i-(n-1)/2)*23,0,0],Z,0,()=>{
 c(O,11,50,col,Z,20,0,2);both(s=>{c([0,0,22*s],11.6,5,2,Z);c([0,0,26*s],7,3,4,Z);c([0,0,28*s],4,2,11,Z)});
 c(O,11.3,18,1,Z);b(0,-11,0,7,1,11,col)
 }))
}
function electronics(col,n){
 b(0,0,0,66,44,15+5*n,2,2);
 both(s=>b(s*30,0,0,6,46,17+5*n,col));
 seq(n,i=>{b(0,-22,8*i-4*n+3,48,3,6,1);seq(6,j=>b(j*4-20,-24,8*i-4*n+3,1,1,4,3));b(17,-24,8*i-4*n+3,8,1,2,13)});
 both(s=>{c([s*13,0,8+2.5*n],11,2,1);around(6,a=>b(s*13+6*cos(a),6*sin(a),9+2.5*n,8,3,1,3,.2,a+.4))})
}
function can(col,n){
 const r=n===1?14:20;
 c(O,r,46,n===0?col:4,Z,24,0,3);
 both(s=>{c([0,0,s*19],r+1,5,2,Z,24,0,1);c([0,0,s*14],r+.5,3,col,Z,24)});
 c(O,r+.4,21,n===0?1:col,Z,24);b(0,-r,0,11,2,14,n===0?col:1);
 if(n===0){seq([22,24,14,31,13,21,30,6].indexOf(col)+1,i=>b((i%4-1.5)*4,-r-1,5-9*Math.floor(i/4),2,2,6,4));c([0,0,24],13,3,col);ring([0,0,25],Z,16,1.2,3)}
 else {const size=[21,31,14,24,22,3,9,23,17].indexOf(col);c([0,0,-8],r+1,2+size,2,Z,16,r-1);c([0,0,25],9,6,2);c([0,0,29],8,3,col);both(s=>b(s*11,0,25,3,5,12,3));b(0,0,31,25,5,3,3)}
}
function cargo(col,n){
 b(0,0,0,60,40,6,2);both(s=>b(20*s,0,6,5,34,12,2));
 seq(n,i=>{const y=30*((i+.5)/n-.5); c([0,y,12],14/n,50,col,X,16);both(s=>c([20*s,y,12],15/n,5,3,X,16))});
 both(s=>{b(0,s*18,9,60,4,14,3);b(0,s*20,10,25,1,6,col)})
}
function art(k){
 const liquids=['HeavyOilResidue','SulfuricAcid','NitricAcid','AluminaSolution','QuantumEnergy','DarkEnergy','DissolvedSilica','LiquidFuel'];
 const cans=['PackagedNitrogenGas','PackagedAlumina','PackagedNitricAcid','PackagedSulfuricAcid','PackagedOilResidue','FluidCanister','GasTank'];
 if(liquids.includes(k))return can([22,24,14,31,13,21,30,6][liquids.indexOf(k)],0);
 if(cans.includes(k))return can([21,31,14,24,22,3,9][cans.indexOf(k)],/Nitrogen|GasTank/.test(k)?1:2);
 if(k.startsWith('SpaceElevatorPart_'))return [null,()=>{sheet(3,2,1);both(s=>c([s*16,0,9],10,8,6))},()=>truss(6,true),()=>cargo(10,5),()=>electronics(6,2),()=>circuit(20,4),()=>truss(4,true),()=>drive(9,1),()=>drive(6,2),()=>cell(14,4),()=>electronics(20,5),()=>cargo(24,3),()=>drive(22,2)][+k.split('_')[1]]();
 switch(k){
 case 'IronRod':case 'SteelPipe':return bundle(k==='SteelPipe');
 case 'IronPlateReinforced':sheet(3,2,2,6);both(s=>seq(4,i=>c([s*30,i*11-16.5,10],2,3,4,Z,6)));return;
 case 'Silica':c(O,24,43,12,Z,24,0,2);both(s=>c([0,0,19*s],25,5,8,Z,24));c([0,0,23],23,3,4);c([11,0,26],6,4,8);b(0,-24,0,18,2,15,20);return;case 'Cement':
 seq(3,i=>place([0,0,i*12],Z,(i-1)*.045,()=>{b(0,0,0,62,41,12,k==='Cement'?19:12,4.8);both(s=>b(s*31,0,0,4,35,2,3));b(0,0,0,14,41.4,12.3,k==='Cement'?6:8,2);b(0,0,6,12,16,1,1);seq(3,j=>b(0,j*4-4,6.6,8,2,.4,5))}));return;
 case 'SteelPlate':case 'SteelPlateReinforced':both(s=>{b(0,0,s*13,79,31,5,3);b(s*23,0,0,6,32,32,6)});b(0,0,0,79,5,23,2);if(k.endsWith('Reinforced'))b(0,0,0,55,29,24,30);return;
 case 'Wire':case 'HighSpeedWire':case 'Fabric':
 {let col={Wire:10,HighSpeedWire:11,Cable:1,Fabric:12}[k];
 both(s=>c([s*24,0,0],22,4,2,X,24,8,.7));c(O,17,46,col,X,24,8);
 seq(11,i=>ring([i*4-20,0,0],X,17,2,col));if(k==='Fabric')b(0,-20,-18,43,42,2,12);return}
 case 'Cable':seq(4,i=>ring([0,0,6*i],Z,25,3.1,1,32,8));around(3,a=>place(xy(a,25,9),Z,a,()=>b(0,0,0,8,6,25,6,1)));M.rod([23,9,18],[10,39,18],3,1);M.rod([10,39,18],[7,46,18],2,10);return;case 'Rotor':return drive(3,0);case 'Stator':return drive(10,1);case 'Motor':return drive(8,2);case 'MotorLightweight':return drive(20,2);
 case 'ModularFrame':return truss(3,false);case 'ModularFrameHeavy':return truss(2,true);case 'ModularFrameFused':return truss(10,true);case 'ModularFrameLightweight':return truss(4,false);
 case 'AluminumPlateReinforced':return truss(20,false);case 'FicsiteMesh':return truss(11,false);case 'DarkMatter':return truss(22,true);
 case 'CopperSheet':return sheet(10,5,2);case 'AluminumPlate':return sheet(4,4,8);case 'Plastic':return sheet(5,4,21,6);case 'Rubber':return sheet(1,3,6,8);
 case 'IronScrew':case 'AluminumScrap':case 'PolymerResin':case 'PetroleumCoke':case 'CompactedCoal':case 'CopperDust':case 'PlutoniumPellet':case 'NonFissibleUranium':{
 let col={IronScrew:3,AluminumScrap:4,PolymerResin:5,PetroleumCoke:1,CompactedCoal:16,CopperDust:10,PlutoniumPellet:22,NonFissibleUranium:23}[k];
 b(0,0,0,64,42,12,2,2);both(s=>{b(0,s*21,6,65,3,16,3);b(s*31,0,6,3,40,16,3)});b(0,-23,6,22,1,9,col);
 seq(15,i=>{let p=[(i%5-2)*11,(Math.floor(i/5)-1)*11,12+i%3];if(k==='IronScrew'){c(p,3,14,4);c([p[0],p[1],p[2]+7],5,4,3,Z,6)}else if(k==='PlutoniumPellet')c(p,5,14,col);else if(k==="CompactedCoal")c(p,5,15,1,Z,8);else if(k==="PolymerResin")c(p,4,14,5);else if(k==="AluminumScrap")b(...p,6,10,17,4,1,i*.7);else if(k==="CopperDust")b(...p,11,11,10,10,2);else if(k==="NonFissibleUranium")c(p,5,13,23,Z,6);else b(...p,10,10,13,col,1,i*.7)});return}
 case 'CircuitBoard':return circuit(8,3);case 'CircuitBoardHighSpeed':return circuit(22,4);case 'TemporalProcessor':return circuit(1,2);
 case 'Computer':return electronics(3,3);case 'ComputerSuper':return electronics(9,5);case 'CoolingSystem':return electronics(8,1);
 case 'HighSpeedConnector':return cargo(11,4);case 'ElectromagneticControlRod':return cargo(8,3);
 case 'PressureConversionCube':truss(8,true);c(O,16,32,4);return;
 case 'UraniumCell':return cell(23,2);case 'PlutoniumCell':return cell(22,2);case 'SingularityCell':return cell(13,1);case 'Ficsonium':return cell(9,3);
 case 'Diamond':case 'TimeCrystal':case 'QuartzCrystal':case 'QuantumOscillator':case 'CrystalOscillator':case 'SAMFluctuator':{
 const col={Diamond:31,TimeCrystal:22,QuartzCrystal:12,QuantumOscillator:13,CrystalOscillator:21,SAMFluctuator:9}[k];
 if(k==='Diamond')return M.turn(O,Z,[[-22,0],[-22,1],[4,27],[7,27],[17,14],[17,0]],col,9,false);
 const mount=/Oscillator|Fluctuator/.test(k);
 if(!mount)c([0,0,3],22,7,col,Z,8);if(mount){around(3,a=>c(xy(a,20,12),1.5,25,3));c(O,24,8,2);c([0,0,5],20,5,11);both(s=>ring([0,0,20+s*6],Z,20,2,3))}
 seq(3,i=>place([(i-1)*13,0,4],Y,(i-1)*(mount?.08:.33),()=>M.turn(O,Z,[[0,0],[0,7],[i===1?34:22,7],[i===1?44:30,1],[i===1?44:30,0]],col,6,false)));return}
 case 'AluminumCasing':b(0,0,0,60,40,4,4);both(s=>{b(s*28,0,10,4,40,20,4);b(0,s*18,10,52,4,20,3);b(s*16,0,3,3,32,4,2)});return;
 case 'GoldIngot':case 'SAMIngot':case 'FicsiteIngot':case 'AluminumIngot':{
 const col={GoldIngot:11,SAMIngot:22,FicsiteIngot:6,AluminumIngot:4}[k];
 if(k==="SAMIngot")b(0,0,-8,74,46,5,2);if(k==="FicsiteIngot")both(s=>b(s*21,0,7,4,44,31,2));if(k==="GoldIngot")c([0,0,22],8,2,11);for(const [y,z] of [[-11,0],[11,0],[0,14]]){b(0,y,z,67,21,14,col,2);b(0,y,z+7,19,9,.6,2);b(0,y,z+7.5,12,3,.6,col)}return}
 default:throw Error(k)
 }
}
const write=(n,v)=>fs.writeFileSync(path.join(raw,n),v);
module.exports.special=id=>M.stockFinish(()=>M.extract(()=>{if(!distinct(id))art(id);details(id)}));
if(require.main===module){
const parts=require('./parts701.cjs').concat(require('./distinct-stock.cjs').map(id=>({id,art:'OT_'+id})));
const w=96,W=w*10,H=w*12,grid=Buffer.alloc(W*H*4);
for(const [i,{id,art:key}] of parts.entries()){
 const m=M.stockFinish(()=>M.extract(()=>{if(!distinct(id))art(id);details(id)}));
 const {lo,centre,size}=M.bounds(m),R=Math.max(...m.v.map(p=>Math.hypot(p[0]-centre[0],p[1]-centre[1])));
 const scale=Math.min(82/Math.max(...size),53/R);
 m.v=m.v.map(([x,y,z])=>[(x-centre[0])*scale,(y-centre[1])*scale,(z-lo[2])*scale]);
 M.save('P_'+key,m);
 const px=render(m,256,[.88,-1.52,.96],2,.914);
 write('I_P_'+key+'.png',png(256,256,px));
 const small=render(m,w,[.88,-1.52,.96],2,.914);
 seq(w,y=>grid.set(small.subarray(y*w*4,(y+1)*w*4),((Math.floor(i/10)*w+y)*W+i%10*w)*4));
}
write('../inventory.png',png(W,H,grid));
const maps=make(false);
for(const k of ['finish','normal','surface'])write('T_OT'+k+'.png',png(maps.N,maps.N,maps[k]));

}
// Single loose fraction, shallow sample pan or sealed transport bin.
function mineral(col,grain,style,count){
 if(style===1){c(O,28,6,2,Z,24);c([0,0,5],28,9,3,Z,24,25);both(s=>b(28*s,0,7,6,16,5,6))}
 if(style===2){b(0,0,0,60,41,9,2);both(s=>{b(s*29,0,7,3,42,14,3);b(0,s*20,7,60,3,14,3)});b(0,-22,8,18,1,8,col)}
 const z=style?6:0;
 if(grain<4)c([0,0,z],style===1?25:20,9,col,Z,18);
 seq(count,i=>{
  const a=i*2.39996,r=Math.sqrt(i/count),h=grain*(1+.22*cos(i*17));
  const x=cos(a)*r*(style===1?21:24),y=sin(a)*r*(style===2?15:21);
  place([x,y,z+(1-r)*grain+grain*.34+(grain<4?3.5:0)],X,.36*sin(a),()=>b(0,0,0,h*1.8,h*1.4,h*1.5,i%6?col:3,.4,a))
 })
}
function distinct(k){
 switch(k){
  case 'CuTube':
  for(const [y,z] of [[-12,0],[0,0],[12,0],[-6,10.4],[6,10.4]])c([0,y,z],6,84,10,X,24,4.5,.35);
  both(s=>{b(25*s,0,5,5,36,23,2,2);b(25*s,-10,17,6,7,2,11)});return true;
 case 'CuMesh':
  seq(17,i=>M.rod([-33,i*3-24,0],[33,i*3-24,0],.7,10,6));
  seq(21,i=>M.rod([i*3-30,-25,1],[i*3-30,25,1],.7,11,6));
  c([0,18,10],10,67,10,X,24,5);seq(10,i=>ring([i*7-31,18,10],X,10,.65,11));return true;
 case 'SolderWire':
  both(s=>c([0,0,17*s],23,4,8,Z,24,6));c(O,17,32,3,Z,24,6);
  seq(10,i=>ring([0,0,i*3-13.5],Z,17,1.5,4));ring([0,0,19],Z,12,2,11);return true;
 case 'CuTrim':
  b(0,0,0,64,42,6,2);both(s=>{b(30*s,0,6,4,42,13,3);b(0,20*s,6,60,3,13,3)});
  seq(7,i=>place([0,0,4+i*2],Z,.16*sin(i*2),()=>{both(s=>b(0,s*11,0,53,4,1.8,10));seq(5,j=>b(j*12-24,0,0,4,19,1.8,10))}));return true;
 case 'ConverterTap':
  b(0,0,0,68,42,20,10,5);b(0,0,10,66,40,6,16,2);seq(12,i=>b(14*(i%4)-21,11*Math.floor(i/4)-11,13,13,10,4,i%4?2:17,1,i*.3));return true;
 case 'CuSlag':mineral(16,7.6,0,28);seq(5,i=>b(i*6-12,6*cos(i),11,4,5,3,10,1,i));return true;
 case 'SmelterGas':
  c(O,18,50,3,Z,24,0,3);both(s=>c([0,0,18*s],19,6,7));c([0,0,27],9,6,2);c([0,0,31],5,4,11);
  b(0,-18,0,18,3,18,1);seq(3,i=>b(0,-20,i*5-5,13-3*i,1,2,7));return true;
 case 'CuAnode':
  seq(3,i=>{b(0,0,i*7,47,56,7,10,1);both(s=>b(28*s,21,7*i,12,9,7,10,1))});return true;
 case 'CuCathode':
  seq(6,i=>b(0,0,i*2.5,54,63,2.5,10,.6));both(s=>b(18*s,0,6,4,64,16,8));b(0,-16,14,12,11,1,5);return true;
 case 'CuResidue':mineral(18,2.6,1,66);c([0,0,2],26,6,2,Z,24);return true;
 case 'CuHarvest':
  b(0,0,0,65,44,6,2);b(0,0,4,57,41,3,17);both(s=>{b(s*30,0,28,4,44,55,3);b(0,s*15,53,66,5,5,11)});
  seq(6,i=>{b(i*9-22.5,0,32,3,33,42,10);b(i*9-22.5,0,56,4,43,3,3)});return true;
 case 'IronPlate':
  seq(3,i=>b(i*3,0,i*5,65,42,5,3,1));
  both(s=>{b(4,s*21,4,48,1,3,4);b(20,s*21,9,9,1,3,6)});
  b(25,-12,12.55,14,8,.45,2);seq(3,i=>b(21+i*3,-12,12.9,1,5,.3,5));return true;
 case 'SteelIngot':
  for(const [y,z] of [[-10,0],[10,0],[0,17]]){b(0,y,z,80,19,17,2,2);b(40,y,z,1,16,14,3,1);b(40.6,y,z,1,5,14,6)}
  both(s=>b(24*s,0,8,5,40,35,3,1));return true;
 case 'OreCopper':mineral(10,7,2,26);return true;
 case 'RawQuartz':mineral(12,2.2,1,72);return true;
 case 'OreGold':mineral(11,4.3,1,52);return true;
 case 'SAM':mineral(22,5.2,2,42);return true;
 case 'OreUranium':can(23,2);both(s=>c([0,0,9*s],22,3,1));return true;
 case 'Sulfur':mineral(7,5,0,38);return true;
 case 'OreBauxite':mineral(18,8,0,21);return true;
 case 'Gangue':mineral(17,10,0,16);return true;
 case 'Flux':mineral(30,3,1,48);return true;
 case 'BlackSand':mineral(1,2,1,90);return true;
 case 'Dielectric':c(O,21,54,12,X,24,7,1);b(0,-23,-20,53,45,2,12);both(s=>b(s*22,-26,-18.8,3,41,.5,8));return true;
 case 'AshBinder':seq(2,i=>{b(0,0,i*16,57,40,16,3,6);b(0,0,i*16,21,41,17,8,5)});b(0,0,25,12,20,1,4);return true;
 case 'WetZeolite':c(O,21,49,8,Z,20);both(s=>c([0,0,s*23],24,5,2));around(10,a=>c(xy(a,21),1,44,3));c([0,0,27],16,4,18,Z,18);seq(3,i=>b(0,8*i-8,30,21,3,2,2));return true;
 case 'SumpOil':can(17,2);b(0,-21,0,20,3,17,2);seq(3,i=>b(6*i-6,-23,0,3,2,12,6));return true;
 case 'SpentLiquor':cell(18,2);b(0,0,0,46,24,8,2);return true;
 case 'Condensate':c(O,18,53,21,X,24);both(s=>{c([24*s,0,0],20,4,3,X);b(22*s,0,-16,6,39,9,2)});c([0,0,19],7,8,4);c([0,0,24],8,3,9);return true;
 case 'DullBroach':c(O,6,74,3,X);seq(10,i=>c([4*i-20,0,0],9+i*.38,3,2,X,12,0,1));both(s=>c([27*s,0,0],12,8,14,X));b(0,0,-14,78,26,6,2);return true;
 case 'AluminumPlateReinforced':b(0,0,0,62,46,6,10);seq(14,i=>b(4*i-26,0,14,2,43,24,4));both(s=>c([0,14*s,18],3,60,10,X));return true;
 case 'ModularFrameLightweight':electronics(3,1);both(s=>{c([s*24,12,12],5,7,11);c([s*24,12,28],1.6,28,1)});b(0,-8,12,32,15,3,8);return true;
 }
 return false
}
// Functional differences within a product family, visible at belt scale.
function details(k){
 switch(k){
 case 'IronRod':both(s=>c([s*32,0,15.59],9.3,2,2,X));break;
 case 'HighSpeedWire':both(s=>c([s*27,0,0],15,4,11,X,20,8));break;
 case 'MotorLightweight':both(s=>c([s*31,0,0],14,7,20,X,24,6));break;
 case 'ModularFrameFused':both(s=>c([0,0,s*17],18,6,3,Z,16,12));c(O,15,33,2);break;
 case 'FicsiteMesh':seq(5,i=>b(10*i-20,0,20,3,38,3,11));break;
 case 'DarkMatter':M.turn(O,Z,[[-21,0],[-21,2],[0,20],[21,2],[21,0]],22,5,false);break;
 case 'TimeCrystal':c(O,24,5,2,Z,8);c([0,0,5],24,4,22,Z,8,19);break;
 case 'SAMFluctuator':around(6,a=>c(xy(a,22,11),4,20,10,Z,10));break;
 case 'QuantumOscillator':ring([0,0,33],Z,21,2,13);both(s=>c([20*s,0,21],2,24,4));break;
 case 'PlutoniumCell':b(0,0,-26,49,26,6,2);b(0,0,25,49,26,4,6);break;
 case 'SpaceElevatorPart_2':c(O,18,46,3,Y,24,7);break;
 case 'SpaceElevatorPart_5':both(s=>c([26*s,0,9],6,13,3));break;
 case 'SpaceElevatorPart_6':both(s=>c([s*26,0,0],9,43,8,Y));break;
 case 'SpaceElevatorPart_7':c(O,9,68,13,X);both(s=>c([s*32,0,0],12,5,4,X));break;
 case 'SpaceElevatorPart_8':around(12,a=>place([28,23*cos(a),23*sin(a)],X,a,()=>b(0,0,0,6,13,3,4)));break;
 case 'SpaceElevatorPart_10':both(s=>c([s*24,0,23],6,47,9,Y));break;
 case 'SpaceElevatorPart_11':both(s=>b(0,s*17,20,59,7,7,11));break;
 case 'SpaceElevatorPart_12':both(s=>c([s*18,0,0],31,6,22,X,24,17));break;
 }
}



