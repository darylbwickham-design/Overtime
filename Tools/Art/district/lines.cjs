'use strict';
const {X,Y,Z,O,T,PI,pair,pose,step,window,hide,H,fl,box,cyl,beam,pipe,rod,ring,turn,around,plate,place,motor,rail,tower,ported,dial,fan,sight,cos,sin}=require('./rig.cjs');
const {cast,chimney}=require('./heat.cjs')._utils;
const bed=(w=284,z=572,len=908,stop=1e4)=>{
 for(const s of pair){
  box(0,s*(w/2+46),z-80,len,81,114,2,7);box(0,s*(w/2+46),z-19,len+9,91,16,3,4);
  for(const x of [-.39,0,.39]){box(x*len,s*(w/2+46),(z+338)/2,91,99,z-417,1,7);box(x*len,s*(w/2+46),460,127,139,33,6,4)}
 }
 box((Math.min(stop,len/2)-len/2)*.5,0,z-110,Math.min(stop,len/2)+len/2-8,w+96,57,1,5);
 for(let j=-7;j<=7;j++)if(j*(len-72)/14<stop-20)cyl([j*(len-72)/14,0,z-22],21,w+44,3,Y,10)
};
function roll(g,x,y,z,w,r,speed,c,teeth=0){
 const p=[x,y,z];
 for(const s of pair){
  const a=y+s*(w*.5+45);
  box(x,a,(z+459)/2,r*1.22,60,z-413,2,7);
  cyl([x,a,z],r*.69,78,1,Y,16,0,5);
  H.collar([x,a+s*43,z],Y,r*.65,14,6,3)
 }
 g.work('Driven roll',p,Y,()=>{
  cyl(p,r,w,c,Y,26,0,4);cyl(p,r*.31,w+213,2,Y,16);
  for(const s of pair){
   cyl([x,y+s*(w/2+4),z],r+1,9,1,Y,20,r*.62);
   box(x,y+s*(w/2+108),z+r*.1,8,5,r*.27,7)
  }
  if(teeth)around(teeth,(a,i)=>place(p,Y,a,()=>{for(let q=-2;q<=2;q++)box(q%2*9,q*w/5,r,19,w/6,22,i%3===0?7:4,3)}))
 },u=>pose(O,speed*T*step(u,.072,.855)))
}
function strip(g,kind,c,w,thickness){
 const z=592;
 bed(w+39,z,908,['steel','rubber','paper'].includes(kind)?136:908);
 const cut=kind==='paper'||kind==='steel'||kind==='rubber',glass=kind==='glass'||kind==='float',paper=kind==='paper';
 const last=cut?136:323;
 const feed=u=>step(u,.046,.638);
 const topY=w/2+81;
 for(const s of pair){
  box(-181,s*topY,695,162,61,379,2,9);box(-181,s*topY,892,191,87,36,6,4);
  for(const x of [-237,-125])rod([x,s*topY,571],[x,s*topY,868],9,4);
  box(-179,s*(topY+33),788,81,16,90,1,4)
 }
 const R=paper?87:kind==='rubber'?105:76;
 roll(g,-181,0,z+R+thickness,w+43,R,-1.23,3);
 box(-181,0,894,158,topY*2-24,28,2,5);motor(-181,0,968,58,151);
 const start=-399;
 g.work('Unworked feed',[start,0,z],X,()=>box(start+109,0,z+thickness,218,w,thickness*2,c,1),u=>pose(O,0,[1,1,1]));
 g.work('Continuous web',[-181,0,z],X,()=>box(-181+(last+181)/2,0,z+thickness*.5,last+181,w,thickness,c,1),u=>pose(O,0,[cut?1:.03+.97*feed(u),1,1]));
 if(cut){
  const blade=last;
  for(let s of pair)box(blade,s*(w/2+44),692,66,68,331,2,6);
  box(blade,0,861,98,w+176,57,6,6);
  g.work('Shear crosshead',[blade,0,757],Z,()=>{
   box(blade,0,756,72,w+39,69,2,5);box(blade,0,691,13,w+23,64,4,2);
   for(const s of pair)cyl([blade,s*w*.31,830],15,111,4)
   plate([blade-37,0,756],[0,-1,0],Z,w*.83,38,32)
  },u=>pose([0,0,-67*window(u,.63,.717,.749,.835)]));
  // Downstream stock separates at the knife. The stack top drops as the transfer shoes withdraw.
  const dist=245;
  g.work('Cut length',[blade,0,z],X,()=>box(blade+dist/2,0,z+thickness*.5,dist,w,thickness,c,1),u=>{
   if(u>.965)return hide();
   const a=step(u,.085,.639),q=step(u,.75,.89);return pose([q*53,0,-step(u,.89,.961)*56],0,[.02+.98*a,1,1])
  });
  box(313,0,488,272,w+36,36,2,6);box(313,0,450,222,w-22,48,1,5);
  for(let i=0;i<4;i++)box(312,0,512+i*7,246,w,6,c,.6);
  for(const s of pair){
   box(317,s*(w*.5+24),556,234,14,102,3,2);
   g.work('Transfer shoe',[310,s*w/2,z-8],Z,()=>box(310,s*(w/2-19),z-8,253,41,14,2,2),u=>pose([0,45*s*window(u,.818,.89,.955,.999),0,]))
  }
 }else{
  if(glass){
   const bath=kind==='float';box(135,0,496,522,w+190,137,2,12);
   for(let j=0;j<(bath?2:4);j++){
    const x=j*(bath?241:106)-22;
    for(const s of pair)box(x,s*(w*.5+67),660,81,63,238,3,5);
    box(x,0,782,89,w+217,41,bath?8:6,7);
    if(!bath)box(x,0,742,102,w+80,51,18,5);
    else pipe([[x,-w*.5-74,507],[x,-w*.5-74,832],[x,w*.5+79,832],[x,w*.5+79,492]],12,4)
   }
   if(bath){box(169,0,579,448,w+109,16,4,4);sight(g,71,-w*.5-109,492,132,16,14)}
   else fan(g,157,0,812,71,2)
  }else{
   roll(g,178,0,z+91+thickness,w+45,91,-1.06,4);
   for(let i=0;i<4;i++)cyl([16,0,z+31+i*39],38,w-51,10,Y,19)
  }
 }
 for(let j=0;j<2;j++)pipe([[-224+37*j,topY,884],[-224+37*j,topY+61,884],[291,topY+61,884],[291,topY+61,452]],10,j?3:1);
 for(const s of pair)if(!cut||s<0)box(s*381,0,z+57,66,w+44,124,2,6)
}
function feed(g,kind){
 const screen=kind==='sort'||kind==='grade',crusher=kind==='crush',timber=kind==='wood',kiln=kind==='kiln';
 const z=647;
 bed(376,572);
 if(!timber){
  for(const s of pair){box(-322,s*152,690,42,43,417,2,5);beam([-322,s*152,790],[-166,s*152,532],28,28,3)}
  turn([-322,0,749],Z,[[0,51],[21,51],[184,157,6],[203,159,3],[203,147],[184,143,1],[28,45,2],[0,46]],2,8,false);
  cyl([-322,0,873],94,12,screen?19:2,Z,10);
  g.work('Metering gate',[-322,0,747],Z,()=>box(-322,0,747,132,121,15,7,2),u=>pose([-105*window(u,.03,.13,.27,.38),0,0]))
 }
 if(screen){
  for(const s of pair)for(const t of pair){const x=s*257,y=t*168;
   cyl([x,y,555],21,162,1);for(let q=0;q<6;q++)cyl([x,y,502+q*17],31,9,3,Z,10,18)
  }
  g.work('Inclined vibrating screen',[0,0,z],Y,()=>{
   for(let j=-7;j<=7;j++)box(j*43,0,z-28-j*4,31,343,19,3,2);
   for(const s of pair)beam([-332,s*185,z+38],[332,s*185,z-24],59,34,6,4)
  },u=>pose([8*sin(T*u*9),0,5*cos(T*u*9)],.025*sin(T*u*9)));
  for(let i=0;i<3;i++){
   const y=(i-1)*101;box(339,y,556,201,91,34,1,5);
   for(let s of pair)box(339,y+s*45,591,199,8,54,3,1);
   g.work('Screen fraction '+i,[-302,y,z+58],Y,()=>{
    for(let j=0;j<6;j++)box(-302+28*(j%3),y+21*(Math.floor(j/3)-.5),z+49,18+i*4,timber?12:18,18,kind==='grade'?19:3+i,3,j)
   },u=>{const t=step(u,.09+i*.055,.76+i*.078);return t<=0||t>=1?hide():pose([625*t,0,-95*t-8+11*Math.abs(sin(T*u*9))])})
  }
  motor(0,-267,542,71,212);return
 }
 if(crusher){
  for(let s of pair)roll(g,112*s,0,691,319,93,-s*1.8,2,10);
  for(const s of pair){H.guard(0,s*272,693,591,220,6);beam([-289,s*183,840],[-96,s*183,789],36,58,3)}
  g.work('Jaw charge',[-248,0,810],Y,()=>around(7,(a,j)=>cyl([-248+42*cos(a),85*sin(a),809+j%3*13],28,48,18,Z,6)),u=>u<.06||u>.56?hide():pose([253*step(u,.06,.39),0,-160*step(u,.29,.56)],.2*sin(u*30)));
  g.work('Screened gravel',[0,0,580],Z,()=>around(16,(a,j)=>box(49*cos(a),83*sin(a),585+j%4*7,23,21,22,j%2?3:18,3,a)),u=>u<.5||u>.92?hide():pose([343*step(u,.49,.92),0,0]));return
 }
 if(timber){
  const h=655;
  for(const s of pair)box(0,s*96,604,847,33,82,1,4);
  g.work('Saw arbor',[0,0,h],X,()=>{
   cyl([0,0,h],133,9,4,X,31);cyl([0,0,h],33,139,1,X);
   around(29,t=>place([0,0,h],X,t,()=>box(0,125,0,14,31,12,3,2,.18)))
  },u=>pose(O,T*6*u));
  box(0,0,816,72,325,87,6,9);
  for(let s of pair)box(0,s*153,697,61,33,282,2,6);
  for(let j=0;j<3;j++){
   const y=(j-1)*54;
   g.work('Timber length '+j,[-354,y,609],Y,()=>cyl([-354,y,609],26,179,19,X,10),u=>pose([263*step(u,.02,.402),0,0]));
   g.work('Crosscut timber '+j,[95,y,609],Y,()=>cyl([95,y,609],26,174,19,X,10),u=>u<.21||u>.94?hide():pose([211*step(u,.52,.94),0,0],0,[step(u,.21,.45),1,1]))
  }
  motor(-224,238,534,68,216);return
 }
 if(kiln){
  for(let j=-2;j<=2;j++){
   const x=j*144;box(x,0,831,139,491,151,18,7);
   for(const s of pair){box(x,s*214,661,136,72,211,2,5);box(x,s*248,674,84,8,35,14,2)}
   box(x,0,912,24,501,27,3,4)
  }
  chimney(236,116,898,186,51);pipe([[-310,206,944],[102,206,944],[102,206,883]],15,4)
 }else{
  for(let s of pair){
   box(s*307,0,574,108,431,123,2,6);fan(g,s*243,0,823,121,1.3);
   for(const t of pair)box(s*243,t*193,708,41,40,222,3,5);
   box(s*243,0,808,291,434,32,2,5)
  }
 }
 g.work('Travelling grate',[-380,0,608],Y,()=>{
  box(-380,0,577,158,308,16,1,4);
  for(const s of pair)for(let k=-1;k<=1;k++)box(-380+39*k,s*62,614,35,109,56,kiln?18:14,4)
 },u=>pose([760*step(u,.07,.946),0,0]));
}
function drum(g,kind){
 const furnace=kind==='kiln',wash=kind==='wash',r=wash?165:furnace?194:183,z=r+527;
 for(const s of pair){
  box(s*253,0,501,129,425,101,2,7);
  for(let j of pair)cyl([s*253,j*139,555],63,147,3,X,16,0,4);
  H.collar([s*253,0,z],X,r+23,37,16,3)
 }
 g.work('Barrel and ring gear',[0,0,z],X,()=>{
  cyl([0,0,z],r,714,furnace?2:wash?8:3,X,30,r-17);
  for(let s of pair)cyl([s*330,0,z],r+9,25,1,X,24,r-20);
  around(14,(t,j)=>place([0,0,z],X,t,()=>{
   box(0,r+1,0,434,13,12,j%3===0?6:1,3);
   if(!furnace)box(0,r-32,0,625,35,15,3,2)
  }));
  around(33,t=>place([0,0,z],X,t,()=>box(-122,r+12,0,47,23,16,2,2)))
 },u=>pose(O,T*u*(wash?1:2)));
 cyl([-361,0,z],r*.92,17,1,X,22);motor(-133,-274,553,79,276);
 g.work('Tumbling charge',[0,0,z],X,()=>{for(let i=0;i<34;i++)cyl([-252+(i*73)%555,82*cos(i*13),z-r+55+i%3*14],19,36,furnace?14:i%2?3:18,Z,6)},u=>pose([63*sin(u*T),0,0],.31+.15*sin(T*7*u)));
 if(wash){pipe([[-281,267,408],[-281,267,963],[409,267,963],[409,0,963],[409,0,z],[30,0,z]],20,4);sight(g,285,-256,478,212,27,8)}
 else if(furnace){chimney(-402,31,440,627,69);pipe([[-341,0,z],[-431,0,z],[-431,0,981]],37,3)}
 else{box(-381,0,922,178,248,178,6,6);plate([-381,-125,902],X,Z,142,57,42);dial(-382,-144,968,29)}
}
module.exports={
 RollingMill:g=>strip(g,'steel',4,244,14),PaperMill:g=>strip(g,'paper',5,325,6),RubberCalender:g=>strip(g,'rubber',1,288,12),
 FloatBath:g=>strip(g,'float',14,316,14),AnnealingLehr:g=>strip(g,'glass',8,292,9),
 OreSeparator:g=>feed(g,'sort'),FibreGrader:g=>feed(g,'grade'),OreCrusher:g=>feed(g,'crush'),TimberYard:g=>feed(g,'wood'),
 ClinkerCooler:g=>feed(g,'cool'),TunnelKiln:g=>feed(g,'kiln'),RotaryKiln:g=>drum(g,'kiln'),OreWasher:g=>drum(g,'wash'),CementMill:g=>drum(g,'mill'),
 ContinuousCaster:g=>{
  bed(172,563);ported(-212,35,439,153,363,2);
  pipe([[-212,0,758],[-12,0,758],[-12,0,711]],29,3);cast(g,-12,0,685,588,175,10);
  roll(g,283,0,693,181,32,-1,3);
  box(307,0,589,229,226,34,2,6);sight(g,-221,-137,485,218,16,14)
 },
 _bed:bed,_roll:roll
};
