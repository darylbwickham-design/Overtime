'use strict';
const M=require('./mesh.cjs'),{face,box,cyl,turn,ring,place,pipe,X,Y,Z,mul,PI,cos,sin}=M;
function printed(points,n,start,end,u0=0,u1=1,v0=1,v1=0){
 const uv=(x,y)=>[((start+(end-start)*x)/512-.05)/.9,((453+53*y)/512-.05)/.9];
 face(points,-41,n,[uv(u0,v0),uv(u1,v0),uv(u1,v1),uv(u0,v1)])
}
function concrete(){
 // Injection moulded, tapered contractor tub with tamper strip and stacking rim.
 turn([0,0,0],Z,[[0,0],[0,26],[.7,26.8],[1.8,26.8],[2.1,26.45],[32,29.2],[32.4,30],[33,30],[33.25,29.2],[36,29.6],[36.4,30.4],[37.3,30.4],[37.6,29.7],[40,30],[40,0]],7,64);
 turn([0,0,0],Z,[[38,0],[38,30.4],[38.35,31.5],[39.8,31.5],[40,30.9],[40.3,31.5],[42.6,31.5],[43.1,31],[43.1,29.9],[45,29.9],[45.4,29.4],[45.4,28.5],[45,28],[43.4,28],[42.9,27.3],[42.9,25.7],[43.4,25.3],[43.4,0]],1,64);
 for(let i=0;i<36;i++)place([0,0,0],Z,PI*2*i/36,()=>box(31.48,0,41.5,.55,1,2.1,2,.2));
 for(const s of [-1,1]){
  const d=mul(X,s);
  cyl([s*29,0,33.3],4.5,4.8,7,d,24,0,.45);
  cyl([s*31.5,0,33.3],2.2,1.4,2,d,20,0,.32);
  cyl([s*32.1,0,33.3],1.2,1.6,3,d,20);
 }
 const handle=t=>[32.5*cos(t),-32.5*sin(t),33.3-27.2*sin(t)];
 M.sweep(Array.from({length:49},(_,i)=>handle(i*PI/48)),.64,3,9);
 M.sweep(Array.from({length:11},(_,i)=>handle((19+i)*PI/48)),1.86,1,14);
 function sticker(i,z){
  const t=-.82+1.96*i/36,r=26.45+(z-2.1)*2.75/29.9+.22;
  return [r*sin(t),-r*cos(t),z]
 }
 for(let i=0;i<36;i++){
  const pts=(a,b)=>[sticker(i,a),sticker(i+1,a),sticker(i+1,b),sticker(i,b)];
  const n=[sin(-.82+1.96*(i+.5)/36),-cos(-.82+1.96*(i+.5)/36),0];
  printed(pts(12,29),n,4,244,i/36,(i+1)/36);
  face(pts(9,12),5,n);face(pts(29,30),5,n)
 }
 lidPlate(0,0,43.48,39,10,4,244)
}
function lidPlate(x,y,z,w,d,start,end){
 printed([[x-w/2,y-d/2,z],[x+w/2,y-d/2,z],[x+w/2,y+d/2,z],[x-w/2,y+d/2,z]],Z,start,end)
}
function junction(){
 // Rounded injection moulding with a visible seal, captive screws and conduit knockouts.
 function shell(w,d,h,z,r,col){
  const row=(a,b,k)=>Array.from({length:36},(_,i)=>{
   const q=Math.floor(i/9),t=PI/2*(q+(i%9)/8);
   return [(q===0||q===3?1:-1)*(w/2-r)+cos(t)*(r-b),(q<2?1:-1)*(d/2-r)+sin(t)*(r-b),z+a]
  });
  const bands=[[0,.8],[.8,0],[h-.85,0],[h-.26,.25],[h,.88]].map(a=>row(...a));
  for(let i=1;i<bands.length;i++)for(let j=0;j<36;j++){
   const k=(j+1)%36,A=bands[i-1],B=bands[i];
   face([A[j],A[k],B[k],B[j]],col)
  }
  face(bands[0],col,[0,0,-1]);face(bands.at(-1),col,Z)
 }
 shell(57,44,21,0,5,4);shell(58,45,1.6,20.8,5,0);shell(59,46,4.25,22.25,5,5);
 shell(42,40,.86,26.45,4,4);
 lidPlate(0,0,27.35,34,17,388,506);
 for(const s of [-1,1]){
  for(const j of [-1,1]){
   const x=24.6*s,y=18.2*j;
   cyl([x,y,26.54],3,.23,2,Z,20);cyl([x,y,26.85],2.35,.65,3,Z,20,0,.25);
   place([x,y,27.19],Z,s*j*.42,()=>{box(0,0,0,3.2,.53,.06,1);box(0,0,0,.55,3.2,.08,1)});
  }
  for(const [dir,base,offsets] of [[X,28.5,[-8.6,8.6]],[Y,22,[-16.4,0,16.4]]])
   for(const a of offsets){
    const p=dir===X?[s*base,a,10.8]:[a,s*base,10.8];
    turn(p,mul(dir,s),[[-.4,0],[-.4,7.5],[.6,7.5],[1.4,6.7],[1.5,6.4,2],[1.7,5.6,1],[2.5,5.1,1],[2.5,4.8,2],[2,4.5,1],[2,0,1]],4,28)
   }
 }
}
function cable(){
 const step=4.1;
 for(let j=0;j<3;j++)for(let i=0;i<3;i++)ring([0,0,2.1+step*j],Z,22+step*i,2.08,1,52,9);
 // Three binding straps around the entire winding.
 for(const t of [.1,2.32,4.24])place([0,0,0],Z,t,()=>{
  const outline=[[19.3,1.6],[21,-.34],[31,-.34],[33,1.65],[33,10.9],[31,12.95],[21,12.95],[19.3,11]];
  for(let i=0;i<8;i++){
   const [x,z]=outline[i],[a,b]=outline[(i+1)%8];
   face([[x,-2,z],[x,2,z],[a,2,b],[a,-2,b]],7,M.unit([b-z,0,x-a]))
  }
 });
 // Trade label spans the coil, with paper returns over both sides.
 box(0,0,13.45,61,18,.62,12,.22);
 lidPlate(0,0,13.8,34,17,256,377);
 for(const s of [-1,1]){
  box(s*24,0,13.82,12,17.9,.14,14);
  box(s*32,0,6.7,.53,18,10.3,12);
  const x=s*30.5;
  face([[x,-9,13.76],[x,9,13.76],[s*32.26,9,11.8],[s*32.26,-9,11.8]],12,M.unit([s,0,1]))
 }
 pipe([[-30,-5,7],[-29,-18,7],[-21,-29,6],[-10,-34,5],[5,-34,5]],2.2,1,4,12);
 for(const [y,z,c] of [[0,1.02,10],[.96,-.58,21],[-.96,-.58,23]]){
  cyl([9,-34+y,5+z],.94,8,c,X,12);
  cyl([14.5,-34+y,5+z],.61,3.1,10,X,10)
 }
}
module.exports={OT_Cement:concrete,OT_Cable:cable,TapBox:junction};

