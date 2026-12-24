'use strict';
const {H,X,Y,Z,PI,pair,box,beam,foot,place,plate,cyl,pipe,rod,turn,around,ring,sight,cos,sin}=require('./rig.cjs');
module.exports=(g,r,dx)=>{
 const {b,site}=g,{shape,lo,hi,sign,entry,beacon,panel,sockets}=site,L=b.l/2,W=b.w/2;
 const cold=['header','basin','cell'].includes(shape),trim=cold?8:6;
 const round=['hearth','basin'].includes(shape);
 // The stair landing is cantilevered from the working bed. Tie the ladder brackets to a web.
 const mid=(hi+lo)/2;
 // The bearing wall, cable tray or thermal barrier carries the back of the landing.
 const edge=-W+195;
 const lip=-Math.min(W-234,Math.max(393,r+62))-56;
 if(lip>edge+8){
  const run=lip-edge;
  for(const t of pair){
   const x=t*169;
   box(x,edge+run/2,356,109,run+28,44,2,5);
   for(let k of [-1,1])box(x+k*45,edge+run/2,384,11,run+22,14,trim,2);
   plate([x,edge+run/2,378.5],X,Y,69,run,25)
  }
 }
 if(shape==='cell'){
  box(mid,-W+135,198,hi-lo-50,119,302,1,13);
  box(mid,-W+128,43,hi-lo-35,132,54,2,8);
  const x=sign*62;
  H.serviceDoor(x,-W+69,191,120,195,42);
  for(let j=0;j<4;j++)box(x,-W+54,152+j*26,93,14,8,3,1);
 }else if(shape==='race'){
  const a=lo+18,d=hi-18;
  for(const z of [58,308])box(mid,-W+146,z,d-a,72,36,2,4);
  for(let j=0;j<5;j++)beam([a+(d-a)*j/5,-W+146,j%2?308:58],[a+(d-a)*(j+1)/5,-W+146,j%2?58:308],27,37,trim,2);
 }else if(shape==='hearth'||shape==='hopper'){
  // Splayed refractory buttresses below the operator station.
  for(const t of pair){
   const x=t*207;
   foot(x,-W+264,138,157);
   beam([x,-W+265,42],[x*.73,-W+145,338],79,88,2,6);
   for(let j=0;j<4;j++)box(x*(1-j*.067),-W+263-j*29,63+j*70,104,111,22,j%2?3:6,4);
  }
 }else if(shape==='basin'||shape==='header'){
  for(const t of pair){
   const x=t*103;
   pipe([[x,-r+34,153],[x,-W+224,153],[x,-W+224,334]],18,t===1?3:2,1.6);
   H.collar([x,-W+224,231],Z,29,14,8,8);
   box(x,-W+192,333,67,112,45,2,4)
  }
 }
 box(mid,-W+111,363,hi-lo,146,36,2,5);
 box(mid,-W+42,359,hi-lo-7,15,21,trim,2);
 for(const t of pair){
  const x=entry+t*44;
  box(x,-W+59,200,21,22,346,2,3);
  beam([x,-W+62,68],[x,-W+172,348],18,22,3,2);
 }
 foot(entry,-W+72,147,97);
 for(const x of [lo+49,hi-49]){
  const a=round?dx+x*.45:x*.72;
  beam([a,-r*.72,95],[x,-W+135,358],44,43,2,5);
  beam([a,-r*.72,344],[x,-W+135,358],28,42,3,4);
 }
 const [cx,cy]=panel,[sx,sy]=beacon;
 foot(cx,cy,205,143);box(cx,cy,67,155,92,78,2,7);
 foot(sx,sy,89,108);box(sx,sy,74,61,71,94,1,5);
 box(sx+sign*46,sy,292,109,55,23,trim,4);
 box(cx,cy+96,94,161,54,48,1,6);
 // Rear power isolator remains in its native location, independent of pipe count.
 foot(0,W-107,151,151);box(0,W-111,92,107,83,135,1,6);
 beam([0,W-122,130],[dx,r-30,363],63,51,2,6);
 if(round){
  // Cast ring with a scalloped inspection ledge and gussets, following the vessel.
  const R=r+(shape==='basin'?99:62),N=shape==='basin'?24:12;
  cyl([dx,0,431],R,27,2,Z,N,r-18);
  cyl([dx,0,423],R+5,11,trim,Z,N,R-19);
  around(N,a=>place([dx,0,0],Z,a,()=>{
   beam([r-58,0,289],[R-17,0,414],23,24,3,3);
   cyl([R-18,0,449],8,9,4,Z,6)
  }),PI/N)
 }else if(shape==='bridge'){
  // Open lattice between outboard bogies. No long, solid fascia.
  for(const t of pair){
   const y=t*r;
   const half=(L-312)*.765;
   for(const z of [91,322])box(dx,y,z,half*2+53,38,36,2,4);
   for(let j=0;j<6;j++){
    const a=dx-half+2*half*j/6;
    beam([a,y,j%2?320:96],[a+half/3,y,j%2?96:320],22,28,trim,3)
   }
  }
 }else if(shape==='race'){
  // Longitudinal drive and return on staggered saddles below the roller bed.
  for(const t of pair){
   const y=t*r,h=t<0?220:159;
   cyl([dx,y,h],34,b.l*.56,3,X,16);
   for(const k of [-.24,0,.24]){
    const x=dx+k*b.l;
    H.collar([x,y,h],X,51,32,8,2);box(x,y,133,74,76,147,2,7)
   }
  }
 }else if(shape==='hopper'){
  for(const t of pair){
   const x=t*b.l*.154;
   turn([x,0,0],Z,[[27,0],[27,90],[53,90],[53,71],[161,71],[310,184,3],[350,184,trim],[430,196,2],[430,0]],2,8,false);
   foot(x,0,209,199)
  }
 }
 g.controls();
 // Each belt has its own tapered tail and a floor shoe. No common end wall.
 for(const q of sockets){
  const {s,x,y,yaw,fluid,i}=q;
  const angle=yaw*PI/180;
  place([x,y,0],Z,angle-(s<0?PI:0),()=>H.port({l:0,w:1600},s,0,1,fluid,{...q,y:0}));
  place([x,y,0],Z,angle,()=>require('../mesh.cjs').across(q.support,()=>{
   foot(-137,0,247,224);
   if(!fluid){
    for(const t of pair){
     box(-155,t*104,182,109,21,273,2,4);
     beam([-234,t*107,41],[-82,t*107,292],22,19,3,3);
     box(-137,t*120,198,76,12,104,trim,4)
    }
    box(-246,0,176,91,218,270,1,10);
    box(-322,0,294,173,189,86,2,7);
    box(-167,0,344,176,193,21,trim,5);
    plate([-162,0,355],X,Y,136,167,25);
    return
   }
   const rise=shape==='tower'?Math.min(902,b.h-97):shape==='basin'?625:483;
   const top=Math.max(461,rise-66*(i%2)),color=s<0?8:6;
   // Flanged vertical risers with a valve wheel and a visible feed into the process bed.
   box(-171,0,40,132,177,36,1,4);
   const stop=yaw===90?Math.max(378,W-r+85):Math.max(355,L-r+54);
   const R=shape==='tower'?30:23;
   pipe([[-162,0,312],[-162,0,top],[-stop,0,top],[-stop,0,312]],R,3,1.5);
   for(const z of [347,top-53])H.collar([-162,0,z],Z,R+16,13,8,color);
   const z=(top+294)/2;
   cyl([-162,0,z],R+12,43,2,Z,12);
   rod([-162,0,z],[-91,0,z],9,1);
   ring([-87,0,z],X,34,5,color,20);
   for(const t of pair)rod([-87,0,z],[-87,t*34,z],4,2);
   rod([-87,0,z-34],[-87,0,z+34],4,2);
   H.collar([-stop,0,345],Z,R+18,22,8,2);
   box(-stop,0,277,106,113,114,2,8)
  }))
 }
 for(const s of pair){
  const ports=sockets.filter(q=>q.s===s&&!q.fluid);
  if(!ports.length){
   // Keep level indicators out of the product chamber, on a narrow instrument shoe.
   const x=s*(r+85),y=-r*.46;
   foot(x,y,142,141);
   cyl([x,y,187],48,326,2,Z,10);
   for(const z of [87,317]){beam([x,y,z],[dx,y,z+49],38,36,3,3);cyl([x,y,z],58,16,trim,Z,12)}
   sight(g,x,y,358,169,21,s>0?8:10,s>0?0:1);
   pipe([[x,y,532],[x,y,577],[x-s*106,y,577],[x-s*106,y,413]],11,3);
   continue
  }
  // Drop the transfer run onto the nearest actual belt. The short curved guards
  // enclose the lift and return instead of a second pair of full-height towers.
  // The upper feed is an animated assembly with a separate, saved pivot.
  const x=s*(L-186),y=-137.5*(ports.length-1),z=384;
  box(x,y,z-22,311,142,26,2,6);
  for(let j=-4;j<=4;j++)cyl([x+j*31,y,z-9],9,120,3,Y,10);
  for(const t of pair){
   box(x,y+t*64,z+6,284,9,33,trim,3);
   const u=x+t*120;
   if(shape==='cell'){
    // A continuous machine guard with an open viewing slot on the operator side.
    box(u,y+58,z+51,76,15,108,2,5);
    box(u,y,z+104,76,133,15,8,3);
    box(u,y-62,z+51,17,12,102,3,2)
   }else if(shape==='race'||shape==='bridge'){
    for(const v of pair){
     box(u,y+v*60,z+39,55,12,78,1,4);
     cyl([u,y+v*69,z+44],32,21,2,Y,14);
     cyl([u,y+v*83,z+44],17,14,trim,Y,10);
     cyl([u,y+v*93,z+44],9,7,3,Y,6)
    }
    box(u,y,z+91,59,132,25,2,6)
   }else if(shape==='hopper'||shape==='hearth'){
    for(const v of pair)beam([u,y+v*56,z],[u+t*28,y+v*64,z+103],63,17,2,3);
    box(u+t*26,y,z+106,81,152,18,trim,3)
   }else{
    for(const v of pair)box(u,y+v*61,z+51,64,13,108,2,5);
    box(u,y,z+103,73,139,19,3,6)
   }
   box(u+t*31,y,z+46,9,117,99,1,3)
  }
  if(shape==='cell'){
   box(x,y,z+109,223,132,18,2,4);plate([x,y,z+118.3],X,Y,183,113,42)
  }
  g.carrier(s,x-116,x+116,y,z+1,s<0?.012:.69,s<0?.31:.99)
 }
};
