'use strict';
// An eccentric table drives the tool, feed and takeoff lanes in one local frame.
const {T,X,Y,Z,O,PI,box,beam,cyl,place,xy,around,cos,sin}=require('./mesh.cjs');
const {hold,stroke}=require('./motion.cjs');
module.exports=work=>{
 const jobs=['StampGears','StripFilter','ElectroMotor','Pierce','HotRoll','Skelp','ScrapLath','DrawShaft','CastRace','GlassPreform','SplitPad'];
 const follow=(t,x,y,z=0)=>{
  const a=4*T*t+.055*sin(2*T*t)+PI;
  return [x+19*sin(a)+1.45*sin(2*a-.4),y,473+4.2*cos(a)+.62*sin(2*a)+z]
 };
 // Entry and exit slots shield the cutters and put the separation under the die.
 for(const d of [-1,1]){
  box(d*174,0,592,38,606,26,2,3);
  for(let q of [-1,1]){
   box(d*174,q*308,523,43,27,165,3,5);
   box(d*174,q*307,611,45,35,15,1,4);
   cyl([d*174,q*307,624],11,14,4,Z,8)
  }
 }
 box(0,0,660,393,174,53,2,7);box(0,0,690,362,160,12,7,3);
 for(let x of [-94,94]){
  cyl([x,0,675],44,73,2,Z,18);cyl([x,0,688],48,17,1,Z,20);
  cyl([x,0,694],39,11,3,Z,16,0,2);
  around(6,a=>cyl([x+32*cos(a),32*sin(a),701],4,5,1,Z,6))
 }
 const die=t=>hold(t,.328,.427,.515,.61);
 // The skirt is open at either end until the table is stationary.
 work('Separating die',O,()=>{
  box(0,0,83,264,470,20,3,5);
  for(let d of [-1,1]){
   box(d*127,0,52,10,467,52,1,2);
   box(0,d*231,52,264,10,52,6,2);
   box(0,d*225,83,269,33,16,2,2);
   cyl([d*94,0,126],22,74,4,Z,16)
  }
  box(0,0,65,234,404,26,1,3)
 },t=>[follow(t,0,0,53-76*die(t))],{recipes:jobs});
 // Both discharges originate at the press centre. Their separation occurs
 // in the same beat as the draw of the next pair of belts.
 const disc=(x,y,r,h,c,b=0)=>cyl([x,y,h/2],r,h,c,Z,20,b,1);
 function incoming(label,list,draw){
  work(label,O,draw,t=>[follow(t,-574*(1-stroke(t,.023,.342)),0),Z,0,t<.467?[1,1,1]:O],{recipes:list})
 }
 function outgoing(label,list,d,draw){
  work(label,O,draw,t=>{
   const x=573*stroke(t,.593,.964),y=d*(92+81*stroke(t,.59,.86));
   return [follow(t,x,y),Z,0,t>=.467?[1,1,1]:O]
  },{recipes:list})
 }
 incoming('Metal blanks',['Pierce','HotRoll','Skelp','ScrapLath'],()=>{
  for(let j of [-1,1]){
   box(0,j*77,7,185,148,14,3,3);
   for(let i=-1;i<=1;i++)box(i*49,j*77,14,5,133,1,4)
  }
 });
 incoming('Tool cassette',['StampGears','ElectroMotor','StripFilter','DrawShaft','CastRace','GlassPreform','SplitPad'],()=>{
  box(0,0,4,189,319,8,1,2);
  for(let d of [-1,1]){
   box(87*d,0,14,17,320,17,6,3);
   for(let j=-1;j<=1;j++){
    disc(d*39,j*98,36,21,3,10);disc(d*39,j*98,20,24,11,14)
   }
  }
 });
 outgoing('Strip with punched holes',['Pierce','ScrapLath'],-1,()=>{
  for(let d of [-1,1]){
   for(let k of [-1,1])box(0,d*40+k*29,5,181,13,10,4,2);
   for(let i=-2;i<=2;i++)box(i*42,d*40,5,13,46,10,3,2)
  }
 });
 outgoing('Slabs',['HotRoll'],-1,()=>{
  for(let d of [-1,1]){box(0,d*38,10,186,69,20,14,5);box(0,d*38,20,160,48,2,29,1)}
 });
 outgoing('Steel bands',['Skelp'],-1,()=>{for(let i=-1;i<=1;i++)disc(54*i,0,25,25,4,11)});
 outgoing('Separated gears',['StampGears'],-1,()=>{
  for(let d of [-1,1])for(let j=-1;j<=1;j++){
   const x=j*59,y=d*32;disc(x,y,23,17,3,9);
   around(14,a=>box(x+23*cos(a),y+23*sin(a),8,8,6,15,4,.5,a))
  }
 });
 outgoing('Broached spindles',['DrawShaft'],-1,()=>{
  for(let j of [-48,-16,16,48]){
   cyl([0,j,10],10,169,3,X,14);
   for(let d of [-1,1])cyl([58*d,j,11],12,24,4,X,14)
  }
 });
 outgoing('Armatures and races',['ElectroMotor','CastRace'],-1,()=>{for(let i=-1;i<=1;i++){disc(i*61,0,29,21,2,14);disc(i*61,0,25,24,11,17)}});
 outgoing('Filter cakes',['StripFilter'],-1,()=>{for(let j of [-1,1])for(let d of [-1,1])disc(42*j,32*d,29,20,17)});
 outgoing('Released glass',['SplitPad','GlassPreform'],-1,()=>{for(let i=-1;i<=1;i++){disc(i*61,0,30,15,4);disc(i*61,0,26,16,31)}});
 outgoing('Returned tooling',['DrawShaft','StampGears','ElectroMotor','SplitPad','StripFilter'],1,()=>{
  for(let d of [-1,1]){box(0,d*66,9,176,10,18,3,1);box(d*83,0,9,10,127,18,6,1)}
  for(let i=-1;i<=1;i++)disc(52*i,0,24,14,2,18)
 });
 outgoing('Recovered punchings',['Pierce','ScrapLath','Skelp'],1,()=>{
  for(let j=-2;j<=2;j++)for(let d of [-1,1])disc(35*j,26*d,16,10,3)
 });
 outgoing('Separated fines',['HotRoll','CastRace','GlassPreform'],1,()=>{
  for(let j=0;j<40;j++){
   const x=77*sin(j*3.7),y=54*cos(j*.56);
   cyl([x,y,3+j%7],5+j%5,6+j%8,j%3?16:30,Z,6,0,1)
  }
 })
}
