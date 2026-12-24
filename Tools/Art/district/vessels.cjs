'use strict';
const {X,Y,Z,O,T,PI,pair,pose,step,window,hide,H,fl,box,cyl,beam,pipe,rod,ring,turn,around,plate,place,motor,rail,tower,ported,dial,fan,sight,cos,sin}=require('./rig.cjs');
const {balcony}=require('./heat.cjs')._utils;
function valve(g,x,y,z,r,phase=0){
 cyl([x,y,z],r*.62,61,1,Y,16);H.collar([x,y-34,z],Y,r*.76,12,6,3);
 g.work('Valve stem',[x,y-63,z],Y,()=>{
  cyl([x,y-51,z],9,33,4,Y);ring([x,y-63,z],Y,r,5,15,20);
  around(5,a=>rod([x,y-63,z],[x+r*cos(a),y-63,z+r*sin(a)],3,15))
 },u=>pose(O,PI*window(u,phase+.03,phase+.12,phase+.31,phase+.39)))
}
function headers(g,x,y,z,n,len=320){
 for(let j=0;j<n;j++){
  const xx=x+65*j;
  pipe([[xx,y-8,422],[xx,y-8,z],[xx,y+len,z],[xx,y+len,493]],12,j%2===1?4:3);
  for(let h of [475,z-52])H.collar([xx,y-8,h],Z,21,10,6,2);
  valve(g,xx,y-14,543,24,.5*j/n)
 }
 box(x+(n-1)*32.5,y+9,450,65*n,77,51,2,5)
}
function condenser(g,x,y,z,r,w,side){
 const p=[x,y,z];
 cyl(p,r,w,4,X,28,0,12);
 for(const s of pair){
  const xx=x+s*w*.34;
  H.collar([xx,y,z],X,r+13,27,12,2);
  box(xx,y,(z+428)/2,72,r*1.68,z-398,2,7);box(xx,y,454,119,r*2.2,44,3,5);
  H.collar([x+s*(w*.5-8),y,z],X,r+9,18,10,3)
 }
 cyl([x+w/2+4,y,z],r*.88,11,1,X,22);
 around(14,t=>cyl([x+w/2+12,y+cos(t)*r*.67,z+sin(t)*r*.67],r*.106,15,10,X,10,r*.062));
 for(let j=-2;j<=2;j++)rod([x-w*.32,y-r-4,z+21*j],[x+w*.32,y-r-4,z+21*j],8,10);
 dial(x,y-r-34,z,35);sight(g,x-w*.425,y-r-9,z-r*.73,r*1.43,15,8,side)
}
function vat(g,x,r,h,kind){
 const z=442,top=z+h,quiet=kind==='settle',grit=kind==='slag';
 turn([x,0,z],Z,[[0,0],[0,r*.81],[43,r*.81],[79,r,3],[h-39,r,quiet?4:2],[h-25,r+12,6],[h,r+12,3],[h,r-22,4],[h-26,r-22,1],[45,r-22,2],[45,0,1]],2,30);
 for(const a of [96,h-63])ring([x,0,z+a],Z,r+3,9,3);
 around(12,t=>place([x,0,z+h*.5],Z,t,()=>{
  box(r+2,0,0,21,26,h-74,3,3);box(r+7,0,0,24,31,h*.34,6,2);
  cyl([r+19,0,0],6,8,1,X,6)
 }));
 // Two stationary sector lids leave a narrow inspection arc. The blend surface stays below the rim.
 const cover=quiet?6:10;
 around(16,(a,i)=>{if(i<cover||i>14){
  const L=r*.45;place([x,0,top+9],Z,a,()=>{
   H.extrusion([0,0,-5],X,Y,[[34,-6],[r-8,-(r-8)*.197],[r-8,(r-8)*.197],[34,6]],11,i%3?3:2);
   box(L+41,0,0,Math.max(34,L-51),8,13,4,2);cyl([r-37,0,3],7,10,1,Z,6)
  })
 }});
 const bottom=z+49,Ht=h-99,level=u=>.25+.7*window(u,.03,.305,.682,.967);
 g.work('Batch level',[x,0,bottom],Z,()=>cyl([x,0,bottom+Ht/2],r-26,Ht,quiet?8:grit?18:9,Z,32),u=>pose(O,T*u,[1,1,level(u)]),'Sight0');
 const feedX=x+r*.56,feedY=-r*.6;
 pipe([[x+r+48,feedY,421],[x+r+48,feedY,top+92],[feedX,feedY,top+92],[feedX,feedY,top+42]],16,4);
 const nozzle=top+42;
 g.work('Feed jet',[feedX,feedY,nozzle],Z,()=>cyl([feedX,feedY,nozzle-50],9,100,9,Z,10),u=>{
  const w=window(u,.012,.054,.25,.32);
  return w<.01?hide():pose(O,0,[w,w,(nozzle-bottom-Ht*level(u))/100])
 },'Sight1');
 for(const s of pair)box(x+s*r,0,top+42,45,114,91,2,5);
 box(x,0,top+75,r*2+98,93,42,3,6);plate([x,0,top+97],X,Y,r*2,76,25);
 const axis=[x,0,top];
 g.work(quiet?'Rake arms':'Mixer gearbox',axis,Z,()=>{
  cyl([x,0,z+h*.61],24,h*.95,4);
  for(const s of pair){box(x+s*r*.46,0,top-61,r*.82,39,32,6,5);box(x+s*r*.79,0,z+h*.55,29,41,h*.53,3,3)}
  cyl([x,0,top+119],66,48,6,Z,14);around(8,a=>cyl([x+52*cos(a),52*sin(a),top+146],6,9,1,Z,6))
 },u=>pose(O,T*(quiet?1:grit?3:4)*step(u,.09,.916)));
 cyl([x,0,top+171],43,46,2);box(x,0,top+198,126,111,18,3,4);
 sight(g,x,-r-16,z+58,h-97,18,8);
}
function column(g,x,r,c,stages,side){
 const h=g.b.h-560,z=440;
 tower(x,0,z,h,r,c,stages);
 for(let j=0;j<stages-1;j++){
  const at=z+83+j*((h-121)/(stages-1)),a=(j%2?1:-1),xx=x+a*(r+52+j*12);
  cyl([x,-r,at+54],28,28,2,Y,14);H.collar([x,-r-15,at+54],Y,33,12,6,3);
  cyl([x,-r-18,at+54],18,11,j%2?8:11,Y,12);
  pipe([[x+a*r*.8,0,at+45],[xx,0,at+45],[xx,127+j*31,at+45],[xx,127+j*31,417]],12,j%2?10:4);
  if(j>0&&j%3===1)balcony(x,0,at-5,r+91,14)
 }
 for(let s of pair){
  const xx=x+s*(r+24);
  rod([xx,-33,455],[xx,-33,h+356],10,3);
  for(let j=0;j<stages;j++)box(xx,-30,479+j*(h-135)/(stages-1),47,81,24,2,3)
 }
 const tx=side>0?302:-305;
 ported(tx,111,435,98,Math.floor(h*.53),4);
 pipe([[x,0,z+h],[x,0,g.b.h-36],[tx,0,g.b.h-36],[tx,111,g.b.h-36],[tx,111,467+h*.53]],21,3);
 const returns=side>0?tx-20:tx+20;
 sight(g,tx,-6,501,h*.4,21,c);valve(g,returns,0,533+h*.4,30,.49);
 sight(g,x+42,-r-54,513,Math.min(343,h*.52),22,8,1,.026);
 headers(g,side>0?148:-342,-265,708,4);
}
function exchanger(g,air){
 const z=air?635:673,r=air?79:160;
 if(air){
  for(const s of pair){
   for(let j=-5;j<=5;j++)box(j*68,s*159,675,57,246,228,3,4);
   box(0,s*159,778,812,297,31,1,4);cyl([0,s*283,618],54,828,2,X,17,0,6);
   for(const x of [-221,191])fan(g,x,s*159,807,143,s===1?1.73:2.27)
  }
  for(const x of [-347,-96,96,347])for(const s of pair)box(x,205*s,502,79,97,136,2,6);
  sight(g,16,-333,504,230,23,8);
 }else{
  condenser(g,-19,35,z,r,649,1);headers(g,-167,-263,806,6);
  pipe([[-247,33,734],[-247,33,994],[326,33,994],[326,33,426]],26,4);
  ported(-355,261,446,87,391,2)
 }
}
function press(g){
 for(const s of pair){
  box(s*358,0,693,69,467,443,2,9);
  for(let n of pair)for(let z of [578,806])rod([-399,n*196,z],[399,n*196,z],16,4);
  box(s*358,0,909,91,488,42,6,6)
 }
 for(let j=0;j<8;j++){
  const x=-284+j*73;
  g.work('Filter plate '+j,[x,0,692],X,()=>{
   box(x,0,692,37,379,332,3,4);box(x+20,0,692,9,335,291,1,4);
   for(const s of pair)box(x,s*196,710,32,47,55,6,3)
  },u=>pose([-26*j*window(u,.07,.32,.59,.84),0,0]))
 }
 g.work('Filter piston',[271,0,692],X,()=>{
  box(271,0,692,51,372,361,6,6);cyl([423,0,692],53,279,4,X)
 },u=>pose([-182*window(u,.07,.32,.59,.84),0,0]));
 box(0,0,466,762,433,39,1,4);
 g.work('Released cake',[0,0,510],X,()=>{for(let j=0;j<7;j++)box(-248+j*73,0,510,19,308,58,18,3)},u=>u<.825||u>.965?hide():pose([0,0,172*(1-step(u,.825,.96))]));
 sight(g,-361,-249,532,274,21,8);pipe([[-341,0,694],[-445,0,694],[-445,0,433]],18,4)
}
function process(g){
 vat(g,0,264,398,'react');
 for(const s of pair){tower(382*s,184,449,570,102,s>0?8:4,3);
  pipe([[382*s,184,1017],[382*s,184,1122],[s*178,184,1122],[s*178,184,841]],17,4);
  headers(g,s<0?-454:273,-287,775,s<0?3:4)}
}
function cooling(g){
 const h=1729;
 for(const s of pair){
  for(let j=-3;j<=3;j++)beam([j*108,s*329,432],[j*87,s*288,722],32,36,3,3);
  for(let j=0;j<6;j++)box(0,s*(331+j*5),475+j*38,757,48,21,2,3)
 }
 turn([0,0,0],Z,[[635,323],[703,412,2],[764,414,6],[819,389,3],[1102,306,4],[1470,251],[h,241],[2010,261],[2206,291],[2263,291,3],[2270,252,6],[2184,234,1],[2060,224]],4,32);
 for(const [a,r] of [[717,410],[1124,304],[2008,259],[2221,292]])ring([0,0,a],Z,r,13,2);
 fan(g,0,0,2220,247,5.6);
 for(let j=-3;j<=3;j++)g.work('Water curtain '+j,[86*j,-282,662],Z,()=>cyl([j*86,-282,568],9,188,9,Z,8),u=>pose(O,0,[1,1,.88+.12*sin(T*8*u+j)]),'Sight1');
 box(0,0,446,817,755,64,8,6);pipe([[425,-197,410],[425,-197,945],[207,-197,945]],25,4)
}
module.exports={
 IndustrialMixer:g=>{vat(g,-54,314,380,'mix');for(let j=-1;j<=1;j++)ported(378,202*j,417,82,315+j*46,8);headers(g,-423,-245,711,2)},
 LimeSlaker:g=>{vat(g,-35,220,365,'slake');tower(301,58,433,569,109,4);pipe([[300,58,993],[300,58,1051],[92,58,1051],[92,58,783]],23,3);motor(-342,0,503,53,181)},
 SlagGranulator:g=>{vat(g,-72,243,333,'slag');condenser(g,132,294,668,92,482,1);headers(g,237,-221,711,3)},
 SettlingTank:g=>{vat(g,-28,387,311,'settle');rail(-284,248,53,842);headers(g,-482,-132,793,2)},
 FilterPress:press,ProcessReactor:process,
 GasScrubber:g=>{column(g,-97,145,8,5,1);ported(-339,225,431,96,465,3)},
 TarStill:g=>{column(g,-162,176,2,5,1);condenser(g,103,374,604,91,486,0)},
 AcidPlant:g=>{column(g,114,161,4,7,-1);tower(373,212,435,841,92,8);for(let i=0;i<6;i++)ring([373,212,642+59*i],Z,102,11,10)},
 SolventStill:g=>{column(g,-119,142,3,4,1);for(let j=0;j<6;j++)ring([-119,0,664+j*43],Z,171,13,10)},
 PulpDigester:g=>{column(g,6,214,4,4,-1);motor(319,277,525,76,221);ported(336,-65,429,81,307,8)},
 FeedHeater:g=>{condenser(g,0,-49,614,129,599,0);condenser(g,0,199,876,111,544,1);pipe([[-302,-49,614],[-428,-49,614],[-428,199,614],[-428,199,876],[-275,199,876]],23,4);headers(g,201,-238,669,3)},
 FractionatingColumn:g=>{column(g,-99,194,3,10,1);tower(341,279,443,1053,107,2);pipe([[341,279,1492],[341,279,1761],[4,279,1761],[4,0,1761]],26,4)},
 AirCondenser:g=>exchanger(g,true),SurfaceCondenser:g=>exchanger(g,false),CoolingTower:cooling,
 PressureSwingSeparator:g=>{
  for(const s of pair){
   tower(186*s,42,444,792,158,s>0?8:4,4);
   sight(g,186*s,-144,511,510,28,8,s===1?0:1,s===1?.06:.32);
   pipe([[186*s,42,1226],[186*s,42,1311],[0,42,1311]],23,3);
   valve(g,186*s,-164,1074,42,s===1?.07:.53)
  }
  headers(g,-70,-273,738,3);motor(-33,297,541,79,283)
 },
 _valve:valve,_vat:vat,_condenser:condenser,_headers:headers
};
