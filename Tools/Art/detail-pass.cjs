'use strict';
// Dimensions below use the finished conveyor model in centimetres.
const M=require('./mesh.cjs'),{box,cyl,ring,rod,beam,face,turn,around,place,pipe,unit,cross,sub,X,Y,Z,PI}=M;
const {sin,cos}=Math,both=[-1,1];
function finish(id,m){
 const {size:[w,d,h]}=M.bounds(m),x=w/2,y=d/2;
 // Cast against triangles rather than a bounding box when seating fasteners.
 function top(a,b){
  let t=-1;
  for(const [i,j,k] of m.tri){
   const [l,r,z]=m.v[i],[p,q,e]=m.v[j],[u,v,f]=m.v[k];
   const det=(q-v)*(l-u)+(u-p)*(r-v);
   if(Math.abs(det)<1e-7)continue;
   const g=((q-v)*(a-u)+(u-p)*(b-v))/det,jj=((v-r)*(a-u)+(l-u)*(b-v))/det;
   if(g>=-.0001&&jj>=-.0001&&g+jj<=1.0001)t=Math.max(t,z*g+e*jj+f*(1-g-jj))
  }
  return t
 }
 function bolt(a,b,r=1.15,c=3){
  const z=top(a,b);if(z<0)return;
  cyl([a,b,z],r*1.28,.44,1,Z,12);
  cyl([a,b,z+r*.45],r,r*.82,c,Z,6)
 }
 function mount(a,b,l,t,c){
  const z=top(a,b);if(z<0)return;
  box(a,b,z+.1,l,t,.55,c,.13)
 }
 function band(a,r,z,c,b=.6){ring([a,0,z],X,r,b,c,36,7)}
 function arc(r,z,c,b=.65){ring([0,0,z],Z,r,b,c,36,7)}
 function buckle(a,b,c){
  for(const s of both)box(a,s*y,h/2,b,.54,h,c,.16);
  box(a,0,h,b,d+.5,.52,c,.16);box(a,0,0,b,d,.4,c,.13);box(a,-y*.3,h+.36,b+.7,3,.58,3,.12)
 }
 function grunge(k,c,n,scale=1){
  for(let j=1;j<=n;j++){const a=x*.89*sin(7.813*j),b=y*.88*cos(j*67.41);
   const z=top(a,b);if(z<0)continue;
   box(a,b,z,scale*(.72+.37*cos(j)),scale*(.6+.31*sin(j)),scale*.39,j%3?k:c,.08*scale,j)
  }
 }
 const extra=M.extract(()=>{
 switch(id){
 case 'DPRebar':
  for(const a of [-13,13])for(const b of [a-.58,a+.58]){
   const v=[[-y+4,-.26],[y-4,-.26],[y+.1,2],[y+.1,h-2],[y-3,h+.2],[-y+3,h+.2],[-y-.1,h-2],[-y-.1,2]];
   for(let i=0;i<8;i++)rod([b,...v[i]],[b,...v[(i+1)%8]],.3,1,6)
  }break;
 case 'DPTankWagon':
  for(const a of [-7,7])rod([a,-12,6],[a,-12,28],.5,2);
  for(let i=0;i<6;i++)rod([-7,-12,7+i*4],[7,-12,7+i*4],.44,3);
  for(const a of [-7,7]){rod([a,-12,28],[a,-4,25],.52,2);rod([a,-12,6],[a,0,6],.53,2)};
  bolt(0,0,1.55,11);break;
 case 'OT_SteelPlateReinforced':grunge(3,17,35,.86);for(const a of [-8,8])bolt(a,0);break;
 case 'DPWood':
  for(const b of [-9,0,9]){
   const z=top(4,b);if(z>0){
    for(let l=0;l<5;l++)rod([-22,b-2+l,z+.03],[22,b-2+l+.25*sin(b+l),z+.03],.058,17,5);
    ring([b,b,z+.02],Z,.9,.14,17,12,5)
   }
  }break;
 case 'OT_ModularFrame':for(const a of both)for(const b of both){
  mount(a*21.5,b*21.5,5,5,2);bolt(a*21.5,b*21.5);
  cyl([a*21,b*24,6],1.55,.9,3,Y,6)
 }break;
 case 'DPRail':for(const a of [-18,-12,12,18])cyl([a,0,8],1.75,5.5,2,Y,6);for(const s of both)box(0,2*s,8,46,.9,5,1,.2);break;
 case 'DPTire':
  for(const s of both)for(const r of [16.7,18,20])ring([0,y*s,h/2],Y,r,.32,2,48,6);
  around(32,t=>place([0,0,h/2],Y,t,()=>box(19,-y,0,1.75,.53,.48,1,.06)));break;
 case 'Slab':for(const a of both)for(const b of both)bolt(31*a,26*b,1.9);mount(0,4,22,7,2);mount(0,4,19,4,5);break;
 case 'OT_SpaceElevatorPart_8':cyl([0,-y,24],4.7,3,3,Y,6);ring([0,-15.68,24],Y,22.8,.8,3,40,6);break;
 case 'WetZeolite':arc(33,10,16,1.1);arc(33,69,17,.88);grunge(16,17,46,1.6);break;
 case 'DPCoalGas':for(const s of both)rod([s*10,0,h-11],[s*10,0,h+1],.85,2);arc(10,h+1,2,1.05);break;
 case 'OT_TemporalProcessor':for(const s of both)for(let i=-3;i<=3;i++)mount(i*2.8,s*12,1.5,4,11);bolt(-18,-14,1.3,11);break;
 case 'DPHopperWagon':box(0,-y+1.8,14,15,4.7,8,2,.35);for(const a of both)box(a*8,-y,12,1.5,2,10,1);rod([-8,-y-1,15],[8,-y-1,15],.6,3);break;
 case 'DPCargoDeck':for(const a of [-18,0,18])for(let j=-15;j<=15;j+=5)bolt(a,j,.52);break;
 case 'Broach':for(const a of [-25,-14,0,14,25])for(let j=-26;j<=26;j+=4)mount(a,j,1.7,2.6,11);break;
 case 'Tripplate':for(const a of both)bolt(30*a,0,2.7,11);cyl([0,-y,h*.5],4.8,6,11,Y,6);break;
 case 'DPCargoTrailer':for(const b of both)beam([15,7*b,5],[31,0,5],2,2,2);ring([33,0,5],Z,2,.8,3,16,7);break;
 case 'DPCeramicPipe':band(20,17.7,18.3,17,.74);band(23.9,13.3,18.3,16,.5);break;
 case 'DPPaperCapacitor':for(let i=-1;i<=1;i++)band(-8+i*.9,10.5,10.4,15,.45);break;
 case 'OT_Plastic':buckle(-14,2,8);buckle(14,2,8);break;
 case 'OT_SAMIngot':grunge(22,20,40,1.35);mount(0,0,5,7,2);break;
 case 'Strap':for(const b of both)box(0,(y-.32)*b,h,47,.44,.3,3,.08);for(const a of [-21,21])for(const b of [-5.9,5.9])bolt(a,b,.4);break;
 case 'Axlebox':cyl([x,0,h*.52],5,3,3,X,6);bolt(0,0,2.6,11);break;
 case 'DPHandlingFrame':for(const a of both)for(const b of both){mount(a*20,b*14,6,4,1);bolt(a*20,b*14,1.33)}break;
 case 'DPPrecastSection':grunge(2,5,56,.83);for(const a of both)mount(a*21,0,3,10,7);break;
 case 'DPEnamelledWire':band(x-.6,21,24,17,.61);box(x+.02,0,39,.45,12,5,5,.14);box(x+.26,-4,39,.2,3,5,7);break;
 case 'OT_UraniumCell':for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)ring([15.1*i,0,42+j*1.4],Z,7.39,.43,j?7:1,22,6);break;
 case 'DPSpentFilterCloth':grunge(16,17,70,1.5);break;
 case 'OT_SpaceElevatorPart_4':for(let i=-2;i<=2;i++)mount(i*6,-6,4,2.9,i===2?14:2);for(const a of both)bolt(a*20,0,.84);break;
 case 'OT_Wire':for(const s of both)place([s*15.9,4,h*.5],Z,0,()=>box(0,0,0,3.9,2.4,h+.32,17,.33));break;
 case 'Foil':box(0,0,-.33,w-5,d-1,.9,5,.2);for(const a of both)mount(a*27,-28,3,9,5);break;
 case 'DPTensionMember':for(const s of both)cyl([18*s,0,3.1],4.45,7.1,11,Z,24,3.45,.16);break;
 case 'DPPipeSection':for(const s of both)band(s*20,15.2,15.35,3,.51);break;
 case 'GrindingWheel':grunge(16,18,116,1.8);arc(39,19.55,17,.48);break;
 case 'SumpOil':bolt(-14,0,4.5,11);grunge(17,16,33,1.5);break;
 case 'DPWornBearing':grunge(16,1,52,1.2);arc(22,11.8,16,.58);break;
 case 'Dielectric':ring([32.45,15.5,25.5],X,10,.94,19,36,6);mount(0,-32,23,3,8);break;
 case 'DPInsulationPaper':grunge(19,17,48,.61);break;
 case 'OT_PlutoniumCell':arc(20.6,27,2,.78);arc(20.6,28.6,11,.71);bolt(0,0,2.7);break;
 case 'OT_IronPlate':for(let i=-2;i<=2;i++)mount(15,i*3,5,.28,3);break;
 case 'DPDesiccantCartridge':for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(i*i+j*j<=6)mount(i*4,j*4,2,2,1);box(0,-15,23,4,2,14,1);box(0,-16,23,2,.5,11,7);break;
 case 'OT_IronRod':buckle(10,4,8);mount(10,0,4,8,5);break;
 case 'DullBroach':grunge(17,16,52,1.45);for(const a of both)bolt(a*36,0,1.55);break;
 case 'OT_CrystalOscillator':for(let j=0;j<6;j++)bolt(16*cos(j*PI/3),16*sin(j*PI/3),1,11);break;
 case 'Liner':grunge(16,18,54,1.2);arc(37.1,13,16,.75);break;
 case 'OT_Computer':for(let i=-3;i<=3;i++)box(x-.1,2.8*i,15,1,1.4,13,1,.33);for(const a of both)bolt(17*a,0,1);break;
 case 'Pitch':grunge(16,1,72,1.27);break;
 case 'Core':for(let i=-1;i<=1;i++)mount(-17,21*i,7,11,5);for(const a of both)box(0,a*32,5,71,2,8,2,.4);break;
 case 'OT_Diamond':{
  const row=(r,z,a)=>Array.from({length:12},(_,i)=>[r*cos(a+i*PI/6),r*sin(a+i*PI/6),z]);
  const A=row(24,2,0),B=row(12,13,PI/12),C=row(24,0,0);
  face(B,13,Z);face(C,20,[0,0,-1]);
  for(let i=0;i<12;i++){
   const j=(i+1)%12;
   face([C[i],C[j],A[j],A[i]],20);
   face([A[i],A[j],B[i]],i%3?13:12);
   face([A[j],B[j],B[i]],i%4?9:13)
  }break;
 }
 case 'CuResidue':grunge(18,11,62,1.77);break;
 default:throw Error(id)
 }
 });
 if(!extra.tri.length)throw Error('no details '+id);
 return id==='OT_Diamond'?Object.assign(m,extra):M.merge(m,extra)
}
module.exports=finish;

